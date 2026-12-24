// Het leerpad-formaat (leer-leerpad/1): wat mensen zelf maken (met de skill, de plugin of een prompt)
// en in de app importeren. Hier staat de controle en de omzetting naar de vorm die de app gebruikt.
// Geen DOM en geen Node-modules: draait in de browser, in de tests en in het valideer-script van de skill.
// Spec voor mensen: open/skill/leerpad-maken/formaat.md. Houd die twee gelijk.

export const FORMAAT = 'leer-leerpad/1';
const MAX = { onderwerpen: 30, inzichten: 400, bytes: 3_000_000 };
const LIMIET = { titel: 100, kort: 120, naam: 60, kern: 1200, tekst: 600 };
const EENHEID = 5; // inzichten per eenheid

export const slugVan = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'leerpad';
const tekst = (x) => typeof x === 'string' && x.trim().length > 0;
const kortGenoeg = (x, n) => tekst(x) && x.length <= n;
const uniek = (a) => new Set(a.map((x) => String(x).trim().toLowerCase())).size === a.length;

// De oefeningen van één inzicht. Geeft een lijst met fouten in gewone taal (leeg = goed).
// Wordt ook gebruikt door scripts/build-cards.mjs, zodat Jelles vault-kaartjes dezelfde regels volgen.
export function controleerOefeningen(o) {
  const f = [];
  if (!kortGenoeg(o.kort, LIMIET.kort)) f.push(`"kort" ontbreekt of is langer dan ${LIMIET.kort} tekens`);
  const m = o.meerkeuze;
  if (!tekst(m?.vraag)) f.push('"meerkeuze.vraag" ontbreekt');
  if (!Array.isArray(m?.opties) || m.opties.length !== 4 || m.opties.some((x) => !tekst(x))) f.push('"meerkeuze.opties" moet precies 4 teksten hebben (de eerste is de juiste)');
  else if (!uniek(m.opties)) f.push('"meerkeuze.opties" bevat twee keer dezelfde optie');
  const s = o.stellingen;
  if (!Array.isArray(s) || s.length < 2 || s.some((x) => !tekst(x?.tekst) || typeof x.waar !== 'boolean')) f.push('"stellingen" moet minstens 2 stellingen hebben, elk met "tekst" en "waar": true of false');
  else if (!s.some((x) => x.waar) || !s.some((x) => !x.waar)) f.push('"stellingen" moet minstens één ware en één onware stelling hebben');
  const i = o.invullen;
  if (!tekst(i?.zin) || i.zin.split('___').length !== 2) f.push('"invullen.zin" moet precies één ___ hebben (drie lage streepjes)');
  if (!tekst(i?.antwoord) || !Array.isArray(i?.afleiders) || i.afleiders.length < 2 || i.afleiders.some((x) => !tekst(x))) f.push('"invullen" heeft een "antwoord" en minstens 2 "afleiders" nodig');
  else if (!uniek([i.antwoord, ...i.afleiders])) f.push('"invullen.afleiders" mag het antwoord of elkaar niet herhalen');
  if (o.zinnen !== undefined) {
    if (!Array.isArray(o.zinnen) || o.zinnen.length > 6) f.push('"zinnen" moet een lijst van maximaal 6 extra zinnen zijn');
    else o.zinnen.forEach((z, j) => {
      if (!tekst(z?.zin) || z.zin.split('___').length !== 2 || !tekst(z?.antwoord)) f.push(`"zinnen" ${j + 1}: heeft een "zin" met precies één ___ en een "antwoord" nodig`);
      if (z?.afleiders !== undefined && (!Array.isArray(z.afleiders) || z.afleiders.length < 2 || z.afleiders.some((x) => !tekst(x)) || !uniek([z.antwoord, ...z.afleiders]))) f.push(`"zinnen" ${j + 1}: "afleiders" moet minstens 2 andere woorden hebben`);
    });
  }
  if (!tekst(o.situatie) || o.situatie.length < 30) f.push('"situatie" ontbreekt of is korter dan 30 tekens');
  return f;
}

