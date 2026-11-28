#!/usr/bin/env node
// Controleert een leerpad-bestand met precies dezelfde regels als de Leer-app bij het importeren.
// Gebruik: node scripts/valideer.mjs <bestand>.leerpad.json
// leerpad.js hiernaast is een kopie van de app (public/leerpad.js); niet met de hand aanpassen.
import { readFileSync } from 'node:fs';
import { leesTekst, controleerLeerpad, naarKaartjes } from './leerpad.js';

const pad = process.argv[2];
if (!pad) { console.error('Gebruik: node scripts/valideer.mjs <bestand>.leerpad.json'); process.exit(2); }
const { leerpad, fouten: leesFouten } = leesTekst(readFileSync(pad, 'utf8'));
const { fouten, waarschuwingen } = leesFouten ? { fouten: leesFouten, waarschuwingen: [] } : controleerLeerpad(leerpad);
for (const w of waarschuwingen) console.log('Opmerking: ' + w);
if (fouten.length) {
  console.log(`${fouten.length} fout${fouten.length === 1 ? '' : 'en'}:`);
  fouten.forEach((f, i) => console.log(`${i + 1}. ${f}`));
  process.exit(1);
}
const d = naarKaartjes(leerpad);
console.log(`In orde: "${d.titel}", ${d.onderwerpen.length} onderwerpen, ${d.kaarten.length} inzichten${d.gemaaktDoorAI ? ', gemaakt door AI zonder bron' : ''}.`);
