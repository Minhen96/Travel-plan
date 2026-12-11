'use client';
import { useState } from 'react';
import { amap, pics, type Day } from '@/lib/data';
import { DESC } from '@/lib/places';
import { PhotoCarousel } from './Photos';
import { ChevronLeft, ChevronRight, IconAlt, IconBulb, IconClose, IconNav, IconPlus } from './Icons';

export type StopNotes = { do?: string[]; eat?: string[]; warn?: string[]; alt?: string[] };
export type NoteKey = keyof StopNotes;
export const noteCount = (n?: StopNotes) => (n ? (n.do?.length ?? 0) + (n.eat?.length ?? 0) + (n.warn?.length ?? 0) + (n.alt?.length ?? 0) : 0);

const LISTS: { key: Exclude<NoteKey, 'alt'>; title: string; ph: string }[] = [
  { key: 'do', title: '想做', ph: '添加想做的事' },
  { key: 'eat', title: '想吃', ph: '添加想吃的' },
  { key: 'warn', title: '注意', ph: '添加要注意的' },
];
type Tab = 'intro' | 'plan' | 'alt';

/** A stop as its own page: photos, title and navigation on top, then tabs 介绍 / 我们的计划 / 备选. */
export default function StopPage({ day, index, city, notes, onNotes, onBack, onStep, onPhoto }: {
  day: Day; index: number; city: string; notes: StopNotes; onNotes: (n: StopNotes) => void;
  onBack: () => void; onStep: (to: number) => void; onPhoto: (i: number) => void;
}) {
  const stop = day.stops[index];
  const [time, name, tip, alt, nav, photos] = stop;
  const [tab, setTab] = useState<Tab>('intro');
  const desc = photos[0] ? DESC[photos[0]] : undefined;
  const mainNav = alt ? nav.slice(0, 1) : nav;
  const altNav = alt ? nav.slice(1) : [];
  const planCount = (notes.do?.length ?? 0) + (notes.eat?.length ?? 0) + (notes.warn?.length ?? 0);
  const altCount = (alt ? 1 : 0) + (notes.alt?.length ?? 0);
  const add = (k: NoteKey, text: string) => onNotes({ ...notes, [k]: [...(notes[k] ?? []), text] });
  const remove = (k: NoteKey, i: number) => onNotes({ ...notes, [k]: (notes[k] ?? []).filter((_, j) => j !== i) });
  const last = day.stops.length - 1;

  return (
    <>
      <div className="nav subNav">
        <div className="subNavInner">
          <button className="backBtn" onClick={onBack}><ChevronLeft />{`${day.m}/${day.d}`}</button>
          <h1>{name}</h1>
          <div className="subNavAction stepper">
            <button className="navAction" aria-label="上一站" disabled={index <= 0} onClick={() => onStep(index - 1)}><ChevronLeft /></button>
            <button className="navAction" aria-label="下一站" disabled={index >= last} onClick={() => onStep(index + 1)}><ChevronRight /></button>
          </div>
        </div>
      </div>

      <div className="page stopPage"><div className="inner">
        {photos.length > 0 && <div className="stopPhotos"><PhotoCarousel pics={pics(photos)} onOpen={onPhoto} /></div>}

        <div className="stopHead">
          <span className="kicker tnum">{`${day.m}/${day.d} ${day.wk.split(' ')[0]} · ${time} · 第 ${index + 1} / ${last + 1} 站`}</span>
          <h2>{name}</h2>
        </div>
        {mainNav.length > 0 && (
          <div className="actions">
            {mainNav.map((place, k) => (
              <a key={place} className={`btn${k ? ' plain' : ''}`} href={amap(place, city)} target="_blank" rel="noopener noreferrer">
                <IconNav />{mainNav.length > 1 ? `高德导航：${place}` : '用高德导航'}
              </a>
            ))}
          </div>
        )}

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
            {alt && (
              <button className="planB planBLink" onClick={() => setTab('alt')}>
                <div className="planBHead"><IconAlt /><b>备选</b></div>
                <p className="planBMain">{alt}</p>
              </button>
            )}
            {!desc && !tip && !alt && <p className="empty">这一站没有更多介绍</p>}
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
                {altNav.length > 0 && (
                  <div className="planBNav">
                    {altNav.map(place => (
                      <a key={place} className="chipLink" href={amap(place, city)} target="_blank" rel="noopener noreferrer"><IconNav />{place}</a>
                    ))}
                  </div>
                )}
              </div>
            ) : <p className="placeDesc">这一站没有安排备选，可以在下面加你们自己的。</p>}
            <div className="ourPlan">
              <NoteList title="我们自己的备选" ph="添加备选" items={notes.alt ?? []} onAdd={t => add('alt', t)} onRemove={i => remove('alt', i)} />
            </div>
          </div>
        )}
      </div></div>
    </>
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
