'use client';
import { useEffect, useRef, useState } from 'react';
import { amap, type Pic } from '@/lib/data';
import { photoCredit, type VDay } from '@/lib/plan';
import { clean } from './PlanEdit';
import { hrefOf, useFileUrls } from './useFileUrls';
import { ChevronLeft, ChevronRight, IconAlt, IconPencil, IconCopy, IconPin, IconBulb, IconClose, IconNav, IconPlus } from './Icons';

export type StopNotes = { do?: string[]; eat?: string[]; warn?: string[]; alt?: string[] };
export type NoteKey = keyof StopNotes;
export const noteCount = (n?: StopNotes) => (n ? (n.do?.length ?? 0) + (n.eat?.length ?? 0) + (n.warn?.length ?? 0) + (n.alt?.length ?? 0) : 0);

const LISTS: { key: Exclude<NoteKey, 'alt'>; title: string; ph: string }[] = [
  { key: 'do', title: '想做', ph: '添加想做的事' },
  { key: 'eat', title: '想吃', ph: '添加想吃的' },
  { key: 'warn', title: '注意', ph: '添加要注意的' },
];
type Tab = 'intro' | 'plan' | 'alt';

/** A stop in a centred window (native modal dialog): photos, title, navigation, then tabs 介绍 / 我们的计划 / 备选.
 *  Esc, the back gesture or a tap outside closes it; that tap never reaches the list underneath. */
export default function StopModal(props: {
  day: VDay | null; index: number; notes: StopNotes; onNotes: (n: StopNotes) => void;
  onClose: () => void; onStep: (to: number) => void; onPhoto: (i: number) => void; onEdit: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { day, onClose } = props;
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (day && !d.open) { d.showModal(); d.scrollTop = 0; }
    if (!day && d.open) d.close();
    // keep the page behind still while the window is open
    const sync = () => document.documentElement.classList.toggle('modalOpen', !!document.querySelector('dialog.stopModal[open]'));
    sync();
    return () => { sync(); };
  }, [day]);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [props.index]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    let tapOutsideAt = -1e9;
    const markOutside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) tapOutsideAt = performance.now();
    };
    d.addEventListener('pointerdown', markOutside);
    const onCloseEv = () => {
      if (performance.now() - tapOutsideAt > 1500) { onClose(); return; } // Esc, ✕ or back: nothing to swallow
      const until = performance.now() + 450;
      const swallow = (e: Event) => { if (performance.now() < until) { e.preventDefault(); e.stopPropagation(); } };
      document.addEventListener('click', swallow, true);
      setTimeout(() => document.removeEventListener('click', swallow, true), 500);
      onClose();
    };
    d.addEventListener('close', onCloseEv);
    let downOutside = false;
    const outside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const down = (e: PointerEvent) => { downOutside = outside(e); };
    const up = (e: PointerEvent) => { if (downOutside && outside(e)) d.close(); };
    const fallback = !('closedBy' in HTMLDialogElement.prototype);
    if (fallback) { d.addEventListener('pointerdown', down); d.addEventListener('pointerup', up); }
    return () => {
      d.removeEventListener('close', onCloseEv);
      d.removeEventListener('pointerdown', markOutside);
      if (fallback) { d.removeEventListener('pointerdown', down); d.removeEventListener('pointerup', up); }
    };
  }, [onClose]);
  return (
    <dialog ref={ref} className="stopModal" aria-label={day ? day.stops[props.index]?.name : '详情'} {...({ closedby: 'any' } as object)}>
      {day && day.stops[props.index] && <StopBody key={day.stops[props.index].id} {...props} day={day} />}
    </dialog>
  );
}

