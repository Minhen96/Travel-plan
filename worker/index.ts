/// <reference types="@cloudflare/workers-types" />
import { SYNC_KEYS, type Fields } from '../lib/syncShape';
import { calendar } from './calendar';

interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  FILES?: R2Bucket;
  TRIP_PASSCODE?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

function guard(env: Env, pass: string | null) {
  const want = env.TRIP_PASSCODE;
  if (!want) return json({ error: 'TRIP_PASSCODE not set' }, 501);
  if (!pass || pass.length !== want.length) return json({ error: 'bad passcode' }, 401);
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ pass.charCodeAt(i);
  return diff ? json({ error: 'bad passcode' }, 401) : null;
}

async function sync(req: Request, env: Env, db: D1Database) {
  if (req.method === 'GET') {
    const known = new URL(req.url).searchParams.get('v');
    const row = await db.prepare("SELECT v FROM meta WHERE k = 'ver'").first<{ v: number }>();
    const ver = String(row?.v ?? 0);
    if (known === ver) return json({ ver });
    const { results } = await db.prepare('SELECT doc, field, value FROM items').all<{ doc: string; field: string; value: string }>();
    const data: Record<string, Fields> = Object.fromEntries(SYNC_KEYS.map(k => [k, {}]));
    for (const r of results) if (data[r.doc]) data[r.doc][r.field] = r.value;
    return json({ ver, data });
  }
  if (req.method === 'POST') {
    const body = (await req.json().catch(() => null)) as { changes?: { key: string; set?: Fields; del?: string[] }[] } | null;
    const changes = (body?.changes ?? []).filter(c => (SYNC_KEYS as readonly string[]).includes(c.key));
    if (!changes.length) return json({ error: 'nothing to save' }, 400);
    const upsert = db.prepare('INSERT INTO items (doc, field, value) VALUES (?1, ?2, ?3) ON CONFLICT (doc, field) DO UPDATE SET value = excluded.value');
    const remove = db.prepare('DELETE FROM items WHERE doc = ?1 AND field = ?2');
    const stmts: D1PreparedStatement[] = [];
    for (const c of changes) {
      for (const [f, v] of Object.entries(c.set ?? {})) if (typeof v === 'string' && v.length < 100_000) stmts.push(upsert.bind(c.key, f, v));
      for (const f of c.del ?? []) if (typeof f === 'string') stmts.push(remove.bind(c.key, f));
    }
    for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
    const row = await db.prepare("UPDATE meta SET v = v + 1 WHERE k = 'ver' RETURNING v").first<{ v: number }>();
    return json({ ver: String(row?.v ?? 0) });
  }
  return json({ error: 'method not allowed' }, 405);
}

async function file(req: Request, files: R2Bucket) {
  const path = new URL(req.url).searchParams.get('p') ?? '';
  if (!/^files\/[\w.-]+$/.test(path)) return json({ error: 'bad path' }, 400);
  if (req.method === 'PUT') {
    const type = req.headers.get('content-type') ?? '';
    if (!/^(application\/pdf|image\/)/.test(type)) return json({ error: 'only PDF or images' }, 415);
    if (Number(req.headers.get('content-length') ?? 0) > 25 * 1024 * 1024) return json({ error: 'too large' }, 413);
    await files.put(path, req.body, { httpMetadata: { contentType: type } });
    return json({ path });
  }
  if (req.method === 'GET') {
    const obj = await files.get(path);
    if (!obj) return json({ error: 'not found' }, 404);
    return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType ?? 'application/octet-stream', 'cache-control': 'private, max-age=86400' } });
  }
  return json({ error: 'method not allowed' }, 405);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const route = pathname.replace(/\/$/, '');
    // calendar apps can't send headers, so the feed takes the passcode in the link
    if (route === '/api/cal') {
      if (!env.DB) return json({ error: 'database not connected' }, 501);
      const bad = guard(env, new URL(req.url).searchParams.get('k'));
      if (bad) return bad;
      const { results } = await env.DB.prepare('SELECT doc, field, value FROM items').all<{ doc: string; field: string; value: string }>();
      const docs: Record<string, Fields> = {};
      for (const r of results) (docs[r.doc] ??= {})[r.field] = r.value;
      return new Response(calendar(docs), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (route === '/api/sync' && !env.DB) return json({ error: 'database not connected' }, 501);
    if (route === '/api/file' && !env.FILES) return json({ error: 'file storage not connected' }, 501);
    const bad = guard(env, req.headers.get('x-trip-pass'));
    if (bad) return bad;
    try {
      if (route === '/api/sync') return await sync(req, env, env.DB!);
      if (route === '/api/file') return await file(req, env.FILES!);
    } catch (e) {
      return json({ error: (e as Error).message }, 500);
    }
    return json({ error: 'not found' }, 404);
  },
} satisfies ExportedHandler<Env>;
