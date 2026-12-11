'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { startHash } from '@/lib/startHash';
import { startSync } from './sync';
import PlanView from './PlanView';
import PrepView from './PrepView';
import InfoView from './InfoView';
import { IconCalendar, IconChecklist, IconInfo } from './Icons';

type Tab = 'prep' | 'plan' | 'info';
const TABS: { id: Tab; label: string; Icon: (p: { className?: string }) => React.JSX.Element }[] = [
  { id: 'prep', label: '准备', Icon: IconChecklist },
  { id: 'plan', label: '行程', Icon: IconCalendar },
  { id: 'info', label: '速查', Icon: IconInfo },
];

export default function Trip() {
  const [tab, setTab] = useState<Tab>('plan');
  const [barsHidden, setBarsHidden] = useState(false);
  const [infoRoot, setInfoRoot] = useState(0);
  const [planRoot, setPlanRoot] = useState(0);
  const scrollByTab = useRef<Partial<Record<Tab, number>>>({});

  useEffect(() => {
    let first = true;
    const read = () => {
      const h = (first ? startHash : location.hash).slice(1);
      first = false;
      if (h === 'prep') setTab('prep');
      else if (h.startsWith('info')) setTab('info');
      else if (h.startsWith('d')) setTab('plan');
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  useEffect(() => {
    startSync();
    if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  // The page itself scrolls (so Safari can shrink its toolbar). Hide the top bar while scrolling down, show it on the way up.
  useEffect(() => {
    let last = scrollY, raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = scrollY, dy = y - last;
        if (y < 120) setBarsHidden(false);
        else if (dy > 6) setBarsHidden(true);
        else if (dy < -6) setBarsHidden(false);
        if (Math.abs(dy) > 6 || y < 120) last = y;
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  // each tab keeps its own scroll position
  useLayoutEffect(() => {
    scrollTo(0, scrollByTab.current[tab] ?? 0);
    setBarsHidden(false);
  }, [tab]);

  const pick = (t: Tab) => {
    if (t === tab) {
      if (t === 'info' && location.hash !== '#info') setInfoRoot(n => n + 1);
      else if (t === 'plan') setPlanRoot(n => n + 1);
      else scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollByTab.current[tab] = scrollY;
    setTab(t);
    if (t === 'prep') history.replaceState(null, '', '#prep');
  };

  return (
    <div className="app" data-bars={barsHidden ? 'hidden' : undefined}>
      <div className="statusFill" aria-hidden />
      <main className="screen" hidden={tab !== 'prep'}><PrepView /></main>
      <main className="screen" hidden={tab !== 'plan'}><PlanView active={tab === 'plan'} rootSignal={planRoot} /></main>
      <main className="screen" hidden={tab !== 'info'}><InfoView active={tab === 'info'} rootSignal={infoRoot} /></main>
      <nav className="tabbar" aria-label="主菜单">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => pick(id)}>
            <Icon />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
