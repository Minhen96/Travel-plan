import { PACK, TODO } from './data';

export type Todo = { id: string; text: string; date: string; time: string; done: boolean; important?: boolean };
export type Person = { id: string; name: string };
export type PackItem = { id: string; who: string; text: string; done: boolean; important?: boolean };
export type Prep = { v: 2; todos: Todo[]; people: Person[]; pack: PackItem[] };

export const uid = () => Math.random().toString(36).slice(2, 9);

// The original list's "when" labels, turned into dates (YYYY-MM-DD). Empty = 未定日期.
const WHEN: Record<string, [date: string, time?: string]> = {
  '现在': ['2026-12-11'],
  '12/18': ['2026-12-18'],
  '12/21': ['2026-12-21'],
  '12/24 8:00': ['2026-12-24', '08:00'],
  '12/27 起': ['2026-12-27'],
  '出发前三天': ['2026-12-27'],
  '出发前': ['2026-12-29'],
};

// Packing: personal items go to each traveller, the rest to 共用.
const PERSONAL = new Set([0, 1, 2, 3, 5, 7]);

/** First run: build from lib/data.ts, keeping any ticks made in the earlier version (key "tripPrep"). */
export function seed(): Prep {
  let old: Record<string, boolean> = { t1: true };
  try { old = { ...old, ...JSON.parse(localStorage.getItem('tripPrep') || '{}') }; } catch {}
  const todos: Todo[] = TODO.map(([when, text], i) => {
    const [date, time] = WHEN[when] ?? [''];
    return { id: uid(), text, date, time: time ?? '', done: !!old[`t${i}`] };
  });
  const people: Person[] = [{ id: 'me', name: '我' }, { id: 'her', name: '女朋友' }, { id: 'both', name: '共用' }];
  const pack: PackItem[] = PACK.flatMap((text, i) =>
    (PERSONAL.has(i) ? ['me', 'her'] : ['both']).map(who => ({ id: uid(), who, text, done: !!old[`p${i}`] })));
  return { v: 2, todos, people, pack };
}

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** "今天" / "明天" / "12月18日 周五" */
export function dayLabel(date: string, today: string) {
  if (!date) return '未定日期';
  const d = new Date(`${date}T00:00:00`);
  const t = new Date(`${today}T00:00:00`);
  const diff = Math.round((d.getTime() - t.getTime()) / 864e5);
  const base = `${d.getMonth() + 1}月${d.getDate()}日 ${WK[d.getDay()]}`;
  return diff === 0 ? `今天 · ${base}` : diff === 1 ? `明天 · ${base}` : base;
}
