// Laat Mot en de docent leven: knipperen, rondkijken, kijken naar waar je tikt, en praten zolang de tekst verschijnt.
// Eén klok voor alle figuren op het scherm. Bij "minder beweging" gebeurt hier niets en staat alle tekst er meteen.
const stil = matchMedia('(prefers-reduced-motion: reduce)');
const TIK = 90; // ms
const koppen = () => document.querySelectorAll('.docent-kop, .mot');
let klok = 0;
const staat = new WeakMap(); // kop → { knipper, blik, praatTot }

function kijk(kop, x, y) { // x en y van -1 tot 1
  kop.style.setProperty('--kx', `${(x * 2.1).toFixed(1)}px`); kop.style.setProperty('--ky', `${(y * 1.6).toFixed(1)}px`);
  kop.style.setProperty('--kr', `${(x * 3).toFixed(1)}deg`);
}
function tik() {
  const nu = performance.now(), lijst = koppen();
  if (!lijst.length || stil.matches) { clearInterval(klok); klok = 0; return; }
  for (const kop of lijst) {
    const s = staat.get(kop) ?? { knipper: nu + 900 + Math.random() * 1500, blik: nu + 1500, praatTot: 0 };
    staat.set(kop, s);
    if (nu > s.knipper && !kop.classList.contains('slaap')) { kop.classList.add('dicht'); setTimeout(() => kop.classList.remove('dicht'), 130); s.knipper = nu + (Math.random() < .2 ? 280 : 1800 + Math.random() * 3200); }
    if (nu > s.blik) { Math.random() < .55 ? kijk(kop, 0, 0) : kijk(kop, Math.random() * 1.6 - .5, Math.random() - .3); s.blik = nu + 1200 + Math.random() * 2400; }
    if (nu < s.praatTot) { kop.dataset.mond = 'abcab'[Math.floor(Math.random() * 5)]; kop.classList.add('praat'); }
    else if (kop.classList.contains('praat')) { delete kop.dataset.mond; kop.classList.remove('praat'); }
  }
}

// Zet de woorden in de tekstballon klaar om na elkaar te verschijnen. De tekst staat meteen in de pagina,
// dus de indeling verspringt niet en een schermlezer leest hem in één keer.
function praat(blok) {
  const kop = blok.querySelector('.docent-kop, .mot'), tekst = blok.querySelector('.zegt');
  if (!kop || !tekst) return;
  const stukken = [], w = document.createTreeWalker(tekst, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (!w.currentNode.parentElement.closest('small, h2, .soort')) stukken.push(w.currentNode);
  const lengte = stukken.reduce((n, k) => n + k.data.length, 0);
  if (!lengte) return;
  const perTeken = Math.min(26, 1900 / lengte);
  let t = kop.classList.contains('sluip') ? 1500 : 180; // eerst binnenkomen, dan praten
  for (const k of stukken) {
    const f = document.createDocumentFragment();
    for (const deel of k.data.split(/(\s+)/)) {
      if (!deel.trim()) { f.append(deel); continue; }
      const s = document.createElement('span'); s.className = 'zegwoord'; s.style.animationDelay = `${Math.round(t)}ms`; s.textContent = deel;
      f.append(s); t += (deel.length + 1) * perTeken;
    }
    k.replaceWith(f);
  }
  const nu = performance.now();
  staat.set(kop, { knipper: nu + 700, blik: nu + t + 400, praatTot: nu + t });
}

export function leef(wortel) {
  if (stil.matches) return;
  wortel.querySelectorAll('.docent, .motzegt').forEach(praat);
  if (!klok && koppen().length) klok = setInterval(tik, TIK);
}

// Ze kijken naar wat je aantikt.
document.addEventListener('pointerdown', (e) => {
  if (stil.matches) return;
  for (const kop of koppen()) {
    const r = kop.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
    kijk(kop, dx / d, dy / d);
    const s = staat.get(kop); if (s) s.blik = performance.now() + 1400;
  }
});
