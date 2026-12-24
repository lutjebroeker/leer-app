import { verwerkLes, cijferPerKaart, dagString, plusDagen, stand, telStanden, dagenTot } from './srs.js';
import { planVan, voorstelVoor, haalbareDatum, vooruit, klaarOp, VAST } from './doel.js';
import { bouwLes, bouwHerhaling, bouwDag, bouwProef, klopt, precies, opnieuw, PROEF, LESSEN_PER_EENHEID, HERHAAL_MAX } from './les.js';
import { icoon } from './figuur.js';
import { mot, motzeg } from './mot.js';
import { borstbeeld, zeg } from './docent.js';
import { leef } from './leven.js';
import { merkStijl, merkKleuren, STANDAARDKLEUR } from './merk.js';
import { geluid, zetGeluid, spreek } from './geluid.js';
import { agendaBestand } from './agenda.js';
import { zaaiDemo } from './demo.js';
import { opdracht as maakOpdracht, MATEN, MAX_NOTITIES } from './maak.js';
import { controleerLeerpad, leesTekst, red, naarKaartjes, naarLeerpad, slugVan } from './leerpad.js';

const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => $app.querySelector(sel);
const $$ = (sel) => [...$app.querySelectorAll(sel)];

// ================= opslag =================
// Open modus (de openbare build zet <html data-modus="open">): geen wachtwoord en geen server. Iedereen
// kiest een voorbeeld of importeert een eigen leerpad; alles staat alleen in deze browser. Elk leerpad
// heeft een eigen sleutel leer.open.<id> met inhoud én voortgang; leer.open is de lijst. Raakt leer.v2 nooit aan.
// Zonder modus is dit Jelles eigen app: inhoud via /api/cards met wachtwoord, opslag in leer.v2.
const OPEN = document.documentElement.dataset.modus === 'open';
// Cursusmodus (cursus/index.html): de link van een cursusmaker, met een geheime code. Eén leerpad via
// /api/cursus, geen wachtwoord en geen lijst leerpaden. Voortgang in leer.cursus.<code>.
const CURSUS = document.documentElement.dataset.modus === 'cursus' ? new URLSearchParams(location.search).get('c') ?? '' : null;
const VAULT = !OPEN && CURSUS === null; // Jelles eigen app
const SITE = '../'; // de uitlegpagina boven de open app
const leesJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const BIEB = 'leer.open';
const bieb = OPEN ? { actief: null, paden: [], ...leesJSON(BIEB) } : null;
const bewaarBieb = () => localStorage.setItem(BIEB, JSON.stringify(bieb));
const padSleutel = (id) => `leer.open.${id}`;
const SLEUTEL = CURSUS !== null ? (CURSUS ? `leer.cursus.${CURSUS}` : null) : OPEN ? (bieb.actief ? padSleutel(bieb.actief) : null) : 'leer.v2';
const VOORBEELDEN = [
  { id: 'italiaans-voor-op-reis', bestand: 'voorbeelden/italiaans-voor-op-reis.json', titel: 'Italiaans voor op reis', wat: 'Groeten, bestellen, de weg vragen. Begin bij nul.' },
  { id: 'slim-werken-met-ai', bestand: 'voorbeelden/slim-werken-met-ai.json', titel: 'Slim werken met AI', wat: 'Er zijn al woorden weg. Haal ze terug.', zaai: true },
];
const basis = () => ({ pw: '', data: null, staten: {}, dagen: {}, eenheden: {}, brug: {}, uit: {}, geluid: true, mot: true });
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// Wat er staat kan half of kapot zijn (afgebroken, van een oudere versie): gebruik wat klopt en vul de rest aan.
function heel(st) {
  if (!isObj(st)) return null;
  const uit = { ...basis(), ...st };
  for (const k of ['staten', 'dagen', 'eenheden']) if (!isObj(uit[k])) uit[k] = {};
  for (const k of ['brug', 'uit']) if (!isObj(uit[k])) uit[k] = {};
  uit.staten = Object.fromEntries(Object.entries(uit.staten).filter(([, s]) => /^\d{4}-\d\d-\d\d$/.test(s?.due)));
  if (uit.doel && !(Array.isArray(uit.doel.onderwerpen) && /^\d{4}-\d\d-\d\d$/.test(uit.doel.datum))) uit.doel = null;
  if (uit.les && !(Array.isArray(uit.les.items) && Array.isArray(uit.les.resultaten))) delete uit.les;
  return uit;
}
function laad() {
  if (!VAULT) return (SLEUTEL && heel(leesJSON(SLEUTEL))) || basis();
  const v2 = heel(leesJSON(SLEUTEL));
  if (v2) return v2;
  const v1 = leesJSON('leer.v1'); // eerste versie: wachtwoord, herhaalstanden en dagen meenemen
  if (!v1) return basis();
  const dagen = {};
  for (const [d, v] of Object.entries(v1.dagen ?? {})) dagen[d] = { lessen: v.klaar ? 1 : 0, klaar: !!v.klaar };
  return { ...basis(), pw: v1.pw ?? '', staten: v1.staten ?? {}, dagen };
}
const S = laad();
let vol = false; // opslag vol of geblokkeerd: de les gaat door, maar je moet het wel weten
const bewaar = () => { if (!SLEUTEL) return; try { localStorage.setItem(SLEUTEL, JSON.stringify(S)); vol = false; } catch { vol = true; } };
bewaar();
zetGeluid(S.geluid);
// Dezelfde app in een tweede tabblad: neem over wat daar geleerd is, anders overschrijft het ene het andere.
window.addEventListener('storage', (e) => {
  const nieuw = e.key === SLEUTEL && e.newValue ? heel(leesJSON(SLEUTEL)) : null; if (!nieuw) return;
  for (const k of Object.keys(S)) if (!(k in nieuw)) delete S[k];
  Object.assign(S, nieuw); if (!L && $('.thuis')) thuis();
});

// Zet een leerpad klaar en maakt het actief. Bestaat het al (zelfde id), dan blijft de voortgang staan:
// die hangt aan de titels van de inzichten, dus een verbeterde versie van hetzelfde pad houdt wat je al kon.
function bewaarPad({ id, data, soort, zaai = false }) {
  const st = leesJSON(padSleutel(id)) ?? basis();
  st.data = data; st.welkom = true;
  if (zaai && !st.gezaaid) Object.assign(st, zaaiDemo(data.onderwerpen.filter((o) => o.eenheden.length), dagString()), { gezaaid: true });
  localStorage.setItem(padSleutel(id), JSON.stringify(st)); // kan falen als de opslag vol is: de aanroeper vangt dat
  bieb.paden = [{ id, titel: data.titel, soort }, ...bieb.paden.filter((p) => p.id !== id)];
  bieb.actief = id; bewaarBieb();
}
// Een eigen aanpassing aan het leerpad bewaren. Een voorbeeld wordt bij het openen ververst, dus daar maakt de app
// een eigen kopie van; de voortgang gaat mee. `waarheen` is het scherm na het herladen, `na` als herladen niet hoeft.
function bewaarEigen(data, waarheen, faalt, na) {
  const pad = bieb.paden.find((p) => p.id === bieb.actief), kopie = pad?.soort === 'voorbeeld', id = kopie ? `eigen-${slugVan(data.titel)}` : bieb.actief;
  try {
    if (kopie && !leesJSON(padSleutel(id))) localStorage.setItem(padSleutel(id), JSON.stringify(S));
    if (!kopie && na) { S.data = data; bewaar(); return na(); }
    bewaarPad({ id, data, soort: 'import' });
  } catch { return faalt('De opslag van je browser is vol. Kies een kleiner plaatje of verwijder een leerpad.'); }
  if (waarheen) history.replaceState(history.state, '', waarheen);
  location.reload();
}
const EIGEN = () => OPEN && bieb.paden.find((p) => p.id === bieb.actief)?.soort === 'import';
const gereedschap = () => ({ S, $, $$, esc, scherm, terugKnop, zetMerk, bewaarEigen, eigen: EIGEN() });
const maker = (scherm, ...rest) => import('./maker.js').then((m) => m[scherm](gereedschap(), ...rest), () => {});

const wissel = (id) => { bieb.actief = id; bewaarBieb(); location.reload(); };

const VOOR_JOU = !VAULT ? 'In de praktijk.' : 'Voor jou.';
const kaartjes = () => S.data?.kaarten ?? [];
const kaart = (id) => kaartjes().find((k) => k.id === id);
// Wat je zelf hebt uitgezet, doet nergens meer mee; je voortgang ervan blijft bewaard.
const uit = (id) => !!S.uit?.[id];
const onderwerpen = () => (S.data?.onderwerpen ?? []).map((o) => (S.uit && o.eenheden.some((e) => e.some(uit)) ? { ...o, eenheden: o.eenheden.map((e) => e.filter((id) => !uit(id))) } : o)).filter((o) => o.eenheden.some((e) => e.length));
const idsVan = (o) => o.eenheden.flat();
const vandaag = () => dagString();
const teHerhalen = () => kaartjes().filter((k) => k.oef && !uit(k.id) && S.staten[k.id] && S.staten[k.id].due <= vandaag());
const docent = () => S.data?.docent ?? null;
const merk = () => S.data?.merk ?? null;
// Na een nieuwe versie van het materiaal kan er in een afgeronde eenheid een nieuw inzicht zitten: dan is hij weer open.
// Wie via zijn leerdoel leert, doet geen lessen per deel: dan telt dat elk inzicht minstens twee keer teruggehaald is.
const eenheidKlaar = (o, i) => { const klaar = (S.eenheden[`${o.slug}:${i}`] ?? 0) >= LESSEN_PER_EENHEID; return o.eenheden[i].every((id) => !kaart(id)?.oef || (klaar ? S.staten[id] : S.staten[id]?.interval >= 3)); };
const lesNr = (o, i) => i * LESSEN_PER_EENHEID + Math.min(LESSEN_PER_EENHEID, (S.eenheden[`${o.slug}:${i}`] ?? 0) + 1);
const eenheidOpen = (o, i) => i === 0 || eenheidKlaar(o, i - 1);

async function haalVoorbeeld(v) {
  const r = await fetch(v.bestand, { cache: 'no-store' });
  if (!r.ok) throw new Error('server ' + r.status);
  return naarKaartjes(await r.json());
}
async function haal() {
  if (OPEN) { // alleen voorbeelden worden ververst; een geïmporteerd pad verandert pas bij een nieuwe import
    const v = VOORBEELDEN.find((x) => x.id === bieb.actief);
    if (!v) return;
    S.data = await haalVoorbeeld(v);
    return bewaar();
  }
  if (CURSUS !== null) {
    const r = await fetch(`/api/cursus?c=${encodeURIComponent(CURSUS)}`, { cache: 'no-store' });
    if (r.status === 404) throw Object.assign(new Error('onbekend'), { code: 404 });
    if (!r.ok) throw new Error('server ' + r.status);
    S.data = naarKaartjes(await r.json()); return bewaar();
  }
  const r = await fetch('/api/cards', { headers: { 'x-wachtwoord': S.pw }, cache: 'no-store' });
  if (r.status === 401) throw Object.assign(new Error('wachtwoord'), { code: 401 });
  if (!r.ok) throw new Error('server ' + r.status);
  S.data = await r.json(); bewaar();
}

// ================= schil =================
const appNaam = () => (merk() ? `${S.data.titel} · ${merk().naam}` : CURSUS !== null ? S.data?.titel ?? 'Cursus' : 'Leer');
let geopend = false; // pas vanaf het tweede scherm verplaatst de aandacht
let merkNu = null;
// Het icoon op het beginscherm: het logo van de cursusmaker, of de eerste letter, op de merkkleur.
let icoonNu = null, icoonUrl = '';
function merkIcoon() {
  const sleutel = `${merk().naam}|${merk().kleur}|${merk().logo?.length}`; if (sleutel === icoonNu) return icoonUrl;
  icoonNu = sleutel;
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = merkKleuren(merk().kleur ?? STANDAARDKLEUR); c.width = c.height = 180;
  const vlak = () => { g.fillStyle = k.vloer; g.fillRect(0, 0, 180, 180); };
  vlak(); g.fillStyle = k.inkt; g.font = '800 110px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(merk().naam.trim()[0].toUpperCase(), 90, 98);
  icoonUrl = c.toDataURL('image/png');
  if (merk().logo) { const b = new Image(); b.onload = () => { const s = Math.min(140 / b.width, 140 / b.height); vlak(); g.drawImage(b, 90 - b.width * s / 2, 90 - b.height * s / 2, b.width * s, b.height * s); icoonUrl = c.toDataURL('image/png'); document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((l) => { l.href = icoonUrl; }); }; b.src = merk().logo; }
  return icoonUrl;
}
function zetMerk() {
  if (CURSUS !== null && S.data) document.querySelector('meta[name="apple-mobile-web-app-title"]').content = merk()?.naam ?? S.data.titel;
  if (CURSUS !== null && S.data && merk()) document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((l) => { l.href = merkIcoon(); });
  const kleur = merk()?.kleur ?? STANDAARDKLEUR;
  if (kleur === merkNu) return;
  merkNu = kleur;
  let st = document.getElementById('merk');
  if (!st) { st = document.createElement('style'); st.id = 'merk'; document.head.append(st); }
  st.textContent = merkStijl(kleur);
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); }
  meta.content = merkKleuren(kleur).vloer;
}
function scherm(html, { klasse = '' } = {}) {
  zetMerk();
  $app.innerHTML = `<section class="scherm ${klasse}">${vol ? '<p class="tip" role="alert"><b>Je voortgang wordt niet bewaard.</b> De opslag van je browser is vol of staat uit.</p>' : ''}${html}</section>`;
  leef($app);
  window.scrollTo(0, 0);
  // Een schermlezer hoort het nieuwe scherm en het tabblad heet ernaar.
  const kop = $('h1, .opdracht, .soort, .cursuszin');
  if (kop && geopend) { kop.tabIndex = -1; kop.focus({ preventScroll: true }); }
  geopend = true;
  document.title = klasse.includes('thuis') || !kop ? appNaam() : `${klasse.includes('les') ? 'Les' : kop.textContent.trim().slice(0, 60)} · ${appNaam()}`;
  if (!diep && $('#terug, #stop')) { history.pushState({ leer: 1 }, ''); diep = true; }
}
// De terugknop van telefoon of browser doet hetzelfde als de terugknop in beeld.
let diep = !!history.state?.leer;
window.addEventListener('popstate', () => { diep = false; $('#terug, #stop')?.click(); });
const balk = (fractie, licht = 0) => `<div class="balk" role="presentation">${licht ? `<i class="licht" style="width:${Math.round(Math.min(1, licht) * 100)}%"></i>` : ''}<i style="width:${Math.round(Math.max(0, Math.min(1, fractie)) * 100)}%"></i></div>`;
const merkKlein = () => (merk() ? `<p class="merk-klein">${esc(merk().naam)}</p>` : '');
const terugKnop = (label) => `<button class="ikoon-knop" id="terug" aria-label="${label}">${icoon.terug}</button>${merkKlein()}`;
const telt = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const stilstaan = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Mot ---- (uit te zetten bij Instellingen, voor onderwerpen waar een grap niet past)
const metMot = () => S.mot !== false && S.data?.mot !== false;
const motBeeld = (houding, doet) => (metMot() ? mot(houding, doet) : '');
// Mot met een tekstballon. `tekst` wordt hier veilig gemaakt.
const motZegt = (tekst, houding = 'dief', doet = '') => (metMot() ? `<div class="motzegt">${mot(houding, doet)}<p class="zegt">${esc(tekst)}</p></div>` : '');

