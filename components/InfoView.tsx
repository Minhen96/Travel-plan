'use client';
import { useCallback, useState } from 'react';
import { amap } from '@/lib/data';
import Sheet from './Sheet';
import { Chevron, IconCopy, IconNav } from './Icons';
import { useStored } from './useStored';

type Hotel = { city: string; name: string; dates: string; address: string; copy: string; nav: string; notes: string[] };
const HOTELS: Hotel[] = [
  {
    city: '上海', name: '如家精选酒店（上海外滩四川北路地铁站店）', dates: '1/1 – 1/7 · 6 晚 · Agoda',
    address: '静安区河南北路 461 号', copy: '上海市静安区河南北路461号 如家精选酒店(上海外滩四川北路地铁站店)', nav: '如家精选酒店(上海外滩四川北路地铁站店)',
    notes: ['10 号线四川北路站走 8 分钟；12 号线天潼路站去北外滩', '自助早餐 7:00–10:00，¥38 / 人', '有洗衣房，可免费寄存行李'],
  },
  {
    city: '杭州', name: '铂思湾酒店（湖滨涌金广场店）', dates: '12/30 – 1/1 · 2 晚',
    address: '湖滨涌金广场，走 5 分钟到西湖', copy: '杭州 铂思湾酒店(湖滨涌金广场店)', nav: '铂思湾酒店 湖滨涌金广场店',
    notes: ['在跨年管控区外面，12/31 晚上可以走路回'],
  },
];
const ME: [key: string, label: string, ph: string][] = [
  ['names', '姓名', '两人'],
  ['passport', '护照号码', ''],
  ['emerg', '紧急联系人', '姓名、电话'],
  ['outflight', '去程航班', '航班号、时间'],
  ['agoda', '上海订单号', 'Agoda'],
  ['hzhotel', '杭州订单号', ''],
  ['insure', '旅游保险', '保单号'],
];
const WEATHER = [
  { city: '杭州', t: '1–8°', note: '约 12 天有雨雪', href: 'https://www.weather.com.cn/weather/101210101.shtml' },
  { city: '上海', t: '~5°', note: '湿冷有风', href: 'https://www.weather.com.cn/weather/101020100.shtml' },
  { city: '苏州', t: '1–8°', note: '和杭州差不多', href: 'https://www.weather.com.cn/weather/101190401.shtml' },
];

export default function InfoView() {
  const [me, setMe] = useStored<Record<string, string>>('tripMe', {});
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [toast, setToast] = useState('');
  const close = useCallback(() => setHotel(null), []);

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setToast('已复制'); }
    catch { setToast('复制失败，请长按选择'); }
    setTimeout(() => setToast(''), 1600);
  };

  return (
    <>
      <header className="largeTitle"><h1>速查</h1><p>航班、酒店、天气和我的信息</p></header>
      <div className="scroll">
        <div className="inner">
          <div className="section">
            <h2>航班</h2>
            <div className="group">
              <div className="row"><span className="main"><span className="title">回程 9C6515</span><span className="sub">1/7 周四 · 浦东 T2 · 春秋航空</span></span><span className="value tnum">16:40</span></div>
              <div className="row"><span className="main"><span className="title">值机</span><span className="sub">T2 J19–J34 柜台，以当天为准</span></span><span className="value tnum">13:30 前</span></div>
              <div className="row"><span className="main"><span className="title">去程</span><span className="sub">{me.outflight || '12/30 到杭州萧山 · 在下面“我的信息”填写'}</span></span></div>
            </div>
          </div>

          <div className="section">
            <h2>酒店</h2>
            <div className="group">
              {HOTELS.map(h => (
                <button key={h.city} className="row" onClick={() => setHotel(h)}>
                  <span className="main"><span className="title">{h.city} · {h.name.replace(/（.*）/, '')}</span><span className="sub">{h.dates}</span></span>
                  <Chevron />
                </button>
              ))}
            </div>
          </div>

          <div className="section">
            <h2>天气 · 1 月平均</h2>
            <div className="weather">
              {WEATHER.map(w => (
                <a key={w.city} className="wx" href={w.href} target="_blank" rel="noopener noreferrer">
                  <span>{w.city}</span><b className="tnum">{w.t}</b><small>{w.note}</small>
                </a>
              ))}
            </div>
            <p className="foot">点城市看 7 天预报。早晚接近 0°C，羽绒服要盖过臀部。</p>
          </div>

          <div className="section">
            <h2>我的信息</h2>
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

          <div className="section">
            <h2>紧急电话</h2>
            <div className="group">
              {[['报警', '110'], ['急救', '120'], ['火警', '119']].map(([l, n]) => (
                <a key={n} className="row" href={`tel:${n}`}><span className="main"><span className="title">{l}</span></span><span className="value tnum" style={{ color: 'var(--accent)' }}>{n}</span></a>
              ))}
            </div>
            <p className="foot">护照原件每天随身带：灵隐、上博、高铁、迪士尼都要。</p>
          </div>
        </div>
      </div>

      <Sheet open={!!hotel} onClose={close} title={hotel?.name ?? ''} kicker={hotel ? `${hotel.city} · ${hotel.dates}` : ''}>
        {hotel && (
          <>
            <p className="lead">{hotel.address}</p>
            <div className="card">{hotel.notes.map(n => <p key={n} style={{ margin: '2px 0' }}>{n}</p>)}</div>
            <div className="actions">
              <a className="btn" href={amap(hotel.nav, hotel.city)} target="_blank" rel="noopener noreferrer"><IconNav />用高德导航</a>
              <button className="btn plain" onClick={() => copy(hotel.copy)}><IconCopy />复制地址给司机</button>
            </div>
          </>
        )}
      </Sheet>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
