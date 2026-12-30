// Chat mit den Agenten: Was darf vorgeschlagen werden, und was steht auf der Karte? Reine Berechnung, getestet in chat.test.mjs.
// Claude nennt nur Aktion und Werte. Geprüft und beschrieben wird hier, mit denselben Regeln wie in den Formularen.
import { pruefePlan, pausiere, wende, zeitVon, istSpezial } from './plan.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
import { plane, kurz, spanne, geld, leseGeld, pruefeRabatt, rabattVerlust } from './ladenregeln.js';
import { tausend } from './konto.js';

export const TON = ['Wie immer: ruhig und andächtig', 'Tröstlich', 'Ermutigend', 'Nachdenklich', 'Erzählend, wie eine Geschichte'], LANG = ['Wie immer, 8 bis 12 Minuten', 'Eher kurz, rund 8 Minuten', 'Eher lang, rund 12 Minuten'];
const txt = d => ({ type: 'string', description: d }), zahl = d => ({ type: 'number', description: d });
const akt = (name, beschreibung, felder, pflicht = []) => ({ name, description: beschreibung, inputSchema: { type: 'object', properties: felder, required: pflicht, additionalProperties: false } });
const FOLGE = txt('Kennung aus dem Stand, z. B. J1F07'), TAG = 'JJJJ-MM-TT';
/** Aktionen pro Agent. Jede erzeugt nur eine Karte, ausgeführt wird nach dem Klick des Besitzers. */
export const AKTIONEN = {
  plan: [
    akt('folge_aendern', 'Termin oder Titel einer künftigen Folge ändern, sie streichen oder wieder aufnehmen.', { folge: FOLGE, datum: txt(TAG), uhrzeit: txt('HH:MM, Zürich'), titel: txt('Neuer Titel'), streichen: { type: 'boolean', description: 'true = streichen, false = wieder aufnehmen' } }, ['folge']),
    akt('pause_planen', 'Zeitraum ohne reguläre Folgen. Spätere Folgen rücken nach.', { von: txt(TAG), bis: txt(TAG) }, ['von', 'bis']),
  ],
  skript: [akt('thema_aendern', 'Titel, Bibelstelle oder Wünsche einer künftigen Folge ändern.', { folge: FOLGE, titel: txt('Neuer Titel'), stelle: txt('Bibelstelle'), ton: { type: 'string', enum: TON }, laenge: { type: 'string', enum: LANG }, gedanke: txt('Gedanke, der vorkommen soll, höchstens 400 Zeichen') }, ['folge'])],
  credits: [akt('budget_aendern', 'Budgetgrenze ändern. 0 schaltet einen Wert aus.', { folge: zahl('Höchstens Credits pro Folge'), reserve: zahl('Credits, die immer übrig bleiben') })],
  studio: [akt('szene_oeffnen', 'Szene einer wartenden Folge im Studio öffnen, auf Wunsch mit Bildbeschreibung. Gekauft wird erst im Studio.', { folge: FOLGE, szene: txt('Nummer der Szene, z. B. 03'), bild: txt('Was auf dem neuen Bild zu sehen sein soll') }, ['folge', 'szene'])],
  schnitt: [akt('schnitt_oeffnen', 'Schnittplatz an einer Szene öffnen.', { folge: FOLGE, szene: txt('Nummer der Szene, z. B. 03') }, ['folge', 'szene'])],
  upload: [akt('video_aendern', 'Termin oder Texte eines Videos auf YouTube ändern. Beschreibung nur nach video_lesen.', { video: txt('Kennung des Videos aus dem Stand'), datum: txt(TAG), uhrzeit: txt('HH:MM, Zürich'), titel: txt('Ganzer neuer Titel'), beschreibung: txt('Ganze neue Beschreibung') }, ['video'])],
  shorts: [
    akt('ausschnitt_aendern', 'Short mit anderen Sätzen oder anderem Titel neu erstellen. Satznummern vorher mit saetze_lesen holen.', { folge: FOLGE, von: zahl('Nummer des ersten Satzes'), bis: zahl('Nummer des letzten Satzes'), titel: txt('Titel im Bild, 3 bis 60 Zeichen') }, ['folge']),
    akt('short_planen', 'Upload eines fertigen Shorts vorbereiten. Hochgeladen wird erst im Formular.', { folge: FOLGE, datum: txt(TAG), uhrzeit: txt('HH:MM, Zürich') }, ['folge', 'datum']),
  ],
  community: [akt('antwort_schreiben', 'Antwort auf einen offenen Kommentar vorbereiten. Gesendet wird erst im Formular.', { kommentar: txt('Kennung des Kommentars aus dem Stand'), text: txt('Antwort, höchstens drei Sätze') }, ['kommentar', 'text'])],
  shop: [
    akt('preis_aendern', 'Preis eines Produkts setzen oder um einen Betrag ändern. Entweder preis oder um angeben.', { produkt: txt('Nummer des Produkts aus dem Stand'), preis: txt('Neuer Preis in Franken, z. B. 12.90'), um: txt('Änderung in Franken, z. B. 2.00 oder -1.00') }, ['produkt']),
    akt('text_aendern', 'Titel oder Beschreibung eines Produkts ändern. Vorher produkt_lesen.', { produkt: txt('Nummer des Produkts'), titel: txt('Neuer Titel'), text: txt('Ganze neue Beschreibung. Leerzeile = Absatz, «- » = Liste') }, ['produkt']),
    akt('rabatt_anlegen', 'Rabattcode für alle Produkte anlegen, gilt sofort.', { code: txt('3 bis 20 Grossbuchstaben oder Zahlen'), prozent: zahl('Ganze Zahl von 1 bis 90'), bis: txt(TAG) }, ['code', 'prozent', 'bis']),
    akt('auftrag_geben', 'Freier Auftrag oder Produktsuche für alles, wofür es keine andere Aktion gibt. Startet einen eigenen Claude-Lauf.', { art: { type: 'string', enum: ['frei', 'recherche'] }, text: txt('Der Auftrag in klaren Worten') }, ['art', 'text']),
  ],
  pruefung: [], analyse: [],
};
/** Welche Karten der Klick direkt ausführt. Alles andere öffnet das ausgefüllte Formular. */
export const DIREKT = ['folge_aendern', 'pause_planen', 'thema_aendern', 'budget_aendern', 'ausschnitt_aendern', 'preis_aendern', 'text_aendern', 'rabatt_anlegen', 'auftrag_geben'];