// ---- de cursuszin ---- Dit is het beeld van de app: een gat is vergeten, een lapje is teruggehaald.
const hap = (woord, extra = '') => `<span class="hap ${extra}" role="img" aria-label="ontbrekend woord">${'\u2007'.repeat(Math.max(4, Math.min(14, woord.length)))}</span>`;
function zinHtml(zin, woord, hoe) {
  const [voor, na = ''] = zin.split('___');
  const midden = { weg: hap(woord), heel: `<span class="lap">${esc(woord)}</span>`, knaag: `<span class="knaag">${esc(woord)}</span>`, nieuw: esc(woord), licht: `<mark>${esc(woord)}</mark>` }[hoe];
  return `${esc(voor)}${midden}${esc(na)}`;
}
const kaartZin = (k, hoe = stand(S.staten[k.id], vandaag())) => (k.oef ? zinHtml(k.oef.invullen.zin, k.oef.invullen.antwoord, hoe) : esc(k.titel));

// ================= inloggen =================
function login(melding = '') {
  scherm(`<div class="midden">${mot('dief', 'sluip')}<h1>Leer</h1>
    <p>Vul je wachtwoord in om je inzichten op te halen.</p>
    <form id="f">
      <input id="pw" type="password" autocomplete="current-password" placeholder="Wachtwoord" aria-label="Wachtwoord" required>
      <button class="knop hoofd" type="submit">Ophalen</button>
      <p class="fout-tekst" role="alert">${esc(melding)}</p>
    </form></div>`);
  $('#f').onsubmit = async (e) => {
    e.preventDefault(); S.pw = $('#pw').value;
    try { await haal(); thuis(); } catch (err) { S.pw = ''; bewaar(); login(err.code === 401 ? 'Dat wachtwoord klopt niet.' : 'Geen verbinding. Probeer het zo opnieuw.'); }
  };
}

// ================= thuis =================
// De docent legt uit. `inhoud` is al veilige HTML.
const spreekt = (inhoud, stemming = 'rust') => `<div class="docent">${borstbeeld(docent(), stemming)}
  <div class="zegt"><small>${esc(docent().naam)}${docent().rol ? `, ${esc(docent().rol)}` : ''}</small>${inhoud}</div></div>`;

// De eerstvolgende les: de eerste open eenheid die nog niet af is, bij voorkeur in een onderwerp waar je al bezig bent.
function volgendeLes() {
  const open = onderwerpen().map((o) => ({ o, i: o.eenheden.findIndex((_, i) => !eenheidKlaar(o, i)) })).filter((x) => x.i >= 0);
  const x = open.find(({ o }) => o.eenheden.some((_, i) => S.eenheden[`${o.slug}:${i}`])) ?? open[0];
  return x && { slug: x.o.slug, naam: x.o.naam, i: x.i, nr: lesNr(x.o, x.i) };
}
const eersteDatum = () => Object.entries(S.staten).filter(([id]) => kaart(id) && !uit(id)).map(([, s]) => s.due).sort()[0];
const wanneer = (datum) => { const n = dagenTot(datum, vandaag()); return n <= 0 ? 'vandaag' : n === 1 ? 'morgen' : `over ${n} dagen`; };

const thuisKop = () => `<div class="kop-rij">
      ${OPEN ? `<button class="pad-knop" id="paden" aria-label="Leerpad: ${esc(S.data?.titel)}. Wissel van leerpad">${esc(S.data?.titel)}${icoon.terug}</button>`
        : `<p class="merk-regel">${merk()?.logo ? `<img src="${esc(merk().logo)}" alt="">` : ''}<b>${esc(merk()?.naam ?? S.data?.titel ?? 'Leer')}</b></p>`}
      <button class="ikoon-knop" id="instel" aria-label="Instellingen">${icoon.instel}</button>
    </div>`;
const AI_REGEL = () => (OPEN && S.data?.gemaaktDoorAI ? '<p class="klein">Dit leerpad is door AI geschreven zonder bron. Klopt iets niet, controleer het dan ergens anders.</p>' : '');

