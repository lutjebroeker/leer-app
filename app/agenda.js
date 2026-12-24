// Een dagelijkse herinnering in je eigen agenda, tot en met de datum van je leerdoel. Geen server, geen meldingen
// vanuit de app: een gewoon .ics-bestand dat elke agenda kan openen. Tijden zijn "zwevend", dus altijd lokale tijd.
const veilig = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\s+/g, ' ').trim();
const enc = new TextEncoder();
// Regels in een .ics zijn hooguit 75 bytes; langer loopt door op een volgende regel die met een spatie begint.
const vouw = (r) => { const uit = []; let nu = ''; for (const c of r) { if (enc.encode(nu + c).length > 73) { uit.push(nu); nu = ' '; } nu += c; } return [...uit, nu].join('\r\n'); };

export function agendaBestand({ naam, datum, tijd, vandaag, link, minuten = 10 }) {
  const dag = (d) => d.replaceAll('-', ''), [u, m] = tijd.split(':').map(Number), eind = u * 60 + m + minuten;
  const hhmm = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}${String(n % 60).padStart(2, '0')}00`;
  const begin = `${dag(vandaag)}T${hhmm(u * 60 + m)}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Leer//NL', 'BEGIN:VEVENT', `UID:leer-${dag(vandaag)}-${dag(datum)}@leer`, `DTSTAMP:${dag(vandaag)}T000000Z`,
    `DTSTART:${begin}`, eind < 1440 ? `DTEND:${dag(vandaag)}T${hhmm(eind)}` : 'DURATION:PT10M', `RRULE:FREQ=DAILY;UNTIL=${dag(datum)}T235959`,
    `SUMMARY:${veilig(`Oefenen: ${naam}`)}`, `DESCRIPTION:${veilig(`Een paar minuten. ${link}`)}`, `URL:${link}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${veilig(naam)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(vouw).join('\r\n') + '\r\n';
}
