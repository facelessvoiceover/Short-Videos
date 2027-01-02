// Arbeitsplatz Analyst: Verlauf, Herkunft, Suchbegriffe, Absprungstellen. Vergleiche erst ab 100 Aufrufen, alles per Code.
import { neu, knopf, feld, reihe } from './dom.js';
import { WINDSOR, videoVon } from './publisher.js';
import { GENUG, verlauf, herkunft, suchbegriffe, kapitel, uhrzeit, abspruenge, vergleich, sekundenAus, istShort } from './auswertung.js';
import { erstelleTipps } from './tipps.js';
import { folgeAus } from './neufassung.js';
import { tausend } from './konto.js';
import { istSpezial } from './plan.js';
import { tag, uhr, datenAb } from './logik.js';

const AB = '2026-12-14', STUNDE = 36e5, kurz = d => d.split('-').reverse().slice(0, 2).map(Number).join('.') + '.', auf = n => `${tausend(n)} ${n === 1 ? 'Aufruf' : 'Aufrufe'}`, bei = n => `${tausend(n)} ${n === 1 ? 'Aufruf' : 'Aufrufen'}`;
const svg = (n, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
/** Windsor lesen; «pending» wird mit demselben Aufruf fortgesetzt. */
export async function windsor(ctx, x) {
  const args = { connector: 'youtube', date_from: datenAb(Date.now(), AB), date_to: tag(new Date()), ...x }; let r; for (let i = 0; i < 6; i++) { r = (await ctx.mcp().callTool(WINDSOR, 'get_data', args, { cache: false })).payload; if (r?.status !== 'pending') break; }
  if (!Array.isArray(r?.data)) throw new Error(r?.status === 'pending' ? 'Windsor braucht länger. Später nochmals laden.' : String(r?.error || 'Unerwartete Antwort von Windsor').slice(0, 200)); return r.data;
}
/** ctx: gemeinsam plus analyse() | null, setzeAnalyse(w), kurven(), claudetipps(), setzeTipps(w), tests(), skripte(), sample(), uploads() */
export function erstelleAnalyst(wurzel, ctx) {
  const z = { laedt: false, m: '', offen: '', art: 'folge', kurven: null, kLaeuft: false, kFehler: '' };
  let lauf = null; const lade = () => (lauf ||= ladeJetzt().finally(() => { lauf = null; }));   // wer mitten im Laden fragt, wartet auf dasselbe Ergebnis
  async function ladeJetzt() {
    if (z.laedt || !ctx.mcp()) return; z.laedt = true; z.m = ''; zeichne();
    try {
      const [v, t, q] = [await windsor(ctx, { fields: ['video', 'video_title', 'video_description', 'creator_content_type', 'video_length', 'views', 'average_view_percentage'] }), await windsor(ctx, { fields: ['video', 'date', 'views'] }), await windsor(ctx, { fields: ['traffic_source', 'traffic_source_detail', 'views'] })];
      const w = { zeit: new Date().toISOString(), ab: datenAb(Date.now(), AB), videos: v.filter(x => x.video && x.video_title).map(x => ({ video: x.video, video_title: x.video_title, views: +x.views || 0, prozent: +x.average_view_percentage || 0, typ: x.creator_content_type || '', sek: sekundenAus(x.video_length), kapitel: kapitel(x.video_description).map(k => ({ s: k[0], n: k[1] })) })), tage: t.filter(x => x.date).map(x => ({ video: x.video || '', date: x.date, views: +x.views || 0 })), quellen: q.map(x => ({ traffic_source: x.traffic_source, traffic_source_detail: x.traffic_source === 'YT_SEARCH' ? x.traffic_source_detail || '' : '', views: +x.views || 0 })) };
      ctx.setzeAnalyse(w); ctx.db()?.doc('zahlen/analyse').set(w).catch(() => {});
    } catch (e) { z.m = ctx.fehlertext(e, WINDSOR); } finally { z.laedt = false; zeichne(); }
  }
  /** Verlauf aller Videos, höchstens zweimal am Tag. Windsor liefert ihn nur pro Video, darum drei Abfragen nebeneinander. */
  function kurven() {
    if (!z.kurven) { const g = ctx.kurven(); try { z.kurven = g ? { zeit: g.zeit, k: JSON.parse(g.k) } : null; } catch { z.kurven = null; } } return z.kurven?.k || {};
  }
  async function ladeKurven() {
    const a = ctx.analyse(); if (z.kLaeuft || !a || !ctx.mcp()) return; z.kLaeuft = true; z.kFehler = ''; const l = a.videos.map(v => v.video), k = { ...kurven() }; let fehler = '';
    const eins = async () => { for (let v; (v = l.shift());) try { k[v] = (await windsor(ctx, { fields: ['video', 'elapsed_video_time_ratio', 'audience_watch_ratio'], filters: [['video', 'eq', v]] })).map(x => [+x.elapsed_video_time_ratio, Math.round(1000 * x.audience_watch_ratio) / 1000]).filter(x => x.every(Number.isFinite)).sort((x, y) => x[0] - y[0]); } catch (e) { fehler = ctx.fehlertext(e, WINDSOR); } };
    await Promise.all([eins(), eins(), eins()]); z.kurven = { zeit: new Date().toISOString(), k }; z.kLaeuft = false; z.kFehler = fehler; if (!fehler) ctx.db()?.doc('zahlen/kurven').set({ zeit: z.kurven.zeit, k: JSON.stringify(k) }).catch(() => {}); zeichne();
  }
  const mitKurve = v => ({ ...v, k: kurven()[v.video] || [], sek: v.sek || (ctx.berichte()[v.id]?.minuten || 0) * 60 || (v.kapitel.at(-1)?.s || 0) * 1.1 || 480 });
  const folgen = a => ctx.plan().map(f => { const v = videoVon(f, a.videos.filter(x => !istShort(x))); return v && mitKurve({ ...v, id: f.id, label: f.label, titel: f.titel, spezial: istSpezial(f), datum: f.datum }); }).filter(Boolean);
  const kurzname = t => t.replace(/\s*#shorts?\b/ig, '').split(' | ')[0].trim();
  const shorts = a => a.videos.filter(istShort).map(v => { const u = Object.entries(ctx.uploads()).find(([, x]) => x.video_id === v.video)?.[0], f = u && ctx.plan().find(x => x.id === folgeAus(u).replace(/(-(en|de)(-papier)?)?(-short.*)?$/, '')); return mitKurve({ ...v, id: v.video, folge: f?.id || '', label: f ? `Short, ${f.label}` : 'Short', titel: kurzname(v.video_title) }); });
  function saeulen(l) {
    const max = Math.max(1, ...l.map(x => x[1])), box = neu('div', null, 'saeulen'), sag = neu('p', '', 'leise'), spitze = l.reduce((a, b) => (b[1] > a[1] ? b : a)); const ruhe = `Bester Tag: ${kurz(spitze[0])} mit ${bei(spitze[1])}`; sag.textContent = ruhe; box.setAttribute('role', 'img'); box.setAttribute('aria-label', `Aufrufe pro Tag von ${kurz(l[0][0])} bis ${kurz(l.at(-1)[0])}. ${ruhe}`);
    for (const [d, n] of l) { const s = neu('span'), i = neu('i'); i.style.height = n ? `${Math.max(4, 100 * n / max)}%` : '0'; s.append(i); s.onpointerenter = s.onpointerdown = () => { sag.textContent = `${kurz(d)}: ${auf(n)}`; }; box.append(s); } box.onpointerleave = () => { sag.textContent = ruhe; };
    const achse = neu('p', null, 'achse'); achse.append(neu('span', kurz(l[0][0])), neu('span', kurz(l.at(-1)[0]))); return [box, achse, sag];
  }
  function balken(l) { const s = l.reduce((a, x) => a + x[1], 0), ul = neu('ul', null, 'balken'); for (const [t, n] of l) { const li = neu('li'), k = neu('p'), sp = neu('div', null, 'spur'), b = neu('i'); k.append(neu('strong', t), neu('span', `${tausend(n)} (${Math.round(100 * n / s)} %)`)); b.style.width = `${100 * n / l[0][1]}%`; sp.append(b); sp.setAttribute('aria-hidden', 'true'); li.append(k, sp); ul.append(li); } return ul; }
  const pfad = (p, max, H) => p.map((x, i) => `${i ? 'L' : 'M'}${(x[0] * 300).toFixed(1)} ${(H - 5 - (H - 10) * x[1] / max).toFixed(1)}`).join('');
  function ausstieg(f) { const kap = f.kapitel.map(x => [x.s, x.n]); return abspruenge(f.k.map(x => ({ elapsed_video_time_ratio: x[0], audience_watch_ratio: x[1] })), f.sek, kap); }
  function detail(f) {
    const p = f.k, box = neu('div', null, 'platz'); if (p.length < 2) { box.append(neu('p', 'YouTube liefert dafür noch keinen Verlauf. Dieses Video braucht mehr Aufrufe.', 'leise')); return box; }
    const sek = f.sek, max = Math.max(1, ...p.map(x => x[1])), kap = f.kapitel.map(x => [x.s, x.n]), s = svg('svg', { viewBox: '0 0 300 110', class: 'kurve', role: 'img', 'aria-label': `Zuschauer im Verlauf von ${f.label}` });
    s.append(svg('path', { d: 'M0 105H300', class: 'grund' }), svg('path', { d: pfad(p, max, 110), class: 'linie' })); const st = svg('path', { d: '', class: 'faden' }), sag = neu('p', 'Über die Linie fahren zeigt den Wert.', 'leise'); s.append(st);
    s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(), t = (e.clientX - r.left) / r.width, n = p.reduce((x, q) => (Math.abs(q[0] - t) < Math.abs(x[0] - t) ? q : x)); st.setAttribute('d', `M${n[0] * 300} 0V105`); sag.textContent = `${uhrzeit(n[0] * sek)}: ${Math.round(100 * n[1])} % schauen noch${kap.length ? `, ${kap.findLast(q => q[0] <= n[0] * sek)?.[1] || ''}` : ''}`; };
    const ab = ausstieg(f), ol = neu('ul', null, 'zahlen'); for (const x of ab) { const li = neu('li'); li.append(neu('strong', `${uhrzeit(x.s)}${x.kapitel ? `, ${x.kapitel}` : ''}`), neu('span', `${Math.round(100 * x.minus)} Prozentpunkte weniger Zuschauer`)); ol.append(li); }
    box.append(s, sag, ...(ab.length ? [neu('p', f.views < GENUG ? `Grösste Verluste. Bei ${bei(f.views)} noch Zufall.` : 'Grösste Verluste'), ol] : [neu('p', 'Keine auffällige Stelle.')])); return box;
  }
  /** Alle Videos einer Art untereinander: Aufrufe, Kurve, grösster Abgang. Antippen zeigt die Einzelheiten. */
  function halten(l) {
    const box = neu('div', null, 'kasten'), ul = neu('ul', null, 'verlaeufe'), alt = !z.kurven || Date.now() - Date.parse(z.kurven.zeit) > 432e5; box.append(neu('h3', 'Wo steigen Leute aus?')); if (!l.length) { box.append(neu('p', z.art === 'short' ? 'Noch kein Short mit Zahlen.' : 'Noch keine Folge mit Zahlen.', 'leise')); return box; }
    for (const f of [...l].sort((a, b) => ((a.datum || a.label) < (b.datum || b.label) ? 1 : -1))) {
      const li = neu('li'), b = knopf('', () => { z.offen = z.offen === f.id ? '' : f.id; zeichne(); }), t = neu('span'), x = f.k.length > 1 && ausstieg(f)[0]; t.append(neu('strong', z.art === 'short' ? f.titel : `${f.label}: ${f.titel}`), neu('small', `${auf(f.views)}, ${Math.round(f.prozent)} % angesehen`), neu('small', x ? `Grösster Abgang ${uhrzeit(x.s)}${x.kapitel ? `, ${x.kapitel}` : ''}` : f.k.length > 1 ? 'Kein auffälliger Abgang' : z.kLaeuft ? 'Verlauf wird geladen …' : 'Noch kein Verlauf'));
      const s = svg('svg', { viewBox: '0 0 300 110', class: 'kurve', 'aria-hidden': 'true', preserveAspectRatio: 'none' }); s.append(svg('path', { d: 'M0 105H300', class: 'grund' })); if (f.k.length > 1) s.append(svg('path', { d: pfad(f.k, Math.max(1, ...f.k.map(y => y[1])), 110), class: 'linie' })); b.append(t, s); b.setAttribute('aria-expanded', z.offen === f.id); li.append(b, ...(z.offen === f.id ? [detail(f)] : [])); ul.append(li);
    }
    box.append(ul, ...(z.kFehler ? [neu('p', z.kFehler, 'rot'), reihe(knopf('Nochmals laden', () => { ladeKurven(); zeichne(); }))] : [])); if (alt && !z.kLaeuft && !z.kFehler && ctx.mcp()) queueMicrotask(() => { ladeKurven(); zeichne(); }); return box;
  }
  const rat = erstelleTipps({ ...ctx, gespeichert: () => ctx.claudetipps(), merke: (art, t) => { const w = { ...ctx.claudetipps(), [art]: t, zeit: new Date().toISOString() }; delete w.id; ctx.setzeTipps(w); ctx.db()?.doc('zahlen/tipps').set(w).catch(() => {}); } }, () => zeichne());
  function urteile(a) {
    const box = neu('div', null, 'kasten'), l = folgen(a), v = vergleich(l, a.tage, a.ab || AB); box.append(neu('h3', 'Was läuft besser?')); if (!v.genug) { box.append(neu('p', `Noch zu wenig Daten. Verglichen wird ab ${GENUG} Aufrufen pro Folge und mit mindestens zwei Folgen. Bereit: ${v.gut.length}.`)); return box; }
    const nenne = (t, x, w) => { const ul = neu('ul', null, 'zahlen'); for (const f of x.slice(0, 5)) { const li = neu('li'); li.append(neu('strong', `${f.label}: ${f.titel}`), neu('span', w(f))); ul.append(li); } box.append(neu('p', t), ul); }; if (v.start.length) nenne('Bester Start, erste 7 Tage', v.start, f => auf(f.woche)); nenne('Am längsten geschaut', v.treue, f => `${Math.round(f.prozent)} % im Schnitt`);
    if (v.art) box.append(neu('p', `Spezialfolgen werden zu ${Math.round(v.art.spezial)} % geschaut, die Reihe zu ${Math.round(v.art.reihe)} %.`)); box.append(neu('p', 'Klickrate und Einblendungen der Thumbnails liefert die Verbindung nicht. Sie stehen nur in YouTube Studio.', 'leise')); return box;
  }
  function zeichne() {
    const a = ctx.analyse(), alt = !a || Date.now() - Date.parse(a.zeit) >= STUNDE, t = [neu('h2', 'So läuft der Kanal')];
    if (a) {
      const l = verlauf(a.tage), alle = a.videos.reduce((s, v) => s + v.views, 0), f = folgen(a), rest = a.videos.filter(v => !f.some(x => x.video === v.video)), h = herkunft(a.quellen), s = suchbegriffe(a.quellen); t.push(neu('p', auf(alle), 'gross'), neu('p', `${(a.ab || AB) > AB ? 'In den letzten 30 Tagen' : 'Seit Beginn'}, mit ${f.length} ${f.length === 1 ? 'Folge' : 'Folgen'}.${rest.length ? ` Davon ${auf(rest.reduce((x, v) => x + v.views, 0))} bei Shorts und anderen Videos.` : ''}`)); if (l.length) t.push(neu('h3', 'Aufrufe pro Tag'), ...saeulen(l));
      const S = shorts(a), da = z.art === 'short' ? S : f, wahl = reihe(...[['folge', `Folgen ${f.length}`], ['short', `Shorts ${S.length}`]].map(([k, n]) => { const b = knopf(n, () => { z.art = k; z.offen = ''; zeichne(); }); b.setAttribute('aria-pressed', z.art === k); return b; }));
      kurven(); t.push(wahl, halten(da), ...rat.zeige(da, z.art, x => (x.art === 'short' ? S.find(v => v.folge === x.folge) : f.find(v => v.id === x.folge)) || null), ...(z.art === 'folge' ? [urteile(a)] : []));
      if (h.length) t.push(neu('h3', 'Woher kommen sie?'), balken(h)); t.push(neu('h3', 'Gesucht wurde nach')); if (s.length) t.push(balken(s)); else t.push(neu('p', 'Noch keine Suchbegriffe.', 'leise'));
      t.push(neu('p', `Stand ${kurz(tag(new Date(a.zeit)))} ${uhr(new Date(a.zeit))}. YouTube liefert ein bis zwei Tage verspätet.`, 'leise'));
    }
    if (z.m) { const m = neu('p', z.m, 'rot'); m.setAttribute('role', 'status'); t.push(m, reihe(knopf('Nochmals laden', lade))); } else if (z.laedt) t.push(neu('p', 'Wird geladen …', 'leise')); else if (alt && ctx.mcp()) queueMicrotask(lade); else if (!a) t.push(neu('p', 'Hier nicht verfügbar.', 'leise')); wurzel.replaceChildren(...t);
  }
  return { hole: async () => { if (!ctx.analyse() || Date.now() - Date.parse(ctx.analyse().zeit) > 432e5) await lade(); }, zeige: zeichne };
}
