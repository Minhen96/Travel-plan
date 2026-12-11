'use client';
import { cityName, photoCredit, type VDay } from '@/lib/plan';
import { clean } from './PlanEdit';
import { IconAlt, IconBed, IconClose, IconPencil, IconPin } from './Icons';
import { hrefOf, useFileUrls } from './useFileUrls';

/** One day at a glance: cover, reminders, where we sleep, and the stops as a timeline. */
export default function DayOverview({ day, onStop, onEdit }: { day: VDay; onStop: (i: number) => void; onEdit: () => void }) {
  const urls = useFileUrls([day.cover, ...day.stops.map(s => s.photos[0])]);
  const cover = hrefOf(day.cover, urls);
  const must = clean(day.must);
  // one place per stop, in order, for a multi-stop route
  const route = day.stops.map(s => { const p = clean(s.nav)[0]; return p ? `${p} ${s.city}` : ''; }).filter(Boolean).slice(0, 10);
  return (
    <>
      <div className="smClose">
        <button className="close editBtn" aria-label="编辑这一天" onClick={onEdit}><IconPencil /></button>
        <form method="dialog"><button className="close" aria-label="关闭"><IconClose /></button></form>
      </div>
      <div className="hero2 dayHero">
        {cover && <img src={cover} alt="" />}
        <div className="hero2Text">
          <span className="tnum">{`${day.m}月${day.d}日 · ${day.wk} · ${cityName(day.c)}`}</span>
          <h2>{day.theme}</h2>
        </div>
      </div>
      <div className="hero2Credit">{photoCredit(day.cover)}</div>

      <div className="smBody">
        <div className="ovFacts">
          <span><b className="tnum">{day.stops.length}</b> 站</span>
          {day.stops[0]?.time && <span>{`${day.stops[0].time} 出发`}</span>}
          {day.stops.some(s => s.alt) && <span>{`${day.stops.filter(s => s.alt).length} 个备选`}</span>}
        </div>
        {must.length > 0 && <div className="notes ovMust">{must.map(m => <span key={m} className="pill">{m}</span>)}</div>}

        <ol className="timeline">
          {day.stops.map((s, i) => {
            const thumb = hrefOf(s.photos[0], urls);
            return (
              <li key={s.id}>
                <button className="tlItem" onClick={() => onStop(i)}>
                  <span className="tlTime tnum">{s.time}</span>
                  <span className="tlDot" aria-hidden />
                  <span className="tlMain">
                    <span className="tlName">{s.name || '未命名'}</span>
                    {s.note && <span className="tlNote">{s.note}</span>}
                    {s.alt && <span className="tlAlt"><IconAlt />{s.alt}</span>}
                  </span>
                  {thumb && <img className="tlThumb" src={thumb} alt="" />}
                </button>
              </li>
            );
          })}
        </ol>

        {route.length >= 2 && (
          <a className="btn plain ovRoute" href={routeUrl(route)} target="_blank" rel="noopener noreferrer">
            <IconPin />{`在 Google 地图看全天路线（${route.length} 站）`}
          </a>
        )}

        <div className="ovStay">
          <span className="rowIcon"><IconBed /></span>
          <span>{day.stay ? <>今晚住 <b>{day.stay}</b></> : '今天回家'}</span>
        </div>
      </div>
    </>
  );
}

const routeUrl = (r: string[]) => {
  const q = new URLSearchParams({ api: '1', origin: r[0], destination: r[r.length - 1], travelmode: 'transit' });
  if (r.length > 2) q.set('waypoints', r.slice(1, -1).join('|'));
  return `https://www.google.com/maps/dir/?${q}`;
};
