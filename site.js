// Los bestand: de veiligheidskop staat geen script in de pagina zelf toe.
import { mot } from './app/mot.js';
document.getElementById('slot-mot').innerHTML = mot('betrapt');
const kopieer = async (knop, tekst) => {
  const oud = knop.textContent;
  try { await navigator.clipboard.writeText(tekst); knop.textContent = 'Gekopieerd'; } catch { knop.textContent = 'Lukt niet, selecteer zelf'; }
  setTimeout(() => (knop.textContent = oud), 2200);
};
document.querySelectorAll('[data-kopieer]').forEach((b) => (b.onclick = () => kopieer(b, b.dataset.kopieer)));
