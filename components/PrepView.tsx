'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { dayLabel, isoDay, seed, uid, type Prep, type Todo } from '@/lib/prep';
import { useStored } from './useStored';
import Sheet from './Sheet';
import { Chevron, IconPlus } from './Icons';

type Seg = 'todo' | 'pack';

export default function PrepView() {
  const [prep, setPrep, ready] = useStored<Prep | null>('tripPrep2', null);
  const [seg, setSeg] = useState<Seg>('todo');
  const [who, setWho] = useState('me');
  const [editing, setEditing] = useState<{ kind: 'todo' | 'pack'; id: string } | null>(null);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [today, setToday] = useState('');

  useEffect(() => { if (ready && !prep) setPrep(seed()); }, [ready, prep, setPrep]);
  useEffect(() => { setToday(isoDay(new Date())); }, []);

  const update = useCallback((fn: (p: Prep) => Prep) => setPrep(p => (p ? fn(p) : p)), [setPrep]);
  const patchTodo = (id: string, v: Partial<Todo>) => update(p => ({ ...p, todos: p.todos.map(t => (t.id === id ? { ...t, ...v } : t)) }));
  const patchPack = (id: string, v: Partial<Prep['pack'][number]>) => update(p => ({ ...p, pack: p.pack.map(t => (t.id === id ? { ...t, ...v } : t)) }));

  const closeEdit = useCallback(() => {
    // an item left without text is dropped
    update(p => ({ ...p, todos: p.todos.filter(t => t.text.trim()), pack: p.pack.filter(t => t.text.trim()) }));
    setEditing(null);
  }, [update]);
  const closePeople = useCallback(() => {
    update(p => ({ ...p, people: p.people.map(x => ({ ...x, name: x.name.trim() || '未命名' })) }));
    setPeopleOpen(false);
  }, [update]);

  const groups = useMemo(() => {
    if (!prep) return [];
    const open = prep.todos.filter(t => !t.done);
    const dates = [...new Set(open.map(t => t.date))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b)));
    return dates.map(date => ({
      date,
      late: !!date && !!today && date < today,
      items: open.filter(t => t.date === date).sort((a, b) => Number(!!b.important) - Number(!!a.important) || a.time.localeCompare(b.time)),
    }));
  }, [prep, today]);

  if (!prep) return null;

  const done = prep.todos.filter(t => t.done);
  const person = prep.people.find(p => p.id === who) ?? prep.people[0];
  const items = prep.pack.filter(t => t.who === person?.id).sort((a, b) => Number(!!b.important) - Number(!!a.important));
  const packedCount = items.filter(t => t.done).length;

  const addTodo = () => {
    const id = uid();
    update(p => ({ ...p, todos: [...p.todos, { id, text: '', date: today, time: '', done: false }] }));
    setSeg('todo');
    setEditing({ kind: 'todo', id });
  };
  const addPack = (text: string) => {
    if (!text.trim() || !person) return;
    update(p => ({ ...p, pack: [...p.pack, { id: uid(), who: person.id, text: text.trim(), done: false }] }));
  };

  const todo = editing?.kind === 'todo' ? prep.todos.find(t => t.id === editing.id) : undefined;
  const pack = editing?.kind === 'pack' ? prep.pack.find(t => t.id === editing.id) : undefined;
  const openTodos = prep.todos.length - done.length;

  return (
    <>
      <div className="nav">
        <div className="navInner">
          <div className="segRow">
            <div className="seg" role="group" aria-label="切换">
              <button aria-pressed={seg === 'todo'} onClick={() => setSeg('todo')}>{`待办${openTodos ? ` ${openTodos}` : ''}`}</button>
              <button aria-pressed={seg === 'pack'} onClick={() => setSeg('pack')}>行李</button>
            </div>
            {seg === 'todo' && <button className="roundBtn" aria-label="新增待办" onClick={addTodo}><IconPlus /></button>}
          </div>
          {seg === 'pack' && (
            <div className="chips">
              {prep.people.map(p => (
                <button key={p.id} className="chip" aria-pressed={p.id === person?.id} onClick={() => setWho(p.id)}>{p.name}</button>
              ))}
              <button className="chip ghost" onClick={() => setPeopleOpen(true)}>编辑</button>
            </div>
          )}
        </div>
      </div>

      <div className="page">
        <div className="inner">
          {seg === 'todo' ? (
            <>
              {groups.length === 0 && <p className="empty">都办完了</p>}
              {groups.map(g => (
                <div className="section" key={g.date || 'none'}>
                  <h2 className={g.late ? 'late' : undefined}>{g.late ? `已过期 · ${dayLabel(g.date, today)}` : dayLabel(g.date, today)}</h2>
                  <div className="group">
                    {g.items.map(t => (
                      <TodoRow key={t.id} t={t} onToggle={() => patchTodo(t.id, { done: !t.done })} onOpen={() => setEditing({ kind: 'todo', id: t.id })} />
                    ))}
                  </div>
                </div>
              ))}
              {done.length > 0 && (
                <div className="section">
                  <button className="disclose" aria-expanded={showDone} onClick={() => setShowDone(v => !v)}>
                    已完成 {done.length}<Chevron />
                  </button>
                  {showDone && (
                    <div className="group">
                      {done.map(t => <TodoRow key={t.id} t={t} onToggle={() => patchTodo(t.id, { done: false })} onOpen={() => setEditing({ kind: 'todo', id: t.id })} />)}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="section">
              <h2>{`${person?.name ?? ''} · 已收 ${packedCount} / ${items.length}`}</h2>
              <div className="group">
                {items.map(t => (
                  <div key={t.id} className={`row checkRow${t.done ? ' done' : ''}${t.important ? ' imp' : ''}`}>
                    <input type="checkbox" className="check" checked={t.done} aria-label={t.text} onChange={() => patchPack(t.id, { done: !t.done })} />
                    <button className="rowText" onClick={() => setEditing({ kind: 'pack', id: t.id })}><span className="title">{t.important && <ImpFlag />}{t.text}</span></button>
                  </div>
                ))}
                <AddRow key={person?.id} onAdd={addPack} />
              </div>
              <p className="foot">点物品可以改名、移给别人或删除。</p>
            </div>
          )}
        </div>
      </div>

      <Sheet open={!!todo} onClose={closeEdit} title={todo?.text ? '待办' : '新增待办'}>
        {todo && (
          <>
            <div className="group form">
              <textarea className="textField" rows={3} placeholder="要办什么" value={todo.text} {...(!todo.text ? { 'data-autofocus': '' } : {})}
                onChange={e => patchTodo(todo.id, { text: e.target.value })} />
              <label className="field"><span>日期</span><input type="date" value={todo.date} onChange={e => patchTodo(todo.id, { date: e.target.value })} /></label>
              <label className="field"><span>时间</span><input type="time" value={todo.time} onChange={e => patchTodo(todo.id, { time: e.target.value })} /></label>
              <label className="field"><span>重要</span><input type="checkbox" className="switch" checked={!!todo.important} onChange={e => patchTodo(todo.id, { important: e.target.checked })} /></label>
            </div>
            <div className="actions">
              {todo.date && <button className="btn plain" onClick={() => patchTodo(todo.id, { date: '', time: '' })}>改成未定日期</button>}
              <button className="btn danger" onClick={() => { update(p => ({ ...p, todos: p.todos.filter(t => t.id !== todo.id) })); setEditing(null); }}>删除</button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={!!pack} onClose={closeEdit} title="行李">
        {pack && (
          <>
            <div className="group form">
              <input className="textField" placeholder="物品" value={pack.text} onChange={e => patchPack(pack.id, { text: e.target.value })} />
              <label className="field"><span>重要</span><input type="checkbox" className="switch" checked={!!pack.important} onChange={e => patchPack(pack.id, { important: e.target.checked })} /></label>
            </div>
            <div className="section">
              <h2>谁带</h2>
              <div className="seg">
                {prep.people.map(p => (
                  <button key={p.id} aria-pressed={pack.who === p.id} onClick={() => patchPack(pack.id, { who: p.id })}>{p.name}</button>
                ))}
              </div>
            </div>
            <div className="actions">
              <button className="btn danger" onClick={() => { update(p => ({ ...p, pack: p.pack.filter(t => t.id !== pack.id) })); setEditing(null); }}>删除</button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={peopleOpen} onClose={closePeople} title="编辑人员">
        <div className="group form">
          {prep.people.map(p => (
            <div key={p.id} className="field">
              <input aria-label="名字" value={p.name} style={{ textAlign: 'start' }}
                onChange={e => update(s => ({ ...s, people: s.people.map(x => (x.id === p.id ? { ...x, name: e.target.value } : x)) }))} />
              {prep.people.length > 1 && (
                <button className="linkDanger" onClick={() => {
                  const n = prep.pack.filter(t => t.who === p.id).length;
                  if (n && !confirm(`${p.name} 的 ${n} 件行李也会删除，确定吗？`)) return;
                  update(s => ({ ...s, people: s.people.filter(x => x.id !== p.id), pack: s.pack.filter(t => t.who !== p.id) }));
                  if (who === p.id) setWho(prep.people.find(x => x.id !== p.id)!.id);
                }}>删除</button>
              )}
            </div>
          ))}
        </div>
        <div className="actions">
          <button className="btn plain" onClick={() => {
            const id = uid();
            update(s => ({ ...s, people: [...s.people, { id, name: '' }] }));
            setWho(id);
          }}>添加人员</button>
        </div>
      </Sheet>
    </>
  );
}

function TodoRow({ t, onToggle, onOpen }: { t: Todo; onToggle: () => void; onOpen: () => void }) {
  return (
    <div className={`row checkRow${t.done ? ' done' : ''}${t.important ? ' imp' : ''}`}>
      <input type="checkbox" className="check" checked={t.done} aria-label={t.text} onChange={onToggle} />
      <button className="rowText" onClick={onOpen}>
        <span className="title">{t.important && <ImpFlag />}{t.text}</span>
        {t.time && <span className="sub tnum">{t.time}</span>}
      </button>
    </div>
  );
}

function AddRow({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState('');
  return (
    <form className="row addRow" onSubmit={e => { e.preventDefault(); onAdd(text); setText(''); }}>
      <IconPlus className="addIcon" />
      <input value={text} onChange={e => setText(e.target.value)} placeholder="添加物品" enterKeyHint="done" aria-label="添加物品" />
    </form>
  );
}

function ImpFlag() {
  return <span className="impFlag" aria-label="重要">重要</span>;
}
