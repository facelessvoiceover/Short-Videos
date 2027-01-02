// Laufende Aufträge: sammelt, was gerade für den Besitzer gemacht wird, und in welchen Schritten. Reine Rechnung, getestet in auftraege.test.mjs.
// Quellen: Meldungen der Serie, Büro- und Shop-Aufträge samt Zwischenmeldungen (Sammlung «fortschritt»), Klicks auf «Weiter», Chat dieser Seite, laufende Aufgaben.
import { ROLLEN, ableiten, istAusfuehrer, istSerie, istShop, laeuftAufgabe } from './logik.js';
import { auftragStand } from './shortneu.js';
const MIN = 6e4, TAG = 864e5, t = x => Date.parse(x || '') || 0;

/** Worum geht es in einem Büro-Auftrag? Wer ist zuständig, wie heisst er, entsteht dabei ein Bild oder Video? */
export function wasIst(i = {}) {
  if (i.thumb) return { agent: 'upload', was: 'Thumbnail', titel: `Thumbnail neu${i.thumb.folge ? ` für ${i.thumb.folge}` : ''}`, bau: 'Thumbnail bauen' };
  if (i.freigabe) return { agent: 'upload', was: 'OK-Schalter', titel: i.freigabe === 'warten' ? 'Neue Folgen auf dein OK warten lassen' : 'Neue Folgen automatisch veröffentlichen' };
  if (i.stopp) return { agent: 'plan', was: 'OK-Schalter', titel: 'Haltepunkte der Produktion ändern' };
  if (i.schnitt) return { agent: 'schnitt', was: 'Video erstellen', titel: `Video neu schneiden${i.schnitt.folge ? `: ${i.schnitt.folge}` : ''}`, bau: 'Video rendern und prüfen' };
  if (i.ersatz) return { agent: 'studio', was: 'Bild oder Stimme', titel: `Bild oder Stimme ersetzen${i.ersatz.folge ? `: ${i.ersatz.folge}` : ''}`, bau: 'Neues Bild oder neue Stimme einbauen' };
  if (i.film) return { agent: 'schnitt', was: 'Video erstellen', titel: `Video zuschneiden${i.film.quelle ? `: ${i.film.quelle.replace('-short', ', Short')}` : ''}`, bau: 'Video rendern und prüfen' };
  if (i.stoff) return { agent: 'studio', was: 'Ablage', titel: `Neues ${i.stoff.art === 'stimme' ? 'Gesprochenes' : 'Bild'} in die Ablage legen${i.stoff.folge ? `: ${i.stoff.folge}` : ''}`, bau: 'Laden und Ablage neu bauen' };
  if (i.short) return { agent: 'shorts', was: 'Short', titel: `Short neu erstellen${i.short.folge ? `: ${i.short.folge}` : ''}`, bau: 'Short rendern und prüfen' };
  if (i.hochgeladen) return { agent: 'upload', was: 'Planeintrag', titel: `${i.hochgeladen.folge || 'Folge'} als hochgeladen eintragen` };
  if (i.budget) return { agent: 'credits', was: 'Budgetgrenze', titel: 'Budgetgrenze ändern' };
  const l = Array.isArray(i.aenderungen) ? i.aenderungen : [], ids = [...new Set(l.map(a => a?.id).filter(Boolean))];
  return { agent: 'plan', was: 'Plan', titel: `Folgenplan ändern${ids.length ? `: ${ids.slice(0, 4).join(', ')}${ids.length > 4 ? ` und ${ids.length - 4} weitere` : ''}` : ''}` };
}

