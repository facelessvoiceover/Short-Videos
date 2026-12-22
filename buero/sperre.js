// Genau einmal, auch bei zwei offenen Tabs oder langsamer Datenbank. Dazu: Antworten von Windsor einheitlich lesen.
const hier = new Set(), ich = Math.random().toString(36).slice(2), warte = ms => new Promise(f => setTimeout(f, ms));
const frisch = async tat => { for (let i = 0; ; i++) { const s = await tat(); if (!s.metadata?.fromCache) return s; if (i > 3) throw new Error('Stand nicht bestätigt'); await warte(500); } };
/** Führt vormerken() allein aus: im selben Tab über hier, zwischen Tabs über acquire. Ergebnis {ok} oder {ok: false, grund}. */
export async function allein(db, name, vormerken) {
  const nein = grund => ({ ok: false, grund }); if (hier.has(name)) return nein('Läuft gerade schon.'); hier.add(name);
  try { const a = await db.doc(`sperren/${name.replace(/[^\w-]/g, '-')}`).acquire({ holder: ich, ttlMs: 20000 }); if (!a.acquired) return nein('Ein anderes Fenster ist gerade dran. Bitte kurz warten.'); const g = await vormerken(); return g ? nein(g) : { ok: true }; }
  catch { return nein('Das Büro konnte es nicht vormerken.'); } finally { hier.delete(name); }
}
/** Dokument für einen einzigen Aufruf reservieren. Steht dort schon etwas anderes als «frei», wird nichts geschrieben. */
export const reserviere = (db, pfad, daten) => allein(db, pfad, async () => {
  const d = db.doc(pfad), s = await frisch(() => d.get()), z = s.exists && s.data()?.zustand; if (z && z !== 'frei') return 'Das ist schon gesendet. Bitte die Seite neu laden.'; await d.set(daten); return '';
});
export const liesFrisch = q => frisch(() => q.get());

/** Fehlertext aus einer Antwort, '' wenn sie gut ist. Kennt {error}, {success:false}, {status:'error'} und reinen Text. */
export function antwortFehler(r) {
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch { return /error|fail|limit|denied/i.test(r) ? r.slice(0, 250) : ''; } }
  if (!r || typeof r !== 'object') return 'Leere Antwort'; if (!r.error && r.success !== false && !/error|fail/i.test(r.status || '')) return '';
  return String(r.error?.message || r.error || r.message || r.status || 'Abgelehnt').slice(0, 250);
}
/** Video-Kennung aus einem eingefügten Link oder der Kennung selbst. */
export const ausLink = t => String(t || '').trim().match(/^(?:https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/)|youtu\.be\/)|https:\/\/studio\.youtube\.com\/video\/)?([\w-]{11})(?:[?&#/].*)?$/)?.[1] || '';
