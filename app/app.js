import { verwerkLes, cijferPerKaart, dagString, stand, telStanden, dagenTot } from './srs.js';
import { planVan, voorstelVoor, haalbareDatum } from './doel.js';
import { bouwLes, bouwHerhaling, bouwDag, klopt, LESSEN_PER_EENHEID, HERHAAL_MAX } from './les.js';
import { icoon } from './figuur.js';
import { mot, motzeg } from './mot.js';
import { borstbeeld, zeg } from './docent.js';
import { leef } from './leven.js';
import { merkStijl, merkKleuren, STANDAARDKLEUR } from './merk.js';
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
  { id: 'slim-werken-met-ai', bestand: 'voorbeelden/slim-werken-met-ai.json', titel: 'Slim werken met AI', wat: 'Met al een paar dagen voortgang, zodat er al woorden weg zijn.', zaai: true },
];
const basis = () => ({ pw: '', data: null, staten: {}, dagen: {}, eenheden: {}, geluid: true, mot: true });
function laad() {
  if (!VAULT) return (SLEUTEL && leesJSON(SLEUTEL)) || basis();
  const v2 = leesJSON(SLEUTEL);
  if (v2) return v2;
  const v1 = leesJSON('leer.v1'); // eerste versie: wachtwoord, herhaalstanden en dagen meenemen
  if (!v1) return basis();
  const dagen = {};
  for (const [d, v] of Object.entries(v1.dagen ?? {})) dagen[d] = { lessen: v.klaar ? 1 : 0, klaar: !!v.klaar };
  return { ...basis(), pw: v1.pw ?? '', staten: v1.staten ?? {}, dagen };
}
const S = laad();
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
const teHerhalen = () => kaartjes().filter((k) => k.oef && S.staten[k.id] && S.staten[k.id].due <= vandaag());
const docent = () => S.data?.docent ?? null;
const merk = () => S.data?.merk ?? null;
// Na een nieuwe versie van het materiaal kan er in een afgeronde eenheid een nieuw inzicht zitten: dan is hij weer open.
const eenheidKlaar = (o, i) => (S.eenheden[`${o.slug}:${i}`] ?? 0) >= LESSEN_PER_EENHEID && o.eenheden[i].every((id) => S.staten[id] || !kaart(id)?.oef);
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
let merkNu = null;
function zetMerk() {
  if (CURSUS !== null && S.data) { document.title = S.data.titel; document.querySelector('meta[name="apple-mobile-web-app-title"]').content = merk()?.naam ?? S.data.titel; }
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
let klokje = 0; // een lopende vertraging (Mot die eet); een nieuw scherm breekt die af
function scherm(html, { klasse = '' } = {}) {
  zetMerk(); clearTimeout(klokje);
  $app.innerHTML = `<section class="scherm ${klasse}">${html}</section>`;
  leef($app);
  window.scrollTo(0, 0);
}
const balk = (fractie) => `<div class="balk" role="presentation"><i style="width:${Math.round(Math.max(0, Math.min(1, fractie)) * 100)}%"></i></div>`;
const terugKnop = (label) => `<button class="ikoon-knop" id="terug" aria-label="${label}">${icoon.terug}</button>`;
const telt = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const stilstaan = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Mot ---- (uit te zetten bij Instellingen, voor onderwerpen waar een grap niet past)
const metMot = () => S.mot !== false;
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
const eersteDatum = () => Object.entries(S.staten).filter(([id]) => kaart(id)).map(([, s]) => s.due).sort()[0];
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
const doelStand = (p) => `${p.geleerd} van ${p.totaal} geleerd, ${p.vast} ${p.vast === 1 ? 'zit' : 'zitten'} · ${p.gehaald ? 'gehaald' : p.verlopen ? 'datum voorbij' : p.dagenOver === 0 ? 'vandaag' : `nog ${telt(p.dagenOver, 'dag', 'dagen')}`}`;
const doelStrook = (p) => `<button class="doel" id="doel"><b>${esc(doelNaam())}</b><span class="klein">${doelStand(p)}</span>${balk(p.totaal ? p.vast / p.totaal : 0)}</button>`;

function thuis() {
  if (VAULT && !S.doelGezien && S.data?.doel) return doelVoorstel();
  const p = plan();
  if (p && !p.gehaald) return thuisDoel(p);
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
    midden = `<p class="cursuszin">${kaartZin(weg[0], 'weg')}</p><p>${telt(n, 'vraag', 'vragen')} en je bent klaar voor vandaag.</p>`;
    spreuk = motZegt(weg.length === 1 ? 'Eén woord weg. Ik had trek.' : `${weg.length} woorden weg. Ik had trek.`, 'dief', 'sluip');
    knoppen = `<button class="knop hoofd" id="herhaal">Pak ${n === 1 ? 'het' : 'ze'} terug</button>`;
  } else if (v) {
    midden = `<h1 class="groot">${begonnen ? 'Er is niets weg.' : metMot() ? 'Mot eet wat je vergeet.' : 'Kennis die blijft hangen.'}</h1><p>${begonnen ? `Tijd voor iets nieuws uit <b>${esc(v.naam)}</b>.` : 'Je leert een zin, er verdwijnt een woord. Haal het terug voordat je het kwijt bent.'}</p>`;
    spreuk = motZegt(motzeg(begonnen ? 'honger' : 'begin'), 'dief', 'sluip');
    knoppen = `<button class="knop hoofd" id="volgende">${les}</button>`;
  } else {
    midden = `<h1 class="groot">Alles zit erin.</h1><p>${eersteDatum() ? `Het eerste woord loopt ${wanneer(eersteDatum())} gevaar.` : ''}</p>`;
    spreuk = motZegt(motzeg('honger')); knoppen = '';
  }
  scherm(`
    ${thuisKop()}
    ${p ? doelStrook(p) : ''}
    <div class="podium">${midden}</div>
    ${spreuk}
    <div class="onder">${knoppen}<button class="tekstknop" id="cursus">Bekijk de hele cursus</button>${!p && begonnen ? '<button class="tekstknop" id="doel">Zet een leerdoel</button>' : ''}</div>
    ${AI_REGEL()}`, { klasse: 'thuis' });
  $('#paden')?.addEventListener('click', () => leerpaden());
  $('#instel').onclick = instellingen;
  $('#cursus').onclick = overzicht;
  $('#herhaal')?.addEventListener('click', () => start({ soort: 'herhaling' }));
  $('#volgende')?.addEventListener('click', () => start({ soort: 'eenheid', slug: v.slug, i: v.i }));
  $('#doel')?.addEventListener('click', p ? doelScherm : doelVoorstel);
  aaien();
}
// Met een leerdoel zegt het startscherm één ding: dit moet vandaag, of je bent klaar.
function thuisDoel(p) {
  const n = Math.min(DAGLES, p.weg.length), m = p.nieuw.length;
  let midden, spreuk, knoppen;
  if (p.klaarVandaag) {
    midden = `<h1 class="groot">Klaar.<br>Ga iets doen.</h1><p>${p.verlopen ? 'De datum van je doel is voorbij. Kies een nieuwe, of ga door met onthouden.' : p.haalbaar ? `Je ligt op schema voor ${inWoorden(S.doel.datum)}.` : `${inWoorden(S.doel.datum)} haal je zo niet. Tik op je doel om de datum te verzetten.`}</p>`;
    spreuk = motZegt(motzeg('slaap'), 'dief', 'slaap');
    knoppen = teHerhalen().length ? '<button class="knop" id="herhaal">Haal ook de rest terug</button>' : '';
  } else {
    const taak = [n && `${telt(n, 'woord', 'woorden')} terughalen`, m && `${telt(m, 'nieuw inzicht', 'nieuwe inzichten')} leren`].filter(Boolean).join(' en ');
    midden = `${n ? `<p class="cursuszin">${kaartZin(kaart(p.weg[0]), 'weg')}</p>` : `<h1 class="groot">${p.geleerd ? 'Er is niets weg.' : 'Hier begint het.'}</h1>`}
      <p><b>Vandaag:</b> ${taak}.</p>${p.haalbaar || p.verlopen ? '' : `<p class="klein">${inWoorden(S.doel.datum)} haal je zo niet. Tik op je doel om de datum te verzetten.</p>`}`;
    spreuk = motZegt(p.weg.length ? (p.weg.length === 1 ? 'Eén woord weg. Ik had trek.' : `${p.weg.length} woorden weg. Ik had trek.`) : motzeg(p.geleerd ? 'honger' : 'begin'), 'dief', 'sluip');
    knoppen = '<button class="knop hoofd" id="dag">Begin</button>';
  }
  scherm(`${thuisKop()}${doelStrook(p)}
    <div class="podium">${midden}</div>
    ${spreuk}
    <div class="onder">${knoppen}<button class="tekstknop" id="cursus">Bekijk de hele cursus</button></div>
    ${AI_REGEL()}`, { klasse: 'thuis' });
  $('#paden')?.addEventListener('click', () => leerpaden());
  $('#instel').onclick = instellingen; $('#cursus').onclick = overzicht; $('#doel').onclick = doelScherm;
  $('#dag')?.addEventListener('click', () => start({ soort: 'dag', weg: p.weg.slice(0, DAGLES), nieuw: p.nieuw }));
  $('#herhaal')?.addEventListener('click', () => start({ soort: 'herhaling' }));
  aaien();
}

