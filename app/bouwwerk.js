// Het bouwwerk: elk inzicht is een stapel stenen op één bouwplaat. Een stapel krijgt een steen per
// herhaaldrempel die het inzicht haalt (gezien, 3, 7, 14 en 30 dagen), dus wat je onthoudt bouwt zichzelf.
// Een inzicht dat aan de beurt is, heeft een losse bovenste steen. Onderwerpen liggen naast elkaar in
// tinten van één merkkleur. Zonder DOM: geeft een SVG-string terug, zodat het getest kan worden.
import { DREMPELS } from './srs.js';

export const MAX_STENEN = 5;
// 0..5 stenen voor één inzicht, uit zijn herhaalinterval.
export function stenenVan(staat) {
  if (!staat) return 0;
  let n = 0;
  for (let L = 1; L <= MAX_STENEN; L++) if (staat.interval >= DREMPELS[L]) n = L;
  return n;
}

// Tinten per onderwerp: allemaal uit --merk, zodat een andere merkkleur het hele bouwwerk meeneemt.
export const TINTEN = [
  'var(--merk)',
  'color-mix(in srgb, var(--merk) 55%, #fff)',
  'color-mix(in srgb, var(--merk) 70%, #1b1b1f)',
  'color-mix(in srgb, var(--merk) 30%, #fff)',
  'color-mix(in srgb, var(--merk) 45%, #1b1b1f)',
];
export const tint = (i) => TINTEN[i % TINTEN.length];

const W = 20, H = 10, BH = 11; // halve breedte en hoogte van een vak, hoogte van een steen
const pt = (a) => a.map(([x, y]) => `${+x.toFixed(1)},${+y.toFixed(1)}`).join(' ');
const poly = (p, vul, extra = '') => `<polygon points="${pt(p)}" fill="${vul}"${extra}/>`;
const donker = (k, p) => `color-mix(in srgb, ${k} ${p}%, #1b1b1f)`;
const licht = (k, p) => `color-mix(in srgb, ${k} ${p}%, #fff)`;

function steen(x, y, k, { nop, los }) {
  const L = [x - W, y], F = [x, y + H], R = [x + W, y], A = [x, y - H], op = ([a, b]) => [a, b - BH];
  let s = poly([op(L), op(F), F, L], donker(k, 82)) + poly([op(F), op(R), R, F], donker(k, 64)) + poly([op(A), op(R), op(F), op(L)], licht(k, 88));
  if (nop) {
    const ny = y - BH, rx = W * 0.36, ry = H * 0.36;
    s += `<ellipse cx="${x}" cy="${ny + 3}" rx="${rx}" ry="${ry}" fill="${donker(k, 64)}"/><rect x="${x - rx}" y="${ny - 1}" width="${rx * 2}" height="4" fill="${donker(k, 76)}"/><ellipse cx="${x}" cy="${ny - 1}" rx="${rx}" ry="${ry}" fill="${licht(k, 80)}"/>`;
  }
  return los ? `<g class="los" opacity=".45" transform="translate(0 -5)">${s}</g>` : s;
}

