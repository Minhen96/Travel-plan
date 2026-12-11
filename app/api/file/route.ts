import { get } from '@vercel/blob';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

/** GET ?p=<pathname> with the passcode header → the stored file (the Blob store is private). */
export async function GET(req: Request) {
  const bad = guard(req.headers.get('x-trip-pass'));
  if (bad) return bad;
  const path = new URL(req.url).searchParams.get('p');
  if (!path || !path.startsWith('files/')) return new Response('bad path', { status: 400 });
  const r = await get(path, { access: 'private' }).catch(() => null);
  if (!r || r.statusCode !== 200) return new Response('not found', { status: 404 });
  return new Response(r.stream, { headers: { 'content-type': r.blob.contentType, 'cache-control': 'private, max-age=86400' } });
}
