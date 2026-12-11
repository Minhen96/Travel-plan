'use client';
import { useEffect, useId, useRef } from 'react';
import { IconClose } from './Icons';

/** Native modal <dialog> styled as an iOS sheet: Esc / back gesture / backdrop tap close it. */
export default function Sheet({
  open, onClose, title, kicker, children, top,
}: {
  open: boolean; onClose: () => void; title: string; kicker?: string; children: React.ReactNode; top?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // a field marked data-autofocus gets focus (still inside the tap, so iOS shows the keyboard)
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    let tapOutsideAt = -1e9;
    const markOutside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) tapOutsideAt = performance.now();
    };
    d.addEventListener('pointerdown', markOutside);
    const onCloseEv = () => {
      if (performance.now() - tapOutsideAt > 1500) { onClose(); return; } // Esc, ✕ or back: nothing to swallow
      // a tap outside closes the sheet; don't let that same tap open whatever is underneath
      const until = performance.now() + 450;
      const swallow = (e: Event) => { if (performance.now() < until) { e.preventDefault(); e.stopPropagation(); } };
      document.addEventListener('click', swallow, true);
      setTimeout(() => document.removeEventListener('click', swallow, true), 500);
      onClose();
    };
    d.addEventListener('close', onCloseEv);
    // light-dismiss fallback where closedby is unsupported (Safari)
    let pressedOutside = false;
    const outside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const down = (e: PointerEvent) => { pressedOutside = outside(e); };
    const up = (e: PointerEvent) => { if (pressedOutside && outside(e)) d.close(); };
    const needFallback = !('closedBy' in HTMLDialogElement.prototype);
    if (needFallback) { d.addEventListener('pointerdown', down); d.addEventListener('pointerup', up); }
    return () => {
      d.removeEventListener('close', onCloseEv);
      d.removeEventListener('pointerdown', markOutside);
      if (needFallback) { d.removeEventListener('pointerdown', down); d.removeEventListener('pointerup', up); }
    };
  }, [onClose]);

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} {...({ closedby: 'any' } as object)}>
      <div className="grabber" aria-hidden />
      <div className="sheetBody">
        {top}
        <div className="sheetHead">
          <div>
            {kicker && <div className="kicker tnum">{kicker}</div>}
            <h1 id={id}>{title}</h1>
          </div>
          <form method="dialog"><button className="close" aria-label="关闭" autoFocus><IconClose /></button></form>
        </div>
        {children}
      </div>
    </dialog>
  );
}
