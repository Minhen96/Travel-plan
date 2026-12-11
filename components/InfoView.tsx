'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CR, amap } from '@/lib/data';
import { uid } from '@/lib/prep';
import { startHash } from '@/lib/startHash';
import { delFile, fileSize, getFile, putFile, seedInfo, shortDate, type Attach, type Flight, type Hotel, type Info } from '@/lib/info';
import Sheet from './Sheet';
import { useStored } from './useStored';
import {
  Chevron, ChevronLeft, IconBed, IconClose, IconCloud, IconCopy, IconDoc, IconLink, IconNav, IconPerson, IconPhone, IconPin, IconPlane, IconPlus, IconSearch, IconSwap,
} from './Icons';

/* Pages: '' (home) · flights · flights/<id> · hotels · hotels/<id> · weather · me · sos. Each lives at #info/<page>, so the phone's back gesture works. */
const parse = (h = location.hash) => (h.startsWith('#info') ? h.slice(6) : null);

const ME: [key: string, label: string, ph: string][] = [
  ['names', '姓名', '两人'],
  ['passport', '护照号码', ''],
  ['emerg', '紧急联系人', '姓名、电话'],
  ['agoda', '上海订单号', 'Agoda'],
  ['hzhotel', '杭州订单号', ''],
  ['insure', '旅游保险', '保单号'],
];
const WEATHER = [
  { city: '杭州', t: '1–8°', note: '约 12 天有雨雪', href: 'https://www.weather.com.cn/weather/101210101.shtml' },
  { city: '上海', t: '~5°', note: '湿冷有风', href: 'https://www.weather.com.cn/weather/101020100.shtml' },
  { city: '苏州', t: '1–8°', note: '和杭州差不多', href: 'https://www.weather.com.cn/weather/101190401.shtml' },
];
const SOS: [string, string][] = [['报警', '110'], ['急救', '120'], ['火警', '119']];
const COVER: Record<string, string> = { 杭州: 'hubin1', 上海: 'northbund1', 苏州: 'pingjiang1' };
const gmap = (h: Hotel) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([h.name, h.address].filter(Boolean).join(' '))}`;
const fullAddress = (h: Hotel) => [h.address, h.name].filter(Boolean).join(' ');
const flightStatus = (f: Flight) => `https://www.google.com/search?q=${encodeURIComponent(`${f.no} ${f.date} flight status`)}`;