// ---- leerdoel ----
// S.doel = { onderwerpen: [slugs], datum, waarvoor }. Een doel waarvan alle onderwerpen verdwenen zijn telt niet meer.
const DAGLES = 8; // hoeveel woorden je hooguit in één keer terughaalt
const plan = () => (S.doel && onderwerpen().some((o) => S.doel.onderwerpen.includes(o.slug)) ? planVan(S.doel, onderwerpen(), S.staten, vandaag(), S.dagen[vandaag()]?.nieuw) : null);
const inWoorden = (d) => new Date(`${d}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', ...(d.slice(0, 4) !== vandaag().slice(0, 4) ? { year: 'numeric' } : {}) });
const namenVan = (slugs) => onderwerpen().filter((o) => slugs.includes(o.slug)).map((o) => o.naam);
const doelNaam = () => S.doel.waarvoor || namenVan(S.doel.onderwerpen).join(', ');
const doelStand = (p) => `${p.geleerd} van ${p.totaal} geleerd, ${p.vast} ${p.vast === 1 ? 'zit' : 'zitten'} vast · ${p.gehaald ? 'gehaald' : p.verlopen ? 'datum voorbij' : p.dagenOver === 0 ? 'vandaag' : `nog ${telt(p.dagenOver, 'dag', 'dagen')}`}`;
const doelStrook = (p) => `<button class="doel" id="doel"><b>${esc(doelNaam())}</b><span class="klein">${doelStand(p)}</span>${balk(p.totaal ? p.vast / p.totaal : 0, p.totaal ? p.geleerd / p.totaal : 0)}</button>`;

// Na een pauze geen verwijt en geen berg: alleen hoe lang het was en dat een paar minuten genoeg is.
const dagenWeg = () => { const laatste = Object.keys(S.dagen).filter((d) => S.dagen[d].klaar && d < vandaag()).sort().at(-1); return laatste && !S.dagen[vandaag()]?.klaar ? dagenTot(vandaag(), laatste) : 0; };
const welkomTerug = () => (dagenWeg() >= 7 ? `<p class="soort">Je was ${dagenWeg()} dagen weg. Een paar minuten en je bent er weer in.</p>` : '');

// Weten is nog geen doen: wat je je voornam, vraagt de app de volgende keer één keer terug.
const belofte = () => { const k = S.belofte?.dag < vandaag() && kaart(S.belofte.id); return k?.doe ?? k?.toepassing ? k : null; };
const belofteVraag = () => { const k = belofte(); return k ? `<div class="blad belofte"><p><b>Je nam je dit voor.</b> ${esc(k.doe ?? k.toepassing)}</p><div class="twee-knoppen"><button class="knop" id="gelukt">Gedaan</button><button class="knop" id="nietgelukt">Niet gelukt</button></div></div>` : ''; };
function bindBelofte() {
  const klaar = (tekst) => { delete S.belofte; bewaar(); const vak = $('.belofte'); vak.classList.remove('belofte'); vak.innerHTML = `<p role="status">${tekst}</p>`; };
  $('#gelukt')?.addEventListener('click', () => { S.gedaan = (S.gedaan || 0) + 1; klaar(`<b>Mooi.</b> Dat is ${S.gedaan === 1 ? 'de eerste keer' : `keer ${S.gedaan}`} dat je iets hieruit gebruikte.`); });
  $('#nietgelukt')?.addEventListener('click', () => klaar('Geeft niet. Na de les van vandaag krijg je een nieuwe.'));
}

function thuis() {
  if (VAULT && !S.doelGezien && S.data?.doel) return doelVoorstel();
  if (openLes()) return thuisVerder(openLes());
  const p = plan();
  if (p && !p.gehaald) return thuisDoel(p);
  if (p?.gehaald && !p.weg.length) return thuisGehaald(p);
  const weg = teHerhalen().sort((a, b) => S.staten[a.id].due.localeCompare(S.staten[b.id].due));
  const v = volgendeLes(), klaar = !!S.dagen[vandaag()]?.klaar, begonnen = Object.keys(S.staten).length > 0;
  const les = v && `Start les ${v.nr}`;
  let midden, spreuk, knoppen;
  if (klaar) {
    midden = `<h1 class="groot">Klaar.<br>Ga iets doen.</h1><p>${weg.length ? `Er ${weg.length === 1 ? 'is' : 'zijn'} nog ${telt(weg.length, 'woord', 'woorden')} weg. Dat kan morgen ook.` : eersteDatum() ? `Het eerste woord loopt ${wanneer(eersteDatum())} weer gevaar.` : ''}</p>`;
    spreuk = motZegt(motzeg('slaap'), 'dief', 'slaap');
    knoppen = weg.length ? '<button class="knop" id="herhaal">Toch nu terughalen</button>' : v ? `<button class="knop" id="volgende">Toch nog een les</button>` : '';
  } else if (weg.length) {
    const n = Math.min(HERHAAL_MAX, weg.length);
    midden = `<h1 class="cursuszin">${kaartZin(weg[0], 'weg')}</h1><p>${telt(n, 'vraag', 'vragen')} en je bent klaar voor vandaag.</p>`;
    spreuk = motZegt(weg.length === 1 ? 'Eén woord weg. Ik had trek.' : `${weg.length} woorden weg. Ik had trek.`, 'dief', 'sluip');
    knoppen = `<button class="knop hoofd" id="herhaal">Pak ${n === 1 ? 'het' : 'ze'} terug</button>`;
  } else if (v) {
    midden = `<h1 class="groot">${begonnen ? 'Er is niets weg.' : metMot() ? 'Mot eet wat je vergeet.' : 'Kennis die blijft hangen.'}</h1><p>${begonnen ? `Tijd voor iets nieuws uit <b>${esc(v.naam)}</b>.` : 'Je leert een zin, er verdwijnt een woord. Haal het terug voordat je het kwijt bent.'}</p>`;
    spreuk = motZegt(motzeg(begonnen ? 'honger' : 'begin'), 'dief', 'sluip');
    knoppen = `<button class="knop hoofd" id="volgende">${les}</button>`;
  } else if (kaartjes().every((k) => !k.oef || uit(k.id) || S.staten[k.id]?.interval >= VAST)) {
    midden = `<h1 class="groot">Alles zit erin.</h1><p>De hele cursus is af: je onthoudt alle ${kaartjes().length} inzichten een week of langer. ${eersteDatum() ? `Het eerste woord loopt ${wanneer(eersteDatum())} weer gevaar.` : ''}</p>${docent() ? spreekt(`<p>${esc(zeg(docent(), 'klaar'))}</p>`, 'zwaai') : ''}`;
    spreuk = motZegt('Niets te halen. Ik moet verhuizen.', 'betrapt'); knoppen = merkLink('knop hoofd') + bewijsKnop;
  } else {
    midden = `<h1 class="groot">Voor nu zit alles erin.</h1><p>${eersteDatum() ? `Het eerste woord loopt ${wanneer(eersteDatum())} gevaar.` : ''}</p>`;
    spreuk = motZegt(motzeg('honger')); knoppen = '';
  }
  scherm(`
    ${thuisKop()}
    ${p ? doelStrook(p) : ''}
    <div class="podium">${welkomTerug()}${midden}</div>${belofteVraag()}
    ${spreuk}
    <div class="onder">${knoppen}<button class="tekstknop" id="cursus">Bekijk de hele cursus</button>${!p && begonnen && overVoorDoel().length ? '<button class="tekstknop" id="doel">Zet een leerdoel</button>' : ''}</div>
    ${AI_REGEL()}`, { klasse: 'thuis' });
  $('#paden')?.addEventListener('click', () => leerpaden());
  $('#instel').onclick = instellingen;
  $('#cursus').onclick = () => { zoekterm = ''; overzicht(); };
  $('#herhaal')?.addEventListener('click', () => start({ soort: 'herhaling' }));
  $('#volgende')?.addEventListener('click', () => start({ soort: 'eenheid', slug: v.slug, i: v.i }));
  $('#doel')?.addEventListener('click', p ? doelScherm : () => doelVoorstel()); $('#bewijs')?.addEventListener('click', bewijsScherm);
  aaien(); bindBelofte();
}
// Een onderbroken les gaat voor: eerst afmaken.
function thuisVerder(les) {
  const p = plan(), nog = les.items.slice(les.i).filter((x) => x.type !== 'nieuw').length;
  scherm(`${thuisKop()}${p ? doelStrook(p) : ''}
    <div class="podium"><h1 class="groot">Je was nog bezig.</h1><p>Nog ${telt(nog, 'vraag', 'vragen')} en deze les is af.</p></div>
    ${motZegt('Weglopen helpt niet. Ik tel mee.', 'dief', 'sluip')}
    <div class="onder"><button class="knop hoofd" id="verderles">Ga verder</button><button class="tekstknop" id="cursus">Bekijk de hele cursus</button><button class="tekstknop" id="weglaten">Stop met deze les</button></div>`, { klasse: 'thuis' });
  $('#cursus').onclick = () => { zoekterm = ''; overzicht(); };
  $('#paden')?.addEventListener('click', () => leerpaden());
  $('#instel').onclick = instellingen; $('#doel')?.addEventListener('click', doelScherm);
  $('#verderles').onclick = verderMetLes;
  $('#weglaten').onclick = () => { delete S.les; bewaar(); thuis(); };
  aaien();
}
// Hoe lang het duurt: twintig seconden per vraag, ruim een minuut per nieuw inzicht (lezen en twee vragen).
const minuten = (n, m) => telt(Math.max(1, Math.round((n * 20 + m * 75) / 60)), 'minuut', 'minuten');
const taakTekst = (n, m) => [n && `${telt(n, 'woord', 'woorden')} terughalen`, m && `${telt(m, 'nieuw inzicht', 'nieuwe inzichten')} leren`].filter(Boolean).join(' en ');
// Loopt het doel niet meer, dan staat de oplossing erbij: een datum die wel lukt, met één tik.
const nieuweDatum = (p) => [haalbareDatum(p.totaal - p.geleerd, vandaag(), 3), plusDagen(vandaag(), 7)].sort()[1];
const herstel = (p) => (p.haalbaar && !p.verlopen ? '' : `<div class="herstel"><p>${p.verlopen ? 'De datum van je doel is voorbij.' : `${inWoorden(S.doel.datum)} haal je zo niet.`}</p><button class="knop" id="verzet">Verzet naar ${inWoorden(nieuweDatum(p))}</button></div>`);
// Wat er morgen komt, zodat je weet waar je aan toe bent.
const morgen = () => { const [m] = vooruit(S.doel, onderwerpen(), S.staten, vandaag(), 1); return m.terug + m.nieuw ? `Morgen: ${taakTekst(Math.min(DAGLES, m.terug), m.nieuw)}, ongeveer ${minuten(Math.min(DAGLES, m.terug), m.nieuw)}.` : 'Morgen hoef je niets.'; };
// Met een leerdoel zegt het startscherm één ding: dit moet vandaag, of je bent klaar.
function thuisDoel(p) {
  const n = Math.min(DAGLES, p.weg.length), m = p.nieuw.length;
  const verder = onderwerpen().filter((o) => S.doel.onderwerpen.includes(o.slug)).flatMap(idsVan).filter((id) => !S.staten[id]).slice(0, 2); // zin in meer: dan mag dat
  let midden, spreuk, knoppen;
  if (p.klaarVandaag) {
    midden = `<h1 class="groot">Klaar.<br>Ga iets doen.</h1><p>${p.verlopen || !p.haalbaar ? '' : `Je ligt op schema voor ${inWoorden(S.doel.datum)}.`} ${morgen()}</p>${herstel(p)}`;
    spreuk = motZegt(motzeg('slaap'), 'dief', 'slaap');
    knoppen = teHerhalen().length ? '<button class="knop" id="herhaal">Haal ook de rest terug</button>' : verder.length ? `<button class="knop" id="vooruit">Leer er nu al ${verder.length === 1 ? 'een' : 'twee'} bij</button>` : '';
  } else {
    midden = `${n ? `<h1 class="cursuszin">${kaartZin(kaart(p.weg[0]), 'weg')}</h1>` : `<h1 class="groot">${p.geleerd ? 'Er is niets weg.' : 'Hier begint het.'}</h1>`}
      <p><b>Vandaag:</b> ${taakTekst(n, m)}. Ongeveer ${minuten(n, m)}.</p>${herstel(p)}`;
    spreuk = motZegt(p.weg.length ? (p.weg.length === 1 ? 'Eén woord weg. Ik had trek.' : `${p.weg.length} woorden weg. Ik had trek.`) : motzeg(p.geleerd ? 'honger' : 'begin'), 'dief', 'sluip');
    knoppen = '<button class="knop hoofd" id="dag">Begin</button>';
  }
  scherm(`${thuisKop()}${doelStrook(p)}
    <div class="podium">${welkomTerug()}${midden}</div>${belofteVraag()}
    ${spreuk}
    <div class="onder">${knoppen}<button class="tekstknop" id="cursus">Bekijk de hele cursus</button></div>
    ${AI_REGEL()}`, { klasse: 'thuis' });
  $('#paden')?.addEventListener('click', () => leerpaden());
  $('#instel').onclick = instellingen; $('#cursus').onclick = () => { zoekterm = ''; overzicht(); }; $('#doel').onclick = doelScherm;
  $('#verzet')?.addEventListener('click', () => { S.doel.datum = nieuweDatum(p); bewaar(); thuis(); });
  $('#vooruit')?.addEventListener('click', () => start({ soort: 'dag', weg: [], nieuw: verder }));
  $('#dag')?.addEventListener('click', () => start({ soort: 'dag', weg: p.weg.slice(0, DAGLES), nieuw: p.nieuw }));
  $('#herhaal')?.addEventListener('click', () => start({ soort: 'herhaling' }));
  aaien(); bindBelofte();
}

// Doel gehaald: dat zeggen, en meteen het volgende aanbieden.
const overVoorDoel = () => onderwerpen().filter((o) => idsVan(o).some((id) => !(S.staten[id]?.interval >= VAST)));
function thuisGehaald(p) {
  const over = overVoorDoel();
  scherm(`${thuisKop()}
    <div class="podium"><p class="soort">${esc(doelNaam())}</p><h1 class="groot">Gehaald.</h1>
      <p>Alle ${p.totaal} inzichten zitten: je onthoudt ze een week of langer. ${eersteDatum() ? `Het eerste woord loopt ${wanneer(eersteDatum())} weer gevaar.` : ''}</p></div>
    ${motZegt('Niets te halen. Ik moet verhuizen.', 'betrapt')}
    <div class="onder">${over.length ? '<button class="knop hoofd" id="volgend-doel">Kies een volgend doel</button>' : merkLink('knop hoofd') + bewijsKnop}<button class="tekstknop" id="cursus">Bekijk de hele cursus</button></div>`, { klasse: 'thuis' });
  $('#paden')?.addEventListener('click', () => leerpaden());
  $('#instel').onclick = instellingen; $('#cursus').onclick = () => { zoekterm = ''; overzicht(); };
  $('#volgend-doel')?.addEventListener('click', volgendDoel); $('#bewijs')?.addEventListener('click', bewijsScherm);
  aaien();
}
// Het volgende doel gaat over wat nog niet vastzit.
function volgendDoel() {
  const over = overVoorDoel();
  doelVoorstel(voorstelVoor({ ...S.data, doel: null }, over, S.staten, vandaag()));
}

// De app leest je materiaal en stelt een doel voor. Jij bevestigt, past aan of slaat over.
function doelVoorstel(ander = null) {
  const volgend = !!ander?.onderwerpen, d = volgend ? ander : voorstelVoor(S.data, onderwerpen(), S.staten, vandaag());
  if (!d) { S.doelGezien = true; return thuis(); }
  const p = planVan(d, onderwerpen(), S.staten, vandaag());
  scherm(`${merkKlein()}
    <div class="podium doel-voorstel">
      <p class="soort">${volgend ? 'Je volgende leerdoel' : S.data.doel ? 'Dit is je leerdoel, denk ik' : 'Kies een leerdoel'}</p>
      <h1>${esc(d.waarvoor || `${namenVan(d.onderwerpen).length === onderwerpen().length ? S.data.titel ?? 'Alles' : namenVan(d.onderwerpen).join(', ')} onthouden`)}</h1>
      <p><b>Voor ${inWoorden(d.datum)}</b>, ongeveer ${minuten(Math.min(DAGLES, p.perDag * 2), p.perDag)} per dag.</p>
      <details class="uitklap"><summary>Wat zit erin?</summary><p>${telt(p.totaal, 'inzicht', 'inzichten')} uit ${esc(namenVan(d.onderwerpen).join(', '))}.</p>${d.bron ? `<p>Waarom dit doel: ${esc(d.bron)}</p>` : ''}</details>
    </div>
    ${motZegt('Een datum? Dan weet ik hoeveel tijd ik heb.', 'dief', 'sluip')}
    <div class="onder"><button class="knop hoofd" id="ja">Dit is mijn doel</button><button class="knop" id="anders">Pas het aan</button><button class="tekstknop" id="later">Nu niet</button></div>`, { klasse: 'voorstel' });
  $('#ja').onclick = () => zetDoel(d);
  $('#anders').onclick = () => doelBewerken(d, () => doelVoorstel(ander));
  $('#later').onclick = () => { S.doelGezien = true; bewaar(); thuis(); };
}
function zetDoel({ onderwerpen: ow, datum, waarvoor }) {
  S.doel = { onderwerpen: ow, datum, waarvoor }; S.doelGezien = true; bewaar(); thuis();
}
function doelBewerken(d, terug) {
  const chip = (o) => `<label class="woord kies"><input type="checkbox" class="sr" value="${esc(o.slug)}" ${d.onderwerpen.includes(o.slug) ? 'checked' : ''}>${esc(o.naam)}</label>`;
  const alle = onderwerpen(), aan = alle.filter((o) => d.onderwerpen.includes(o.slug)), vooraan = alle.length <= 8 ? alle : aan, rest = alle.length <= 8 ? [] : alle.filter((o) => !aan.includes(o));
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}</div>
    <h1>Je leerdoel</h1>
    <form id="df">
      <label for="waarvoor"><b>Waar ga je het voor gebruiken?</b></label>
      <textarea id="waarvoor" class="gewoon" rows="2" maxlength="160" placeholder="Bijvoorbeeld: een gesprek op 12 januari" autocomplete="off">${esc(d.waarvoor)}</textarea>
      <fieldset><legend><b>Wat moet erin zitten?</b></legend><div class="woorden">${vooraan.map(chip).join('')}</div>${rest.length ? `<details class="uitklap"><summary>Nog ${telt(rest.length, 'onderwerp', 'onderwerpen')}</summary><div class="woorden">${rest.map(chip).join('')}</div></details>` : ''}</fieldset>
      <label for="datum"><b>Wanneer moet het zitten?</b></label>
      <input id="datum" type="date" value="${esc(d.datum)}" min="${vandaag()}" required>
      <p id="telling" role="status"></p>
      <button class="knop hoofd" type="submit">Dit is mijn doel</button>
    </form>`, { klasse: 'bewerk' });
  const lees = () => ({ waarvoor: $('#waarvoor').value.replace(/\s+/g, ' ').trim(), onderwerpen: $$('#df [type=checkbox]:checked').map((c) => c.value), datum: $('#datum').value });
  const tel = () => {
    const x = lees(), knop = $('#df .hoofd'); knop.disabled = !x.onderwerpen.length || !x.datum || x.datum <= vandaag();
    if (!x.onderwerpen.length) return void ($('#telling').textContent = 'Kies minstens één onderwerp.');
    if (knop.disabled) return void ($('#telling').textContent = 'Kies een datum na vandaag.');
    const p = planVan(x, onderwerpen(), S.staten, vandaag());
    $('#telling').innerHTML = p.haalbaar ? `${telt(p.totaal, 'inzicht', 'inzichten')}${p.perDag ? `, ${telt(p.perDag, 'nieuw', 'nieuwe')} per dag` : ''}.`
      : `${telt(p.totaal, 'inzicht', 'inzichten')}. Dat is te veel voor deze datum. Het lukt wel voor <b>${inWoorden(haalbareDatum(p.totaal - p.geleerd, vandaag()))}</b>.`;
  };
  $('#df').oninput = tel; tel();
  $('#df').onsubmit = (e) => { e.preventDefault(); if (!$('#df .hoofd').disabled) zetDoel(lees()); };
  $('#terug').onclick = terug;
}
function doelScherm() {
  const p = plan(); if (!p) return doelVoorstel();
  const klaar = p.gehaald ? null : klaarOp(S.doel, onderwerpen(), S.staten, vandaag()), komend = p.gehaald ? [] : vooruit(S.doel, onderwerpen(), S.staten, vandaag(), 5, p.klaarVandaag);
  scherm(`
    <div class="kop-rij">${terugKnop('Terug naar het begin')}</div>
    <div class="kop"><p class="soort">Je leerdoel</p><h1>${esc(doelNaam())}</h1><p>Voor ${inWoorden(S.doel.datum)}. ${p.gehaald ? 'Gehaald: alles zit.' : p.verlopen ? 'Die datum is voorbij.' : p.haalbaar ? 'Je ligt op schema.' : 'Zo haal je het niet.'}</p></div>
    <div class="blad"><p><b>${p.vast} van ${p.totaal} zitten vast.</b> Die onthoud je een week of langer.</p>
      <p>${p.geleerd - p.vast} geleerd, maar nog niet vast. ${p.totaal - p.geleerd} nog nieuw.</p>${S.gedaan ? `<p><b>${S.gedaan} keer</b> gebruikt in het echt.</p>` : ''}
      ${klaar ? `<p><b>Verwacht klaar op ${inWoorden(klaar)}</b>, als je elke dag je les doet.</p>` : ''}</div>
    ${p.geleerd ? `<div class="onder">${p.geleerd >= PROEF ? '<button class="knop hoofd" id="proef">Doe de proef: 8 vragen</button>' : ''}<button class="knop ${p.geleerd >= PROEF ? '' : 'hoofd'}" id="spiek">Loop alles nog eens langs</button></div>` : ''}
    ${p.gehaald ? '' : `<div class="week"><h2>De komende dagen</h2><ul>${komend.map((d, i) => `<li><b>${i ? new Date(`${d.dag}T12:00`).toLocaleDateString('nl-NL', { weekday: 'long' }) : 'morgen'}</b><span>${d.terug + d.nieuw ? `${taakTekst(d.terug, d.nieuw)}` : 'niets, vrij'}</span></li>`).join('')}</ul></div>`}
    ${herstel(p)}
    ${p.gehaald || p.verlopen ? '' : `<form class="blad" id="wekker"><h2>Elke dag een seintje</h2><p>In je eigen agenda, tot ${inWoorden(S.doel.datum)}.</p><div class="tijd"><label class="sr" for="tijd">Hoe laat</label><input type="time" id="tijd" value="${esc(S.tijd ?? '08:00')}" required><button class="knop" type="submit">Zet in agenda</button></div></form>`}
    <ul class="onderwerpen">${onderwerpen().filter((o) => S.doel.onderwerpen.includes(o.slug)).map(onderwerpRij).join('')}</ul>
    <div class="onder"><button class="knop" id="wijzig">Wijzig je doel</button><button class="tekstknop" id="doelweg">Doel verwijderen</button></div>`, { klasse: 'overzicht' });
  $('#terug').onclick = thuis;
  $$('[data-o]').forEach((b) => (b.onclick = () => onderwerp(b.dataset.o, doelScherm)));
  $('#verzet')?.addEventListener('click', () => { S.doel.datum = nieuweDatum(p); bewaar(); doelScherm(); });
  $('#spiek')?.addEventListener('click', spiekbrief);
  $('#proef')?.addEventListener('click', () => start({ soort: 'proef' }));
  $('#wekker')?.addEventListener('submit', (e) => {
    e.preventDefault(); S.tijd = $('#tijd').value; bewaar();
    download('oefenen.ics', agendaBestand({ naam: doelNaam(), datum: S.doel.datum, tijd: S.tijd, vandaag: vandaag(), link: location.href.split('#')[0] }), 'text/calendar');
    $('#wekker .knop').textContent = 'Open het bestand';
  });
  $('#wijzig').onclick = () => doelBewerken(S.doel, doelScherm);
  $('#doelweg').onclick = (e) => { if (!e.target.dataset.zeker) { e.target.dataset.zeker = '1'; e.target.textContent = 'Zeker? Tik nog eens'; return; } S.doel = null; bewaar(); thuis(); };
}
// Tik op Mot en hij schrikt.
// Vlak voor het moment waar je het voor leert: alles wat je geleerd hebt in één zin per inzicht. Tik voor de uitleg.
function spiekbrief() {
  const os = onderwerpen().filter((o) => S.doel.onderwerpen.includes(o.slug)).map((o) => ({ naam: o.naam, ks: idsVan(o).filter((id) => S.staten[id]).map(kaart).filter(Boolean) })).filter((o) => o.ks.length);
  scherm(`<div class="kop-rij">${terugKnop('Terug naar je doel')}</div>
    <div class="kop"><p class="soort">Alles wat je geleerd hebt</p><h1>${esc(doelNaam())}</h1></div>
    ${os.map((o) => `<section><h2>${esc(o.naam)}</h2><ul class="spiek">${o.ks.map((k) => `<li><details><summary>${esc(k.kort || k.titel)}</summary><p>${esc(k.kern)}</p>${k.doe ? `<p><b>Doe dit.</b> ${esc(k.doe)}</p>` : ''}</details></li>`).join('')}</ul></section>`).join('')}
    <div class="onder"><button class="tekstknop" id="print">Print met uitleg</button></div>`, { klasse: 'overzicht' });
  $('#print').onclick = () => { $$('details').forEach((d) => { d.open = true; }); window.print(); };
  $('#terug').onclick = doelScherm;
}
// Een afbeelding om te bewaren of te delen als de cursus af is. Je naam blijft in deze browser.
const bewijsKnop = '<button class="knop" id="bewijs">Maak er een afbeelding van</button>';
function bewijsScherm() {
  scherm(`<div class="kop-rij">${terugKnop('Terug naar het begin')}</div><h1>Het zit erin</h1>
    <img id="plaat" class="plaat" alt="Afbeelding: ${esc(S.data.titel)} is af">
    <label for="wie"><b>Je naam erop?</b></label><input id="wie" maxlength="40" autocomplete="name" value="${esc(S.naam ?? '')}">
    <button class="knop hoofd" id="deel" disabled>Bewaar of deel</button>`);
  $('#terug').onclick = thuis;
  let blob = null, nr = 0;
  const teken = async () => {
    const ik = ++nr, { bewijs } = await import('./bewijs.js');
    const b = await bewijs({ titel: S.data.titel ?? 'Leer', merk: merk(), naam: S.naam, metMot: metMot(), aantal: idsVast().length, datum: new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) });
    if (ik !== nr || !$('#plaat')) return; // er is alweer een nieuwere
    if (blob) URL.revokeObjectURL($('#plaat').src);
    blob = b; $('#plaat').src = URL.createObjectURL(b); $('#deel').disabled = false;
  };
  $('#wie').oninput = () => { S.naam = $('#wie').value.trim(); bewaar(); teken().catch(() => {}); };
  $('#deel').onclick = () => download(`${slugVan(S.data.titel ?? 'leer')}.png`, blob, 'image/png');
  teken().catch(() => {});
}
const idsVast = () => onderwerpen().flatMap(idsVan).filter((id) => S.staten[id]?.interval >= VAST);
function aaien() {
  const m = $('.motzegt .mot'); if (!m) return;
  m.onclick = () => {
    const p = $('.motzegt .zegt'); if (m.dataset.bezig) return;
    m.dataset.bezig = '1'; const was = m.className, tekst = p.textContent;
    m.className = 'mot betrapt schrik'; p.textContent = motzeg('aai'); geluid.tik();
    setTimeout(() => { m.className = was.replace(/ ?(sluip|praat|dicht)/g, ''); p.textContent = tekst; delete m.dataset.bezig; }, 1700);
  };
}

