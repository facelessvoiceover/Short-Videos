// Folgenplan ändern. Änderungen haben immer feste Werte. Dieselben Regeln stehen in northloom/nl.py (plan);
// plan_beispiele.json prüft beide.
import { zuerich } from './termin.js';
const TAG = 864e5, FRUEH = '14:00', SCHLECHT = /[ß@<>]/;
export const plus = (datum, n) => new Date(Date.parse(datum) + n * TAG).toISOString().slice(0, 10);
const wochentag = datum => new Date(datum).getUTCDay();
export const istSpezial = f => f.id.startsWith('J1S');
export const zeitVon = f => f.uhrzeit || '16:00';
export const vorlaufVon = f => Math.max(f.vorlauf || 0, zeitVon(f) < FRUEH ? 1 : 0);
export const produktion = f => plus(f.datum, -vorlaufVon(f));
const nr = f => +f.id.slice(3), nachDatum = (a, b) => (a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0);

export function wende(folgen, aenderungen) {
  const m = new Map(folgen.map(f => [f.id, { ...f }]));
  for (const a of aenderungen) {
    if (a.neu) { if (!m.has(a.neu.id)) m.set(a.neu.id, { credits: 10200, label: `Spezialfolge ${+a.neu.id.slice(3)}`, ...a.neu }); continue; }
    const f = m.get(a.id); if (f) for (const k of ['datum', 'uhrzeit', 'vorlauf', 'gestrichen', 'titel', 'stelle', 'botschaft', 'wunsch']) if (k in a) f[k] = a[k];
  }
  return [...m.values()].sort(nachDatum);
}
/** Heute in Produktion oder schon hochgeladen. Verpasste Folgen (Tag vorbei, kein Video) darf man verschieben. */
export const gesperrt = (f, heute) => !f.gestrichen && (!!f.video || produktion(f) === heute);
/** Erster Tag ab «ab», an dem keine Folge erscheint. */
export function freierTag(plan, ab) { let d = ab; while (plan.some(p => !p.gestrichen && p.datum === d)) d = plus(d, 1); return d; }
export function naechsteSpezial(folgen) { return `J1S${String(Math.max(0, ...folgen.filter(istSpezial).map(nr)) + 1).padStart(2, '0')}`; }

/** Prüft den Plan nach den Änderungen. heute: 'JJJJ-MM-TT' in Zürich. */
export function pruefePlan(alt, aenderungen, heute) {
  const fehler = [], warnungen = [], vorher = new Map(alt.map(f => [f.id, f])), ids = new Set();
  for (const a of aenderungen) {
    const id = a.neu?.id || a.id, f = vorher.get(id); ids.add(id);
    if (a.neu) { if (f) fehler.push(`${id} gibt es schon`); if (!/^J1S\d\d+$/.test(id) || !a.neu.titel?.trim()) fehler.push('Spezialfolge: Titel fehlt'); }
    else if (!f) fehler.push(`${id} steht nicht im Plan`);
    else if (gesperrt(f, heute)) fehler.push(`${f.label} ist schon in Produktion oder hochgeladen`);
    if (a.id && 'stelle' in a && !istSpezial(a) && !/\d/.test(a.stelle)) fehler.push(`${id}: Die Bibelstelle braucht ein Kapitel, zum Beispiel 1. Mose 3`);
  }
  if (aenderungen.some(a => SCHLECHT.test([(a.neu || a).titel, (a.neu || a).stelle, (a.neu || a).botschaft].join(' ')))) fehler.push('Titel, Stelle und Botschaft bitte ohne ß, @, < und >');
  if (fehler.length) return { fehler, warnungen };
  const neu = wende(alt, aenderungen), aktiv = neu.filter(f => !f.gestrichen && f.datum >= heute), tage = new Map(), prod = new Map();
  for (const f of neu.filter(x => ids.has(x.id) && !x.gestrichen)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(f.datum) || isNaN(Date.parse(f.datum)) || !zuerich(f.datum, zeitVon(f))) { fehler.push(`${f.label}: Datum oder Uhrzeit ungültig`); continue; }
    if (!Number.isInteger(f.vorlauf || 0) || (f.vorlauf || 0) < 0 || f.vorlauf > 7) fehler.push(`${f.label}: Vorproduktion 0 bis 7 Tage`);
    if (produktion(f) <= heute) fehler.push(`${f.label}: Die Produktion müsste vor morgen starten`);
  }
  if (fehler.length) return { fehler, warnungen };
  for (const f of aktiv) {
    if (tage.has(f.datum)) fehler.push(`${tage.get(f.datum).label} und ${f.label} liegen beide auf dem ${f.datum}`); else tage.set(f.datum, f);
    const p = produktion(f); if (prod.has(p)) { if (prod.get(p).datum !== f.datum) fehler.push(`${prod.get(p).label} und ${f.label} würden beide am ${p} produziert`); } else prod.set(p, f);
  }
  const reihe = aktiv.filter(f => !istSpezial(f)); const i = reihe.findIndex((f, j) => j && nr(f) < nr(reihe[j - 1]));
  if (i > 0) warnungen.push(`${reihe[i].label} käme nach ${reihe[i - 1].label}. Die Bibel-Reihenfolge stimmt dann nicht.`);
  return { fehler, warnungen };
}

/** Pause von–bis: reguläre Folgen rücken auf den nächsten freien Mi oder Sa nach (Besitzer 30.12.2026). Spezialfolgen bleiben. */
export function pausiere(folgen, von, bis, heute) {
  const fest = new Set(folgen.filter(f => istSpezial(f) && !f.gestrichen).map(f => f.datum)), aus = []; let letzter = '';
  for (const f of folgen.filter(x => !istSpezial(x) && !x.gestrichen && x.datum >= von && produktion(x) > heute).sort(nachDatum)) {
    let d = f.datum > letzter ? f.datum : plus(letzter, 1);
    while (d !== f.datum && (![3, 6].includes(wochentag(d)) || fest.has(d)) || (d >= von && d <= bis)) d = plus(d, 1);
    letzter = d; if (d !== f.datum) aus.push({ id: f.id, datum: d });
  }
  return aus;
}
export async function auftragstext(nummer, inhalt) {
  const json = JSON.stringify({ nr: nummer, ...inhalt }), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json));
  const sha = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
  return { sha, json, text: `AUFTRAG ${nummer}\nSHA256 ${sha}\n${json}` };
}
