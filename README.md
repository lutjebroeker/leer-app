# Leer

Leer is een gratis leer-app in de stijl van Duolingo, maar dan voor je eigen kennis. Je doet korte lessen en krijgt herhaling op het moment dat je iets bijna vergeten bent. Elk inzicht is een stapel stenen, en er komt pas een steen bij als je iets na dagen en weken nog weet.

**Probeer hem:** https://leer.jellespek.nl

Er staan twee voorbeelden klaar ("Italiaans voor op reis" en "Slim werken met AI"). Je kunt ook je eigen leerpad importeren. Dat maak je met AI uit je notities, een cursus of een boek, of uit alleen een onderwerp.

*English summary below.*

## Je eigen leerpad maken

Een leerpad is één JSON-bestand: onderwerpen, inzichten en per inzicht een uitleg plus oefeningen (meerkeuze, waar of niet waar, invullen en een situatie). Je hoeft dat niet zelf te schrijven. Kies één van deze drie routes:

| route | voor wie | hoe |
|---|---|---|
| **Claude-skill** (claude.ai of de Claude-app) | iedereen met Claude | Download [`leerpad-maken.zip`](https://leer.jellespek.nl/downloads/leerpad-maken.zip) en upload hem bij *Customize → Skills*. Code-uitvoering moet aanstaan. Vraag daarna: "maak een leerpad van …". |
| **Claude Code-plugin** | wie met Claude Code werkt, bijvoorbeeld met een map notities | `/plugin marketplace add lutjebroeker/leer-app` en dan `/plugin install leer@leer-app`. Vraag daarna om een leerpad, of typ `/leer:leerpad-maken`. Zonder plugin kan het ook: kopieer `skills/leerpad-maken/` naar `~/.claude/skills/`. |
| **Losse prompt** | ChatGPT, Gemini en andere chatbots | Kopieer [`prompt.md`](prompt.md), vul je bron in en plak het antwoord in de app. |

Open daarna https://leer.jellespek.nl/app, kies **Importeer een leerpad** en kies het bestand of plak de tekst. De app controleert het bestand en zegt per inzicht wat er niet klopt. Die melding kun je kopiëren en teruggeven aan de chatbot.

Op een iPhone zet je de app eerst op het beginscherm (deel-knop, "Zet op beginscherm") en importeer je daarna in die app.

Het formaat staat in [`skills/leerpad-maken/formaat.md`](skills/leerpad-maken/formaat.md). Controleren kan ook zonder de app: `node skills/leerpad-maken/scripts/valideer.mjs mijn.leerpad.json`.

## Privacy

Er is geen account en geen server. Je leerpaden en je voortgang staan alleen in de opslag van je eigen browser (`localStorage`). Wis je die, dan ben je ze kwijt. Bewaar je leerpad dus als bestand; dat kan ook vanuit de app, via Profiel → *Downloaden om te delen*.

## Zelf draaien of aanpassen

Er is geen bouwstap: het zijn statische bestanden.

- **Lokaal:** `npx serve .` in deze map, en open http://localhost:3000.
- **Online:** zet de repo op Vercel, Netlify, Cloudflare Pages of GitHub Pages. Die publiceren de map zoals hij is. [Deploy op Vercel](https://vercel.com/new/clone?repository-url=https://github.com/lutjebroeker/leer-app).

Wat waar staat:

- `index.html`, `site.css`: de uitlegpagina.
- `app/`: de app zelf (gewone JavaScript-modules). `app/leerpad.js` controleert en zet om, `app/srs.js` doet de herhaling en de beheersingsniveaus, `app/les.js` stelt de lessen samen, `app/bouwwerk.js` tekent het bouwwerk van stenen.
- `app/voorbeelden/`: de voorbeeld-leerpaden.
- `skills/leerpad-maken/`: de skill (SKILL.md, formaat, controlescript).
- `.claude-plugin/`: de plugin en de marketplace voor Claude Code.

Hoe de herhaling werkt: elk inzicht heeft een interval dat groeit als je het goed hebt (een vereenvoudigde vorm van SM-2). Een onderwerp stijgt een niveau als 80% van de inzichten de volgende drempel haalt: één keer gezien, dan 3, 7, 14 en 30 dagen onthouden. Vaak openen of veel lessen doen telt niet mee.

## Licentie

MIT. Je mag het gebruiken, aanpassen en doorgeven, ook in je eigen werk of bedrijf. Gemaakt door [Jelle Spek](https://jellespek.nl). Wil je Leer voor je team, met jullie handboek of training als leerpad? Neem dan [contact](https://jellespek.nl) op.

---

## English summary

Leer is a free, Duolingo-style learning app for your own knowledge: short daily lessons with spaced repetition, and a vegetable garden that only grows when you still remember something days and weeks later. The interface is in Dutch. A learning path is one JSON file (`leer-leerpad/1`) with topics, insights and exercises. You can make one from your notes, a text or just a topic with the included Claude skill (claude.ai zip or the Claude Code plugin: `/plugin marketplace add lutjebroeker/leer-app`, then `/plugin install leer@leer-app`) or with the plain prompt for any chatbot. Then import it at https://leer.jellespek.nl/app. Everything stays in your browser's localStorage: no account and no server. Static files with no build step. MIT licensed.