// De app leest je materiaal en stelt een doel voor. Jij bevestigt, past aan of slaat over.
function doelVoorstel() {
  const d = voorstelVoor(S.data, onderwerpen(), S.staten, vandaag());
  if (!d) { S.doelGezien = true; return thuis(); }
  const p = planVan(d, onderwerpen(), S.staten, vandaag());
  scherm(`
    <div class="podium doel-voorstel">
      <p class="soort">${S.data.doel ? 'Dit is je leerdoel, denk ik' : 'Kies een leerdoel'}</p>
      <h1>${esc(d.waarvoor || `${namenVan(d.onderwerpen).length === onderwerpen().length ? S.data.titel ?? 'Alles' : namenVan(d.onderwerpen).join(', ')} onthouden`)}</h1>
      <div class="blad"><p><b>Voor ${inWoorden(d.datum)}</b><br>${telt(p.totaal, 'inzicht', 'inzichten')} uit ${esc(namenVan(d.onderwerpen).join(', '))}.</p>
        <p><b>Elke dag</b><br>${p.perDag ? `${telt(p.perDag, 'nieuw inzicht', 'nieuwe inzichten')}, en ` : ''}terughalen wat weg is.</p>
        ${d.bron ? `<p class="klein">Waarom dit doel: ${esc(d.bron)}</p>` : ''}</div>
    </div>
    ${motZegt('Een datum. Dan weet ik hoeveel tijd ik heb.', 'dief', 'sluip')}
    <div class="onder"><button class="knop hoofd" id="ja">Dit is mijn doel</button><button class="knop" id="anders">Pas het aan</button><button class="tekstknop" id="later">Nu niet</button></div>`, { klasse: 'voorstel' });
  $('#ja').onclick = () => zetDoel(d);
  $('#anders').onclick = () => doelBewerken(d, doelVoorstel);
  $('#later').onclick = () => { S.doelGezien = true; bewaar(); thuis(); };
}
function zetDoel({ onderwerpen: ow, datum, waarvoor }) {
  S.doel = { onderwerpen: ow, datum, waarvoor }; S.doelGezien = true; bewaar(); thuis();
}
function doelBewerken(d, terug) {
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}</div>
    <h1>Je leerdoel</h1>
    <form id="df">
      <label for="waarvoor"><b>Waar ga je het voor gebruiken?</b></label>
      <input id="waarvoor" maxlength="160" value="${esc(d.waarvoor)}" placeholder="Bijvoorbeeld: een gesprek op 12 januari" autocomplete="off">
      <fieldset><legend><b>Wat moet erin zitten?</b></legend><div class="woorden">${onderwerpen().map((o) => `<label class="woord kies"><input type="checkbox" class="sr" value="${esc(o.slug)}" ${d.onderwerpen.includes(o.slug) ? 'checked' : ''}>${esc(o.naam)}</label>`).join('')}</div></fieldset>
      <label for="datum"><b>Wanneer moet het zitten?</b></label>
      <input id="datum" type="date" value="${esc(d.datum)}" min="${vandaag()}" required>
      <p id="telling" role="status"></p>
      <button class="knop hoofd" type="submit">Dit is mijn doel</button>
    </form>`, { klasse: 'bewerk' });
  const lees = () => ({ waarvoor: $('#waarvoor').value.trim(), onderwerpen: $$('#df [type=checkbox]:checked').map((c) => c.value), datum: $('#datum').value });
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
  scherm(`
    <div class="kop-rij">${terugKnop('Terug naar het begin')}</div>
    <div class="kop"><p class="soort">Je leerdoel</p><h1>${esc(doelNaam())}</h1><p>Voor ${inWoorden(S.doel.datum)}. ${p.gehaald ? 'Gehaald: alles zit.' : p.verlopen ? 'Die datum is voorbij.' : p.haalbaar ? 'Je kunt het halen.' : 'Zo haal je het niet.'}</p></div>
    <div class="blad"><p><b>${p.vast} van ${p.totaal} zitten.</b> Die onthoud je een week of langer.</p>
      <p>${p.geleerd - p.vast} geleerd, maar nog niet vast. ${p.totaal - p.geleerd} nog nieuw.</p>
      ${p.haalbaar && p.perDag ? `<p><b>Per dag:</b> ${telt(p.perDag, 'nieuw inzicht', 'nieuwe inzichten')}, en terughalen wat weg is.</p>` : ''}</div>
    <ul class="onderwerpen">${onderwerpen().filter((o) => S.doel.onderwerpen.includes(o.slug)).map(onderwerpRij).join('')}</ul>
    <div class="onder"><button class="knop" id="wijzig">Wijzig je doel</button><button class="tekstknop" id="doelweg">Doel verwijderen</button></div>`, { klasse: 'overzicht' });
  $('#terug').onclick = thuis;
  $$('[data-o]').forEach((b) => (b.onclick = () => onderwerp(b.dataset.o, doelScherm)));
  $('#wijzig').onclick = () => doelBewerken(S.doel, doelScherm);
  $('#doelweg').onclick = (e) => { if (!e.target.dataset.zeker) { e.target.dataset.zeker = '1'; e.target.textContent = 'Zeker? Tik nog eens'; return; } S.doel = null; bewaar(); thuis(); };
}
// Tik op Mot en hij schrikt.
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
    <ul class="onderwerpen">
      ${os.map(onderwerpRij).join('')}
    </ul>`, { klasse: 'overzicht' });
  $('#terug').onclick = thuis;
  $$('[data-o]').forEach((b) => (b.onclick = () => onderwerp(b.dataset.o)));
}

