// Het leerdoel: welke onderwerpen, tegen welke datum en waar je het voor gebruikt. Hier staat wat je er nu van
// onthoudt en wat je vandaag moet doen om het te halen. Geen DOM, zodat het testbaar is.
import { plusDagen, dagenTot, beoordeel } from './srs.js';

export const VAST = 7;        // een inzicht "zit" als je het een week of langer onthoudt
export const AANLOOP = 5;     // dagen tussen leren en zitten: terughalen na 1 en na 3 dagen, plus een dag speling
export const ACHTERSTAND = 8;  // zo veel woorden te laat: eerst terughalen, pas daarna iets nieuws
export const MAX_NIEUW = 8;   // meer nieuwe inzichten op één dag blijven niet hangen

const idsVoor = (slugs, onderwerpen) => onderwerpen.filter((o) => slugs.includes(o.slug)).flatMap((o) => o.eenheden.flat());

// nieuwVandaag: de id's die vandaag voor het eerst geleerd zijn.
export function planVan(doel, onderwerpen, staten, vandaag, nieuwVandaag = []) {
  const ids = idsVoor(doel.onderwerpen, onderwerpen);
  const nieuwIds = ids.filter((id) => !staten[id]);
  const weg = ids.filter((id) => staten[id]?.due <= vandaag).sort((a, b) => staten[a].due.localeCompare(staten[b].due));
  const vast = ids.filter((id) => staten[id]?.interval >= VAST).length;
  const dagenOver = dagenTot(doel.datum, vandaag);
  const gedaan = nieuwVandaag.filter((id) => ids.includes(id)).length;
  const nodig = Math.ceil((nieuwIds.length + gedaan) / Math.max(1, dagenOver - AANLOOP));
  const perDag = Math.min(MAX_NIEUW, nodig);
  const nieuw = weg.filter((id) => staten[id].due < vandaag).length >= ACHTERSTAND ? [] : nieuwIds.slice(0, Math.max(0, perDag - gedaan));
  return {
    totaal: ids.length, geleerd: ids.length - nieuwIds.length, vast, dagenOver, perDag, weg, nieuw,
    klaarVandaag: !weg.length && !nieuw.length,
    gehaald: ids.length > 0 && vast === ids.length, verlopen: dagenOver < 0,
    haalbaar: nodig <= MAX_NIEUW && (!nieuwIds.length || dagenOver >= AANLOOP),
  };
}
// Wat er de komende dagen aankomt als je elke dag doet wat er staat. Een schatting: ze gaat ervan uit dat je alles weet.
export function vooruit(doel, onderwerpen, staten, vandaag, dagen = 7, vandaagKlaar = true) {
  let st = { ...staten }; const uit = [];
  for (let i = 0; i <= dagen; i++) {
    const dag = plusDagen(vandaag, i), p = planVan(doel, onderwerpen, st, dag);
    if (i > 0) uit.push({ dag, terug: p.weg.length, nieuw: p.nieuw.length });
    if (i === 0 && vandaagKlaar) continue;
    for (const id of [...p.weg, ...p.nieuw]) st[id] = beoordeel(st[id], 2, dag);
  }
  return uit;
}
// De dag waarop alles zit als je dit tempo houdt.
export function klaarOp(doel, onderwerpen, staten, vandaag, max = 200) {
  let st = { ...staten };
  for (let i = 0; i <= max; i++) {
    const dag = plusDagen(vandaag, i), p = planVan(doel, onderwerpen, st, dag);
    if (p.gehaald) return dag;
    for (const id of [...p.weg, ...p.nieuw]) st[id] = beoordeel(st[id], 2, dag);
  }
  return null;
}
// De eerste datum die wel lukt, met hooguit `perDag` nieuwe per dag.
export const haalbareDatum = (nieuw, vandaag, perDag = MAX_NIEUW) => plusDagen(vandaag, Math.ceil(nieuw / perDag) + AANLOOP);

// Wat de app zelf voorstelt. Het liefst het doel dat bij het materiaal hoort (`data.doel`), anders alles, en bij
// veel materiaal het onderwerp waar je al in bezig bent. Zonder datum: twee nieuwe per dag.
export function voorstelVoor(data, onderwerpen, staten, vandaag) {
  if (!onderwerpen.length) return null;
  const d = data.doel ?? {};
  let slugs = onderwerpen.filter((o) => d.onderwerpen?.includes(o.naam)).map((o) => o.slug);
  if (!slugs.length) {
    const aantal = (o) => o.eenheden.flat().length;
    const alles = onderwerpen.reduce((n, o) => n + aantal(o), 0);
    const bezig = onderwerpen.find((o) => { const n = o.eenheden.flat().filter((id) => staten[id]).length; return n && n < aantal(o); });
    slugs = alles <= 40 ? onderwerpen.map((o) => o.slug) : [(bezig ?? onderwerpen[0]).slug];
  }
  const nieuw = idsVoor(slugs, onderwerpen).filter((id) => !staten[id]).length;
  let datum = d.datum ?? (d.weken ? plusDagen(vandaag, d.weken * 7) : haalbareDatum(nieuw, vandaag, 2));
  const eerste = haalbareDatum(nieuw, vandaag);
  if (datum < eerste) datum = eerste; // de datum van de maker is voorbij of te krap
  return { onderwerpen: slugs, datum, waarvoor: d.waarvoor ?? '', bron: d.bron ?? '' };
}
