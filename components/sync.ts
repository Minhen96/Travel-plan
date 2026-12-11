'use client';
import { flatten, unflatten, SYNC_KEYS, type Fields, type SyncKey } from '@/lib/syncShape';
import { getFile, putFile, type Info } from '@/lib/info';

/* Shared data between phones: localStorage stays the source of truth on each phone (works offline);
   this keeps it in step with Redis on the server, item by item. */

export type SyncStatus = 'off' | 'need-pass' | 'bad-pass' | 'syncing' | 'ok' | 'offline';
type State = { status: SyncStatus; at: number };
let state: State = { status: 'off', at: 0 };
const subs = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach(f => f()); };
export const syncState = () => state;
export const subscribeSync = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

const PASS = 'tripPass', BASE = 'tripSyncBase', VERK = 'tripSyncVer';
export const getPass = () => { try { return localStorage.getItem(PASS) || ''; } catch { return ''; } };
const read = <T,>(k: string, d: T): T => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) as T : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let base: Partial<Record<SyncKey, Fields>> = {};
let ver = '';
let started = false, pushTimer = 0, pulling = false, pushing = false, again = false;

const localFields = (k: SyncKey) => flatten(read(k, null));
function applyLocal(k: SyncKey, fields: Fields) {
  const doc = unflatten(fields);
  write(k, Object.keys(doc).length ? doc : null);
  if (!Object.keys(doc).length) localStorage.removeItem(k);
  dispatchEvent(new CustomEvent('trip-remote', { detail: k }));
}
const headers = () => ({ 'content-type': 'application/json', 'x-trip-pass': getPass() });

function handleStatus(res: Response): boolean {
  if (res.status === 501) { set({ status: 'off' }); return false; }
  if (res.status === 401) { set({ status: getPass() ? 'bad-pass' : 'need-pass' }); return false; }
  return res.ok;
}

export async function pull() {
  if (pulling || !getPass()) { if (!getPass()) await probe(); return; }
  pulling = true;
  try {
    const res = await fetch(`/api/sync?v=${encodeURIComponent(ver)}`, { headers: headers(), cache: 'no-store' });
    if (!handleStatus(res)) return;
    const j = (await res.json()) as { ver: string; data?: Record<SyncKey, Fields> };
    if (j.data) {
      const firstTime = !read(BASE, null);
      for (const k of SYNC_KEYS) {
        const S = j.data[k] ?? {};
        const B = base[k] ?? {};
        const L = localFields(k);
        let merged: Fields;
        if (firstTime) {
          // first connection: the server wins if it has anything, otherwise this phone's data is uploaded
          merged = Object.keys(S).length ? S : L;
        } else {
          merged = { ...S };
          for (const f of new Set([...Object.keys(L), ...Object.keys(B)])) {
            if (L[f] !== B[f]) { if (L[f] === undefined) delete merged[f]; else merged[f] = L[f]; } // not yet pushed: keep ours
          }
        }
        base[k] = S;
        if (JSON.stringify(merged) !== JSON.stringify(L)) applyLocal(k, merged);
      }
      write(BASE, base);
    }
    ver = j.ver; write(VERK, ver);
    set({ status: 'ok', at: Date.now() });
    await push();
  } catch {
    set({ status: 'offline' });
  } finally { pulling = false; }
}

export async function push() {
  if (!getPass() || state.status === 'off') return;
  if (pushing) { again = true; return; }
  pushing = true;
  try {
    await uploadPendingFiles();
    const changes = SYNC_KEYS.map(k => {
      const L = localFields(k), B = base[k] ?? {};
      const setF: Fields = {};
      for (const [f, v] of Object.entries(L)) if (B[f] !== v) setF[f] = v;
      const del = Object.keys(B).filter(f => !(f in L));
      return { key: k, set: setF, del };
    }).filter(c => Object.keys(c.set).length || c.del.length);
    if (!changes.length) return;
    set({ status: 'syncing' });
    const res = await fetch('/api/sync', { method: 'POST', headers: headers(), body: JSON.stringify({ changes }) });
    if (!handleStatus(res)) return;
    const j = (await res.json()) as { ver: string };
    for (const c of changes) {
      const b = { ...(base[c.key] ?? {}), ...c.set };
      c.del.forEach(f => delete b[f]);
      base[c.key] = b;
    }
    write(BASE, base);
    // if nobody else wrote in between, our version is the latest
    if (Number(j.ver) === Number(ver || 0) + 1) { ver = j.ver; write(VERK, ver); }
    set({ status: 'ok', at: Date.now() });
  } catch {
    set({ status: 'offline' });
  } finally {
    pushing = false;
    if (again) { again = false; schedulePush(); }
  }
}

function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = window.setTimeout(push, 700);
}

/* Files: a PDF or picture added on one phone is uploaded to R2 (private, behind the passcode); the other phone fetches it once and keeps a copy. */
async function uploadPendingFiles() {
  const info = read<Info | null>('tripInfo2', null);
  if (!info) return;
  const lists = ['flights', 'hotels', 'tickets', 'rides'] as const;
  let changed = false;
  for (const l of lists) {
    for (const item of (info[l] ?? []) as { attach: Info['flights'][number]['attach'] }[]) {
      for (const a of item.attach) {
        if (a.kind !== 'file' || a.path) continue;
        const blob = await getFile(a.id).catch(() => undefined);
        if (!blob) continue;
        const ext = a.type === 'application/pdf' ? 'pdf' : (a.type?.split('/')[1] ?? 'bin').replace(/[^\w]/g, '');
        const path = `files/${a.id}.${ext}`;
        const res = await fetch(`/api/file?p=${encodeURIComponent(path)}`, {
          method: 'PUT', headers: { 'content-type': a.type || blob.type, 'x-trip-pass': getPass() }, body: blob,
        });
        if (!res.ok) continue;
        a.path = path;
        changed = true;
      }
    }
  }
  if (changed) { write('tripInfo2', info); dispatchEvent(new CustomEvent('trip-remote', { detail: 'tripInfo2' })); }
}

/** Fetch a synced file this phone doesn't have yet, and keep it. */
export async function fetchRemoteFile(id: string, path: string): Promise<Blob | undefined> {
  if (!getPass()) return undefined;
  const res = await fetch(`/api/file?p=${encodeURIComponent(path)}`, { headers: { 'x-trip-pass': getPass() } }).catch(() => null);
  if (!res?.ok) return undefined;
  const b = await res.blob();
  await putFile(id, b).catch(() => {});
  return b;
}

/** Ask the server whether syncing is set up (used before a passcode is entered). */
async function probe() {
  try {
    const res = await fetch('/api/sync?v=probe', { headers: { 'x-trip-pass': '' }, cache: 'no-store' });
    if (res.status === 501) set({ status: 'off' });
    else set({ status: 'need-pass' });
  } catch { set({ status: 'offline' }); }
}

export async function setPass(p: string) {
  try { localStorage.setItem(PASS, p.trim()); } catch {}
  await pull();
  return state.status;
}

export function startSync() {
  if (started) return;
  started = true;
  base = read(BASE, {});
  ver = read(VERK, '');
  addEventListener('trip-local', e => { if ((SYNC_KEYS as readonly string[]).includes((e as CustomEvent<string>).detail)) schedulePush(); });
  addEventListener('online', () => pull());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) pull(); }, 15000);
  pull();
}
