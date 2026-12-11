'use client';
import { PACK, TODO } from '@/lib/data';
import { useStored } from './useStored';

export default function PrepView() {
  const [done, setDone] = useStored<Record<string, boolean>>('tripPrep', { t1: true });
  const keys = [...TODO.map((_, i) => `t${i}`), ...PACK.map((_, i) => `p${i}`)];
  const count = keys.filter(k => done[k]).length;
  const toggle = (k: string) => setDone(d => ({ ...d, [k]: !d[k] }));

  const Item = ({ k, title, when }: { k: string; title: string; when?: string }) => (
    <label className={`row${done[k] ? ' done' : ''}`}>
      <input type="checkbox" className="check" checked={!!done[k]} onChange={() => toggle(k)} />
      <span className="main">
        {when && <span className="when">{when}</span>}
        <span className="title">{title}</span>
      </span>
    </label>
  );

  return (
    <>
      <header className="largeTitle"><h1>准备</h1><p>出发前要办的事和行李</p></header>
      <div className="scroll">
        <div className="inner">
          <div className="progress" aria-live="polite">
            <div className="num tnum">{count}<span> / {keys.length} 已完成</span></div>
            <div className="bar"><i style={{ width: `${Math.round((count / keys.length) * 100)}%` }} /></div>
          </div>
          <div className="section">
            <h2>要办的事</h2>
            <div className="group">{TODO.map(([when, title], i) => <Item key={i} k={`t${i}`} when={when} title={title} />)}</div>
          </div>
          <div className="section">
            <h2>行李</h2>
            <div className="group">{PACK.map((title, i) => <Item key={i} k={`p${i}`} title={title} />)}</div>
            <p className="foot">勾选保存在这台手机的浏览器里。</p>
          </div>
        </div>
      </div>
    </>
  );
}
