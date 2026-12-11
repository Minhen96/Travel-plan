import { uid } from './prep';

export type Attach = { id: string; kind: 'link' | 'file'; title: string; url?: string; type?: string; size?: number; path?: string };
export type Flight = { id: string; label: string; no: string; date: string; time: string; from: string; to: string; note: string; attach: Attach[] };
export type Hotel = { id: string; city: string; name: string; dates: string; address: string; note: string; attach: Attach[]; cover?: Attach };
export type Entry = { id: string; title: string; date: string; time: string; city: string; place: string; code: string; note: string; attach: Attach[] };
export type Net = { provider: string; plan: string; until: string; checkUrl: string; note: string };
export type Info = { v: 1; flights: Flight[]; hotels: Hotel[]; tickets?: Entry[]; rides?: Entry[]; net?: Net; ridesTip?: string };

const entry = (v: Partial<Entry>): Entry => ({ id: uid(), title: '', date: '', time: '', city: '', place: '', code: '', note: '', attach: [], ...v });
export const blankEntry = () => entry({});

/** 门票 / 交通 / 网络 — added to stores made before these pages existed. */
export function seedExtras(): Required<Pick<Info, 'tickets' | 'rides' | 'net'>> {
  return {
    tickets: [
      entry({ title: '灵隐飞来峰 · 下午场', date: '2026-12-31', time: '11:00', city: '杭州', place: '灵隐寺', note: '小程序「杭州灵隐飞来峰」预约，12/24 8:00 开放；一个手机号最多 5 人。带护照原件。' }),
      entry({ title: '上海博物馆东馆', date: '2027-01-03', city: '上海', place: '上海博物馆东馆', note: '小程序「上海博物馆参观预约」，12/27 起可约。带护照。' }),
      entry({ title: '黄浦江夜游船', date: '2027-01-03', time: '18:30', city: '上海', note: '携程买，选夜航。' }),
      entry({ title: '上海迪士尼', date: '2027-01-05', city: '上海', place: '上海迪士尼乐园', note: '官方 App 买，实名护照；12/29 23:59 前可全额退。' }),
    ],
    rides: [
      entry({ title: '高铁 杭州东 → 上海虹桥', date: '2027-01-01', time: '15:00', city: '杭州', place: '杭州东站', note: '12/18 开售，12306 设提醒，没抢到就候补。刷护照进站，走人工通道。' }),
      entry({ title: '高铁 上海站 → 苏州站', date: '2027-01-04', city: '上海', place: '上海站', note: '12/21 开售。' }),
      entry({ title: '高铁 苏州站 → 上海站', date: '2027-01-04', time: '20:30', city: '苏州', place: '苏州站', note: '20:30 左右的车，和去程一起买。' }),
    ],
    net: { provider: '', plan: '', until: '', checkUrl: '', note: '' },
  };
}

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
