// Schermen voor wie een leerpad maakt: naam, kleur en docent erop zetten, en een inzicht verbeteren.
// Wordt pas geladen als iemand het opent. `app` geeft de helpers en de opslag van app.js mee.
import { controleerMerk, controleerDocent, controleerLeerpad, naarLeerpad, naarKaartjes } from './leerpad.js';
import { STANDAARDKLEUR } from './merk.js';

export const KLEUREN = ['#ffc52e', '#1f6f5c', '#22577a', '#8c2f39', '#5b3f8c', '#e8e2d6'];

// Verkleint een gekozen plaatje in de browser zelf, zodat het in het leerpad past. Er gaat niets naar een server.
async function plaatje(bestand, { breed, hoog, vullen }) {
  const url = URL.createObjectURL(bestand), b = new Image();
  try { b.src = url; await b.decode(); } finally { URL.revokeObjectURL(url); }
  const s = vullen ? Math.max(breed / b.width, hoog / b.height) : Math.min(1, breed / b.width, hoog / b.height);
  const c = document.createElement('canvas'); c.width = vullen ? breed : Math.max(1, Math.round(b.width * s)); c.height = vullen ? hoog : Math.max(1, Math.round(b.height * s));
  c.getContext('2d').drawImage(b, (c.width - b.width * s) / 2, (c.height - b.height * s) / 2, b.width * s, b.height * s);
  return c.toDataURL(vullen ? 'image/jpeg' : 'image/png', .85);
}

const heleLink = (x) => (!x ? undefined : /^https?:\/\//i.test(x) ? x.replace(/^http:/i, 'https:') : `https://${x}`);

export function merkScherm(app, terug) {
  const { S, $, $$, esc, scherm, terugKnop, zetMerk } = app, oud = S.data;
  const m = { ...oud.merk }, d = app.eigen ? { ...oud.docent } : {}; // de docent van een voorbeeld neem je niet over
  const veld = (id, label, waarde, extra = '') => `<label for="${id}"><b>${label}</b></label><input id="${id}" value="${esc(waarde ?? '')}" autocomplete="off" ${extra}>`;
  scherm(`<div class="kop-rij">${terugKnop('Terug')}</div>
    <h1>Zet je naam erop</h1><p>Zo zien je cursisten het. Je ziet de kleur meteen.</p>
    <form id="mk">
      ${veld('m-naam', 'Naam van je bedrijf of cursus', m.naam, 'maxlength="40" required')}
      <fieldset><legend><b>Kleur</b></legend><div class="stalen">${KLEUREN.map((k) => `<label class="staal" style="background:${k}"><input type="radio" name="staal" class="sr" value="${k}" aria-label="Kleur ${k}" ${(m.kleur ?? STANDAARDKLEUR) === k ? 'checked' : ''}></label>`).join('')}<label class="staal eigen"><span>Eigen</span><input type="color" id="m-kleur" class="sr" value="${esc(m.kleur ?? STANDAARDKLEUR)}"></label></div></fieldset>
      <label class="knop" for="m-logo">${m.logo ? 'Ander logo' : 'Kies je logo'}</label><input type="file" id="m-logo" accept="image/*" class="sr">
      ${veld('d-naam', 'Wie legt uit?', d.naam, 'maxlength="40" placeholder="Je eigen naam, of leeg"')}
      <label class="knop" for="d-foto">${d.foto ? 'Andere foto' : 'Kies je foto'}</label><input type="file" id="d-foto" accept="image/*" class="sr">
      ${veld('d-welkom', 'Jouw welkom', d.zinnen?.welkom?.[0], 'maxlength="120" placeholder="Bijvoorbeeld: leuk dat je er bent"')}
      ${veld('m-link', 'Waar gaat een cursist na afloop heen?', m.link, 'inputmode="url" maxlength="300" placeholder="jouwsite.nl/vervolg"')}
      <label class="instelling"><span>Mot in beeld</span><input type="checkbox" id="m-mot" ${oud.mot === false ? '' : 'checked'}></label>
      <p id="m-fout" class="fout-tekst" role="alert"></p>
      <button class="knop hoofd" type="submit">Bekijk als cursist</button>
    </form>`, { klasse: 'bewerk' });
  const verwerk = () => {
    m.naam = $('#m-naam').value.trim(); m.link = heleLink($('#m-link').value.trim()); d.naam = $('#d-naam').value.trim();
    const w = $('#d-welkom').value.trim(), { welkom, ...rest } = d.zinnen ?? {}, zinnen = w ? { ...rest, welkom: [w] } : rest;
    if (Object.keys(zinnen).length) d.zinnen = zinnen; else d.zinnen = undefined;
    const schoon = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''));
    const { merk, docent, mot, ...data } = oud;
    return { ...data, ...(m.naam ? { merk: schoon(m) } : {}), ...(d.naam ? { docent: { rol: 'je docent', ...schoon(d) } } : {}), ...($('#m-mot').checked ? {} : { mot: false }) };
  };
  const toon = () => { S.data = { ...oud, merk: { naam: 'x', ...oud.merk, kleur: m.kleur ?? STANDAARDKLEUR } }; zetMerk(); S.data = oud; };
  const kies = (k) => { m.kleur = k; toon(); };
  $$('[name=staal]').forEach((r) => (r.onchange = () => kies(r.value)));
  $('#m-kleur').oninput = (e) => { $$('[name=staal]').forEach((r) => { r.checked = false; }); kies(e.target.value); };
  const kiesBeeld = (id, zet, vorm) => { $(id).onchange = async (e) => {
    const f = e.target.files[0], knop = $(`label[for="${id.slice(1)}"]`); if (!f) return;
    try { zet(await plaatje(f, vorm)); knop.textContent = 'Gekozen. Tik voor een andere'; } catch { $('#m-fout').textContent = 'Dat plaatje kan ik niet lezen. Kies een jpg of png.'; }
  }; };
  kiesBeeld('#m-logo', (x) => { m.logo = x; }, { breed: 360, hoog: 120 });
  kiesBeeld('#d-foto', (x) => { d.foto = x; }, { breed: 280, hoog: 280, vullen: true });
  $('#terug').onclick = () => { zetMerk(); terug(); };
  $('#mk').onsubmit = (e) => {
    e.preventDefault(); const data = verwerk();
    const fouten = [...(data.merk ? controleerMerk(data.merk) : []), ...(data.docent ? controleerDocent(data.docent) : [])];
    if (fouten.length) { $('#m-fout').textContent = fouten[0].replace(/"merk\.link"/, 'De link').replace(/"merk\.logo"/, 'Je logo').replace(/"docent\.foto"/, 'Je foto'); return; }
    app.bewaarEigen(data, '#cursist', (tekst) => { $('#m-fout').textContent = tekst; });
  };
}

