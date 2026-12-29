// Jahreszeit, Schmuck und Wetter aus dem Datum: auf jedem Gerät gleich, nicht das echte Wetter.
// Einmal anlegen: Ein neuer Formatierer kostet auf dem Handy fast eine Millisekunde
const TAGFORM = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich', dateStyle: 'short' }); const STUNDE = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' });
const teile = d => { const [j, m, t] = TAGFORM.format(d).split('-').map(Number); return { j, m, t, h: +STUNDE.format(d).replace(/\D/g, '') }; };
const wurf = (n, s) => { let x = Math.imul(n ^ (s * 0x9e3779b9), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 2 ** 32; };
/** nass: ab dem ersten Regen bis zum Abend. wetter: klar | regen | sturm | schnee. Wettertage dauern von «ab» bis «bis» Uhr. */
export function stimmung(datum) {
  const { j, m, t, h } = teile(datum), n = j * 372 + m * 31 + t, zeit = m <= 2 || m === 12 ? 'winter' : m <= 5 ? 'fruehling' : m <= 8 ? 'sommer' : 'herbst';
  const tagesart = wurf(n, 1) < 0.25 ? (zeit === 'winter' ? 'schnee' : wurf(n, 2) < 0.25 ? 'sturm' : 'regen') : 'klar', ab = 7 + Math.floor(wurf(n, 3) * 8), bis = ab + 4 + Math.floor(wurf(n, 4) * 6);
  return { jahreszeit: zeit, tagesart, wetter: h >= ab && h < bis ? tagesart : 'klar', nass: h >= ab && (tagesart === 'regen' || tagesart === 'sturm'), schmuck: m === 12 || (m === 1 && t <= 6) };
}
