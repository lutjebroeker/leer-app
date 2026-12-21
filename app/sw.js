// Netwerk eerst, cache als je offline bent. De kaartjes zelf staan in localStorage.
// Paden zijn relatief, zodat de app ook onder een submap werkt (de demo staat onder /app/).
const NAAM = 'leer-v12';
const SCHAAL = ['./', './index.html', './app.js', './srs.js', './les.js', './doel.js', './demo.js', './leerpad.js', './figuur.js', './mot.js', './docent.js', './merk.js', './leven.js', './geluid.js', './style.css', './fonts/archivo-800.woff2', './icon-180.png', './icon-512.png', './mot/vleugel-l.webp', './mot/vleugel-r.webp', './mot/papier.webp', './mot/spriet-l.webp', './mot/spriet-r.webp', './mot/dief.webp', './mot/betrapt.webp', './mot/dief-dicht.webp', './mot/betrapt-dicht.webp', './manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAAM).then((c) => c.addAll(SCHAAL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== NAAM).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { const kopie = r.clone(); caches.open(NAAM).then((c) => c.put(e.request, kopie)); return r; }).catch(() => caches.match(e.request)));
});
