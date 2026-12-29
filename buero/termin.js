// Termine und YouTube-Texte prüfen. Reine Logik, getestet in termin.test.mjs.
const TZ = 'Europe/Zurich', MIN = 60e3;
// Einmal anlegen: Ein neuer Formatierer kostet auf dem Handy fast eine Millisekunde
const MINUTE = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' });
/** ISO-Zeit mit Zeitzone, null wenn es die Uhrzeit an dem Tag nicht gibt (Sommerzeit) oder die Eingabe ungültig ist. */
export function zuerich(datum, zeit) {
  if (!/^\d{4}-\d\d-\d\d$/.test(datum || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(zeit || '')) return null;
  for (const z of ['+02:00', '+01:00']) {
    const iso = `${datum}T${zeit}:00${z}`, t = new Date(iso);
    if (!isNaN(t) && MINUTE.format(t) === `${datum} ${zeit}`) return iso;
  }
  return null;
}
export function pruefeTermin(iso, video, jetzt = new Date()) {
  const nein = grund => ({ ok: false, grund });
  if (video?.privacy_status !== 'private') return nein('Das Video ist schon öffentlich. Der Termin lässt sich nicht mehr ändern.');
  if (!iso) return nein('Datum und Uhrzeit prüfen: Diese Zeit gibt es nicht.');
  if (Date.parse(iso) - jetzt < 15 * MIN) return nein('Der Termin muss mindestens 15 Minuten in der Zukunft liegen.');
  return { ok: true, grund: '' };
}
export function pruefeTexte({ titel, beschreibung, tags }) {
  const f = [], t = titel.trim(), alles = [titel, beschreibung, ...tags].join(' ');
  if (!t) f.push('Der Titel fehlt.');
  if (t.length > 100) f.push(`Der Titel hat ${t.length} Zeichen, erlaubt sind 100.`);
  const lang = new TextEncoder().encode(beschreibung).length; if (lang > 5000) f.push(`Die Beschreibung ist zu lang: ${lang} von 5000 (Umlaute zählen doppelt).`);
  if (/[<>]/.test(alles)) f.push('YouTube erlaubt die Zeichen < und > nicht.');
  if (/@/.test(titel + beschreibung)) f.push('Bitte ohne @.');
  if (/ß/.test(alles)) f.push('Bitte «ss» statt «ß».');
  if (!beschreibung.includes('northloom-ch.com')) f.push('In der Beschreibung fehlt northloom-ch.com.');
  if (tags.join(',').length + tags.filter(x => /\s/.test(x)).length * 2 > 500) f.push('Die Schlagwörter sind zusammen zu lang, erlaubt sind 500 Zeichen.');
  return f;
}
