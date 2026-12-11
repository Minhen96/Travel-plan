import { guard, redis } from '@/lib/server';
import { SYNC_KEYS, type Fields } from '@/lib/syncShape';

export const dynamic = 'force-dynamic';
const VER = 'trip:ver';

/** GET ?v=<known version> → { ver } when nothing changed, else { ver, data: { key: fields } } */
export async function GET(req: Request) {
  const db = redis();
  if (!db) return Response.json({ error: 'database not connected' }, { status: 501 });
  const bad = guard(req.headers.get('x-trip-pass'));
  if (bad) return bad;
  const known = new URL(req.url).searchParams.get('v');
  const ver = String((await db.get<string>(VER)) ?? '0');
  if (known === ver) return Response.json({ ver });
  const p = db.pipeline();
  SYNC_KEYS.forEach(k => p.hgetall(`trip:${k}`));
  const rows = (await p.exec()) as (Fields | null)[];
  const data = Object.fromEntries(SYNC_KEYS.map((k, i) => [k, rows[i] ?? {}]));
  return Response.json({ ver, data }, { headers: { 'cache-control': 'no-store' } });
}

/** POST { changes: [{ key, set: { field: json }, del: [field] }] } → { ver } */
export async function POST(req: Request) {
  const db = redis();
  if (!db) return Response.json({ error: 'database not connected' }, { status: 501 });
  const bad = guard(req.headers.get('x-trip-pass'));
  if (bad) return bad;
  const body = (await req.json().catch(() => null)) as { changes?: { key: string; set?: Fields; del?: string[] }[] } | null;
  const changes = (body?.changes ?? []).filter(c => (SYNC_KEYS as readonly string[]).includes(c.key));
  if (!changes.length) return Response.json({ error: 'nothing to save' }, { status: 400 });
  const p = db.pipeline();
  for (const c of changes) {
    const set = Object.entries(c.set ?? {}).filter(([f, v]) => typeof f === 'string' && typeof v === 'string' && v.length < 100_000);
    if (set.length) p.hset(`trip:${c.key}`, Object.fromEntries(set));
    const del = (c.del ?? []).filter(f => typeof f === 'string');
    if (del.length) p.hdel(`trip:${c.key}`, ...del);
  }
  p.incr(VER);
  const res = await p.exec();
  return Response.json({ ver: String(res[res.length - 1]) });
}
