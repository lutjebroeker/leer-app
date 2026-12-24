// Een afbeelding om te bewaren of te delen als de cursus af is, in de kleur en naam van de cursusmaker.
// Getekend in de browser. Er staat alleen op wat de cursist zelf invult.
import { merkKleuren, STANDAARDKLEUR } from './merk.js';
import { LAGEN, VAK, MAP } from './mot.js';

const regels = (g, tekst, breed) => {
  const uit = ['']; for (const w of tekst.split(/\s+/)) { const t = `${uit.at(-1)} ${w}`.trim(); if (g.measureText(t).width > breed && uit.at(-1)) uit.push(w); else uit[uit.length - 1] = t; }
  return uit.slice(0, 4);
};
const laad = (src) => new Promise((ok) => { const b = new Image(); b.onload = () => ok(b); b.onerror = () => ok(null); b.src = src; });
async function tekenMot(g, x, y, breed) {
  const s = breed / VAK.b, nodig = LAGEN.filter(([n]) => /^(vleugel|betrapt$|spriet)/.test(n));
  const beelden = await Promise.all(nodig.map(([n]) => laad(`${MAP}${n}.webp`)));
  nodig.forEach(([, lx, ly, b, h], i) => beelden[i] && g.drawImage(beelden[i], x + (lx - VAK.x) * s, y + (ly - VAK.y) * s, b * s, h * s));
}
// metMot: staat Mot uit in deze cursus, dan ook hier.
export async function bewijs({ titel, merk, naam, aantal, datum, metMot }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = merkKleuren(merk?.kleur ?? STANDAARDKLEUR); c.width = 1200; c.height = 1200;
  await document.fonts?.load('800 90px Archivo').catch(() => {});
  g.fillStyle = k.vloer; g.fillRect(0, 0, 1200, 1200); g.fillStyle = k.inkt; g.textBaseline = 'top';
  const kop = (px) => { g.font = `800 ${px}px Archivo, Arial, sans-serif`; }, tekst = (px, dik = 400) => { g.font = `${dik} ${px}px -apple-system, "Segoe UI", Arial, sans-serif`; };
  let y = 90; const logo = merk?.logo && await laad(merk.logo);
  if (logo) { const s = Math.min(320 / logo.width, 110 / logo.height); g.drawImage(logo, 90, y, logo.width * s, logo.height * s); y += 150; }
  else if (merk) { tekst(40, 700); g.fillText(merk.naam, 90, y); y += 90; }
  y = Math.max(y, 260); if (naam) { tekst(44, 700); g.fillText(naam, 90, y); y += 80; }
  kop(104); for (const r of regels(g, titel, 1020)) { g.fillText(r, 90, y); y += 112; }
  y += 30; tekst(44); for (const r of regels(g, `${aantal} inzichten, en ze zitten erin: ik onthoud ze een week of langer.`, 1000)) { g.fillText(r, 90, y); y += 62; }
  tekst(36); g.fillText(datum, 90, 1080);
  if (metMot) await tekenMot(g, 700, 770, 440);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