// groepen: [{ slug, naam, ids }] · staten: id → { interval, due } · vandaag: 'YYYY-MM-DD'
// vorig: id → aantal stenen bij het vorige bezoek; nieuwere stenen krijgen class "nieuw" (vallen erin).
export function bouwwerk({ groepen = [], staten = {}, vandaag = '', vorig = null } = {}) {
  const vakken = groepen.flatMap((g, gi) => g.ids.map((id) => ({ id, gi })));
  const N = Math.max(vakken.length, 1);
  const kol = Math.max(3, Math.ceil(Math.sqrt(N)));
  const rij = Math.max(2, Math.ceil(N / kol));
  const breed = (kol + rij) * W + 8, top = MAX_STENEN * BH + 18, hoog = top + (kol + rij) * H + 14;
  const pos = (c, r) => [rij * W + 4 + (c - r) * W, top + H + (c + r) * H];

  // De bouwplaat met een rand.
  const [ax, ay] = pos(0, 0), [bx, by] = pos(kol - 1, 0), [cx, cy] = pos(kol - 1, rij - 1), [dx, dy] = pos(0, rij - 1);
  const hoek = [[ax, ay - H - 2], [bx + W + 2, by], [cx, cy + H + 2], [dx - W - 2, dy]];
  let s = poly(hoek, 'var(--plaat)') + poly([hoek[3], hoek[2], [hoek[2][0], hoek[2][1] + 6], [hoek[3][0], hoek[3][1] + 6]], 'var(--plaat-links)')
    + poly([hoek[2], hoek[1], [hoek[1][0], hoek[1][1] + 6], [hoek[2][0], hoek[2][1] + 6]], 'var(--plaat-rechts)');

  const plek = vakken.map((v, i) => ({ ...v, c: i % kol, r: Math.floor(i / kol) }));
  plek.sort((a, b) => a.c + a.r - (b.c + b.r) || a.c - b.c); // van achter naar voor
  let nieuw = 0, totaal = 0;
  for (const v of plek) {
    const [x, y] = pos(v.c, v.r), st = staten[v.id], n = stenenVan(st), k = tint(v.gi);
    const los = !!(st && vandaag && st.due <= vandaag && n > 0);
    totaal += n;
    if (!n) { s += `<ellipse cx="${x}" cy="${y}" rx="${W * 0.36}" ry="${H * 0.36}" fill="var(--plaat-nop)"/>`; continue; }
    const was = vorig ? Math.min(vorig[v.id] ?? 0, n) : 0;
    for (let i = 0; i < n; i++) {
      const bovenop = i === n - 1;
      const vers = vorig && i >= was;
      const g = steen(x, y - i * BH, k, { nop: bovenop, los: bovenop && los });
      s += vers ? `<g class="nieuw" style="--i:${nieuw++}">${g}</g>` : g;
    }
  }
  return {
    svg: `<svg class="bouwwerk" viewBox="0 0 ${breed} ${hoog}" role="img" aria-label="Je bouwwerk: ${totaal} van de ${vakken.length * MAX_STENEN} stenen">${s}</svg>`,
    totaal, max: vakken.length * MAX_STENEN, nieuw,
  };
}

// Eén stapel van n stenen op een tegel, voor uitleg (niveaus) en kleine plaatjes.
export function stapel(n, { label = '', kleur = 'var(--merk)' } = {}) {
  const x = W + 4, y = MAX_STENEN * BH + H + 8, hoog = y + H + 10;
  let s = poly([[x, y - H - 2], [x + W + 2, y], [x, y + H + 2], [x - W - 2, y]], 'var(--plaat)')
    + poly([[x - W - 2, y], [x, y + H + 2], [x, y + H + 7], [x - W - 2, y + 5]], 'var(--plaat-links)')
    + poly([[x, y + H + 2], [x + W + 2, y], [x + W + 2, y + 5], [x, y + H + 7]], 'var(--plaat-rechts)');
  if (!n) s += `<ellipse cx="${x}" cy="${y}" rx="${W * 0.36}" ry="${H * 0.36}" fill="var(--plaat-nop)"/>`;
  for (let i = 0; i < n; i++) s += `<g class="steen" style="--i:${i}">${steen(x, y - i * BH, kleur, { nop: i === n - 1 })}</g>`;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<svg class="stapel" viewBox="0 0 ${2 * W + 8} ${hoog}" role="img" aria-label="${esc(label || `${n} van de ${MAX_STENEN} stenen`)}">${s}</svg>`;
}

// Stenen per inzicht nu, om bij het volgende bezoek te zien wat er bij kwam.
export const stand = (ids, staten) => Object.fromEntries(ids.map((id) => [id, stenenVan(staten[id])]));
