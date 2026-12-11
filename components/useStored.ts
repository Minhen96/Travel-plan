'use client';
import { useEffect, useRef, useState } from 'react';

/** State kept in this browser's localStorage. Loads after mount so server and client HTML match.
 *  Saves fire a "trip-local" event (the sync engine listens); a "trip-remote" event reloads the value. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const lastWritten = useRef<string | null>(null);
  useEffect(() => {
    const load = () => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) { lastWritten.current = raw; setValue(JSON.parse(raw) as T); }
      } catch {}
    };
    load();
    setReady(true);
    const onRemote = (e: Event) => { if ((e as CustomEvent<string>).detail === key) load(); };
    // another component saved the same key: pick it up (skipped when it was this hook's own save)
    const onLocal = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== key) return;
      try { if (localStorage.getItem(key) !== lastWritten.current) load(); } catch {}
    };
    addEventListener('trip-remote', onRemote);
    addEventListener('trip-local', onLocal);
    return () => { removeEventListener('trip-remote', onRemote); removeEventListener('trip-local', onLocal); };
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      const raw = JSON.stringify(value);
      if (raw === lastWritten.current) return; // unchanged, e.g. just reloaded from a sync
      localStorage.setItem(key, raw);
      lastWritten.current = raw;
      dispatchEvent(new CustomEvent('trip-local', { detail: key }));
    } catch {}
  }, [key, value, ready]);
  return [value, setValue, ready] as const;
}
