---
name: leerpad-maken
description: Maakt van notities, een tekst, cursus of alleen een onderwerp een leerpad (JSON) voor de Leer-app, met uitleg en oefeningen per inzicht. Gebruik bij "maak een leerpad", "leerpad voor Leer".
license: MIT
---

# Een leerpad maken voor Leer

Leer (https://leer.jellespek.nl) is een gratis leer-app: korte lessen en herhaling op het juiste moment. Mot, een pluizige mot, eet woorden uit de cursuszinnen (`invullen.zin`) die je dreigt te vergeten, en de lezer typt ze terug. Die zinnen staan groot in beeld, dus maak ze op zichzelf leesbaar en het weggelaten woord het kernwoord: liefst één woord, hooguit drie. Jij maakt het bestand dat iemand daar importeert. Het formaat staat in `formaat.md` naast dit bestand. Lees dat eerst helemaal.

## 1. Wat is de bron

Er zijn drie soorten. Vraag het als het niet duidelijk is.

- **Eigen notities**: een map of losse bestanden (Obsidian, Notion-export, Word, tekst). Gebruik alleen wat erin staat.
- **Een tekst**: een artikel, hoofdstuk, cursus, handboek of transcript, geplakt of als bestand. Gebruik alleen wat erin staat.
- **Alleen een onderwerp** ("Italiaans voor op reis", "Excel-formules"): je schrijft de inhoud zelf uit algemene kennis. Zet dan `"gemaaktDoorAI": true`. De app laat de gebruiker dan zien dat er geen bron achter zit.

Vraag daarnaast in één bericht, alleen wat je nog niet weet: voor wie is het (niveau, doel), en hoe groot. Standaard is 3 tot 6 onderwerpen met elk 4 tot 8 inzichten. Meer dan 150 inzichten in één pad is te veel; stel dan meerdere leerpaden voor.

## 2. Indeling

Maak eerst een indeling: onderwerpen, en per onderwerp de inzichten als korte titels, van makkelijk naar moeilijk. Laat die in een korte lijst zien en vraag of het zo goed is. Ga daarna in één keer door tot het bestand af is.

Een **inzicht** is één ding dat je kunt onthouden en toepassen: een regel, een begrip, een zin in een andere taal, een stap in een werkwijze. Niet "Hoofdstuk 3", wel "Een voorbeeld zegt meer dan een beschrijving".

## 3. Schrijven

Per inzicht vul je alle velden uit `formaat.md`. De regels die het vaakst misgaan:

- **Meerkeuze: het juiste antwoord staat altijd als eerste.** De app schudt de volgorde. De drie foute opties zijn geloofwaardig, ongeveer even lang als het goede antwoord, en duidelijk fout voor wie het inzicht kent. Geen "alle bovenstaande" en geen grapjes.
- **Stellingen**: minstens één ware en één onware. De onware draait een kernelement om en is te weerleggen met de kern. Geen woordspelletjes.
- **Invullen**: een zin met precies één `___`. Het `antwoord` past daar letterlijk, en geen van de `afleiders` mag ook kloppen. Geef de zin genoeg context (desnoods een korte uitleg tussen haakjes) zodat alleen het antwoord past. Kies afleiders van dezelfde soort en vorm, die alleen qua betekenis fout zijn.
- **Situatie**: 2 of 3 zinnen over een concreet moment waarop dit inzicht het antwoord is. Noem het inzicht niet en gebruik de belangrijke woorden uit de titel niet. De app vraagt dan welk inzicht past, met andere inzichten uit hetzelfde onderwerp als foute keuzes. Situaties binnen een onderwerp moeten dus van elkaar te onderscheiden zijn.
- **Titels zijn uniek** in het hele leerpad. De app onthoudt de voortgang per titel. Verander een titel later niet zonder reden: dan begint dat inzicht opnieuw.
- `kort` is één zin van maximaal 120 tekens. De app gebruikt hem bij koppelvragen, dus hij moet zonder de titel te begrijpen zijn.

Schrijf in de taal van de gebruiker, of van de bron als die anders is en de gebruiker niets zegt. Spreek de lezer aan met "je". Gebruik korte zinnen en gewone taal.

**Feiten.** In situaties en meerkeuzevragen mag je gewone, verzonnen details gebruiken (een collega, een winkel, een rapport). Over het onderwerp zelf verzin je niets. Uit een bron: verzin niets wat er niet in staat, geen getallen, namen of bronnen. Een getal uit de bron mag; een ander getal mag alleen als fout antwoord. Zonder bron: schrijf alleen wat algemeen aanvaard is en wat je zeker weet. Laat percentages, jaartallen, namen van onderzoekers en productdetails die verouderen weg. Twijfel je, laat het inzicht dan weg. Verschilt iets per taal of versie (software, regels per land), kies dan die van de gebruiker en zeg welke je aanneemt. Een onderwerp met een paar trefwoorden ("Excel: formules, sneltoetsen") telt als onderwerp zonder bron.

**Talen leren.** Een inzicht is een zin of een kleine groep woorden met dezelfde functie ("Groeten: buongiorno tot de middag, buonasera daarna"). In `kern` staat de vorm, de betekenis en wanneer je hem gebruikt. Een titel mag dan de vorm "Quanto costa: hoeveel kost het" hebben. Test in de oefeningen herkennen en kiezen: welke zin zeg je hier, wat betekent dit, welk woord ontbreekt. Gebruik alleen vormen die je zeker weet, en geen streektaal of zeldzame uitzonderingen.

**Leerdoel.** Leid uit de notities of het gesprek af waar iemand de kennis voor nodig heeft, en vul `doel` in: een concreet moment of resultaat ("een salarisgesprek voeren"), de onderwerpen die daarvoor nodig zijn en een datum of aantal weken. Staat het in de notities, noem dan de plek in `doel.bron`. Laat het doel tegelijk met de indeling zien. Vind je niets, vraag er dan één keer naar, en laat `doel` weg als er geen antwoord komt. Verzin geen doel.

**Docent.** Maakt iemand het leerpad van een eigen cursus of training, vraag dan of die als docent in de app wil staan. Vul `docent` in met naam en eigen zinnen in de toon van de cursus, en als die in beeld wil ook `foto` of `uiterlijk`. Vul ook `merk` in met de naam en kleur van de cursus. Zet dan ook per inzicht de les in `bron`. Zet nooit een echt persoon als docent neer zonder dat die dat wil. In andere gevallen laat je `docent` weg.

## 4. Controleren

Kun je code uitvoeren en is Node.js er, controleer het bestand dan:

```bash
node scripts/valideer.mjs <bestand>.leerpad.json
```

Het pad is relatief aan de map van deze skill (de map waar dit SKILL.md in staat). Het script gebruikt precies dezelfde regels als de app. Herstel elke fout en draai het opnieuw, tot er "In orde" staat. Opmerkingen (waarschuwingen) mogen blijven staan.

Kun je geen code draaien, loop dan zelf per inzicht na:
- er zijn 4 opties en de eerste is de juiste;
- er is minstens één ware en één onware stelling;
- de invulzin heeft precies één `___`;
- de situatie is minstens 30 tekens;
- de titels zijn uniek;
- de JSON is geldig, zonder commentaar en zonder komma na het laatste element.

De app controleert het bestand bij het importeren ook. Bij een fout geeft hij een melding die de gebruiker aan jou terug kan geven.

## 5. Opleveren

- Lever één bestand op: `<korte-naam>.leerpad.json`. In Claude Code schrijf je het in de huidige map, in claude.ai maak je het als downloadbaar bestand. Plak de JSON niet in je antwoord als het bestand meer dan een paar inzichten bevat.
- Vertel de gebruiker in drie regels hoe het verder gaat:
  1. Open https://leer.jellespek.nl/app en kies "Importeer een leerpad".
  2. Kies het bestand, of plak de inhoud.
  3. Op een iPhone zet je de app eerst op het beginscherm en importeer je daarna in die app.
- Noem hoeveel onderwerpen en inzichten het zijn. Bij `gemaaktDoorAI: true` zeg je dat de inhoud uit algemene kennis komt, en dat de gebruiker die moet controleren voor iets waar veel van afhangt.

Krijg je later een foutmelding van de app terug, verbeter dan alleen die punten en lever het hele bestand opnieuw op. Hou de titels gelijk, zodat de voortgang blijft staan.
