# Het leerpad-formaat (`leer-leerpad/1`)

Eén JSON-bestand per leerpad, in UTF-8, met de extensie `.leerpad.json`. Het bevat geen commentaar, geen komma na het laatste element en geen tekst ervoor of erna.

## Het leerpad

| veld | verplicht | wat |
|---|---|---|
| `formaat` | ja | altijd `"leer-leerpad/1"` |
| `titel` | ja | naam van het leerpad, max. 100 tekens |
| `taal` | nee | taalcode als "it-IT" bij een leerpad voor een vreemde taal; dan leest de app `uitspraak` voor |
| `beschrijving` | nee | één of twee zinnen |
| `bron` | nee | waar de inhoud vandaan komt, bijvoorbeeld "Eigen notities" of de titel van een boek. Geldt voor elk inzicht zonder eigen `bron`. |
| `gemaaktDoorAI` | nee | `true` als er geen bron is en de inhoud uit algemene kennis komt. Standaard `false`. |
| `merk` | nee | `{ "naam": max. 40 tekens, "kleur": "#22577a", "logo": ingesloten plaatje, zelfde regels als `docent.foto`, "link": webadres met https://, "linkTekst": max. 40 tekens }`. De link staat bij Instellingen en groot in beeld als de cursist de cursus af heeft. De kleur wordt de achtergrond van de hele app. De app kiest zelf donkere of witte tekst en schuift de kleur zo nodig iets op, zodat alles leesbaar blijft. |
| `mot` | nee | `false` haalt Mot, de mot die opeet wat je vergeet, uit de app. Doe dat bij onderwerpen waar een grap niet past. De docent legt dan alleen uit. |
| `doel` | nee | het leerdoel dat de app voorstelt, zie hieronder |
| `docent` | nee | wie de lessen geeft, zie hieronder. Zonder `docent` legt niemand op naam uit; Mot is er altijd. |
| `onderwerpen` | ja | lijst van 1 tot 30 onderwerpen, in de volgorde waarin je ze wilt leren |

## Het leerdoel (mag weg)

De app stelt dit doel voor na de eerste les. De gebruiker bevestigt het, past het aan of slaat het over. Daarna rekent de app uit hoeveel nieuwe inzichten er per dag nodig zijn.

| Veld | Verplicht | Regel |
|---|---|---|
| `doel.waarvoor` | ja | max. 160 tekens: wat iemand met de kennis gaat doen, niet wat die gaat leren |
| `doel.onderwerpen` | nee | lijst met namen van onderwerpen uit dit leerpad, letterlijk. Zonder deze lijst kiest de app |
| `doel.datum` of `doel.weken` | nee | een datum als "2027-01-31", of een aantal weken van 1 tot 26 vanaf de start |
| `doel.bron` | nee | max. 160 tekens: waar je dit doel uit afleidt, bijvoorbeeld "je jaarplan, punt 2" |

## De docent (mag weg)

De docent heet je welkom en legt uit na elk antwoord. Bedoeld voor de maker van een cursus.

| veld | verplicht | wat |
|---|---|---|
| `naam` | ja | max. 40 tekens |
| `rol` | nee | max. 40 tekens, bijvoorbeeld "je docent" |
| `foto` | nee | een vierkante foto. Zonder foto staat de eerste letter van de naam er. `data:image/jpeg;base64,...` (ook png of webp), max. 200.000 tekens, dus ongeveer 300 bij 300 pixels |
| `zinnen` | nee | `{ "welkom": [...], "goed": [...], "fout": [...], "klaar": [...] }`: 1 tot 20 zinnen per lijst, max. 120 tekens per zin. Zonder eigen zinnen gebruikt de app standaardzinnen. |

Geef je inzichten een eigen `bron`, zoals "les 3, minuut 12", dan verwijst de docent bij een fout antwoord naar die plek.

## Een onderwerp

| veld | verplicht | wat |
|---|---|---|
| `naam` | ja | max. 60 tekens, uniek |
| `intro` | nee, wel aangeraden | twee zinnen: waar gaat het over en wat heb je eraan |
| `kern` | nee | lijst van korte zinnen die de inzichten samenvatten, te lezen in de app |
| `inzichten` | ja | lijst inzichten, van makkelijk naar moeilijk. Vanaf 4 kan de app situatievragen stellen. De app verdeelt ze zelf in eenheden van ongeveer 5. |

## Een inzicht

