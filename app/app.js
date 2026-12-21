import { verwerkLes, streak, dagString, niveau, naarVolgend, NIVEAUNAMEN, lesXP, DAGDOEL } from './srs.js';
import { bouwLes, bouwHerhaling, LESSEN_PER_EENHEID, schud } from './les.js';
import { vlam, icoon } from './figuur.js';
import { bouwwerk, stand, stenenVan, tint, MAX_STENEN } from './bouwwerk.js';
import { borstbeeld, zeg } from './docent.js';
import { leef } from './leven.js';
import { merkStijl } from './merk.js';
import { geluid, zetGeluid } from './geluid.js';
import { zaaiDemo } from './demo.js';
import { controleerLeerpad, leesTekst, naarKaartjes, naarLeerpad, slugVan } from './leerpad.js';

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
  { id: 'italiaans-voor-op-reis', bestand: 'voorbeelden/italiaans-voor-op-reis.json', titel: 'Italiaans voor op reis', wat: 'Groeten, bestellen, de weg vragen en rondkomen. Begin bij nul.' },
  { id: 'slim-werken-met-ai', bestand: 'voorbeelden/slim-werken-met-ai.json', titel: 'Slim werken met AI', wat: 'Met al een paar dagen voortgang, zodat je ziet hoe het bouwwerk groeit.', zaai: true },
];
const basis = () => ({ pw: '', data: null, staten: {}, dagen: {}, eenheden: {}, xp: 0, dagdoel: DAGDOEL, geluid: true, langste: 0 });
function laad() {
  if (!VAULT) return (SLEUTEL && leesJSON(SLEUTEL)) || basis();
  const v2 = leesJSON(SLEUTEL);
  if (v2) return v2;
  const v1 = leesJSON('leer.v1'); // eerste versie: wachtwoord, herhaalstanden en dagen meenemen
  if (!v1) return basis();
  const dagen = {};
  for (const [d, v] of Object.entries(v1.dagen ?? {})) dagen[d] = { xp: 0, lessen: v.klaar ? 1 : 0, klaar: !!v.klaar };
  return { ...basis(), pw: v1.pw ?? '', staten: v1.staten ?? {}, dagen };
}
const S = laad();
S.langste = Math.max(S.langste ?? 0, streak(S.dagen, dagString()));
const bewaar = () => { if (SLEUTEL) localStorage.setItem(SLEUTEL, JSON.stringify(S)); };
bewaar();
zetGeluid(S.geluid);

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
const wissel = (id) => { bieb.actief = id; bewaarBieb(); location.reload(); };