/** Geplante Schritte mit den Zwischenmeldungen verbinden. Ohne Meldung bleibt offen, wo genau der Lauf steht. */
function kette(namen, meldungen, fertig, gut) {
  const hoch = Math.max(0, ...meldungen.map(m => m.n));
  return namen.map((name, k) => { const n = k + 1, m = meldungen.filter(x => x.n === n), z = m.at(-1); return { name, text: z?.text || '', zeit: t(m[0]?.zeit) || null, ...denkt(m), zustand: fertig && gut ? 'fertig' : n < hoch ? 'fertig' : n === hoch ? (fertig ? 'fehler' : 'laeuft') : 'offen' }; });
}
/** Notizen eines Schritts: warum er so vorgeht, was danach kommt, und die früheren Sätze desselben Schritts. */
function denkt(m) { const z = m.at(-1), o = {}; if (z?.warum) o.warum = String(z.warum); if (z?.naechstes) o.naechstes = String(z.naechstes); if (m.length > 1) o.notizen = m.slice(0, -1).map(x => ({ text: String(x.text || ''), warum: String(x.warum || ''), zeit: t(x.zeit) || null })); return o; }
const start = (a, zeit) => { const r = a?.last_run, f = t(r?.fired_at || a?.last_fired_at); return f && f > zeit - 2 * MIN && f < zeit + 10 * MIN ? f : null; };

