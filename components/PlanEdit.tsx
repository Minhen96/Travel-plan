'use client';
import { useState } from 'react';
import { putFile, type Attach } from '@/lib/info';
import { uid } from '@/lib/prep';
import { CITY_OPTS, weekday, type PlanDay, type PlanStop, type VDay } from '@/lib/plan';
import Sheet from './Sheet';
import { IconClose, IconPlus } from './Icons';
import { hrefOf, useFileUrls } from './useFileUrls';

const lines = (v: string[]) => v.join('\n');
const toLines = (t: string) => t.split('\n').map(s => s.trimStart());
export const clean = (v: string[]) => v.map(s => s.trim()).filter(Boolean);

async function addPhotos(files: FileList | null): Promise<Attach[]> {
  const out: Attach[] = [];
  for (const f of Array.from(files ?? [])) {
    const id = uid();
    try { await putFile(id, f); out.push({ id, kind: 'file', title: f.name.replace(/\.[^.]+$/, ''), type: f.type, size: f.size }); }
    catch { alert(`${f.name} 存不进去（手机空间不够？）`); }
  }
  return out;
}

/** Thumbnails with remove / make-first, plus an add tile. */
export function PhotoManager({ photos, onChange, single }: { photos: Attach[]; onChange: (p: Attach[]) => void; single?: boolean }) {
  const urls = useFileUrls(photos);
  return (
    <div className="photoGrid">
      {photos.map((p, i) => (
        <div key={p.id} className="photoCell">
          {hrefOf(p, urls) ? <img src={hrefOf(p, urls)} alt={p.title} /> : <span className="photoMissing">…</span>}
          <button type="button" className="photoDel" aria-label="删除照片" onClick={() => onChange(photos.filter(x => x.id !== p.id))}><IconClose /></button>
          {!single && i > 0 && <button type="button" className="photoFirst" onClick={() => onChange([p, ...photos.filter(x => x.id !== p.id)])}>设为第一张</button>}
          {!single && i === 0 && photos.length > 1 && <span className="photoFirst on">第一张</span>}
        </div>
      ))}
      {(!single || photos.length === 0) && (
        <label className="photoCell photoAdd">
          <IconPlus /><span>{single ? '上传封面' : '加照片'}</span>
          <input type="file" accept="image/*" multiple={!single} className="sr" onChange={async e => { const add = await addPhotos(e.target.files); e.target.value = ''; onChange(single ? add.slice(0, 1) : [...photos, ...add]); }} />
        </label>
      )}
    </div>
  );
}

function Field({ label, value, onChange, ph, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; ph?: string; type?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={ph} autoComplete="off" onChange={e => onChange(e.target.value)} />
    </label>
  );
}
function Area({ label, value, onChange, ph, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; ph?: string; rows?: number }) {
  return (
    <div className="areaField">
      <div className="areaLabel">{label}</div>
      <textarea className="textField" rows={rows} placeholder={ph} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  );
}

