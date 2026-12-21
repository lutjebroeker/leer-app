// Het leerdoel: welke onderwerpen, tegen welke datum en waar je het voor gebruikt. Hier staat wat je er nu van
// onthoudt en wat je vandaag moet doen om het te halen. Geen DOM, zodat het testbaar is.
import { plusDagen, dagenTot } from './srs.js';

export const VAST = 7;        // een inzicht "zit" als je het een week of langer onthoudt
export const AANLOOP = 5;     // dagen tussen leren en zitten: terughalen na 1 en na 3 dagen, plus een dag speling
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
  const nieuw = nieuwIds.slice(0, Math.max(0, perDag - gedaan));
  return {
    totaal: ids.length, geleerd: ids.length - nieuwIds.length, vast, dagenOver, perDag, weg, nieuw,
    klaarVandaag: !weg.length && !nieuw.length,
    gehaald: ids.length > 0 && vast === ids.length, verlopen: dagenOver < 0,
    haalbaar: nodig <= MAX_NIEUW && (!nieuwIds.length || dagenOver >= AANLOOP),
  };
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
