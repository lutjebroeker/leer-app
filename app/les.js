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

function oefening(type, k, pool, rng) {
  const o = k.oef;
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
    const keuzes = schud([o.invullen.antwoord, ...o.invullen.afleiders], rng);
    return { type, id: k.id, zin: o.invullen.zin, antwoord: o.invullen.antwoord, keuzes, uitleg: k.kort };
  }
  if (type === 'situatie') {
    const anderen = schud(pool.filter((x) => x.id !== k.id), rng).slice(0, 3);
    const opties = schud([k, ...anderen], rng);
    return { type, id: k.id, situatie: o.situatie, opties: uniekeNamen(opties), juist: opties.indexOf(k), uitleg: k.titel };
  }
  if (type === 'open') return { type, id: k.id, vraag: k.vraag, kern: k.kern, toepassing: k.toepassing };
  throw new Error('onbekend type ' + type);
}
const koppel = (ks, rng) => ({ type: 'koppel', ids: ks.map((k) => k.id), links: schud(ks.map((k, i) => ({ id: k.id, tekst: uniekeNamen(ks)[i] })), rng), rechts: schud(ks.map((k) => ({ id: k.id, tekst: k.kort })), rng) });
const nieuw = (k) => ({ type: 'nieuw', id: k.id, titel: k.titel, kort: k.kort, kern: k.kern, toepassing: k.toepassing, bron: k.bron });

// Eerste oefening per kaart hangt af van hoe goed je hem kent; daarna een tweede, moeilijkere ronde.
function soorten(staat) {
  const iv = staat?.interval ?? -1;
  if (iv < 0) return ['meerkeuze', 'stelling'];
  if (iv < 3) return ['stelling', 'invullen'];
  if (iv < 14) return ['invullen', 'situatie'];
  return ['situatie', 'open'];
}

// Les binnen een eenheid. pool = alle kaartjes van het onderwerp (voor foute opties bij situatie).
export function bouwLes(kaarten, pool, staten, rng = Math.random) {
  const ks = kaarten.filter((k) => k.oef);
  const items = [];
  for (const k of ks) {
    if (!staten[k.id]) items.push(nieuw(k));
    items.push(oefening(soorten(staten[k.id])[0], k, pool, rng));
  }
  if (ks.length >= 3) items.push(koppel(schud(ks, rng).slice(0, 3), rng));
  for (const k of schud(ks, rng).slice(0, 3)) {
    const t = soorten(staten[k.id])[1];
    items.push(oefening(t, k, pool, rng));
  }
  const bekend = ks.filter((k) => staten[k.id]);
  if (bekend.length) items.push(oefening('open', schud(bekend, rng)[0], pool, rng));
  return items;
}

// Herhaalles: kaartjes die aan de beurt zijn, over alle onderwerpen heen.
export function bouwHerhaling(alle, staten, vandaag, rng = Math.random, max = 8) {
  const due = alle.filter((k) => k.oef && staten[k.id] && staten[k.id].due <= vandaag)
    .sort((a, b) => staten[a.id].due.localeCompare(staten[b.id].due)).slice(0, max);
  const items = due.map((k) => oefening(soorten(staten[k.id])[0] === 'meerkeuze' ? 'stelling' : soorten(staten[k.id])[0], k, alle, rng));
  if (due.length >= 3) items.splice(Math.min(3, items.length), 0, koppel(schud(due, rng).slice(0, 3), rng));
  if (due.length) items.push(oefening('open', due[0], alle, rng));
  return items;
}
