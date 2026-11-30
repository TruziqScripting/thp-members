/* THP Members service worker: app-shell cache, network-first voor pagina's. Supabase/fonts (cross-origin) worden nooit gecachet. */
const CACHE = 'thp-members-v6';
const SHELL = ['./', 'index.html', 'styles.css?v=6', 'config.js?v=6', 'addons.js?v=6', 'app.js?v=6', 'vendor/supabase-2.120.0.js', 'manifest.webmanifest?v=6',
  'assets/brand/thp-mark.svg', 'assets/brand/the-heart-pulse-wordmark.svg', 'icons/icon-192-v4.png', 'icons/apple-touch-icon-v4.png', 'icons/favicon-32-v4.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); return res; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })));
});
