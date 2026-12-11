'use client';
import { useEffect, useState } from 'react';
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

  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      if (h === 'prep' || h === 'info') setTab(h);
      else if (h.startsWith('d')) setTab('plan');
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  const pick = (t: Tab) => {
    setTab(t);
    if (t !== 'plan') history.replaceState(null, '', `#${t}`);
  };

  return (
    <div className="app">
      <main className="screen" hidden={tab !== 'prep'}><PrepView /></main>
      <main className="screen" hidden={tab !== 'plan'}><PlanView active={tab === 'plan'} /></main>
      <main className="screen" hidden={tab !== 'info'}><InfoView /></main>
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
