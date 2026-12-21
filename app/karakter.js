// Blokkie: een steen uit het bouwwerk die tot leven is gekomen. Het standaardfiguur voor een docent zonder foto of
// eigen uiterlijk. De kleuren komen uit --merk, dus bij elke cursusmaker past het karakter bij het merk.
// Zonder DOM: geeft een SVG-string terug. Dezelfde klassen als het borstbeeld (oog, pupil, mond, brauw, praat),
// zodat leven.js beide figuren laat knipperen, rondkijken en praten. De beweging staat in style.css.
const meng = (p, k) => `color-mix(in srgb, var(--merk) ${p}%, ${k})`;
const LIJN = meng(30, '#101014'), VOOR = meng(89, '#fff'), ZIJ = meng(78, '#1b1b1f'), BOVEN = meng(52, '#fff'), WIT = '#fff';
const vorm = (d, vul, dik = 3.4) => `<path d="${d}" fill="${vul}" stroke="${LIJN}" stroke-width="${dik}" stroke-linejoin="round" stroke-linecap="round"/>`;
// Een arm of been: een dikke lijn met een rand eromheen.
const slang = (d, dik = 7) => `<path d="${d}" fill="none" stroke="${LIJN}" stroke-width="${dik + 6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${ZIJ}" stroke-width="${dik}" stroke-linecap="round"/>`;

// Handschoenen, getekend rond (0, 0) met de vingers omhoog.
const HAND = {
  open: 'M-8 6 Q-10 0 -15 -3 Q-19 -7 -15 -10 Q-11 -11 -7 -6 L-8 -17 Q-7 -22 -3 -21 Q0 -20 0 -16 Q1 -23 5 -22 Q9 -21 8 -15 Q12 -19 14 -15 Q16 -12 12 -4 Q12 8 2 10 Q-6 11 -8 6Z',
  vuist: 'M-9 4 Q-13 -3 -9 -9 Q-5 -14 2 -13 Q11 -13 12 -4 Q13 7 3 10 Q-6 11 -9 4Z',
  duim: 'M-9 5 Q-13 -2 -9 -8 Q-7 -11 -5 -14 Q-6 -24 0 -24 Q6 -23 4 -12 Q13 -12 13 -3 Q13 8 3 10 Q-6 11 -9 5Z',
};
const hand = (soort, x, y, draai = 0, spiegel = 1) => `<g transform="translate(${x} ${y}) rotate(${draai}) scale(${spiegel} 1)">${vorm(HAND[soort], WIT, 3)}${soort === 'open' ? '' : `<path d="M3 -5 H9 M3 0 H10 M3 5 H8" stroke="${LIJN}" stroke-width="1.8" stroke-linecap="round"/>`}</g>`;

// Per houding de armen achter en voor het lijf.
const ARMEN = {
  rust: [`<g class="arm-l">${slang('M38 98 Q18 108 24 124')}${hand('vuist', 24, 129, 180)}</g><g class="arm-r">${slang('M130 98 Q150 108 144 124')}${hand('vuist', 144, 129, 180, -1)}</g>`, ''],
  zwaai: [`<g class="arm-l">${slang('M38 98 Q18 108 24 124')}${hand('vuist', 24, 129, 180)}</g><g class="arm-zwaai">${slang('M130 96 Q152 92 150 66')}${hand('open', 150, 54, 6)}</g>`, ''],
  goed: [`<g class="arm-juich l">${slang('M38 94 Q14 88 16 60')}${hand('open', 15, 48, -10, -1)}</g><g class="arm-juich r">${slang('M130 94 Q154 88 152 60')}${hand('duim', 152, 48, 8)}</g>`, ''],
  fout: [`<g class="arm-r">${slang('M130 100 Q148 112 142 128')}${hand('vuist', 142, 132, 180, -1)}</g>`, `<g class="arm-denk">${slang('M36 104 Q16 128 44 130')}${hand('vuist', 56, 126, 40)}</g>`],
};
const EXTRA = {
  goed: ['M14 18 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1Z', 'M150 6 l3 6 6 1 -4 4 1 6 -6 -3 -5 3 1 -6 -5 -4 7 -1Z', 'M40 -6 l2 5 5 1 -4 3 1 5 -4 -3 -5 3 1 -5 -4 -3 6 -1Z']
    .map((d, i) => `<path class="ster s${i}" d="${d}" fill="#ffc530" stroke="${LIJN}" stroke-width="2.4" stroke-linejoin="round"/>`).join(''),
  fout: `<path class="zweet" d="M137 44 Q129 57 136 62 Q144 64 144 55 Q143 50 137 44Z" fill="#9fd8f5" stroke="${LIJN}" stroke-width="2.4" stroke-linejoin="round"/>`,
};

