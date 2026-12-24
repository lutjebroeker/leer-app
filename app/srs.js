// Herhaallogica (vereenvoudigd SM-2). Geen DOM, zodat het testbaar is.
export const DAGLIMIET = 10;

export const dagString = (d = new Date()) => {
  const j = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${j}-${m}-${dd}`;
};
export const plusDagen = (datum, n) => {
  const [j, m, d] = datum.split('-').map(Number);
  return dagString(new Date(j, m - 1, d + n));
};

// grade: 0 = fout, 1 = moeizaam, 2 = wist ik
export function beoordeel(staat, grade, vandaag) {
  let { reps = 0, interval = 0, ease = 2.5, keer = reps, mis = 0 } = staat ?? {}; // keer: hoe vaak gezien, ook na een fout. mis: hoe vaak fout sinds het zat
  if (grade === 0) {
    reps = 0; interval = 1; ease = Math.max(1.3, ease - 0.2); mis++;
  } else if (grade === 1) {
    reps = Math.max(1, reps); interval = Math.max(1, Math.round(Math.max(interval, 1) * 1.2)); ease = Math.max(1.3, ease - 0.05);
  } else {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
    ease += 0.05;
    if (interval >= 7) mis = 0;
  }
  return { reps, interval, ease, keer: keer + 1, ...(mis ? { mis } : {}), due: plusDagen(vandaag, interval) };
}

// Vaste, herhaalbare volgorde voor nieuwe kaartjes (geen willekeur bij elke herlaad).
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };

export function kiesVandaag(kaarten, staten, vandaag, limiet = DAGLIMIET) {
  const teLaat = kaarten
    .filter((k) => staten[k.id] && staten[k.id].due <= vandaag)
    .sort((a, b) => staten[a.id].due.localeCompare(staten[b.id].due) || a.id.localeCompare(b.id));
  const nieuw = kaarten
    .filter((k) => !staten[k.id])
    .sort((a, b) => hash(a.id + vandaag) - hash(b.id + vandaag));
  return [...teLaat, ...nieuw].slice(0, limiet).map((k) => k.id);
}

export function sterkte(kaarten, staten) {
  let nieuw = 0, lerend = 0, vast = 0;
  for (const k of kaarten) {
    const s = staten[k.id];
    if (!s) nieuw++; else if (s.interval >= 7) vast++; else lerend++;
  }
  return { nieuw, lerend, vast };
}

// ---- wat Mot met een inzicht gedaan heeft ----
// 'nieuw' (nooit geoefend), 'weg' (aan de beurt), 'knaag' (de laatste 40% van het interval loopt) of 'heel'.
export function stand(staat, vandaag) {
  if (!staat) return 'nieuw';
  if (staat.due <= vandaag) return 'weg';
  return staat.interval >= 3 && plusDagen(vandaag, Math.floor(staat.interval * 0.4)) >= staat.due ? 'knaag' : 'heel';
}
export function telStanden(ids, staten, vandaag) {
  const n = { nieuw: 0, weg: 0, knaag: 0, heel: 0 };
  for (const id of ids) n[stand(staten[id], vandaag)]++;
  return n;
}
export const dagenTot = (datum, vandaag) => Math.round((new Date(`${datum}T12:00`) - new Date(`${vandaag}T12:00`)) / 864e5);

// Cijfer per kaart na een les, alleen uit eerste pogingen (een herkansing komt nadat het antwoord al getoond is).
// Open vraag telt als eigen oordeel, goed met een hint telt half. 2 = alle eerste pogingen goed, 1 = gemengd, 0 = alle eerste pogingen fout.
export function cijferPerKaart(resultaten) {
  const per = {};
  for (const r of resultaten) if ((r.poging ?? 1) === 1) (per[r.id] ??= []).push(r);
  const uit = {};
  for (const [id, rs] of Object.entries(per)) {
    const open = rs.find((r) => r.type === 'open');
    if (open) { uit[id] = open.cijfer; continue; }
    const fout = rs.some((r) => !r.goed || r.hulp), goed = rs.some((r) => r.goed);
    uit[id] = !fout ? 2 : goed ? 1 : 0;
  }
  return uit;
}

// Verwerk een les in de herhaalstanden. Een inzicht dat nog niet aan de beurt is, groeit niet mee
// (anders kun je op één dag "gemasterd" raken); een fout zet het wel altijd terug.
export function verwerkLes(staten, resultaten, vandaag) {
  const nieuw = { ...staten };
  for (const [id, c] of Object.entries(cijferPerKaart(resultaten))) {
    const s = staten[id];
    const aanDeBeurt = !s || s.due <= vandaag;
    if (aanDeBeurt || c === 0) nieuw[id] = beoordeel(s, c, vandaag);
  }
  return nieuw;
}
