// Stelt lessen samen uit kaartjes met oefeningen. Puur: rng wordt meegegeven, geen DOM.
export const LESSEN_PER_EENHEID = 3;

export const schud = (a, rng = Math.random) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
// Korte naam van een inzicht: het eerste stuk van de titel dat lang genoeg is ("CCA-F" alleen zegt niets).
export const kortTitel = (t) => t.split(/,| — | - |: /).map((x) => x.trim()).find((x) => x.length >= 12) ?? t;
const uniekeNamen = (ks) => { const n = ks.map((k) => kortTitel(k.titel)); return ks.map((k, i) => (n.indexOf(n[i]) !== n.lastIndexOf(n[i]) ? k.titel : n[i])); };

// Een getypt antwoord nakijken: hoofdletters, accenten, leestekens, lidwoord en een tikfout tellen niet mee. Cijfers wel.
const kaal = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(de|het|een) (?=.)/, '');
const afstand = (a, b) => {
  let rij = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(rij[j] + 1, n[j - 1] + 1, rij[j - 1] + (a[i - 1] !== b[j - 1])); rij = n; }
  return rij[b.length];
};
export function klopt(getypt, antwoord) {
  const a = kaal(getypt), b = kaal(antwoord);
  if (!a) return false;
  if (a === b || a.replaceAll(' ', '') === b.replaceAll(' ', '')) return true;
  if (a.replace(/\D/g, '') !== b.replace(/\D/g, '') || a.slice(0, 2) !== b.slice(0, 2)) return false;
  return afstand(a, b) <= (b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0);
}
// Precies het woord, zonder tikfout: dan hoeft niemand nog op "Kijk na" te drukken.
export const precies = (getypt, antwoord) => !!kaal(getypt) && kaal(getypt) === kaal(antwoord);
// Een foute vraag komt terug met de antwoorden op een andere plek, anders onthoud je de knop in plaats van het woord.
export function opnieuw(x, rng = Math.random) {
  if (x.type === 'invullen') return { ...x, keuzes: schud(x.keuzes, rng) };
  if (!x.opties) return x;
  const opties = schud(x.opties, rng); return { ...x, opties, juist: opties.indexOf(x.opties[x.juist]) };
}
const teTypen = (antwoord) => antwoord.length <= 22 && antwoord.split(' ').length <= 3;

// Elke keer een andere zin: na n keer terughalen is zin n aan de beurt.
const zinVan = (k, keer) => { const z = [k.oef.invullen, ...(k.oef.zinnen ?? [])]; return z[(keer ?? 0) % z.length]; };
// Een extra zin mag de foute woorden van de eerste zin lenen; zijn eigen antwoord kan daar tussen staan.
export const woordKeuzes = ({ antwoord, afleiders }) => [antwoord, ...afleiders.filter((x) => x.toLowerCase() !== antwoord.toLowerCase())];
function oefening(type, k, pool, rng, keer = 0) {
  const o = { ...k.oef, invullen: { afleiders: k.oef.invullen.afleiders, ...zinVan(k, keer) } };
  if (type === 'terughalen' && !teTypen(o.invullen.antwoord)) type = 'invullen';
  if (type === 'situatie' && pool.filter((x) => x.id !== k.id).length < 3) type = 'invullen';
  if (type === 'meerkeuze') {
    const opties = schud(o.meerkeuze.opties.map((tekst, i) => ({ tekst, juist: i === 0 })), rng);
    return { type, id: k.id, vraag: o.meerkeuze.vraag, opties: opties.map((x) => x.tekst), juist: opties.findIndex((x) => x.juist), uitleg: o.meerkeuze.uitleg };
  }
  if (type === 'stelling') {
    const s = o.stellingen[Math.floor(rng() * o.stellingen.length)];
    return { type, id: k.id, tekst: s.tekst, waar: s.waar, uitleg: s.uitleg };
  }
  if (type === 'invullen') {
    const keuzes = schud(woordKeuzes(o.invullen), rng);
    return { type, id: k.id, zin: o.invullen.zin, antwoord: o.invullen.antwoord, keuzes, uitleg: k.kort };
  }
  if (type === 'terughalen') return { type, id: k.id, zin: o.invullen.zin, antwoord: o.invullen.antwoord, uitleg: k.kort };
  if (type === 'situatie') {
    const anderen = schud(pool.filter((x) => x.id !== k.id), rng).slice(0, 3);
    const opties = schud([k, ...anderen], rng);
    return { type, id: k.id, situatie: o.situatie, opties: uniekeNamen(opties), juist: opties.indexOf(k), uitleg: k.titel };
  }
  if (type === 'open') return { type, id: k.id, vraag: k.vraag, kern: k.kern, toepassing: k.toepassing };
  throw new Error('onbekend type ' + type);
}
const koppel = (ks, rng) => ({ type: 'koppel', ids: ks.map((k) => k.id), links: schud(ks.map((k, i) => ({ id: k.id, tekst: uniekeNamen(ks)[i] })), rng), rechts: schud(ks.map((k) => ({ id: k.id, tekst: k.kort })), rng) });
const nieuw = (k) => ({ type: 'nieuw', id: k.id, titel: k.titel, kort: k.kort, kern: k.kern, toepassing: k.toepassing, bron: k.bron, zin: k.oef.invullen.zin, antwoord: k.oef.invullen.antwoord });

