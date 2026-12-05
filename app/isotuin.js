// De tuin als isometrisch bovenaanzicht: een veldje tegels met een verhoogd bed per onderwerp
// (de plant groeit met de beheersing), bouwwerken die erbij komen per afgeronde eenheid, en de
// maskot vooraan. Zonder DOM: geeft een SVG-string terug, zodat het getest kan worden.
import { plant } from './figuur.js';

// Wat je bouwt, in volgorde. Elke afgeronde eenheid (3 lessen) zet het volgende neer.
export const BOUWWERKEN = [
  { id: 'tegels', naam: 'een tegelpad' },
  { id: 'bloemen', naam: 'bloemen' },
  { id: 'hek', naam: 'een hekje' },
  { id: 'bank', naam: 'een bankje' },
  { id: 'vijver', naam: 'een vijver' },
  { id: 'boom', naam: 'een appelboom' },
  { id: 'kas', naam: 'een kas' },
  { id: 'schuur', naam: 'een schuur' },
];

const HW = 32, HH = 16; // halve tegel: breedte en hoogte
const KOLOMMEN = 4;
const BOVEN = 46; // ruimte boven het veld voor planten en daken
const DIKTE = 10; // dikte van het veld aan de voorkant
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pt = (a) => a.map(([x, y]) => `${+x.toFixed(1)},${+y.toFixed(1)}`).join(' ');
const poly = (punten, vul, extra = '') => `<polygon points="${pt(punten)}" fill="${vul}" ${extra}/>`;

// Een isometrisch blok met het grondvlak gecentreerd op (x, y).
function blok(x, y, hw, hh, h, { boven, links, rechts, lijn = 'var(--plant-lijn)' }) {
  const L = [x - hw, y], F = [x, y + hh], R = [x + hw, y], A = [x, y - hh];
  const op = ([px, py]) => [px, py - h];
  const s = `stroke="${lijn}" stroke-width="1.5" stroke-linejoin="round"`;
  return poly([op(L), op(F), F, L], links, s) + poly([op(F), op(R), R, F], rechts, s) + poly([op(A), op(R), op(F), op(L)], boven, s);
}

// Een plant (uit figuur.js) als geneste svg, met de voet op (x, y).
function plantOp(x, y, maat, fase, opties) {
  return plant(fase, opties).replace('<svg ', `<svg x="${x - maat / 2}" y="${y - maat * 0.9}" width="${maat}" height="${maat}" `);
}

function bed(x, y, b) {
  const h = 9;
  let s = blok(x, y, 25, 12.5, h, { boven: 'var(--hout)', links: 'var(--hout-donker)', rechts: 'var(--hout)' });
  s += poly([[x, y - h - 9], [x + 19, y - h], [x, y - h + 9], [x - 19, y - h]], 'var(--aarde)');
  s += plantOp(x, y - h + 4, 46, b.niveau, { gezicht: true, staat: 'stil', label: esc(b.naam) });
  if (b.dorst) s += `<path class="druppel" d="M${x + 20} ${y - h - 44}c0 0 -6 7 -6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z" fill="var(--water)" stroke="var(--plant-lijn)" stroke-width="1.5"/>`;
  return `<g class="iso-bed" data-o="${esc(b.slug)}" role="button" tabindex="0" aria-label="${esc(b.naam)}${b.dorst ? ', wil herhaald worden' : ''}">${s}</g>`;
}

