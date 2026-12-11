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

## Deploy (Cloudflare Workers)

The Next.js app is a static export (`out/`), served by a small Worker (`worker/index.ts`) that also
handles `/api/sync` (D1) and `/api/file` (R2). One-time setup:

```bash
npx wrangler login
npx wrangler d1 create travel-plan            # paste database_id into wrangler.jsonc
npm run db:init                               # create tables
npx wrangler r2 bucket create travel-plan-files
npx wrangler secret put TRIP_PASSCODE         # the passcode you both type in the app
npm run deploy
```

Or connect the repo in Cloudflare → Workers & Pages → Create → Import a repository, with build command
`npm run build` and deploy command `npx wrangler deploy` (still create D1/R2/secret as above).

Local: put `TRIP_PASSCODE=...` in `.dev.vars`, run `npx wrangler d1 execute travel-plan --local --file=worker/schema.sql`, then `npm run cf:dev`.

## Notes

- Without a passcode set, everything stays on each phone (localStorage + IndexedDB).
- With sync: lists are stored one row per item in D1, so edits to different items on two phones merge;
  files go to a private R2 bucket and are only served with the passcode.
- `robots: noindex` is set, but anyone with the URL can see the itinerary itself.
- Built following guidance from [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance).
