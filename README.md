# Leer

Leer is een gratis leer-app voor je eigen kennis. Mot eet wat je vergeet: uit de zinnen die je geleerd hebt verdwijnt een woord, net voordat je het kwijt bent. Jij haalt het terug, in een paar minuten per dag. Geen punten en geen reeksen.

**Probeer hem:** https://leer-demo.vercel.app

Er staan twee voorbeelden klaar ("Italiaans voor op reis" en "Slim werken met AI"). Je kunt ook in de app zelf een leerpad van je eigen notities maken: plak ze erin, de app maakt een opdracht voor je chatbot en leest het antwoord weer in. Geef je zelf een cursus, dan zet je er je eigen naam, kleur en foto op.

*English summary below.*

## Je eigen leerpad maken

Een leerpad is één JSON-bestand: onderwerpen, inzichten en per inzicht een uitleg plus oefeningen (meerkeuze, waar of niet waar, invullen en een situatie). Je hoeft dat niet zelf te schrijven. Het snelst gaat het in de app (**Van je eigen notities**). Werk je liever buiten de app, kies dan één van deze drie routes:

| route | voor wie | hoe |
|---|---|---|
| **Claude-skill** (claude.ai of de Claude-app) | iedereen met Claude | Download [`leerpad-maken.zip`](https://leer-demo.vercel.app/downloads/leerpad-maken.zip) en upload hem bij *Customize → Skills*. Code-uitvoering moet aanstaan. Vraag daarna: "maak een leerpad van …". |
| **Claude Code-plugin** | wie met Claude Code werkt, bijvoorbeeld met een map notities | `/plugin marketplace add lutjebroeker/leer-app` en dan `/plugin install leer@leer-app`. Vraag daarna om een leerpad, of typ `/leer:leerpad-maken`. Zonder plugin kan het ook: kopieer `skills/leerpad-maken/` naar `~/.claude/skills/`. |
| **Losse prompt** | ChatGPT, Gemini en andere chatbots | Kopieer [`prompt.md`](prompt.md), vul je bron in en plak het antwoord in de app. |

Open daarna https://leer-demo.vercel.app/app, kies **Importeer een leerpad** en kies het bestand of plak de tekst. De app controleert het bestand en zegt per inzicht wat er niet klopt. Die melding kun je kopiëren en teruggeven aan de chatbot.

Op een iPhone zet je de app eerst op het beginscherm (deel-knop, "Zet op beginscherm") en importeer je daarna in die app.

Het formaat staat in [`skills/leerpad-maken/formaat.md`](skills/leerpad-maken/formaat.md). Controleren kan ook zonder de app: `node skills/leerpad-maken/scripts/valideer.mjs mijn.leerpad.json`.

## Privacy

Er is geen account en geen server. Je leerpaden en je voortgang staan alleen in de opslag van je eigen browser (`localStorage`). Wis je die, dan ben je ze kwijt. Bewaar je leerpad dus als bestand; dat kan in de app bij Instellingen, net als een kopie van je voortgang. Op een iPhone kan Safari na een week zonder bezoek alles van een site wissen; zet de app daarom op je beginscherm.

## Zelf draaien of aanpassen

Er is geen bouwstap: het zijn statische bestanden.

- **Lokaal:** `npx serve .` in deze map, en open http://localhost:3000.
- **Online:** zet de repo op Vercel, Netlify, Cloudflare Pages of GitHub Pages. Die publiceren de map zoals hij is. [Deploy op Vercel](https://vercel.com/new/clone?repository-url=https://github.com/lutjebroeker/leer-app).

Wat waar staat:

- `index.html`, `site.css`: de uitlegpagina.
- `app/`: de app zelf (gewone JavaScript-modules). `app/leerpad.js` controleert en zet om, `app/srs.js` doet de herhaling, `app/les.js` stelt de lessen samen, `app/mot.js` zet Mot in elkaar uit de lagen in `app/mot/`.
- `app/voorbeelden/`: de voorbeeld-leerpaden.
- `skills/leerpad-maken/`: de skill (SKILL.md, formaat, controlescript).
- `.claude-plugin/`: de plugin en de marketplace voor Claude Code.

Hoe de herhaling werkt: elk inzicht heeft een interval dat groeit als je het goed hebt (een vereenvoudigde vorm van SM-2). Een inzicht zit vast als je het een week of langer onthoudt. Met een leerdoel en een datum rekent de app uit wat je per dag moet doen.

## Licentie

MIT. Je mag het gebruiken, aanpassen en doorgeven, ook in je eigen werk of bedrijf. Gemaakt door [Jelle Spek](https://jellespek.nl). Wil je Leer voor je team, met jullie handboek of training als leerpad? Neem dan [contact](https://jellespek.nl) op.

---

## English summary

Leer is a free learning app for your own knowledge: a few minutes a day of spaced repetition. A moth called Mot eats words out of sentences you learned, just before you forget them, and you take them back. No points, no streaks. The interface is in Dutch. A learning path is one JSON file (`leer-leerpad/1`) with topics, insights and exercises. You can make one from your notes, a text or just a topic with the included Claude skill (claude.ai zip or the Claude Code plugin: `/plugin marketplace add lutjebroeker/leer-app`, then `/plugin install leer@leer-app`) or with the plain prompt for any chatbot. Then import it at https://leer-demo.vercel.app/app. Everything stays in your browser's localStorage: no account and no server. Static files with no build step. MIT licensed.