export default function InfoView({ active, rootSignal }: { active: boolean; rootSignal: number }) {
  const [info, setInfo, ready] = useStored<Info | null>('tripInfo2', null);
  const [me, setMe] = useStored<Record<string, string>>('tripMe', {});
  const [path, setPath] = useState('');
  const [toast, setToast] = useState('');
  const scrolls = useRef<Record<string, number>>({});
  const depth = useRef(0);

  useEffect(() => { if (ready && !info) setInfo(seedInfo()); }, [ready, info, setInfo]);

  useEffect(() => {
    let first = true;
    const read = () => {
      const p = parse(first ? startHash : undefined);
      first = false;
      if (p === null) return;
      depth.current = Math.min(depth.current, p ? p.split('/').length : 0);
      setPath(prev => {
        if (p.length < prev.length) requestAnimationFrame(() => scrollTo(0, scrolls.current[p] ?? 0));
        return p;
      });
    };
    read();
    addEventListener('popstate', read);
    addEventListener('hashchange', read);
    return () => { removeEventListener('popstate', read); removeEventListener('hashchange', read); };
  }, []);
  // tapping the 速查 tab again goes back to the 速查 home
  const firstSignal = useRef(rootSignal);
  useEffect(() => {
    if (rootSignal === firstSignal.current) return;
    depth.current = 0;
    history.replaceState(null, '', '#info');
    setPath('');
    scrollTo(0, 0);
  }, [rootSignal]);
  // coming back to this tab: put the sub-page back in the address bar
  useEffect(() => { if (active) history.replaceState(null, '', path ? `#info/${path}` : '#info'); }, [active, path]);

  const open = (p: string) => {
    scrolls.current[path] = scrollY;
    history.pushState(null, '', `#info/${p}`);
    depth.current += 1;
    setPath(p);
    requestAnimationFrame(() => scrollTo(0, 0));
  };
  const back = () => {
    if (depth.current > 0) { depth.current -= 1; history.back(); return; } // popstate brings the parent back
    const parent = path.includes('/') ? path.split('/')[0] : '';
    history.replaceState(null, '', parent ? `#info/${parent}` : '#info');
    setPath(parent);
    requestAnimationFrame(() => scrollTo(0, scrolls.current[parent] ?? 0));
  };

  const say = (t: string) => { setToast(t); setTimeout(() => setToast(''), 1600); };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); say('已复制'); } catch { say('复制失败，请长按选择'); } };

  const patchFlight = (id: string, v: Partial<Flight>) => setInfo(s => s && { ...s, flights: s.flights.map(f => (f.id === id ? { ...f, ...v } : f)) });
  const patchHotel = (id: string, v: Partial<Hotel>) => setInfo(s => s && { ...s, hotels: s.hotels.map(h => (h.id === id ? { ...h, ...v } : h)) });

  if (!info) return <header className="largeTitle"><h1>速查</h1></header>;

  const [section, id] = path.split('/');
  const flights = [...info.flights].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const filled = ME.filter(([k]) => me[k]?.trim()).length;
  let page: React.ReactNode;

  if (section === 'flights' && id) {
    const f = info.flights.find(x => x.id === id);
    page = f ? (
      <FlightPage f={f} onBack={back} onPatch={v => patchFlight(f.id, v)} copy={copy}
        onDelete={() => { f.attach.forEach(a => a.kind === 'file' && delFile(a.id)); setInfo(s => s && { ...s, flights: s.flights.filter(x => x.id !== f.id) }); back(); }} />
    ) : <Missing onBack={back} />;
  } else if (section === 'hotels' && id) {
    const h = info.hotels.find(x => x.id === id);
    page = h ? (
      <HotelPage h={h} onBack={back} onPatch={v => patchHotel(h.id, v)} copy={copy}
        onDelete={() => { h.attach.forEach(a => a.kind === 'file' && delFile(a.id)); setInfo(s => s && { ...s, hotels: s.hotels.filter(x => x.id !== h.id) }); back(); }} />
    ) : <Missing onBack={back} />;
  } else if (section === 'flights') {
    page = (
      <>
        <SubNav title="航班" back="速查" onBack={back} action={
          <button className="navAction" aria-label="添加航班" onClick={() => {
            const nid = uid();
            setInfo(s => s && { ...s, flights: [...s.flights, { id: nid, label: '', no: '', date: '', time: '', from: '', to: '', note: '', attach: [] }] });
            open(`flights/${nid}`);
          }}><IconPlus /></button>} />
        <div className="page"><div className="inner cards">
          {flights.map(f => (
            <article key={f.id} className="bigCard">
              <button className="cardHead" onClick={() => open(`flights/${f.id}`)}>
                <span className="kicker">{[f.label, shortDate(f.date)].filter(Boolean).join(' · ') || '新航班'}</span>
                <span className="cardTitleRow"><b className="flightNo tnum">{f.no || '未填航班号'}</b><Chevron className="chev" /></span>
                <span className="passRoute">
                  <span>{f.from || '—'}</span><IconPlane className="passPlane" /><span>{f.to || '—'}</span>
                </span>
                {f.time && <span className="passTime tnum">起飞 {f.time}</span>}
                {f.note && <span className="cardNote">{f.note}</span>}
              </button>
              <div className="quick">
                <button className="qBtn" disabled={!f.no} onClick={() => copy(f.no)}><IconCopy />复制航班号</button>
                <a className="qBtn" href={f.no ? flightStatus(f) : undefined} aria-disabled={!f.no} target="_blank" rel="noopener noreferrer"><IconSearch />航班动态</a>
              </div>
              <AttachChips items={f.attach} />
            </article>
          ))}
        </div></div>
      </>
    );
  } else if (section === 'hotels') {
    page = (
      <>
        <SubNav title="酒店" back="速查" onBack={back} action={
          <button className="navAction" aria-label="添加酒店" onClick={() => {
            const nid = uid();
            setInfo(s => s && { ...s, hotels: [...s.hotels, { id: nid, city: '', name: '', dates: '', address: '', note: '', attach: [] }] });
            open(`hotels/${nid}`);
          }}><IconPlus /></button>} />
        <div className="page"><div className="inner cards">
          {info.hotels.map(h => <HotelCard key={h.id} h={h} onOpen={() => open(`hotels/${h.id}`)} copy={copy} />)}
        </div></div>
      </>
    );
  } else if (section === 'weather') {
    page = (
      <>
        <SubNav title="天气" back="速查" onBack={back} />
        <div className="page"><div className="inner">
          <div className="section">
            <h2>1 月平均 · 点城市看 7 天预报</h2>
            <div className="weather">
              {WEATHER.map(w => (
                <a key={w.city} className="wx" href={w.href} target="_blank" rel="noopener noreferrer">
                  <span>{w.city}</span><b className="tnum">{w.t}</b><small>{w.note}</small>
                </a>
              ))}
            </div>
            <p className="foot">早晚接近 0°C，洋葱式穿法，羽绒服要盖过臀部。</p>
          </div>
        </div></div>
      </>
    );
  } else if (section === 'me') {
    page = (
      <>
        <SubNav title="我的信息" back="速查" onBack={back} />
        <div className="page"><div className="inner">
          <div className="section">
            <div className="group">
              {ME.map(([k, label, ph]) => (
                <label key={k} className="field">
                  <span>{label}</span>
                  <input value={me[k] ?? ''} placeholder={ph || '未填写'} autoComplete="off" onChange={e => setMe(m => ({ ...m, [k]: e.target.value }))} />
                </label>
              ))}
            </div>
            <p className="foot">只保存在这台手机的浏览器里，不会上传。</p>
          </div>
        </div></div>
      </>
    );
  } else if (section === 'sos') {
    page = (
      <>
        <SubNav title="紧急电话" back="速查" onBack={back} />
        <div className="page"><div className="inner">
          <div className="section">
            <div className="group">
              {SOS.map(([l, n]) => (
                <a key={n} className="row" href={`tel:${n}`}><span className="main"><span className="title">{l}</span></span><span className="value tnum callNum">{n}</span></a>
              ))}
            </div>
            <p className="foot">护照原件每天随身带：灵隐、上博、高铁、迪士尼都要。</p>
          </div>
        </div></div>
      </>
    );
  } else {
    const next = flights.find(f => f.date && f.date >= new Date().toISOString().slice(0, 10)) ?? flights[0];
    page = (
      <>
        <header className="largeTitle"><h1>速查</h1><p>点卡片打开</p></header>
        <div className="page"><div className="inner">
          <div className="tiles">
            <Tile icon={<IconPlane />} title="航班" sub={next ? [next.label, next.no, shortDate(next.date), next.time].filter(Boolean).join(' ') : '添加航班'} onClick={() => open('flights')} />
            <Tile icon={<IconBed />} title="酒店" sub={info.hotels.map(h => h.city).filter(Boolean).join(' · ') || '添加酒店'} onClick={() => open('hotels')} />
            <Tile icon={<IconCloud />} title="天气" sub="杭州 · 上海 · 苏州" onClick={() => open('weather')} />
            <Tile icon={<IconPerson />} title="我的信息" sub={`已填 ${filled} / ${ME.length}`} onClick={() => open('me')} />
            <Tile wide icon={<IconPhone />} title="紧急电话" sub="报警 110 · 急救 120 · 火警 119" onClick={() => open('sos')} />
          </div>
          <Converter />
        </div></div>
      </>
    );
  }

  return (
    <>
      <div key={section + (id ?? '')} className={path ? 'pushed' : undefined}>{page}</div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function Tile({ icon, title, sub, onClick, wide }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void; wide?: boolean }) {
  return (
    <button className={`tile${wide ? ' wide' : ''}`} onClick={onClick}>
      <span className="tileIcon">{icon}</span>
      <span className="tileText"><b>{title}</b><small>{sub}</small></span>
    </button>
  );
}