// ================= de hele cursus =================
const standTekst = (n) => [n.heel + n.knaag && `${n.heel + n.knaag} heel`, n.weg && `${n.weg} weg`, n.nieuw && `${n.nieuw} nieuw`].filter(Boolean).join(' · ');
const onderwerpRij = (o) => {
  const ids = idsVan(o);
  return `<li><button class="onderwerp" data-o="${o.slug}"><b>${esc(o.naam)}</b><span class="klein">${standTekst(telStanden(ids, S.staten, vandaag()))}</span>
    <span class="streep" aria-hidden="true">${ids.map((id) => `<i class="${stand(S.staten[id], vandaag())}"></i>`).join('')}</span></button></li>`;
};
function overzicht() {
  const os = onderwerpen(), n = telStanden(os.flatMap(idsVan), S.staten, vandaag());
  scherm(`
    <div class="kop-rij">${terugKnop('Terug naar het begin')}</div>
    <div class="kop"><h1>${esc(S.data?.titel ?? 'De hele cursus')}</h1><p>${standTekst(n)}</p></div>
    <label class="sr" for="zoek">Zoek een inzicht</label><input id="zoek" type="search" placeholder="Zoek een inzicht" autocomplete="off" enterkeyhint="search">
    <ul class="zinnen" id="gevonden" hidden></ul><p id="zoek-stand" class="klein" role="status"></p>
    <ul class="onderwerpen">
      ${os.map(onderwerpRij).join('')}
    </ul>`, { klasse: 'overzicht' });
  $('#terug').onclick = thuis;
  $('#zoek').oninput = () => { zoekterm = $('#zoek').value; zoek(); };
  if (zoekterm) { $('#zoek').value = zoekterm; zoek(); }
  $$('[data-o]').forEach((b) => (b.onclick = () => onderwerp(b.dataset.o)));
}

// Zoeken in alles wat je leert, ook wat je nog niet geoefend hebt: voor vlak voor een gesprek.
let zoekterm = '';
const plat = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function vind(term, max = 12) {
  const w = plat(term).split(/\s+/).filter((x) => x.length > 1); if (!w.length) return null;
  const punten = (k) => { const t = plat(k.titel), r = plat(`${k.kern} ${k.toepassing} ${k.onderwerp}`); return w.every((x) => t.includes(x) || r.includes(x)) ? 1 + w.filter((x) => t.includes(x)).length : 0; };
  return kaartjes().map((k) => ({ k, n: punten(k) })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, max).map((x) => x.k);
}
function zoek() {
  const r = vind(zoekterm), lijst = $('#gevonden');
  lijst.hidden = !r?.length; $('.onderwerpen').hidden = !!r;
  $('#zoek-stand').textContent = r && !r.length ? 'Niets gevonden. Probeer één woord.' : '';
  lijst.innerHTML = (r ?? []).map((k) => `<li><button data-k="${esc(k.id)}"><b>${esc(k.titel)}</b><br><span class="klein">${esc(k.onderwerp)}</span></button></li>`).join('');
  $$('#gevonden [data-k]').forEach((b) => (b.onclick = () => inzicht(b.dataset.k, overzicht)));
}

function onderwerp(slug, terug = overzicht) {
  const o = onderwerpen().find((x) => x.slug === slug);
  if (!o) return overzicht();
  const nu = o.eenheden.findIndex((_, i) => !eenheidKlaar(o, i));
  const nr = lesNr(o, nu), af = S.data.onderwerpen.find((x) => x.slug === slug).eenheden.flat().filter((id) => uit(id) && kaart(id));
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}</div>
    <div class="kop"><h1>${esc(o.naam)}</h1>${o.intro ? `<p>${esc(o.intro)}</p>` : ''}</div>
    ${nu >= 0 ? `<button class="knop hoofd" data-e="${nu}" id="les">Start les ${nr}</button>` : ''}
    ${o.kern.length ? `<details class="uitklap"><summary>De kern in ${telt(o.kern.length, 'punt', 'punten')}</summary><ul class="kern">${o.kern.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></details>` : ''}
    ${o.eenheden.map((e, i) => !e.length ? '' : `<div class="deel"><p class="deel-kop"><b>Deel ${i + 1}</b> <span class="klein">${eenheidKlaar(o, i) ? 'alle lessen gedaan' : eenheidOpen(o, i) ? `${S.eenheden[`${o.slug}:${i}`] ?? 0} van ${LESSEN_PER_EENHEID} lessen` : `na deel ${i}`}</span></p>
      <ul class="zinnen">${e.map((id) => { const k = kaart(id); return k ? `<li><button data-k="${esc(id)}" class="${S.staten[id] ? '' : 'nieuw'}">${kaartZin(k)}</button></li>` : ''; }).join('')}</ul>
      ${eenheidKlaar(o, i) ? `<button class="tekstknop" data-e="${i}">Deel ${i + 1} nog eens oefenen</button>` : ''}</div>`).join('')}
    ${af.length ? `<div class="deel"><p class="deel-kop"><b>Uitgezet</b></p><ul class="zinnen">${af.map((id) => `<li><button data-k="${esc(id)}" class="nieuw">${esc(kaart(id).titel)}</button></li>`).join('')}</ul></div>` : ''}`, { klasse: 'onderwerp-pagina' });
  $('#terug').onclick = terug;
  $$('[data-e]').forEach((b) => (b.onclick = () => start({ soort: 'eenheid', slug, i: Number(b.dataset.e) })));
  $$('[data-k]').forEach((b) => (b.onclick = () => inzicht(b.dataset.k, () => onderwerp(slug, terug))));
}

function inzicht(id, terug) {
  const k = kaart(id); if (!k) return;
  const st = S.staten[id];
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}<span class="klein">${uit(id) ? 'Uitgezet' : st ? `Komt ${wanneer(st.due)} terug` : 'Nog niet geoefend'}</span></div>
    <h1>${esc(k.titel)}</h1>
    <div class="blad">${hoorKnop(k)}<p>${esc(k.kern)}</p>${k.doe ? `<p><b>Doe dit.</b> ${esc(k.doe)}</p>` : ''}${k.toepassing ? `<p><b>${VOOR_JOU}</b> ${esc(k.toepassing)}</p>` : ''}</div>
    <p><b>Overhoorvraag.</b> ${esc(k.vraag)}</p>
    <details class="uitklap" ${S.brug?.[id] ? 'open' : ''}><summary>Jouw ezelsbrug</summary>${brugForm(k, 'Waar doet dit je aan denken?')}</details>
    <p class="klein">${k.bron ? `Bron: ${esc(k.bron)}` : ''}${k.pad ? `<br>In je vault: ${esc(k.pad)}` : ''}</p>
    <button class="tekstknop" id="aanuit">${uit(id) ? 'Weer oefenen' : 'Dit hoef ik niet te oefenen'}</button>${EIGEN() ? '<button class="tekstknop" id="verbeter">Klopt iets niet? Verbeter het</button>' : ''}`);
  $('#verbeter')?.addEventListener('click', () => maker('inzichtScherm', id, () => inzicht(id, terug)));
  $('#aanuit').onclick = () => { const { [id]: was, ...rest } = S.uit; S.uit = was ? rest : { ...rest, [id]: 1 }; bewaar(); inzicht(id, terug); };
  bindBrug(k, () => { $('#brug .knop').textContent = 'Bewaard'; });
  $('#terug').onclick = terug;
}

