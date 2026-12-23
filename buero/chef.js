// Chefzimmer: alles, was auf den Besitzer wartet, an einem Ort. Dazu Bildergalerie im Salon und nächster Termin.
import { neu, knopf } from './dom.js';
import { ableiten, tag } from './logik.js';
import { zeitVon, produktion } from './plan.js';
import { fenster } from './hochladen.js';
import { zuerich } from './termin.js';
import { offeneFehler, urteil } from './pruefer.js';

const TAG = 864e5;
/** «Weiter» ist über zwei Stunden her und danach kam nichts mehr: Der Lauf ist nicht gestartet oder abgebrochen. */
export function haengt(p, w, events, jetzt = new Date()) {
  if (!w?.asset || w.asset !== p.asset || jetzt - Date.parse(w.zeit) < 2 * 36e5) return false;
  if (fenster(w.zeit) !== fenster(Date.parse(w.zeit) + 230 * 6e4) && jetzt - Date.parse(w.zeit) < 4 * 36e5) return false;   // der Lauf wartet auf das neue Tageslimit (nl.py haengt_ab)
  const e = events.filter(x => x.folge === p.id && x.zeit > w.zeit).sort((a, b) => (a.zeit < b.zeit ? 1 : -1))[0]; return !e || !['ende', 'wartet'].includes(e.zustand) && jetzt - Date.parse(e.zeit) > 2 * 36e5;
}
/** Liste von {titel, text, ziel}: ziel ist der Arbeitsplatz, an dem es weitergeht. Reine Berechnung. */
const vorbei = (f, { pakete = [], termine = {}, uploads = {}, events = [], jetzt = new Date() }) => { const p = produktion(f); return !f.gestrichen && !f.video && p < tag(jetzt) && !uploads[f.id]?.video_id && !pakete.some(x => x.id === f.id) && !Object.values(termine).some(t => t.folge === f.id) && !events.some(e => e.folge === f.id && (['ende', 'wartet'].includes(e.zustand) || jetzt - Date.parse(e.zeit) < 3 * 36e5)); };
/** Produktionstag vorbei, und der Lauf kam bis zum Hochladen (Meldung oder bestandene Prüfung) oder das Video steht schon auf YouTube: zuerst nachsehen, nie neu planen.
 *  «Fehlt wirklich» (geprueft) gilt nur bis zum nächsten Versuch, und die Liste von YouTube geht immer vor. */
