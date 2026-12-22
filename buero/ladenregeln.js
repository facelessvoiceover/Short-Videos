// Rechnungen des Shop-Betreuers: Preisregel, Wächter, Änderungen, Rückgängig. Kein DOM, kein Netz. Getestet in laden.test.mjs.
const rappen = x => Math.round(Number(x) * 100);
export const geld = r => (r / 100).toFixed(2);
export const betrag = x => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : rappen(x));
/** Eingabe des Besitzers: «12.90» oder «12,90». null = ungültig. */
export function leseGeld(t) { const s = String(t ?? '').trim().replace(',', '.'); return /^\d{1,5}(\.\d{1,2})?$/.test(s) ? rappen(s) : null; }
/** Einkauf plus Aufschlag, aufgerundet auf .90. Alles in Rappen. */
export function regelpreis(kosten, aufschlag) { return Math.ceil((kosten + aufschlag - 90) / 100) * 100 + 90; }

/** Variante aus der Antwort von Shopify, Beträge in Rappen. */
export const variante = v => ({ id: v.id, titel: v.title || '', preis: betrag(v.price), vergleich: betrag(v.compareAtPrice), kosten: betrag(v.inventoryItem?.unitCost?.amount), bestand: v.inventoryQuantity });

/** Was soll sich ändern? art: vergleich | regel | plus | fest. Ergebnis: Varianten mit alt und neu, dazu Gründe für Ausgelassene. */
export function aenderung(v, was) {
  const n = {};
  if (was.art === 'vergleich') { if (v.vergleich == null || was.nurFalsche && v.vergleich > v.preis) return null; n.vergleich = null; }
  else if (was.art === 'regel') { if (v.kosten == null || v.kosten <= 0) return { grund: 'ohne Einkaufspreis' }; n.preis = regelpreis(v.kosten, was.aufschlag); }
  else if (was.art === 'plus') n.preis = v.preis + was.rappen;
  else if (was.art === 'fest') { const p = was.preise[v.preis]; if (p == null) return null; n.preis = p; }
  else if (was.art === 'streich') n.vergleich = was.rappen;
  if (n.preis != null && n.preis <= 0) return { grund: 'Preis wäre 0 oder kleiner' };
  const vg = 'vergleich' in n ? n.vergleich : v.vergleich, pr = n.preis ?? v.preis;
  if (was.art === 'streich' && vg != null && vg <= pr) return { grund: 'Streichpreis nicht höher als der Preis' };
  if ((n.preis ?? v.preis) === v.preis && vg === v.vergleich) return null;
  return { id: v.id, alt: [v.preis, v.vergleich], neu: [pr, vg], ...(v.kosten > 0 && { kosten: v.kosten }) };
}
export function plane(produkte, was) {
  const l = [], aus = [];
  for (const p of produkte) { const v = [], g = {}; for (const x of p.varianten) { const a = aenderung(x, was); if (a?.grund) g[a.grund] = (g[a.grund] || 0) + 1; else if (a) v.push(a); } if (v.length) l.push({ id: p.id, titel: p.titel, v }); for (const [t, n] of Object.entries(g)) aus.push(`${p.titel}: ${n} ${n === 1 ? 'Variante' : 'Varianten'} ${t}`); }
  return { l, aus };
}
/** Neuer Preis ohne Gewinn: nicht höher als der Einkauf dieser Variante. Unveränderte Preise zählen nicht. */
export const ohneGewinn = v => v.filter(x => x.kosten > 0 && x.neu[0] !== x.alt[0] && x.neu[0] <= x.kosten);
/** Was vor dem Schreiben eine Rückfrage braucht: kein Gewinn mehr, oder ein Sprung, der nach Tippfehler aussieht. */
export function bedenken(l) {
  const t = [], g = l.filter(p => ohneGewinn(p.v).length), s = l.flatMap(p => p.v).filter(x => x.alt[0] > 0 && x.neu[0] !== x.alt[0] && (x.neu[0] >= x.alt[0] * 3 || x.neu[0] * 3 <= x.alt[0]));
  if (g.length) t.push(`Ohne Gewinn: ${g.slice(0, 3).map(p => { const x = ohneGewinn(p.v)[0]; return `«${p.titel}» für ${geld(x.neu[0])}, Einkauf ${geld(x.kosten)}`; }).join('; ')}${g.length > 3 ? ` und ${g.length - 3} weitere Produkte` : ''}.`);
  if (s.length) t.push(`Grosser Preissprung: ${geld(s[0].alt[0])} → ${geld(s[0].neu[0])}. Stimmt das Komma?`); return t;
}
/** Von der gezeigten Vorschau nur schreiben, was im Shop noch gleich steht. Einkaufspreise frisch. */
export function wieGezeigt(v, jetzt) {
  const m = new Map(jetzt.map(x => [x.id, x])), l = []; let fremd = 0;
  for (const x of v) { const j = m.get(x.id); if (j && j.preis === x.neu[0] && j.vergleich === x.neu[1]) continue; if (!j || j.preis !== x.alt[0] || j.vergleich !== x.alt[1]) fremd++; else l.push({ id: x.id, alt: x.alt, neu: x.neu, ...(j.kosten > 0 && { kosten: j.kosten }) }); }
  return { l, fremd };
}
const von_bis = l => { const a = Math.min(...l), b = Math.max(...l); return a === b ? geld(a) : `${geld(a)} bis ${geld(b)}`; };
/** «9.90 → 12.90», bei mehreren Preisen als Spanne. */
export function kurz(p) {
  const t = [], pr = p.v.filter(x => x.alt[0] !== x.neu[0]), vg = p.v.filter(x => x.alt[1] !== x.neu[1]);
  if (pr.length) t.push(`${von_bis(pr.map(x => x.alt[0]))} → ${von_bis(pr.map(x => x.neu[0]))}`);
  if (vg.length) { const alt = vg.map(x => x.alt[1]).filter(x => x != null), neu = vg.map(x => x.neu[1]).filter(x => x != null); t.push(`Vergleichspreis ${alt.length ? von_bis(alt) : 'leer'} → ${neu.length ? von_bis(neu) : 'leer'}`); }
  return t.join(', ');
}
export const spanne = v => (v.length ? von_bis(v.map(x => x.preis)) : '');
/** Kleinste Marge in Rappen über alle Varianten mit bekanntem Einkauf. */
export const marge = v => { const l = v.filter(x => x.kosten > 0).map(x => x.preis - x.kosten); return l.length ? Math.min(...l) : null; };

