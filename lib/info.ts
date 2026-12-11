import { uid } from './prep';

export type Attach = { id: string; kind: 'link' | 'file'; title: string; url?: string; type?: string; size?: number };
export type Flight = { id: string; label: string; no: string; date: string; time: string; from: string; to: string; note: string; attach: Attach[] };
export type Hotel = { id: string; city: string; name: string; dates: string; address: string; note: string; attach: Attach[] };
export type Info = { v: 1; flights: Flight[]; hotels: Hotel[] };

/** First run: the trip's known flights and hotels. */
export function seedInfo(): Info {
  let outNo = '';
  try { outNo = JSON.parse(localStorage.getItem('tripMe') || '{}').outflight || ''; } catch {}
  return {
    v: 1,
    flights: [
      { id: uid(), label: '去程', no: outNo, date: '2026-12-30', time: '', from: '', to: '杭州萧山', note: '', attach: [] },
      { id: uid(), label: '回程', no: '9C6515', date: '2027-01-07', time: '16:40', from: '上海浦东 T2', to: '', note: '春秋航空。值机在 T2 J19–J34 柜台（以当天为准），13:30 前到。', attach: [] },
    ],
    hotels: [
      { id: uid(), city: '杭州', name: '铂思湾酒店（湖滨涌金广场店）', dates: '12/30 – 1/1 · 2 晚', address: '湖滨涌金广场，走 5 分钟到西湖', note: '在跨年管控区外面，12/31 晚上可以走路回。', attach: [] },
      { id: uid(), city: '上海', name: '如家精选酒店（上海外滩四川北路地铁站店）', dates: '1/1 – 1/7 · 6 晚 · Agoda', address: '上海市静安区河南北路 461 号', note: '10 号线四川北路站走 8 分钟；12 号线天潼路站去北外滩。\n自助早餐 7:00–10:00，¥38 / 人。\n有洗衣房，可免费寄存行李。', attach: [] },
    ],
  };
}

const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const shortDate = (iso: string) => {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()} ${WK[d.getDay()]}`;
};
export const fileSize = (n = 0) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/* ---------- files (PDFs, screenshots) live in this browser's IndexedDB ---------- */
const db = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open('trip-files', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const run = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const d = await db();
  return new Promise<T>((res, rej) => {
    const req = fn(d.transaction('files', mode).objectStore('files'));
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
};
export const putFile = (id: string, blob: Blob) => run('readwrite', s => s.put(blob, id));
export const getFile = (id: string) => run<Blob | undefined>('readonly', s => s.get(id));
export const delFile = (id: string) => run('readwrite', s => s.delete(id));
