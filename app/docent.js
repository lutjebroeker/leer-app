// De docent: de maker van het leerpad, die uitlegt wat je miste. In beeld met een eigen foto, anders
// met de eerste letter van de naam. Mot (mot.js) is het karakter. Zonder DOM: geeft strings terug.
// Wat in een docent-object mag staan, controleert controleerDocent in leerpad.js.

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
// `stemming` ('rust', 'zwaai', 'goed' of 'fout') is een klasse: style.css laat de foto of letter meebewegen.
export function borstbeeld(docent, stemming = 'rust') {
  if (docent?.foto) return `<span class="docent-kop foto ${stemming}"><img src="${esc(docent.foto)}" alt=""></span>`;
  return `<span class="docent-kop letter ${stemming}" aria-hidden="true">${esc(String(docent?.naam ?? '').trim()[0] ?? '')}</span>`;
}