const VOOR_JOU = !VAULT ? 'In de praktijk.' : 'Voor jou.';
const kaartjes = () => S.data?.kaarten ?? [];
const kaart = (id) => kaartjes().find((k) => k.id === id);
const onderwerpen = () => (S.data?.onderwerpen ?? []).filter((o) => o.eenheden.length);
const idsVan = (o) => o.eenheden.flat();
const vandaag = () => dagString();
const vandaagXP = () => S.dagen[vandaag()]?.xp ?? 0;
const teHerhalen = () => kaartjes().filter((k) => k.oef && S.staten[k.id] && S.staten[k.id].due <= vandaag());
const docent = () => S.data?.docent ?? null;
const merk = () => S.data?.merk ?? null;
const eenheidKlaar = (o, i) => (S.eenheden[`${o.slug}:${i}`] ?? 0) >= LESSEN_PER_EENHEID;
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
let tab = 'tuin';
let merkNu = null;
function zetMerk() {
  if (CURSUS !== null && S.data) { document.title = S.data.titel; document.querySelector('meta[name="apple-mobile-web-app-title"]').content = merk()?.naam ?? S.data.titel; }
  const kleur = merk()?.kleur ?? '';
  if (kleur === merkNu) return;
  merkNu = kleur;
  let st = document.getElementById('merk');
  if (!st) { st = document.createElement('style'); st.id = 'merk'; document.head.append(st); }
  st.textContent = kleur ? merkStijl(kleur) : '';
}
const merkRegel = () => (merk() ? `<p class="merk-regel">${merk().logo ? `<img src="${esc(merk().logo)}" alt="">` : ''}<b>${esc(merk().naam)}</b></p>` : '');
function scherm(html, { tabs = false, klasse = '' } = {}) {
  zetMerk();
  if (klasse !== 'feest') document.querySelector('.confetti')?.remove();
  $app.innerHTML = `<section class="scherm ${tabs ? 'met-tabs' : ''} ${klasse}">${html}</section>${tabs ? `
    <nav class="tabs" aria-label="Hoofdmenu">
      <button data-tab="tuin" ${tab === 'tuin' ? 'aria-current="page"' : ''}>${icoon.bouw}Bouwen</button>
      <button data-tab="profiel" ${tab === 'profiel' ? 'aria-current="page"' : ''}>${icoon.profiel}Profiel</button>
    </nav>` : ''}`;
  $$('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; tab === 'tuin' ? tuin() : profiel(); }));
  leef($app);
  window.scrollTo(0, 0);
}
const sterren = (n) => `<span class="sterren" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => icoon.ster.replace('<svg', `<svg class="${i <= n ? 'aan' : ''}"`)).join('')}</span>`;
const balk = (fractie, kl = '') => `<div class="balk ${kl}" role="presentation"><i style="width:${Math.round(Math.max(0, Math.min(1, fractie)) * 100)}%"></i></div>`;

// ================= inloggen =================
function login(melding = '') {
  scherm(`<div class="midden">${voorbeeldBouw()}<h1>Leer</h1>
    <p class="klein">Vul je wachtwoord in om je kaartjes op te halen.</p>
    <form id="f" style="width:100%;display:grid;gap:.8rem">
      <input id="pw" type="password" autocomplete="current-password" placeholder="Wachtwoord" aria-label="Wachtwoord" required>
      <button class="knop hoofd" type="submit">Ophalen</button>
      <p class="fout-tekst" role="alert">${esc(melding)}</p>
    </form></div>`);
  $('#f').onsubmit = async (e) => {
    e.preventDefault(); S.pw = $('#pw').value;
    try { await haal(); tuin(); } catch (err) { S.pw = ''; bewaar(); login(err.code === 401 ? 'Dat wachtwoord klopt niet.' : 'Geen verbinding. Probeer het zo opnieuw.'); }
  };
}

// ================= tuin =================
function zin() {
  const rest = S.dagdoel - vandaagXP(), h = teHerhalen().length;
  if (rest > 0 && vandaagXP() === 0) return `Nog niks gedaan vandaag. Eén les is genoeg voor je reeks.`;
  if (h > 0) return `${h} ${h === 1 ? 'inzicht wil' : 'inzichten willen'} herhaald worden. Dan blijft het hangen.`;
  if (rest > 0) return `Nog ${rest} XP tot je dagdoel.`;
  return `Dagdoel gehaald. Alles wat je nu nog doet is extra.`;
}

// De docent met een tekstballon. `inhoud` is al veilige HTML.
const spreekt = (inhoud, stemming = 'rust', kop = `<small>${esc(docent().naam)}${docent().rol ? `, ${esc(docent().rol)}` : ''}</small>`) => `<div class="docent">${borstbeeld(docent(), stemming)}
  <div class="zegt">${kop}${inhoud}</div></div>`;
// De kop van een oefening: met docent stelt die de vraag, anders staat hij los in het scherm.
const vraagKop = (soort, opdracht = '') => {
  const p = `<p class="soort">${soort}</p>${opdracht ? `<p class="opdracht">${esc(opdracht)}</p>` : ''}`;
  return docent() ? spreekt(p) : p;
};

// Stenen van een groep inzichten samen.
const stenen = (ids) => ids.reduce((n, id) => n + stenenVan(S.staten[id]), 0);
let bewaarStand = 0;

// De eerstvolgende les: de eerste open eenheid die nog niet af is, bij voorkeur in een onderwerp waar je al bezig bent.
function volgendeLes() {
  const open = onderwerpen().map((o) => ({ o, i: o.eenheden.findIndex((_, i) => !eenheidKlaar(o, i)) })).filter((x) => x.i >= 0);
  const x = open.find(({ o }) => o.eenheden.some((_, i) => S.eenheden[`${o.slug}:${i}`])) ?? open[0];
  return x && { slug: x.o.slug, naam: x.o.naam, i: x.i, nr: x.i * LESSEN_PER_EENHEID + (S.eenheden[`${x.o.slug}:${x.i}`] ?? 0) + 1 };
}

function tuin() {
  tab = 'tuin';
  const reeks = streak(S.dagen, vandaag()), vandaagKlaar = !!S.dagen[vandaag()]?.klaar;
  const h = teHerhalen().length, v = h ? null : volgendeLes();
  const os = onderwerpen();
  const alle = os.flatMap(idsVan);
  // Wat er sinds het vorige bezoek bij kwam, valt erin. De eerste keer valt alles erin.
  const werk = bouwwerk({ groepen: os.map((o) => ({ slug: o.slug, naam: o.naam, ids: idsVan(o) })), staten: S.staten, vandaag: vandaag(), vorig: S.stenen ?? {} });
  scherm(`
    ${merkRegel()}
    ${CURSUS !== null ? `<p class="klein"><b>${esc(S.data?.titel)}</b></p>` : ''}
    ${OPEN ? `<button class="pad-knop" id="paden" aria-label="Leerpad: ${esc(S.data?.titel)}. Wissel van leerpad">${esc(S.data?.titel)}${icoon.terug}</button>` : ''}
    <div class="kop-rij">
      <h1>Je bouwwerk</h1>
      <span class="teller ${vandaagKlaar ? 'aan' : ''}" aria-label="${reeks} dagen op rij">${vlam(vandaagKlaar)}${reeks}</span>
    </div>
    <div class="bouwveld">
      ${werk.svg}
      <p class="stand"><b>${werk.totaal}</b><span>van ${werk.max} stenen vrijgespeeld</span></p>
      ${docent() ? `<div class="docent los">${borstbeeld(docent(), 'zwaai')}<p class="coach" aria-live="polite">${esc(zin())}</p></div>` : `<p class="coach" aria-live="polite">${esc(zin())}</p>`}
    </div>
    ${h ? `<button class="herhaal" id="herhaal">${icoon.herhaal}<span><b>Zet ${h} ${h === 1 ? 'steen' : 'stenen'} vast</b><span class="klein">${h} ${h === 1 ? 'inzicht is' : 'inzichten zijn'} aan de beurt</span></span></button>` : ''}
    ${v ? `<button class="herhaal" id="volgende">${icoon.ster}<span><b>Start les ${v.nr}</b><span class="klein">${esc(v.naam)}</span></span></button>` : ''}
    <div class="dagdoel">
      <div class="kop-rij"><span class="klein"><b>Dagdoel</b></span><span class="klein">${Math.min(vandaagXP(), S.dagdoel)} / ${S.dagdoel} XP</span></div>
      ${balk(vandaagXP() / S.dagdoel, '')}
    </div>
    <ul class="bedden" aria-label="Onderwerpen">
      ${os.map((o, oi) => {
        const ids = idsVan(o), n = niveau(ids, S.staten), af = o.eenheden.filter((_, i) => eenheidKlaar(o, i)).length;
        return `<li><button class="bed" data-o="${o.slug}" style="--tint:${tint(oi)}">
          <span class="vak" aria-hidden="true">${n}</span>
          <span><h3>${esc(o.naam)}</h3><p class="niveau">${NIVEAUNAMEN[n]}<span class="sr"> niveau ${n} van 5</span> · ${stenen(ids)} van ${ids.length * MAX_STENEN} stenen · ${af}/${o.eenheden.length} eenheden</p>${balk(n >= 5 ? 1 : naarVolgend(ids, S.staten), '')}</span>
          <span class="pijl">${icoon.terug}</span></button></li>`;
      }).join('')}
    </ul>
    ${OPEN ? `${S.data?.gemaaktDoorAI ? `<p class="ai-regel klein">${icoon.ster}<span>Dit leerpad is door AI geschreven zonder bron. Klopt iets niet, controleer het dan ergens anders.</span></p>` : ''}
      <p class="demo-regel klein">${kaartjes().length} inzichten · <button class="tekstknop" id="paden2">Ander leerpad of zelf importeren</button></p>`
      : CURSUS !== null ? '' : `<p class="klein">${kaartjes().length} inzichten · bijgewerkt ${esc((S.data?.gemaakt ?? '').slice(0, 10))}</p>`}`, { tabs: true });
  if (werk.nieuw) geluid.tik();
  // Pas na de val onthouden, zodat een nieuwe weergave (na het ophalen) de val niet afbreekt.
  clearTimeout(bewaarStand);
  bewaarStand = setTimeout(() => { S.stenen = stand(alle, S.staten); bewaar(); }, 2500);
  $$('#paden, #paden2').forEach((b) => (b.onclick = () => leerpaden()));
  $$('.bed').forEach((b) => (b.onclick = () => onderwerp(b.dataset.o)));
  $('#herhaal')?.addEventListener('click', () => start({ soort: 'herhaling' }));
  $('#volgende')?.addEventListener('click', () => start({ soort: 'eenheid', slug: v.slug, i: v.i }));
}

// ================= onderwerp =================
function onderwerp(slug, weergave = 'pad') {
  const o = onderwerpen().find((x) => x.slug === slug);
  if (!o) return tuin();
  const ids = idsVan(o), n = niveau(ids, S.staten);
  let huidig = null;
  o.eenheden.forEach((_, i) => { if (huidig === null && eenheidOpen(o, i) && !eenheidKlaar(o, i)) huidig = i; });

  const pad = o.eenheden.map((e, i) => {
    const open = eenheidOpen(o, i), gedaan = S.eenheden[`${o.slug}:${i}`] ?? 0;
    const titels = e.map((id) => kaart(id)?.titel.split(/,| — /)[0]).filter(Boolean);
    return `<div class="eenheid">
      <div class="eenheid-kop ${open ? '' : 'dicht'}"><h3>Eenheid ${i + 1}</h3><small>${e.length} inzichten</small></div>
      <p class="klein">${esc(titels.join(' · '))}</p>
      <div class="stenen">${Array.from({ length: LESSEN_PER_EENHEID }, (_, s) => {
        const af = s < gedaan, nu = open && s === gedaan && i === huidig;
        const kl = af ? 'af' : nu ? 'nu' : open && eenheidKlaar(o, i) ? 'af' : open ? '' : 'dicht';
        const offset = [0, 3.2, -3.2][s];
        return `<div class="steen-rij" style="transform:translateX(${offset}rem)">
          ${nu ? '<span class="start-label">Start</span>' : ''}
          <button class="steen ${kl}" data-e="${i}" ${open ? '' : 'disabled'} aria-label="Eenheid ${i + 1}, les ${s + 1}${af ? ', gedaan' : nu ? ', volgende les' : open ? '' : ', nog op slot'}">${af || (open && eenheidKlaar(o, i)) ? icoon.vink : open ? icoon.ster : icoon.slot}</button>
        </div>`;
      }).join('')}</div>
      ${eenheidKlaar(o, i) ? `<button class="tekstknop" data-e="${i}">Eenheid ${i + 1} nog eens oefenen</button>` : ''}
    </div>`;
  }).join('');

  const gids = `
    ${o.intro ? `<p>${esc(o.intro)}</p>` : ''}
    ${o.kern.length ? `<h2 class="gids-kop">De kern</h2><ul class="gids">${o.kern.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>` : ''}
    <h2 class="gids-kop">Inzichten in dit onderwerp</h2>
    <ul class="leerpunt-lijst">${ids.map((id) => {
      const k = kaart(id), st = S.staten[id], kl = !st ? '' : st.interval >= 7 ? 'v' : 'l';
      return k ? `<li><button data-k="${esc(id)}"><span class="punt ${kl}"></span><span>${esc(k.titel)}</span></button></li>` : '';
    }).join('')}</ul>`;

  scherm(`
    <div class="kop-rij"><button class="ikoon-knop" id="terug" aria-label="Terug naar je bouwwerk">${icoon.terug}</button><span class="klein">${NIVEAUNAMEN[n]}${sterren(n)}</span></div>
    <div class="onderwerp-kop"><h1>${esc(o.naam)}</h1>${balk(n >= 5 ? 1 : naarVolgend(ids, S.staten), 'groen')}
      <p class="klein">${n >= 5 ? 'Gemasterd. Herhalen houdt het zo.' : `Op weg naar ${NIVEAUNAMEN[n + 1].toLowerCase()}`}</p></div>
    <div class="wissel" role="group" aria-label="Weergave">
      <button data-w="pad" aria-pressed="${weergave === 'pad'}">Leerpad</button><button data-w="lees" aria-pressed="${weergave === 'lees'}">Lezen</button>
    </div>
    ${weergave === 'pad' ? `<div class="pad">${pad}</div>` : gids}`, { tabs: true });
  $('#terug').onclick = tuin;
  $$('[data-w]').forEach((b) => (b.onclick = () => onderwerp(slug, b.dataset.w)));
  $$('[data-e]').forEach((b) => (b.onclick = () => start({ soort: 'eenheid', slug, i: Number(b.dataset.e) })));
  $$('[data-k]').forEach((b) => (b.onclick = () => inzicht(b.dataset.k, slug)));
}

function inzicht(id, slug) {
  const k = kaart(id); if (!k) return;
  const st = S.staten[id];
  scherm(`
    <div class="kop-rij"><button class="ikoon-knop" id="terug" aria-label="Terug">${icoon.terug}</button><span class="klein">${st ? `Volgende herhaling ${esc(st.due)}` : 'Nog niet geoefend'}</span></div>
    <h1>${esc(k.titel)}</h1>
    <div class="tekst-vlak lees-antwoord"><p><b>Kern.</b> ${esc(k.kern)}</p>${k.toepassing ? `<p><b>${VOOR_JOU}</b> ${esc(k.toepassing)}</p>` : ''}</div>
    <p><b>Overhoorvraag.</b> ${esc(k.vraag)}</p>
    <p class="klein">${k.bron ? `Bron: ${esc(k.bron)}` : ''}${k.pad ? `<br>In je vault: ${esc(k.pad)}` : ''}</p>`, { tabs: true });
  $('#terug').onclick = () => onderwerp(slug, 'lees');
}

// ================= les =================
let L = null;
const rng = Math.random;

function start(bron) {
  let items;
  if (bron.soort === 'herhaling') items = bouwHerhaling(kaartjes(), S.staten, vandaag(), rng);
  else {
    const o = onderwerpen().find((x) => x.slug === bron.slug);
    items = bouwLes(o.eenheden[bron.i].map(kaart).filter(Boolean), idsVan(o).map(kaart).filter(Boolean), S.staten, rng);
  }
  if (!items.length) return tuin();
  L = { bron, items, i: 0, resultaten: [], herkans: new Set(), combo: 0, maxCombo: 0, start: Date.now(), streakVoor: streak(S.dagen, vandaag()) };
  toonItem();
}

function lesKop() {
  const vraagItems = L.items.filter((x) => x.type !== 'nieuw').length;
  const gedaan = L.items.slice(0, L.i).filter((x) => x.type !== 'nieuw').length;
  return `<div class="les-kop"><button class="ikoon-knop" id="stop" aria-label="Les stoppen">${icoon.sluit}</button>
    ${balk(gedaan / Math.max(1, vraagItems))}<span class="combo ${L.combo >= 3 ? 'aan' : ''}" aria-live="polite">${L.combo >= 3 ? `${L.combo} op rij` : ''}</span></div>`;
}

function toonItem() {
  if (L.i >= L.items.length) return feest();
  const x = L.items[L.i];
  const r = { nieuw: rNieuw, meerkeuze: rKeuze, situatie: rKeuze, stelling: rStelling, invullen: rInvullen, koppel: rKoppel, open: rOpen }[x.type];
  scherm(lesKop() + r(x), { klasse: 'les' });
  $('#stop').onclick = () => { L = null; tuin(); };
  bind[x.type]?.(x);
}

const voet = (label = 'Controleer', uit = true) => `<div class="les-voet"><button class="knop hoofd" id="check" ${uit ? 'disabled' : ''}>${label}</button></div>`;

function rNieuw(x) {
  return `<p class="soort nieuw">${icoon.ster.replace('<svg', '<svg style="width:1.1rem;height:1.1rem"')}Nieuw inzicht</p>
    <div class="nieuw-kaart">
      <h1>${esc(x.titel)}</h1>
      ${docent() ? spreekt(`<p class="kort">${esc(x.kort)}</p>`) : `<p class="kort">${esc(x.kort)}</p>`}
      <div class="tekst-vlak lees-antwoord"><p>${esc(x.kern)}</p></div>
      ${x.toepassing ? `<details class="uitklap"><summary>${!VAULT ? 'In de praktijk' : 'Wat dit voor jou betekent'}</summary><p>${esc(x.toepassing)}</p></details>` : ''}
      ${x.bron ? `<p class="klein">Bron: ${esc(x.bron)}</p>` : ''}
    </div>${voet('Begrepen', false)}`;
}
function rKeuze(x) {
  const kop = x.type === 'situatie'
    ? `${vraagKop('Welk inzicht past hier?')}<div class="tekst-vlak"><p>${esc(x.situatie)}</p></div>`
    : vraagKop('Kies het goede antwoord', x.vraag);
  return `${kop}<div class="opties">${x.opties.map((o, i) => `<button class="optie" data-i="${i}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>${voet()}`;
}
function rStelling(x) {
  return `${vraagKop('Waar of niet waar?', x.tekst)}
    <div class="opties twee"><button class="optie" data-i="1" aria-pressed="false">Waar</button><button class="optie" data-i="0" aria-pressed="false">Niet waar</button></div>${voet()}`;
}
function rInvullen(x) {
  const [voor, na] = x.zin.split('___');
  return `${vraagKop('Vul het ontbrekende woord in')}
    <p class="invul-zin">${esc(voor)}<button class="gat" id="gat" aria-label="Leeg vak">&nbsp;</button>${esc(na)}</p>
    <div class="woorden">${x.keuzes.map((w, i) => `<button class="woord" data-i="${i}" aria-pressed="false">${esc(w)}</button>`).join('')}</div>${voet()}`;
}
function rKoppel(x) {
  return `${vraagKop('Koppel elk inzicht aan wat het betekent')}
    <div class="koppel"><div class="kolom links">${x.links.map((p) => `<button class="optie" data-kant="l" data-id="${esc(p.id)}" aria-pressed="false">${esc(p.tekst)}</button>`).join('')}</div>
    <div class="kolom">${x.rechts.map((p) => `<button class="optie" data-kant="r" data-id="${esc(p.id)}" aria-pressed="false">${esc(p.tekst)}</button>`).join('')}</div></div>`;
}
function rOpen(x) {
  return `${vraagKop('Zeg het eerst hardop of in je hoofd', x.vraag)}
    <div id="antwoord"></div>${voet('Toon antwoord', false)}`;
}

let keuze = null;
const bind = {
  nieuw() { $('#check').onclick = () => { geluid.tik(); L.i++; toonItem(); }; },
  meerkeuze: kiesbaar, situatie: kiesbaar, stelling: kiesbaar,
  invullen(x) {
    keuze = null;
    const gat = $('#gat');
    $$('.woord').forEach((w) => (w.onclick = () => {
      $$('.woord').forEach((v) => v.setAttribute('aria-pressed', 'false'));
      w.setAttribute('aria-pressed', 'true'); keuze = Number(w.dataset.i);
      gat.textContent = x.keuzes[keuze]; gat.setAttribute('aria-label', 'Ingevuld: ' + x.keuzes[keuze]);
      $('#check').disabled = false; geluid.tik();
    }));
    gat.onclick = () => { keuze = null; gat.innerHTML = '&nbsp;'; $$('.woord').forEach((v) => v.setAttribute('aria-pressed', 'false')); $('#check').disabled = true; };
    $('#check').onclick = () => {
      const goed = x.keuzes[keuze] === x.antwoord;
      gat.classList.add(goed ? 'goed' : 'fout'); $$('.woord').forEach((w) => (w.disabled = true)); gat.disabled = true;
      oordeel(x, goed, goed ? '' : `Het juiste woord: <b>${esc(x.antwoord)}</b>`);
    };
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
        if (klaar === x.links.length) {
          for (const id of x.ids) L.resultaten.push({ id, type: 'koppel', goed: !mis.has(id), poging: 1 });
          const perfect = mis.size === 0;
          L.combo = perfect ? L.combo + 1 : 0; L.maxCombo = Math.max(L.maxCombo, L.combo);
          toonFeedback(perfect, perfect ? '' : 'Bijna. Die paren komen later terug.', null);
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
      $('#antwoord').innerHTML = `<div class="tekst-vlak lees-antwoord"><p><b>Kern.</b> ${esc(x.kern)}</p>${x.toepassing ? `<p><b>${VOOR_JOU}</b> ${esc(x.toepassing)}</p>` : ''}</div>`;
      $('.les-voet').innerHTML = `<p class="klein" style="text-align:center;margin-bottom:.5rem">Wist je het?</p>
        <div class="drie"><button class="knop rood" data-c="0">Nee</button><button class="knop" data-c="1">Half</button><button class="knop groen" data-c="2">Ja</button></div>`;
      $$('[data-c]').forEach((b) => (b.onclick = () => {
        const c = Number(b.dataset.c);
        L.resultaten.push({ id: x.id, type: 'open', cijfer: c, goed: c > 0, poging: 1 });
        c > 0 ? geluid.goed() : geluid.fout();
        L.combo = c === 2 ? L.combo + 1 : 0; L.maxCombo = Math.max(L.maxCombo, L.combo);
        L.i++; toonItem();
      }));
    };
  },
};

function kiesbaar(x) {
  keuze = null;
  $$('.optie').forEach((b) => (b.onclick = () => {
    $$('.optie').forEach((v) => v.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true'); keuze = Number(b.dataset.i); $('#check').disabled = false; geluid.tik();
  }));
  $('#check').onclick = () => {
    let goed, juistKnop;
    if (x.type === 'stelling') { goed = (keuze === 1) === x.waar; juistKnop = $(`.optie[data-i="${x.waar ? 1 : 0}"]`); }
    else { goed = keuze === x.juist; juistKnop = $(`.optie[data-i="${x.juist}"]`); }
    const gekozen = $(`.optie[aria-pressed="true"]`);
    $$('.optie').forEach((b) => (b.disabled = true));
    gekozen.setAttribute('aria-pressed', 'false');
    gekozen.classList.add(goed ? 'goed' : 'fout'); juistKnop.classList.add('goed');
    const juist = x.type === 'stelling' ? (x.waar ? 'Waar' : 'Niet waar') : x.opties[x.juist];
    oordeel(x, goed, goed ? esc(x.uitleg ?? '') : `Juist: <b>${esc(juist)}</b>${x.uitleg ? `<br>${esc(x.uitleg)}` : ''}`);
  };
}

function oordeel(x, goed, uitleg) {
  const poging = L.herkans.has(L.i) ? 2 : 1;
  L.resultaten.push({ id: x.id, type: x.type, goed, poging });
  L.combo = goed ? L.combo + 1 : 0; L.maxCombo = Math.max(L.maxCombo, L.combo);
  if (!goed && poging === 1) { L.items.push(x); L.herkans.add(L.items.length - 1); }
  toonFeedback(goed, uitleg, x.id);
}

// Een eigen bron per inzicht ("Les 3") is de plek in de cursus. Is de bron overal gelijk, dan zegt hij niets.
const lesplek = (k) => (k?.bron && kaartjes().some((y) => y.bron !== k.bron) ? k.bron : '');
const LOF = ['Goed zo', 'Klopt', 'Precies', 'Sterk', 'Helemaal goed'];
function toonFeedback(goed, uitleg, id) {
  goed ? geluid.goed() : geluid.fout();
  const k = id ? kaart(id) : null;
  const kop = (t) => `<h2>${goed ? icoon.vink : icoon.sluit}${t}</h2>`;
  const html = `<div class="feedback ${goed ? 'goed' : 'fout'}" role="status">
    ${docent() ? spreekt(`<p>${esc(zeg(docent(), goed ? 'goed' : 'fout'))}${!goed && lesplek(k) ? ` Kijk het terug in <b>${esc(lesplek(k))}</b>.` : ''}</p>`, goed ? 'goed' : 'fout', kop(goed ? 'Goed' : 'Niet goed')) : kop(goed ? LOF[Math.floor(Math.random() * LOF.length)] : 'Nog niet')}
    ${uitleg ? `<p>${uitleg}</p>` : ''}
    ${!goed && k ? `<details class="uitklap"><summary>Lees het inzicht: ${esc(k.titel.split(/,| — /)[0])}</summary><p>${esc(k.kern)}</p>${k.bron ? `<p class="bronregel">Bron: ${esc(k.bron)}</p>` : ''}</details>` : ''}
    ${!goed && id ? '<p class="bronregel">Deze vraag komt aan het eind nog een keer.</p>' : ''}
    <button class="knop ${goed ? 'groen' : 'rood'}" id="door">Door</button></div>`;
  const v = $('.les-voet'); if (v) v.outerHTML = html; else $('.scherm').insertAdjacentHTML('beforeend', html);
  if (docent()) { // de docent verhuist van de vraag naar de reactie, zodat er steeds één in beeld is
    $$('.scherm > .docent, .nieuw-kaart > .docent').forEach((d) => d.classList.add('weg'));
    leef($('.feedback'));
  }
  const c = $('.combo'); if (c) { c.className = `combo ${L.combo >= 3 ? 'aan' : ''}`; c.textContent = L.combo >= 3 ? `${L.combo} op rij` : ''; }
  $('#door').focus({ preventScroll: true });
  $('#door').onclick = () => { L.i++; toonItem(); };
}

// ================= einde les =================
function feest() {
  const d = vandaag();
  const xp = lesXP(L.resultaten);
  const lesIds = [...new Set(L.resultaten.map((r) => r.id).filter(Boolean))];
  const voor = stenen(lesIds), voorStand = stand(lesIds, S.staten);
  S.staten = verwerkLes(S.staten, L.resultaten, d);
  const erbij = stenen(lesIds) - voor;
  const dag = (S.dagen[d] ??= { xp: 0, lessen: 0, klaar: false });
  const doelVoor = dag.xp >= S.dagdoel;
  dag.xp += xp.totaal; dag.lessen++; dag.klaar = true;
  S.xp += xp.totaal;
  if (L.bron.soort === 'eenheid') { const key = `${L.bron.slug}:${L.bron.i}`; S.eenheden[key] = Math.min(LESSEN_PER_EENHEID, (S.eenheden[key] ?? 0) + 1); }
  const reeks = streak(S.dagen, d); S.langste = Math.max(S.langste, reeks);
  bewaar();
  const eerste = L.resultaten.filter((r) => r.poging === 1 && r.type !== 'open');
  const score = eerste.length ? Math.round((eerste.filter((r) => r.goed).length / eerste.length) * 100) : 100;
  const sec = Math.round((Date.now() - L.start) / 1000);
  const doelNu = !doelVoor && dag.xp >= S.dagdoel, streakOp = reeks > L.streakVoor;
  const bron = L.bron; L = null;
  scherm(`
    ${lesIds.length ? bouwwerk({ groepen: [{ slug: 'les', naam: 'Deze les', ids: lesIds }], staten: S.staten, vorig: voorStand }).svg.replace('class="bouwwerk"', 'class="bouwwerk les-bouw"') : ''}
    <h1>${xp.perfect ? 'Foutloos' : 'Les klaar'}</h1>
    ${erbij > 0 && !docent() ? `<p><b>+${erbij} ${erbij === 1 ? 'steen' : 'stenen'} vrijgespeeld.</b> Ze vallen zo op je bouwwerk.</p>` : ''}
    <div class="uitslag">
      <div><small>XP</small><b>+${xp.totaal}</b></div>
      <div><small>SCORE</small><b>${score}%</b></div>
      <div><small>TIJD</small><b>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</b></div>
    </div>
    ${docent() ? spreekt(`<p>${erbij > 0 ? `<b>+${erbij} ${erbij === 1 ? 'steen' : 'stenen'}.</b> ` : ''}${esc(zeg(docent(), 'klaar'))}</p>`, 'zwaai') : ''}
    ${streakOp ? `<p class="streak-plus">${vlam(true)}${reeks} ${reeks === 1 ? 'dag' : 'dagen'} op rij</p>` : ''}
    ${doelNu ? '<p><b>Dagdoel gehaald.</b></p>' : `<p class="klein">${Math.min(dag.xp, S.dagdoel)} / ${S.dagdoel} XP vandaag</p>`}
    <div style="width:100%;margin-top:auto;display:grid;gap:.5rem">
      <button class="knop hoofd" id="verder">Door</button>
    </div>`, { klasse: 'feest' });
  geluid.klaar(); confetti(xp.perfect ? 90 : 50);
  $('#verder').onclick = () => (bron.soort === 'eenheid' ? onderwerp(bron.slug) : tuin());
}

function confetti(n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const kleuren = ['var(--merk)', 'color-mix(in srgb, var(--merk) 55%, #fff)', 'color-mix(in srgb, var(--merk) 70%, #1b1b1f)', 'var(--inkt)', 'var(--plaat-rechts)'];
  const laag = document.createElement('div'); laag.className = 'confetti'; laag.setAttribute('aria-hidden', 'true');
  laag.innerHTML = Array.from({ length: n }, () => `<i style="left:${Math.random() * 100}%;background:${kleuren[Math.floor(Math.random() * kleuren.length)]};--x:${(Math.random() - .5) * 160}px;--r:${Math.random() * 900 - 450}deg;--d:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * .3}s"></i>`).join('');
  document.body.appendChild(laag); setTimeout(() => laag.remove(), 3800);
}

// ================= profiel =================
function profiel() {
  tab = 'profiel';
  const reeks = streak(S.dagen, vandaag());
  const alle = onderwerpen().flatMap(idsVan), totaal = stenen(alle), max = alle.length * MAX_STENEN;
  const gemasterd = onderwerpen().filter((o) => niveau(idsVan(o), S.staten) >= 5).length;
  const vast = kaartjes().filter((k) => S.staten[k.id]?.interval >= 7).length;
  scherm(`
    <h1>Profiel</h1>
    <div class="groei">
      <p class="stand"><b>${totaal}</b><span>van ${max} stenen vrijgespeeld</span></p>
      ${balk(max ? totaal / max : 0, '')}
      <p class="klein">${S.xp} XP in totaal · een steen komt erbij als je een inzicht na 3, 7, 14 en 30 dagen nog weet</p></div>
    <div class="cijfers">
      <div><b>${reeks}</b><span class="klein">dagen op rij</span></div>
      <div><b>${S.langste}</b><span class="klein">langste reeks</span></div>
      <div><b>${vast}</b><span class="klein">inzichten die blijven hangen</span></div>
      <div><b>${gemasterd}/${onderwerpen().length}</b><span class="klein">onderwerpen gemasterd</span></div>
    </div>
    <div>
      <div class="instelling"><span>Dagdoel</span><div class="segment" role="group" aria-label="Dagdoel">${[10, 20, 30, 50].map((v) => `<button data-d="${v}" aria-pressed="${S.dagdoel === v}">${v}</button>`).join('')}</div></div>
      <div class="instelling"><span id="gl">Geluid</span><button class="schakel" role="switch" aria-labelledby="gl" aria-checked="${S.geluid}" id="geluid"></button></div>
      ${OPEN ? `<div class="instelling"><span>Leerpad</span><button class="tekstknop" id="paden" style="padding:0">Wisselen of importeren</button></div>
        <div class="instelling"><span>Als bestand</span><button class="tekstknop" id="bewaar-bestand" style="padding:0">Downloaden om te delen</button></div>
        <div class="instelling"><span>Voortgang</span><button class="tekstknop" id="opnieuw" style="padding:0">Opnieuw beginnen</button></div>`
        : CURSUS !== null ? `<div class="instelling"><span>Voortgang</span><button class="tekstknop" id="opnieuw" style="padding:0">Opnieuw beginnen</button></div>`
        : `<div class="instelling"><span>Inzichten</span><button class="tekstknop" id="ververs" style="padding:0">Verversen</button></div>`}
    </div>
    ${OPEN ? `<p class="klein"><a href="${SITE}">Over Leer</a> · alles staat alleen in deze browser</p>`
      : CURSUS !== null ? '<p class="klein">Je voortgang staat alleen op dit toestel.</p>' : `<p class="klein">Bijgewerkt ${esc((S.data?.gemaakt ?? '').slice(0, 10))} · ${kaartjes().length} inzichten</p>`}`, { tabs: true });
  $$('[data-d]').forEach((b) => (b.onclick = () => { S.dagdoel = Number(b.dataset.d); bewaar(); profiel(); }));
  $('#geluid').onclick = () => { S.geluid = !S.geluid; zetGeluid(S.geluid); bewaar(); profiel(); if (S.geluid) geluid.tik(); };
  if (OPEN) {
    $('#paden').onclick = () => leerpaden();
    $('#bewaar-bestand').onclick = () => download(`${slugVan(S.data.titel)}.leerpad.json`, JSON.stringify(naarLeerpad(S.data), null, 2));
  }
  if (!VAULT) {
    // Twee keer tikken in plaats van een confirm()-venster. Alleen de voortgang gaat weg, het leerpad blijft.
    $('#opnieuw').onclick = (e) => {
      if (e.target.dataset.zeker) { const { data, geluid: g, dagdoel } = S; localStorage.setItem(SLEUTEL, JSON.stringify({ ...basis(), data, geluid: g, dagdoel, welkom: true })); return location.reload(); }
      e.target.dataset.zeker = '1'; e.target.textContent = 'Zeker? Tik nog eens';
    };
    return;
  }
  $('#ververs').onclick = async (e) => {
    e.target.textContent = 'Bezig…';
    try { await haal(); profiel(); } catch (err) { err.code === 401 ? login('Je wachtwoord is gewijzigd. Vul het opnieuw in.') : (e.target.textContent = 'Geen verbinding'); }
  };
}

// ================= leerpaden kiezen en importeren (open modus) =================
function download(naam, inhoud) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhoud], { type: 'application/json' })); a.download = naam;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Een klein bouwwerk als voorbeeld op het welkomscherm.
const voorbeeldBouw = () => {
  const ids = Array.from({ length: 9 }, (_, i) => `v${i}`), iv = [30, 14, 30, 7, 3, 14, 0, 7, 3];
  return bouwwerk({ groepen: [{ slug: 'v', naam: 'Voorbeeld', ids }], staten: Object.fromEntries(ids.map((id, i) => [id, { interval: iv[i], due: '9999-12-31' }])) }).svg.replace('class="bouwwerk"', 'class="bouwwerk welkom-bouw"');
};

