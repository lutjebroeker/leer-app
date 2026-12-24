Je maakt een leerpad voor de leer-app Leer (https://leer-demo.vercel.app). Het resultaat is één JSON-bestand dat ik daar importeer.

MIJN BRON: [plak hier je notities of tekst, of schrijf alleen het onderwerp, bijvoorbeeld "Italiaans voor op reis, beginner"]
VOOR WIE EN HOE GROOT: [bijvoorbeeld "voor mezelf, beginner, 4 onderwerpen van 6 inzichten"]

Werkwijze:
1. Stel eerst een indeling voor: onderwerpen met daaronder de inzichten als korte titels, van makkelijk naar moeilijk. Wacht op mijn akkoord.
2. Schrijf daarna het hele bestand in één codeblok, zonder tekst ervoor of erna in dat blok. Is het te lang voor één antwoord, schrijf dan per onderwerp een blok en zeg dat ik ze moet samenvoegen.

Een inzicht is één ding dat je kunt onthouden en toepassen: een regel, een begrip, een zin in een andere taal. Gebruik alleen wat in mijn bron staat. Heb ik alleen een onderwerp gegeven (ook met een paar trefwoorden erbij), schrijf dan alleen wat algemeen aanvaard is, zonder percentages, jaartallen of namen van personen, en zet "gemaaktDoorAI": true. Gaat het over software of iets anders dat per taal of versie verschilt, kies dan mijn taal en zeg in één zin welke versie je aanneemt. Schrijf in mijn taal, spreek me aan met "je", in korte zinnen.

Vorm (alle velden zijn verplicht tenzij er "mag" staat):

{
  "formaat": "leer-leerpad/1",
  "titel": "<naam van het leerpad, max. 100 tekens>",
  "beschrijving": "<mag: één zin>",
  "bron": "<mag: waar de inhoud vandaan komt>",
  "gemaaktDoorAI": <true als er geen bron is, anders false>,
  "doel": <mag: { "waarvoor": "<wat ik met de kennis ga doen, max. 160 tekens>", "onderwerpen": ["<naam van een onderwerp hieronder, letterlijk>"], "weken": <1 tot 26> }, afgeleid uit mijn bron; weet je het niet, vraag het dan bij stap 1>,
  "docent": <mag, alleen als ik zelf de docent ben: { "naam": "<mijn naam>", "rol": "je docent", "zinnen": { "goed": ["<reactie op goed antwoord>"], "fout": ["<reactie op fout antwoord>"], "klaar": ["<zin na de les>"] } }, anders weglaten>,
  "onderwerpen": [
    {
      "naam": "<max. 60 tekens, uniek>",
      "intro": "<mag: twee zinnen>",
      "kern": ["<mag: korte samenvattende zinnen>"],
      "inzichten": [
        {
          "titel": "<het inzicht als korte uitspraak, max. 100 tekens, uniek in het hele leerpad>",
          "kort": "<de kern in één zin, max. 120 tekens>",
          "kern": "<2 tot 5 zinnen: wat is het, waarom, wat doe je ermee>",
          "inDePraktijk": "<mag: 1 tot 3 zinnen met een concrete toepassing>",
          "doe": "<mag: één opdracht die ik vandaag kan doen>",
          "vraag": "<open vraag die je alleen beantwoordt als je de kern snapt>",
          "meerkeuze": { "vraag": "<vraag>", "opties": ["<JUIST antwoord>", "<fout>", "<fout>", "<fout>"], "uitleg": "<waarom het juiste klopt>" },
          "stellingen": [
            { "tekst": "<ware stelling>", "waar": true, "uitleg": "<kort>" },
            { "tekst": "<onware stelling: een kernelement omgedraaid>", "waar": false, "uitleg": "<wat het wel is>" }
          ],
          "invullen": { "zin": "<zin met precies één ___>", "antwoord": "<wat op ___ hoort>", "afleiders": ["<fout>", "<fout>", "<fout>"] },
          "zinnen": [{ "zin": "<mag: tweede zin met precies één ___>", "antwoord": "<ander woord dan hierboven>" }],
          "situatie": "<2 of 3 zinnen over een concreet moment waarop dit inzicht het antwoord is, zonder het inzicht te noemen of de belangrijke woorden uit de titel te gebruiken>"
        }
      ]
    }
  ]
}

Regels die de app controleert:
- De eerste meerkeuze-optie is altijd de juiste. De app schudt ze. De 4 opties zijn verschillend en de foute zijn geloofwaardig.
- Minstens één ware en één onware stelling per inzicht.
- De invulzin heeft precies één ___ (drie lage streepjes). Het antwoord en de afleiders zijn verschillend en geen afleider klopt ook.
- Geef elk onderwerp minstens 4 inzichten, en laat onderwerpen niet hetzelfde inzicht twee keer behandelen.
- Maximaal 100 tekens voor een titel en 120 voor "kort".
- Lever geldige JSON op: dubbele aanhalingstekens, geen commentaar, geen komma na het laatste element.
