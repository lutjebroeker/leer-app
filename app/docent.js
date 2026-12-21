// De docent: de maker van het leerpad, die uitlegt wat je miste. In beeld met een eigen foto, of getekend met
// `uiterlijk`; anders alleen met een letter. Mot (mot.js) is het karakter. Zonder DOM: geeft strings terug.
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

// Eén tekening met alle houdingen erin. De klasse op .docent-kop kiest de houding ('rust', 'zwaai', 'goed' of
// 'fout') en style.css beweegt ernaartoe; leven.js laat de docent knipperen, rondkijken en praten.
export function borstbeeld(docent, stemming = 'rust') {
  if (docent?.foto) return `<span class="docent-kop foto ${stemming}"><img src="${esc(docent.foto)}" alt=""></span>`;
  if (!docent?.uiterlijk) return `<span class="docent-kop letter" aria-hidden="true">${esc(String(docent?.naam ?? '').trim()[0] ?? '')}</span>`;
  const { huid, haar, jas, kapsel, bril } = { ...STANDAARD, ...docent?.uiterlijk };
  const schaduw = donker(huid, 85), lijn = donker(haar, 70), mouw = donker(jas, 90);
  const achter = kapsel === 'lang' ? `<path d="M42 66 Q38 22 80 20 Q124 20 120 68 Q119 98 126 118 Q108 130 96 118 H60 Q48 130 34 118 Q42 98 42 66Z" fill="${haar}"/>` : '';
  const voor = {
    lang: `<path d="M50 72 Q44 34 80 31 Q116 33 110 74 Q108 56 96 47 Q82 56 62 55 Q52 60 50 72Z" fill="${haar}"/><path d="M58 42 Q70 34 88 37" fill="none" stroke="${licht(haar, 80)}" stroke-width="3" stroke-linecap="round"/>`,
    kort: `<path d="M50 70 Q42 28 78 25 Q118 22 110 70 L106 58 Q104 49 97 46 Q80 52 64 46 Q55 50 54 59Z" fill="${haar}"/><path d="M62 36 Q74 29 90 32" fill="none" stroke="${licht(haar, 80)}" stroke-width="3" stroke-linecap="round"/>`,
    kaal: '',
  }[kapsel] ?? '';
  const oren = kapsel === 'lang' ? '' : `<ellipse cx="51" cy="75" rx="5" ry="8" fill="${huid}"/><ellipse cx="109" cy="75" rx="5" ry="8" fill="${schaduw}"/>`;
  const vinger = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${huid}" stroke-width="6.5" stroke-linecap="round"/>`;
  return `<span class="docent-kop ${stemming}"><svg viewBox="-12 10 192 156" aria-hidden="true">
<circle class="vlak" cx="80" cy="92" r="74"/>
<g class="hoofd"><g class="deint">${achter}</g></g>
<g class="romp"><path d="M8 172 Q10 134 46 127 L66 121 H94 L114 127 Q150 134 152 172Z" fill="${jas}"/><path d="M94 121 L114 127 Q150 134 152 172 H100Z" fill="${donker(jas, 82)}"/>
<path d="M62 122 L80 152 L98 122 L92 117 H68Z" fill="#f4f1ea"/><path d="M67 98 H93 V122 Q80 138 67 122Z" fill="${schaduw}"/>
<path d="M62 121 L54 131 L74 160 L80 151Z M98 121 L106 131 L86 160 L80 151Z" fill="${licht(jas, 86)}"/></g>
<g class="hoofd"><g class="deint">${oren}<path d="M52 62 Q52 36 80 36 Q108 36 108 62 Q108 88 98 101 Q88 112 80 112 Q72 112 62 101 Q52 88 52 62Z" fill="${huid}"/><path d="M98 42 Q108 48 108 62 Q108 88 98 101 Q90 110 84 111.5 Q102 90 98 42Z" fill="${schaduw}" opacity=".45"/>
${voor}<g fill="none" stroke="${lijn}" stroke-width="2.6" stroke-linecap="round"><path class="brauw l" d="M61 65 Q67 61 74 64"/><path class="brauw r" d="M87 64 Q94 61 100 65"/></g>
<g class="oog open"><ellipse cx="68" cy="73" rx="5.4" ry="4.8" fill="#fff"/><ellipse cx="93" cy="73" rx="5.4" ry="4.8" fill="#fff"/><g class="pupil"><circle cx="68" cy="73" r="3.3" fill="#1b1b1f"/><circle cx="93" cy="73" r="3.3" fill="#1b1b1f"/><circle cx="69.2" cy="71.8" r="1" fill="#fff"/><circle cx="94.2" cy="71.8" r="1" fill="#fff"/></g></g>
<path class="oog lach" d="M63 74 Q68 69 73 74 M88 74 Q93 69 98 74" fill="none" stroke="#1b1b1f" stroke-width="2.8" stroke-linecap="round"/>
${bril ? '<g fill="none" stroke="#1b1b1f" stroke-width="2.2"><rect x="58" y="65" width="20" height="16" rx="6"/><rect x="83" y="65" width="20" height="16" rx="6"/><path d="M78 71 Q80.5 69 83 71"/></g>' : ''}
<path d="M81 76 Q85 83 82 85 Q80 86 78 85" fill="none" stroke="${donker(huid, 72)}" stroke-width="2.2" stroke-linecap="round"/>
<path class="mond m-rust lijn" d="M70 91 Q80 98 91 90"/><g class="mond m-goed"><path d="M67 88 Q80 92 93 87 Q90 102 80 102 Q70 102 67 88Z" fill="#7d2f26"/><path d="M69.5 89.5 Q80 92.5 91 88.8 L90 92.5 Q80 95.5 71 93Z" fill="#fff"/></g><path class="mond m-fout lijn" d="M72 94 Q80 91 89 93"/>
<g class="mond m-a"><ellipse cx="80" cy="94" rx="7.5" ry="6" fill="#7d2f26"/><path d="M74 91.5 Q80 88.5 86 91.5 L85 93 H75Z" fill="#fff"/></g><ellipse class="mond m-b" cx="80" cy="93.5" rx="4.6" ry="4.8" fill="#7d2f26"/><path class="mond m-c" d="M70 91 Q80 94 90 90.5 Q86 97 80 97 Q74 97 70 91Z" fill="#7d2f26"/></g></g>
<g class="arm rechts"><g class="onderarm"><path d="M146 176 L152 122" stroke="${mouw}" stroke-width="19" stroke-linecap="round"/><path d="M152.5 114 L153.5 104" stroke="${huid}" stroke-width="11" stroke-linecap="round"/>
<g class="hand vlak-hand">${vinger(149, 94, 143, 78)}${vinger(153, 92, 151, 73)}${vinger(157, 92, 159, 74)}${vinger(161, 95, 167, 80)}${vinger(147, 100, 137, 93)}<circle cx="154.5" cy="97" r="9.5" fill="${huid}"/></g>
<g class="hand duim">${vinger(151, 94, 150, 77)}<rect x="144" y="88" width="21" height="19" rx="8" fill="${huid}"/><path d="M155 93 H163 M155 98 H163 M155 103 H162" stroke="${schaduw}" stroke-width="1.6" stroke-linecap="round"/></g></g></g>
<g class="arm links"><path d="M20 178 L52 134" stroke="${mouw}" stroke-width="19" stroke-linecap="round"/><path d="M58 126 L62 119" stroke="${huid}" stroke-width="11" stroke-linecap="round"/><rect x="57" y="103" width="19" height="17" rx="8" fill="${huid}"/>${vinger(70, 107, 82, 104)}</g></svg></span>`;
}