/** Abgleich nach dem Schreiben: Stand laut Shopify gegen alt und neu. */
export function abgleich(v, jetzt) {
  const m = new Map(jetzt.map(x => [x.id, [x.preis, x.vergleich]])), gleich = (a, b) => !!a && a[0] === b[0] && a[1] === b[1];
  const da = v.filter(x => gleich(m.get(x.id), x.neu)).length, alt = v.filter(x => gleich(m.get(x.id), x.alt)).length;
  return da === v.length ? 'da' : alt === v.length ? 'nicht' : 'teil';
}
/** Rückgängig: nur was noch genau so steht, wie das Büro es gesetzt hat. */
export function zurueck(v, jetzt) {
  const m = new Map(jetzt.map(x => [x.id, [x.preis, x.vergleich]])), l = []; let fremd = 0;
  for (const x of v) { const j = m.get(x.id); if (!j) { fremd++; continue; } if (j[0] === x.alt[0] && j[1] === x.alt[1]) continue; if (j[0] === x.neu[0] && j[1] === x.neu[1]) l.push({ id: x.id, alt: x.neu, neu: x.alt }); else fremd++; }
  return { l, fremd };
}
export const eingabeVariante = x => ({ id: x.id, ...(x.alt[0] !== x.neu[0] && { price: geld(x.neu[0]) }), ...(x.alt[1] !== x.neu[1] && { compareAtPrice: x.neu[1] == null ? null : geld(x.neu[1]) }) });

const norm = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
/** Probleme pro Produkt: id → Liste von {art, text}. Vorbei an Entwürfen, sie sind noch nicht zu sehen. */
export function waechter(produkte) {
  const r = {}, l = produkte.filter(p => ['ACTIVE', 'UNLISTED'].includes(p.status)), dazu = (p, art, text) => (r[p.id] ||= []).push({ art, text }), titel = {};
  for (const p of l) {
    (titel[norm(p.titel)] ||= []).push(p); if (p.bestand <= 0) dazu(p, 'leer', 'Ausverkauft'); if (!p.varianten) continue;
    const verlust = p.varianten.filter(v => v.kosten > 0 && v.preis <= v.kosten).length, falsch = p.varianten.filter(v => v.vergleich != null && v.vergleich <= v.preis), offen = falsch.filter(v => v.vergleich === v.kosten).length, ohne = p.varianten.filter(v => !(v.kosten > 0)).length;
    if (verlust) dazu(p, 'verlust', `${verlust} ${verlust === 1 ? 'Variante' : 'Varianten'} ohne Gewinn`);
    if (falsch.length) dazu(p, 'vergleich', offen ? 'Vergleichspreis zeigt den Einkaufspreis' : 'Vergleichspreis ist nicht höher als der Preis');
    if (ohne === p.varianten.length) dazu(p, 'kosten', 'Einkaufspreis fehlt');
  }
  for (const g of Object.values(titel)) if (g.length > 1) for (const p of g) dazu(p, 'doppelt', 'Gleicher Titel wie ein anderes Produkt');
  return r;
}
export const WAS = { vergleich: 'Vergleichspreis falsch', leer: 'Ausverkauft', verlust: 'Ohne Gewinn', doppelt: 'Doppelter Titel', kosten: 'Einkaufspreis fehlt' };
/** Kurzfassung fürs Chefzimmer. */
export function zusammen(w, offen) {
  const n = {}; for (const l of Object.values(w)) for (const a of new Set(l.map(x => x.art))) n[a] = (n[a] || 0) + 1;
  return [...(offen ? [['Bestellung offen', `${offen} ${offen === 1 ? 'Bestellung wartet' : 'Bestellungen warten'} auf den Versand.`]] : []), ...['vergleich', 'verlust', 'leer', 'doppelt'].filter(a => n[a]).map(a => [WAS[a], `${n[a]} ${n[a] === 1 ? 'Produkt' : 'Produkte'}`])];
}
/** Rabattcode prüfen. Leere Liste = in Ordnung. */
export function pruefeRabatt({ code, prozent, bis }, heute) {
  const f = []; if (!/^[A-Z0-9]{3,20}$/.test(code)) f.push('Code: 3 bis 20 Buchstaben oder Zahlen.'); if (!Number.isInteger(prozent) || prozent < 1 || prozent > 90) f.push('Rabatt: ganze Zahl von 1 bis 90 Prozent.'); if (!/^\d{4}-\d\d-\d\d$/.test(bis) || bis < heute) f.push('Enddatum: heute oder später.'); return f;
}
/** So viele Produkte verkauft der Rabatt unter dem Einkaufspreis. */
export const rabattVerlust = (produkte, prozent) => produkte.filter(p => p.status === 'ACTIVE' && p.varianten?.some(v => v.kosten > 0 && v.preis * (100 - prozent) / 100 < v.kosten)).length;
