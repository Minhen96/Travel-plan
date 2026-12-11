'use client';
import { useEffect, useState } from 'react';
import { getFile, type Attach } from '@/lib/info';
import { fetchRemoteFile } from './sync';

/** Object URLs for stored files (IndexedDB, or fetched once from R2), released when no longer shown. */
export function useFileUrls(items: (Attach | undefined)[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const files = items.filter((a): a is Attach => !!a && a.kind === 'file');
  const sig = files.map(a => `${a.id}|${a.path ?? ''}`).join();
  useEffect(() => {
    let live = true;
    const made: string[] = [];
    (async () => {
      const out: Record<string, string> = {};
      for (const a of files) {
        let b = await getFile(a.id).catch(() => undefined);
        if (!b && a.path) b = await fetchRemoteFile(a.id, a.path);
        if (b) { out[a.id] = URL.createObjectURL(b); made.push(out[a.id]); }
      }
      if (live) setUrls(out);
    })();
    return () => { live = false; made.forEach(u => URL.revokeObjectURL(u)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return urls;
}

export const hrefOf = (a: Attach | undefined, urls: Record<string, string>) => (!a ? undefined : a.kind === 'link' ? a.url : urls[a.id]);