function SubNav({ title, back, onBack, action }: { title: string; back: string; onBack: () => void; action?: React.ReactNode }) {
  return (
    <div className="nav subNav">
      <div className="subNavInner">
        <button className="backBtn" onClick={onBack}><ChevronLeft />{back}</button>
        <h1>{title}</h1>
        <div className="subNavAction">{action}</div>
      </div>
    </div>
  );
}

function Missing({ onBack }: { onBack: () => void }) {
  return (<><SubNav title="" back="返回" onBack={onBack} /><p className="empty">找不到这一项</p></>);
}

/* ---------- flight ---------- */
function FlightPage({ f, onBack, onPatch, onDelete, copy }: { f: Flight; onBack: () => void; onPatch: (v: Partial<Flight>) => void; onDelete: () => void; copy: (t: string) => void }) {
  const [edit, setEdit] = useState(!f.no && !f.label && !f.date);
  return (
    <>
      <SubNav title={f.label || '航班'} back="航班" onBack={onBack} action={<button className="navAction text" onClick={() => setEdit(true)}>编辑</button>} />
      <div className="page"><div className="inner">
        <div className="pass">
          <div className="passTop">
            <span className="kicker">{[f.label, shortDate(f.date)].filter(Boolean).join(' · ')}</span>
            <b className="tnum">{f.no || '未填航班号'}</b>
          </div>
          <div className="passRoute">
            <span>{f.from || '—'}</span><IconPlane className="passPlane" /><span>{f.to || '—'}</span>
          </div>
          {f.time && <div className="passTime tnum">起飞 {f.time}</div>}
        </div>
        {f.note && <div className="card noteCard"><p>{f.note}</p></div>}
        {f.no && <div className="actions"><button className="btn plain" onClick={() => copy(f.no)}><IconCopy />复制航班号</button></div>}
        <Attachments items={f.attach} onChange={attach => onPatch({ attach })} />
      </div></div>

      <Sheet open={edit} onClose={() => setEdit(false)} title="编辑航班">
        <div className="group form">
          <Field label="名称" value={f.label} ph="去程 / 回程" onChange={label => onPatch({ label })} />
          <Field label="航班号" value={f.no} ph="如 9C6515" onChange={no => onPatch({ no: no.toUpperCase() })} />
          <Field label="日期" type="date" value={f.date} onChange={date => onPatch({ date })} />
          <Field label="起飞" type="time" value={f.time} onChange={time => onPatch({ time })} />
          <Field label="出发" value={f.from} ph="机场 / 航站楼" onChange={from => onPatch({ from })} />
          <Field label="到达" value={f.to} ph="机场" onChange={to => onPatch({ to })} />
          <textarea className="textField" rows={3} placeholder="备注（值机、行李额…）" value={f.note} onChange={e => onPatch({ note: e.target.value })} />
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setEdit(false)}>完成</button>
          <button className="btn danger" onClick={() => { if (confirm('删除这个航班和它的附件？')) onDelete(); }}>删除航班</button>
        </div>
      </Sheet>
    </>
  );
}

