// Offline support: the app and its photos keep working with no signal.
const VERSION = 'v1';
const SHELL = 'shell-' + VERSION;
const IMAGES = 'img-' + VERSION;
const PHOTOS = ["/img/baidi1.jpg", "/img/baidi2.jpg", "/img/baochu1.jpg", "/img/baochu2.jpg", "/img/beishan1.jpg", "/img/beishan2.jpg", "/img/bibliotheca1.jpg", "/img/boat1.jpg", "/img/boat2.jpg", "/img/bund1.jpg", "/img/bund2.jpg", "/img/chenghuang1.jpg", "/img/chenghuang2.jpg", "/img/cruise1.jpg", "/img/cruise2.jpg", "/img/disney1.jpg", "/img/disney2.jpg", "/img/duanqiao1.jpg", "/img/duanqiao2.jpg", "/img/duolun1.jpg", "/img/duolun2.jpg", "/img/feilai1.jpg", "/img/feilai2.jpg", "/img/fountain1.jpg", "/img/fountain2.jpg", "/img/garden1.jpg", "/img/garden2.jpg", "/img/gongchen1.jpg", "/img/gongchen2.jpg", "/img/gulou1.jpg", "/img/gulou2.jpg", "/img/hefang1.jpg", "/img/hefang2.jpg", "/img/huagang1.jpg", "/img/huagang2.jpg", "/img/hubin1.jpg", "/img/hubin2.jpg", "/img/lao19331.jpg", "/img/lao19332.jpg", "/img/leifeng1.jpg", "/img/leifeng2.jpg", "/img/lingyin1.jpg", "/img/lingyin2.jpg", "/img/liuyuan1.jpg", "/img/liuyuan2.jpg", "/img/longjing1.jpg", "/img/longjing2.jpg", "/img/lujiaqiao1.jpg", "/img/lujiazui1.jpg", "/img/lujiazui2.jpg", "/img/museum1.jpg", "/img/museum2.jpg", "/img/nanjing1.jpg", "/img/nanjing2.jpg", "/img/northbund1.jpg", "/img/northbund2.jpg", "/img/peace1.jpg", "/img/peace2.jpg", "/img/pingjiang1.jpg", "/img/pingjiang2.jpg", "/img/pudongart1.jpg", "/img/qibao1.jpg", "/img/qibao2.jpg", "/img/shantang1.jpg", "/img/shantang2.jpg", "/img/shizilin1.jpg", "/img/shizilin2.jpg", "/img/sinan1.jpg", "/img/sinan2.jpg", "/img/sudi1.jpg", "/img/sudi2.jpg", "/img/taiziwan1.jpg", "/img/taiziwan2.jpg", "/img/tianai1.jpg", "/img/wukang1.jpg", "/img/wukang2.jpg", "/img/wukangrd1.jpg", "/img/wukangrd2.jpg", "/img/xintiandi1.jpg", "/img/xintiandi2.jpg", "/img/xiyuan1.jpg", "/img/xiyuan2.jpg", "/img/xujiahui1.jpg", "/img/xujiahui2.jpg", "/img/yongfu1.jpg", "/img/yujie1.jpg", "/img/yujie2.jpg", "/img/yuyuan1.jpg", "/img/yuyuan2.jpg", "/img/zhangyuan1.jpg", "/img/zhuozheng1.jpg", "/img/zhuozheng2.jpg"];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(['/', '/manifest.webmanifest', '/icon-192.png', '/apple-icon.png']).catch(() => {});
    self.skipWaiting();
    // photos in the background, so install never fails on a slow line
    caches.open(IMAGES).then(c => Promise.all(PHOTOS.map(u => c.match(u).then(hit => hit || c.add(u).catch(() => {})))));
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (![SHELL, IMAGES].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return; // data syncs on its own
  // pages: network first (to get updates), cached copy when offline
  if (req.mode === 'navigate') {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put('/', copy)); }
      return res;
    });
    // a slow line (common abroad) shouldn't keep the app from opening: after 3 s use the saved copy
    const slow = new Promise(r => setTimeout(r, 3000)).then(() => caches.match('/'));
    e.respondWith(Promise.race([net.catch(() => caches.match('/')), slow.then(hit => hit || net)]));
    return;
  }
  // built files never change under the same name; photos rarely: cache first
  const cacheName = url.pathname.startsWith('/img/') ? IMAGES : SHELL;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(cacheName).then(c => c.put(req, copy)); }
    return res;
  })));
});