function StopBody({ day, index, notes, onNotes, onPhoto, onEdit }: {
  day: VDay; index: number; notes: StopNotes; onNotes: (n: StopNotes) => void;
  onStep: (to: number) => void; onPhoto: (i: number) => void; onEdit: () => void;
}) {
  const stop = day.stops[index];
  const { time, name, note: tip, alt, desc, city, photos } = stop;
  const [tab, setTab] = useState<Tab>('intro');
  const mainNav = clean(stop.nav);
  const altNav = clean(stop.altNav);
  const urls = useFileUrls(photos);
  const list: (Pic & { credit: string })[] = photos.map(p => ({ id: p.id, src: hrefOf(p, urls) ?? '', lab: p.title || name, credit: photoCredit(p) }));
  const planCount = (notes.do?.length ?? 0) + (notes.eat?.length ?? 0) + (notes.warn?.length ?? 0);
  const altCount = (alt ? 1 : 0) + (notes.alt?.length ?? 0);
  const add = (k: NoteKey, text: string) => onNotes({ ...notes, [k]: [...(notes[k] ?? []), text] });
  const remove = (k: NoteKey, i: number) => onNotes({ ...notes, [k]: (notes[k] ?? []).filter((_, j) => j !== i) });

  return (
    <>
      <div className="smClose">
        <button className="close editBtn" aria-label="编辑这一站" onClick={onEdit}><IconPencil /></button>
        <form method="dialog"><button className="close" aria-label="关闭"><IconClose /></button></form>
      </div>
      {photos.length > 0 && <StopHero list={list} onOpen={onPhoto} kicker={`${day.m}/${day.d} ${day.wk.split(' ')[0]} · ${time}`} title={name} />}
      <div className="smBody stopPage">
        {photos.length === 0 && (
          <div className="stopHead">
            <span className="kicker tnum">{`${day.m}/${day.d} ${day.wk.split(' ')[0]} · ${time}`}</span>
            <h2>{name}</h2>
          </div>
        )}
        {mainNav.map(place => <PlaceActions key={place} place={place} city={city} label={mainNav.length > 1} />)}

        <div className="seg stopTabs" role="tablist">
          <button role="tab" aria-pressed={tab === 'intro'} aria-selected={tab === 'intro'} onClick={() => setTab('intro')}>介绍</button>
          <button role="tab" aria-pressed={tab === 'plan'} aria-selected={tab === 'plan'} onClick={() => setTab('plan')}>我们的计划{planCount ? ` ${planCount}` : ''}</button>
          <button role="tab" aria-pressed={tab === 'alt'} aria-selected={tab === 'alt'} onClick={() => setTab('alt')}>备选{altCount ? ` ${altCount}` : ''}</button>
        </div>

        {tab === 'intro' && (
          <div role="tabpanel">
            {desc && <p className="placeDesc">{desc}</p>}
            {tip && (
              <div className="tipBox"><IconBulb className="tipIcon" /><p>{tip}</p></div>
            )}
            {!desc && !tip && <p className="empty">这一站没有更多介绍</p>}
          </div>
        )}

        {tab === 'plan' && (
          <div role="tabpanel" className="ourPlan">
            {LISTS.map(l => (
              <NoteList key={l.key} title={l.title} ph={l.ph} items={notes[l.key] ?? []} onAdd={t => add(l.key, t)} onRemove={i => remove(l.key, i)} />
            ))}
            <p className="foot">记在这台手机上。</p>
          </div>
        )}

        {tab === 'alt' && (
          <div role="tabpanel">
            {alt ? (
              <div className="planB">
                <div className="planBHead"><IconAlt /><b>原本的备选</b><span>去不了或不想去时换这个</span></div>
                <p className="planBMain">{alt}</p>
                {altNav.map(place => <PlaceActions key={place} place={place} city={city} label={altNav.length > 1} compact />)}
              </div>
            ) : <p className="placeDesc">这一站没有安排备选，可以在下面加你们自己的。</p>}
            <div className="ourPlan">
              <NoteList title="我们自己的备选" ph="添加备选" items={notes.alt ?? []} onAdd={t => add('alt', t)} onRemove={i => remove('alt', i)} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Edge-to-edge photos with the title on them; swipe for more, tap for full screen. */
function StopHero({ list, onOpen, kicker, title }: { list: (Pic & { credit: string })[]; onOpen: (i: number) => void; kicker: string; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = list.length;
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const on = () => setI(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, []);
  const go = (k: number) => track.current?.scrollTo({ left: k * track.current.clientWidth, behavior: 'smooth' });
  return (
    <>
      <div className="hero2">
        <div className="hero2Track" ref={track}>
          {list.map((p, k) => (
            <button key={p.id} className="hero2Slide" onClick={() => onOpen(k)} aria-label={`${p.lab}，第 ${k + 1} 张，点开看大图`}>
              <img src={p.src} alt={p.lab} width={508} height={339} loading={k ? 'lazy' : 'eager'} decoding="async" />
            </button>
          ))}
        </div>
        <div className="hero2Text" aria-hidden>
          <span className="tnum">{kicker}</span>
          <h2>{title}</h2>
        </div>
        {n > 1 && <span className="hero2Count tnum">{`${i + 1} / ${n} · ${list[i]?.lab}`}</span>}
        {n > 1 && i > 0 && <button className="hero2Nav prev" aria-label="上一张" onClick={() => go(i - 1)}><ChevronLeft /></button>}
        {n > 1 && i < n - 1 && <button className="hero2Nav next" aria-label="下一张" onClick={() => go(i + 1)}><ChevronRight /></button>}
      </div>
      <div className="hero2Credit">{list[i]?.credit ?? ''}</div>
    </>
  );
}

const gmap = (place: string, city: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place} ${city}`)}`;

/** 高德 / Google 地图 / 复制地点 for one place. */
function PlaceActions({ place, city, label, compact }: { place: string; city: string; label?: boolean; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${city}${place}`); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch {}
  };
  return (
    <div className={`placeActions${compact ? ' compact' : ''}`}>
      {label && <div className="placeLabel">{place}</div>}
      <div className="placeBtns">
        <a className="pBtn primary" href={amap(place, city)} target="_blank" rel="noopener noreferrer"><IconNav />高德</a>
        <a className="pBtn" href={gmap(place, city)} target="_blank" rel="noopener noreferrer"><IconPin />Google</a>
        <button className="pBtn" onClick={copy}><IconCopy />{copied ? '已复制' : '复制'}</button>
      </div>
    </div>
  );
}

function NoteList({ title, ph, items, onAdd, onRemove }: { title: string; ph: string; items: string[]; onAdd: (t: string) => void; onRemove: (i: number) => void }) {
  const [text, setText] = useState('');
  return (
    <div className="noteList">
      <div className="noteTitle">{title}</div>
      <div className="group">
        {items.map((t, i) => (
          <div key={i} className="row noteRow">
            <span className="dot" aria-hidden />
            <span className="main"><span className="title">{t}</span></span>
            <button className="attDel" aria-label={`删除 ${t}`} onClick={() => onRemove(i)}><IconClose /></button>
          </div>
        ))}
        <form className="row addRow" onSubmit={e => { e.preventDefault(); if (text.trim()) { onAdd(text.trim()); setText(''); } }}>
          <IconPlus className="addIcon" />
          <input value={text} onChange={e => setText(e.target.value)} placeholder={ph} enterKeyHint="done" aria-label={ph} />
        </form>
      </div>
    </div>
  );
}
