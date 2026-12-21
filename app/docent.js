// De docent: de maker van het leerpad als coach in de les. Het borstbeeld is een getekende figuur met drie
// stemmingen, of een foto uit het leerpad. Zonder DOM: geeft strings terug, zodat het getest kan worden.
// Wat in een docent-object mag staan, controleert controleerDocent in leerpad.js.
export const STANDAARD = { huid: '#e3ab85', haar: '#5a2f1d', jas: '#22577a', kapsel: 'lang', bril: false };

// Wat de docent zegt als het leerpad geen eigen zinnen heeft.
export const ZINNEN = {
  welkom: ['Welkom. Een paar minuten per dag is genoeg.'],
  goed: ['Precies.', 'Klopt, die zit goed.', 'Ja, dat is hem.', 'Sterk gedaan.'],
  fout: ['Nog niet. Kijk even mee.', 'Deze gaat vaker mis. Lees hem rustig na.', 'Bijna iedereen struikelt hier een keer.'],
  klaar: ['Mooi, weer een les verder.', 'Goed gewerkt. Morgen pakken we de draad weer op.'],
};
export function zeg(docent, soort, rng = Math.random) {
  const eigen = docent?.zinnen?.[soort], lijst = eigen?.length ? eigen : ZINNEN[soort];
  return lijst[Math.floor(rng() * lijst.length)];
}

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const donker = (k, p) => `color-mix(in srgb, ${k} ${p}%, #1b1b1f)`;
const licht = (k, p) => `color-mix(in srgb, ${k} ${p}%, #fff)`;

// stemming: 'rust' | 'goed' | 'fout'
export function borstbeeld(docent, stemming = 'rust') {
  if (docent?.foto) return `<span class="docent-kop ${stemming}"><img src="${esc(docent.foto)}" alt=""></span>`;
  const { huid, haar, jas, kapsel, bril } = { ...STANDAARD, ...docent?.uiterlijk };
  const schaduw = donker(huid, 85), lijn = donker(haar, 70);
  const br = { rust: 0, goed: -3, fout: 1 }[stemming], binnen = stemming === 'fout' ? 62 : 64 + br;
  const mond = {
    rust: '<path d="M70 91 Q80 98 91 90" class="lijn"/>',
    goed: '<path d="M67 88 Q80 92 93 87 Q90 102 80 102 Q70 102 67 88Z" fill="#7d2f26"/><path d="M69.5 89.5 Q80 92.5 91 88.8 L90 92.5 Q80 95.5 71 93Z" fill="#fff"/>',
    fout: '<path d="M72 94 Q80 91 89 93" class="lijn"/>',
  }[stemming];
  const ogen = stemming === 'goed'
    ? '<path d="M63 74 Q68 69 73 74 M88 74 Q93 69 98 74" fill="none" stroke="#1b1b1f" stroke-width="2.8" stroke-linecap="round"/>'
    : '<g class="oog"><ellipse cx="68" cy="73" rx="2.9" ry="3.5"/><ellipse cx="93" cy="73" rx="2.9" ry="3.5"/><circle cx="69" cy="71.8" r="1" fill="#fff"/><circle cx="94" cy="71.8" r="1" fill="#fff"/></g>';
  const achter = kapsel === 'lang' ? `<path d="M42 66 Q38 22 80 20 Q124 20 120 68 Q119 98 126 118 Q108 130 96 118 H60 Q48 130 34 118 Q42 98 42 66Z" fill="${haar}"/>` : '';
  const voor = {
    lang: `<path d="M50 72 Q44 34 80 31 Q116 33 110 74 Q108 56 96 47 Q82 56 62 55 Q52 60 50 72Z" fill="${haar}"/><path d="M58 42 Q70 34 88 37" fill="none" stroke="${licht(haar, 80)}" stroke-width="3" stroke-linecap="round"/>`,
    kort: `<path d="M50 70 Q42 28 78 25 Q118 22 110 70 L106 58 Q104 49 97 46 Q80 52 64 46 Q55 50 54 59Z" fill="${haar}"/><path d="M62 36 Q74 29 90 32" fill="none" stroke="${licht(haar, 80)}" stroke-width="3" stroke-linecap="round"/>`,
    kaal: '',
  }[kapsel] ?? '';
  const oren = kapsel === 'lang' ? '' : `<ellipse cx="51" cy="75" rx="5" ry="8" fill="${huid}"/><ellipse cx="109" cy="75" rx="5" ry="8" fill="${schaduw}"/>`;
  return `<span class="docent-kop ${stemming}"><svg viewBox="16 14 128 128" aria-hidden="true">
<g class="hoofd">${achter}</g>
<path d="M8 170 Q10 134 46 127 L66 121 H94 L114 127 Q150 134 152 170Z" fill="${jas}"/><path d="M94 121 L114 127 Q150 134 152 170 H100Z" fill="${donker(jas, 82)}"/>
<path d="M62 122 L80 152 L98 122 L92 117 H68Z" fill="#f4f1ea"/><path d="M67 98 H93 V122 Q80 138 67 122Z" fill="${schaduw}"/>
<path d="M62 121 L54 131 L74 160 L80 151Z M98 121 L106 131 L86 160 L80 151Z" fill="${licht(jas, 86)}"/>
<g class="hoofd">${oren}<path d="M52 62 Q52 36 80 36 Q108 36 108 62 Q108 88 98 101 Q88 112 80 112 Q72 112 62 101 Q52 88 52 62Z" fill="${huid}"/><path d="M98 42 Q108 48 108 62 Q108 88 98 101 Q90 110 84 111.5 Q102 90 98 42Z" fill="${schaduw}" opacity=".45"/>
${voor}<path d="M61 ${65 + br} Q67 ${61 + br} 74 ${binnen} M87 ${binnen} Q94 ${61 + br} 100 ${65 + br}" fill="none" stroke="${lijn}" stroke-width="2.6" stroke-linecap="round"/>
${ogen}${bril ? '<g fill="none" stroke="#1b1b1f" stroke-width="2.2"><rect x="58" y="65" width="20" height="16" rx="6"/><rect x="83" y="65" width="20" height="16" rx="6"/><path d="M78 71 Q80.5 69 83 71"/></g>' : ''}
<path d="M81 76 Q85 83 82 85 Q80 86 78 85" fill="none" stroke="${donker(huid, 72)}" stroke-width="2.2" stroke-linecap="round"/>${mond}</g></svg></span>`;
}