// Eerste oefening per kaart hangt af van hoe goed je hem kent; daarna een tweede, moeilijkere ronde.
function soorten(staat) {
  const iv = staat?.interval ?? -1;
  if (iv < 0) return ['invullen', 'meerkeuze']; // Mot at het woord net op, dus eerst dat terug
  if (iv < 3) return ['terughalen', 'stelling'];
  if (iv < 7) return ['terughalen', 'situatie'];
  // Zit het, dan wisselt de vraag: herken je het in een situatie, kun je het zelf uitleggen, weet je het woord nog.
  return [['situatie', 'terughalen'], ['open', 'situatie'], ['terughalen', 'situatie']][(staat.keer ?? staat.reps ?? 0) % 3];
}

// In je allereerste les komt de vraag meteen: zo merk je binnen een halve minuut hoe het werkt.
const eersteLes = (staten) => (Object.keys(staten).length ? 2 : 1);
// Nieuwe inzichten: twee keer lezen, dan pas de eerste vraag. Terughalen werkt beter als er iets tussen zat.
function gespreid(ks, pool, rng, tussen = 2) { // tussen 1: meteen vragen
  const uit = [];
  ks.forEach((k, i) => { uit.push(nieuw(k)); if (i >= tussen - 1) uit.push(oefening('invullen', ks[i - tussen + 1], pool, rng)); });
  for (const k of ks.slice(Math.max(0, ks.length - tussen + 1))) uit.push(oefening('invullen', k, pool, rng));
  return uit;
}

// Les binnen een eenheid. pool = alle kaartjes van het onderwerp (voor foute opties bij situatie).
export function bouwLes(kaarten, pool, staten, rng = Math.random) {
  const ks = kaarten.filter((k) => k.oef);
  const items = [];
  const verse = ks.filter((k) => !staten[k.id]);
  for (const k of ks.filter((k) => staten[k.id])) items.push(oefening(soorten(staten[k.id])[0], k, pool, rng, staten[k.id].keer ?? staten[k.id].reps));
  items.push(...gespreid(verse, pool, rng, eersteLes(staten)));
  if (ks.length >= 3) items.push(koppel(schud(ks, rng).slice(0, 3), rng));
  for (const k of schud(ks, rng).slice(0, 3)) {
    const t = soorten(staten[k.id])[1];
    items.push(oefening(t, k, pool, rng));
  }
  const bekend = ks.filter((k) => staten[k.id]);
  if (bekend.length) items.push(oefening('open', schud(bekend, rng)[0], pool, rng));
  return items;
}

// De les van vandaag bij een leerdoel: eerst één ding terughalen, dan het nieuwe lezen, en dat pas vragen als er iets
// tussen zat. Wat weg is, vult die tussenruimte: zo haal je het nieuwe terug in plaats van het na te zeggen.
export function bouwDag(weg, nieuwe, pool, staten, rng = Math.random) {
  const items = weg.filter((k) => k.oef).map((k) => oefening(soorten(staten[k.id])[0], k, pool, rng, staten[k.id].keer ?? staten[k.id].reps));
  const ks = nieuwe.filter((k) => k.oef);
  if (!items.length || !ks.length) items.push(...gespreid(ks, pool, rng, eersteLes(staten)));
  else {
    const [eerst, ...rest] = items.splice(0), vraag = ks.map((k) => oefening('invullen', k, pool, rng));
    items.push(eerst, ...ks.map(nieuw), ...rest.slice(0, 2));
    vraag.forEach((v, i) => items.push(v, ...rest.slice(2 + i, i === vraag.length - 1 ? undefined : 3 + i)));
  }
  for (const k of schud(ks, rng)) items.push(oefening('meerkeuze', k, pool, rng));
  return items;
}

// De proef: weet je het ook op een willekeurig moment, zonder rijtje om uit te kiezen? Alleen wat je geleerd hebt,
// elk inzicht één keer, eerst wat het langst niet gevraagd is. Of het klopt in een situatie en of je het kunt uitleggen.
export const PROEF = 8;
export function bouwProef(kaarten, staten, rng = Math.random, max = PROEF) {
  const ks = schud(kaarten.filter((k) => k.oef && staten[k.id]), rng).sort((a, b) => staten[b.id].interval - staten[a.id].interval).slice(0, max);
  return schud(ks, rng).map((k, i) => oefening(['terughalen', 'situatie', 'open'][i % 3], k, kaarten, rng, (staten[k.id].keer ?? 0) + 1));
}

// Herhaalles: wat aan de beurt is, over alle onderwerpen heen, het langst wachtende eerst. Bewust kort.
export const HERHAAL_MAX = 5;
export function bouwHerhaling(alle, staten, vandaag, rng = Math.random, max = HERHAAL_MAX) {
  return alle.filter((k) => k.oef && staten[k.id] && staten[k.id].due <= vandaag)
    .sort((a, b) => staten[a.id].due.localeCompare(staten[b.id].due)).slice(0, max)
    .map((k) => oefening(soorten(staten[k.id])[0], k, alle, rng, staten[k.id].keer ?? staten[k.id].reps));
}