/* ---------- hotel ---------- */
function HotelPage({ h, onBack, onPatch, onDelete, copy }: { h: Hotel; onBack: () => void; onPatch: (v: Partial<Hotel>) => void; onDelete: () => void; copy: (t: string) => void }) {
  const [edit, setEdit] = useState(!h.name);
  return (
    <>
      <SubNav title={h.city || '酒店'} back="酒店" onBack={onBack} action={<button className="navAction text" onClick={() => setEdit(true)}>编辑</button>} />
      <div className="page"><div className="inner">
        <div className="hotelHead">
          <span className="kicker">{h.dates}</span>
          <h2>{h.name || '新酒店'}</h2>
          <p>{h.address}</p>
        </div>
        {h.name && (
          <div className="actions">
            <a className="btn" href={amap(h.name, h.city)} target="_blank" rel="noopener noreferrer"><IconNav />用高德导航</a>
            <div className="btnRow">
              <a className="btn plain" href={gmap(h)} target="_blank" rel="noopener noreferrer"><IconPin />Google 地图</a>
              <button className="btn plain" onClick={() => copy(fullAddress(h))}><IconCopy />复制地址</button>
            </div>
          </div>
        )}
        {h.note && <div className="card noteCard"><p>{h.note}</p></div>}
        <Attachments items={h.attach} onChange={attach => onPatch({ attach })} />
      </div></div>

      <Sheet open={edit} onClose={() => setEdit(false)} title="编辑酒店">
        <div className="group form">
          <Field label="城市" value={h.city} ph="上海" onChange={city => onPatch({ city })} />
          <Field label="酒店名" value={h.name} ph="中文全名，导航用" onChange={name => onPatch({ name })} />
          <Field label="日期" value={h.dates} ph="1/1 – 1/7 · 6 晚" onChange={dates => onPatch({ dates })} />
          <Field label="地址" value={h.address} ph="中文地址" onChange={address => onPatch({ address })} />
          <textarea className="textField" rows={4} placeholder="备注（早餐、交通、订单…）" value={h.note} onChange={e => onPatch({ note: e.target.value })} />
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setEdit(false)}>完成</button>
          <button className="btn danger" onClick={() => { if (confirm('删除这家酒店和它的附件？')) onDelete(); }}>删除酒店</button>
        </div>
      </Sheet>

    </>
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

/* ---------- attachments: links and files (PDF / images) ---------- */
/** Object URLs for an item's stored files, released when the item goes away. */
function useFileUrls(items: Attach[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const fileIds = items.filter(a => a.kind === 'file').map(a => a.id).join();

  useEffect(() => {
    let live = true;
    const made: string[] = [];
    (async () => {
      const out: Record<string, string> = {};
      for (const id of fileIds ? fileIds.split(',') : []) {
        const b = await getFile(id).catch(() => undefined);
        if (b) { out[id] = URL.createObjectURL(b); made.push(out[id]); }
      }
      if (live) setUrls(out);
    })();
    return () => { live = false; made.forEach(u => URL.revokeObjectURL(u)); };
  }, [fileIds]);
  return urls;
}

const hrefOf = (a: Attach, urls: Record<string, string>) => (a.kind === 'link' ? a.url : urls[a.id]);

/** Attachments as one-tap chips on the list cards. */
function AttachChips({ items }: { items: Attach[] }) {
  const urls = useFileUrls(items);
  if (!items.length) return null;
  return (
    <div className="attChips">
      {items.map(a => (
        <a key={a.id} className="attChip" href={hrefOf(a, urls)} aria-disabled={!hrefOf(a, urls)} target="_blank" rel="noopener noreferrer">
          {a.kind === 'link' ? <IconLink /> : <IconDoc />}<span>{a.title}</span>
        </a>
      ))}
    </div>
  );
}

function HotelCard({ h, onOpen, copy }: { h: Hotel; onOpen: () => void; copy: (t: string) => void }) {
  const cover = COVER[h.city];
  return (
    <article className="bigCard">
      {cover && (
        <button className="cardCover" onClick={onOpen} tabIndex={-1} aria-hidden>
          <img src={`/img/${cover}.jpg`} alt="" width={508} height={339} loading="lazy" decoding="async" />
          <span className="coverCity">{h.city}</span>
        </button>
      )}
      <button className="cardHead" onClick={onOpen}>
        <span className="kicker">{h.dates || (cover ? '' : h.city)}</span>
        <span className="cardTitleRow"><b className="hotelName">{h.name || '新酒店'}</b><Chevron className="chev" /></span>
        {h.address && <span className="cardSub">{h.address}</span>}
      </button>
      {h.name && (
        <div className="quick three">
          <a className="qBtn" href={amap(h.name, h.city)} target="_blank" rel="noopener noreferrer"><IconNav />高德</a>
          <a className="qBtn" href={gmap(h)} target="_blank" rel="noopener noreferrer"><IconPin />Google</a>
          <button className="qBtn" onClick={() => copy(fullAddress(h))}><IconCopy />复制地址</button>
        </div>
      )}
      <AttachChips items={h.attach} />
      {cover && CR[cover] && <span className="cardCredit">{`${h.city}一带 · 照片 ${CR[cover]} · Wikimedia Commons`}</span>}
    </article>
  );
}

/* ---------- RM ⇄ ¥ ---------- */
type Rate = { rate: number; date: string; at: number };
function Converter() {
  const [rate, setRate] = useStored<Rate | null>('tripRate', null);
  const [rm, setRm] = useState('100');
  const [cny, setCny] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const ready = useRef(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const r = await fetch('https://api.frankfurter.dev/v1/latest?from=MYR&to=CNY', { cache: 'no-store' });
      const j = await r.json();
      if (!j?.rates?.CNY) throw new Error('no rate');
      setRate({ rate: j.rates.CNY, date: j.date, at: Date.now() });
      setState('idle');
    } catch {
      try { // second source
        const r = await fetch('https://open.er-api.com/v6/latest/MYR', { cache: 'no-store' });
        const j = await r.json();
        if (!j?.rates?.CNY) throw new Error('no rate');
        setRate({ rate: j.rates.CNY, date: new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10), at: Date.now() });
        setState('idle');
      } catch { setState('error'); }
    }
  }, [setRate]);

  useEffect(() => {
    if (ready.current) return;
    ready.current = true;
    const t = setTimeout(() => {
      const saved = (() => { try { return JSON.parse(localStorage.getItem('tripRate') || 'null') as Rate | null; } catch { return null; } })();
      if (!saved || Date.now() - saved.at > 3 * 3600e3) load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const r = rate?.rate ?? 0;
  const fmt = (n: number) => (Number.isFinite(n) ? String(Math.round(n * 100) / 100) : '');
  useEffect(() => { if (r && rm !== '' && cny === '') setCny(fmt(parseFloat(rm) * r)); /* first fill */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r]);

  return (
    <div className="section">
      <h2>汇率换算</h2>
      <div className="fx">
        <label className="fxField">
          <span>RM</span>
          <input inputMode="decimal" value={rm} placeholder="0" onChange={e => { setRm(e.target.value); setCny(r && e.target.value ? fmt(parseFloat(e.target.value) * r) : ''); }} />
        </label>
        <IconSwap className="fxSwap" />
        <label className="fxField">
          <span>¥</span>
          <input inputMode="decimal" value={cny} placeholder="0" onChange={e => { setCny(e.target.value); setRm(r && e.target.value ? fmt(parseFloat(e.target.value) / r) : ''); }} />
        </label>
      </div>
      <p className="foot">
        {r ? `1 RM = ¥${r.toFixed(4)} · ¥1 = RM${(1 / r).toFixed(4)} · ${rate!.date} 汇率` : state === 'loading' ? '正在取汇率…' : '还没有汇率'}
        {state === 'error' && '（没网，用上次的）'}
        {' '}<button className="linkBtn" onClick={load} disabled={state === 'loading'}>刷新</button>
      </p>
    </div>
  );
}

function Attachments({ items, onChange }: { items: Attach[]; onChange: (a: Attach[]) => void }) {
  const urls = useFileUrls(items);
  const [adding, setAdding] = useState(false);
  const [link, setLink] = useState({ title: '', url: '' });
  const [busy, setBusy] = useState(false);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const added: Attach[] = [];
    for (const file of Array.from(files)) {
      const id = uid();
      try { await putFile(id, file); added.push({ id, kind: 'file', title: file.name.replace(/\.[^.]+$/, ''), type: file.type, size: file.size }); }
      catch { alert(`${file.name} 存不进去（手机空间不够？）`); }
    }
    onChange([...items, ...added]);
    setBusy(false);
  };
  const saveLink = () => {
    let url = link.url.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    let host = url;
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
    onChange([...items, { id: uid(), kind: 'link', title: link.title.trim() || host, url }]);
    setLink({ title: '', url: '' });
    setAdding(false);
  };
  const remove = (a: Attach) => {
    if (!confirm(`删除「${a.title}」？`)) return;
    if (a.kind === 'file') delFile(a.id).catch(() => {});
    onChange(items.filter(x => x.id !== a.id));
  };

  return (
    <div className="section">
      <h2>订单和文件</h2>
      <div className="group">
        {items.map(a => {
          const href = hrefOf(a, urls);
          let sub = '';
          if (a.kind === 'link') { try { sub = new URL(a.url!).hostname.replace(/^www\./, ''); } catch { sub = a.url ?? ''; } }
          else sub = `${a.type === 'application/pdf' ? 'PDF' : a.type?.startsWith('image/') ? '图片' : '文件'} · ${fileSize(a.size)}`;
          return (
            <div key={a.id} className="row attRow">
              <a className="attMain" href={href} target="_blank" rel="noopener noreferrer" aria-disabled={!href}>
                <span className="attIcon">{a.kind === 'link' ? <IconLink /> : <IconDoc />}</span>
                <span className="main"><span className="title">{a.title}</span><span className="sub">{sub}</span></span>
              </a>
              <button className="attDel" aria-label={`删除 ${a.title}`} onClick={() => remove(a)}><IconClose /></button>
            </div>
          );
        })}
        <button className="row addRow" onClick={() => setAdding(true)}><IconLink className="addIcon" /><span className="addText">添加链接</span></button>
        <label className="row addRow">
          <IconDoc className="addIcon" /><span className="addText">{busy ? '保存中…' : '添加 PDF 或截图'}</span>
          <input type="file" accept="application/pdf,image/*" multiple className="sr" onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
      </div>
      <p className="foot">文件存在这台手机的浏览器里。</p>

      <Sheet open={adding} onClose={() => setAdding(false)} title="添加链接">
        <form onSubmit={e => { e.preventDefault(); saveLink(); }}>
          <div className="group form">
            <label className="field"><span>链接</span><input inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="https://…" value={link.url} data-autofocus="" onChange={e => setLink(l => ({ ...l, url: e.target.value }))} /></label>
            <label className="field"><span>名称</span><input placeholder="如 Agoda 订单" value={link.title} onChange={e => setLink(l => ({ ...l, title: e.target.value }))} /></label>
          </div>
          <div className="actions"><button className="btn" type="submit" disabled={!link.url.trim()}>添加</button></div>
        </form>
      </Sheet>
    </div>
  );
}
