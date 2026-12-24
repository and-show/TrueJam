// Service worker do TrueJam: é o que permite instalar como app no Android.
// Estratégia "rede primeiro": sempre busca a versão nova no servidor (para nunca ficar
// preso numa versão velha depois de um deploy). O cache só é usado quando está sem internet.
const CACHE = 'truejam-v4';
const SHELL = ['/', '/style.css', '/app.js', '/fx.js', '/fonts/outfit.woff2', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Tempo real (socket.io), API e coisas de outros sites (YouTube) passam direto.
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/socket.io') || url.pathname.startsWith('/api/')) return;

  const isPage = req.mode === 'navigate';
  const key = isPage ? '/' : req;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (isPage || SHELL.includes(url.pathname) || url.pathname.startsWith('/icons/'))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy));
        }
        return res;
      })
      .catch(() => caches.match(key)),
  );
});
