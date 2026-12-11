// SF Symbols–style line icons, drawn inline so they follow currentColor.
type P = { className?: string };
const base = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const IconChecklist = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}>
    <rect x="4.5" y="4.5" width="19" height="19" rx="5" />
    <path d="M9 14.2l3 3 6.5-6.8" />
  </svg>
);
export const IconCalendar = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}>
    <rect x="4.5" y="6" width="19" height="17.5" rx="4" />
    <path d="M4.5 11.5h19M9.5 3.8v4M18.5 3.8v4" />
    <circle cx="10" cy="16" r=".6" fill="currentColor" /><circle cx="14" cy="16" r=".6" fill="currentColor" /><circle cx="18" cy="16" r=".6" fill="currentColor" />
  </svg>
);
export const IconInfo = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}>
    <circle cx="14" cy="14" r="9.5" />
    <path d="M14 12.6v6.4" /><circle cx="14" cy="9.2" r=".8" fill="currentColor" />
  </svg>
);
export const Chevron = (p: P) => (
  <svg viewBox="0 0 8 13" strokeWidth={2} {...base} className={p.className ?? 'chev'}>
    <path d="M1.5 1.5L6.5 6.5L1.5 11.5" />
  </svg>
);
export const ChevronLeft = (p: P) => (
  <svg viewBox="0 0 14 14" strokeWidth={2.2} {...base} {...p}><path d="M9 2L4 7l5 5" /></svg>
);
export const ChevronRight = (p: P) => (
  <svg viewBox="0 0 14 14" strokeWidth={2.2} {...base} {...p}><path d="M5 2l5 5-5 5" /></svg>
);
export const IconClose = (p: P) => (
  <svg viewBox="0 0 12 12" strokeWidth={2} {...base} {...p}><path d="M2 2l8 8M10 2l-8 8" /></svg>
);
export const IconNav = (p: P) => (
  <svg viewBox="0 0 20 20" strokeWidth={1.8} {...base} {...p}><path d="M17 3L3 9.2l6 1.8 1.8 6z" /></svg>
);
export const IconCopy = (p: P) => (
  <svg viewBox="0 0 20 20" strokeWidth={1.8} {...base} {...p}><rect x="7" y="7" width="10" height="10" rx="2.5" /><path d="M13 7V5.5A2.5 2.5 0 0010.5 3h-5A2.5 2.5 0 003 5.5v5A2.5 2.5 0 005.5 13H7" /></svg>
);
export const IconAlt = (p: P) => (
  <svg viewBox="0 0 16 16" strokeWidth={1.7} {...base} {...p} width={13} height={13}><path d="M3 5h8l-2.5-2.5M13 11H5l2.5 2.5" /></svg>
);
export const IconPlus = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={2.2} {...base} {...p}><path d="M14 6v16M6 14h16" /></svg>
);
