// Arbeit in kleinen Stücken: Teppiche malen, Figuren formen und Bilder hochladen, ohne dass die Seite stillsteht.
const reihe = []; let laeuft = null;
/** gen: Generator, dessen yield Pausen erlaubt. Gibt ein Versprechen, sobald er fertig ist. */
export const spaeter = gen => new Promise((ja, nein) => reihe.push({ gen, ja, nein }));
/** yield WARTE: jetzt ist nichts zu tun, im nächsten Bild noch einmal fragen. */
export const WARTE = Symbol('warte'), wartet = () => reihe.length > 0;
/** Höchstens ms Millisekunden arbeiten. Gibt true, wenn nichts mehr wartet. */
export function arbeite(ms) {
  const bis = performance.now() + ms; while (reihe.length) { const a = reihe[0]; let s; try { s = a.gen.next(); } catch (e) { reihe.shift(); a.nein(e); continue; } if (s.done) { reihe.shift(); a.ja(s.value); } if (s.value === WARTE || performance.now() >= bis) break; } return !reihe.length;
}
/** Kurz an den Browser abgeben, damit er zeichnen und auf Eingaben hören kann. */
export const luft = () => new Promise(r => { if (typeof MessageChannel === 'undefined') return setTimeout(r); const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/** Alles Wartende abarbeiten, dazwischen immer wieder Luft lassen, bis fertig() wahr ist. */
export function treibe(fertig, ms = 24) { return laeuft ||= (async () => { while (!fertig()) { const leer = arbeite(ms); await (leer ? new Promise(r => setTimeout(r, 4)) : luft()); } laeuft = null; })(); }