// ================= les =================
let L = null;
const rng = Math.random;

function start(bron) {
  let items;
  if (bron.soort === 'dag') items = bouwDag(bron.weg.map(kaart), bron.nieuw.map(kaart), kaartjes(), S.staten, rng);
  else if (bron.soort === 'proef') items = bouwProef(onderwerpen().filter((o) => S.doel.onderwerpen.includes(o.slug)).flatMap(idsVan).map(kaart).filter(Boolean), S.staten, rng);
  else if (bron.soort === 'herhaling') items = bouwHerhaling(kaartjes().filter((k) => !uit(k.id)), S.staten, vandaag(), rng);
  else {
    const o = onderwerpen().find((x) => x.slug === bron.slug);
    items = bouwLes(o.eenheden[bron.i].map(kaart).filter(Boolean), idsVan(o).map(kaart).filter(Boolean), S.staten, rng);
  }
  if (!items.length) return thuis();
  L = { bron, items, i: 0, resultaten: [], herkans: new Set() };
  toonItem();
}
// Een les die je onderbreekt (stoppen, herladen, telefoon weg) staat klaar bij de vraag waar je was, tot het eind van de dag.
const bewaarLes = () => { S.les = { ...L, herkans: [...L.herkans], dag: vandaag() }; bewaar(); };
const openLes = () => (S.les?.dag === vandaag() && S.les.i > 0 && S.les.items.every((x) => (x.ids ?? [x.id]).every(kaart)) ? S.les : null);
const verderMetLes = () => { const { dag, ...les } = S.les; L = { ...les, herkans: new Set(les.herkans) }; toonItem(); };

function lesKop() {
  const vraagItems = L.items.filter((x) => x.type !== 'nieuw').length;
  const gedaan = L.items.slice(0, L.i).filter((x) => x.type !== 'nieuw').length;
  return `${merkKlein()}<div class="les-kop"><button class="ikoon-knop" id="stop" aria-label="Les stoppen">${icoon.sluit}</button>${balk(gedaan / Math.max(1, vraagItems))}</div>`;
}

function toonItem() {
  if (L.i >= L.items.length) return lesKlaar();
  bewaarLes();
  const x = L.items[L.i];
  const r = { nieuw: rNieuw, meerkeuze: rKeuze, situatie: rKeuze, stelling: rStelling, invullen: rInvullen, terughalen: rTerug, koppel: rKoppel, open: rOpen }[x.type];
  scherm(lesKop() + r(x), { klasse: `les t-${x.type}` });
  $('#stop').onclick = () => { L = null; thuis(); };
  bind[x.type]?.(x);
}
const volgend = () => { L.i++; toonItem(); };

const voet = (label = 'Controleer', uit = true, extra = '') => `<div class="les-voet"><button class="knop hoofd" id="check" ${uit ? 'disabled' : ''}>${label}</button>${extra}</div>`;
const opdracht = (soort, vraag = '') => (vraag ? `<p class="soort">${soort}</p><h1 class="opdracht">${esc(vraag)}</h1>` : `<h1 class="soort">${soort}</h1>`);

// Het begin van de uitleg: hele zinnen tot ongeveer 35 woorden. De rest staat onder "Lees verder".
function knip(tekst, max = 35) {
  const zinnen = String(tekst).match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+|$)\s*/g) ?? [tekst]; let kop = '';
  while (zinnen.length && (!kop || (kop + zinnen[0]).trim().split(/\s+/).length <= max)) kop += zinnen.shift();
  return [kop.trim(), zinnen.join('').trim()];
}
function rNieuw(x) {
  const [kop, rest] = knip(x.kern);
  const eerste = !Object.keys(S.staten).length && L.i === 0; // zo werkt het, op het moment dat je het nodig hebt
  return `<p class="soort">${eerste ? (metMot() ? 'Lees de zin. Zo meteen eet Mot het witte woord op.' : 'Lees de zin. Zo meteen is het witte woord weg.') : 'Nieuw'}</p>
    <h1 class="cursuszin" id="zin">${zinHtml(x.zin, x.antwoord, 'licht')}</h1>
    <div class="blad"><h2>${esc(x.titel)}</h2>${hoorKnop(kaart(x.id))}<p>${esc(kop)}</p>
      ${rest || x.toepassing ? `<details class="uitklap"><summary>Lees verder</summary>${rest ? `<p>${esc(rest)}</p>` : ''}${x.toepassing ? `<p><b>${VOOR_JOU}</b> ${esc(x.toepassing)}</p>` : ''}${x.bron ? `<p class="klein">Bron: ${esc(x.bron)}</p>` : ''}</details>` : ''}</div>${voet('Onthouden', false)}`;
}
function rKeuze(x) {
  const kop = x.type === 'situatie' ? `${opdracht('Welk inzicht past hier?')}<div class="blad"><p>${esc(x.situatie)}</p></div>` : opdracht('Kies het goede antwoord', x.vraag);
  return `${kop}<div class="opties">${x.opties.map((o, i) => `<button class="optie" data-i="${i}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>`;
}
function rStelling(x) {
  return `${opdracht('Waar of niet waar?', x.tekst)}
    <div class="opties twee"><button class="optie" data-i="1" aria-pressed="false">Waar</button><button class="optie" data-i="0" aria-pressed="false">Niet waar</button></div>`;
}
function rInvullen(x) {
  const vers = L.items.slice(0, L.i).filter((y) => y.id === x.id).at(-1)?.type === 'nieuw'; // Mot hapt het woord eruit
  const [voor, na] = x.zin.split('___');
  return `${opdracht(metMot() ? 'Welk woord at Mot op?' : 'Welk woord hoort hier?')}
    <p class="cursuszin">${esc(voor)}<span class="hap ${vers ? 'vers' : ''}" id="gat" role="img" aria-label="ontbrekend woord">${'\u2007'.repeat(6)}</span>${esc(na)}</p>
    ${motZegt(motzeg('vraag'), 'dief', vers ? 'kauw' : '')}
    <div class="woorden">${x.keuzes.map((w, i) => `<button class="woord" data-i="${i}" aria-pressed="false">${esc(w)}</button>`).join('')}</div>`;
}
function rTerug(x) {
  const [voor, na] = x.zin.split('___');
  return `${opdracht('Haal het woord terug')}
    <form id="typ"><p class="cursuszin">${esc(voor)}<input class="hap" id="gat" aria-label="Het ontbrekende woord" placeholder="typ hier" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="40" style="width:${Math.max(8, Math.min(16, x.antwoord.length + 2))}ch">${esc(na)}</p></form>
    ${motZegt(motzeg('vraag'))}
    ${voet('Kijk na', true, `<div class="twee-links"><button class="tekstknop" id="hint">${S.brug?.[x.id] ? 'Mijn ezelsbrug' : 'Eerste letter'}</button><button class="tekstknop" id="weetniet">Weet ik niet</button></div>`)}`;
}
function rKoppel(x) {
  return `${opdracht('Koppel elk inzicht aan wat het betekent')}
    <div class="koppel"><div class="kolom links">${x.links.map((p) => `<button class="optie" data-kant="l" data-id="${esc(p.id)}" aria-pressed="false">${esc(p.tekst)}</button>`).join('')}</div>
    <div class="kolom">${x.rechts.map((p) => `<button class="optie" data-kant="r" data-id="${esc(p.id)}" aria-pressed="false">${esc(p.tekst)}</button>`).join('')}</div></div>`;
}
function rOpen(x) {
  return `${opdracht('Zeg het eerst hardop of in je hoofd', x.vraag)}
    <div id="antwoord"></div>${voet('Toon antwoord', false)}`;
}
// Het gat dicht: het goede woord als lapje, groen of rood omrand.
const dichtgemaakt = (woord, goed) => { const g = $('#gat'); g.outerHTML = `<span class="lap ${goed ? 'terug' : 'mis'}" id="gat">${esc(woord)}</span>`; };

const bind = {
  // Je hebt de zin gelezen; in de vraag erna hapt Mot er een woord uit. Daar hoef je niet op te wachten.
  nieuw(x) {
    $('#check').onclick = () => {
      metMot() && !stilstaan() ? geluid.hap() : geluid.tik();
      volgend();
    };
  },
  meerkeuze: kiesbaar, situatie: kiesbaar, stelling: kiesbaar,
  invullen(x) {
    $$('.woord').forEach((w) => (w.onclick = () => { // één tik is het antwoord
      const woord = x.keuzes[Number(w.dataset.i)], goed = woord === x.antwoord;
      $$('.woord').forEach((v) => (v.disabled = true)); w.setAttribute('aria-pressed', 'true'); dichtgemaakt(x.antwoord, goed);
      oordeel(x, goed, goed ? '' : `Het was <b>${esc(x.antwoord)}</b>, niet ${esc(woord)}.`);
    }));
  },
  terughalen(x) {
    const gat = $('#gat'); let hulp = false;
    const kijkNa = (getypt) => {
      gat.oninput = null; const goed = [x.antwoord, ...ookGoed(x)].some((a) => klopt(getypt, a)); gat.blur(); dichtgemaakt(x.antwoord, goed);
      oordeel(x, goed, goed ? (hulp ? 'Met hulp, dus hij komt wat eerder terug.' : '') : `Het was <b>${esc(x.antwoord)}</b>${getypt.trim() ? `, jij schreef ${esc(getypt.trim())}` : ''}.`, !goed && getypt.trim(), hulp);
    };
    gat.oninput = () => { $('#check').disabled = !gat.value.trim(); if (precies(gat.value, x.antwoord)) kijkNa(gat.value); };
    $('#check').onclick = () => kijkNa(gat.value);
    $('#typ').onsubmit = (e) => { e.preventDefault(); if (gat.isConnected && gat.value.trim()) kijkNa(gat.value); };
    $('#weetniet').onclick = () => kijkNa('');
    // Een hint is beter dan opgeven: je haalt het woord nog steeds zelf terug. Het telt half.
    $('#hint').onclick = (e) => {
      hulp = true; const b = S.brug?.[x.id];
      e.currentTarget.outerHTML = `<p class="hint" role="status">${b ? esc(b) : `Begint met <b>${esc(x.antwoord.slice(0, x.antwoord.length > 7 ? 2 : 1))}</b>`}</p>`; gat.focus();
    };
    if (matchMedia('(hover: hover)').matches) gat.focus(); // op een telefoon zou het toetsenbord de vraag verbergen
  },
  koppel(x) {
    let links = null; const mis = new Set(); let klaar = 0;
    $$('.koppel .optie').forEach((b) => (b.onclick = () => {
      if (b.classList.contains('klaar')) return;
      const kant = b.dataset.kant;
      if (kant === 'l' || !links) {
        if (kant === 'r') { b.classList.add('mis'); setTimeout(() => b.classList.remove('mis'), 400); return; }
        $$('.koppel .links .optie').forEach((v) => v.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true'); links = b; geluid.tik(); return;
      }
      if (b.dataset.id === links.dataset.id) {
        [b, links].forEach((v) => { v.classList.add('klaar'); v.setAttribute('aria-pressed', 'false'); v.disabled = true; });
        geluid.goed(); links = null; klaar++;
        if (klaar >= x.links.length - 1) { // het laatste paar is geen vraag meer
          $$('.koppel .optie').forEach((v) => { v.classList.add('klaar'); v.disabled = true; });
          for (const id of x.ids) L.resultaten.push({ id, type: 'koppel', goed: !mis.has(id), poging: 1 });
          toonFeedback(mis.size === 0, mis.size ? 'Bijna. Die paren komen morgen terug.' : '', null);
        }
      } else {
        mis.add(b.dataset.id); mis.add(links.dataset.id);
        b.classList.add('mis'); links.classList.add('mis'); geluid.fout();
        const l = links; setTimeout(() => { b.classList.remove('mis'); l.classList.remove('mis'); }, 400);
      }
    }));
  },
  open(x) {
    $('#check').onclick = () => {
      $('#antwoord').innerHTML = `<div class="blad"><p>${esc(x.kern)}</p>${x.toepassing ? `<p><b>${VOOR_JOU}</b> ${esc(x.toepassing)}</p>` : ''}</div>`;
      $('.les-voet').innerHTML = `<p class="wist">Wist je het?</p>
        <div class="drie"><button class="knop" data-c="0">Nee</button><button class="knop" data-c="1">Half</button><button class="knop hoofd" data-c="2">Ja</button></div>`;
      $$('[data-c]').forEach((b) => (b.onclick = () => {
        const c = Number(b.dataset.c);
        L.resultaten.push({ id: x.id, type: 'open', cijfer: c, goed: c > 0, poging: 1 });
        c > 0 ? geluid.goed() : geluid.fout();
        volgend();
      }));
    };
  },
};

function kiesbaar(x) {
  $$('.optie').forEach((gekozen) => (gekozen.onclick = () => { // één tik is het antwoord
    const keuze = Number(gekozen.dataset.i);
    let goed, juistKnop;
    if (x.type === 'stelling') { goed = (keuze === 1) === x.waar; juistKnop = $(`.optie[data-i="${x.waar ? 1 : 0}"]`); }
    else { goed = keuze === x.juist; juistKnop = $(`.optie[data-i="${x.juist}"]`); }
    $$('.optie').forEach((b) => (b.disabled = true));
    gekozen.classList.add(goed ? 'goed' : 'fout'); juistKnop.classList.add('goed');
    const juist = x.type === 'stelling' ? (x.waar ? 'Waar' : 'Niet waar') : x.opties[x.juist];
    oordeel(x, goed, goed ? esc(x.uitleg ?? '') : `Juist: <b>${esc(juist)}</b>${x.uitleg ? `<br>${esc(x.uitleg)}` : ''}`);
  }));
}

const sleutelVan = (x) => `${x.id}|${x.antwoord}`; // per woord: een inzicht heeft meer zinnen
const ookGoed = (x) => (Array.isArray(S.ook?.[sleutelVan(x)]) ? S.ook[sleutelVan(x)] : []);
function oordeel(x, goed, uitleg, betwistbaar = false, hulp = false) {
  const poging = L.herkans.has(L.i) ? 2 : 1, r = { id: x.id, type: x.type, goed, poging, ...(hulp ? { hulp } : {}) };
  L.resultaten.push(r);
  // Een fout komt terug tot je hem weet, hooguit twee keer: daarna helpt morgen meer dan nog eens.
  const terug = !goed && L.resultaten.filter((y) => y.id === x.id && !y.goed && y.type !== 'koppel').length <= 2;
  if (terug) { L.items.push(opnieuw(x)); L.herkans.add(L.items.length - 1); }
  toonFeedback(goed, uitleg, x.id, betwistbaar && (() => { // een ander woord dat ook klopt: jij beslist, en de app onthoudt het
    r.goed = true; S.ook = { ...S.ook, [sleutelVan(x)]: [...ookGoed(x), betwistbaar.slice(0, 40)].slice(-5) };
    if (terug) { L.herkans.delete(L.items.length - 1); L.items.pop(); }
    volgend();
  }));
}

// Een zin in een andere taal kun je horen, ook als er na een antwoord al iets is voorgelezen.
const hoorKnop = (k) => (k?.uitspraak && S.data.taal && 'speechSynthesis' in window ? `<button class="hoor" type="button" data-hoor="${esc(k.id)}">${icoon.hoor}<span lang="${esc(S.data.taal.slice(0, 2))}">${esc(k.uitspraak)}</span></button>` : '');
$app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-hoor]'); if (!b) return;
  if (!spreek(kaart(b.dataset.hoor).uitspraak, S.data.taal)) b.querySelector('span').textContent = 'Er staat geen stem voor deze taal op je toestel.';
});

