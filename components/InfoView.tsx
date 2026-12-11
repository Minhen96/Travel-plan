'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { amap } from '@/lib/data';
import { uid } from '@/lib/prep';
import { startHash } from '@/lib/startHash';
import { applyPatches, blankEntry, delFile, fileSize, getFile, putFile, seedExtras, seedInfo, shortDate, type Attach, type Entry, type Flight, type Hotel, type Info, type Net } from '@/lib/info';
import Sheet from './Sheet';
import { hrefOf, useFileUrls } from './useFileUrls';
import { PhotoManager } from './PlanEdit';
import { photoCredit, type Plan } from '@/lib/plan';
import { getPass, setPass, subscribeSync, syncState, type SyncStatus } from './sync';
import { useStored } from './useStored';
import {
  Chevron, ChevronLeft, IconBed, IconClose, IconCloud, IconCopy, IconDoc, IconLink, IconNav, IconPerson, IconPhone, IconPin, IconCalendarAdd, IconMore, IconPencil, IconPlane, IconPlus, IconRain, IconRefresh, IconSearch, IconSignal, IconSnow, IconSun, IconSwap, IconTicket, IconTrain,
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
  const [sos, setSos] = useState(false);
  const [plan] = useStored<Plan | null>('tripPlan', null);
  const scrolls = useRef<Record<string, number>>({});
  const depth = useRef(0);

  useEffect(() => {
    if (ready && !info) setInfo({ ...seedInfo(), ...seedExtras() });
    else if (info && !info.tickets) setInfo({ ...info, ...seedExtras() });
    else if (info) { const patched = applyPatches(info); if (patched) setInfo(patched); }
  }, [ready, info, setInfo]);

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

  if (!info || !info.tickets || !info.rides || !info.net) return null;

  const [section, id] = path.split('/');
  const flights = [...info.flights].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  let page: React.ReactNode;

  const tickets = info.tickets, rides = info.rides, net = info.net;
  const sortE = (l: Entry[]) => [...l].sort((a, b) => ((a.date || '9') + a.time).localeCompare((b.date || '9') + b.time));
  const listKey = section === 'tickets' ? 'tickets' : 'rides';
  const patchEntry = (key: 'tickets' | 'rides', eid: string, v: Partial<Entry>) =>
    setInfo(s => s && { ...s, [key]: (s[key] ?? []).map(e => (e.id === eid ? { ...e, ...v } : e)) });

  if ((section === 'tickets' || section === 'rides') && id) {
    const e = info[listKey]!.find(x => x.id === id);
    page = e ? (
      <EntryPage e={e} back={section === 'tickets' ? '门票' : '交通'} onBack={back} copy={copy} onPatch={v => patchEntry(listKey, e.id, v)}
        onDelete={() => { e.attach.forEach(a => a.kind === 'file' && delFile(a.id)); setInfo(s => s && { ...s, [listKey]: (s[listKey] ?? []).filter(x => x.id !== e.id) }); back(); }} />
    ) : <Missing onBack={back} />;
  } else if (section === 'tickets' || section === 'rides') {
    const list = sortE(section === 'tickets' ? tickets : rides);
    page = (
      <>
        <SubNav title={section === 'tickets' ? '门票' : '交通'} back="速查" onBack={back} action={
          <button className="navAction" aria-label="添加" onClick={() => {
            const n = blankEntry();
            setInfo(s => s && { ...s, [listKey]: [...(s[listKey] ?? []), n] });
            open(`${section}/${n.id}`);
          }}><IconPlus /></button>} />
        <div className="page"><div className="inner cards">
          {section === 'rides' && <TipCard text={info.ridesTip ?? RIDES_TIP} onSave={ridesTip => setInfo(s => s && { ...s, ridesTip })} />}
          {list.map(e => <EntryCard key={e.id} e={e} onOpen={() => open(`${section}/${e.id}`)} copy={copy} />)}
          {list.length === 0 && <p className="empty">点右上角 + 添加</p>}
        </div></div>
      </>
    );
  } else if (section === 'flights' && id) {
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
          <Weather />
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
          <Converter />
        </div></div>
      </>
    );
  } else if (section === 'net') {
    page = (
      <>
        <SubNav title="网络和 eSIM" back="速查" onBack={back} />
        <div className="page"><div className="inner">
          <NetSections net={net} onPatch={v => setInfo(s => s && { ...s, net: { ...s.net!, ...v } })} />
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
  } else if (section !== 'others') {
    const today = new Date().toISOString().slice(0, 10);
    const nextTicket = sortE(tickets).find(t => t.date && t.date >= today);
    const pdays = (plan?.days ?? []).slice().sort((x, y) => x.date.localeCompare(y.date));
    const tonight = (pdays.find(d => d.date === today) ?? (pdays[0] && today < pdays[0].date ? pdays[0] : undefined))?.stay ?? '';
    const next = flights.find(f => f.date && f.date >= new Date().toISOString().slice(0, 10)) ?? flights[0];
    page = (
      <>
        <div className="page topPage"><div className="inner">
          <Weather compact onOpen={() => open('weather')} />
          <Converter compact />
          <div className="group homeList">
            <HomeRow icon={<IconPlane />} title="航班" sub={next ? [next.label, next.no, shortDate(next.date), next.time].filter(Boolean).join(' ') : '添加航班'} onClick={() => open('flights')} />
            <HomeRow icon={<IconBed />} title="酒店" sub={tonight ? `今晚：${tonight}` : info.hotels.map(h => h.city).filter(Boolean).join(' · ') || '添加酒店'} onClick={() => open('hotels')} />
            <HomeRow icon={<IconTicket />} title="门票" sub={nextTicket ? `下一个 ${shortDate(nextTicket.date)} ${nextTicket.title}` : `${tickets.length} 项`} onClick={() => open('tickets')} />
            <HomeRow icon={<IconTrain />} title="交通" sub={`${rides.length} 段车 · 地铁乘车码`} onClick={() => open('rides')} />
            <HomeRow icon={<IconMore />} title="其他" sub="网络 · 同步 · 提醒日历 · 紧急电话" onClick={() => open('others')} />
          </div>
        </div></div>
      </>
    );
  } else if (section === 'others') {
    page = (
      <>
        <SubNav title="其他" back="速查" onBack={back} />
        <div className="page"><div className="inner">
          <div className="section">
            <div className="group">
              <button className="row" onClick={() => open('net')}>
                <span className="rowIcon"><IconSignal /></span>
                <span className="main"><span className="title">网络和 eSIM</span><span className="sub">{[net.provider, net.until && `到期 ${shortDate(net.until)}`].filter(Boolean).join(' · ') || '测试网络、记下 eSIM 信息'}</span></span>
                <Chevron className="chev" />
              </button>
              <SyncRow />
              <CalendarRow copy={copy} />
              <button className="row" onClick={() => setSos(true)}>
                <span className="rowIcon danger"><IconPhone /></span>
                <span className="main"><span className="title">紧急电话</span><span className="sub">报警 110 · 急救 120 · 火警 119</span></span>
                <Chevron className="chev" />
              </button>
            </div>
          </div>
        </div></div>
      </>
    );
  }

  const sosSheet = (
        <Sheet open={sos} onClose={() => setSos(false)} title="紧急电话">
          <div className="group form">
            {SOS.map(([l, n]) => (
              <a key={n} className="row" href={`tel:${n}`}><span className="main"><span className="title">{l}</span></span><span className="value tnum callNum">{n}</span></a>
            ))}
          </div>
          <p className="placeDesc" style={{ fontSize: 14 }}>护照原件每天随身带：灵隐、上博、高铁、迪士尼都要。</p>
        </Sheet>
  );

  return (
    <>
      {sosSheet}
      <div key={section + (id ?? '')} className={path ? 'pushed' : undefined}>{page}</div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function HomeRow({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button className="row homeRow" onClick={onClick}>
      <span className="rowIcon">{icon}</span>
      <span className="main"><span className="title">{title}</span><span className="sub">{sub}</span></span>
      <Chevron className="chev" />
    </button>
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

/* ---------- calendar feed ---------- */
function CalendarRow({ copy }: { copy: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const pass = typeof window !== 'undefined' ? getPass() : '';
  const url = pass ? `${location.host}/api/cal?k=${encodeURIComponent(pass)}` : '';
  return (
    <>
      <button className="row" onClick={() => setOpen(true)}>
        <span className="rowIcon"><IconCalendarAdd /></span>
        <span className="main"><span className="title">提醒和日历</span><span className="sub">待办、航班、门票、高铁加到 iPhone 日历，到时间会提醒</span></span>
        <Chevron className="chev" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="提醒和日历">
        {!pass ? (
          <p className="placeDesc">先在「两台手机同步」输入密码，才能订阅。</p>
        ) : (
          <>
            <p className="placeDesc" style={{ fontSize: 15 }}>订阅后，iPhone 日历会自动出现：有日期的待办（当天 9:00 或设定时间提醒）、航班（起飞前 3 小时提醒）、门票和高铁（前 1 小时提醒）。在这里改了，日历大约一小时内会跟着更新。</p>
            <div className="actions">
              <a className="btn" href={`webcal://${url}`}>订阅到 iPhone 日历</a>
              <button className="btn plain" onClick={() => copy(`https://${url}`)}>复制订阅链接</button>
            </div>
            <div className="card tipCard" style={{ marginTop: 14 }}>
              <b>没有响提醒？</b>
              <p>iPhone 设置 → 日历 → 账户 → 已订阅的日历 → 江南行程，关掉「移除提醒」。</p>
              <p>两个人都要在自己的手机订阅一次。链接里有密码，别发到群里。</p>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}

/* ---------- 同步 ---------- */
const SYNC_TEXT: Record<SyncStatus, string> = {
  off: '还没开启（服务器未设置）', 'need-pass': '输入密码，和另一台手机共用数据', 'bad-pass': '密码不对，点这里重新输入',
  syncing: '同步中…', ok: '已同步', offline: '没网，连上后自动同步',
};
function SyncRow() {
  const st = useSyncExternalStore(subscribeSync, syncState, syncState);
  const [open, setOpen] = useState(false);
  const [pass, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const t = st.at ? new Date(st.at) : null;
  const sub = st.status === 'ok' && t ? `已同步 · ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` : SYNC_TEXT[st.status];
  const submit = async () => {
    setBusy(true); setErr('');
    const r = await setPass(pass);
    setBusy(false);
    if (r === 'ok' || r === 'syncing') setOpen(false);
    else setErr(r === 'bad-pass' || r === 'need-pass' ? '密码不对' : r === 'offline' ? '没网，稍后再试' : '服务器还没设置好');
  };
  return (
    <>
      <button className="row" onClick={() => { setP(getPass()); setErr(''); setOpen(true); }}>
        <span className={`rowIcon${st.status === 'bad-pass' ? ' danger' : ''}`}><IconRefresh className={st.status === 'syncing' ? 'spin' : undefined} /></span>
        <span className="main"><span className="title">两台手机同步</span><span className="sub">{sub}</span></span>
        <Chevron className="chev" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="两台手机同步">
        <p className="placeDesc" style={{ fontSize: 15 }}>待办、行李、航班酒店门票、每一站的笔记和文件都会同步。两台手机输入同一个密码就行。第一次连上时，以服务器上已有的数据为准。</p>
        <form onSubmit={e => { e.preventDefault(); submit(); }}>
          <div className="group form">
            <label className="field"><span>密码</span><input type="password" autoComplete="current-password" value={pass} data-autofocus="" onChange={e => setP(e.target.value)} /></label>
          </div>
          {err && <p className="foot" style={{ color: 'var(--danger)', margin: '8px 4px 0' }}>{err}</p>}
          <div className="actions"><button className="btn" type="submit" disabled={busy || !pass.trim()}>{busy ? '连接中…' : '连接'}</button></div>
        </form>
      </Sheet>
    </>
  );
}

const RIDES_TIP = '地铁 · 公交\n支付宝 → 出行 → 地铁，先选好城市（杭州 / 上海 / 苏州）再开通乘车码，出发前开通好。\n上海地铁也可以直接刷 Visa 感应卡进站。\n打车：高德地图里直接叫车，或用滴滴。';
function TipCard({ text, onSave }: { text: string; onSave: (t: string) => void }) {
  const [edit, setEdit] = useState(false);
  const [title, ...rest] = text.split('\n');
  return (
    <>
      <button className="card tipCard tipEdit" onClick={() => setEdit(true)}>
        <b>{title}</b>
        {rest.filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}
        <span className="tipPen"><IconPencil /></span>
      </button>
      <Sheet open={edit} onClose={() => setEdit(false)} title="编辑小贴士">
        <div className="group form">
          <textarea className="textField" rows={8} value={text} onChange={e => onSave(e.target.value)} />
        </div>
        <p className="foot" style={{ margin: '8px 4px 0' }}>第一行是标题。</p>
        <div className="actions"><button className="btn" onClick={() => setEdit(false)}>完成</button></div>
      </Sheet>
    </>
  );
}

/* ---------- 门票 / 交通 entries ---------- */
function EntryCard({ e, onOpen, copy }: { e: Entry; onOpen: () => void; copy: (t: string) => void }) {
  return (
    <article className="bigCard">
      <button className="cardHead" onClick={onOpen}>
        <span className="kicker tnum">{[shortDate(e.date), e.time].filter(Boolean).join(' · ') || '未定日期'}</span>
        <span className="cardTitleRow"><b className="hotelName">{e.title || '新项目'}</b><Chevron className="chev" /></span>
        {e.code && <span className="cardSub tnum">{e.code}</span>}
        {e.note && <span className="cardNote">{e.note}</span>}
      </button>
      {(e.place || e.code) && (
        <div className="quick">
          {e.place && <a className="qBtn" href={amap(e.place, e.city)} target="_blank" rel="noopener noreferrer"><IconNav />高德导航</a>}
          {e.code && <button className="qBtn" onClick={() => copy(e.code)}><IconCopy />复制订单号</button>}
        </div>
      )}
      <AttachChips items={e.attach} />
    </article>
  );
}

function EntryPage({ e, back, onBack, onPatch, onDelete, copy }: { e: Entry; back: string; onBack: () => void; onPatch: (v: Partial<Entry>) => void; onDelete: () => void; copy: (t: string) => void }) {
  const [edit, setEdit] = useState(!e.title);
  return (
    <>
      <SubNav title={back} back={back} onBack={onBack} action={<button className="navAction text" onClick={() => setEdit(true)}>编辑</button>} />
      <div className="page"><div className="inner">
        <div className="hotelHead">
          <span className="kicker tnum">{[shortDate(e.date), e.time].filter(Boolean).join(' · ')}</span>
          <h2>{e.title || '新项目'}</h2>
          {e.code && <p className="tnum">订单号 / 座位：{e.code}</p>}
        </div>
        <div className="actions">
          {e.place && <a className="btn" href={amap(e.place, e.city)} target="_blank" rel="noopener noreferrer"><IconNav />高德导航：{e.place}</a>}
          {e.code && <button className="btn plain" onClick={() => copy(e.code)}><IconCopy />复制订单号</button>}
        </div>
        {e.note && <div className="card noteCard"><p>{e.note}</p></div>}
        <Attachments items={e.attach} onChange={attach => onPatch({ attach })} />
      </div></div>
      <Sheet open={edit} onClose={() => setEdit(false)} title="编辑">
        <div className="group form">
          <Field label="名称" value={e.title} ph="如 迪士尼门票 / G7512" onChange={title => onPatch({ title })} />
          <Field label="日期" type="date" value={e.date} onChange={date => onPatch({ date })} />
          <Field label="时间" type="time" value={e.time} onChange={time => onPatch({ time })} />
          <Field label="订单号" value={e.code} ph="订单号、车次座位" onChange={code => onPatch({ code })} />
          <Field label="城市" value={e.city} ph="导航用" onChange={city => onPatch({ city })} />
          <Field label="地点" value={e.place} ph="导航用的地名" onChange={place => onPatch({ place })} />
          <textarea className="textField" rows={3} placeholder="备注" value={e.note} onChange={ev => onPatch({ note: ev.target.value })} />
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setEdit(false)}>完成</button>
          <button className="btn danger" onClick={() => { if (confirm('删除这一项和它的附件？')) onDelete(); }}>删除</button>
        </div>
      </Sheet>
    </>
  );
}

/* ---------- 网络: eSIM details + reachability test ---------- */
const PROBES: { name: string; url: string; hint: string }[] = [
  { name: '国内网站', url: 'https://www.baidu.com/favicon.ico', hint: '百度' },
  { name: 'Google', url: 'https://www.google.com/favicon.ico', hint: 'Google 地图、Gmail' },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com/favicon.ico', hint: '和家里联系' },
  { name: 'Instagram', url: 'https://www.instagram.com/favicon.ico', hint: '社交媒体' },
];
type Probe = 'wait' | 'ok' | 'fail';
function ping(url: string, ms = 6000) {
  return new Promise<number | null>(res => {
    const t0 = performance.now();
    const img = new Image();
    const timer = setTimeout(() => { img.src = ''; res(null); }, ms);
    img.onload = () => { clearTimeout(timer); res(Math.round(performance.now() - t0)); };
    img.onerror = () => { clearTimeout(timer); res(null); };
    img.src = `${url}?t=${Date.now()}`;
  });
}
function NetSections({ net, onPatch }: { net: Net; onPatch: (v: Partial<Net>) => void }) {
  const [res, setRes] = useState<Record<string, { s: Probe; ms?: number }>>({});
  const [running, setRunning] = useState(false);
  const run = async () => {
    setRunning(true);
    setRes(Object.fromEntries(PROBES.map(p => [p.name, { s: 'wait' as Probe }])));
    await Promise.all(PROBES.map(async p => {
      const ms = await ping(p.url);
      setRes(r => ({ ...r, [p.name]: ms === null ? { s: 'fail' } : { s: 'ok', ms } }));
    }));
    setRunning(false);
  };
  let check = net.checkUrl.trim();
  if (check && !/^https?:\/\//i.test(check)) check = `https://${check}`;
  return (
    <>
        <div className="section">
          <h2>我的 eSIM</h2>
          <div className="group form" style={{ background: 'var(--card)' }}>
            <Field label="卡 / 套餐" value={net.provider} ph="如 Airalo 中国 10GB" onChange={provider => onPatch({ provider })} />
            <Field label="流量" value={net.plan} ph="10GB / 8 天" onChange={plan => onPatch({ plan })} />
            <Field label="到期" type="date" value={net.until} onChange={until => onPatch({ until })} />
            <Field label="查流量链接" value={net.checkUrl} ph="供应商的用量页面" onChange={checkUrl => onPatch({ checkUrl })} />
            <textarea className="textField" rows={3} placeholder="备注（APN、激活方法、客服…）" value={net.note} onChange={e => onPatch({ note: e.target.value })} />
          </div>
          {check && <div className="actions"><a className="btn plain" href={check} target="_blank" rel="noopener noreferrer"><IconSignal />查剩余流量</a></div>}
          <p className="foot">iPhone 也可以在 设置 → 蜂窝网络 里看这张 eSIM 用了多少。</p>
        </div>
        <div className="section">
          <h2>网络测试</h2>
          <div className="group">
            {PROBES.map(p => {
              const r = res[p.name];
              return (
                <div key={p.name} className="row">
                  <span className="main"><span className="title">{p.name}</span><span className="sub">{p.hint}</span></span>
                  <span className={`probe ${r?.s ?? ''}`}>{!r ? '—' : r.s === 'wait' ? '测试中…' : r.s === 'ok' ? `能用 · ${r.ms} ms` : '打不开'}</span>
                </div>
              );
            })}
          </div>
          <div className="actions"><button className="btn" onClick={run} disabled={running}>{running ? '测试中…' : '测试现在的网络'}</button></div>
          <p className="foot">Google、WhatsApp 打不开，多半是连了酒店 Wi-Fi 或国内网络：关掉 Wi-Fi 用 eSIM / 漫游流量再试。</p>
        </div>
    </>
  );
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
        <div className="section">
          <h2>封面照片（不放就用城市照片）</h2>
          <PhotoManager photos={h.cover ? [h.cover] : []} onChange={p => onPatch({ cover: p[0] })} single />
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
  const coverA = h.cover ?? (COVER[h.city] ? { id: COVER[h.city], kind: 'link' as const, url: `/img/${COVER[h.city]}.jpg`, title: h.city } : undefined);
  const urls = useFileUrls([coverA]);
  const cover = hrefOf(coverA, urls);
  return (
    <article className="bigCard">
      {cover && (
        <button className="cardCover" onClick={onOpen} tabIndex={-1} aria-hidden>
          <img src={cover} alt="" width={508} height={339} loading="lazy" decoding="async" />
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
      {cover && photoCredit(coverA) && <span className="cardCredit">{`${h.city}一带 · ${photoCredit(coverA)}`}</span>}
    </article>
  );
}

/* ---------- 天气 (Open-Meteo, no key) ---------- */
const CITIES = [
  { city: '杭州', lat: 30.25, lon: 120.17, cma: '101210101' },
  { city: '上海', lat: 31.23, lon: 121.47, cma: '101020100' },
  { city: '苏州', lat: 31.3, lon: 120.62, cma: '101190401' },
];
type Wx = { t: number; feel: number; code: number; hum: number; wind: number; days: { d: string; hi: number; lo: number; rain: number; code: number }[] };
type WxStore = { at: number; data: Record<string, Wx> };
const WMO: [number[], string][] = [
  [[0], '晴'], [[1], '晴间多云'], [[2], '多云'], [[3], '阴'], [[45, 48], '雾'],
  [[51, 53, 55, 56, 57], '毛毛雨'], [[61], '小雨'], [[63], '中雨'], [[65], '大雨'], [[66, 67], '冻雨'],
  [[71, 77], '小雪'], [[73], '中雪'], [[75], '大雪'], [[80, 81, 82], '阵雨'], [[85, 86], '阵雪'], [[95, 96, 99], '雷雨'],
];
const wxText = (c: number) => WMO.find(([cs]) => cs.includes(c))?.[1] ?? '—';
const WxIcon = ({ code, className }: { code: number; className?: string }) =>
  code <= 1 ? <IconSun className={className} /> : [71, 73, 75, 77, 85, 86].includes(code) ? <IconSnow className={className} />
    : code >= 51 ? <IconRain className={className} /> : <IconCloud className={className} />;

function Weather({ compact, onOpen }: { compact?: boolean; onOpen?: () => void }) {
  const [store, setStore] = useStored<WxStore | null>('tripWx', null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const track = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const q = (v: (c: typeof CITIES[number]) => number) => CITIES.map(v).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${q(c => c.lat)}&longitude=${q(c => c.lon)}`
        + '&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m'
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=4&timezone=Asia%2FShanghai';
      const r = await fetch(url, { cache: 'no-store' });
      const j = await r.json();
      const list = Array.isArray(j) ? j : [j];
      const data: Record<string, Wx> = {};
      list.forEach((w: any, i: number) => {
        data[CITIES[i].city] = {
          t: Math.round(w.current.temperature_2m), feel: Math.round(w.current.apparent_temperature), code: w.current.weather_code,
          hum: Math.round(w.current.relative_humidity_2m), wind: Math.round(w.current.wind_speed_10m),
          days: w.daily.time.map((d: string, k: number) => ({
            d, hi: Math.round(w.daily.temperature_2m_max[k]), lo: Math.round(w.daily.temperature_2m_min[k]),
            rain: w.daily.precipitation_probability_max[k] ?? 0, code: w.daily.weather_code[k],
          })),
        };
      });
      setStore({ at: Date.now(), data });
      setState('idle');
    } catch { setState('error'); }
  }, [setStore]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const t = setTimeout(() => {
      let saved: WxStore | null = null;
      try { saved = JSON.parse(localStorage.getItem('tripWx') || 'null'); } catch {}
      if (!saved || Date.now() - saved.at > 30 * 60e3) load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const at = store ? new Date(store.at) : null;

  if (compact) return (
    <div className="qbar wxBar">
      <button className="barMain" onClick={onOpen} aria-label="天气详情">
        {CITIES.map(c => {
          const w = store?.data[c.city];
          return (
            <span key={c.city} className="wxMini">
              <small>{c.city}</small>
              <b className="tnum">{w ? `${w.t}°` : '—'}</b>
              <span>{w ? wxText(w.code) : ''}{w?.days[0]?.rain ? ` ${w.days[0].rain}%` : ''}</span>
            </span>
          );
        })}
      </button>
      <button className="iconBtn" aria-label="重新获取天气" onClick={load} disabled={state === 'loading'}><IconRefresh className={state === 'loading' ? 'spin' : undefined} /></button>
    </div>
  );

  return (
    <div className="section">
      <div className="sectionHead">
        <h2>天气</h2>
        <span className="sectionMeta">{state === 'loading' ? '更新中…' : state === 'error' ? '没网，显示上次的' : at ? `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')} 更新` : ''}</span>
        <button className="iconBtn" aria-label="重新获取天气" onClick={load} disabled={state === 'loading'}><IconRefresh className={state === 'loading' ? 'spin' : undefined} /></button>
      </div>
      <div className="wxTrack" ref={track}>
        {CITIES.map(c => {
          const w = store?.data[c.city];
          return (
            <a key={c.city} className="wxCard" href={`https://www.weather.com.cn/weather/${c.cma}.shtml`} target="_blank" rel="noopener noreferrer">
              <div className="wxTop">
                <span className="wxCity">{c.city}</span>
                {w && <WxIcon code={w.code} className="wxIcon" />}
              </div>
              {w ? (
                <>
                  <div className="wxNow"><b className="tnum">{w.t}°</b><span>{wxText(w.code)}</span></div>
                  <div className="wxMeta tnum">{`今天 ${w.days[0]?.lo}° / ${w.days[0]?.hi}°`}{w.days[0]?.rain ? ` · 降雨 ${w.days[0].rain}%` : ''}{` · 体感 ${w.feel}°`}</div>
                </>
              ) : <div className="wxEmpty">{state === 'loading' ? '正在获取…' : '点右上角刷新'}</div>}
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- RM ⇄ ¥ ---------- */
type Rate = { rate: number; date: string; at: number };
function Converter({ compact }: { compact?: boolean }) {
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

  const onRm = (v: string) => { setRm(v); setCny(r && v ? fmt(parseFloat(v) * r) : ''); };
  const onCny = (v: string) => { setCny(v); setRm(r && v ? fmt(parseFloat(v) / r) : ''); };
  if (compact) return (
    <div className="qbar fxBar">
      <label className="fxMini"><span>RM</span><input inputMode="decimal" value={rm} placeholder="0" onChange={e => onRm(e.target.value)} /></label>
      <IconSwap className="fxSwap" />
      <label className="fxMini"><span>¥</span><input inputMode="decimal" value={cny} placeholder="0" onChange={e => onCny(e.target.value)} /></label>
      <button className="iconBtn" aria-label={rate ? `重新获取汇率，现在是 ${rate.date} 的汇率` : '获取汇率'} onClick={load} disabled={state === 'loading'}><IconRefresh className={state === 'loading' ? 'spin' : undefined} /></button>
    </div>
  );

  return (
    <div className="section">
      <div className="sectionHead">
        <h2>汇率换算</h2>
        <span className="sectionMeta">{state === 'loading' ? '更新中…' : state === 'error' ? '没网，用上次的' : rate ? `${rate.date} 汇率` : ''}</span>
        <button className="iconBtn" aria-label="重新获取汇率" onClick={load} disabled={state === 'loading'}><IconRefresh className={state === 'loading' ? 'spin' : undefined} /></button>
      </div>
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
      {r > 0 && <p className="foot tnum">{`1 RM = ¥${r.toFixed(4)} · ¥1 = RM${(1 / r).toFixed(4)}`}</p>}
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
