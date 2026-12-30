// Archiv im Salon: ein Ordner pro Folge mit Ablauf, Kosten, Prüfung, Klicks und Link. Gelöscht wird nur auf Knopfdruck.
import { neu, knopf, reihe } from './dom.js';
import { urteil, punkte } from './pruefer.js';
import { kosten, tausend } from './konto.js';
import { ROLLEN, tag, uhr } from './logik.js';

const datum = d => new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(d)), wann = t => `${new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'numeric' }).format(new Date(t))} ${uhr(new Date(t))}`;
const betrifft = (a, id) => (a.inhalt?.aenderungen || []).some(x => (x.neu?.id || x.id) === id) || ['schnitt', 'ersatz', 'hochgeladen', 'thumb', 'stoff'].some(k => a.inhalt?.[k]?.folge === id) || a.inhalt?.film?.quelle?.replace('-short', '') === id;
/** Alles, was der Besitzer zu dieser Folge angeklickt hat, der Reihe nach: [Zeit, Text, schlecht]. */
export function klicks(id, { auftraege = [], ergebnisse = {}, kaeufe = [], uploads = {} }) {
  const l = auftraege.filter(a => betrifft(a, id)).map(a => { const r = ergebnisse[a.id], i = a.inhalt; return [a.zeit, `${i.schnitt || i.film ? 'Video neu erstellt' : i.stoff ? 'In die Ablage gelegt' : i.ersatz ? 'Bild oder Stimme übernommen' : i.hochgeladen ? 'Upload eingetragen' : i.thumb ? 'Thumbnail geändert' : 'Plan geändert'}: ${r ? r.ok ? 'erledigt' : `abgelehnt. ${r.grund || ''}` : 'ohne Rückmeldung'}`, !!r && !r.ok]; });
  for (const k of kaeufe.filter(k => k.folge === id)) l.push([k.zeit, `${k.art === 'bild' ? 'Bild' : 'Stimme'} für ${k.ablage ? 'die Ablage' : `Szene ${+k.szene}`} gekauft, ${tausend(k.preis || 0)} Credits${{ fehler: ': nicht ausgeführt', unklar: ': unklar', verworfen: ': verworfen' }[k.zustand] || ''}`, ['fehler', 'unklar'].includes(k.zustand)]);
  const u = uploads[id]; if (u && u.zustand !== 'frei' && u.zeit) l.push([u.zeit, `Aus dem Büro hochgeladen${u.video_id ? '' : ': unklar'}`, !u.video_id]);
  return l.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
/** Ordner im Regal, älteste zuerst. zustand: ok | offen | fehler (nur die letzten zwei sind farbig). */
export function ordner({ plan, berichte = {}, events = [], heute, ...rest }) {
  return plan.filter(f => berichte[f.id] || events.some(e => e.folge === f.id) || !f.gestrichen && f.datum < heute).sort((a, b) => (a.datum < b.datum ? -1 : 1)).map(f => {
    const b = berichte[f.id], u = urteil(b), lauf = events.filter(e => e.folge === f.id).sort((a, c) => (a.zeit < c.zeit ? 1 : -1))[0];
    return { ...f, zustand: u.zustand === 'fehler' || lauf?.zustand === 'problem' ? 'fehler' : b && !b.alt && punkte(b).length && punkte(b).every(x => x[2] !== 'offen') ? 'ok' : 'offen', text: lauf?.zustand === 'problem' ? 'Lauf mit Problem beendet' : u.text, klicks: klicks(f.id, rest).length };
  });
}
/** Meldungen einer Folge, nach Lauf getrennt, mit Dauer bis zur nächsten Meldung in Minuten. */
export function ablauf(events) {
  const l = new Map(); for (const e of events.filter(e => e.lauf && !isNaN(Date.parse(e.zeit))).sort((a, b) => Date.parse(a.zeit) - Date.parse(b.zeit))) l.set(e.lauf, [...(l.get(e.lauf) || []), e]);
  return [...l.values()].map(x => ({ start: x[0].zeit, minuten: Math.round((Date.parse(x.at(-1).zeit) - Date.parse(x[0].zeit)) / 6e4), schritte: x.map((e, i) => ({ zeit: e.zeit, wer: ROLLEN.find(r => r.id === e.schritt)?.name || 'Team', text: String(e.text || ''), zustand: e.zustand, minuten: x[i + 1] ? Math.round((Date.parse(x[i + 1].zeit) - Date.parse(e.zeit)) / 6e4) : null })) }));
}

/** ctx: gemeinsam plus daten(), bilder(), gehe(platz, folge), geloescht(id) */
export function erstelleArchiv(wurzel, ctx) {
  const z = { offen: '', filter: 'alle', ab: {}, m: '', tut: false };
  const heute = () => tag(new Date()), alle = () => ordner({ plan: ctx.plan(), heute: heute(), ...ctx.daten() });
  async function lies(id) { const db = ctx.db(); if (!db) { z.ab[id] = null; return; } z.ab[id] = 'laedt'; try { const s = await db.collection('events').where('folge', '==', id).get(); z.ab[id] = s.docs.map(d => ({ ...d.data(), id: d.id })); } catch { z.ab[id] = 'fehler'; } if (z.offen === id) zeichne(); }
  function oeffne(id) { z.offen = id; z.m = ''; delete z.ab[id]; zeichne(); }
  async function loesche(f) {
    const l = z.ab[f.id]; if (z.tut || !Array.isArray(l) || !await ctx.frage({ titel: `Ablauf von ${f.label} löschen?`, text: `${l.length} Meldungen werden endgültig gelöscht. Kosten, Prüfung, Klicks und das Video bleiben.`, ja: 'Endgültig löschen' })) return;
    z.tut = true; let n = 0; try { for (const e of l) { await ctx.db().doc(`events/${e.id}`).delete(); n++; } z.m = 'Ablauf gelöscht.'; } catch { z.m = `Nicht alles gelöscht: ${n} von ${l.length}. Bitte nochmals versuchen.`; } z.tut = false; await lies(f.id);
  }
  function liste() {
    const l = alle().reverse(), F = { alle: ['Alle', () => true], probleme: ['Probleme', x => x.zustand === 'fehler'], klicks: ['Mit deinen Klicks', x => x.klicks > 0] }, s = l.filter(F[z.filter][1]), ul = neu('ul', null, 'videos');
    for (const x of s) { const li = neu('li'), b = knopf('', () => oeffne(x.id)); b.append(neu('strong', `${x.label}: ${x.titel}`), neu('span', `${datum(x.datum)}, ${x.text}`, x.zustand === 'fehler' ? 'rot' : 'leise')); li.append(b); ul.append(li); }
    const wahl = reihe(...Object.entries(F).map(([k, [n, p]]) => { const b = knopf(`${n} ${l.filter(p).length}`, () => { z.filter = k; zeichne(); }); b.setAttribute('aria-pressed', z.filter === k); return b; }));
    return [neu('h2', 'Archiv'), wahl, s.length ? ul : neu('p', z.filter === 'alle' ? 'Noch keine Folge im Archiv.' : 'Hier ist nichts.', 'leise')];
  }
  function mappe(f) {
    const d = ctx.daten(), b = d.berichte[f.id], bild = ctx.bilder().find(x => x.folge === f.id), k = kosten([f], d.berichte, d.kaeufe, nr => ctx.ergebnis(nr) === 'ok')[0], ab = z.ab[f.id], teile = [reihe(knopf('Zurück zum Archiv', () => { z.offen = ''; zeichne(); })), neu('h2', `${f.label}: ${f.titel}`), neu('p', `${datum(f.datum)}${f.stelle ? `, ${f.stelle}` : ''}`, 'leise')];
    if (bild) { const div = neu('div', null, 'folgenbilder'), a = neu('a'), i = neu('img'); i.src = bild.bild; i.alt = ''; a.href = bild.url; a.target = '_blank'; a.rel = 'noopener'; a.append(i, neu('span', 'Auf YouTube ansehen')); div.append(a); teile.push(div); }
    teile.push(neu('h3', 'Kosten und Prüfung'), neu('p', k ? `${k.gemessen == null ? `Rund ${tausend(k.summe)} Credits, geschätzt` : `${tausend(k.gemessen)} Credits, geplant ${tausend(k.plan)}`}.` : 'Kosten nicht aufgezeichnet.'), neu('p', `Prüfung: ${urteil(b).text}.`, urteil(b).zustand === 'fehler' ? 'rot' : ''), ...(b ? [reihe(knopf('Zum Prüfer', () => ctx.gehe('pruefung', f.id)), knopf('Zum Buchhalter', () => ctx.gehe('credits')))] : []));
    teile.push(neu('h3', 'Ablauf')); if (ab === undefined) { teile.push(neu('p', 'Wird geladen …', 'leise')); lies(f.id).then(() => ab === undefined && z.offen === f.id && z.ab[f.id] === null && zeichne()); }
    else if (ab === 'laedt') teile.push(neu('p', 'Wird geladen …', 'leise')); else if (!Array.isArray(ab)) teile.push(neu('p', ab ? 'Ablauf gerade nicht lesbar.' : 'Hier nicht verfügbar.', 'leise'), ...(ab ? [reihe(knopf('Nochmals laden', () => oeffne(f.id)))] : []));
    else if (!ab.length) teile.push(neu('p', 'Kein Ablauf aufgezeichnet.', 'leise'));
    else {
      for (const r of ablauf(ab)) { const ol = neu('ul', null, 'zahlen'); for (const s of r.schritte) { const li = neu('li'); li.append(neu('strong', `${uhr(new Date(s.zeit))} ${s.wer}${s.minuten ? `, ${s.minuten} Min` : ''}`), neu('span', s.text, s.zustand === 'problem' ? 'rot' : 'leise')); ol.append(li); } teile.push(neu('p', `Lauf vom ${wann(r.start)}, ${r.minuten} Minuten`), ol); }
      const neuste = [...ab].sort((x, y) => (x.zeit < y.zeit ? 1 : -1))[0], w = f.datum >= heute() ? 'Löschen geht erst am Tag nach der Veröffentlichung.' : neuste.zustand === 'wartet' ? 'Diese Folge wartet noch auf dich.' : ''; teile.push(reihe(knopf('Ablauf löschen', () => loesche(f), { warum: w })), ...(w ? [neu('p', w, 'leise')] : []));
    }
    const kl = klicks(f.id, d), ul = neu('ul', null, 'zahlen'); for (const [t, text, schlecht] of kl) { const li = neu('li'); li.append(neu('strong', wann(t)), neu('span', text, schlecht ? 'rot' : 'leise')); ul.append(li); } teile.push(neu('h3', 'Deine Klicks'), kl.length ? ul : neu('p', 'Keine zu dieser Folge.', 'leise'));
    if (z.m) { const m = neu('p', z.m); m.setAttribute('role', 'status'); teile.push(m); } return teile;
  }
  function zeichne() { const f = z.offen && ctx.plan().find(x => x.id === z.offen); wurzel.replaceChildren(...(f ? mappe(f) : liste())); }
  return { zeige: zeichne, oeffne, liste: () => { z.offen = ''; }, ordner: alle };
}
/** Salon: Bilder aller Folgen und Archiv, umschaltbar. */
export function erstelleSalon(wurzel, galerie, archiv) {
  let an = 'bilder'; const kopf = reihe(), a = neu('div', null, 'platz'), b = neu('div', null, 'platz'), G = galerie(a), A = archiv(b); wurzel.append(kopf, a, b);
  const zeige = () => { kopf.replaceChildren(...[['bilder', 'Bilder'], ['archiv', 'Archiv']].map(([k, n]) => { const t = knopf(n, () => { an = k; if (k === 'archiv') A.liste(); zeige(); }); t.setAttribute('aria-pressed', an === k); return t; })); a.hidden = an !== 'bilder'; b.hidden = an !== 'archiv'; (an === 'bilder' ? G : A).zeige(); };
  return { zeige, bild(f) { an = 'bilder'; G.waehle(f); }, archiv(id) { an = 'archiv'; if (id) A.oeffne(id); else A.liste(); }, ordner: A.ordner };
}