// Een eigen ezelsbrug: wat je zelf bedenkt, blijft beter hangen dan wat er staat. De app vraagt er pas om als een
// inzicht je blijft ontglippen; bij het inzicht zelf kan het altijd.
const KOPPIG = 2; // zo vaak ging het al mis, deze keer niet meegeteld
const brugForm = (k, vraag) => `<form class="brug" id="brug"><label for="brugtekst"><b>${vraag}</b></label><textarea id="brugtekst" class="gewoon" rows="2" maxlength="200" placeholder="Een beeld, een rijm, iemand die je kent">${esc(S.brug?.[k.id] ?? '')}</textarea><button class="knop" type="submit">Bewaar mijn ezelsbrug</button></form>`;
const brugHtml = (k) => {
  const b = S.brug?.[k.id]; if (b) return `<p class="brug"><b>Jouw ezelsbrug.</b> ${esc(b)}</p>`;
  return (S.staten[k.id]?.mis ?? 0) >= KOPPIG ? brugForm(k, 'Deze ontglipt je steeds. Waar doet hij je aan denken?') : '';
};
function bindBrug(k, na = () => { $('#brug').outerHTML = brugHtml(k); $('#door')?.focus({ preventScroll: true }); }) {
  $('#brug')?.addEventListener('submit', (e) => {
    e.preventDefault(); const t = $('#brugtekst').value.replace(/\s+/g, ' ').trim(), { [k.id]: oud, ...rest } = S.brug ?? {};
    S.brug = t ? { ...rest, [k.id]: t } : rest; bewaar(); na();
  });
}

// Een eigen bron per inzicht ("Les 3") is de plek in de cursus. Is de bron overal gelijk, dan zegt hij niets.
const lesplek = (k) => (k?.bron && kaartjes().some((y) => y.bron !== k.bron) ? k.bron : '');
function toonFeedback(goed, uitleg, id, betwist) {
  goed ? geluid.goed() : geluid.fout();
  const k = id ? kaart(id) : null;
  // Mot reageert, de docent legt uit. Mot kijkt over de rand van het blad.
  const html = `<div class="feedback ${goed ? 'goed' : 'fout'}" role="status">
    <div class="oordeel"><div><h2>${goed ? 'Goed' : 'Niet goed'}</h2>${metMot() ? `<p class="motregel">${esc(motzeg(goed ? 'goed' : 'fout'))}</p>` : ''}</div>${motBeeld(goed ? 'betrapt' : 'dief', goed ? 'schrik' : 'kauw')}</div>
    ${uitleg ? `<p>${uitleg}</p>` : ''}${hoorKnop(k)}
    ${docent() ? spreekt(`<p>${esc(zeg(docent(), goed ? 'goed' : 'fout'))}${!goed && lesplek(k) ? ` Kijk het terug in <b>${esc(lesplek(k))}</b>.` : ''}</p>`, goed ? 'goed' : 'fout') : ''}
    ${!goed && k ? `<details class="uitklap"><summary>Lees het inzicht</summary><p>${esc(k.kern)}</p>${k.bron ? `<p class="klein">Bron: ${esc(k.bron)}</p>` : ''}</details>` : ''}
    ${!goed && k ? brugHtml(k) : ''}
    <button class="knop hoofd" id="door">Door</button>
    ${betwist ? '<button class="tekstknop" id="tochgoed">Mijn woord klopt ook</button>' : ''}</div>`;
  $$('.scherm > .motzegt').forEach((m) => m.classList.add('weg')); // Mot staat nu bij de reactie
  const v = $('.les-voet'); if (v) v.outerHTML = html; else $('.scherm').insertAdjacentHTML('beforeend', html);
  leef($('.feedback')); if (!goed && k) bindBrug(k);
  $('#door').focus({ preventScroll: true });
  $('#door').onclick = volgend;
  if (S.geluid && k?.uitspraak && S.data.taal) spreek(k.uitspraak, S.data.taal);
  $('#tochgoed')?.addEventListener('click', betwist);
}

