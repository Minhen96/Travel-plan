'use client';
import { useEffect, useRef } from 'react';

/** Centred window (native modal dialog). Esc or a tap outside closes it; that tap never reaches the page underneath. */
export default function WindowModal({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); d.scrollTop = 0; }
    if (!open && d.open) d.close();
    const sync = () => document.documentElement.classList.toggle('modalOpen', !!document.querySelector('dialog.stopModal[open]'));
    sync();
    return () => { sync(); };
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    let tapOutsideAt = -1e9;
    const outside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let downOutside = false;
    const down = (e: PointerEvent) => { downOutside = outside(e); if (downOutside) tapOutsideAt = performance.now(); };
    const up = (e: PointerEvent) => { if (fallback && downOutside && outside(e)) d.close(); };
    const fallback = !('closedBy' in HTMLDialogElement.prototype);
    const onCloseEv = () => {
      if (performance.now() - tapOutsideAt < 1500) {
        const until = performance.now() + 450;
        const swallow = (e: Event) => { if (performance.now() < until) { e.preventDefault(); e.stopPropagation(); } };
        document.addEventListener('click', swallow, true);
        setTimeout(() => document.removeEventListener('click', swallow, true), 500);
      }
      onClose();
    };
    d.addEventListener('pointerdown', down);
    d.addEventListener('pointerup', up);
    d.addEventListener('close', onCloseEv);
    return () => { d.removeEventListener('pointerdown', down); d.removeEventListener('pointerup', up); d.removeEventListener('close', onCloseEv); };
  }, [onClose]);
  return (
    <dialog ref={ref} className="stopModal" aria-label={label} {...({ closedby: 'any' } as object)}>
      {open && children}
    </dialog>
  );
}
