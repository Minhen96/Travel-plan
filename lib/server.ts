import 'server-only';
import { Redis } from '@upstash/redis';

/** Redis from the Upstash integration (either naming), or null when not connected yet. */
export function redis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token, automaticDeserialization: false });
}

/** Shared passcode check. Returns an error Response, or null when the request may go ahead. */
export function guard(pass: string | null) {
  const want = process.env.TRIP_PASSCODE;
  if (!want) return Response.json({ error: 'TRIP_PASSCODE not set' }, { status: 501 });
  if (!pass || pass.length !== want.length) return Response.json({ error: 'bad passcode' }, { status: 401 });
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ pass.charCodeAt(i);
  return diff ? Response.json({ error: 'bad passcode' }, { status: 401 }) : null;
}
