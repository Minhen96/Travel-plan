import { unflatten, type Fields } from '../lib/syncShape';

/* The trip as a calendar feed (iPhone: Settings → Calendar → Accounts → Add Subscribed Calendar).
   Times are entered in China / Malaysia time (UTC+8). */

type Any = Record<string, any>;
const esc = (s: string) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = (date: string, time: string) => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCHours(h - 8, m);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
};
const day = (date: string) => date.replace(/-/g, '');
const nextDay = (date: string) => day(new Date(new Date(`${date}T00:00:00Z`).getTime() + 864e5).toISOString().slice(0, 10));
const hhmm = (t: string) => /^(\d{1,2})[:：](\d{2})/.exec(t?.trim() ?? '');

function event(uid: string, title: string, date: string, time: string, opts: { note?: string; place?: string; mins?: number; alarm?: number }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const t = hhmm(time);
  const lines = ['BEGIN:VEVENT', `UID:${uid}@trip`, `DTSTAMP:${utc('2026-12-01', '08:00')}`, `SUMMARY:${esc(title)}`];
  if (t) {
    const start = `${t[1]}:${t[2]}`;
    lines.push(`DTSTART:${utc(date, start)}`);
    const end = new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +t[1] - 8, +t[2] + (opts.mins ?? 60)));
    lines.push(`DTEND:${end.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`);
    if (opts.alarm !== undefined) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:-PT${opts.alarm}M`, 'END:VALARM');
  } else {
    lines.push(`DTSTART;VALUE=DATE:${day(date)}`, `DTEND;VALUE=DATE:${nextDay(date)}`);
    // all-day: remind at 9:00 that morning
    if (opts.alarm !== undefined) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT9H', 'END:VALARM');
  }
  if (opts.note) lines.push(`DESCRIPTION:${esc(opts.note)}`);
  if (opts.place) lines.push(`LOCATION:${esc(opts.place)}`);
  lines.push('END:VEVENT');
  return lines;
}

export function calendar(docs: Record<string, Fields>) {
  const prep = unflatten(docs.tripPrep2 ?? {}) as Any;
  const info = unflatten(docs.tripInfo2 ?? {}) as Any;
  const out: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//trip//jiangnan//ZH', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:江南行程', 'X-WR-TIMEZONE:Asia/Shanghai', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H'];
  for (const t of (prep.todos ?? []) as Any[]) {
    if (t.done || !t.date) continue;
    out.push(...event(`todo-${t.id}`, `${t.important ? '‼️ ' : ''}${t.text}`, t.date, t.time ?? '', { alarm: 0, mins: 15 }));
  }
  for (const f of (info.flights ?? []) as Any[]) {
    out.push(...event(`flight-${f.id}`, `✈️ ${[f.label, f.no].filter(Boolean).join(' ')}`, f.date, f.time ?? '', {
      note: [`${f.from ?? ''} → ${f.to ?? ''}`, f.note].filter(Boolean).join('\n'), place: f.from, alarm: 180, mins: 120,
    }));
  }
  for (const [list, icon] of [['tickets', '🎟️'], ['rides', '🚄']] as const) {
    for (const e of (info[list] ?? []) as Any[]) {
      out.push(...event(`${list}-${e.id}`, `${icon} ${e.title}`, e.date, e.time ?? '', { note: [e.code, e.note].filter(Boolean).join('\n'), place: e.place, alarm: 60 }));
    }
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}
