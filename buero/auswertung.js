// Rechnungen des Analysten. Kein DOM, kein Netz. Getestet in auswertung.test.mjs.
export const GENUG = 100;                                    // Aufrufe pro Folge, ab denen Vergleiche etwas aussagen
export const QUELLE = { YT_CHANNEL: 'Kanalseite', YT_SEARCH: 'YouTube-Suche', RELATED_VIDEO: 'Vorgeschlagene Videos', SUBSCRIBER: 'Startseite und Abos', EXT_URL: 'Andere Webseiten', NO_LINK_OTHER: 'Direkt oder unbekannt', NOTIFICATION: 'Benachrichtigung', PLAYLIST: 'Playlist', YT_PLAYLIST_PAGE: 'Playlist', YT_OTHER_PAGE: 'Andere YouTube-Seiten', SHORTS: 'Shorts-Feed', END_SCREEN: 'Endkarte', HASHTAGS: 'Hashtags', ADVERTISING: 'Werbung' };
const summe = (l, k, w) => { const m = new Map(); for (const x of l) if (x[k] != null) m.set(x[k], (m.get(x[k]) || 0) + (+x[w] || 0)); return [...m].sort((a, b) => b[1] - a[1]); };
/** Aufrufe pro Tag, Tage ohne Zeile zählen 0. Nach dem letzten gelieferten Tag endet die Reihe: YouTube ist verspätet. */
export function verlauf(zeilen, tage = 28) {
  const m = new Map(summe(zeilen, 'date', 'views')), l = [...m.keys()].sort(); if (!l.length) return []; const r = [], a = Date.parse(l[0]), b = Date.parse(l.at(-1));
  for (let t = Math.max(a, b - (tage - 1) * 864e5); t <= b; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); r.push([d, m.get(d) || 0]); } return r;
}
export const herkunft = zeilen => summe(zeilen, 'traffic_source', 'views').filter(x => x[1]).map(([k, n]) => [QUELLE[k] || k, n]).reduce((r, [k, n]) => { const x = r.find(y => y[0] === k); if (x) x[1] += n; else r.push([k, n]); return r; }, []).sort((a, b) => b[1] - a[1]);
export const suchbegriffe = zeilen => summe(zeilen.filter(x => x.traffic_source === 'YT_SEARCH' && x.traffic_source_detail), 'traffic_source_detail', 'views').filter(x => x[1]).slice(0, 10);
/** Kapitel aus der YouTube-Beschreibung: [Sekunden, Name]. */
export const kapitel = text => [...String(text || '').matchAll(/^(?:(\d+):)?(\d{1,2}):(\d\d)\s+(.+)$/gm)].map(m => [(+m[1] || 0) * 3600 + +m[2] * 60 + +m[3], m[4].trim()]);
export const uhrzeit = x => { const s = Math.round(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Die grössten Abgänge zwischen zwei Messpunkten, mit Zeit und Kapitel. Die ersten 5 % zählen nicht: dort geht immer jemand. */
export function abspruenge(kurve, sekunden, kap = [], n = 3) {
  const l = kurve.map(x => [+x.elapsed_video_time_ratio, +x.audience_watch_ratio]).filter(x => x.every(Number.isFinite)).sort((a, b) => a[0] - b[0]), r = [];
  for (let i = 1; i < l.length; i++) if (l[i][0] > 0.05 && l[i][0] <= 0.97) { const minus = l[i - 1][1] - l[i][1], s = l[i][0] * sekunden; if (minus >= 0.03) r.push({ s, minus, kapitel: kap.findLast(k => k[0] <= s)?.[1] || '' }); }
  const w = []; for (const x of r.sort((a, b) => b.minus - a.minus)) if (w.length < n && !w.some(y => Math.abs(y.s - x.s) < sekunden * 0.05)) w.push(x); return w;
}
/** Vergleich nur mit genug Aufrufen. Gezählt werden die ersten 7 Tage, sonst gewinnt immer die älteste Folge. Liegt der Start vor ab, fehlen diese Tage und die Folge zählt beim Start nicht mit. */
export function vergleich(folgen, zeilen, ab = '') {
  const bis = zeilen.map(x => x.date).sort().at(-1) || '', l = folgen.map(f => { const t = zeilen.filter(x => x.video === f.video && +x.views > 0).map(x => x.date).sort()[0], ende = t && new Date(Date.parse(t) + 6 * 864e5).toISOString().slice(0, 10); return { ...f, voll: !!t && ende <= bis, woche: t ? zeilen.filter(x => x.video === f.video && x.date >= t && x.date <= ende).reduce((s, x) => s + (+x.views || 0), 0) : 0 }; });
  const gut = l.filter(f => f.views >= GENUG); if (gut.length < 2) return { genug: false, fehlt: l.filter(f => f.views < GENUG).length, gut };
  const m = (x, k) => x.reduce((s, f) => s + f[k], 0) / x.length, art = g => gut.filter(f => f.spezial === g), a = art(true), b = art(false);
  return { genug: true, start: gut.filter(f => f.voll && (!f.datum || f.datum >= ab)).sort((x, y) => y.woche - x.woche), treue: [...gut].sort((x, y) => y.prozent - x.prozent), art: a.length > 1 && b.length > 1 ? { spezial: m(a, 'prozent'), reihe: m(b, 'prozent') } : null };
}

// ---- Überblick, Tipps und Tests
/** «0:06:37» von YouTube in Sekunden. */
export const sekundenAus = t => String(t || '').split(':').reduce((s, x) => s * 60 + (+x || 0), 0);
export const istShort = v => v.typ === 'shorts' || (!v.typ && /#shorts/i.test(v.video_title || ''));
/** Zuschauer (1 = alle) zur Sekunde s, linear zwischen den Messpunkten. k: [[Anteil, Zuschauer], …] */
export function beiSekunde(k, sek, s) { const t = s / sek; let i = k.findIndex(x => x[0] >= t); if (i < 0) return k.at(-1)?.[1] ?? null; if (!i) return k[0][1]; const [a, b] = [k[i - 1], k[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); }
export const FRUEH = { folge: 30, short: 5 }, MESSWERT = { start: a => `schauen nach ${FRUEH[a]} Sekunden noch`, prozent: () => 'angesehen im Schnitt', aufrufe: () => 'Aufrufe' };
/** Ein Messwert eines Videos: start und prozent in Prozent, aufrufe als Zahl; null ohne Daten. v: { views, prozent, sek, k } */
export function messe(v, was, art) { if (was === 'aufrufe') return v.views; if (was === 'prozent') return v.views ? v.prozent : null; if (!(v.k?.length > 1) || !v.sek) return null; const w = beiSekunde(v.k, v.sek, FRUEH[art]); return w == null ? null : 100 * w; }
/** Bisheriger Schnitt: Anteile nach Aufrufen gewichtet, Aufrufe einfach gemittelt. */
export function schnitt(l, was, art) { const x = l.map(v => [messe(v, was, art), was === 'aufrufe' ? 1 : v.views]).filter(y => y[0] != null && y[1] > 0), g = x.reduce((s, y) => s + y[1], 0); return g ? x.reduce((s, y) => s + y[0] * y[1], 0) / g : null; }
/** Stelle, an der innert eines Zehntels der Laufzeit am meisten Leute gehen. */
export function steil(k) { let b = null; for (const x of k) { const e = k.findLast(y => y[0] <= x[0] + 0.1 + 1e-9), minus = x[1] - e[1]; if (!b || minus > b.minus) b = { von: x[0], bis: e[0], minus }; } return b; }
/** Tipps aus den Zahlen, das Stärkste zuerst. l: Videos einer Art mit { label, views, prozent, sek, k, kapitel } */
export function tipps(l, art) {
  const t = [], n = l.reduce((s, v) => s + v.views, 0), start = schnitt(l, 'start', art), mittel = schnitt(l, 'prozent', art), kurven = l.filter(v => v.k?.length > 1 && v.sek).sort((a, b) => b.views - a.views); if (!n) return t; const p = x => `${Math.round(x)} %`;
  if (art === 'folge') {
    if (start != null && start < 75) t.push({ id: 'anfang', titel: 'Stärker anfangen', warum: `Nach 30 Sekunden schauen nur noch ${p(start)} zu.`, tun: 'Die Folge beginnt mit der spannendsten Frage oder dem stärksten Moment der Bibelstelle, ohne Begrüssung und ohne Ankündigung. Spätestens nach 20 Sekunden beginnt die Erzählung. Der Rückblick auf die letzte Folge hat höchstens einen Satz.', messwert: 'start' });
    const w = kurven.map(v => ({ v, a: abspruenge(v.k.map(x => ({ elapsed_video_time_ratio: x[0], audience_watch_ratio: x[1] })), v.sek, (v.kapitel || []).map(x => [x.s, x.n]), 1)[0] })).filter(x => x.a?.kapitel).sort((a, b) => b.a.minus * b.v.views - a.a.minus * a.v.views)[0];
    if (w) t.push({ id: 'stelle', titel: 'Lange Stellen auflockern', warum: `In ${w.v.label} gehen bei «${w.a.kapitel}» (${uhrzeit(w.a.s)}) auf einmal ${Math.round(100 * w.a.minus)} Prozentpunkte der Zuschauer.`, tun: 'Kein Kapitel dauert länger als 60 Sekunden ohne eine neue Frage, eine Wendung oder ein neues Bild. Jedes Kapitel endet mit einem Satz, der neugierig auf das nächste macht. Erklärungen kurz und mitten in der Geschichte.', messwert: 'prozent' });
    if (mittel != null && mittel < 45) t.push({ id: 'laenge', titel: 'Eher kurz erzählen', warum: `Im Schnitt wird eine Folge zu ${p(mittel)} angesehen.`, tun: 'Die Folge ist eher kurz, rund 8 Minuten. Jeder Satz bringt etwas Neues, nichts wird wiederholt.', messwert: 'prozent' });
  } else {
    const s = kurven[0] && steil(kurven[0].k);
    if (s?.minus > 0.15) t.push({ id: 'zweiter', titel: 'Nach der Frage sofort weiter', warum: `Zwischen Sekunde ${Math.round(s.von * kurven[0].sek)} und ${Math.round(s.bis * kurven[0].sek)} fällt die Kurve um ${Math.round(100 * s.minus)} Prozentpunkte.`, tun: 'Direkt nach der Frage kommt der überraschendste Moment der Geschichte, ohne Einleitung und ohne Titel. In den ersten 10 Sekunden wechselt das Bild alle 2 bis 3 Sekunden.', messwert: 'start' });
    if (mittel != null && mittel < 70) t.push({ id: 'kurz', titel: 'Kürzer und dichter', warum: `Im Schnitt wird ein Short zu ${p(mittel)} angesehen.`, tun: 'Der Short dauert höchstens 35 Sekunden. In der Mitte steht eine zweite offene Frage, die erst der letzte Satz beantwortet.', messwert: 'prozent' });
  }
  return t.map(x => ({ ...x, art, n, sicher: n >= 5 * GENUG }));
}
/** Test auswerten. test: { art, messwert, vorher }, v: Video der Folge oder null, zusammen: Anzahl Tipps an dieser Folge. */
export function testErgebnis(test, v, zusammen = 1) {
  if (!v) return { fertig: false, text: 'Das Video ist noch nicht erschienen.' }; const w = messe(v, test.messwert, test.art); if (v.views < GENUG || w == null) return { fertig: false, text: `Erst ${v.views} von ${GENUG} Aufrufen. Für ein Urteil zu früh.` };
  const e = test.messwert === 'aufrufe' ? '' : ' %', d = w - test.vorher, gross = test.messwert === 'aufrufe' ? Math.abs(d) >= 0.2 * test.vorher : Math.abs(d) >= 5; return { fertig: true, besser: gross ? d > 0 : null, text: `${Math.round(w)}${e} statt ${Math.round(test.vorher)}${e} ${MESSWERT[test.messwert](test.art)}. ${!gross ? 'Kein klarer Unterschied.' : d > 0 ? zusammen > 1 ? `Besser, aber ${zusammen} Tipps liefen zusammen. Welcher hilft, ist offen.` : 'Besser, der Tipp hilft.' : zusammen > 1 ? `Schlechter mit ${zusammen} Tipps zusammen. Lieber einzeln testen.` : 'Schlechter, lieber nicht beibehalten.'}` };
}