const bouwwerk = {
  tegels: (x, y) => [[-14, -5], [0, 2], [14, 9], [-2, -10]].map(([dx, dy]) => poly([[x + dx, y + dy - 4], [x + dx + 8, y + dy], [x + dx, y + dy + 4], [x + dx - 8, y + dy]], 'var(--steen)', 'stroke="var(--plant-lijn)" stroke-width="1.2"')).join(''),
  bloemen: (x, y) => [[-12, -2, 'var(--wortel)'], [4, -7, 'var(--goud-licht)'], [10, 5, 'var(--bloem)'], [-3, 7, 'var(--goud-licht)'], [-16, 8, 'var(--bloem)']].map(([dx, dy, k]) =>
    `<path d="M${x + dx} ${y + dy}v-9" stroke="var(--blad)" stroke-width="2"/><circle cx="${x + dx}" cy="${y + dy - 10}" r="3.6" fill="${k}" stroke="var(--plant-lijn)" stroke-width="1.2"/>`).join(''),
  hek: (x, y) => {
    let s = '';
    for (let i = 0; i <= 4; i++) { const px = x - HW + i * 8, py = y - i * 4; s += `<path d="M${px} ${py}v-13" stroke="var(--hout-donker)" stroke-width="3" stroke-linecap="round"/>`; }
    return s + `<path d="M${x - HW} ${y - 5}L${x} ${y - 21}M${x - HW} ${y - 10}L${x} ${y - 26}" stroke="var(--hout)" stroke-width="2.5" stroke-linecap="round"/>`;
  },
  bank: (x, y) => `<path d="M${x - 12} ${y + 2}v6M${x + 12} ${y - 10}v6M${x - 4} ${y + 6}v6M${x + 20} ${y - 6}v6" stroke="var(--hout-donker)" stroke-width="2.5"/>`
    + poly([[x - 16, y], [x + 12, y - 14], [x + 22, y - 9], [x - 6, y + 5]], 'var(--hout)', 'stroke="var(--plant-lijn)" stroke-width="1.5"')
    + poly([[x - 16, y], [x + 12, y - 14], [x + 12, y - 25], [x - 16, y - 11]], 'var(--hout-donker)', 'stroke="var(--plant-lijn)" stroke-width="1.5"'),
  vijver: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="24" ry="11" fill="var(--steen)" stroke="var(--plant-lijn)" stroke-width="1.5"/><ellipse cx="${x}" cy="${y}" rx="19" ry="8" fill="var(--water)"/><path d="M${x - 8} ${y - 2}h7M${x + 3} ${y + 3}h6" stroke="var(--kaart)" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
  boom: (x, y) => `<ellipse cx="${x}" cy="${y + 2}" rx="15" ry="6" fill="var(--gras-donker)"/><path d="M${x - 3} ${y + 2}h6l-1-24h-4z" fill="var(--hout-donker)" stroke="var(--plant-lijn)" stroke-width="1.5"/>`
    + `<circle cx="${x}" cy="${y - 36}" r="18" fill="var(--blad)" stroke="var(--plant-lijn)" stroke-width="1.5"/><circle cx="${x - 7}" cy="${y - 40}" r="9" fill="var(--blad-licht)"/>`
    + `<circle cx="${x + 8}" cy="${y - 30}" r="3" fill="var(--wortel)"/><circle cx="${x - 9}" cy="${y - 27}" r="3" fill="var(--wortel)"/><circle cx="${x + 3}" cy="${y - 45}" r="3" fill="var(--wortel)"/>`,
  kas: (x, y) => {
    const h = 16, s = 'stroke="var(--plant-lijn)" stroke-width="1.5" stroke-linejoin="round"';
    return blok(x, y, 24, 12, h, { boven: 'var(--glas)', links: 'var(--glas)', rechts: 'var(--glas-licht)' })
      + poly([[x - 24, y - h], [x, y - h + 12], [x + 4, y - h - 2], [x - 20, y - h - 14]], 'var(--glas-licht)', s)
      + poly([[x, y - h + 12], [x + 24, y - h], [x + 4, y - h - 2]], 'var(--glas)', s)
      + `<path d="M${x - 12} ${y + 6}v-${h}M${x + 12} ${y + 6}v-${h}" stroke="var(--plant-lijn)" stroke-width="1" opacity=".5"/>`;
  },
  schuur: (x, y) => {
    const h = 20, s = 'stroke="var(--plant-lijn)" stroke-width="1.5" stroke-linejoin="round"';
    return blok(x, y, 24, 12, h, { boven: 'var(--schuur)', links: 'var(--schuur-donker)', rechts: 'var(--schuur)' })
      + poly([[x - 26, y - h], [x, y - h + 13], [x + 2, y - h - 16], [x - 24, y - h - 29]], 'var(--dak)', s)
      + poly([[x, y - h + 13], [x + 26, y - h], [x + 2, y - h - 16]], 'var(--dak-donker)', s)
      + poly([[x + 7, y + 8.5], [x + 15, y + 4.5], [x + 15, y - 8.5], [x + 7, y - 4.5]], 'var(--hout-donker)', s);
  },
};

