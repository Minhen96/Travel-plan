import { CR, DAYS, HERO, PH, cityOf, type Day } from './data';
import { DESC } from './places';
import type { Attach } from './info';

/* The itinerary as an editable, synced document ("tripPlan"). lib/data.ts is only the starting point. */
export type City = Day['c'];
export type PlanDay = { id: string; date: string; wk: string; c: City; theme: string; must: string[]; stay: string; cover?: Attach };
export type PlanStop = {
  id: string; day: string; time: string; name: string; note: string; desc: string; alt: string;
  city: string; nav: string[]; altNav: string[]; photos: Attach[];
};
export type Plan = { v: 1; days: PlanDay[]; stops: PlanStop[]; patches?: string[] };
export type VDay = PlanDay & { m: string; d: string; stops: PlanStop[] };

export const CITY_OPTS: [City, string][] = [['hz', '杭州'], ['sh', '上海'], ['sz', '苏州'], ['dis', '迪士尼'], ['home', '回程']];
export const cityName = (c: City) => CITY_OPTS.find(([k]) => k === c)?.[1] ?? '';
const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const weekday = (iso: string) => (iso ? WK[new Date(`${iso}T00:00:00`).getDay()] : '');

/** A photo shipped with the app (public/img), as an attachment. */
export const builtin = (id: string): Attach => ({ id, kind: 'link', url: `/img/${id}.jpg`, title: PH[id.replace(/\d+$/, '')] ?? '' });
export const photoCredit = (a?: Attach) => (a && CR[a.id] ? `照片 ${CR[a.id]}${CR[a.id].includes('Wikimedia') ? '' : ' · Wikimedia Commons'}` : '');

export function seedPlan(): Plan {
  const days: PlanDay[] = DAYS.map(d => ({
    id: d.id,
    date: `${Number(d.m) === 12 ? 2026 : 2027}-${d.m.padStart(2, '0')}-${d.d.padStart(2, '0')}`,
    wk: d.wk, c: d.c, theme: d.theme, must: d.must, stay: d.stay,
    cover: HERO[d.id] ? builtin(HERO[d.id]) : undefined,
  }));
  const stops: PlanStop[] = DAYS.flatMap(d => d.stops.map(([time, name, note, alt, nav, photos], i) => ({
    id: `${d.id}-${i}`, day: d.id, time, name, note, alt,
    desc: photos[0] ? DESC[photos[0]] ?? '' : '',
    city: cityOf(d, i),
    nav: alt ? nav.slice(0, 1) : nav,
    altNav: alt ? nav.slice(1) : [],
    photos: photos.flatMap(k => [1, 2].filter(n => CR[`${k}${n}`]).map(n => builtin(`${k}${n}`))),
  })));
  return applyPlanPatches({ v: 1, days, stops }) ?? { v: 1, days, stops };
}

/** One-off changes to itineraries already saved on phones (and synced). Each runs once, by name. Returns null if nothing to do. */
export function applyPlanPatches(plan: Plan): Plan | null {
  const done = plan.patches ?? [];
  let p = plan, changed = false;
  if (!done.includes('d1230-hotel-first')) {
    const stops = [...p.stops];
    const k = stops.findIndex(s => s.id === 'd1230-0');
    if (k >= 0 && !stops.some(s => s.id === 'd1230-hotel')) {
      stops[k] = {
        ...stops[k], time: '13:10', name: '萧山机场 → 酒店',
        note: '13:10 落地，出关拿行李后直接去酒店。地铁 19 号线到西湖文化广场转 1 号线；打车到湖滨约 ¥150–180',
        nav: ['铂思湾酒店 湖滨涌金广场店'],
      };
      stops.splice(k + 1, 0, {
        id: 'd1230-hotel', day: 'd1230', time: '14:30', name: '入住铂思湾酒店，放行李',
        note: '还没到入住时间就先寄存行李，休息一下再出门', desc: '', alt: '', city: '杭州',
        nav: ['铂思湾酒店 湖滨涌金广场店'], altNav: [], photos: [],
      });
    }
    p = { ...p, stops, patches: [...(p.patches ?? []), 'd1230-hotel-first'] };
    changed = true;
  }
  if (!(p.patches ?? []).includes('d0101-evening-train')) {
    let stops = [...p.stops];
    const set = (id: string, v: Partial<PlanStop>) => { stops = stops.map(x => (x.id === id ? { ...x, ...v } : x)); };
    const add = (afterId: string, st: PlanStop) => {
      if (stops.some(x => x.id === st.id)) return;
      const k = stops.findIndex(x => x.id === afterId);
      stops.splice(k >= 0 ? k + 1 : stops.length, 0, st);
    };
    const blank = { desc: '', alt: '', altNav: [], photos: [] };
    if (stops.some(x => x.id === 'd0101-0')) {
      add('d0101-x', { id: 'd0101-out', day: 'd0101', time: '9:00', name: '退房，行李寄存前台', note: '12:00 前要退房，出门坐船前先办好，晚上回来拿', city: '杭州', nav: ['铂思湾酒店 湖滨涌金广场店'], ...blank });
      // put check-out first
      stops = [...stops.filter(x => x.id === 'd0101-out'), ...stops.filter(x => x.id !== 'd0101-out')];
      set('d0101-1', { alt: '', altNav: [] });
      set('d0101-2', { time: '12:30', name: '午饭', note: '湖滨或河坊街一带', alt: '', nav: [], altNav: [] });
      add('d0101-2', { id: 'd0101-pm', day: 'd0101', time: '14:00', name: '雷峰塔 + 苏堤', note: '下午不赶车，慢慢走；冷的话去湖滨银泰 in77 逛逛', city: '杭州', nav: ['雷峰塔', '苏堤'], desc: '', alt: '湖滨银泰 in77', altNav: ['湖滨银泰in77'], photos: [] });
      set('d0101-3', { time: '18:15', name: '拿行李 → 杭州东站', note: '地铁 1 号线定安路站直达火车东站，约 25 分钟；18:45 前到站', alt: '打车约 25 分钟', nav: ['杭州东站'], altNav: [] });
      add('d0101-3', { id: 'd0101-train', day: 'd0101', time: '19:09', name: 'G7566 杭州东 → 上海虹桥', note: '20:02 到 · 检票口 17A · 刷护照进站\n订单 1433817419912081', city: '杭州', nav: ['杭州东站'], ...blank });
      set('d0101-4', { time: '20:05', name: '到上海，入住酒店', note: '虹桥站坐 10 号线到天潼路或四川北路，约 50 分钟，21:00 左右到酒店', alt: '', altNav: [] });
      set('d0101-5', { time: '21:30', name: '北外滩散步（不累再去）', note: '放下行李走 20 分钟到北外滩看陆家嘴夜景；累了就早点睡', alt: '' , altNav: [] });
      stops = stops.filter(x => x.id !== 'd0101-6' && x.id !== 'd0101-7');
    }
    const days = p.days.map(d => (d.id === 'd0101' ? { ...d, theme: '西湖坐船 → 雷峰塔苏堤 → 晚上高铁去上海', must: ['12:00 前退房', '18:15 拿行李去车站', 'G7566 19:09'] } : d));
    p = { ...p, days, stops, patches: [...(p.patches ?? []), 'd0101-evening-train'] };
    changed = true;
  }
  return changed ? p : null;
}

export function viewDays(plan: Plan): VDay[] {
  return [...plan.days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => {
      const [, m, dd] = d.date.split('-');
      return { ...d, m: String(Number(m)), d: String(Number(dd)), stops: plan.stops.filter(s => s.day === d.id) };
    });
}
