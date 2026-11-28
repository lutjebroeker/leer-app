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
  let { reps = 0, interval = 0, ease = 2.5 } = staat ?? {};
  if (grade === 0) {
    reps = 0; interval = 1; ease = Math.max(1.3, ease - 0.2);
  } else if (grade === 1) {
    reps = Math.max(1, reps); interval = Math.max(1, Math.round(Math.max(interval, 1) * 1.2)); ease = Math.max(1.3, ease - 0.05);
  } else {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
    ease += 0.05;
  }
  return { reps, interval, ease, due: plusDagen(vandaag, interval) };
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

export function streak(dagen, vandaag) {
  let dag = dagen[vandaag]?.klaar ? vandaag : plusDagen(vandaag, -1);
  let n = 0;
  while (dagen[dag]?.klaar) { n++; dag = plusDagen(dag, -1); }
  return n;
}

export function sterkte(kaarten, staten) {
  let nieuw = 0, lerend = 0, vast = 0;
  for (const k of kaarten) {
    const s = staten[k.id];
    if (!s) nieuw++; else if (s.interval >= 7) vast++; else lerend++;
  }
  return { nieuw, lerend, vast };
}

// ---- beheersing ----
// Niveau 0..5 per groep kaartjes, alleen op vastgehouden kennis (interval), niet op hoe vaak je de app opende.
// Niveau L is bereikt als minstens 80% van de kaartjes de drempel haalt.
export const DREMPELS = [null, 0, 3, 7, 14, 30]; // 1 = allemaal gezien, 5 = gemasterd (30+ dagen)
export const NIVEAUNAMEN = ['Nog niet begonnen', 'Gezien', 'Aan het leren', 'Blijft hangen', 'Stevig', 'Gemasterd'];
export function niveau(ids, staten) {
  if (!ids.length) return 0;
  let n = 0;
  for (let L = 1; L <= 5; L++) {
    const ok = ids.filter((id) => staten[id] && staten[id].interval >= DREMPELS[L]).length;
    if (ok / ids.length >= 0.8) n = L; else break;
  }
  return n;
}
// 0..1 voortgang richting het volgende niveau (voor de ring/balk).
export function naarVolgend(ids, staten) {
  const L = niveau(ids, staten);
  if (L >= 5 || !ids.length) return 1;
  const ok = ids.filter((id) => staten[id] && staten[id].interval >= DREMPELS[L + 1]).length;
  return Math.min(1, ok / ids.length / 0.8);
}

// ---- XP en dagdoel ----
export const DAGDOEL = 30;
export function lesXP(resultaten) {
  const eerste = resultaten.filter((r) => r.poging === 1);
  const goed = eerste.filter((r) => r.goed).length;
  const perfect = eerste.length > 0 && goed === eerste.length;
  return { basis: 10, goed, bonus: perfect ? 5 : 0, totaal: 10 + goed + (perfect ? 5 : 0), perfect };
}
// Cijfer per kaart na een les, alleen uit eerste pogingen (een herkansing komt nadat het antwoord al getoond is).
// Open vraag telt als eigen oordeel. 2 = alle eerste pogingen goed, 1 = gemengd, 0 = alle eerste pogingen fout.
export function cijferPerKaart(resultaten) {
  const per = {};
  for (const r of resultaten) if ((r.poging ?? 1) === 1) (per[r.id] ??= []).push(r);
  const uit = {};
  for (const [id, rs] of Object.entries(per)) {
    const open = rs.find((r) => r.type === 'open');
    if (open) { uit[id] = open.cijfer; continue; }
    const fout = rs.some((r) => !r.goed), goed = rs.some((r) => r.goed);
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

// ---- figuur: groeit met totaal XP ----
export const GROEI = [0, 60, 200, 500, 1000, 2000];
export const GROEINAMEN = ['Zaadje', 'Kiemplant', 'Jonge wortel', 'Wortel', 'Grote wortel', 'Gouden wortel'];
export const groeifase = (xp) => GROEI.filter((g) => xp >= g).length - 1;
