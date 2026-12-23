// Schnittliste einer Folge: Regeln, Zeiten, Bearbeitung. Dieselben Regeln stehen in northloom/schnitt.py; schnitt_beispiele.json prüft beide.
export const ZOOM = ['aus', 'rein', 'raus'], UEBERGANG = ['wischen', 'blende', 'hart'];
const VOR = 0.7, NACH = 1.2, WISCH = 1.5, KARTE = 9, NAH = 0.06, r2 = x => Math.round(x * 100) / 100;
export const standard = m => ({ clips: Object.keys(m).sort().map(k => ({ szene: k, von: 0, bis: r2(m[k].dauer), zoom: 'aus', uebergang: 'wischen' })), musik: 1, stimme: 1, untertitel: true });

export function zeiten(l) {
  const c = l.clips, aus = []; let t = l.titel?.dauer ?? KARTE, z1 = 1;
  const w = [...c.map((x, i) => i > 0 && x.szene === c[i - 1].szene && x.bild === c[i - 1].bild && Math.abs(x.von - c[i - 1].bis) < 0.05), false];
  c.forEach((x, i) => {
    const hart = x.uebergang === 'hart' && i < c.length - 1, vor = w[i] ? 0 : VOR, nach = w[i + 1] ? 0 : hart ? 0.5 : NACH, wisch = w[i + 1] || hart ? 0 : WISCH, d = x.bis - x.von;
    const z0 = w[i] ? z1 : x.zoom === 'raus' ? 1 + NAH : 1; z1 = x.zoom === 'rein' ? 1 + NAH : x.zoom === 'raus' ? 1 : z0;
    aus.push({ start: r2(t), vor, ton: r2(d), nach, wisch, weiter: w[i], z0, z1 }); t += vor + d + nach + wisch;
  });
  return { clips: aus, ende: r2(t), gesamt: r2(t + (l.ende?.dauer ?? KARTE)) };
}
export const cues = (c, m) => c.stumm ? [] : m[c.szene].cues.map(([a, b, t], i) => [r2(Math.max(a, c.von) - c.von), r2(Math.min(b, c.bis) - c.von), c.texte?.[i] ?? t, i]).filter(([a, b]) => b - a > 0.15);

const zahl = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi, text = (t, n) => typeof t === 'string' && t.length <= n && !/[ß@[\]<>]/.test(t);
export function pruefe(l, m) {
  const f = [], w = [], c = l.clips; if (!Array.isArray(c) || c.length < 1 || c.length > 60) return { fehler: ['Es braucht 1 bis 60 Szenenteile'], warnungen: w };
  c.forEach((x, i) => {
    const s = m[x.szene], n = i + 1; if (!s || (x.bild != null && !m[x.bild])) return f.push(`Teil ${n}: Szene oder Bild gibt es nicht`);
    if (!zahl(x.von, 0, s.dauer) || !zahl(x.bis, 0, s.dauer + 0.02) || x.bis - x.von < 1) f.push(`Teil ${n}: Anfang und Ende prüfen, mindestens 1 Sekunde`);
    if (!ZOOM.includes(x.zoom) || !UEBERGANG.includes(x.uebergang)) f.push(`Teil ${n}: Zoom oder Übergang ungültig`);
    for (const t of Object.values(x.texte || {})) if (!text(t, 140)) f.push(`Teil ${n}: Untertitel ungültig (höchstens 140 Zeichen, ohne ß, @ und Klammern)`);
  });
  for (const [n, name] of [['titel', 'Titelkarte'], ['ende', 'Endkarte']]) { const k = l[n]; if (k && (!zahl(k.dauer ?? KARTE, 5, 15) || ['l1', 'l2', 'l3', 'l4'].some(x => k[x] && !text(k[x], 80)))) f.push(`${name}: Text oder Dauer ungültig`); }
  if (!zahl(l.musik ?? 1, 0, 2) || !zahl(l.stimme ?? 1, 0.5, 1.2)) f.push('Lautstärke ungültig');
  if (f.length) return { fehler: f, warnungen: w };
  const g = zeiten(l).gesamt; if (g < 60 || g > 750) f.push(`Video wäre ${(g / 60).toFixed(1)} Minuten lang, erlaubt sind 1 bis 12.5`); else if (g < 450) w.push(`Video wäre nur ${(g / 60).toFixed(1)} Minuten lang, üblich sind 8 bis 12`);
  for (const k of Object.keys(m).sort()) {
    let ende = 0, luecke = 0; for (const x of c.filter(y => y.szene === k).sort((a, b) => a.von - b.von)) { luecke += Math.max(0, x.von - ende); ende = Math.max(ende, x.bis); }
    if (m[k].vers && luecke + m[k].dauer - ende > 0.5) w.push(`Szene ${k} enthält einen Bibelvers und ist gekürzt oder gelöscht`);
  }
  return { fehler: f, warnungen: w };
}

/** Neue Aufnahme einer Szene: Ihre alten Schnittpunkte und Untertitel stimmen nicht mehr. Der erste Teil bekommt die ganze neue Länge, die übrigen fallen weg. dauern: Längen, für die die Liste gemacht wurde. */
export function passeAn(l, m, dauern) {
  const neu = new Set(Object.keys(m).filter(k => dauern?.[k] != null && Math.abs(dauern[k] - m[k].dauer) > 0.02)); if (!neu.size) return l; const n = structuredClone(l), da = new Set();
  n.clips = n.clips.filter(c => { if (!neu.has(c.szene)) return true; if (da.has(c.szene)) return false; da.add(c.szene); c.von = 0; c.bis = r2(m[c.szene].dauer); delete c.texte; return true; }); return n;
}
// ---- Bearbeiten: gibt immer eine neue Liste zurück
/** Rastet auf Satzpausen ein, damit nie mitten im Wort geschnitten wird. */
export function raste(t, s) { return r2([0, ...s.cues.slice(1).map(c => Math.max(0, c[0] - 0.03)), s.dauer].reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a))); }
const mit = (l, f) => { const n = structuredClone(l); f(n.clips); return n; };
export const schiebe = (l, i, nach) => mit(l, c => { c.splice(Math.max(0, Math.min(c.length - 1, nach)), 0, ...c.splice(i, 1)); });
export const loesche = (l, i) => l.clips.length < 2 ? l : mit(l, c => c.splice(i, 1));
export const setze = (l, i, was) => mit(l, c => { Object.assign(c[i], was); for (const k of Object.keys(was)) if (was[k] == null) delete c[i][k]; });
/** Teilt an der nächsten Satzpause; unverändert, wenn ein Teil unter 1 Sekunde bliebe. */
export function teile(l, i, sekunde, m) { const c = l.clips[i], t = raste(sekunde, m[c.szene]); return t - c.von < 1 || c.bis - t < 1 ? l : mit(l, x => x.splice(i, 1, { ...x[i], bis: t }, { ...structuredClone(x[i]), von: t })); }
/** Welcher Clip läuft bei Sekunde t? art: titel, clip, ende */
export function beiZeit(l, t) { const z = zeiten(l); if (t < z.clips[0].start) return { art: 'titel', rest: t }; if (t >= z.ende) return { art: 'ende', rest: t - z.ende }; let i = z.clips.length - 1; while (z.clips[i].start > t) i--; return { art: 'clip', i, rest: t - z.clips[i].start, z: z.clips[i] }; }
