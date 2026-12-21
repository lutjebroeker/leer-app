// Het merk van een cursusmaker: één kleur als vloer van de hele app. De inkt erop is donker of wit, wat het best
// leesbaar is; zo nodig schuift de vloer iets op tot het contrast klopt. Zonder DOM, getest.
export const STANDAARDKLEUR = '#ffc52e';
const DONKER = '#1d1023', WIT = '#ffffff';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const meng = (a, b, t) => hex(rgb(a).map((x, i) => x + (rgb(b)[i] - x) * t));
const helder = (h) => { const [r, g, b] = rgb(h).map((x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [helder(a), helder(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export function merkKleuren(kleur = STANDAARDKLEUR) {
  const inkt = contrast(DONKER, kleur) >= contrast(WIT, kleur) ? DONKER : WIT, weg = inkt === WIT ? '#000000' : '#ffffff';
  let vloer = kleur;
  for (let i = 1; i <= 20 && contrast(vloer, inkt) < 5; i++) vloer = meng(kleur, weg, i / 20);
  let zacht = inkt; // bijzaken: zo licht mogelijk, maar leesbaar
  for (let i = 1; i <= 8 && contrast(meng(inkt, vloer, i / 20), vloer) >= 4.6; i++) zacht = meng(inkt, vloer, i / 20);
  return { vloer, inkt, zacht };
}
export function merkStijl(kleur) {
  const k = merkKleuren(kleur);
  return `:root{--vloer:${k.vloer};--vloer-inkt:${k.inkt};--vloer-zacht:${k.zacht}}`;
}
