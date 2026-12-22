// Genau einmal, auch bei zwei offenen Tabs oder langsamer Datenbank. Dazu: Antworten von Windsor einheitlich lesen.
const hier = new Set(), ich = Math.random().toString(36).slice(2), warte = ms => new Promise(f => setTimeout(f, ms));
const frisch = async tat => { for (let i = 0; ; i++) { const s = await tat(); if (!s.metadata?.fromCache) return s; if (i > 3) throw new Error('Stand nicht bestätigt'); await warte(500); } };
/** Führt vormerken(langsam) allein aus: im selben Tab über hier, zwischen Tabs über acquire. Ergebnis {ok} oder {ok: false, grund}.
 *  Die Sperre gilt 20 Sekunden. Wer mit dem Vormerken länger als frist braucht (zwei Uhren, eine steht im Ruhezustand still), sendet nicht, zurueck() räumt den eigenen Eintrag weg.
 *  Gehört das Senden selbst zu vormerken(), prüft es langsam() davor, und schluss ist false. */
export async function allein(db, name, vormerken, { frist = 12000, schluss = true, zurueck, spaet = 'Die Verbindung war zu langsam, vorsichtshalber wurde nichts gesendet. Bitte nochmals versuchen.' } = {}) {
  const start = performance.now(), los = Date.now(), langsam = () => Math.max(performance.now() - start, Date.now() - los) > frist, nein = grund => ({ ok: false, grund }); if (hier.has(name)) return nein('Läuft gerade schon.'); hier.add(name);
  try { const a = await db.doc(`sperren/${name.replace(/[^\w-]/g, '-')}`).acquire({ holder: ich, ttlMs: 20000 }); if (!a.acquired) return nein('Ein anderes Fenster ist gerade dran. Bitte kurz warten.'); const g = await vormerken(langsam); if (g) return nein(g); if (schluss && langsam()) { await zurueck?.()?.catch?.(() => {}); return nein(spaet); } return { ok: true }; }
  catch { return nein('Das Büro konnte es nicht vormerken.'); } finally { hier.delete(name); }
}
/** Dokument für einen einzigen Aufruf reservieren. Steht dort schon etwas anderes als «frei», wird nichts geschrieben. */
export async function reserviere(db, pfad, daten, frist = 12000) {
  const nr = `${ich}-${Math.random().toString(36).slice(2)}`;
  const r = await allein(db, pfad, async langsam => {
    const d = db.doc(pfad), s = await frisch(() => d.get()), z = s.exists && s.data()?.zustand; if (z && z !== 'frei') return 'Das ist schon gesendet. Bitte die Seite neu laden.'; if (langsam()) return 'Die Verbindung ist zu langsam. Bitte nochmals versuchen.';
    await d.set({ ...daten, nr }); const n = await frisch(() => d.get()); if (n.data()?.nr !== nr) return 'Ein anderes Fenster war schneller.'; return '';
  }, { frist, spaet: 'Die Verbindung war zu langsam, vorsichtshalber wurde nichts gesendet. Die Sperre lässt sich später hier lösen.' }); return r.ok ? { ok: true, nr } : r;
}
/** Ergebnis eines reservierten Aufrufs festhalten. Ein fremder Eintrag bleibt stehen, ausser das Video ist sicher da. false: nicht gespeichert. */
export async function abschluss(db, pfad, nr, daten) {
  const d = db.doc(pfad); try { const s = await frisch(() => d.get()), a = s.exists ? s.data() : null; if (a?.nr !== nr && (daten.zustand !== 'da' || a?.zustand === 'da')) return false; await d.set({ ...daten, nr }); return true; } catch { return false; }
}
export const liesFrisch = q => frisch(() => q.get());

/** Fehlertext aus einer Antwort, '' wenn sie gut ist. Kennt {error}, {success:false}, {status:'error'} und reinen Text. */
export function antwortFehler(r) {
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch { return /error|fail|limit|denied/i.test(r) ? r.slice(0, 250) : ''; } }
  if (!r || typeof r !== 'object') return 'Leere Antwort'; if (!r.error && r.success !== false && !/error|fail/i.test(r.status || '')) return '';
  return String(r.error?.message || r.error || r.message || r.status || 'Abgelehnt').slice(0, 250);
}
/** Video-Kennung aus einem eingefügten Link oder der Kennung selbst. */
export const ausLink = t => String(t || '').trim().match(/^(?:https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/)|youtu\.be\/)|https:\/\/studio\.youtube\.com\/video\/)?([\w-]{11})(?:[?&#/].*)?$/)?.[1] || '';