| veld | verplicht | wat |
|---|---|---|
| `titel` | ja | het inzicht als korte uitspraak, max. 100 tekens, uniek in het hele leerpad |
| `kort` | ja | de kern in één zin, max. 120 tekens, zonder de titel te begrijpen |
| `kern` | ja | 2 tot 5 zinnen: wat is het, waarom klopt het, wat doe je ermee |
| `inDePraktijk` | nee | 1 tot 3 zinnen: een concrete toepassing |
| `uitspraak` | nee | alleen bij een vreemde taal, samen met `taal` op het leerpad: wat de app voorleest, in die taal en zonder Nederlands ertussen |
| `doe` | nee, wel aangeraden | één opdracht die de lezer vandaag kan doen, in de gebiedende wijs. De app toont er één aan het eind van een les. |
| `vraag` | ja | open vraag die je alleen kunt beantwoorden als je de kern snapt |
| `bron` | nee | alleen als dit inzicht een andere bron heeft dan het leerpad, bijvoorbeeld een ander boek. Bij eigen notities is één `bron` op het leerpad genoeg. |
| `meerkeuze` | ja | `{ "vraag", "opties": [4 teksten, de eerste is juist], "uitleg" }` |
| `stellingen` | ja | minstens 2: `{ "tekst", "waar": true/false, "uitleg" }`, minstens één ware en één onware |
| `invullen` | ja | `{ "zin" met precies één ___, "antwoord", "afleiders": [minstens 2] }` |
| `zinnen` | nee, wel aangeraden | 1 of meer extra cursuszinnen: `[{ "zin" met precies één ___, "antwoord" }]`, elk met een ander weggelaten woord dan `invullen`. De app wisselt ze af bij het herhalen. |
| `situatie` | ja | 2 of 3 zinnen, minstens 30 tekens, waarin dit inzicht het antwoord is |

## Voorbeeld met één onderwerp en één inzicht

```json
{
  "formaat": "leer-leerpad/1",
  "titel": "Italiaans voor op reis",
  "beschrijving": "De zinnen die je op vakantie het meest nodig hebt.",
  "gemaaktDoorAI": true,
  "onderwerpen": [
    {
      "naam": "Groeten en beleefd zijn",
      "intro": "Met een paar vaste woorden ben je overal welkom. Dit zijn de woorden die je elke dag gebruikt.",
      "kern": ["Buongiorno tot de middag, buonasera daarna."],
      "inzichten": [
        {
          "titel": "Buongiorno tot de middag, buonasera daarna",
          "kort": "Overdag groet je met buongiorno, vanaf de late middag met buonasera.",
          "kern": "Buongiorno betekent goedemorgen of goedendag en gebruik je tot ongeveer de middag. Daarna zeg je buonasera, goedenavond. Bij binnenkomen in een winkel of restaurant groet je altijd.",
          "inDePraktijk": "Je loopt om zeven uur 's avonds een restaurant binnen en zegt buonasera tegen de ober.",
          "vraag": "Hoe groet je in Italië 's ochtends en hoe 's avonds?",
          "meerkeuze": {
            "vraag": "Het is acht uur 's avonds. Hoe groet je de ober?",
            "opties": ["Buonasera", "Buongiorno", "Buonanotte", "Arrivederci"],
            "uitleg": "Vanaf de late middag zeg je buonasera. Buonanotte zeg je pas bij het slapengaan."
          },
          "stellingen": [
            { "tekst": "Buongiorno gebruik je tot ongeveer de middag.", "waar": true, "uitleg": "Daarna wordt het buonasera." },
            { "tekst": "Buonanotte is de gewone groet als je 's avonds een restaurant binnenkomt.", "waar": false, "uitleg": "Buonanotte zeg je bij het slapengaan. Binnenkomen doe je met buonasera." }
          ],
          "invullen": {
            "zin": "'s Ochtends groet je de bakker met ___.",
            "antwoord": "buongiorno",
            "afleiders": ["buonasera", "buonanotte", "arrivederci"]
          },
          "situatie": "Het is half negen 's ochtends en je stapt een kleine bakkerij binnen. De eigenaar kijkt op van de toonbank."
        }
      ]
    }
  ]
}
```

## Wat de app ermee doet

- **Id's en eenheden**: de app maakt ze zelf. De titel van een inzicht is de sleutel van de voortgang. Importeer je een verbeterde versie met dezelfde leerpad-titel, dan blijft de voortgang staan voor elk inzicht dat dezelfde titel heeft.
- **Per les**: een nieuw inzicht wordt eerst uitgelegd (titel, kort, kern, in de praktijk). Daarna volgen oefeningen die moeilijker worden naarmate je het beter kent: meerkeuze en stelling, dan invullen en situatie, dan de open vraag.
- **Tekst**: alles wordt als platte tekst getoond. HTML en Markdown werken niet en zie je letterlijk.
- **Opslag**: alleen in de browser van de gebruiker. Er gaat niets naar een server.