function leerpaden(melding = '') {
  const eerste = !bieb.actief;
  const mijn = bieb.paden;
  const nieuweVoorbeelden = VOORBEELDEN.filter((v) => !mijn.some((p) => p.id === v.id));
  const rij = (p) => `<li class="pad-rij ${p.id === bieb.actief ? 'actief' : ''}">
      <button class="pad-kies" data-pad="${esc(p.id)}" ${p.id === bieb.actief ? 'aria-current="true"' : ''}><b>${esc(p.titel)}</b><span class="klein">${p.id === bieb.actief ? 'Nu actief' : p.soort === 'voorbeeld' ? 'Voorbeeld' : 'Zelf geïmporteerd'}</span></button>
      ${p.soort === 'import' ? `<button class="tekstknop" data-weg="${esc(p.id)}" aria-label="${esc(p.titel)} verwijderen">Verwijderen</button>` : ''}</li>`;
  const voorbeeld = (v) => `<li><button class="pad-kies voorbeeld" data-voorbeeld="${esc(v.id)}"><b>${esc(v.titel)}</b><span class="klein">${esc(v.wat)}</span></button></li>`;
  scherm(`
    ${eerste ? `<div class="midden welkom">${voorbeeldBouw()}
      <h1>Kennis die blijft hangen</h1>
      <p>Elk inzicht is een stapel stenen. Hoe langer je iets onthoudt, hoe hoger je bouwwerk wordt.</p>
      <p class="klein">Kies een voorbeeld, of importeer een leerpad dat je zelf met AI gemaakt hebt. Een les duurt een paar minuten.</p></div>`
      : `<div class="kop-rij"><button class="ikoon-knop" id="terug" aria-label="Terug naar je bouwwerk">${icoon.terug}</button></div><h1>Leerpaden</h1>`}
    ${melding ? `<p class="fout-tekst" role="alert">${esc(melding)}</p>` : ''}
    ${mijn.length ? `<h2 class="gids-kop">Jouw leerpaden</h2><ul class="pad-lijst">${mijn.map(rij).join('')}</ul>` : ''}
    ${nieuweVoorbeelden.length ? `<h2 class="gids-kop">Voorbeelden</h2><ul class="pad-lijst">${nieuweVoorbeelden.map(voorbeeld).join('')}</ul>` : ''}
    <h2 class="gids-kop">Je eigen leerpad</h2>
    <button class="knop" id="importeer">Importeer een leerpad</button>
    <p class="klein">Maak er een van je notities, een cursus of een onderwerp met de Leer-skill voor Claude, of met een prompt in ChatGPT. <a href="${SITE}#maken">Zo werkt het</a></p>`,
  { klasse: eerste ? 'eerste' : '' });
  $('#terug')?.addEventListener('click', tuin);
  $('#importeer').onclick = () => importeer();
  $$('[data-pad]').forEach((b) => (b.onclick = () => (b.dataset.pad === bieb.actief ? tuin() : wissel(b.dataset.pad))));
  $$('[data-voorbeeld]').forEach((b) => (b.onclick = async () => {
    const v = VOORBEELDEN.find((x) => x.id === b.dataset.voorbeeld);
    b.disabled = true; b.querySelector('.klein').textContent = 'Laden…';
    try { bewaarPad({ id: v.id, data: await haalVoorbeeld(v), soort: 'voorbeeld', zaai: v.zaai }); location.reload(); }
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

const IOS_BROWSER = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
function importeer() {
  scherm(`
    <div class="kop-rij"><button class="ikoon-knop" id="terug" aria-label="Terug">${icoon.terug}</button></div>
    <h1>Importeer een leerpad</h1>
    <p>Kies het bestand dat Claude of ChatGPT voor je gemaakt heeft, of plak het antwoord hieronder.</p>
    ${IOS_BROWSER ? '<p class="tip klein">Op je iPhone: zet Leer eerst op je beginscherm (deel-knop, "Zet op beginscherm") en importeer daarna in die app. Een leerpad dat je hier in Safari importeert, zie je daar mogelijk niet.</p>' : ''}
    <label class="knop" for="bestand">Kies een bestand</label>
    <input type="file" id="bestand" accept=".json,application/json,text/plain" class="sr">
    <label class="klein" for="plak">Of plak de tekst</label>
    <textarea id="plak" rows="6" placeholder='{ "formaat": "leer-leerpad/1", "titel": … }' spellcheck="false"></textarea>
    <button class="knop hoofd" id="controleer">Controleer</button>
    <div id="uitslag" aria-live="polite"></div>
    <p class="klein">Het leerpad blijft in deze browser. Er gaat niets naar een server.</p>`);
  $('#terug').onclick = () => leerpaden();
  $('#bestand').onchange = async (e) => { const f = e.target.files[0]; if (f) { $('#plak').value = await f.text(); controleer(); } };
  $('#controleer').onclick = controleer;
}

function controleer() {
  const uit = $('#uitslag');
  const { leerpad, fouten: leesFouten } = leesTekst($('#plak').value);
  const { fouten, waarschuwingen } = leesFouten ? { fouten: leesFouten, waarschuwingen: [] } : controleerLeerpad(leerpad);
  if (fouten.length) {
    const lijst = fouten.slice(0, 40);
    uit.innerHTML = `<div class="tekst-vlak fout-vlak">
      <h2>${fouten.length === 1 ? 'Eén ding klopt nog niet' : `${fouten.length} dingen kloppen nog niet`}</h2>
      <ol class="fout-lijst">${lijst.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
      ${fouten.length > lijst.length ? `<p class="klein">En nog ${fouten.length - lijst.length}.</p>` : ''}
      <p class="klein">Plak deze melding terug in je chat en vraag om een verbeterde versie.</p>
      <button class="knop" id="kopieer">Kopieer de melding</button></div>`;
    $('#kopieer').onclick = async (e) => {
      const t = `De Leer-app keurt het leerpad af. Verbeter alleen deze punten en geef het hele bestand opnieuw:\n${fouten.map((f, i) => `${i + 1}. ${f}`).join('\n')}`;
      try { await navigator.clipboard.writeText(t); e.target.textContent = 'Gekopieerd'; } catch { e.target.textContent = 'Kopiëren lukte niet, selecteer de tekst zelf'; }
    };
    return uit.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const data = naarKaartjes(leerpad);
  const id = `eigen-${slugVan(data.titel)}`;
  const bestaat = bieb.paden.some((p) => p.id === id);
  uit.innerHTML = `<div class="tekst-vlak goed-vlak">
    <h2>${esc(data.titel)}</h2>
    <p>${data.onderwerpen.length} ${data.onderwerpen.length === 1 ? 'onderwerp' : 'onderwerpen'} · ${data.kaarten.length} inzichten</p>
    ${data.docent ? `<p class="klein">Met ${esc(data.docent.naam)} als docent.</p>` : ''}
    ${data.gemaaktDoorAI ? '<p class="klein">Door AI geschreven zonder bron. De app laat dat zien op je startscherm.</p>' : ''}
    ${bestaat ? '<p class="klein">Je hebt al een leerpad met deze naam. Dit vervangt de inhoud; wat je al kende, blijft staan.</p>' : ''}
    ${waarschuwingen.length ? `<details class="uitklap"><summary>${waarschuwingen.length} opmerking${waarschuwingen.length === 1 ? '' : 'en'}</summary><ul>${waarschuwingen.map((w) => `<li class="klein">${esc(w)}</li>`).join('')}</ul></details>` : ''}
    <button class="knop hoofd" id="begin">${bestaat ? 'Vervang en ga verder' : 'Begin met dit leerpad'}</button></div>`;
  $('#begin').onclick = () => {
    try { bewaarPad({ id, data, soort: 'import' }); location.reload(); }
    catch { uit.insertAdjacentHTML('beforeend', '<p class="fout-tekst">De opslag van je browser is vol. Verwijder een ander leerpad en probeer het opnieuw.</p>'); }
  };
  uit.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ================= cursuslink =================
function welkomCursus() {
  const d = S.data, lijst = d.docent?.zinnen?.welkom;
  const lessen = onderwerpen().reduce((n, o) => n + o.eenheden.length * LESSEN_PER_EENHEID, 0);
  scherm(`${merkRegel()}
    <div class="midden welkom">
      ${d.docent ? borstbeeld(d.docent, 'zwaai') : voorbeeldBouw()}
      <h1>${esc(d.titel)}</h1>
      ${d.docent ? `<p class="klein">Met ${esc(d.docent.naam)}${d.docent.rol ? `, ${esc(d.docent.rol)}` : ''}</p>` : ''}
      <p>${esc(lijst?.length ? zeg(d.docent, 'welkom') : d.beschrijving || 'Korte lessen, zodat je onthoudt wat je geleerd hebt.')}</p>
      <p class="klein">${kaartjes().length} inzichten in ${lessen} korte lessen. Wat je dreigt te vergeten, komt vanzelf terug.</p>
      ${IOS_BROWSER ? '<p class="tip klein">Zet deze pagina eerst op je beginscherm (deel-knop, "Zet op beginscherm") en begin daar. Je voortgang in Safari gaat niet mee.</p>' : ''}
      <div class="welkom-knoppen"><button class="knop hoofd" id="begin-les">Begin met les 1</button><button class="tekstknop" id="kijk">Eerst rondkijken</button></div>
    </div>`, { klasse: 'eerste' });
  const verder = (f) => () => { S.welkom = true; bewaar(); f(); };
  $('#begin-les').onclick = verder(() => start({ soort: 'eenheid', slug: onderwerpen()[0].slug, i: 0 }));
  $('#kijk').onclick = verder(tuin);
}
function geenCursus(tekst, opnieuw) {
  scherm(`<div class="midden">${voorbeeldBouw()}<h1>${opnieuw ? 'Geen verbinding' : 'Deze link werkt niet'}</h1><p>${tekst}</p>${opnieuw ? '<button class="knop hoofd" id="nog-eens">Probeer opnieuw</button>' : ''}</div>`);
  if (opnieuw) $('#nog-eens').onclick = () => location.reload();
}

// ================= start =================
if ('serviceWorker' in navigator) navigator.serviceWorker.register(CURSUS !== null ? '../sw.js' : 'sw.js').catch(() => {});
(async function opstart() {
  if (OPEN) {
    if (bieb.actief && !S.data?.onderwerpen) { // lijst wijst naar een pad dat er niet meer is
      localStorage.removeItem(SLEUTEL);
      bieb.paden = bieb.paden.filter((p) => p.id !== bieb.actief); bieb.actief = null; bewaarBieb();
    }
    if (!bieb.actief) return leerpaden();
    tuin();
    return haal().then(() => { if (!L && tab === 'tuin' && $('.bedden')) tuin(); }).catch(() => {});
  }
  if (CURSUS !== null) {
    const weg = () => geenCursus('Controleer of je de hele link hebt, of vraag een nieuwe aan je docent.');
    if (!CURSUS) return weg();
    const eerst = !S.data?.onderwerpen;
    if (!eerst) S.welkom ? tuin() : welkomCursus();
    try { await haal(); }
    catch (e) { if (e.code === 404) { L = null; return weg(); } return eerst ? geenCursus('De cursus kon niet geladen worden.', true) : undefined; }
    if (eerst) return welkomCursus();
    if (!L && tab === 'tuin' && $('.bedden')) tuin();
    return;
  }
  if (!S.pw) return login();
  if (!S.data?.onderwerpen) { try { await haal(); } catch (e) { return e.code === 401 ? login('Vul je wachtwoord opnieuw in.') : login('Geen verbinding. Probeer het zo opnieuw.'); } }
  tuin();
  haal().then(() => { if (!L && tab === 'tuin' && $('.bedden')) tuin(); }).catch((e) => e.code === 401 && login('Je wachtwoord is gewijzigd. Vul het opnieuw in.'));
})();