const datum = d => new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(d));
const termin = (d, z) => `${datum(d)}, ${z}`, str = x => (typeof x === 'string' ? x.trim() : ''), z2 = x => String(x ?? '').trim().replace(/^\D+/, '').padStart(2, '0');
const nein = fehler => ({ fehler }), scharf = t => /ß/.test(t);
const folgeVon = (id, w) => w.plan.find(f => f.id === str(id));
function planaenderung(a, w, zeilen, titel) {
  const f = folgeVon(a.id, w); if (Object.keys(a).length < 2) return nein('Das steht schon so im Plan.'); if (w.erledigt(a.id)) return nein(`${f.label} ist schon in Produktion oder hochgeladen. Den Termin eines hochgeladenen Videos ändert der Publisher.`);
  const p = pruefePlan(w.plan, [a], w.heute); return p.fehler.length ? nein(p.fehler.join('. ')) : { titel, zeilen, hinweise: p.warnungen, tat: { aenderungen: [a] } };
}
const PRUEFE = {
  folge_aendern(x, w) {
    const f = folgeVon(x.folge, w); if (!f) return nein('Diese Folge steht nicht im Plan.'); const a = { id: f.id }, z = [], d = str(x.datum) || f.datum, u = str(x.uhrzeit) || zeitVon(f), t = str(x.titel);
    if (!zuerich(d, u)) return nein('Datum oder Uhrzeit ist ungültig.'); if (d !== f.datum) a.datum = d; if (u !== zeitVon(f)) a.uhrzeit = u; if (a.datum || a.uhrzeit) z.push({ was: 'Termin', alt: termin(f.datum, zeitVon(f)), neu: termin(d, u) });
    if (t && t !== f.titel) { if (scharf(t) || t.length > 80) return nein('Titel: höchstens 80 Zeichen, «ss» statt «ß».'); a.titel = t; z.push({ was: 'Titel', alt: f.titel, neu: t }); }
    if (typeof x.streichen === 'boolean' && x.streichen !== !!f.gestrichen) { a.gestrichen = x.streichen; z.push({ was: 'Folge', alt: f.gestrichen ? 'gestrichen' : 'im Plan', neu: x.streichen ? 'gestrichen' : 'im Plan' }); }
    return planaenderung(a, w, z, `${f.label}: ${f.titel}`);
  },
  pause_planen(x, w) {
    const von = str(x.von), bis = str(x.bis); if (!zuerich(von, '12:00') || !zuerich(bis, '12:00') || bis < von || von <= w.heute) return nein('Bitte einen gültigen Zeitraum ab morgen angeben.');
    const l = pausiere(w.plan, von, bis, w.heute); if (!l.length) return nein('In diesem Zeitraum liegt keine reguläre Folge.'); const p = pruefePlan(w.plan, l, w.heute); if (p.fehler.length) return nein(p.fehler.join('. '));
    const z = l.slice(0, 4).map(a => { const f = folgeVon(a.id, w); return { was: f.label, alt: datum(f.datum), neu: datum(a.datum) }; });
    return { titel: `Pause vom ${datum(von)} bis ${datum(bis)}`, zeilen: z, hinweise: [...(l.length > 4 ? [`Dazu rücken ${l.length - 4} weitere Folgen nach.`] : []), 'Spezialfolgen behalten ihr Datum.', ...p.warnungen], tat: { aenderungen: l } };
  },
  thema_aendern(x, w) {
    const f = folgeVon(x.folge, w); if (!f) return nein('Diese Folge steht nicht im Plan.'); const a = { id: f.id }, z = [], alt = f.wunsch || {}, neu = { ...alt }, t = str(x.titel), s = str(x.stelle);
    if (scharf(t + s + str(x.gedanke))) return nein('Bitte «ss» statt «ß».'); if (t.length > 80 || s.length > 60 || str(x.gedanke).length > 400) return nein('Zu lang: Titel höchstens 80, Stelle 60, Gedanke 400 Zeichen.');
    if (t && t !== f.titel) { a.titel = t; z.push({ was: 'Titel', alt: f.titel, neu: t }); } if (s && s !== (f.stelle || '')) { a.stelle = s; z.push({ was: 'Bibelstelle', alt: f.stelle || 'keine', neu: s }); }
    for (const [k, n, l] of [['ton', 'Ton', TON], ['laenge', 'Länge', LANG]]) if (str(x[k])) { if (!l.includes(str(x[k]))) return nein(`${n}: nur ${l.join(', ')}.`); const v = str(x[k]) === l[0] ? '' : str(x[k]); if (v !== (alt[k] || '')) { if (v) neu[k] = v; else delete neu[k]; z.push({ was: n, alt: alt[k] || l[0], neu: v || l[0] }); } }
    if (str(x.gedanke) && str(x.gedanke) !== (alt.gedanke || '')) { neu.gedanke = str(x.gedanke); z.push({ was: 'Gedanke', alt: alt.gedanke || 'keiner', neu: neu.gedanke }); }
    if (JSON.stringify(neu) !== JSON.stringify(alt)) a.wunsch = neu; const r = planaenderung(a, w, z, `${f.label}: ${f.titel}`); if (r.hinweise && a.stelle && !istSpezial(f)) r.hinweise = [...r.hinweise, 'Prüfe, ob die Stelle zur Reihenfolge passt.']; return r;
  },
  budget_aendern(x, w) {
    const g = w.grenze, n = { folge: x.folge ?? g.folge, reserve: x.reserve ?? g.reserve }, gut = v => Number.isInteger(v) && (v === 0 || v >= 1000 && v <= 200000), wort = v => (v ? `${tausend(v)} Credits` : 'aus'); if (!gut(n.folge) || !gut(n.reserve)) return nein('Nur 0 oder eine ganze Zahl von 1000 bis 200000.');
    const z = [['folge', 'Pro Folge höchstens'], ['reserve', 'Reserve']].filter(([k]) => n[k] !== g[k]).map(([k, was]) => ({ was, alt: wort(g[k]), neu: wort(n[k]) })); if (!z.length) return nein('Das ist schon so eingestellt.');
    const halt = n.folge ? w.plan.filter(f => !f.gestrichen && f.datum > w.heute && f.credits > n.folge).length : 0; return { titel: 'Budgetgrenze', zeilen: z, hinweise: [...(halt ? [`Nach heutigem Plan würden ${halt} Folgen anhalten.`] : []), ...(w.rest != null && n.reserve > w.rest ? ['Die Reserve ist höher als dein jetziger Rest. Jede Folge würde anhalten.'] : []), 'Gilt ab der nächsten Produktion.'], tat: { budget: n } };
  },
  szene_oeffnen: (x, w) => szene(x, w, ['bilder', 'schnitt'], 'Studio'),
  schnitt_oeffnen: (x, w) => szene(x, w, ['schnitt', 'bilder'], 'Schnittplatz'),
  video_aendern(x, w) {
    const v = w.videos?.find(y => y.id === str(x.video)); if (!v) return nein('Dieses Video ist nicht in der Liste.'); const z = [], tat = { video: v.id }, t = str(x.titel), b = str(x.beschreibung), d = str(x.datum), u = str(x.uhrzeit);
    if (d || u) { const altD = v.iso ? w.tag(v.iso) : '', altU = v.iso ? w.uhr(v.iso) : '16:00', iso = zuerich(d || altD, u || altU), p = pruefeTermin(iso, { privacy_status: v.lage }, w.jetzt); if (!p.ok) return nein(p.grund); if (iso !== v.iso && !(v.iso && Date.parse(iso) === Date.parse(v.iso))) { tat.datum = d || altD; tat.zeit = u || altU; z.push({ was: 'Termin', alt: v.iso ? termin(altD, altU) : 'keiner bekannt', neu: termin(tat.datum, tat.zeit) }); } }
    if (t && t !== v.titel) { tat.titel = t; z.push({ was: 'Titel', alt: v.titel, neu: t }); } if (b && b !== v.beschreibung.trim()) { if (!w.gelesen?.has(v.id)) return nein('Zuerst video_lesen aufrufen, damit in der Beschreibung nichts verloren geht.'); tat.beschreibung = b; z.push({ was: 'Beschreibung', alt: `${v.beschreibung.length} Zeichen`, neu: b }); }
    if (!z.length) return nein('Das steht schon so auf YouTube.'); const alt = { titel: v.titel, beschreibung: v.beschreibung, tags: v.tags }, schon = pruefeTexte(alt), f = pruefeTexte({ ...alt, titel: t || v.titel, beschreibung: b || v.beschreibung }).filter(y => !schon.includes(y)); if (f.length) return nein(f.join(' '));
    return { titel: v.titel.split(' | ')[0], zeilen: z, hinweise: ['YouTube wird erst nach deiner Bestätigung im Formular geändert.'], tat };
  },
  ausschnitt_aendern(x, w) {
    const s = w.shorts?.find(y => y.id === str(x.folge)); if (!s) return nein('Zu dieser Folge gibt es keinen Short.'); if (!s.saetze) return nein('Zuerst saetze_lesen aufrufen.'); if (s.art === 'hook') return nein('Dieser Short ist neu gesprochen und hat keinen Ausschnitt. Änderungen macht Claude im Projekt.'); const n = { von: x.von ?? s.von, bis: x.bis ?? s.bis, titel: str(x.titel) || s.titel };
    if (![n.von, n.bis].every(i => Number.isInteger(i) && s.saetze[i])) return nein('Diese Satznummer gibt es nicht.'); const f = w.pruefeAusschnitt(s.saetze, n.von, n.bis, n.titel); if (f.length) return nein(f.join(' '));
    const z = []; if (n.von !== s.von || n.bis !== s.bis) { z.push({ was: 'Beginnt mit', alt: s.saetze[s.von].t, neu: s.saetze[n.von].t }, { was: 'Endet mit', alt: s.saetze[s.bis].t, neu: s.saetze[n.bis].t }, { was: 'Länge', alt: `${Math.round(w.laenge(s.saetze, s.von, s.bis))} Sekunden`, neu: `${Math.round(w.laenge(s.saetze, n.von, n.bis))} Sekunden` }); } if (n.titel !== s.titel) z.push({ was: 'Titel im Bild', alt: s.titel, neu: n.titel }); if (!z.length) return nein('Der Short ist schon so.');
    return { titel: `Short zu ${s.label}`, zeilen: z, hinweise: ['Wird neu erstellt, das dauert ein paar Minuten. 0 Credits.'], tat: { short: { folge: s.id, ...n } } };
  },
  short_planen(x, w) {
    const s = w.shorts?.find(y => y.id === str(x.folge)); if (!s) return nein('Zu dieser Folge gibt es keinen Short.'); if (s.oben) return nein('Dieser Short ist schon hochgeladen oder unterwegs.'); const d = str(x.datum), u = str(x.uhrzeit) || '18:00', p = pruefeTermin(zuerich(d, u), { privacy_status: 'private' }, w.jetzt); if (!p.ok) return nein(p.grund);
    const f = w.plan.find(y => !y.gestrichen && y.datum === d); if (f) return nein(`An diesem Tag erscheint ${f.label}. Bitte einen freien Tag wählen.`); return { titel: `Short zu ${s.label}`, zeilen: [{ was: 'Erscheint', alt: 'nicht geplant', neu: termin(d, u) }], hinweise: ['Hochgeladen wird erst im Formular.'], tat: { folge: s.id, datum: d, zeit: u } };
  },
  antwort_schreiben(x, w) {
    const k = w.kommentare?.find(y => y.id === str(x.kommentar)); if (!k) return nein('Dieser Kommentar ist nicht offen.'); const f = w.pruefeAntwort(str(x.text)); if (f.length) return nein(f.join(' '));
    return { titel: 'Antwort auf Kommentar', zeilen: [{ was: 'Kommentar', alt: '', neu: k.text.slice(0, 300) }, { was: 'Antwort', alt: '', neu: str(x.text) }], hinweise: ['Gesendet wird erst im Formular.'], tat: { kommentar: k.id, text: str(x.text) } };
  },
  preis_aendern(x, w) {
    const p = produkt(x, w); if (p.fehler) return p; const fest = str(x.preis), um = str(x.um); if (!!fest === !!um) return nein('Entweder einen Preis oder eine Änderung angeben.'); const n = leseGeld((fest || um).replace(/^[-+]/, '')); if (!n || fest.startsWith('-')) return nein('Den Betrag bitte wie 12.90 angeben.');
    const auftrag = fest ? { art: 'fest', preise: Object.fromEntries(p.varianten.map(v => [v.preis, n])) } : { art: 'plus', rappen: um.startsWith('-') ? -n : n }, r = plane([p], auftrag); if (r.aus.length) return nein(r.aus.join('. ')); if (!r.l.length) return nein('Der Preis ist schon so.');
    const k = new Map(p.varianten.map(v => [v.id, v.kosten])), unter = r.l[0].v.filter(v => k.get(v.id) > 0 && v.neu[0] <= k.get(v.id)); if (unter.length) return nein(`Damit gäbe es keinen Gewinn mehr: Der Einkauf kostet bis ${geld(Math.max(...unter.map(v => k.get(v.id))))} Franken. Wenn du das wirklich willst, geht es im Formular des Produkts.`);
    const ohne = p.varianten.some(v => !(v.kosten > 0)), streich = r.l[0].v.some(v => v.neu[1] != null && v.neu[1] <= v.neu[0]);
    return { titel: p.titel, zeilen: [{ was: 'Preis in Franken', alt: spanne(p.varianten), neu: kurz(r.l[0]).split(' → ')[1] }], hinweise: [...(p.varianten.length > 1 ? [`Betrifft ${r.l[0].v.length} von ${p.varianten.length} Varianten.`] : []), ...(ohne ? ['Bei mindestens einer Variante fehlt der Einkaufspreis. Den Gewinn kann ich dort nicht prüfen.'] : []), ...(streich ? ['Der Vergleichspreis wäre nicht höher als der neue Preis.'] : []), 'Gilt sofort im Shop. Rückgängig geht unter «Letzte Änderungen».'], tat: { preis: { art: 'fest', preise: Object.fromEntries(r.l[0].v.map(v => [v.alt[0], v.neu[0]])) }, id: p.id } };   // feste Zuordnung: ein inzwischen anderer Preis bleibt stehen
  },
  text_aendern(x, w) {
    const p = produkt(x, w); if (p.fehler) return p; const d = w.produkttexte?.get(p.id); if (!d) return nein('Zuerst produkt_lesen aufrufen.'); const t = str(x.titel), b = str(x.text), z = [], neu = {}; if (scharf(t + b)) return nein('Bitte «ss» statt «ß».'); if (t.length > 200) return nein('Der Titel ist zu lang.');
    if (t && t !== d.titel) { neu.titel = t; z.push({ was: 'Titel', alt: d.titel, neu: t }); } if (b && b !== d.text.trim()) { neu.text = b; z.push({ was: 'Beschreibung', alt: d.text.trim(), neu: b }); } if (!z.length) return nein('Das steht schon so im Shop.');
    return { titel: p.titel, zeilen: z, hinweise: [...(neu.text && d.fremd ? ['Besondere Formatierungen dieses Textes gehen verloren.'] : []), 'Gilt sofort im Shop. Rückgängig geht unter «Letzte Änderungen».'], tat: { text: neu, id: p.id } };
  },
  rabatt_anlegen(x, w) {
    const r = { code: str(x.code).toUpperCase(), prozent: x.prozent, bis: str(x.bis) }, f = pruefeRabatt(r, w.heute); if (f.length) return nein(f.join(' ')); if (!zuerich(r.bis, '23:59')) return nein('Das Enddatum gibt es nicht.'); if (!w.produkte) return nein('Der Shop ist gerade nicht lesbar.'); const u = rabattVerlust(w.produkte, r.prozent);
    return { titel: `Rabattcode ${r.code}`, zeilen: [{ was: 'Rabatt', alt: '', neu: `${r.prozent} % auf alle Produkte` }, { was: 'Gültig bis', alt: '', neu: datum(r.bis) }], hinweise: [...(u ? [`Achtung: Damit verkaufst du ${u} ${u === 1 ? 'Produkt' : 'Produkte'} unter dem Einkaufspreis.`] : []), 'Gilt ab sofort, einmal pro Kunde.'], tat: { rabatt: r } };
  },
  auftrag_geben(x) {
    const t = str(x.text); if (!['frei', 'recherche'].includes(x.art) || t.length < 10 || t.length > 1500) return nein('Der Auftrag braucht 10 bis 1500 Zeichen.'); return { titel: x.art === 'frei' ? 'Auftrag für den Shop' : 'Produktsuche', zeilen: [{ was: 'Auftrag', alt: '', neu: t }], hinweise: ['Startet einen eigenen Claude-Lauf. Kostet etwas Geld, tut er nichts und fragt zurück.'], tat: { auftrag: { art: x.art, text: t } } };
  },
};
function produkt(x, w) { if (!w.produkte) return nein('Der Shop ist gerade nicht lesbar.'); const p = w.produkte.find(y => y.id.split('/').pop() === str(x.produkt)); return !p ? nein('Dieses Produkt gibt es nicht. Nummer aus dem Stand verwenden.') : p.varianten?.length ? p : nein('Die Preise dieses Produkts sind nicht gelesen.'); }
function szene(x, w, stand, wo) {
  const p = w.pakete?.find(y => y.id === str(x.folge) && stand.includes(y.stand)); if (!p) return nein('Diese Folge wartet nicht auf dich. Bilder und Schnitt lassen sich nur ändern, solange die Folge angehalten ist.'); const k = z2(x.szene); if (!p.szenen.includes(k)) return nein(`Szene ${+k || k} gibt es nicht.`); const b = str(x.bild); if (b && (b.length < 10 || b.length > 600)) return nein('Die Bildbeschreibung braucht 10 bis 600 Zeichen.');
  return { titel: `${p.label}, Szene ${+k}`, zeilen: b ? [{ was: 'Neues Bild', alt: '', neu: b }] : [{ was: 'Öffnet', alt: '', neu: `${wo} bei Szene ${+k}` }], hinweise: wo === 'Studio' ? ['Preis und Rückfrage kommen im Studio. Bis dahin kostet nichts.'] : [], tat: { folge: p.id, szene: k, ...(b && { bild: b }) } };
}
/** Prüft einen Vorschlag. Ergebnis: {fehler} oder Karte {agent, name, args, titel, zeilen, hinweise, direkt}. tat geht nie in die Datenbank, sie wird beim Klick neu berechnet. */
export function pruefe(agent, name, args, w) {
  if (!AKTIONEN[agent]?.some(a => a.name === name)) return nein('Diese Aktion gehört nicht zu diesem Agenten.'); if (!args || typeof args !== 'object' || Array.isArray(args)) return nein('Angaben fehlen.');
  const r = PRUEFE[name](args, w); return r.fehler ? r : { agent, name, args, direkt: DIREKT.includes(name), hinweise: [], ...r };
}
/** Hat sich seit dem Vorschlag etwas geändert? Verglichen wird, was auf der Karte steht. */
export const veraltet = (karte, neu) => !!neu.fehler || JSON.stringify([karte.titel, karte.zeilen, karte.hinweise]) !== JSON.stringify([neu.titel, neu.zeilen, neu.hinweise]);

