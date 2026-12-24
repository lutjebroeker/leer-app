// Mot eet wat je vergeet. Hij bestaat uit losse lagen (mot/*.webp, geknipt met scripts/mot/knip.py uit de twee
// goedgekeurde beelden), zodat vleugels, voelsprieten, lijf en oogleden apart bewegen. style.css beweegt hem,
// leven.js laat hem knipperen en praten. Zonder DOM: geeft strings terug.
export const MAP = new URL('./mot/', import.meta.url).href;
export const VAK = { x: 25, y: 105, b: 915, h: 755 }; // uitsnede van het oorspronkelijke beeld
export const LAGEN = [ // naam, x, y, breedte, hoogte in het oorspronkelijke beeld, van achter naar voor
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
  begin: ['Nog niks te eten hier. Begin eens ergens mee.'],
  honger: ['Alles nog heel. Vervelend.', 'Niks weg. Ik wacht wel.', 'Mijn maag knort. Jouw schuld.', 'Je onthoudt te veel. Dat is niet netjes.', 'Ik kom later terug. Met een vork.', 'Geen gaatje te vinden. Nog niet.', 'Sla eens een dagje over. Voor mij.', 'Ik ruik niets vergetens.', 'Alles zit vast. Wie heeft dat gedaan?', 'Ik heb geduld. En trek.', 'Vandaag is het hier een kale boel.', 'Leer jij maar door. Ik kijk wel.'],
  vraag: ['O. Jij weer.', 'Dat woord? Geen idee waar dat is.', 'Dit weet je nooit meer.', 'Ik heb niks gedaan.', 'Welk gat? Ik zie geen gat.', 'Dat zat er nooit in.', 'Ga je gang. Raad maar.', 'Kijk niet zo naar mijn wangen.', 'Het was klein. Je mist het niet.', 'Zullen we het hierbij laten?', 'Ik dacht dat je klaar was.', 'Kruimels? Welke kruimels?'],
  goed: ['Bah. Wat jij onthoudt, smaakt nergens naar.', 'Hé, die was van mij.', 'Betrapt. Hier heb je hem terug.', 'Dat had ik net opgeborgen.', 'Goed, goed. Neem maar mee.', 'Ik was er nog niet eens aan begonnen.', 'Zo komt er hier niets op tafel.', 'Je bent vervelend goed.', 'Pak aan. Er zit een hapje uit.', 'Wie heeft je dat verteld?', 'Die bewaarde ik voor zondag.', 'Ik laat hem al los.'],
  fout: ['Lekker was die. Lees even, dan mag je nog eens.', 'Mmm. Die was al half vergeten.', 'Die zat goed in mijn buik.', 'Smaakt naar gisteren. Lees even mee.', 'Dank je. Ik had trek.', 'Straks krijg je nog een kans. Helaas.', 'Die had je bijna. Ik ook.', 'Nog warm. Kijk snel, dan weet je hem straks.', 'Dat is er een voor mij.', 'Zacht vanbinnen, net niet onthouden.', 'Je mag hem terug. Straks.', 'Ik bewaar een stukje voor je.'],
  klaar: ['Zo valt hier niks te halen. Tot de volgende keer.', 'Ik ga wel met honger naar bed.', 'Alles heel. Wat een armoede.', 'Ik probeer het morgen weer.', 'Jij wint. Vandaag.', 'Je liet geen kruimel liggen.', 'Ga maar. Ik blijf hier mokken.', 'Ik neem wel een trui.', 'Morgen ben je dit vast kwijt. Toch?', 'Zo ga ik nog afvallen.', 'Doe er iets mee. Dan krijg ik het nooit.', 'Goed. Dan eet ik lucht.'],
  half: ['Ik heb nog wat in mijn wang. Tot morgen.', 'Toch nog iets te knabbelen. Tot morgen.', 'Die laatste neem ik mee.', 'Halve maaltijd. Ik klaag niet.', 'Tot morgen. Ik bewaar ze goed.', 'Een paar kruimels. Dank je.', 'Morgen vraag je ze vast terug.', 'Ik slaap goed vannacht.', 'Niet slecht. Voor mij.', 'Ik heb een toetje.', 'Die zijn van mij, tot morgen.', 'Kom ze maar halen. Morgen.'],
  slaap: ['Zzz.'],
  aai: ['Hé! Handen thuis.', 'Ik ben hier niet.', 'Kijk naar je les, niet naar mij.', 'Dat kietelt.', 'Pas op, stof.', 'Ik geef niets terug.'],
};
// Hij zegt pas iets voor de tweede keer als hij alles een keer gezegd heeft.
const over = {};
export function motzeg(soort, rng = Math.random) {
  if (!over[soort]?.length) over[soort] = [...MOTZINNEN[soort]];
  return over[soort].splice(Math.floor(rng() * over[soort].length), 1)[0];
}
