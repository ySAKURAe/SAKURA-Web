// Macht die Seite offline nutzbar: erst das Netz; bleibt es aus oder antwortet es drei Sekunden nicht, kommt die gespeicherte Fassung.
const NAME = 'talib-web-v', CACHE = NAME + '6';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// Nur eigene alte Fassungen löschen: Die anderen Apps auf derselben Adresse haben eigene Speicher.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(NAME) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  const saved = () => caches.match(q, { ignoreSearch: true }).then(r => r || (q.mode === 'navigate' ? caches.match('./index.html') : undefined));
  const net = fetch(q).then(async r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(q, copy)).catch(() => {}); } return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise((ok, no) => {
    const t = setTimeout(() => saved().then(r => r && ok(r)), 3000);
    net.then(r => { clearTimeout(t); ok(r); }, () => { clearTimeout(t); saved().then(r => r ? ok(r) : no(new TypeError('offline')), no); });
  }));
});
