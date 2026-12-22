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
