# 江南行程 · Hangzhou / Shanghai / Suzhou trip

A small, Apple-style phone web app for our New Year trip (12/30 – 1/7).

- **准备** — to-dos and packing list with checkboxes
- **行程** — swipe between days; tap a stop for photos, notes, 备选 and 高德导航
- **速查** — flights, hotels, weather, my info, emergency numbers

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```

All trip content lives in `lib/data.ts`. Photos are in `public/img/` (Wikimedia Commons, credited in-app per their licences).

## Deploy

Import the repo on Vercel — zero config (Next.js preset).

## Notes

- To-dos, packing, flights, hotels, "我的信息" and the last viewed day are saved in each phone's `localStorage`; they are **not** synced between devices. Attached PDFs/screenshots are kept in IndexedDB on the device.
- `robots: noindex` is set, but anyone with the URL can see the itinerary and hotel names.
- Built following guidance from [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (native `<dialog>`, light dismiss, scroll-snap carousels).
