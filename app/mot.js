// Mot eet wat je vergeet. Hij bestaat uit losse lagen (mot/*.webp, geknipt met scripts/mot/knip.py uit de twee
// goedgekeurde beelden), zodat vleugels, voelsprieten, lijf en oogleden apart bewegen. style.css beweegt hem,
// leven.js laat hem knipperen en praten. Zonder DOM: geeft strings terug.
const MAP = new URL('./mot/', import.meta.url).href;
const VAK = { x: 25, y: 105, b: 915, h: 755 }; // uitsnede van het oorspronkelijke beeld
const LAGEN = [ // naam, x, y, breedte, hoogte in het oorspronkelijke beeld, van achter naar voor
  ['vleugel-l', 30, 420, 280, 305], ['vleugel-r', 680, 415, 255, 290], ['papier', 630, 280, 215, 295],
  ['spriet-l', 195, 125, 245, 150], ['spriet-r', 550, 120, 215, 155],
  ['dief', 225, 215, 540, 645], ['betrapt', 225, 215, 540, 645],
  ['dief-dicht', 355, 395, 310, 120], ['betrapt-dicht', 355, 395, 310, 120],
];
const pct = (n) => `${(n * 100).toFixed(2)}%`;
const laag = ([naam, x, y, b, h]) => `<img class="l ${naam}" src="${MAP}${naam}.webp" alt="" draggable="false" style="left:${pct((x - VAK.x) / VAK.b)};top:${pct((y - VAK.y) / VAK.h)};width:${pct(b / VAK.b)};height:${pct(h / VAK.h)}">`;
const isLijf = ([n]) => /^(dief|betrapt|spriet|papier)/.test(n);

// houding: 'dief' (hij heeft iets te pakken) of 'betrapt' (jij wist het nog). doet: wat hij erbij doet, zie style.css:
// 'sluip' (komt binnen), 'schrik', 'kauw' of 'slaap'.
export const HOUDINGEN = ['dief', 'betrapt'];
export function mot(houding = 'dief', doet = '') {
  return `<span class="mot ${houding}${doet ? ` ${doet}` : ''}" aria-hidden="true"><i class="grond"></i><span class="doet">${LAGEN.filter((l) => !isLijf(l)).map(laag).join('')}<span class="lijf">${LAGEN.filter(isLijf).map(laag).join('')}</span></span></span>`;
}

export const MOTZINNEN = {
  begin: ['Nog niks te eten hier. Leer eens wat.'],
  honger: ['Alles nog heel. Vervelend.', 'Niks weg. Ik wacht wel.'],
  vraag: ['O. Jij weer.', 'Dat woord? Geen idee waar dat is.', 'Dit weet je nooit meer.', 'Ik heb niks gedaan.'],
  goed: ['Bah. Wat jij onthoudt, smaakt nergens naar.', 'Hé, die was van mij.', 'Betrapt. Hier heb je hem terug.', 'Dat had ik net opgeborgen.'],
  fout: ['Lekker was die. Lees even, dan mag je nog eens.', 'Mmm. Die was al half vergeten.', 'Die zat goed in mijn buik.'],
  klaar: ['Zo valt hier niks te halen. Tot de volgende keer.', 'Ik ga wel met honger naar bed.'],
  half: ['Ik heb nog wat in mijn wang. Tot morgen.', 'Toch nog iets te knabbelen. Tot morgen.'],
  slaap: ['Zzz.'],
  aai: ['Hé! Handen thuis.', 'Ik ben hier niet.', 'Kijk naar je les, niet naar mij.'],
};
export const motzeg = (soort, rng = Math.random) => MOTZINNEN[soort][Math.floor(rng() * MOTZINNEN[soort].length)];
