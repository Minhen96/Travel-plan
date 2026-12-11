'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DAYS, HERO, PH, cityLabel, cityOf, pics, type Day } from '@/lib/data';
import { startHash } from '@/lib/startHash';
import { Lightbox } from './Photos';
import { Chevron, IconAlt } from './Icons';
import StopPage, { noteCount, type StopNotes } from './StopDetail';
import { useStored } from './useStored';

const dayIndex = (id: string) => DAYS.findIndex(d => d.id === id.split('/')[0]);
/** "#d0104/1" → { d, s } for an open stop, or null */
const stopFromHash = (h: string) => {
  const [id, s] = h.replace(/^#/, '').split('/');
  const d = dayIndex(id);
  const n = Number(s);
  return d >= 0 && s !== undefined && Number.isInteger(n) && DAYS[d].stops[n] ? { d, s: n } : null;
};

export default function PlanView({ active, rootSignal }: { active: boolean; rootSignal: number }) {
  const daysRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const curRef = useRef(0);
  curRef.current = cur;
  const [open, setOpen] = useState<{ d: number; s: number } | null>(null);
  const [lb, setLb] = useState<number | null>(null);
  const [notes, setNotes] = useStored<Record<string, StopNotes>>('tripStopNotes', {});
  const navRef = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  const first = useRef(true);
  const openRef = useRef(open);
  openRef.current = open;
  const pushed = useRef(false);
  const listY = useRef(0);

  // a stop opens as its own page at #<day>/<stop>, so the phone's back gesture closes it
  const holdScroll = useRef(false);
  const showList = useCallback(() => {
    const k = openRef.current?.d ?? curRef.current; // back to the day of the stop
    holdScroll.current = true; // the re-shown swiper reports scrollLeft 0 for a moment
    setOpen(null);
    setCur(k);
    requestAnimationFrame(() => {
      go(k, false);
      scrollTo(0, listY.current);
      requestAnimationFrame(() => { holdScroll.current = false; });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openStop = (d: number, s: number) => {
    listY.current = scrollY;
    history.pushState(null, '', `#${DAYS[d].id}/${s}`);
    pushed.current = true;
    setOpen({ d, s });
    requestAnimationFrame(() => scrollTo(0, 0));
  };
  const closeStop = useCallback(() => {
    if (pushed.current) { pushed.current = false; history.back(); return; }
    history.replaceState(null, '', `#${DAYS[openRef.current?.d ?? curRef.current].id}`);
    showList();
  }, [showList]);
  const stepStop = (s: number) => {
    if (!open) return;
    history.replaceState(null, '', `#${DAYS[open.d].id}/${s}`);
    setOpen({ d: open.d, s });
    scrollTo(0, 0);
  };
  useEffect(() => {
    const onPop = () => {
      const st = stopFromHash(location.hash);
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
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!openRef.current && !holdScroll.current && el.clientWidth) setCur(Math.round(el.scrollLeft / el.clientWidth)); }); };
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
    if (active && !openRef.current) history.replaceState(null, '', `#${id}`);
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

  const day = open ? DAYS[open.d] : null;
  const stop = open && day ? day.stops[open.s] : null;
  const sheetPics = stop ? pics(stop[5]) : [];
  const closeLb = useCallback(() => setLb(null), []);

  return (
    <>
      {open && day && (
        <StopPage key={`${day.id}:${open.s}`} day={day} index={open.s} city={cityOf(day, open.s)}
          notes={notes[`${day.id}:${open.s}`] ?? {}}
          onNotes={n => setNotes(all => ({ ...all, [`${day.id}:${open.s}`]: n }))}
          onBack={closeStop} onStep={stepStop} onPhoto={setLb} />
      )}
      <div hidden={!!open}>
      <header className="largeTitle">
        <h1>行程</h1>
        <p>杭州 · 上海 · 苏州　12/30 – 1/7</p>
      </header>
      <div className="nav" ref={navRef}>
      <nav className="strip" ref={stripRef} aria-label="选择日期">
        {DAYS.map((d, i) => (
          <button key={d.id} className="date" aria-current={i === cur ? 'date' : undefined} onClick={() => go(i)} aria-label={`${d.m}月${d.d}日 ${cityLabel(d.c)}`}>
            <small>{d.wk.slice(0, 2)}</small>
            <b className="tnum">{d.d}</b>
          </button>
        ))}
      </nav>
      </div>
      <div className="days" ref={daysRef} style={h ? { height: h } : undefined}>
        {DAYS.map((d, i) => <DayPage key={d.id} day={d} index={i} notes={notes} onOpen={s => openStop(i, s)} />)}
      </div>
      </div>

      <Lightbox pics={sheetPics} start={lb} onClose={closeLb} />
    </>
  );
}

function DayPage({ day, index, notes, onOpen }: { day: Day; index: number; notes: Record<string, StopNotes>; onOpen: (s: number) => void }) {
  const heroKey = HERO[day.id];
  const firstPhotoStop = day.stops.findIndex(s => s[5].length);
  return (
    <section className="day" aria-label={`${day.m}月${day.d}日`}>
      <div className="inner">
        <button className="hero" onClick={() => firstPhotoStop >= 0 && onOpen(firstPhotoStop)} aria-label={`第 ${index + 1} 天：${day.theme}`}>
          {heroKey && <img src={`/img/${heroKey}.jpg`} alt="" width={508} height={339} loading={index < 2 ? 'eager' : 'lazy'} decoding="async" />}
          <span className="heroText">
            <small>{`${day.m}月${day.d}日 · ${day.wk} · ${cityLabel(day.c)}`}</small>
            <h2>{day.theme}</h2>
          </span>
        </button>
        <div className="notes">{day.must.map(m => <span key={m} className="pill">{m}</span>)}</div>

        <div className="section">
          <h2>{day.stay ? `今晚住 ${day.stay}` : '回家'}</h2>
          <div className="group">
            {day.stops.map((s, k) => {
              const thumb = s[5][0];
              return (
                <button key={k} className="row stopRow" onClick={() => onOpen(k)}>
                  <span className="time tnum">{s[0]}</span>
                  <span className="main">
                    <span className="title">{s[1]}</span>
                    {s[2] && <span className="sub">{s[2]}</span>}
                    {(s[3] || noteCount(notes[`${day.id}:${k}`]) > 0) && (
                      <span className="tags">
                        {s[3] && <span className="tag alt"><IconAlt /><span>备选 · {s[3]}</span></span>}
                        {noteCount(notes[`${day.id}:${k}`]) > 0 && <span className="tag mine">已记 {noteCount(notes[`${day.id}:${k}`])} 条</span>}
                      </span>
                    )}
                  </span>
                  {thumb ? <img className="thumb" src={`/img/${thumb}1.jpg`} alt={PH[thumb]} width={56} height={56} loading="lazy" decoding="async" /> : <Chevron />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
