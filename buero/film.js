// Schnittliste für fertige Videos (Folgen und Shorts): Regeln, Zeiten, Bearbeitung. Dieselben Regeln stehen in northloom/film.py; film_beispiele.json prüft beide.
export const MAX_TEILE = 80, MAX_UEBER = 60, KURZ = 5, LANG = 750, LANG_SHORT = 59.5, NAH = 0.06, ZOOM = ['aus', 'rein', 'raus'], LAGE = ['oben', 'mitte', 'unten'];
const QUELLE = /^J1[FS]\d\d+(-short)?$/, r2 = x => Math.round(x * 100) / 100, zahl = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi;
export const laenge = t => (t.art === 'bild' ? t.dauer : t.bis - t.von);
export const gesamt = l => r2(l.teile.reduce((s, t) => s + laenge(t), 0));
export const neueListe = (quelle, sek) => ({ quelle, teile: [{ art: 'film', von: 0, bis: r2(sek) }], ueber: [] });
/** Unverändertes Original? Dann gibt es nichts zu erstellen. */
export const gleich = (l, sek) => !l.ueber.length && l.teile.length === 1 && l.teile[0].art === 'film' && !l.teile[0].stumm && l.teile[0].von === 0 && l.teile[0].bis >= r2(sek) - 0.05;

/** Fehler einer Liste. sek: Länge des Originals, stoff: { Kennung: [art, Sekunden | null] } */
export function pruefe(l, sek, stoff) {
  const f = []; if (!l || !QUELLE.test(l.quelle || '') || Object.keys(l).some(k => !['quelle', 'teile', 'ueber'].includes(k))) return ['Schnittliste hat ein unbekanntes Format'];
  const te = l.teile, ue = l.ueber || []; if (!Array.isArray(te) || !te.length || te.length > MAX_TEILE || !Array.isArray(ue) || ue.length > MAX_UEBER) return [`Es braucht 1 bis ${MAX_TEILE} Teile und höchstens ${MAX_UEBER} Einblendungen`];
  const da = (x, art) => { const s = stoff[x.q]; return s?.[0] === art ? s : null; };
  te.forEach((x, i) => {
    const n = i + 1;
    if (x.art === 'film') { if (!zahl(x.von, 0, sek) || !zahl(x.bis, 0, sek + 0.05) || x.bis - x.von < 0.3) f.push(`Teil ${n}: Anfang und Ende prüfen`); }
    else if (x.art === 'bild') { if (!da(x, 'bild')) f.push(`Teil ${n}: Bild gibt es nicht`); if (!zahl(x.dauer, 0.5, 60) || !ZOOM.includes(x.zoom ?? 'aus')) f.push(`Teil ${n}: Dauer oder Zoom ungültig`); }
    else if (x.art === 'clip') { const s = da(x, 'clip'); if (!s) f.push(`Teil ${n}: Clip gibt es nicht`); else if (!zahl(x.von, 0, s[1]) || !zahl(x.bis, 0, s[1] + 0.05) || x.bis - x.von < 0.3) f.push(`Teil ${n}: Anfang und Ende prüfen`); }
    else f.push(`Teil ${n}: Art unbekannt`);
  });
  if (f.length) return f;
  const g = te.reduce((s, t) => s + laenge(t), 0), hoechst = l.quelle.endsWith('-short') ? LANG_SHORT : LANG, stimmen = [];
  if (g < KURZ || g > hoechst) f.push(`Das Video dauert ${Math.round(g)} Sekunden, erlaubt sind ${KURZ} bis ${Math.floor(hoechst)}`);
  ue.forEach((x, i) => {
    const n = i + 1; if (!zahl(x.ab, 0, g) || !zahl(x.dauer, 0.3, 750) || x.ab + x.dauer > g + 0.05) return f.push(`Einblendung ${n}: liegt nicht im Video`);
    if (x.art === 'text') { if (typeof x.text !== 'string' || !x.text.trim() || x.text.trim().length > 120 || /[ß@<>\n]/.test(x.text) || !LAGE.includes(x.lage ?? 'unten')) f.push(`Einblendung ${n}: Text mit 1 bis 120 Zeichen, ohne ß, @, < und >`); return; }
    const s = ['bild', 'clip', 'stimme'].includes(x.art) ? da(x, x.art) : null; if (!s) return f.push(`Einblendung ${n}: Material gibt es nicht`);
    if (x.art !== 'bild' && (!zahl(x.von ?? 0, 0, s[1]) || (x.von ?? 0) + x.dauer > s[1] + 0.05)) return f.push(`Einblendung ${n}: länger als das Material`);
    if (x.art === 'stimme') { if (!zahl(x.leiser ?? 0.2, 0, 1)) f.push(`Einblendung ${n}: Lautstärke 0 bis 1`); stimmen.push([x.ab, x.ab + x.dauer]); }
  });
  stimmen.sort((a, b) => a[0] - b[0]); if (stimmen.some((s, i) => i && s[0] < stimmen[i - 1][1] - 0.05)) f.push('Zwei Stimmen überlappen sich');
  return f;
}
/** Beginn jedes Teils im fertigen Video. */
export function starts(l) { let t = 0; return l.teile.map(x => { const s = t; t += laenge(x); return r2(s); }); }
/** Was läuft zur Zeit t: Teil i und die Zeit in seiner Quelle. */
export function beiZeit(l, t) { const s = starts(l); let i = s.findLastIndex(x => x <= t + 1e-6); if (i < 0) i = 0; const x = l.teile[i], in_ = Math.min(Math.max(0, t - s[i]), laenge(x)); return { i, start: s[i], in: in_, quelle: x.art === 'bild' ? in_ : x.von + in_ }; }