// Wat een AI schreef, klopt niet altijd. De titel blijft staan: daar hangt je voortgang aan.
export function inzichtScherm(app, id, terug) {
  const { S, $, $$, esc, scherm, terugKnop } = app, p = naarLeerpad(S.data);
  const z = p.onderwerpen.flatMap((o) => o.inzichten).find((x) => `i:${x.titel}` === id), { invullen: i, meerkeuze: q } = z;
  const vak = (naam, label, waarde, max = 1000) => `<label for="e-${naam}"><b>${label}</b></label><textarea id="e-${naam}" class="gewoon" rows="2" maxlength="${max}" required>${esc(waarde)}</textarea>`;
  scherm(`<div class="kop-rij">${terugKnop('Terug')}</div>
    <h1>Verbeter dit inzicht</h1><p>${esc(z.titel)}</p>
    <form id="ei">
      ${vak('kort', 'In één zin', z.kort, 120)}${vak('kern', 'De uitleg', z.kern)}
      ${vak('zin', 'De zin, met het woord dat Mot opeet tussen [haken]', i.zin.replace('___', `[${i.antwoord}]`), 300)}
      ${vak('af', 'Foute woorden, met komma\'s ertussen', i.afleiders.join(', '), 200)}
      ${vak('vraag', 'De meerkeuzevraag', q.vraag, 300)}
      ${q.opties.map((o, n) => vak(`o${n}`, n ? `Fout antwoord ${n}` : 'Het goede antwoord', o, 300)).join('')}
      <p id="e-fout" class="fout-tekst" role="alert"></p>
      <button class="knop hoofd" type="submit">Bewaar</button>
    </form>`, { klasse: 'bewerk' });
  $('#terug').onclick = terug;
  $('#ei').onsubmit = (e) => {
    e.preventDefault(); const v = (n) => $(`#e-${n}`).value.trim(), gat = v('zin').match(/\[([^\]]+)\]/);
    if (!gat) { $('#e-fout').textContent = 'Zet één woord in de zin tussen [haken].'; return; }
    z.kort = v('kort'); z.kern = v('kern'); z.meerkeuze = { ...q, vraag: v('vraag'), opties: q.opties.map((_, n) => v(`o${n}`)) };
    z.invullen = { ...i, zin: v('zin').replace(gat[0], '___'), antwoord: gat[1].trim(), afleiders: v('af').split(',').map((x) => x.trim()).filter(Boolean) };
    const { fouten } = controleerLeerpad(p);
    if (fouten.length) { $('#e-fout').textContent = fouten[0].replace(/^Onderwerp .*?: /, ''); return; }
    app.bewaarEigen(naarKaartjes(p), '', (tekst) => { $('#e-fout').textContent = tekst; }, terug);
  };
}