// Toetsenbord: 1 tot en met 9 kiest een antwoord, Enter gaat verder.
document.addEventListener('keydown', (e) => {
  if (!L || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
  if (/^[1-9]$/.test(e.key)) return void $$('.optie, .woord, [data-c]').filter((b) => !b.disabled)[e.key - 1]?.click();
  if (e.key === 'Enter' && !e.target.closest?.('button, a, summary')) { const k = $('#door') ?? $('#check'); if (k && !k.disabled) { e.preventDefault(); k.click(); } }
});

// ================= einde les =================
function lesKlaar() {
  const d = vandaag(), voor = S.staten;
  S.staten = verwerkLes(S.staten, L.resultaten, d);
  const dag = (S.dagen[d] ??= { lessen: 0, klaar: false });
  dag.lessen++; dag.klaar = true;
  dag.nieuw = [...new Set([...(dag.nieuw ?? []), ...L.resultaten.map((r) => r.id).filter((id) => !voor[id])])];
  if (L.bron.soort === 'eenheid') { const key = `${L.bron.slug}:${L.bron.i}`; S.eenheden[key] = Math.min(LESSEN_PER_EENHEID, (S.eenheden[key] ?? 0) + 1); }
  bewaar();
  const cijfers = cijferPerKaart(L.resultaten), ids = Object.keys(cijfers).filter(kaart);
  const mis = ids.filter((id) => cijfers[id] === 0), vast = ids.filter((id) => cijfers[id] > 0);
  const nieuw = ids.filter((id) => !voor[id]).length, p = plan(), proef = L.bron.soort === 'proef';
  const doe = [...vast, ...mis].map(kaart).find((k) => k.doe ?? k.toepassing); // van weten naar doen: één ding uit deze les
  L = null; delete S.les; bewaar();
  navigator.storage?.persist?.().catch(() => {}); // vraagt de browser om je voortgang niet zelf op te ruimen
  scherm(`${merkKlein()}
    <div class="podium">
      <h1 class="groot">${proef ? (mis.length === 0 ? 'Je bent er klaar voor.' : `Je wist er ${vast.length} van ${ids.length}.`) : mis.length === 0 ? 'Alles terug.' : vast.length === 0 ? 'Dat was een zware.' : `${vast.length} van ${ids.length} terug.`}</h1>
      <p>${nieuw ? `${telt(nieuw, 'nieuw inzicht', 'nieuwe inzichten')} erbij. ` : ''}${proef ? (mis.length ? 'Dit zijn de gaten. Ze komen morgen terug.' : 'Zonder rijtje, op een willekeurig moment. Zo gaat het straks ook.') : mis.length ? `Nog ${mis.length} weg. ${mis.length === 1 ? 'Die komt' : 'Die komen'} morgen terug.` : 'Hoe vaker je iets terughaalt, hoe langer hij wegblijft.'}</p>
      <ul class="zinnen">${[...mis, ...vast].slice(0, proef ? PROEF : 5).map((id) => `<li>${kaartZin(kaart(id), cijfers[id] === 0 ? 'knaag' : 'heel')}</li>`).join('')}</ul>
      ${doe ? `<div class="blad"><p><b>Gebruik het vandaag.</b> ${esc(doe.doe ?? doe.toepassing)}</p><button class="knop" id="ikdoe">Dat ga ik doen</button></div>` : ''}
      ${p ? `<p><b>Je doel:</b> ${doelStand(p)}. ${p.klaarVandaag && !p.gehaald ? morgen() : ''}</p>` : ''}
    </div>
    ${kopieNodig() ? `<div class="blad"><p>${IOS_BROWSER ? KWIJT : `<b>Je hebt al ${Object.keys(S.staten).length} inzichten geoefend.</b> Dat staat alleen op dit toestel. Bewaar een kopie, dan raak je het niet kwijt.`}</p><button class="knop" id="kopie">Bewaar een kopie</button><button class="tekstknop" id="geenkopie">Nu niet</button></div>` : ''}
    ${motZegt(motzeg(mis.length ? 'half' : 'klaar'), mis.length ? 'dief' : 'betrapt')}
    ${docent() ? spreekt(`<p>${esc(zeg(docent(), 'klaar'))}</p>`, 'zwaai') : ''}
    <div class="onder"><button class="knop hoofd" id="verder">Klaar</button></div>`, { klasse: 'einde' });
  geluid.klaar();
  $('#kopie')?.addEventListener('click', async (e) => { const vak = e.target.closest('.blad'); await maakKopie(); vak.innerHTML = '<p role="status">Bewaard. Terugzetten kan bij Instellingen.</p>'; });
  $('#geenkopie')?.addEventListener('click', (e) => { S.kopie = Object.keys(S.staten).length; bewaar(); e.target.closest('.blad').remove(); });
  $('#ikdoe')?.addEventListener('click', (e) => { S.belofte = { id: doe.id, dag: d }; bewaar(); e.currentTarget.outerHTML = '<p class="klein" role="status">Morgen vraag ik hoe het ging.</p>'; });
  $('#verder').onclick = () => (S.doel || S.doelGezien ? thuis() : doelVoorstel());
}

// De link van de cursusmaker: naar de training, het vervolg of een afspraak.
const merkLink = (klasse = 'knop') => (merk()?.link ? `<a class="${klasse}" href="${esc(merk().link)}" target="_blank" rel="noopener">${esc(merk().linkTekst ?? `Meer van ${merk().naam}`)}</a>` : '');

// ================= instellingen =================
function instellingen() {
  const knop = (id, label, aan) => `<div class="instelling"><span id="l-${id}">${label}</span><button class="schakel" role="switch" aria-labelledby="l-${id}" aria-checked="${aan}" id="${id}"></button></div>`;
  const rij = (label, id, tekst) => `<div class="instelling"><span>${label}</span><button class="tekstknop" id="${id}">${tekst}</button></div>`;
  scherm(`
    <div class="kop-rij">${terugKnop('Terug naar het begin')}</div>
    <h1>Instellingen</h1>
    <div class="blad">
      ${rij('Leerdoel', 'doel', plan() ? 'Bekijken' : 'Instellen')}${S.data?.mot === false ? '' : knop('motaan', 'Mot in beeld', metMot())}${knop('geluid', 'Geluid', S.geluid)}
      ${OPEN ? rij('Leerpad', 'paden', 'Wisselen of importeren') + rij('Naam, kleur en docent', 'merk', 'Aanpassen') + rij('Als bestand', 'bewaar-bestand', 'Delen of bewaren') : ''}
      ${VAULT ? rij('Inzichten', 'ververs', 'Verversen') : rij('Voortgang', 'opnieuw', 'Opnieuw beginnen')}
    </div>
    <div class="blad"><h2>Een kopie van je voortgang</h2><p>${IOS_BROWSER ? KWIJT : 'Je voortgang staat alleen op dit toestel. Bewaar een kopie voor als je van telefoon wisselt.'}</p>
      <button class="knop" id="kopie">Bewaar een kopie</button>
      <label class="knop" for="terugzet">Zet een kopie terug</label><input type="file" id="terugzet" accept=".json,application/json" class="sr"><div id="kopie-uitslag" role="status"></div></div>
    ${merkLink()}
    <p class="klein">${OPEN ? `<a href="${SITE}">Over Leer</a>. Alles staat alleen in deze browser.` : VAULT ? `Bijgewerkt op ${esc(inWoorden((S.data?.gemaakt ?? vandaag()).slice(0, 10)))} · ${kaartjes().length} inzichten` : ''}</p>`);
  $('#terug').onclick = thuis;
  $('#doel').onclick = () => (plan() ? doelScherm() : doelVoorstel());
  if ($('#motaan')) $('#motaan').onclick = () => { S.mot = !metMot(); bewaar(); instellingen(); };
  $('#kopie').onclick = maakKopie;
  $('#terugzet').onchange = async (e) => { const f = e.target.files[0]; if (f) kopieTerug(await f.text()); };
  $('#geluid').onclick = () => { S.geluid = !S.geluid; zetGeluid(S.geluid); bewaar(); instellingen(); if (S.geluid) geluid.tik(); };
  if (OPEN) {
    $('#paden').onclick = () => leerpaden();
    $('#merk').onclick = () => maker('merkScherm', instellingen);
    $('#bewaar-bestand').onclick = leerpadBestand;
  }
  if (!VAULT) {
    // Twee keer tikken in plaats van een confirm()-venster. Alleen de voortgang gaat weg, het leerpad blijft.
    $('#opnieuw').onclick = (e) => {
      if (e.target.dataset.zeker) { const { data, geluid: g, mot: m } = S; localStorage.setItem(SLEUTEL, JSON.stringify({ ...basis(), data, geluid: g, mot: m, welkom: true })); return location.reload(); }
      e.target.dataset.zeker = '1'; e.target.textContent = 'Zeker? Tik nog eens';
    };
    return;
  }
  $('#ververs').onclick = async (e) => {
    e.target.textContent = 'Bezig…';
    try { await haal(); instellingen(); } catch (err) { err.code === 401 ? login('Je wachtwoord is gewijzigd. Vul het opnieuw in.') : (e.target.textContent = 'Geen verbinding'); }
  };
}

// De kopie bevat alleen voortgang en doel: geen inhoud van de cursus en geen wachtwoord.
const KOPIE = 'leer-voortgang/1';
const maakKopie = () => { S.kopie = Object.keys(S.staten).length; bewaar(); return download(`leer-voortgang-${vandaag()}.json`, JSON.stringify({ formaat: KOPIE, titel: S.data?.titel ?? '', staten: S.staten, dagen: S.dagen, eenheden: S.eenheden, doel: S.doel ?? null, brug: S.brug, uit: S.uit, ook: S.ook, gedaan: S.gedaan })); };
// Je voortgang staat alleen op dit toestel. Na elke 25 inzichten erbij vraagt de app één keer om een kopie.
// Safari wist na een week zonder bezoek wat een site bewaart; een app op het beginscherm houdt zijn eigen opslag.
const IOS_BROWSER = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
const KWIJT = '<b>Zet dit op je beginscherm.</b> Kom je een week niet, dan kan Safari wissen wat je hier leerde. Een app op je beginscherm houdt het. Bewaar eerst een kopie, tik dan op de deel-knop en op "Zet op beginscherm", en zet de kopie daar terug bij Instellingen.';
const kopieNodig = () => (IOS_BROWSER && !S.kopie) || Object.keys(S.staten).length - (S.kopie ?? 0) >= 25;
function kopieTerug(tekst) {
  let k = null; try { k = JSON.parse(tekst); } catch { /* geen json */ }
  const uit = $('#kopie-uitslag'), st = k?.formaat === KOPIE ? heel(k) : null;
  const ids = st ? Object.keys(st.staten).filter(kaart) : [];
  if (!ids.length) { uit.innerHTML = `<p>${st ? 'Deze kopie hoort bij een andere cursus.' : 'Dit bestand is geen kopie van je voortgang.'}</p>`; return; }
  uit.innerHTML = `<p>${telt(ids.length, 'inzicht', 'inzichten')} in deze kopie. Dat vervangt wat er nu op dit toestel staat (${Object.keys(S.staten).length}).</p><button class="knop hoofd" id="kopie-ja">Ja, zet terug</button>`;
  $('#kopie-ja').onclick = () => {
    S.staten = Object.fromEntries(ids.map((id) => [id, st.staten[id]])); S.dagen = st.dagen; S.eenheden = st.eenheden;
    if (isObj(st.ook)) S.ook = st.ook;
    if (st.gedaan > 0) S.gedaan = Number(st.gedaan);
    S.uit = Object.fromEntries(Object.keys(st.uit).filter(kaart).map((id) => [id, 1]));
    S.brug = Object.fromEntries(Object.entries(st.brug).filter(([id, t]) => kaart(id) && typeof t === 'string').map(([id, t]) => [id, t.slice(0, 200)]));
    if (st.doel) { S.doel = { onderwerpen: st.doel.onderwerpen, datum: st.doel.datum, waarvoor: String(st.doel.waarvoor ?? '').slice(0, 160) }; S.doelGezien = true; }
    delete S.les; bewaar(); thuis();
  };
}

const leerpadBestand = () => download(`${slugVan(S.data.titel)}.leerpad.json`, JSON.stringify(naarLeerpad(S.data), null, 2));

// ================= leerpaden kiezen en importeren (open modus) =================
// Op een telefoon gaat een bestand via het deelmenu: een app op je beginscherm kan daar vaak niets downloaden.
async function download(naam, inhoud, type = 'application/json') {
  const f = new File([inhoud], naam, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } // zelf gesloten
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhoud], { type })); a.download = naam;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function leerpaden(melding = '') {
  const eerste = !bieb.actief;
  const mijn = bieb.paden;
  const nieuweVoorbeelden = VOORBEELDEN.filter((v) => !mijn.some((p) => p.id === v.id));
  const rij = (p) => `<li class="pad-rij ${p.id === bieb.actief ? 'actief' : ''}">
      <button class="pad-kies" data-pad="${esc(p.id)}" ${p.id === bieb.actief ? 'aria-current="true"' : ''}><b>${esc(p.titel)}</b><span class="klein">${p.id === bieb.actief ? 'Nu actief' : p.soort === 'voorbeeld' ? 'Voorbeeld' : 'Zelf geïmporteerd'}</span></button>
      ${p.soort === 'import' ? `<button class="tekstknop" data-weg="${esc(p.id)}" aria-label="${esc(p.titel)} verwijderen">Verwijderen</button>` : ''}</li>`;
  const voorbeeld = (v) => `<li><button class="pad-kies voorbeeld" data-voorbeeld="${esc(v.id)}"><b>${esc(v.titel)}</b><span class="klein">${esc(v.wat)}</span></button></li>`;
  scherm(`
    ${eerste ? `<div class="midden welkom">${mot('dief', 'sluip')}
      <h1>Mot eet wat je vergeet</h1>
      <p>Jij haalt het terug, net voordat je het kwijt bent. Probeer het:</p></div>`
      : `<div class="kop-rij">${terugKnop('Terug naar het begin')}</div><h1>Leerpaden</h1>`}
    ${melding ? `<p class="fout-tekst" role="alert">${esc(melding)}</p>` : ''}
    ${mijn.length ? `<h2 class="gids-kop">Jouw leerpaden</h2><ul class="pad-lijst">${mijn.map(rij).join('')}</ul>` : ''}
    ${nieuweVoorbeelden.length ? `<h2 class="gids-kop ${eerste ? 'sr' : ''}">Voorbeelden</h2><ul class="pad-lijst">${nieuweVoorbeelden.map(voorbeeld).join('')}</ul>` : ''}
    <h2 class="gids-kop">Je eigen leerpad</h2>
    ${leesJSON(MAAK)?.stap === 2 ? '<button class="knop hoofd" id="maak-verder">Verder met je leerpad</button>' : ''}
    <button class="pad-kies voorbeeld" id="maak"><b>Van je eigen notities</b><span class="klein">Plak een tekst of noem een onderwerp.</span></button>
    <button class="tekstknop" id="importeer">Ik heb al een leerpad-bestand</button>`,
  { klasse: eerste ? 'eerste' : '' });
  $('#terug')?.addEventListener('click', thuis);
  $('#importeer').onclick = () => importeer();
  $('#maak').onclick = () => maken();
  $('#maak-verder')?.addEventListener('click', () => maakStap2());
  $$('[data-pad]').forEach((b) => (b.onclick = () => (b.dataset.pad === bieb.actief ? thuis() : wissel(b.dataset.pad))));
  $$('[data-voorbeeld]').forEach((b) => (b.onclick = async () => {
    const v = VOORBEELDEN.find((x) => x.id === b.dataset.voorbeeld);
    b.disabled = true; b.querySelector('.klein').textContent = 'Laden…';
    try { bewaarPad({ id: v.id, data: await haalVoorbeeld(v), soort: 'voorbeeld', zaai: v.zaai }); naarBegin(v.id); }
    catch { leerpaden('Dat voorbeeld kon niet geladen worden. Controleer je verbinding en probeer het opnieuw.'); }
  }));
  $$('[data-weg]').forEach((b) => (b.onclick = () => {
    if (!b.dataset.zeker) { b.dataset.zeker = '1'; b.textContent = 'Zeker? Tik nog eens'; return; }
    const id = b.dataset.weg;
    localStorage.removeItem(padSleutel(id));
    bieb.paden = bieb.paden.filter((p) => p.id !== id);
    if (bieb.actief === id) { bieb.actief = null; bewaarBieb(); return location.reload(); }
    bewaarBieb(); leerpaden();
  }));
}

// Een nieuw leerpad begint meteen met de eerste les; uitleggen kan in die les. Ken je er al iets van, dan het startscherm.
function naarBegin(id) {
  if (!Object.keys(leesJSON(padSleutel(id))?.staten ?? {}).length) history.replaceState(history.state, '', '#les');
  location.reload();
}