// De docent (optioneel): wie de lessen geeft. De foto komt in de opmaak terecht, dus dat mag alleen een
// ingesloten png, jpeg of webp zijn. Een oud veld `uiterlijk` (getekende docent) wordt genegeerd.
const ZIN_SOORTEN = ['welkom', 'goed', 'fout', 'klaar'];
const MAX_FOTO = 200_000; // tekens; de foto staat in localStorage, samen met het leerpad
const plaatje = (x) => typeof x === 'string' && x.length <= MAX_FOTO && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
const isKleur = (x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export function controleerDocent(d) {
  if (!isObject(d)) return ['"docent" moet een object zijn met minstens een "naam"'];
  const f = [];
  if (!kortGenoeg(d.naam, 40)) f.push('"docent.naam" ontbreekt of is langer dan 40 tekens');
  if (d.rol !== undefined && !kortGenoeg(d.rol, 40)) f.push('"docent.rol" moet tekst zijn van maximaal 40 tekens');
  if (d.foto !== undefined && !plaatje(d.foto)) f.push(`"docent.foto" moet een ingesloten png, jpeg of webp zijn (data:image/...;base64,...) van maximaal ${MAX_FOTO / 1000}.000 tekens`);
  const z = d.zinnen;
  if (z !== undefined && !isObject(z)) f.push('"docent.zinnen" moet een object zijn met "welkom", "goed", "fout" en/of "klaar"');
  else if (z) for (const k of ZIN_SOORTEN) if (z[k] !== undefined && (!Array.isArray(z[k]) || !z[k].length || z[k].length > 20 || z[k].some((x) => !kortGenoeg(x, 120)))) f.push(`"docent.zinnen.${k}" moet een lijst van 1 tot 20 zinnen zijn, elk maximaal 120 tekens`);
  return f;
}
// Het merk (optioneel): naam, kleur en logo van de cursusmaker, voor de hele app.
export function controleerMerk(m) {
  if (!isObject(m)) return ['"merk" moet een object zijn met minstens een "naam"'];
  const f = [];
  if (!kortGenoeg(m.naam, 40)) f.push('"merk.naam" ontbreekt of is langer dan 40 tekens');
  if (m.kleur !== undefined && !isKleur(m.kleur)) f.push('"merk.kleur" moet een kleur zijn als "#22577a"');
  if (m.logo !== undefined && !plaatje(m.logo)) f.push(`"merk.logo" moet een ingesloten png, jpeg of webp zijn (data:image/...;base64,...) van maximaal ${MAX_FOTO / 1000}.000 tekens`);
  if (m.link !== undefined && !(kortGenoeg(m.link, 300) && /^https:\/\/[^\s"'<>]+$/.test(m.link))) f.push('"merk.link" moet een webadres zijn dat begint met https://');
  if (m.linkTekst !== undefined && !kortGenoeg(m.linkTekst, 40)) f.push('"merk.linkTekst" moet tekst zijn van maximaal 40 tekens');
  return f;
}
// Het leerdoel (optioneel): waar je het voor gaat gebruiken, met welke onderwerpen, en wanneer het moet zitten.
// De app stelt het voor; de gebruiker bevestigt of past aan. `namen` zijn de onderwerpen in het leerpad.
const isDatum = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x);
export function controleerDoel(d, namen) {
  if (!isObject(d)) return ['"doel" moet een object zijn met minstens "waarvoor"'];
  const f = [];
  if (!kortGenoeg(d.waarvoor, 160)) f.push('"doel.waarvoor" ontbreekt of is langer dan 160 tekens');
  if (d.bron !== undefined && !kortGenoeg(d.bron, 160)) f.push('"doel.bron" moet tekst zijn van maximaal 160 tekens');
  if (d.datum !== undefined && !isDatum(d.datum)) f.push('"doel.datum" moet een datum zijn als "2027-01-31"');
  if (d.weken !== undefined && !(Number.isInteger(d.weken) && d.weken >= 1 && d.weken <= 26)) f.push('"doel.weken" moet een heel getal van 1 tot 26 zijn');
  if (d.onderwerpen !== undefined) {
    if (!Array.isArray(d.onderwerpen) || !d.onderwerpen.length) f.push('"doel.onderwerpen" moet een lijst met onderwerpnamen zijn');
    else for (const n of d.onderwerpen) if (!namen.includes(n)) f.push(`"doel.onderwerpen" noemt "${String(n).slice(0, 60)}", maar zo heet geen onderwerp in dit leerpad`);
  }
  return f;
}
// Alleen de bekende velden, zodat er niets onbekends in de opslag of een download belandt.
const kies = (o, velden) => Object.fromEntries(velden.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const schoonDoel = (d) => kies(d, ['waarvoor', 'onderwerpen', 'datum', 'weken', 'bron']);
const schoneDocent = (d) => ({
  ...kies(d, ['naam', 'rol', 'foto']),
  ...(d.zinnen ? { zinnen: kies(d.zinnen, ZIN_SOORTEN) } : {}),
});

const plek = (oi, o, ii, z) => `Onderwerp ${oi + 1}${tekst(o?.naam) ? ` "${o.naam.slice(0, 40)}"` : ''}${ii === undefined ? '' : `, inzicht ${ii + 1}${tekst(z?.titel) ? ` "${z.titel.slice(0, 50)}"` : ''}`}`;

// Controleert een leerpad. Geeft { fouten: [...], waarschuwingen: [...] }.
export function controleerLeerpad(p) {
  const fouten = [], waarschuwingen = [];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { fouten: ['Dit is geen leerpad: verwacht een JSON-object met "titel" en "onderwerpen".'], waarschuwingen };
  if (p.formaat !== undefined && p.formaat !== FORMAAT) waarschuwingen.push(`"formaat" is "${p.formaat}", deze app kent "${FORMAAT}". Ik probeer het toch.`);
  if (!kortGenoeg(p.titel, LIMIET.titel)) fouten.push(`"titel" van het leerpad ontbreekt of is langer dan ${LIMIET.titel} tekens`);
  if (p.gemaaktDoorAI !== undefined && typeof p.gemaaktDoorAI !== 'boolean') fouten.push('"gemaaktDoorAI" moet true of false zijn');
  for (const veld of ['beschrijving', 'bron']) if (p[veld] !== undefined && !kortGenoeg(p[veld], LIMIET.kern)) fouten.push(`"${veld}" van het leerpad moet tekst zijn`);
  if (p.docent !== undefined) fouten.push(...controleerDocent(p.docent));
  if (p.merk !== undefined) fouten.push(...controleerMerk(p.merk));
  if (p.mot !== undefined && typeof p.mot !== 'boolean') fouten.push('"mot" moet true of false zijn');
  if (p.taal !== undefined && !(typeof p.taal === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(p.taal))) fouten.push('"taal" moet een taalcode zijn als "it-IT" of "en-GB"');
  const ow = p.onderwerpen;
  if (!Array.isArray(ow) || !ow.length) { fouten.push('"onderwerpen" ontbreekt of is leeg'); return { fouten, waarschuwingen }; }
  if (ow.length > MAX.onderwerpen) fouten.push(`Te veel onderwerpen: ${ow.length}, maximaal ${MAX.onderwerpen}`);
  const namen = [], titels = new Map();
  let totaal = 0;
  ow.forEach((o, oi) => {
    if (!o || typeof o !== 'object') return fouten.push(`${plek(oi)}: is geen object`);
    if (!kortGenoeg(o.naam, LIMIET.naam)) fouten.push(`${plek(oi, o)}: "naam" ontbreekt of is langer dan ${LIMIET.naam} tekens`);
    else namen.push(o.naam);
    if (o.intro !== undefined && !kortGenoeg(o.intro, LIMIET.kern)) fouten.push(`${plek(oi, o)}: "intro" moet tekst zijn van maximaal ${LIMIET.kern} tekens`);
    if (o.kern !== undefined && (!Array.isArray(o.kern) || o.kern.some((k) => !kortGenoeg(k, LIMIET.tekst)))) fouten.push(`${plek(oi, o)}: "kern" moet een lijst met korte zinnen zijn`);
    if (!Array.isArray(o.inzichten) || !o.inzichten.length) return fouten.push(`${plek(oi, o)}: "inzichten" ontbreekt of is leeg`);
    if (o.inzichten.length < 4) waarschuwingen.push(`${plek(oi, o)}: maar ${o.inzichten.length} inzichten. Vanaf 4 kan de app ook situatievragen stellen.`);
    o.inzichten.forEach((z, ii) => {
      totaal++;
      const waar = plek(oi, o, ii, z);
      if (!z || typeof z !== 'object') return fouten.push(`${waar}: is geen object`);
      if (!kortGenoeg(z.titel, LIMIET.titel)) fouten.push(`${waar}: "titel" ontbreekt of is langer dan ${LIMIET.titel} tekens`);
      else if (titels.has(z.titel.trim().toLowerCase())) fouten.push(`${waar}: de titel komt al voor bij ${titels.get(z.titel.trim().toLowerCase())}. Elke titel moet uniek zijn, want de app onthoudt je voortgang per titel.`);
      else titels.set(z.titel.trim().toLowerCase(), waar);
      if (!kortGenoeg(z.kern, LIMIET.kern)) fouten.push(`${waar}: "kern" ontbreekt of is langer dan ${LIMIET.kern} tekens`);
      if (!kortGenoeg(z.vraag, LIMIET.tekst)) fouten.push(`${waar}: "vraag" (de open overhoorvraag) ontbreekt`);
      for (const veld of ['inDePraktijk', 'doe', 'bron', 'uitspraak']) if (z[veld] !== undefined && !kortGenoeg(z[veld], LIMIET.kern)) fouten.push(`${waar}: "${veld}" moet tekst zijn`);
      for (const f of controleerOefeningen(z)) fouten.push(`${waar}: ${f}`);
    });
  });
  if (p.doel !== undefined) fouten.push(...controleerDoel(p.doel, namen));
  if (!uniek(namen)) fouten.push('Twee onderwerpen hebben dezelfde naam');
  if (totaal > MAX.inzichten) fouten.push(`Te veel inzichten: ${totaal}, maximaal ${MAX.inzichten}. Splits het in meerdere leerpaden.`);
  return { fouten, waarschuwingen };
}

// Haalt het leerpad uit geplakte tekst: chatbots zetten er vaak ```json en uitleg omheen.
export function leesTekst(t) {
  if (typeof t !== 'string' || !t.trim()) return { fouten: ['Er is niets geplakt.'] };
  if (t.length > MAX.bytes) return { fouten: [`Het bestand is te groot (maximaal ${MAX.bytes / 1e6} MB).`] };
  const blokken = losseObjecten(t);
  if (!blokken.length) return { fouten: ['Ik zie geen JSON in deze tekst. Een leerpad begint met { en eindigt met }.'] };
  const delen = [];
  let afgebroken = false, fout = '';
  for (const b of blokken) {
    const p = leesObject(b.tekst) ?? (b.gesloten ? null : leesObject(b.tot));
    if (p === null) { fout ||= b.gesloten ? 'Er zit een typfout in, vaak een komma of aanhalingsteken' : 'Het antwoord is afgebroken voordat er één heel inzicht in stond'; continue; }
    if (!b.gesloten) afgebroken = true;
    if (isObject(p)) delen.push(p);
  }
  const heel = delen.filter((d) => Array.isArray(d.onderwerpen) || d.titel);
  if (!heel.length) return delen.length === 1 && !fout ? { leerpad: delen[0] } : { fouten: [`De JSON is niet geldig. ${fout || 'Ik vind geen "titel" en "onderwerpen"'}. Vraag de chatbot om het hele codeblok opnieuw.`] };
  if (fout) return { fouten: [`De JSON is niet geldig. ${fout}. Vraag de chatbot om het hele codeblok opnieuw.`] };
  return { leerpad: heel.length === 1 ? heel[0] : voegSamen(heel), ...(afgebroken ? { afgebroken } : {}) };
}
const leesObject = (s) => {
  if (!s) return null;
  try { return JSON.parse(s); } catch { /* chatbots laten vaak een komma na het laatste element staan */ }
  try { return JSON.parse(s.replace(/,(\s*[}\]])/g, '$1')); } catch { return null; }
};
// Losse { ... } in een tekst. Een object dat niet sluit is een afgebroken antwoord: `tot` is dan alles tot en met
// het laatste hele inzicht, netjes afgesloten.
function losseObjecten(t) {
  const uit = [];
  let begin = -1, stapel = [], str = false, tot = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (begin < 0) { if (c === '{') { begin = i; stapel = ['}']; str = false; tot = ''; } continue; }
    if (str) { if (c === '\\') i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === '{') stapel.push('}');
    else if (c === '[') stapel.push(']');
    else if (c === '}' || c === ']') {
      stapel.pop();
      if (!stapel.length) { uit.push({ tekst: t.slice(begin, i + 1), gesloten: true }); begin = -1; }
      else if (c === '}' && stapel.join('') === '}]}]') tot = t.slice(begin, i + 1) + [...stapel].reverse().join('');
    }
  }
  if (begin >= 0) uit.push({ tekst: t.slice(begin), gesloten: false, tot });
  return uit;
}
// Een lang leerpad komt soms in stukken: onderwerpen met dezelfde naam worden één, een dubbel inzicht telt één keer.
function voegSamen(delen) {
  const uit = { ...delen[0], onderwerpen: [] }, op = new Map(), titels = new Set();
  for (const o of delen.flatMap((d) => (Array.isArray(d.onderwerpen) ? d.onderwerpen : []))) {
    const inz = (Array.isArray(o?.inzichten) ? o.inzichten : []).filter((z) => { const n = String(z?.titel).trim().toLowerCase(); return !titels.has(n) && titels.add(n); });
    const al = op.get(o?.naam);
    if (al) al.inzichten.push(...inz);
    else if (inz.length) { const n = { ...o, inzichten: inz }; op.set(o?.naam, n); uit.onderwerpen.push(n); }
  }
  return uit;
}
// Haalt uit een afgekeurd leerpad wat wél goed is: te lange korte zinnen worden ingekort en een inzicht dat dan
// nog fouten heeft gaat eruit. Geeft null als er te weinig overblijft om mee te leren.
export function red(p) {
  if (!isObject(p) || !Array.isArray(p.onderwerpen)) return null;
  const knip = (s, n) => (typeof s === 'string' && s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s);
  const weg = [], titels = new Set(), namen = new Set();
  const onderwerpen = p.onderwerpen.filter(isObject).map((o) => ({
    naam: knip(o.naam, LIMIET.naam), ...(kortGenoeg(o.intro, LIMIET.kern) ? { intro: o.intro } : {}),
    ...(Array.isArray(o.kern) ? { kern: o.kern.filter((k) => kortGenoeg(k, LIMIET.tekst)) } : {}),
    inzichten: (Array.isArray(o.inzichten) ? o.inzichten : []).filter(isObject).map((z) => ({ ...z, kort: knip(z.kort, LIMIET.kort) })).filter((z) => {
      const los = controleerLeerpad({ titel: 'x', onderwerpen: [{ naam: 'x', inzichten: [z] }] }).fouten, n = String(z.titel).trim().toLowerCase();
      if (los.length || titels.has(n)) { weg.push(tekst(z.titel) ? z.titel : 'een inzicht zonder titel'); return false; }
      return titels.add(n);
    }),
  })).filter((o) => o.inzichten.length && tekst(o.naam) && !namen.has(o.naam.trim().toLowerCase()) && namen.add(o.naam.trim().toLowerCase()));
  const uit = { formaat: FORMAAT, titel: tekst(p.titel) ? knip(p.titel, LIMIET.titel) : 'Mijn leerpad', gemaaktDoorAI: p.gemaaktDoorAI === true, onderwerpen };
  for (const veld of ['beschrijving', 'bron']) if (kortGenoeg(p[veld], LIMIET.kern)) uit[veld] = p[veld];
  if (p.docent !== undefined && !controleerDocent(p.docent).length) uit.docent = p.docent;
  if (p.merk !== undefined && !controleerMerk(p.merk).length) uit.merk = p.merk;
  if (typeof p.mot === 'boolean') uit.mot = p.mot;
  if (p.doel !== undefined && !controleerDoel(p.doel, onderwerpen.map((o) => o.naam)).length) uit.doel = p.doel;
  const n = onderwerpen.reduce((a, o) => a + o.inzichten.length, 0);
  return n >= 3 && !controleerLeerpad(uit).fouten.length ? { leerpad: uit, weg, over: n } : null;
}

// Zet een (gecontroleerd) leerpad om naar de vorm van cards.json. Id's, slugs en eenheden maakt de app
// zelf; wat in het bestand staat wordt daarvoor niet gebruikt. Volgorde blijft die van de maker.
export function naarKaartjes(p, gemaakt = new Date().toISOString()) {
  const kaarten = [];
  const onderwerpen = p.onderwerpen.map((o) => {
    const ids = o.inzichten.map((z) => {
      // Voorvoegsel, zodat een titel als "toString" of "constructor" nooit een ingebouwde
      // eigenschap van een JavaScript-object raakt (de voortgang staat in gewone objecten).
      const id = 'i:' + z.titel.trim();
      kaarten.push({
        id, titel: z.titel.trim(), vraag: z.vraag.trim(), kern: z.kern.trim(), toepassing: z.inDePraktijk?.trim() ?? '', ...(z.doe?.trim() ? { doe: z.doe.trim() } : {}), ...(z.uitspraak?.trim() ? { uitspraak: z.uitspraak.trim() } : {}),
        bron: (z.bron ?? p.bron ?? '').trim(), pad: '', onderwerp: o.naam, kort: z.kort.trim(),
        oef: { meerkeuze: z.meerkeuze, stellingen: z.stellingen, invullen: z.invullen, ...(z.zinnen ? { zinnen: z.zinnen } : {}), situatie: z.situatie },
      });
      return id;
    });
    const n = Math.max(1, Math.ceil(ids.length / EENHEID));
    const eenheden = Array.from({ length: n }, (_, i) => ids.slice(Math.round((i * ids.length) / n), Math.round(((i + 1) * ids.length) / n)));
    return { naam: o.naam, slug: slugVan(o.naam), intro: o.intro?.trim() ?? '', kern: o.kern ?? [], alGedaan: [], eenheden };
  });
  // twee onderwerpnamen die dezelfde slug geven ("AI!" en "AI?") krijgen een nummer
  const gezien = new Set();
  for (const o of onderwerpen) { let s = o.slug, n = 2; while (gezien.has(s)) s = `${o.slug}-${n++}`; o.slug = s; gezien.add(s); }
  return { gemaakt, titel: p.titel.trim(), beschrijving: p.beschrijving?.trim?.() ?? '', gemaaktDoorAI: p.gemaaktDoorAI === true, ...(p.mot === false ? { mot: false } : {}), ...(p.taal ? { taal: p.taal } : {}), ...(p.merk ? { merk: kies(p.merk, ['naam', 'kleur', 'logo', 'link', 'linkTekst']) } : {}), ...(p.docent ? { docent: schoneDocent(p.docent) } : {}), ...(p.doel ? { doel: schoonDoel(p.doel) } : {}), onderwerpen, kaarten };
}

// Terug naar het leerpad-formaat, om een pad als bestand te bewaren en te delen.
export function naarLeerpad(d) {
  const kaart = new Map(d.kaarten.map((k) => [k.id, k]));
  const bronnen = new Set(d.kaarten.map((k) => k.bron));
  const bron = bronnen.size === 1 ? [...bronnen][0] : '';
  return {
    formaat: FORMAAT, titel: d.titel ?? 'Leerpad', ...(d.beschrijving ? { beschrijving: d.beschrijving } : {}),
    ...(bron ? { bron } : {}), gemaaktDoorAI: d.gemaaktDoorAI === true,
    ...(d.mot === false ? { mot: false } : {}), ...(d.taal ? { taal: d.taal } : {}), ...(d.merk ? { merk: d.merk } : {}), ...(d.docent ? { docent: d.docent } : {}), ...(d.doel ? { doel: d.doel } : {}),
    onderwerpen: d.onderwerpen.filter((o) => o.eenheden.length).map((o) => ({
      naam: o.naam, ...(o.intro ? { intro: o.intro } : {}), ...(o.kern?.length ? { kern: o.kern } : {}),
      inzichten: o.eenheden.flat().map((id) => kaart.get(id)).filter((k) => k?.oef).map((k) => ({
        titel: k.titel, kort: k.kort, kern: k.kern, ...(k.toepassing ? { inDePraktijk: k.toepassing } : {}), ...(k.doe ? { doe: k.doe } : {}), ...(k.uitspraak ? { uitspraak: k.uitspraak } : {}), vraag: k.vraag,
        ...(k.bron && k.bron !== bron ? { bron: k.bron } : {}), ...k.oef,
      })),
    })),
  };
}