// ---- Bearbeiten: immer eine neue Liste, die alte bleibt für «Rückgängig». Einblendungen wandern mit der Stelle mit, an der sie liegen.
const kopie = l => structuredClone(l);
const passe = l => { const g = gesamt(l); l.ueber = l.ueber.filter(x => x.ab < g - 0.3).map(x => ({ ...x, ab: r2(x.ab), dauer: r2(Math.min(x.dauer, g - x.ab)) })); return l; };
/** Ab Stelle «ab» ist alles um d Sekunden verschoben; was in einem entfernten Stück begann, fällt weg. */
const ruecke = (l, ab, d) => { l.ueber = l.ueber.filter(x => d >= 0 || x.ab < ab || x.ab >= ab - d - 0.01).map(x => (x.ab >= ab ? { ...x, ab: Math.max(0, x.ab + d) } : x)); };
export function teile(l, t) { const b = beiZeit(l, t), x = l.teile[b.i], d = laenge(x), k = r2(b.in); if (k < 0.3 || d - k < 0.3 || x.art === 'bild' && (k < 0.5 || d - k < 0.5)) return l; const n = kopie(l), [a, c] = [{ ...x }, { ...x }]; if (x.art === 'bild') { a.dauer = k; c.dauer = r2(d - k); } else { a.bis = r2(x.von + k); c.von = a.bis; } n.teile.splice(b.i, 1, a, c); return n; }
export function loesche(l, i) { if (l.teile.length < 2) return l; const n = kopie(l), ab = starts(l)[i], d = laenge(l.teile[i]); n.teile.splice(i, 1); ruecke(n, ab, -d); return passe(n); }
export function schiebe(l, i, j) {
  if (j < 0 || j >= l.teile.length || i === j) return l; const n = kopie(l), alt = starts(l), [x] = n.teile.splice(i, 1); n.teile.splice(j, 0, x);
  const reihe = l.teile.map((_, k) => k); reihe.splice(j, 0, reihe.splice(i, 1)[0]); const neu = starts(n);
  n.ueber = n.ueber.map(u => { let k = alt.findLastIndex(s => s <= u.ab + 1e-6); if (k < 0) k = 0; return { ...u, ab: r2(neu[reihe.indexOf(k)] + u.ab - alt[k]) }; }); return passe(n);
}
export function einfuegen(l, i, teil) { const n = kopie(l), ab = i < l.teile.length ? starts(l)[i] : gesamt(l); n.teile.splice(i, 0, teil); ruecke(n, ab, laenge(teil)); return passe(n); }
/** Teil ändern. Wird er vorn gekürzt, rücken seine Einblendungen nach. */
export function setze(l, i, w) { const n = kopie(l), x = l.teile[i], y = { ...x, ...w }, ab = starts(l)[i], vorn = x.art === 'bild' ? 0 : y.von - x.von, hinten = laenge(y) - laenge(x) + vorn; n.teile[i] = y; if (vorn > 0) ruecke(n, ab, -vorn); else if (vorn < 0) ruecke(n, ab, -vorn); const ende = ab + laenge(x) - vorn; if (hinten) { if (hinten < 0) ruecke(n, Math.max(ab, ende + hinten), hinten); else ruecke(n, ende, hinten); } return passe(n); }
export function lege(l, x) { const n = kopie(l), g = gesamt(l); n.ueber.push({ ...x, ab: r2(Math.min(x.ab, Math.max(0, g - 0.5))) }); return passe(n); }
export function setzeUeber(l, i, w) { const n = kopie(l); n.ueber[i] = { ...n.ueber[i], ...w }; return passe(n); }
export function nimmWeg(l, i) { const n = kopie(l); n.ueber.splice(i, 1); return n; }
/** Zwischen a und b herausschneiden (oder nur dieses Stück behalten). */
export function schneide(l, a, b, behalten = false) {
  if (b - a < 0.3) return l; const g = gesamt(l); let n = teile(l, b); n = teile(n, a); const s = starts(n), drin = n.teile.map((x, i) => s[i] + laenge(x) / 2 > a && s[i] + laenge(x) / 2 < b), weg = drin.map(d => d !== behalten);
  if (weg.every(Boolean) || !weg.some(Boolean) || g <= 0) return l; for (let i = weg.length - 1; i >= 0; i--) if (weg[i]) n = loesche(n, i); return n;
}