export const uploadOffen = (f, x) => {
  const u = x.uploads?.[f.id], b = x.berichte?.[f.id], neuer = t => !(u?.geprueft >= t); if (!vorbei(f, x)) return false;
  return (x.videos || []).some(v => (v.video_title || '').trim().endsWith(`, ${f.label}`)) || !!(u && u.zustand !== 'frei') || (x.events || []).some(e => e.folge === f.id && e.schritt === 'upload' && neuer(e.zeit)) || !!b && urteil(b).zustand !== 'fehler' && neuer(b.zeit || '');
};
/** Nur die letzten drei Wochen melden: Ältere Büro-Meldungen fehlen vielleicht schon. */
export const jung = (f, jetzt = new Date()) => jetzt - Date.parse(produktion(f)) <= 21 * TAG;
/** Produktionstag vorbei, und die Folge ist sicher nicht auf YouTube: Sie darf einen neuen Tag bekommen. */
export const verpasst = (f, x) => vorbei(f, x) && !uploadOffen(f, x);
export function wartetAufMich({ plan = [], events = [], pakete = [], auftraege = [], ergebnisse = {}, berichte = {}, laden = null, termine = {}, weiter = {}, uploads = {}, videos = null, laeuft = false, sicher = true, jetzt = new Date() }) {
  const l = [], name = id => { const f = plan.find(x => x.id === id); return f ? `${f.label} «${f.titel}»` : id; }, s = ableiten(events, jetzt);
  const rolle = Object.entries(s.rollen).find(([, r]) => ['problem', 'stumm'].includes(r.zustand));
  if (rolle) l.push({ titel: rolle[1].zustand === 'problem' ? 'Problem in der Produktion' : 'Keine Meldung mehr', text: [name(s.folge), rolle[1].text].filter(Boolean).join(': '), ziel: rolle[0] });
  for (const b of offeneFehler(berichte, jetzt)) if (!(rolle?.[0] === 'pruefung' && s.folge === b.folge)) l.push({ titel: 'Prüfer hat Fehler gefunden', text: `${name(b.folge)}: ${urteil(b).text}. Wird nicht hochgeladen.`, ziel: 'pruefung', folge: b.folge });
  const gesehen = new Set(); for (const e of [...events].sort((a, b) => (a.zeit < b.zeit ? 1 : -1))) { if (!e.folge || gesehen.has(e.folge)) continue; gesehen.add(e.folge); const f = plan.find(x => x.id === e.folge); if (e.zustand === 'wartet' && e.schritt === 'upload' && !Object.entries(termine).some(([v, t]) => t.folge === e.folge || f?.video === v) && !(f && Date.parse(zuerich(f.datum, zeitVon(f))) < jetzt - 14 * TAG)) l.push({ titel: 'Folge freigeben', text: `${name(e.folge)} liegt privat auf YouTube.`, ziel: 'upload' }); }
  for (const p of pakete) if (p.stand !== 'fertig' && !laeuft && haengt(p, weiter[p.id], events, jetzt)) l.push({ titel: 'Folge steht still', text: `${name(p.id)}: Seit dem letzten «Weiter» kam keine Meldung. Sieh in den letzten Lauf der Serie und starte dann nochmals.`, ziel: { budget: 'credits', skript: 'skript', bilder: 'studio' }[p.stand] || 'upload' });
  for (const p of pakete) if (!l.some(x => x.titel === 'Folge steht still' && x.text.startsWith(name(p.id)))) { const x = { budget: ['Budgetgrenze erreicht', p.grund || 'Es wurde noch nichts bezahlt.', 'credits'], skript: ['Skript ansehen', 'Danach entstehen Bilder und Stimme.', 'skript'], bilder: ['Bilder und Stimme ansehen', 'Danach entsteht das Video.', 'studio'], schnitt: uploads[p.id]?.video_id ? ['Upload in den Plan eintragen', 'Das Video ist auf YouTube, der Folgenplan weiss es noch nicht.', 'upload'] : ['Fertiges Video hochladen', 'Es liegt bereit und geht erst nach deinem Klick auf YouTube.', 'upload'] }[p.stand]; if (x) l.push({ titel: x[0], text: `${name(p.id)}. ${x[1]}`, ziel: x[2] }); }
  const lage = { events, pakete, termine, berichte, uploads, videos, jetzt }; for (const f of plan.filter(f => jung(f, jetzt))) if (!laeuft && sicher && uploadOffen(f, lage)) l.push({ titel: 'Upload prüfen', text: `${name(f.id)}: Unklar, ob das Video auf YouTube ist. Sieh beim Publisher nach.`, ziel: 'upload', folge: f.id }); else if (!laeuft && sicher && verpasst(f, lage)) l.push({ titel: 'Folge verpasst', text: `${name(f.id)} ist nicht erschienen. Gib ihr beim Planer einen neuen Tag.`, ziel: 'plan', folge: f.id });
  const a = auftraege.at(-1), r = a && ergebnisse[a.id]; if (r && !r.ok && jetzt - Date.parse(a.zeit) < 2 * TAG) l.push({ titel: 'Auftrag abgelehnt', text: r.grund || 'Ohne Begründung', ziel: a.inhalt?.schnitt ? 'schnitt' : a.inhalt?.ersatz ? 'studio' : a.inhalt?.thumb ? 'upload' : a.inhalt?.budget ? 'credits' : 'plan' });
  for (const x of laden?.punkte || []) l.push({ titel: `Shop: ${x.titel}`, text: x.text, ziel: 'shop' });
  return l;
}
/** Zeitpunkt der nächsten Veröffentlichung laut Plan, null wenn nichts mehr kommt. */
export function naechsterTermin(plan, jetzt = new Date()) { const l = plan.filter(f => !f.gestrichen).map(f => Date.parse(zuerich(f.datum, zeitVon(f)))).filter(t => t > jetzt); return l.length ? Math.min(...l) : null; }

export function erstelleChef(wurzel, { liste, gehe, name }) {
  return { zeige() {
    const l = liste(), ul = neu('ul', null, 'videos');
    for (const x of l) { const li = neu('li'), b = knopf('', () => gehe(x.ziel, x.folge)); b.append(neu('strong', x.titel), neu('span', x.text), neu('span', `Zum Platz: ${name(x.ziel)}`, 'leise')); li.append(b); ul.append(li); }
    wurzel.replaceChildren(neu('h2', 'Wartet auf dich'), ...(l.length ? [ul] : [neu('p', 'Nichts offen. Das Team kommt allein weiter.')]));
  } };
}
export function erstelleGalerie(wurzel, { folgen }) {
  let auswahl = null;
  return { waehle(f) { auswahl = f; }, zeige() {
    const l = folgen(), ul = neu('ul', null, 'folgenbilder');
    for (const f of l) { const li = neu('li'), a = neu('a'), b = neu('img'); b.src = f.bild; b.alt = ''; b.loading = 'lazy'; a.href = f.url; a.target = '_blank'; a.rel = 'noopener'; a.append(b, neu('strong', `${f.label}: ${f.titel}`), neu('span', 'Auf YouTube ansehen', 'leise')); if (f.folge === auswahl) a.dataset.wahl = 1; li.append(a); ul.append(li); }
    wurzel.replaceChildren(neu('h2', 'Alle Folgen'), ...(l.length ? [ul] : [neu('p', 'Noch keine Bilder da.')])); wurzel.querySelector('[data-wahl]')?.focus({ preventScroll: true }); wurzel.querySelector('[data-wahl]')?.scrollIntoView({ block: 'nearest' });
  } };
}
