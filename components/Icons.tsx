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
export const IconPlane = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M12.2 22.5l2.3-6.3 5.6-.1c1.4 0 2.4-.9 2.4-2.1s-1-2.1-2.4-2.1l-5.6-.1-2.3-6.3h-2l1.3 6.3-4.3.1-1.6-2.3H4.2l1 4.4-1 4.4h1.4l1.6-2.3 4.3.1-1.3 6.3z" /></svg>
);
export const IconBed = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M4 21.5V7M4 17.5h20v4M24 17.5v-4a3 3 0 0 0-3-3h-8v7" /><circle cx="8.5" cy="13" r="2" /></svg>
);
export const IconCloud = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M9 21h11a4.5 4.5 0 0 0 .4-9A6.5 6.5 0 0 0 8 13.5 3.8 3.8 0 0 0 9 21z" /></svg>
);
export const IconPerson = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><circle cx="14" cy="10" r="4.5" /><path d="M5.5 23c.8-4.3 4.2-6.5 8.5-6.5s7.7 2.2 8.5 6.5" /></svg>
);
export const IconPhone = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M8.6 4.8l2.8 4.3-2 2.1a13 13 0 0 0 7.4 7.4l2.1-2 4.3 2.8-1.1 3.3c-.3.8-1.1 1.3-2 1.2C12.6 23.3 4.7 15.4 4.1 7.9c-.1-.9.4-1.7 1.2-2z" /></svg>
);
export const IconLink = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.9} {...base} {...p}><path d="M12 16a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M16 12a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" /></svg>
);
export const IconDoc = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M16 4.5H9a2.5 2.5 0 0 0-2.5 2.5v14A2.5 2.5 0 0 0 9 23.5h10a2.5 2.5 0 0 0 2.5-2.5V10z" /><path d="M16 4.5V10h5.5M10.5 15h7M10.5 18.5h5" /></svg>
);
export const IconPin = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M14 24s7.5-6.6 7.5-12.5a7.5 7.5 0 0 0-15 0C6.5 17.4 14 24 14 24z" /><circle cx="14" cy="11.5" r="2.6" /></svg>
);
export const IconSwap = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.9} {...base} {...p}><path d="M9 6v16M5 10l4-4 4 4M19 22V6M15 18l4 4 4-4" /></svg>
);
export const IconSearch = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.9} {...base} {...p}><circle cx="12.5" cy="12.5" r="6.5" /><path d="M17.5 17.5l5 5" /></svg>
);
export const IconTicket = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M4.5 9.5V7.5a1.5 1.5 0 0 1 1.5-1.5h16a1.5 1.5 0 0 1 1.5 1.5v2a3 3 0 0 0 0 6v2a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-2a3 3 0 0 0 0-6z" transform="translate(0 2)" /><path d="M17 8.5v2M17 13.5v2M17 18.5v2" /></svg>
);
export const IconTrain = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><rect x="7" y="4" width="14" height="16" rx="4" /><path d="M7 13h14M10.5 17h.01M17.5 17h.01M10 20l-2.5 4M18 20l2.5 4" /></svg>
);
export const IconSignal = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={2} {...base} {...p}><path d="M6 21v-2M11 21v-5M16 21v-8M21 21V7" /></svg>
);
export const IconBulb = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M10.5 18.5c0-2-3-3.6-3-7.5a6.5 6.5 0 0 1 13 0c0 3.9-3 5.5-3 7.5zM11 22h6" /></svg>
);
export const IconSun = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><circle cx="14" cy="14" r="4.5" /><path d="M14 3.5v2.5M14 22v2.5M3.5 14H6M22 14h2.5M6.6 6.6l1.8 1.8M19.6 19.6l1.8 1.8M6.6 21.4l1.8-1.8M19.6 8.4l1.8-1.8" /></svg>
);
export const IconRain = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M9 17h11a4.5 4.5 0 0 0 .4-9A6.5 6.5 0 0 0 8 9.5 3.8 3.8 0 0 0 9 17z" /><path d="M10 20.5l-1 2.5M15 20.5l-1 2.5M20 20.5l-1 2.5" /></svg>
);
export const IconSnow = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><path d="M14 4v20M5.3 9l17.4 10M5.3 19l17.4-10M11 6l3 2 3-2M11 22l3-2 3 2" /></svg>
);
export const IconRefresh = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={2} {...base} {...p}><path d="M22 14a8 8 0 1 1-2.4-5.7M22 5v4.5h-4.5" /></svg>
);
export const IconPencil = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.9} {...base} {...p}><path d="M17.5 6.5l4 4L10 22H6v-4zM15 9l4 4" /></svg>
);
export const IconMore = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><rect x="5" y="5" width="7.5" height="7.5" rx="2" /><rect x="15.5" y="5" width="7.5" height="7.5" rx="2" /><rect x="5" y="15.5" width="7.5" height="7.5" rx="2" /><rect x="15.5" y="15.5" width="7.5" height="7.5" rx="2" /></svg>
);
export const IconCalendarAdd = (p: P) => (
  <svg viewBox="0 0 28 28" strokeWidth={1.8} {...base} {...p}><rect x="4.5" y="6" width="19" height="17.5" rx="4" /><path d="M4.5 11.5h19M9.5 3.8v4M18.5 3.8v4M14 14.5v6M11 17.5h6" /></svg>
);
