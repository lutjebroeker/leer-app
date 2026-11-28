// Voorgezaaide voortgang voor de demo, zodat een bezoeker meteen een tuin in verschillende fases ziet.
// Geen DOM, zodat het testbaar is. Beheersing vraagt dagen tot weken; dat kan een bezoeker niet afwachten.
import { plusDagen } from './srs.js';
import { LESSEN_PER_EENHEID as LESSEN } from './les.js';

// Per onderwerp (op volgorde): interval van de inzichten, dag waarop ze terugkomen, en lessen per eenheid.
const PLAN = [
  { interval: 16, reps: 4, terug: 6, lessen: [LESSEN, LESSEN] }, // bijna gemasterd
  { interval: 4, reps: 2, terug: 2, lessen: [LESSEN, 1], nuAanDeBeurt: 2 }, // groeit, twee om te herhalen
  { interval: 1, reps: 1, terug: 1, lessen: [LESSEN, 2] }, // net begonnen: alles één keer gezien
  null, // nog niet aan begonnen: hier start de eerste les
];

export function zaaiDemo(onderwerpen, vandaag) {
  const staten = {}, eenheden = {}, dagen = {};
  onderwerpen.forEach((o, i) => {
    const p = PLAN[i];
    if (!p) return;
    o.eenheden.flat().forEach((id, j) => {
      const nu = j < (p.nuAanDeBeurt ?? 0);
      staten[id] = { reps: p.reps, interval: p.interval, ease: 2.5, due: nu ? vandaag : plusDagen(vandaag, p.terug + (j % 3)) };
    });
    p.lessen.forEach((n, e) => { if (e < o.eenheden.length) eenheden[`${o.slug}:${e}`] = n; });
  });
  const xpPerDag = [40, 30, 50, 30, 40, 30];
  xpPerDag.forEach((xp, d) => { dagen[plusDagen(vandaag, -(d + 1))] = { xp, lessen: Math.round(xp / 15), klaar: true }; });
  return { staten, eenheden, dagen, xp: 260, langste: xpPerDag.length }; // 260 XP = groeifase 2
}

// Het eerste onderwerp waar nog niets in gedaan is: daar begint de eerste les.
export const eersteVerse = (onderwerpen, staten) => onderwerpen.find((o) => o.eenheden.flat().every((id) => !staten[id])) ?? onderwerpen[0];