export function karakter(stemming = 'rust') {
  const [achter, voor] = ARMEN[stemming] ?? ARMEN.rust;
  const oog = (x) => `<ellipse cx="${x}" cy="80" rx="15" ry="17.5" fill="${WIT}" stroke="${LIJN}" stroke-width="3.2"/>`;
  const kijker = (x) => `<ellipse cx="${x}" cy="82" rx="7.6" ry="9" fill="#17171b"/><circle cx="${x + 2.8}" cy="77.5" r="3" fill="${WIT}"/><circle cx="${x - 2.4}" cy="86" r="1.5" fill="${WIT}"/>`;
  return `<span class="docent-kop karakter ${stemming}"><svg viewBox="-8 -14 184 184" aria-hidden="true">
<ellipse class="grond" cx="84" cy="161" rx="44" ry="6" fill="#101014" opacity=".16"/>
<g class="spring"><g class="benen">${slang('M66 134 V150')}${slang('M100 134 V150')}
${vorm('M72 158 H49 Q44 158 45 153 Q47 146 58 146 H70 Q73 146 73 150Z', WIT, 3)}${vorm('M106 158 H83 Q78 158 79 153 Q81 146 92 146 H104 Q107 146 107 150Z', WIT, 3)}</g>
<g class="lijf">${achter}
<g class="nop">${vorm('M62 36 V22 Q62 15 82 15 Q102 15 102 22 V36 Q100 42 82 42 Q64 42 62 36Z', ZIJ)}<ellipse cx="82" cy="22" rx="20" ry="6.5" fill="${BOVEN}" stroke="${LIJN}" stroke-width="3"/></g>
${vorm('M34 48 L48 34 Q51 31 56 31 H124 Q132 31 132 39 V122 Q132 127 128 130 L116 140Z', ZIJ)}
${vorm('M35 50 L48 35 Q51 31 56 31 H124 Q130 31 131 36 L117 50Z', BOVEN)}
${vorm('M42 47 H110 Q119 47 119 56 V131 Q119 141 109 141 H43 Q33 141 33 131 V56 Q33 47 42 47Z', VOOR)}
<path d="M41 66 V58 Q41 54 46 54 H54" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".65"/>
<ellipse cx="45" cy="104" rx="7" ry="4.5" fill="#ff7d8a" opacity=".55"/><ellipse cx="108" cy="104" rx="7" ry="4.5" fill="#ff7d8a" opacity=".55"/>
<g class="gezicht"><g class="oog open">${oog(61)}${oog(91)}<g class="pupil">${kijker(63)}${kijker(89)}</g></g>
<path class="oog lach" d="M47 84 Q61 64 75 84 M78 84 Q92 64 106 84" fill="none" stroke="${LIJN}" stroke-width="5" stroke-linecap="round"/>
<path class="oog toe" d="M47 82 Q61 92 75 82 M78 82 Q92 92 106 82" fill="none" stroke="${LIJN}" stroke-width="4.5" stroke-linecap="round"/>
<g fill="none" stroke="${LIJN}" stroke-width="5" stroke-linecap="round"><path class="brauw l" d="M49 58 Q58 52 68 56"/><path class="brauw r" d="M84 56 Q94 52 103 58"/></g>
<path class="mond m-rust" d="M61 108 Q76 121 92 107" fill="none" stroke="${LIJN}" stroke-width="4" stroke-linecap="round"/>
<g class="mond m-goed">${vorm('M56 105 Q76 110 97 104 Q95 131 76 131 Q58 131 56 105Z', '#6b1f2a')}<path d="M62 122 Q76 113 90 121 Q85 129.5 76 129.5 Q67 129.5 62 122Z" fill="#ff7d8a"/><path d="M59 107 Q76 111 94 106.5 L93 112 Q76 116 60 112.5Z" fill="#fff"/></g>
<path class="mond m-fout" d="M62 116 Q68 108 75 113 Q82 118 90 110" fill="none" stroke="${LIJN}" stroke-width="4" stroke-linecap="round"/>
<g class="mond m-a">${vorm('M62 107 Q76 103 91 106 Q92 127 77 127 Q62 127 62 107Z', '#6b1f2a')}<path d="M67 121 Q77 114 87 120 Q83 125.5 77 125.5 Q70 125.5 67 121Z" fill="#ff7d8a"/></g>
<ellipse class="mond m-b" cx="77" cy="114" rx="7.5" ry="8.5" fill="#6b1f2a" stroke="${LIJN}" stroke-width="3.4"/>
<g class="mond m-c">${vorm('M60 108 Q76 112 93 107 Q88 120 76 120 Q64 120 60 108Z', '#6b1f2a')}<path d="M64 110 Q76 113 89 109.5 L88 113 Q76 116 65 113Z" fill="#fff"/></g></g>
${voor}</g></g>${EXTRA[stemming] ?? ''}</svg></span>`;
}
