// Het merk van een cursusmaker: één kleur die de hele app meeneemt. De kleur wordt zo nodig iets donkerder
// (lichte stand) of lichter (donkere stand), tot hij leesbaar is op de achtergrond. Zonder DOM, getest.
const PAPIER = { licht: '#ffffff', donker: '#111113' }; // gelijk aan --papier in style.css
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const helder = (h) => { const [r, g, b] = rgb(h).map((x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [helder(a), helder(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const leesbaar = (kleur, papier, naar) => {
  let k = kleur;
  for (let i = 1; i <= 20 && contrast(k, papier) < 4.5; i++) k = hex(rgb(kleur).map((x) => x + (naar - x) * (i / 20)));
  return k;
};
const tekstOp = (k) => (contrast('#ffffff', k) >= contrast('#111113', k) ? '#ffffff' : '#111113');
export function merkKleuren(kleur) {
  const licht = leesbaar(kleur, PAPIER.licht, 0), donker = leesbaar(kleur, PAPIER.donker, 255);
  return { licht: { merk: licht, op: tekstOp(licht) }, donker: { merk: donker, op: tekstOp(donker) } };
}
export function merkStijl(kleur) {
  const k = merkKleuren(kleur), regel = (x) => `:root{--merk:${x.merk};--op-merk:${x.op}}`;
  return `${regel(k.licht)}@media (prefers-color-scheme: dark){${regel(k.donker)}}`;
}