function onderwerp(slug, terug = overzicht) {
  const o = onderwerpen().find((x) => x.slug === slug);
  if (!o) return overzicht();
  const nu = o.eenheden.findIndex((_, i) => !eenheidKlaar(o, i));
  const nr = lesNr(o, nu);
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}</div>
    <div class="kop"><h1>${esc(o.naam)}</h1>${o.intro ? `<p>${esc(o.intro)}</p>` : ''}</div>
    ${nu >= 0 ? `<button class="knop hoofd" data-e="${nu}" id="les">Start les ${nr}</button>` : ''}
    ${o.kern.length ? `<details class="uitklap"><summary>De kern in ${telt(o.kern.length, 'punt', 'punten')}</summary><ul class="kern">${o.kern.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></details>` : ''}
    ${o.eenheden.map((e, i) => `<div class="deel"><p class="deel-kop"><b>Deel ${i + 1}</b> <span class="klein">${eenheidKlaar(o, i) ? 'alle lessen gedaan' : eenheidOpen(o, i) ? `${S.eenheden[`${o.slug}:${i}`] ?? 0} van ${LESSEN_PER_EENHEID} lessen` : `na deel ${i}`}</span></p>
      <ul class="zinnen">${e.map((id) => { const k = kaart(id); return k ? `<li><button data-k="${esc(id)}" class="${stand(S.staten[id], vandaag())}">${kaartZin(k)}</button></li>` : ''; }).join('')}</ul>
      ${eenheidKlaar(o, i) ? `<button class="tekstknop" data-e="${i}">Deel ${i + 1} nog eens oefenen</button>` : ''}</div>`).join('')}`, { klasse: 'onderwerp-pagina' });
  $('#terug').onclick = terug;
  $$('[data-e]').forEach((b) => (b.onclick = () => start({ soort: 'eenheid', slug, i: Number(b.dataset.e) })));
  $$('[data-k]').forEach((b) => (b.onclick = () => inzicht(b.dataset.k, () => onderwerp(slug, terug))));
}

function inzicht(id, terug) {
  const k = kaart(id); if (!k) return;
  const st = S.staten[id];
  scherm(`
    <div class="kop-rij">${terugKnop('Terug')}<span class="klein">${st ? `Komt ${wanneer(st.due)} terug` : 'Nog niet geoefend'}</span></div>
    <h1>${esc(k.titel)}</h1>
    <div class="blad"><p>${esc(k.kern)}</p>${k.toepassing ? `<p><b>${VOOR_JOU}</b> ${esc(k.toepassing)}</p>` : ''}</div>
    <p><b>Overhoorvraag.</b> ${esc(k.vraag)}</p>
    <p class="klein">${k.bron ? `Bron: ${esc(k.bron)}` : ''}${k.pad ? `<br>In je vault: ${esc(k.pad)}` : ''}</p>`);
  $('#terug').onclick = terug;
}

// ================= les =================
let L = null;
const rng = Math.random;

function start(bron) {
  let items;
  if (bron.soort === 'dag') items = bouwDag(bron.weg.map(kaart), bron.nieuw.map(kaart), kaartjes(), S.staten, rng);
  else if (bron.soort === 'herhaling') items = bouwHerhaling(kaartjes(), S.staten, vandaag(), rng);
  else {
    const o = onderwerpen().find((x) => x.slug === bron.slug);
    items = bouwLes(o.eenheden[bron.i].map(kaart).filter(Boolean), idsVan(o).map(kaart).filter(Boolean), S.staten, rng);
  }
  if (!items.length) return thuis();
  L = { bron, items, i: 0, resultaten: [], herkans: new Set() };
  toonItem();
}

function lesKop() {
  const vraagItems = L.items.filter((x) => x.type !== 'nieuw').length;
  const gedaan = L.items.slice(0, L.i).filter((x) => x.type !== 'nieuw').length;
  return `<div class="les-kop"><button class="ikoon-knop" id="stop" aria-label="Les stoppen">${icoon.sluit}</button>${balk(gedaan / Math.max(1, vraagItems))}</div>`;
}

function toonItem() {
  if (L.i >= L.items.length) return lesKlaar();
  const x = L.items[L.i];
  const r = { nieuw: rNieuw, meerkeuze: rKeuze, situatie: rKeuze, stelling: rStelling, invullen: rInvullen, terughalen: rTerug, koppel: rKoppel, open: rOpen }[x.type];
  scherm(lesKop() + r(x), { klasse: `les t-${x.type}` });
  $('#stop').onclick = () => { L = null; thuis(); };
  bind[x.type]?.(x);
}
const volgend = () => { L.i++; toonItem(); };

const voet = (label = 'Controleer', uit = true, extra = '') => `<div class="les-voet"><button class="knop hoofd" id="check" ${uit ? 'disabled' : ''}>${label}</button>${extra}</div>`;
const opdracht = (soort, vraag = '') => `<p class="soort">${soort}</p>${vraag ? `<p class="opdracht">${esc(vraag)}</p>` : ''}`;

function rNieuw(x) {
  return `<p class="soort">Nieuw</p>
    <p class="cursuszin" id="zin">${zinHtml(x.zin, x.antwoord, 'licht')}</p>
    <div class="blad"><h2>${esc(x.titel)}</h2><p>${esc(x.kern)}</p>
      ${x.toepassing ? `<details class="uitklap"><summary>${!VAULT ? 'In de praktijk' : 'Wat dit voor jou betekent'}</summary><p>${esc(x.toepassing)}</p></details>` : ''}
      ${x.bron ? `<p class="klein">Bron: ${esc(x.bron)}</p>` : ''}</div>${voet('Onthouden', false)}`;
}
function rKeuze(x) {
  const kop = x.type === 'situatie' ? `${opdracht('Welk inzicht past hier?')}<div class="blad"><p>${esc(x.situatie)}</p></div>` : opdracht('Kies het goede antwoord', x.vraag);
  return `${kop}<div class="opties">${x.opties.map((o, i) => `<button class="optie" data-i="${i}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>${voet()}`;
}
function rStelling(x) {
  return `${opdracht('Waar of niet waar?', x.tekst)}
    <div class="opties twee"><button class="optie" data-i="1" aria-pressed="false">Waar</button><button class="optie" data-i="0" aria-pressed="false">Niet waar</button></div>${voet()}`;
}
function rInvullen(x) {
  const [voor, na] = x.zin.split('___');
  return `${opdracht(metMot() ? 'Welk woord at Mot op?' : 'Welk woord hoort hier?')}
    <p class="cursuszin">${esc(voor)}<button class="hap" id="gat" aria-label="Leeg vak">${'\u2007'.repeat(6)}</button>${esc(na)}</p>
    ${motZegt(motzeg('vraag'))}
    <div class="woorden">${x.keuzes.map((w, i) => `<button class="woord" data-i="${i}" aria-pressed="false">${esc(w)}</button>`).join('')}</div>${voet()}`;
}
function rTerug(x) {
  const [voor, na] = x.zin.split('___');
  return `${opdracht('Haal het woord terug')}
    <form id="typ"><p class="cursuszin">${esc(voor)}<input class="hap" id="gat" aria-label="Het ontbrekende woord" placeholder="typ hier" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="40" style="width:${Math.max(8, Math.min(16, x.antwoord.length + 2))}ch">${esc(na)}</p></form>
    ${motZegt(motzeg('vraag'))}
    ${voet('Kijk na', true, '<button class="tekstknop" id="weetniet">Weet ik niet</button>')}`;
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

let keuze = null;
const bind = {
  // Je hebt de zin gelezen; dan pikt Mot er een woord uit en moet jij het terughalen.
  nieuw(x) {
    $('#check').onclick = () => {
      if (!metMot() || stilstaan()) { geluid.tik(); return volgend(); }
      const m = $('#zin mark'); if (!m) return volgend(); // tweede tik: meteen door
      const r = m.getBoundingClientRect(), s = $('.scherm').getBoundingClientRect();
      window.scrollTo({ top: 0 });
      m.outerHTML = hap(x.antwoord, 'vers');
      $('.scherm').insertAdjacentHTML('beforeend', `<div class="eter" style="left:${Math.max(0, Math.min(s.width - 150, r.left - s.left + r.width / 2 - 75))}px;top:${r.bottom - s.top + 2}px">${mot('dief', 'kauw')}</div>`);
      geluid.hap(); klokje = setTimeout(volgend, 1500);
    };
  },
  meerkeuze: kiesbaar, situatie: kiesbaar, stelling: kiesbaar,
  invullen(x) {
    keuze = null;
    const gat = $('#gat'), leeg = gat.innerHTML;
    $$('.woord').forEach((w) => (w.onclick = () => {
      $$('.woord').forEach((v) => v.setAttribute('aria-pressed', 'false'));
      w.setAttribute('aria-pressed', 'true'); keuze = Number(w.dataset.i);
      gat.textContent = x.keuzes[keuze]; gat.setAttribute('aria-label', 'Ingevuld: ' + x.keuzes[keuze]);
      $('#check').disabled = false; geluid.tik();
    }));
    gat.onclick = () => { keuze = null; gat.innerHTML = leeg; $$('.woord').forEach((v) => v.setAttribute('aria-pressed', 'false')); $('#check').disabled = true; };
    $('#check').onclick = () => {
      const goed = x.keuzes[keuze] === x.antwoord;
      $$('.woord').forEach((w) => (w.disabled = true)); dichtgemaakt(x.antwoord, goed);
      oordeel(x, goed, goed ? '' : `Het was <b>${esc(x.antwoord)}</b>, niet ${esc(x.keuzes[keuze])}.`);
    };
  },
  terughalen(x) {
    const gat = $('#gat');
    gat.oninput = () => { $('#check').disabled = !gat.value.trim(); };
    const kijkNa = (getypt) => {
      const goed = klopt(getypt, x.antwoord); gat.blur(); dichtgemaakt(x.antwoord, goed);
      oordeel(x, goed, goed ? '' : `Het was <b>${esc(x.antwoord)}</b>${getypt.trim() ? `, jij schreef ${esc(getypt.trim())}` : ''}.`, !goed && !!getypt.trim());
    };
    $('#check').onclick = () => kijkNa(gat.value);
    $('#typ').onsubmit = (e) => { e.preventDefault(); if (gat.isConnected && gat.value.trim()) kijkNa(gat.value); };
    $('#weetniet').onclick = () => kijkNa('');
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
        if (klaar === x.links.length) {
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

function oordeel(x, goed, uitleg, betwistbaar = false) {
  const poging = L.herkans.has(L.i) ? 2 : 1, r = { id: x.id, type: x.type, goed, poging };
  L.resultaten.push(r);
  const terug = !goed && poging === 1;
  if (terug) { L.items.push(x); L.herkans.add(L.items.length - 1); }
  toonFeedback(goed, uitleg, x.id, betwistbaar && (() => { // een ander woord dat ook klopt: jij beslist
    r.goed = true;
    if (terug) { L.herkans.delete(L.items.length - 1); L.items.pop(); }
    volgend();
  }));
}

// Een eigen bron per inzicht ("Les 3") is de plek in de cursus. Is de bron overal gelijk, dan zegt hij niets.
const lesplek = (k) => (k?.bron && kaartjes().some((y) => y.bron !== k.bron) ? k.bron : '');
function toonFeedback(goed, uitleg, id, betwist) {
  goed ? geluid.goed() : geluid.fout();
  const k = id ? kaart(id) : null;
  // Mot reageert, de docent legt uit. Mot kijkt over de rand van het blad.
  const html = `<div class="feedback ${goed ? 'goed' : 'fout'}" role="status">
    <div class="oordeel"><div><h2>${goed ? 'Goed' : 'Niet goed'}</h2>${metMot() ? `<p class="motregel">${esc(motzeg(goed ? 'goed' : 'fout'))}</p>` : ''}</div>${motBeeld(goed ? 'betrapt' : 'dief', goed ? 'schrik' : 'kauw')}</div>
    ${uitleg ? `<p>${uitleg}</p>` : ''}
    ${docent() ? spreekt(`<p>${esc(zeg(docent(), goed ? 'goed' : 'fout'))}${!goed && lesplek(k) ? ` Kijk het terug in <b>${esc(lesplek(k))}</b>.` : ''}</p>`, goed ? 'goed' : 'fout') : ''}
    ${!goed && k ? `<details class="uitklap"><summary>Lees het inzicht</summary><p>${esc(k.kern)}</p>${k.bron ? `<p class="klein">Bron: ${esc(k.bron)}</p>` : ''}</details>` : ''}
    <button class="knop hoofd" id="door">Door</button>
    ${betwist ? '<button class="tekstknop" id="tochgoed">Mijn woord klopt ook</button>' : ''}</div>`;
  $$('.scherm > .motzegt').forEach((m) => m.classList.add('weg')); // Mot staat nu bij de reactie
  const v = $('.les-voet'); if (v) v.outerHTML = html; else $('.scherm').insertAdjacentHTML('beforeend', html);
  leef($('.feedback'));
  $('#door').focus({ preventScroll: true });
  $('#door').onclick = volgend;
  $('#tochgoed')?.addEventListener('click', betwist);
}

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
  const nieuw = ids.filter((id) => !voor[id]).length, p = plan();
  const doe = [...vast, ...mis].map(kaart).find((k) => k.toepassing); // van weten naar doen: één ding uit deze les
  L = null;
  scherm(`
    <div class="podium">
      <h1 class="groot">${mis.length === 0 ? 'Alles terug.' : vast.length === 0 ? 'Dat was een zware.' : `${vast.length} van ${ids.length} terug.`}</h1>
      <p>${nieuw ? `${telt(nieuw, 'nieuw inzicht', 'nieuwe inzichten')} erbij. ` : ''}${mis.length ? `Nog ${mis.length} weg. ${mis.length === 1 ? 'Die komt' : 'Die komen'} morgen terug.` : 'Hoe vaker je iets terughaalt, hoe langer hij wegblijft.'}</p>
      <ul class="zinnen">${[...mis, ...vast].slice(0, 5).map((id) => `<li>${kaartZin(kaart(id), cijfers[id] === 0 ? 'knaag' : 'heel')}</li>`).join('')}</ul>
      ${doe ? `<div class="blad"><p><b>Gebruik het vandaag.</b> ${esc(doe.toepassing)}</p></div>` : ''}
      ${p ? `<p><b>Je doel:</b> ${doelStand(p)}.</p>` : ''}
    </div>
    ${motZegt(motzeg(mis.length ? 'half' : 'klaar'), mis.length ? 'dief' : 'betrapt')}
    ${docent() ? spreekt(`<p>${esc(zeg(docent(), 'klaar'))}</p>`, 'zwaai') : ''}
    <div class="onder"><button class="knop hoofd" id="verder">Klaar</button></div>`, { klasse: 'einde' });
  geluid.klaar();
  $('#verder').onclick = () => (S.doel || S.doelGezien ? thuis() : doelVoorstel());
}

// ================= instellingen =================
function instellingen() {
  const knop = (id, label, aan) => `<div class="instelling"><span id="l-${id}">${label}</span><button class="schakel" role="switch" aria-labelledby="l-${id}" aria-checked="${aan}" id="${id}"></button></div>`;
  const rij = (label, id, tekst) => `<div class="instelling"><span>${label}</span><button class="tekstknop" id="${id}">${tekst}</button></div>`;
  scherm(`
    <div class="kop-rij">${terugKnop('Terug naar het begin')}</div>
    <h1>Instellingen</h1>
    <div class="blad">
      ${rij('Leerdoel', 'doel', plan() ? 'Bekijken' : 'Instellen')}${knop('motaan', 'Mot in beeld', metMot())}${knop('geluid', 'Geluid', S.geluid)}
      ${OPEN ? rij('Leerpad', 'paden', 'Wisselen of importeren') + rij('Als bestand', 'bewaar-bestand', 'Downloaden om te delen') : ''}
      ${VAULT ? rij('Inzichten', 'ververs', 'Verversen') : rij('Voortgang', 'opnieuw', 'Opnieuw beginnen')}
    </div>
    <p class="klein">${OPEN ? `<a href="${SITE}">Over Leer</a>. Alles staat alleen in deze browser.` : VAULT ? `Bijgewerkt ${esc((S.data?.gemaakt ?? '').slice(0, 10))} · ${kaartjes().length} inzichten` : 'Je voortgang staat alleen op dit toestel.'}</p>`);
  $('#terug').onclick = thuis;
  $('#doel').onclick = () => (plan() ? doelScherm() : doelVoorstel());
  $('#motaan').onclick = () => { S.mot = !metMot(); bewaar(); instellingen(); };
  $('#geluid').onclick = () => { S.geluid = !S.geluid; zetGeluid(S.geluid); bewaar(); instellingen(); if (S.geluid) geluid.tik(); };
  if (OPEN) {
    $('#paden').onclick = () => leerpaden();
    $('#bewaar-bestand').onclick = () => download(`${slugVan(S.data.titel)}.leerpad.json`, JSON.stringify(naarLeerpad(S.data), null, 2));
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

// ================= leerpaden kiezen en importeren (open modus) =================
function download(naam, inhoud) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhoud], { type: 'application/json' })); a.download = naam;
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
      <p>Hij pikt woorden uit wat je geleerd hebt. Jij haalt ze terug, net voordat je ze kwijt bent.</p>
      <p class="klein">Kies een voorbeeld, of importeer een leerpad dat je zelf met AI gemaakt hebt. Een les duurt een paar minuten.</p></div>`
      : `<div class="kop-rij">${terugKnop('Terug naar het begin')}</div><h1>Leerpaden</h1>`}
    ${melding ? `<p class="fout-tekst" role="alert">${esc(melding)}</p>` : ''}
    ${mijn.length ? `<h2 class="gids-kop">Jouw leerpaden</h2><ul class="pad-lijst">${mijn.map(rij).join('')}</ul>` : ''}
    ${nieuweVoorbeelden.length ? `<h2 class="gids-kop">Voorbeelden</h2><ul class="pad-lijst">${nieuweVoorbeelden.map(voorbeeld).join('')}</ul>` : ''}
    <h2 class="gids-kop">Je eigen leerpad</h2>
    <button class="knop" id="importeer">Importeer een leerpad</button>
    <p class="klein">Maak er een van je notities, een cursus of een onderwerp met de Leer-skill voor Claude, of met een prompt in ChatGPT. <a href="${SITE}#maken">Zo werkt het</a></p>`,
  { klasse: eerste ? 'eerste' : '' });
  $('#terug')?.addEventListener('click', thuis);
  $('#importeer').onclick = () => importeer();
  $$('[data-pad]').forEach((b) => (b.onclick = () => (b.dataset.pad === bieb.actief ? thuis() : wissel(b.dataset.pad))));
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
    uit.innerHTML = `<div class="blad fout-vlak">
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
  uit.innerHTML = `<div class="blad goed-vlak">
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
  const d = S.data;
  const lessen = onderwerpen().reduce((n, o) => n + o.eenheden.length * LESSEN_PER_EENHEID, 0);
  scherm(`${merk() ? `<p class="merk-regel">${merk().logo ? `<img src="${esc(merk().logo)}" alt="">` : ''}<b>${esc(merk().naam)}</b></p>` : ''}
    <div class="midden welkom">
      ${mot('dief', 'sluip')}
      <h1>${esc(d.titel)}</h1>
      ${d.docent ? spreekt(`<p>${esc(zeg(d.docent, 'welkom'))}</p>`, 'zwaai') : `<p>${esc(d.beschrijving || 'Korte lessen, zodat je onthoudt wat je geleerd hebt.')}</p>`}
      <p><b>Mot eet wat je vergeet.</b> Jij haalt het terug, in een paar minuten per dag.</p>
      <p class="klein">${kaartjes().length} inzichten in ${lessen} korte lessen</p>
      ${IOS_BROWSER ? '<p class="tip klein">Zet deze pagina eerst op je beginscherm (deel-knop, "Zet op beginscherm") en begin daar. Je voortgang in Safari gaat niet mee.</p>' : ''}
      <div class="welkom-knoppen"><button class="knop hoofd" id="begin-les">Begin met les 1</button><button class="tekstknop" id="kijk">Eerst rondkijken</button></div>
    </div>`, { klasse: 'eerste' });
  const verder = (f) => () => { S.welkom = true; bewaar(); f(); };
  $('#begin-les').onclick = verder(() => start({ soort: 'eenheid', slug: onderwerpen()[0].slug, i: 0 }));
  $('#kijk').onclick = verder(thuis);
}
function geenCursus(tekst, opnieuw) {
  scherm(`<div class="midden">${mot('betrapt')}<h1>${opnieuw ? 'Geen verbinding' : 'Deze link werkt niet'}</h1><p>${tekst}</p>${opnieuw ? '<button class="knop hoofd" id="nog-eens">Probeer opnieuw</button>' : ''}</div>`);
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
    if (eerst) return welkomCursus();
    if (!L && $('.thuis')) thuis();
    return;
  }
  if (!S.pw) return login();
  if (!S.data?.onderwerpen) { try { await haal(); } catch (e) { return e.code === 401 ? login('Vul je wachtwoord opnieuw in.') : login('Geen verbinding. Probeer het zo opnieuw.'); } }
  thuis();
  haal().then(() => { if (!L && $('.thuis')) thuis(); }).catch((e) => e.code === 401 && login('Je wachtwoord is gewijzigd. Vul het opnieuw in.'));
})();
