'use client';
import { useState } from 'react';
import { amap, type Stop } from '@/lib/data';
import { DESC } from '@/lib/places';
import { IconAlt, IconBulb, IconClose, IconNav, IconPlus } from './Icons';

export type StopNotes = { do?: string[]; eat?: string[]; warn?: string[]; alt?: string[] };
export type NoteKey = keyof StopNotes;
export const noteCount = (n?: StopNotes) => (n ? (n.do?.length ?? 0) + (n.eat?.length ?? 0) + (n.warn?.length ?? 0) + (n.alt?.length ?? 0) : 0);

const LISTS: { key: Exclude<NoteKey, 'alt'>; title: string; ph: string }[] = [
  { key: 'do', title: '想做', ph: '添加想做的事' },
  { key: 'eat', title: '想吃', ph: '添加想吃的' },
  { key: 'warn', title: '注意', ph: '添加要注意的' },
];

/** Body of a stop's sheet: intro, navigation, tip, Plan B and our own lists. */
export default function StopDetail({ stop, city, notes, onNotes }: {
  stop: Stop; city: string; notes: StopNotes; onNotes: (n: StopNotes) => void;
}) {
  const [, , tip, alt, nav, photos] = stop;
  const desc = photos[0] ? DESC[photos[0]] : undefined;
  const hasAlt = !!alt || !!notes.alt?.length;
  const mainNav = hasAlt && alt ? nav.slice(0, 1) : nav;
  const altNav = hasAlt && alt ? nav.slice(1) : [];
  const add = (k: NoteKey, text: string) => onNotes({ ...notes, [k]: [...(notes[k] ?? []), text] });
  const remove = (k: NoteKey, i: number) => onNotes({ ...notes, [k]: (notes[k] ?? []).filter((_, j) => j !== i) });

  return (
    <>
      {desc && <p className="placeDesc">{desc}</p>}

      {mainNav.length > 0 && (
        <div className="actions">
          {mainNav.map((place, k) => (
            <a key={place} className={`btn${k ? ' plain' : ''}`} href={amap(place, city)} target="_blank" rel="noopener noreferrer">
              <IconNav />{mainNav.length > 1 ? `高德导航：${place}` : '用高德导航'}
            </a>
          ))}
        </div>
      )}

      {tip && (
        <div className="tipBox">
          <IconBulb className="tipIcon" />
          <p>{tip}</p>
        </div>
      )}

      {hasAlt && (
        <div className="planB">
          <div className="planBHead"><IconAlt /><b>备选</b><span>去不了或不想去时换这个</span></div>
          {alt && <p className="planBMain">{alt}</p>}
          {altNav.length > 0 && (
            <div className="planBNav">
              {altNav.map(place => (
                <a key={place} className="chipLink" href={amap(place, city)} target="_blank" rel="noopener noreferrer"><IconNav />{place}</a>
              ))}
            </div>
          )}
          {notes.alt?.map((t, i) => (
            <div key={i} className="planBItem"><span>{t}</span><button aria-label={`删除 ${t}`} onClick={() => remove('alt', i)}><IconClose /></button></div>
          ))}
        </div>
      )}

      <div className="ourPlan">
        <h3>我们的计划</h3>
        {LISTS.map(l => (
          <NoteList key={l.key} title={l.title} ph={l.ph} items={notes[l.key] ?? []} onAdd={t => add(l.key, t)} onRemove={i => remove(l.key, i)} />
        ))}
        <NoteList title="备选" ph="添加我们自己的备选" items={[]} onAdd={t => add('alt', t)} onRemove={() => {}} />
        <p className="foot">记在这台手机上。</p>
      </div>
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
