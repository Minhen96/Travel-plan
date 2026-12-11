'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CR, type Pic } from '@/lib/data';
import { ChevronLeft, ChevronRight, IconClose } from './Icons';

const credit = (c: string) => `照片 ${c}${c.includes('Wikimedia') ? '' : ' · Wikimedia Commons'}`;

/** Scroll-snap carousel with prev/next, markers and a polite status. Tapping a photo opens it full screen. */
export function PhotoCarousel({ pics, onOpen }: { pics: Pic[]; onOpen: (i: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = pics.length;

  const go = useCallback((k: number) => {
    const t = track.current;
    if (!t) return;
    const slide = t.children[Math.max(0, Math.min(n - 1, k))] as HTMLElement;
    t.scrollTo({ left: slide.offsetLeft - t.offsetLeft - 20, behavior: 'smooth' });
  }, [n]);

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    t.scrollTo({ left: 0 });
    setI(0);
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = (t.children[0] as HTMLElement)?.offsetWidth + 8 || 1;
        setI(Math.round(t.scrollLeft / w));
      });
    };
    t.addEventListener('scroll', onScroll, { passive: true });
    return () => t.removeEventListener('scroll', onScroll);
  }, [pics]);

  if (!n) return null;
  return (
    <div className="carousel" role="region" aria-roledescription="carousel" aria-label="照片">
      <div className="track" ref={track}>
        {pics.map((p, k) => (
          <button key={p.id} className="slide" role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}：${p.lab}，点开看大图`} onClick={() => onOpen(k)}>
            <img src={p.src} alt={p.lab} width={508} height={339} loading={k ? 'lazy' : 'eager'} decoding="async" />
            <span className="cap">{p.lab}</span>
          </button>
        ))}
      </div>
      {n > 1 && (
        <>
          <button className="navBtn prev" aria-label="上一张" disabled={i <= 0} onClick={() => go(i - 1)}><ChevronLeft /></button>
          <button className="navBtn next" aria-label="下一张" disabled={i >= n - 1} onClick={() => go(i + 1)}><ChevronRight /></button>
          <div className="dots">
            {pics.map((p, k) => <button key={p.id} className="dot" aria-label={`第 ${k + 1} 张`} aria-current={k === i} onClick={() => go(k)} />)}
          </div>
        </>
      )}
      <div className="credit">{CR[pics[i]?.id] ? credit(CR[pics[i].id]) : ''}</div>
      <div className="sr" aria-live="polite">{`第 ${i + 1} 张，共 ${n} 张`}</div>
    </div>
  );
}

/** Full-screen viewer: native modal dialog, swipe or arrows, Esc closes. */
export function Lightbox({ pics, start, onClose }: { pics: Pic[]; start: number | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = pics.length;
  const go = (k: number, smooth = true) => {
    const t = track.current;
    if (t) t.scrollTo({ left: Math.max(0, Math.min(n - 1, k)) * t.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (start !== null && !d.open) {
      d.showModal();
      setI(start);
      requestAnimationFrame(() => go(start, false));
    }
    if (start === null && d.open) d.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  useEffect(() => {
    const d = ref.current, t = track.current;
    if (!d || !t) return;
    const c = () => onClose();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(t.scrollLeft / t.clientWidth) - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(t.scrollLeft / t.clientWidth) + 1); }
    };
    const scroll = () => setI(Math.round(t.scrollLeft / t.clientWidth));
    d.addEventListener('close', c); d.addEventListener('keydown', key); t.addEventListener('scroll', scroll, { passive: true });
    return () => { d.removeEventListener('close', c); d.removeEventListener('keydown', key); t.removeEventListener('scroll', scroll); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, n]);

  const p = pics[i];
  return (
    <dialog ref={ref} className="lightbox" aria-label="照片大图">
      <div className="lbTop">
        <h1>{p?.lab}</h1>
        <span className="tnum">{n ? `${i + 1} / ${n}` : ''}</span>
        <form method="dialog"><button className="close" aria-label="关闭" autoFocus><IconClose /></button></form>
      </div>
      <div className="lbWrap">
        <div className="lbTrack" ref={track}>
          {pics.map(q => <figure key={q.id}><img src={q.src} alt={q.lab} decoding="async" /></figure>)}
        </div>
        {n > 1 && (
          <>
            <button className="navBtn prev" aria-label="上一张" disabled={i <= 0} onClick={() => go(i - 1)}><ChevronLeft /></button>
            <button className="navBtn next" aria-label="下一张" disabled={i >= n - 1} onClick={() => go(i + 1)}><ChevronRight /></button>
          </>
        )}
      </div>
      <div className="lbCredit">{p && CR[p.id] ? credit(CR[p.id]) : ''}</div>
    </dialog>
  );
}