/** Alle Aufträge der letzten 24 Stunden, laufende zuerst. zustand: laeuft | wartet | fertig | fehler | still (keine Rückmeldung). */
export function sammle({ events = [], auftraege = [], ergebnisse = {}, shopauftraege = [], weiter = {}, shortauftraege = [], fortschritt = [], chats = [], aufgaben = [] }, jetzt = new Date()) {
  const l = [], jung = z => +jetzt - z < TAG && z <= +jetzt + 5 * MIN, zu = nr => fortschritt.filter(f => f.nr === nr && f.n > 0).sort((a, b) => a.n - b.n || t(a.zeit) - t(b.zeit));
  const s = ableiten(events || [], jetzt), serie = (aufgaben || []).find(istSerie), an = !!serie && laeuftAufgabe(serie);
  if (s.lauf && s.zeit && jung(s.zeit)) {
    const wer = ROLLEN.find(r => ['arbeitet', 'problem', 'stumm', 'wartet'].includes(s.rollen[r.id].zustand)), zustand = s.laeuft ? 'laeuft' : !wer ? 'fertig' : { problem: 'fehler', stumm: 'still', wartet: 'wartet', arbeitet: 'laeuft' }[s.rollen[wer.id].zustand], erst = Math.min(...(events || []).filter(e => e.lauf === s.lauf).map(e => t(e.zeit)).filter(Boolean));
    l.push({ id: `serie-${s.lauf}`, art: 'serie', agent: wer?.id || 'upload', team: ROLLEN.map(r => r.id), titel: `Folge produzieren: ${s.titel || s.folge}`, wie: 'Die Serie läuft in der Cloud. Jeder Schritt meldet sich hier, sobald er beginnt.', zustand, seit: erst || s.zeit, bis: zustand === 'fertig' ? s.zeit : null,
      schritte: ROLLEN.map(r => { const x = s.rollen[r.id], m = (events || []).filter(e => e.lauf === s.lauf && e.schritt === r.id).sort((a, b) => t(a.zeit) - t(b.zeit)); return { name: r.name, agent: r.id, text: x.text, zeit: x.zeit, ...denkt(m), zustand: { fertig: 'fertig', arbeitet: 'laeuft', problem: 'fehler', stumm: 'still', wartet: 'wartet' }[x.zustand] || 'offen' }; }), antwort: zustand === 'still' ? 'Seit über 45 Minuten keine Meldung.' : '' });
  }
  for (const [folge, w] of Object.entries(weiter)) {
    const zeit = t(w?.zeit); if (!zeit || !w.asset || !jung(zeit) || (events || []).some(e => e.folge === folge && t(e.zeit) > zeit)) continue; const tot = !an && +jetzt - zeit > 20 * MIN;
    l.push({ id: `weiter-${folge}`, art: 'weiter', agent: 'plan', titel: `${folge} weiter produzieren`, wie: 'Dein Klick startet die Serie in der Cloud an der Stelle, wo sie angehalten hat.', zustand: tot ? 'still' : 'laeuft', seit: zeit, bis: null, schritte: [{ name: 'Von dir gestartet', text: '', zeit, zustand: 'fertig' }, { name: 'Erste Meldung der Serie', text: '', zeit: null, zustand: tot ? 'still' : 'laeuft' }], antwort: tot ? 'Es kam keine Meldung. Sieh im letzten Lauf der Serie nach.' : '' });
  }
  const aus = (aufgaben || []).find(istAusfuehrer);
  for (const a of auftraege) {
    const zeit = t(a.zeit); if (!jung(zeit)) continue; const w = wasIst(a.inhalt), r = ergebnisse[a.id], still = !r && +jetzt - zeit > 30 * MIN, los = start(aus, zeit), m = zu(a.id);
    l.push({ id: a.id, art: 'buero', agent: w.agent, titel: w.titel, wie: `Der Büro-Ausführer erledigt es in der Cloud: Er prüft den Auftrag gegen die Regeln, trägt ihn ein und sichert ihn. ${w.bau ? 'Mit Bild oder Video dauert es länger.' : 'Dauert meist ein bis zwei Minuten.'}`, zustand: r ? (r.ok ? 'fertig' : 'fehler') : still ? 'still' : 'laeuft', seit: zeit, bis: t(r?.zeit) || null,
      schritte: [{ name: 'Von dir gesendet', text: '', zeit, zustand: 'fertig' }, ...(los ? [{ name: 'In der Cloud gestartet', text: '', zeit: los, zustand: 'fertig' }] : []), ...kette(['Auftrag und Plan lesen', 'Regeln prüfen und eintragen', ...(w.bau ? [w.bau] : []), 'Dauerhaft sichern'], m, !!r, r?.ok), { name: 'Rückmeldung an dich', text: r ? (r.ok ? 'Übernommen' : 'Abgelehnt') : '', zeit: t(r?.zeit) || null, zustand: r ? (r.ok ? 'fertig' : 'fehler') : still ? 'still' : 'offen' }],
      antwort: r ? (r.ok ? '' : r.grund || 'Abgelehnt') : still ? 'Keine Rückmeldung. Du kannst ihn gefahrlos neu senden.' : '' });
  }
  const shop = (aufgaben || []).find(istShop);
  for (const a of shopauftraege) {
    const zeit = t(a.zeit); if (!jung(zeit)) continue; const fertig = !!a.fertig, still = !fertig && +jetzt - zeit > 45 * MIN, los = start(shop, zeit), such = a.art === 'recherche';
    l.push({ id: a.id, art: 'shop', agent: 'shop', titel: String(a.text || (such ? 'Produkte suchen' : 'Shop-Auftrag')), wie: such ? 'Der Shop-Auftrag sucht in der Cloud passende Produkte und prüft jeden Link. Im Shop ändert sich nichts.' : 'Der Shop-Auftrag liest zuerst den Stand im Shop, ändert genau das Verlangte und prüft danach, ob es wirkt.', zustand: fertig ? (a.ok ? 'fertig' : 'fehler') : still ? 'still' : 'laeuft', seit: zeit, bis: t(a.fertig) || null,
      schritte: [{ name: 'Von dir gesendet', text: '', zeit, zustand: 'fertig' }, ...(los ? [{ name: 'In der Cloud gestartet', text: '', zeit: los, zustand: 'fertig' }] : []), ...kette(such ? ['Bestehende Produkte lesen', 'Produkte suchen', 'Links prüfen und ablegen'] : ['Stand im Shop lesen', 'Auftrag ausführen', 'Nachsehen, ob es wirkt'], zu(a.id), fertig, a.ok), { name: 'Rückmeldung an dich', text: '', zeit: t(a.fertig) || null, zustand: fertig ? (a.ok ? 'fertig' : 'fehler') : still ? 'still' : 'offen' }],
      antwort: String(a.antwort || (still ? 'Keine Rückmeldung. Bitte im Shop nachsehen, bevor du ihn neu sendest.' : '')), link: /^https:\/\//.test(a.link || '') ? a.link : '' });
  }
  for (const a of shortauftraege) {
    const zeit = t(a.zeit); if (!jung(zeit) || a.zustand === 'frei') continue; const s = auftragStand(a, an, +jetzt), zu_ = ['fertig', 'problem'].includes(s), los = start(serie, zeit);
    l.push({ id: a.nr || a.id, art: 'short', agent: 'shorts', titel: `Neuer Short: ${a.id}`, wie: `Die Serie erstellt ihn in der Cloud: ${/-papier$/.test(a.id) ? 'Skript, Stimmen, gezeichnete Szenen' : 'Skript, Stimmen, Bilder, Animation'}. Das dauert eine Weile. Was bezahlt ist, wird sofort gesichert und nie doppelt gekauft.`, zustand: { laeuft: 'laeuft', fertig: 'fertig', problem: 'fehler', still: 'still' }[s], seit: zeit, bis: t(a.fertig) || null,
      schritte: [{ name: 'Von dir bestellt', text: a.frage || '', zeit, zustand: 'fertig' }, ...(los ? [{ name: 'In der Cloud gestartet', text: '', zeit: los, zustand: 'fertig' }] : []), ...kette(['Skript schreiben und prüfen', 'Stimmen aufnehmen', ...(/-papier$/.test(a.id) ? ['Szenen zeichnen', 'Film rechnen und ansehen'] : ['Bilder zeichnen', 'Bilder animieren']), 'Zusammensetzen und ins Büro legen'], zu(a.nr), zu_, s === 'fertig')],
      antwort: s === 'still' ? 'Es kam keine Schlussmeldung. Beim Shorts-Macher kannst du ihn nochmals starten, Bezahltes wird weiterverwendet.' : String(a.text || '') });
  }
  for (const c of chats) if (jung(c.seit)) l.push({ ...c, art: 'chat', wie: 'Claude antwortet direkt hier. Geändert wird erst etwas, wenn du auf der Karte klickst.' });
  for (const a of aufgaben || []) if (laeuftAufgabe(a) && !istAusfuehrer(a) && !istShop(a) && !(istSerie(a) && l.some(x => ['serie', 'weiter', 'short'].includes(x.art) && x.zustand === 'laeuft'))) { const zeit = t(a.last_run.fired_at) || +jetzt; if (jung(zeit)) l.push({ id: `lauf-${a.id}`, art: 'aufgabe', agent: istSerie(a) ? 'plan' : /credit/i.test(a.name) ? 'credits' : 'uhren', titel: a.name, wie: istSerie(a) ? 'Die Serie prüft, ob heute eine Folge fällig ist.' : 'Diese Aufgabe meldet nur Start und Ende, keine Zwischenschritte.', zustand: 'laeuft', seit: zeit, bis: null, schritte: [{ name: 'Gestartet', text: '', zeit, zustand: 'fertig' }, { name: 'Arbeitet in der Cloud', text: '', zeit: null, zustand: 'laeuft' }], antwort: '' }); }
  const rang = x => (x.zustand === 'laeuft' ? 0 : x.zustand === 'wartet' ? 1 : 2); return l.sort((a, b) => rang(a) - rang(b) || b.seit - a.seit);
}
/** Aufträge, die zu einem Zimmer gehören. Im Chefzimmer liegen alle. */
export const fuer = (l, id) => (id === 'chef' ? l : l.filter(a => a.agent === id || a.team?.includes(id)));
/** Wer gerade für den Besitzer arbeitet: { agent: Auftrag }. Die Serie zählt nicht, sie hat ihre eigenen Meldungen. */
export const taetig = l => Object.fromEntries(l.filter(a => a.zustand === 'laeuft' && a.art !== 'serie').reverse().map(a => [a.agent, a]));
/** Woran gerade gearbeitet wird, warum, und was danach kommt. Ohne Notiz ist das Nächste der nächste offene Schritt. */
export function gedanke(a) {
  const i = a.schritte.findIndex(x => x.zustand === 'laeuft'), s = a.schritte[i], offen = a.schritte.find((x, k) => k > i && x.zustand === 'offen'); if (a.zustand !== 'laeuft') return null;
  if (!s) return { jetzt: offen ? 'Wartet auf den Start in der Cloud' : '', warum: '', dann: offen?.name || '' };
  return { jetzt: s.text || s.name, warum: s.warum || '', dann: s.naechstes || (offen ? offen.name : '') };
}
/** Der Satz, der sagt, wo es gerade steht. */
export const gerade = a => { const s = a.schritte.findLast(x => x.zustand === 'laeuft') || a.schritte.findLast(x => x.zustand === 'fertig'); return s ? s.text || s.name : ''; };
export const dauer = ms => { const s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60); return s < 60 ? `${s} Sek.` : m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`; };