const WORTE = {
  shop: 'shop produkt produkte bestellung bestellungen bestellt rabatt rabattcode gutschein lieferant dsers kollektion ring kette armband shirt einkaufspreis verkaufspreis preis preise franken', shorts: 'short shorts hochformat ausschnitt clip', community: 'kommentar kommentare antwort antworten antworte', credits: 'credits credit budget budgetgrenze kosten kostet reserve elevenlabs reicht reichen',
  analyse: 'aufrufe aufruf zuschauer absprung abspringen zahlen statistik reichweite herkunft suchbegriffe wachstum abos abonnenten klicks', upload: 'youtube beschreibung schlagwörter thumbnail veröffentlicht veröffentlichen hochgeladen freigeben freigabe', pruefung: 'prüfer geprüft prüfung fehler warnung warnungen checkliste qualität',
  schnitt: 'schneiden schnitt kürzen untertitel musik übergang zoom', studio: 'bild bilder stimme sprechen aufnahme', skript: 'skript thema themen bibelstelle stelle ton gedanke wunsch', plan: 'verschieben verschiebe verschieb pause ferien streichen streiche termin datum plan folgenplan nächste kommt erscheint',
};
export const NAMEN = { plan: /planer/i, skript: /autor/i, credits: /buchhalter/i, studio: /studio/i, schnitt: /cutter/i, upload: /publisher/i, shorts: /shorts-?macher/i, community: /community/i, shop: /shop-?betreuer/i, pruefung: /prüfer/i, analyse: /analyst/i };
/** Wer ist zuständig? Agent, 'chef' für einen Überblick, '' wenn die Wortliste nicht reicht. */
export function zustaendig(text, zuletzt = '') {
  const n = Object.keys(NAMEN).filter(k => NAMEN[k].test(text)); if (n.length === 1) return n[0];
  const w = text.toLowerCase().match(/[a-zäöüé]+/g) || [], p = Object.entries(WORTE).map(([k, l]) => { const s = new Set(l.split(' ')); return [k, w.filter(x => s.has(x)).length]; }).sort((a, b) => b[1] - a[1]);
  if (p[0][1] && p[0][1] > p[1][1]) return p[0][0]; if (p[0][1]) return ''; if (/überblick|wartet|offen|zu tun|was steht|alles gut|wie läuft/i.test(text)) return 'chef'; return zuletzt && w.length <= 6 ? zuletzt : '';
}