// bedden: [{ slug, naam, niveau 0..5, dorst }] · gebouwd: aantal afgeronde eenheden · maskot: groeifase 0..5
export function isoTuin({ bedden = [], gebouwd = 0, maskot = 0, maskotLabel = 'Wortel' } = {}) {
  const klaar = Math.min(gebouwd, BOUWWERKEN.length);
  const rijen = Math.max(3, Math.ceil((bedden.length + BOUWWERKEN.length + 1) / KOLOMMEN));
  const plekken = [];
  for (let r = 0; r < rijen; r++) for (let c = 0; c < KOLOMMEN; c++) plekken.push([c, r]);
  plekken.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]); // van achter naar voor
  const maskotPlek = plekken.pop();
  // Bedden achterin, bouwwerken daarvoor, dan lege bouwplekken.
  const inhoud = new Map();
  bedden.forEach((b, i) => inhoud.set(plekken[i].join(), { soort: 'bed', b }));
  BOUWWERKEN.forEach((w, i) => inhoud.set(plekken[bedden.length + i].join(), i < klaar ? { soort: 'bouw', w } : { soort: 'leeg', volgende: i === klaar }));
  inhoud.set(maskotPlek.join(), { soort: 'maskot' });

  const breed = (KOLOMMEN + rijen) * HW, hoog = BOVEN + (KOLOMMEN + rijen) * HH + DIKTE + 4;
  const pos = (c, r) => [rijen * HW + (c - r) * HW, BOVEN + HH + (c + r) * HH];
  let grond = '', dingen = '';
  for (const [c, r] of [...plekken, maskotPlek].sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0])) {
    const [x, y] = pos(c, r);
    const tegel = [[x, y - HH], [x + HW, y], [x, y + HH], [x - HW, y]];
    grond += poly(tegel, (c + r) % 2 ? 'var(--gras)' : 'var(--gras-donker)');
    if (c === KOLOMMEN - 1) grond += poly([[x + HW, y], [x, y + HH], [x, y + HH + DIKTE], [x + HW, y + DIKTE]], 'var(--aarde)');
    if (r === rijen - 1) grond += poly([[x - HW, y], [x, y + HH], [x, y + HH + DIKTE], [x - HW, y + DIKTE]], 'var(--aarde-donker)');
    const iets = inhoud.get([c, r].join());
    if (!iets) continue;
    if (iets.soort === 'bed') dingen += bed(x, y, iets.b);
    else if (iets.soort === 'bouw') dingen += `<g class="iso-bouw" data-w="${iets.w.id}">${bouwwerk[iets.w.id](x, y)}</g>`;
    else if (iets.soort === 'leeg') dingen += poly([[x, y - 9], [x + 18, y], [x, y + 9], [x - 18, y]], 'none', `class="bouwplek${iets.volgende ? ' volgende' : ''}" stroke="var(--plant-lijn)" stroke-width="1.5" stroke-dasharray="3 4" opacity="${iets.volgende ? '.6' : '.25'}"`);
    else dingen += `<g id="maskot" role="button" tabindex="0" aria-label="Tik op je wortel">${plantOp(x, y + 4, 62, maskot, { staat: 'idle', label: maskotLabel })}</g>`;
  }
  const [mx] = pos(...maskotPlek);
  return {
    svg: `<svg class="isotuin" viewBox="0 0 ${breed} ${hoog}" role="group" aria-label="Je tuin van bovenaf">${grond}${dingen}</svg>`,
    maskotX: mx / breed, // waar de maskot staat, als deel van de breedte (voor de pijl van de ballon)
  };
}

// Wat er na de volgende eenheid bij komt, of null als alles staat.
export const volgendBouwwerk = (gebouwd) => BOUWWERKEN[gebouwd] ?? null;
