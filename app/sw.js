// De app zelf komt uit de cache en opent dus meteen, ook met slecht bereik. Een nieuwe versie wordt op de achtergrond
// opgehaald en is er de volgende keer. De rest (voorbeelden) komt van het netwerk, met de cache als je offline bent.
// De kaartjes zelf staan in localStorage. NAAM komt uit `npm run versie`: draai dat na elke wijziging in public/.
// Paden zijn relatief, zodat de app ook onder een submap werkt (de demo staat onder /app/).
const NAAM = 'leer-90c934654c';
const SCHAAL = ['./', './index.html', './app.js', './srs.js', './les.js', './doel.js', './demo.js', './leerpad.js', './maak.js', './agenda.js', './maker.js', './bewijs.js', './figuur.js', './mot.js', './docent.js', './merk.js', './leven.js', './geluid.js', './style.css', './fonts/archivo-800.woff2', './icon-180.png', './icon-512.png', './mot/vleugel-l.webp', './mot/vleugel-r.webp', './mot/papier.webp', './mot/spriet-l.webp', './mot/spriet-r.webp', './mot/dief.webp', './mot/betrapt.webp', './mot/dief-dicht.webp', './mot/betrapt-dicht.webp', './manifest.webmanifest'];
const EIGEN = new Set(SCHAAL.map((p) => new URL(p, self.location).href));
// cache: 'reload' slaat de gewone browsercache over, anders kan een nieuwe versie oude bestanden bevatten.
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAAM).then((c) => c.addAll(SCHAAL.map((p) => new Request(p, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== NAAM).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); u.search = ''; u.hash = '';
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  const net = () => fetch(e.request).then((r) => { if (r.ok) { const kopie = r.clone(); caches.open(NAAM).then((c) => c.put(EIGEN.has(u.href) ? u.href : e.request, kopie)); } return r; });
  const oud = () => caches.match(e.request, { ignoreSearch: true });
  if (EIGEN.has(u.href)) return e.respondWith(caches.match(u.href).then((r) => r ?? net()));
  // Duurt het netwerk te lang, dan opent de vorige versie van de pagina.
  const traag = new Promise((ok) => setTimeout(() => oud().then((r) => r && ok(r)), 2000));
  e.respondWith(Promise.race([net().catch(() => oud().then((r) => r ?? Response.error())), traag]));
});
