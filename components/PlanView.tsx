'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { uid } from '@/lib/prep';
import { applyPlanPatches, cityName, photoCredit, seedPlan, viewDays, weekday, type Plan, type PlanDay, type PlanStop, type VDay } from '@/lib/plan';
import { startHash } from '@/lib/startHash';
import { Lightbox } from './Photos';
import { Chevron, IconAlt, IconNav, IconPlus } from './Icons';
import { DayEditSheet, StopEditSheet, clean } from './PlanEdit';
import { hrefOf, useFileUrls } from './useFileUrls';
import WindowModal from './WindowModal';
import DayOverview from './DayOverview';
import StopModal, { noteCount, type StopNotes } from './StopDetail';
import { useStored } from './useStored';

// the days on screen; set on every render of PlanBody so the hash helpers below see edits
let DAYS: VDay[] = [];
const dayIndex = (id: string) => DAYS.findIndex(d => d.id === id.split('/')[0]);
/** "#d0104/1" → { d, s } for an open stop, or null */
const stopFromHash = (h: string) => {
  const [id, s] = h.replace(/^#/, '').split('/');
  const d = dayIndex(id);
  const n = Number(s);
  return d >= 0 && s !== undefined && Number.isInteger(n) && DAYS[d].stops[n] ? { d, s: n } : null;
};

export default function PlanView(props: { active: boolean; rootSignal: number }) {
  const [plan, setPlan, ready] = useStored<Plan | null>('tripPlan', null);
  const [notes, setNotes, notesReady] = useStored<Record<string, StopNotes>>('tripStopNotes', {});
  useEffect(() => {
    if (ready && !plan) setPlan(seedPlan());
    else if (plan) { const patched = applyPlanPatches(plan); if (patched) setPlan(patched); }
  }, [ready, plan, setPlan]);
  // notes used to be keyed "d0104:1"; stops now have ids "d0104-1"
  useEffect(() => {
    if (!notesReady || !Object.keys(notes).some(k => /^d\d+:\d+$/.test(k))) return;
    setNotes(n => Object.fromEntries(Object.entries(n).map(([k, v]) => [k.replace(/^(d\d+):(\d+)$/, '$1-$2'), v])));
  }, [notesReady, notes, setNotes]);
  if (!plan) return null;
  return <PlanBody {...props} plan={plan} setPlan={setPlan} notes={notes} setNotes={setNotes} />;
}

type SetPlan = (f: (p: Plan | null) => Plan | null) => void;
function PlanBody({ active, rootSignal, plan, setPlan, notes, setNotes }: {
  active: boolean; rootSignal: number; plan: Plan; setPlan: SetPlan;
  notes: Record<string, StopNotes>; setNotes: (f: (n: Record<string, StopNotes>) => Record<string, StopNotes>) => void;
}) {
  DAYS = viewDays(plan);
  const days = DAYS;
  const now = useNow();
  const todayIso = isoDate(now);
  const daysRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const curRef = useRef(0);
  curRef.current = cur;
  const [open, setOpen] = useState<{ d: number; s: number } | null>(null);
  const [lb, setLb] = useState<number | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  const first = useRef(true);
  const openRef = useRef(open);
  openRef.current = open;
  const pushed = useRef(false);
  // day overview: #<day>/overview
  const [overview, setOverview] = useState<string | null>(null);
  const overviewRef = useRef(overview);
  overviewRef.current = overview;
  const ovPushed = useRef(false);
  const openOverview = (id: string) => {
    history.pushState(null, '', `#${id}/overview`);
    ovPushed.current = true;
    setOverview(id);
  };
  const closeOverview = useCallback(() => {
    if (!overviewRef.current) return;
    if (openRef.current) return; // a stop is open on top; it closes first
    if (ovPushed.current) { ovPushed.current = false; history.back(); return; }
    history.replaceState(null, '', `#${overviewRef.current}`);
    setOverview(null);
  }, []);

  // a stop opens at #<day>/<stop>, so the phone's back gesture closes it
  const showList = useCallback(() => setOpen(null), []);
  const openStop = (d: number, s: number) => {
    history.pushState(null, '', `#${DAYS[d].id}/${s}`);
    pushed.current = true;
    setOpen({ d, s });
  };
  const closeStop = useCallback(() => {
    if (!openRef.current) return;
    if (pushed.current) { pushed.current = false; history.back(); return; }
    history.replaceState(null, '', `#${DAYS[openRef.current?.d ?? curRef.current].id}`);
    showList();
  }, [showList]);
  const stepStop = (s: number) => {
    if (!open) return;
    history.replaceState(null, '', `#${DAYS[open.d].id}/${s}`);
    setOpen({ d: open.d, s });
  };
  useEffect(() => {
    const onPop = () => {
      const st = stopFromHash(location.hash);
      if (!location.hash.includes('/overview') && !st && overviewRef.current) { ovPushed.current = false; setOverview(null); }
      if (st) { setOpen(st); return; }
      pushed.current = false;
      if (openRef.current) showList();
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, [showList]);
  // tapping 行程 again while a stop is open goes back to the day
  const firstSignal = useRef(rootSignal);
  useEffect(() => {
    if (rootSignal === firstSignal.current) return;
    if (openRef.current) closeStop();
    else scrollTo({ top: 0, behavior: 'smooth' });
  }, [rootSignal, closeStop]);

  // the swiper is as tall as the day on screen, so the page scrolls by that day's length
  useEffect(() => {
    const el = daysRef.current;
    if (!el) return;
    const measure = () => { const d = el.children[curRef.current] as HTMLElement | undefined; if (d?.offsetHeight) setH(d.offsetHeight); };
    const ro = new ResizeObserver(measure);
    Array.from(el.children).forEach(c => ro.observe(c));
    measure();
    return () => ro.disconnect();
  }, []);

  const go = useCallback((i: number, smooth = true) => {
    const el = daysRef.current;
    if (!el) return;
    const k = Math.max(0, Math.min(DAYS.length - 1, i));
    el.scrollTo({ left: k * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // start on: #day in URL → today's date during the trip → last viewed → first day
  useEffect(() => {
    const now = new Date();
    const today = DAYS.findIndex(d => `${d.m}/${d.d}` === `${now.getMonth() + 1}/${now.getDate()}`);
    let saved = -1;
    try { saved = dayIndex(localStorage.getItem('tripDay') || ''); } catch {}
    const fromHash = dayIndex(startHash.slice(1));
    const k = fromHash >= 0 ? fromHash : today >= 0 ? today : saved >= 0 ? saved : 0;
    setCur(k);
    requestAnimationFrame(() => go(k, false));
    const st = stopFromHash(startHash);
    if (st) { setOpen(st); history.replaceState(null, '', startHash); }
    const [hid, sub] = startHash.slice(1).split('/');
    if (sub === 'overview' && dayIndex(hid) >= 0) { setOverview(DAYS[dayIndex(hid)].id); history.replaceState(null, '', startHash); }
  }, [go]);

  const mounted = useRef(false);
  useEffect(() => {
    // re-align after switching back to this tab (a hidden scroller loses its position)
    if (!mounted.current) { mounted.current = true; return; }
    if (active) requestAnimationFrame(() => go(curRef.current, false));
  }, [active, go]);

  useEffect(() => {
    const onHash = () => { const k = dayIndex(location.hash.slice(1)); if (k >= 0) go(k); };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, [go]);

  useEffect(() => {
    const el = daysRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (el.clientWidth) setCur(Math.round(el.scrollLeft / el.clientWidth)); }); };
    const onResize = () => go(Math.round(el.scrollLeft / el.clientWidth), false);
    el.addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    return () => { el.removeEventListener('scroll', onScroll); removeEventListener('resize', onResize); };
  }, [go]);

  useEffect(() => {
    const el = daysRef.current, d = el?.children[cur] as HTMLElement | undefined;
    if (d?.offsetHeight) setH(d.offsetHeight);
    if (first.current) { first.current = false; return; }
    // new day: if we were scrolled down into the previous day, start this one from its top
    if (el && active) {
      const navH = navRef.current?.offsetHeight ?? 0;
      const top = el.getBoundingClientRect().top + scrollY - navH;
      if (scrollY > top) scrollTo({ top, behavior: 'instant' as ScrollBehavior });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  useEffect(() => {
    const id = DAYS[cur]?.id;
    if (!id) return;
    try { localStorage.setItem('tripDay', id); } catch {}
    if (active && !openRef.current && !overviewRef.current) history.replaceState(null, '', `#${id}`);
    const strip = stripRef.current, b = strip?.children[cur] as HTMLElement | undefined;
    if (strip && b) strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
  }, [cur, active]);

  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (open || lb !== null || (e.target as HTMLElement).matches('input, textarea')) return;
      if (e.key === 'ArrowLeft') go(cur - 1);
      if (e.key === 'ArrowRight') go(cur + 1);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [active, cur, open, lb, go]);

  const day = open ? DAYS[open.d] ?? null : null;
  const stop = open && day ? day.stops[open.s] ?? null : null;
  const stopUrls = useFileUrls(stop?.photos ?? []);
  const sheetPics = (stop?.photos ?? []).map(p => ({ id: p.id, src: hrefOf(p, stopUrls) ?? '', lab: p.title || stop?.name || '' }));
  const closeLb = useCallback(() => setLb(null), []);

  // editing
  const [editStop, setEditStop] = useState<string | null>(null);
  const [editDay, setEditDay] = useState<string | null>(null);
  const patchStop = (id: string, v: Partial<PlanStop>) => setPlan(p => p && { ...p, stops: p.stops.map(s => (s.id === id ? { ...s, ...v } : s)) });
  const patchDay = (id: string, v: Partial<PlanDay>) => setPlan(p => p && { ...p, days: p.days.map(d => (d.id === id ? { ...d, ...v } : d)) });
  const moveStop = (id: string, dir: -1 | 1) => setPlan(p => {
    if (!p) return p;
    const st = p.stops.find(s => s.id === id);
    if (!st) return p;
    const same = p.stops.filter(s => s.day === st.day);
    const k = same.indexOf(st), j = k + dir;
    if (j < 0 || j >= same.length) return p;
    const other = same[j];
    const arr = [...p.stops];
    const a = arr.indexOf(st), b = arr.indexOf(other);
    [arr[a], arr[b]] = [arr[b], arr[a]];
    return { ...p, stops: arr };
  });
  const addStop = (dayId: string) => {
    const id = `s-${uid()}`;
    setPlan(p => p && { ...p, stops: [...p.stops, { id, day: dayId, time: '', name: '', note: '', desc: '', alt: '', city: cityName(p.days.find(d => d.id === dayId)?.c ?? 'sh'), nav: [], altNav: [], photos: [] }] });
    setEditStop(id);
  };
  const addDay = () => {
    const last = days[days.length - 1];
    const next = last ? new Date(new Date(`${last.date}T00:00:00`).getTime() + 864e5) : new Date();
    const date = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
    const id = `day-${uid()}`;
    setPlan(p => p && { ...p, days: [...p.days, { id, date, wk: weekday(date), c: last?.c ?? 'sh', theme: '新的一天', must: [], stay: last?.stay ?? '' }] });
    setEditDay(id);
    requestAnimationFrame(() => requestAnimationFrame(() => go(days.length)));
  };
  const editingStop = plan.stops.find(s => s.id === editStop) ?? null;
  const editingDay = days.find(d => d.id === editDay) ?? null;

  return (
    <>
      <StopModal day={day} index={open?.s ?? 0}
        notes={stop ? notes[stop.id] ?? {} : {}}
        onNotes={n => stop && setNotes(all => ({ ...all, [stop.id]: n }))}
        onClose={closeStop} onStep={stepStop} onPhoto={setLb} onEdit={() => stop && setEditStop(stop.id)} />
      <div className="nav" ref={navRef}>
      <nav className="strip" ref={stripRef} aria-label="选择日期">
        {days.map((d, i) => (
          <button key={d.id} className="date" aria-current={i === cur ? 'date' : undefined} onClick={() => go(i)} aria-label={`${d.m}月${d.d}日 ${cityName(d.c)}`}>
            <small>{d.wk.slice(0, 2)}</small>
            <b className="tnum">{d.d}</b>
          </button>
        ))}
        <button className="date addDate" onClick={addDay} aria-label="加一天"><small>加一天</small><b><IconPlus /></b></button>
      </nav>
      </div>
      <div className="days" ref={daysRef} style={h ? { height: h } : undefined}>
        {days.map((d, i) => (
          <DayPage key={d.id} day={d} index={i} notes={notes} onOpen={s => openStop(i, s)}
            now={now} todayIso={todayIso} first={i === 0 ? days[0] : undefined} tomorrow={days[i + 1]}
            onAddStop={() => addStop(d.id)} onEditDay={() => setEditDay(d.id)} onOverview={() => openOverview(d.id)} />
        ))}
      </div>

      <WindowModal open={!!overview} onClose={closeOverview} label="这一天的安排">
        {overview && days.find(d => d.id === overview) && (
          <DayOverview day={days.find(d => d.id === overview)!}
            onStop={s => openStop(days.findIndex(d => d.id === overview), s)}
            onEdit={() => setEditDay(overview)} />
        )}
      </WindowModal>
      <Lightbox pics={sheetPics} start={lb} onClose={closeLb} />
      <StopEditSheet stop={editingStop} days={days}
        onPatch={v => editingStop && patchStop(editingStop.id, v)}
        onMove={dir => editingStop && moveStop(editingStop.id, dir)}
        onDelete={() => {
          if (!editingStop) return;
          if (open) closeStop();
          setPlan(p => p && { ...p, stops: p.stops.filter(s => s.id !== editingStop.id) });
          setEditStop(null);
        }}
        onClose={() => setEditStop(null)} />
      <DayEditSheet day={editingDay}
        onPatch={v => editingDay && patchDay(editingDay.id, v)}
        onDelete={() => {
          if (!editingDay) return;
          setPlan(p => p && { ...p, days: p.days.filter(d => d.id !== editingDay.id), stops: p.stops.filter(s => s.day !== editingDay.id) });
          setEditDay(null);
        }}
        onClose={() => setEditDay(null)} />
    </>
  );
}

function DayPage({ day, index, notes, onOpen, onAddStop, onEditDay, onOverview, now, todayIso, first, tomorrow }: {
  day: VDay; index: number; notes: Record<string, StopNotes>; onOpen: (s: number) => void; onAddStop: () => void; onEditDay: () => void; onOverview: () => void;
  now: Date; todayIso: string; first?: VDay; tomorrow?: VDay;
}) {
  const isToday = day.date === todayIso;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nextIdx = isToday ? day.stops.findIndex(s => (mins(s.time) ?? -1) >= nowMin) : -1;
  const daysToGo = first && todayIso < first.date ? Math.round((new Date(`${first.date}T00:00:00`).getTime() - new Date(`${todayIso}T00:00:00`).getTime()) / 864e5) : 0;
  const urls = useFileUrls([day.cover, ...day.stops.map(s => s.photos[0])]);
  const cover = hrefOf(day.cover, urls);
  const must = clean(day.must);
  return (
    <section className="day" aria-label={`${day.m}月${day.d}日`}>
      <div className="inner">
        <button className="hero" onClick={onOverview} aria-label={`第 ${index + 1} 天：${day.theme}`}>
          {cover && <img src={cover} alt="" width={508} height={339} loading={index < 2 ? 'eager' : 'lazy'} decoding="async" />}
          <span className="heroText">
            <small>{`${day.m}月${day.d}日 · ${day.wk} · ${cityName(day.c)}`}</small>
            <h2>{day.theme}</h2>
          </span>
        </button>
        {daysToGo > 0 && <div className="countdown"><b className="tnum">{daysToGo}</b> 天后出发</div>}
        {isToday && <NowCard day={day} nextIdx={nextIdx} nowMin={nowMin} tomorrow={tomorrow} onOpen={onOpen} />}
        {must.length > 0 && <div className="notes">{must.map(m => <span key={m} className="pill">{m}</span>)}</div>}

        <div className="section">
          <h2>{day.stay ? `今晚住 ${day.stay}` : '回家'}</h2>
          <div className="group">
            {day.stops.map((s, k) => {
              const thumb = hrefOf(s.photos[0], urls);
              const n = noteCount(notes[s.id]);
              return (
                <button key={s.id} className={`row stopRow${isToday && (nextIdx === -1 ? k < day.stops.length - 1 : k < nextIdx - 1) && mins(s.time) !== null ? ' past' : ''}${isToday && k === nextIdx ? ' next' : ''}`} onClick={() => onOpen(k)}>
                  <span className="time tnum">{s.time}</span>
                  <span className="main">
                    <span className="title">{s.name || '未命名'}</span>
                    {s.note && <span className="sub">{s.note}</span>}
                    {(s.alt || n > 0) && (
                      <span className="tags">
                        {s.alt && <span className="tag alt"><IconAlt /><span>备选 · {s.alt}</span></span>}
                        {n > 0 && <span className="tag mine">已记 {n} 条</span>}
                      </span>
                    )}
                  </span>
                  {thumb ? <img className="thumb" src={thumb} alt="" width={56} height={56} loading="lazy" decoding="async" /> : <Chevron />}
                </button>
              );
            })}
            <button className="row addRow" onClick={onAddStop}><IconPlus className="addIcon" /><span className="addText">添加一站</span></button>
          </div>
          <button className="linkBtn dayEdit" onClick={onEditDay}>编辑这一天（日期、主题、封面、提醒）</button>
          {cover && day.cover && photoCredit(day.cover) && <p className="foot">{`封面${photoCredit(day.cover)}`}</p>}
        </div>
      </div>
    </section>
  );
}

/** "13:10" → minutes since midnight; null for "到达", "上午"… */
function mins(t: string) {
  const m = /^(\d{1,2})[:：](\d{2})/.exec(t.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    const vis = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return now;
}
const span = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} 小时${m % 60 ? ` ${m % 60} 分` : ''}` : `${m} 分钟`);

/** On the day itself: what's next, how long until it, one tap to navigate. */
function NowCard({ day, nextIdx, nowMin, tomorrow, onOpen }: { day: VDay; nextIdx: number; nowMin: number; tomorrow?: VDay; onOpen: (i: number) => void }) {
  const next = nextIdx >= 0 ? day.stops[nextIdx] : undefined;
  const place = next ? clean(next.nav)[0] : undefined;
  if (!next) {
    const t = tomorrow?.stops[0];
    return (
      <div className="nowCard">
        <div className="nowKicker">今天的行程走完了</div>
        {t ? <div className="nowTitle">{`明天 ${t.time} ${t.name}`}</div> : <div className="nowTitle">好好休息</div>}
        {tomorrow?.stay && <div className="nowSub">{`明晚住 ${tomorrow.stay}`}</div>}
      </div>
    );
  }
  const left = (mins(next.time) ?? nowMin) - nowMin;
  const cur = nextIdx > 0 ? day.stops[nextIdx - 1] : undefined;
  return (
    <div className="nowCard">
      {cur && <button className="nowCur" onClick={() => onOpen(nextIdx - 1)}>{`现在：${cur.name}`}</button>}
      <div className="nowKicker">{left <= 0 ? '现在' : `下一站 · 还有 ${span(left)}`}</div>
      <button className="nowTitle" onClick={() => onOpen(nextIdx)}>{`${next.time} ${next.name || '未命名'}`}</button>
      {next.note && <div className="nowSub">{next.note}</div>}
      {place && (
        <a className="btn nowNav" href={`https://uri.amap.com/search?keyword=${encodeURIComponent(place)}&city=${encodeURIComponent(next.city)}&callnative=1`} target="_blank" rel="noopener noreferrer">
          <IconNav />{`高德导航：${place}`}
        </a>
      )}
    </div>
  );
}