export function StopEditSheet({ stop, days, onPatch, onMove, onDelete, onClose }: {
  stop: PlanStop | null; days: VDay[]; onPatch: (v: Partial<PlanStop>) => void;
  onMove: (dir: -1 | 1) => void; onDelete: () => void; onClose: () => void;
}) {
  return (
    <Sheet open={!!stop} onClose={onClose} title="编辑这一站">
      {stop && (
        <>
          <div className="group form">
            <Field label="时间" value={stop.time} ph="10:00 / 上午" onChange={time => onPatch({ time })} />
            <Field label="名称" value={stop.name} ph="地点或活动" onChange={name => onPatch({ name })} />
            <Field label="城市" value={stop.city} ph="导航用" onChange={city => onPatch({ city })} />
          </div>
          <div className="group form">
            <Area label="小贴士（列表里显示）" value={stop.note} onChange={note => onPatch({ note })} ph="开放时间、怎么去…" />
            <Area label="介绍" value={stop.desc} onChange={desc => onPatch({ desc })} ph="这个地方是什么" />
          </div>
          <div className="group form">
            <Area label="导航地点（一行一个）" value={lines(stop.nav)} onChange={t => onPatch({ nav: toLines(t) })} rows={2} ph="拙政园" />
          </div>
          <div className="group form">
            <Area label="备选" value={stop.alt} onChange={alt => onPatch({ alt })} rows={2} ph="去不了时换这个" />
            <Area label="备选的导航地点（一行一个）" value={lines(stop.altNav)} onChange={t => onPatch({ altNav: toLines(t) })} rows={2} ph="狮子林" />
          </div>
          <div className="section">
            <h2>照片（第一张当封面）</h2>
            <PhotoManager photos={stop.photos} onChange={photos => onPatch({ photos })} />
          </div>
          <div className="section">
            <h2>位置</h2>
            <div className="group form">
              <label className="field">
                <span>哪一天</span>
                <select value={stop.day} onChange={e => onPatch({ day: e.target.value })}>
                  {days.map(d => <option key={d.id} value={d.id}>{`${d.m}/${d.d} ${d.theme}`}</option>)}
                </select>
              </label>
            </div>
            <div className="btnRow" style={{ marginTop: 8 }}>
              <button type="button" className="btn plain" onClick={() => onMove(-1)}>往前移</button>
              <button type="button" className="btn plain" onClick={() => onMove(1)}>往后移</button>
            </div>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={onClose}>完成</button>
            <button type="button" className="btn danger" onClick={() => { if (confirm(`删除「${stop.name || '这一站'}」？`)) onDelete(); }}>删除这一站</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export function DayEditSheet({ day, onPatch, onDelete, onClose }: {
  day: VDay | null; onPatch: (v: Partial<PlanDay>) => void; onDelete: () => void; onClose: () => void;
}) {
  const [pick, setPick] = useState(false);
  const dayPhotos = day ? day.stops.flatMap(s => s.photos) : [];
  const urls = useFileUrls(dayPhotos);
  return (
    <Sheet open={!!day} onClose={() => { setPick(false); onClose(); }} title="编辑这一天">
      {day && (
        <>
          <div className="group form">
            <Field label="日期" type="date" value={day.date} onChange={date => onPatch({ date, wk: weekday(date) })} />
            <Field label="标签" value={day.wk} ph="周四 · 跨年" onChange={wk => onPatch({ wk })} />
            <label className="field">
              <span>城市</span>
              <select value={day.c} onChange={e => onPatch({ c: e.target.value as PlanDay['c'] })}>
                {CITY_OPTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
            <Field label="主题" value={day.theme} ph="这一天的重点" onChange={theme => onPatch({ theme })} />
            <Field label="今晚住" value={day.stay} ph="酒店名，留空 = 回家" onChange={stay => onPatch({ stay })} />
          </div>
          <div className="group form">
            <Area label="提醒（一行一个，显示在封面下面）" value={lines(day.must)} onChange={t => onPatch({ must: toLines(t) })} rows={3} />
          </div>
          <div className="section">
            <h2>封面</h2>
            <PhotoManager photos={day.cover ? [day.cover] : []} onChange={p => onPatch({ cover: p[0] })} single />
            {dayPhotos.length > 0 && (
              <>
                <button type="button" className="linkBtn" style={{ margin: '8px 4px' }} onClick={() => setPick(v => !v)}>{pick ? '收起' : '从这一天的照片里选'}</button>
                {pick && (
                  <div className="photoGrid">
                    {dayPhotos.map(p => (
                      <button type="button" key={p.id} className={`photoCell pickable${day.cover?.id === p.id ? ' on' : ''}`} onClick={() => onPatch({ cover: p })}>
                        {hrefOf(p, urls) && <img src={hrefOf(p, urls)} alt={p.title} />}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={onClose}>完成</button>
            <button type="button" className="btn danger" onClick={() => { if (confirm('删除这一天和里面所有的站？')) onDelete(); }}>删除这一天</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
