/* THP Members service worker: app-shell cache, network-first voor pagina's. Supabase/fonts (cross-origin) worden nooit gecachet. */
const CACHE = 'thp-members-v18';
const SHELL = ['./', 'index.html', 'boot.js?v=18', 'theme.js?v=18', 'fonts.css?v=18', 'styles.css?v=18', 'tiles.css?v=18', 'config.js?v=18', 'ui.js?v=18', 'addons.js?v=18', 'feed.js?v=18', 'chat.js?v=18', 'community.css?v=18', 'app.js?v=18', 'vendor/supabase-2.120.0.js', 'manifest.webmanifest?v=18',
  'assets/brand/logos/thp-mark-current.svg', 'assets/brand/logos/thp-wordmark-horizontal-current.svg', 'icons/icon-maskable-512-v5.png', 'icons/favicon-16-v5.png', 'icons/icon-192-v5.png', 'icons/apple-touch-icon-v5.png', 'icons/favicon-32-v5.png', 'tools/thpm-tools.js?v=18', 'tools/progress.js?v=18', 'tools/tools.css?v=18',
  'assets/fonts/ClashDisplay-500.woff2', 'assets/fonts/ClashDisplay-600.woff2', 'assets/fonts/ClashDisplay-700.woff2', 'assets/fonts/Urbanist-latin.woff2', 'assets/fonts/Urbanist-latin-ext.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); return res; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })));
});

/* Web Push (thp-push): payload { title, body, url, topic, badge, tag } */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  const opts = { body: d.body || '', tag: d.tag || d.topic || 'thp', data: { url: d.url || './' }, icon: 'icons/icon-192-v5.png', badge: 'icons/icon-192-v5.png', renotify: !!d.tag };
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'THP', opts),
    typeof d.badge === 'number' && self.navigator && 'setAppBadge' in self.navigator ? (d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(() => {}) : null]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const raw = (e.notification.data && e.notification.data.url) || './';
  const base = new URL(self.registration.scope).pathname;  // push-URL's als /#/lifestyle/<code> horen onder de app-scope
  const rel = raw === '/' ? './' : raw.startsWith('#') ? './' + raw : (raw.startsWith('/') && !raw.startsWith(base)) ? '.' + raw : raw;
  const target = new URL(rel, self.registration.scope);
  if (target.origin !== location.origin) target.href = self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    /* focus the open app and go to the deep link (#/a/habits, #/a/todo, #/academy/daily, #/lifestyle…); uncontrolled tabs get a message instead */
    if (c) { const msg = () => c.postMessage({ type: 'thpm-nav', url: target.href }); return c.focus().then(() => c.navigate ? c.navigate(target.href).catch(msg) : msg(), msg); }
    return self.clients.openWindow(target.href);
  }));
});
