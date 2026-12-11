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
export type Plan = { v: 1; days: PlanDay[]; stops: PlanStop[] };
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
  return { v: 1, days, stops };
}

export function viewDays(plan: Plan): VDay[] {
  return [...plan.days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => {
      const [, m, dd] = d.date.split('-');
      return { ...d, m: String(Number(m)), d: String(Number(dd)), stops: plan.stops.filter(s => s.day === d.id) };
    });
}