// Van notities naar leerpad in drie stappen. De tussenstand blijft bewaard, want tussendoor ga je naar een
// andere app en dan gooit een telefoon deze pagina soms weg.
const MAAK = 'leer.maak';
const bewaarMaak = (m) => { try { localStorage.setItem(MAAK, JSON.stringify(m)); } catch { /* vol: dan alleen zonder tussenstand */ } };
const stapKop = (n, titel) => `<p class="soort">Stap ${n} van 3</p><h1>${titel}</h1>`;
function maken() {
  const m = { notities: '', waarvoor: '', maat: 'midden', ...leesJSON(MAAK) };
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}</div>
    ${stapKop(1, 'Wat wil je leren?')}
    <form id="mf">
      <label for="notities"><b>Plak je notities, een artikel of een hoofdstuk</b></label>
      <textarea id="notities" class="gewoon notities" rows="7" placeholder="Of noem alleen een onderwerp, zoals: Italiaans voor op reis" required>${esc(m.notities)}</textarea>
      <p id="lengte" class="klein" role="status"></p>
      <label for="waarvoor"><b>Waar ga je het voor gebruiken?</b></label>
      <input id="waarvoor" maxlength="160" autocomplete="off" placeholder="Bijvoorbeeld: een gesprek op 12 januari" value="${esc(m.waarvoor)}">
      <fieldset><legend><b>Hoeveel wil je onthouden?</b></legend><div class="woorden">${Object.entries(MATEN).map(([k, x]) => `<label class="woord kies"><input type="radio" name="maat" class="sr" value="${k}" ${m.maat === k ? 'checked' : ''}>${x.naam}: ${x.inzichten}</label>`).join('')}</div></fieldset>
      <button class="knop hoofd" type="submit">Maak de opdracht</button>
    </form>`, { klasse: 'bewerk' });
  const lees = () => ({ notities: $('#notities').value, waarvoor: $('#waarvoor').value, maat: $('[name=maat]:checked').value });
  const tel = () => {
    const n = $('#notities').value.trim().length;
    $('#lengte').textContent = n > MAX_NOTITIES ? `Dit is te lang voor één keer. Alleen de eerste ${Math.round(MAX_NOTITIES / 6000)}.000 woorden gaan mee, dus knip het liever in stukken.` : '';
    $('#mf .hoofd').disabled = n < 3;
  };
  $('#mf').oninput = () => { tel(); bewaarMaak({ ...lees(), stap: 1 }); }; tel();
  $('#mf').onsubmit = (e) => { e.preventDefault(); bewaarMaak({ ...lees(), stap: 2 }); maakStap2(); };
  $('#terug').onclick = () => leerpaden();
}
function maakStap2() {
  const m = leesJSON(MAAK); if (!m?.notities) return maken();
  const tekst = maakOpdracht(m);
  scherm(`
    <div class="kop-rij">${terugKnop('Terug naar stap 1')}</div>
    ${stapKop(2, 'Laat een AI het maken')}
    <p>Kopieer de opdracht en plak hem in de AI die je al gebruikt. Je notities zitten erin, dus kies er een waar je ze mee mag delen.</p>
    <button class="knop hoofd" id="kopieer-opdracht">Kopieer de opdracht</button>
    <div class="naar-ai"><a class="knop" href="https://claude.ai/new" target="_blank" rel="noopener">Open Claude</a><a class="knop" href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT</a></div>
    <p id="dan" role="status" hidden>Plak de opdracht in een nieuw gesprek. Kopieer het antwoord en kom hier terug.</p>
    <details class="uitklap"><summary>Bekijk de opdracht</summary><textarea id="opdracht" rows="8" readonly aria-label="De opdracht">${esc(tekst)}</textarea></details>
    <button class="knop" id="antwoord">Ik heb het antwoord</button>`);
  $('#kopieer-opdracht').onclick = async (e) => {
    const k = e.currentTarget;
    try { await navigator.clipboard.writeText(tekst); k.textContent = 'Gekopieerd'; k.classList.remove('hoofd'); $$('.naar-ai a').forEach((a) => a.classList.add('hoofd')); $('#dan').hidden = false; $('.naar-ai a').focus(); }
    catch { $('details').open = true; $('#opdracht').select(); k.textContent = 'Kopieer de tekst hieronder zelf'; }
  };
  $('#antwoord').onclick = () => importeer(true);
  $('#terug').onclick = maken;
}

function importeer(stap3 = false) {
  scherm(`
    <div class="kop-rij"><button class="ikoon-knop" id="terug" aria-label="Terug">${icoon.terug}</button></div>
    ${stap3 ? stapKop(3, 'Plak het antwoord') : '<h1>Importeer een leerpad</h1>'}
    <p>${stap3 ? 'Kopieer het hele antwoord van de AI en plak het hieronder. Tekst eromheen is geen probleem.' : 'Kies het bestand dat Claude of ChatGPT voor je gemaakt heeft, of plak het antwoord hieronder.'}</p>
    ${IOS_BROWSER ? '<p class="tip klein">Op je iPhone: zet Leer eerst op je beginscherm (deel-knop, "Zet op beginscherm") en importeer daarna in die app. Een leerpad dat je hier in Safari importeert, zie je daar mogelijk niet.</p>' : ''}
    ${stap3 ? '' : '<label class="knop" for="bestand">Kies een bestand</label>'}
    <input type="file" id="bestand" accept=".json,application/json,text/plain" class="sr" ${stap3 ? 'hidden' : ''}>
    <label class="klein" for="plak">${stap3 ? 'Het antwoord' : 'Of plak de tekst'}</label>
    <textarea id="plak" rows="6" placeholder='{ "formaat": "leer-leerpad/1", "titel": … }' spellcheck="false"></textarea>
    <button class="knop hoofd" id="controleer">Controleer</button>
    <div id="uitslag" aria-live="polite"></div>
    <p class="klein">Het leerpad blijft in deze browser. Er gaat niets naar een server.</p>`);
  $('#terug').onclick = () => (stap3 ? maakStap2() : leerpaden());
  $('#plak').onpaste = () => setTimeout(() => $('#plak') && controleer()); // plakken is genoeg, geen extra tik
  $('#bestand').onchange = async (e) => { const f = e.target.files[0]; if (f) { $('#plak').value = await f.text(); controleer(); } };
  $('#controleer').onclick = controleer;
}

function controleer() {
  const uit = $('#uitslag');
  const kopieerFouten = () => { $('#kopieer').onclick = async (e) => {
    const t = `De Leer-app keurt het leerpad af. Verbeter alleen deze punten en geef het hele bestand opnieuw:\n${fouten.map((f, i) => `${i + 1}. ${f}`).join('\n')}`;
    try { await navigator.clipboard.writeText(t); e.target.textContent = 'Gekopieerd'; } catch { e.target.textContent = 'Kopiëren lukte niet, selecteer de tekst zelf'; }
  }; };
  const { leerpad: gelezen, fouten: leesFouten, afgebroken } = leesTekst($('#plak').value);
  const { fouten, waarschuwingen } = leesFouten ? { fouten: leesFouten, waarschuwingen: [] } : controleerLeerpad(gelezen);
  const gered = fouten.length ? red(gelezen) : null;
  if (fouten.length && !gered) {
    const lijst = fouten.slice(0, 40);
    uit.innerHTML = `<div class="blad fout-vlak">
      <h2>${fouten.length === 1 ? 'Eén ding klopt nog niet' : `${fouten.length} dingen kloppen nog niet`}</h2>
      <ol class="fout-lijst">${lijst.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
      ${fouten.length > lijst.length ? `<p class="klein">En nog ${fouten.length - lijst.length}.</p>` : ''}
      <p class="klein">Plak deze melding terug in je chat en vraag om een verbeterde versie.</p>
      <button class="knop" id="kopieer">Kopieer de melding</button></div>`;
    kopieerFouten();
    return uit.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const data = naarKaartjes(gered?.leerpad ?? gelezen);
  if (gered?.weg.length === 0) fouten.length = 0; // alleen iets ingekort: niets om te melden
  const id = `eigen-${slugVan(data.titel)}`;
  const bestaat = bieb.paden.some((p) => p.id === id);
  uit.innerHTML = `<div class="blad goed-vlak">
    <h2>${esc(data.titel)}</h2>
    <p>${data.onderwerpen.length} ${data.onderwerpen.length === 1 ? 'onderwerp' : 'onderwerpen'} · ${data.kaarten.length} inzichten</p>
    ${gered?.weg.length ? `<details class="uitklap"><summary>${telt(gered.weg.length, 'inzicht paste', 'inzichten pasten')} niet en ${gered.weg.length === 1 ? 'is' : 'zijn'} weggelaten</summary><ol class="fout-lijst">${fouten.slice(0, 40).map((f) => `<li>${esc(f)}</li>`).join('')}</ol><button class="knop" id="kopieer">Kopieer dit voor de AI</button></details>` : ''}
    ${afgebroken ? '<p class="klein">Het antwoord was afgebroken; dit is wat er heel aankwam. Wil je de rest? Typ "ga verder" bij de AI en plak dat antwoord hier onder het eerste.</p>' : ''}
    ${data.docent ? `<p class="klein">Met ${esc(data.docent.naam)} als docent.</p>` : ''}
    ${data.gemaaktDoorAI ? '<p class="klein">Door AI geschreven zonder bron. De app laat dat zien op je startscherm.</p>' : ''}
    ${bestaat ? '<p class="klein">Je hebt al een leerpad met deze naam. Dit vervangt de inhoud; wat je al kende, blijft staan.</p>' : ''}
    ${waarschuwingen.length ? `<details class="uitklap"><summary>${waarschuwingen.length} opmerking${waarschuwingen.length === 1 ? '' : 'en'}</summary><ul>${waarschuwingen.map((w) => `<li class="klein">${esc(w)}</li>`).join('')}</ul></details>` : ''}
    <button class="knop hoofd" id="begin">${bestaat ? 'Vervang en ga verder' : 'Begin met dit leerpad'}</button></div>`;
  if ($('#kopieer')) kopieerFouten();
  $('#begin').onclick = () => {
    try { bewaarPad({ id, data, soort: 'import' }); localStorage.removeItem(MAAK); naarBegin(id); }
    catch { uit.insertAdjacentHTML('beforeend', '<p class="fout-tekst">De opslag van je browser is vol. Verwijder een ander leerpad en probeer het opnieuw.</p>'); }
  };
  uit.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ================= cursuslink =================
function welkomCursus() {
  const d = S.data;
  const lessen = onderwerpen().reduce((n, o) => n + o.eenheden.length * LESSEN_PER_EENHEID, 0);
  scherm(`${merk() ? `<p class="merk-regel">${merk().logo ? `<img src="${esc(merk().logo)}" alt="">` : ''}<b>${esc(merk().naam)}</b></p>` : ''}
    <div class="midden welkom">
      ${motBeeld('dief', 'sluip')}
      <h1>${esc(d.titel)}</h1>
      ${d.docent ? spreekt(`<p>${esc(zeg(d.docent, 'welkom'))}</p>`, 'zwaai') : `<p>${esc(d.beschrijving || 'Korte lessen, zodat je onthoudt wat je geleerd hebt.')}</p>`}
      <p>${metMot() ? '<b>Mot eet wat je vergeet.</b> Jij haalt het terug, in een paar minuten per dag.' : '<b>Een paar minuten per dag.</b> Dan zit het er over een paar weken nog.'}</p>
      <p class="klein">${kaartjes().length} inzichten in ${lessen} korte lessen</p>
      ${IOS_BROWSER ? '<p class="tip klein">Zet deze pagina eerst op je beginscherm (deel-knop, "Zet op beginscherm") en begin daar. Je voortgang in Safari gaat niet mee.</p>' : ''}
      <div class="welkom-knoppen"><button class="knop hoofd" id="begin-les">Begin met les 1</button><button class="tekstknop" id="kijk">Eerst rondkijken</button>${navigator.standalone ? '<button class="tekstknop" id="metkopie">Ik heb al een kopie van mijn voortgang</button>' : ''}</div>
      ${OPEN ? `<div class="blad"><h2>Zo ziet je cursist het</h2><p>Bewaar het leerpad als bestand. Een eigen link voor je cursisten regel je via <a href="https://jellespek.nl" target="_blank" rel="noopener">jellespek.nl</a>.</p><button class="knop" id="bewaar-bestand">Bewaar het leerpad</button><button class="tekstknop" id="merk">Nog iets aanpassen</button></div>` : ''}
    </div>`, { klasse: 'eerste' });
  const verder = (f) => () => { S.welkom = true; bewaar(); f(); };
  $('#begin-les').onclick = verder(() => start({ soort: 'eenheid', slug: onderwerpen()[0].slug, i: 0 }));
  $('#kijk').onclick = verder(thuis); $('#metkopie')?.addEventListener('click', verder(instellingen));
  $('#merk')?.addEventListener('click', () => maker('merkScherm', welkomCursus));
  $('#bewaar-bestand')?.addEventListener('click', leerpadBestand);
}
function geenCursus(tekst, opnieuw) {
  scherm(`<div class="midden">${mot('betrapt')}<h1>${opnieuw ? 'Geen verbinding' : 'Deze link werkt niet'}</h1><p>${tekst}</p>${opnieuw ? '<button class="knop hoofd" id="nog-eens">Probeer opnieuw</button>' : ''}</div>`);
  if (opnieuw) $('#nog-eens').onclick = () => location.reload();
}

// ================= vangnet =================
// Gaat er iets stuk, dan nooit een leeg scherm: je voortgang is er nog, en een kopie ervan is altijd te bewaren.
let stuk = false;
function vangnet() {
  if (stuk) return; stuk = true; L = null;
  $app.innerHTML = `<main class="scherm eerste"><div class="midden"><h1>Hier ging iets mis.</h1><p>Je voortgang is er nog. Open de app opnieuw; helpt dat niet, bewaar dan een kopie en stuur die mee met je vraag.</p>
    <button class="knop hoofd" id="herlaad">Open opnieuw</button><button class="knop" id="noodkopie">Bewaar een kopie</button></div></main>`;
  $('#herlaad').onclick = () => { try { delete S.les; bewaar(); } catch { /* dan zonder */ } location.reload(); };
  $('#noodkopie').onclick = () => maakKopie();
}
const eigenFout = (e) => String(e?.stack ?? '').includes(location.origin); // niet voor uitbreidingen van de browser
window.addEventListener('error', (e) => { if (eigenFout(e.error)) vangnet(); });
window.addEventListener('unhandledrejection', (e) => { if (eigenFout(e.reason) && !/fetch|load failed|abort|network/i.test(String(e.reason?.message))) vangnet(); });

// ================= start =================
// Een app op je beginscherm blijft dagen open staan. Kom je op een andere dag terug, dan hoort er iets nieuws te staan.
let dagInBeeld = vandaag();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || dagInBeeld === vandaag()) return;
  dagInBeeld = vandaag(); if (!L && $('.thuis')) thuis();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register(CURSUS !== null ? '../sw.js' : 'sw.js').catch(() => {});
(async function opstart() {
  if (OPEN) {
    if (bieb.actief && !S.data?.onderwerpen) { // lijst wijst naar een pad dat er niet meer is
      localStorage.removeItem(SLEUTEL);
      bieb.paden = bieb.paden.filter((p) => p.id !== bieb.actief); bieb.actief = null; bewaarBieb();
    }
    const naar = location.hash; if (naar) history.replaceState(history.state, '', location.pathname + location.search);
    if (naar === '#maker' && !bieb.actief) { // van de uitlegpagina: begin met het voorbeeld
      const v = VOORBEELDEN.at(-1);
      try { bewaarPad({ id: v.id, data: await haalVoorbeeld(v), soort: 'voorbeeld' }); history.replaceState(null, '', '#maker'); return location.reload(); } catch { /* dan de gewone start */ }
    }
    if (bieb.actief && naar === '#les' && !Object.keys(S.staten).length && volgendeLes()) return start({ soort: 'eenheid', slug: volgendeLes().slug, i: volgendeLes().i });
    if (bieb.actief && naar === '#cursist') return welkomCursus();
    if (bieb.actief && naar === '#maker') return maker('merkScherm', thuis);
    if (!bieb.actief) return leesJSON(MAAK)?.stap === 2 ? maakStap2() : leerpaden();
    thuis();
    return haal().then(() => { if (!L && $('.thuis')) thuis(); }).catch(() => {});
  }
  if (CURSUS !== null) {
    const weg = () => geenCursus('Controleer of je de hele link hebt, of vraag een nieuwe aan je docent.');
    if (!CURSUS) return weg();
    const eerst = !S.data?.onderwerpen;
    if (!eerst) S.welkom ? thuis() : welkomCursus();
    try { await haal(); }
    catch (e) { if (e.code === 404) { L = null; return weg(); } return eerst ? geenCursus('De cursus kon niet geladen worden.', true) : undefined; }
    if (eerst) return S.welkom ? thuis() : welkomCursus();
    if (!L && $('.thuis')) thuis();
    return;
  }
  if (!S.pw) return login();
  if (!S.data?.onderwerpen) { $app.innerHTML = '<p class="laden">Je inzichten worden opgehaald…</p>'; try { await haal(); } catch (e) { return e.code === 401 ? login('Vul je wachtwoord opnieuw in.') : login('Geen verbinding. Probeer het zo opnieuw.'); } }
  thuis();
  haal().then(() => { if (!L && $('.thuis')) thuis(); }).catch((e) => e.code === 401 && login('Je wachtwoord is gewijzigd. Vul het opnieuw in.'));
})();
