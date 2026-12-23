// Arbeitsplatz Buchhalter: Reichweite der Credits, Kosten pro Folge, Budgetgrenze, YouTube-Zahlen. Rechnet nur, gibt nie Credits aus.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { kosten, vorschau, tausend } from './konto.js';
import { WINDSOR, videoVon } from './publisher.js';
import { tag, uhr, datenAb } from './logik.js';

const STUNDE = 36e5, SERIE_AB = '2026-12-14';
const datum = d => new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'numeric' }).format(new Date(d));
const FELDER = ['video', 'video_title', 'views', 'estimated_minutes_watched', 'average_view_percentage', 'likes', 'comments', 'subscribers_gained'];
const folgen = n => `${n} ${n === 1 ? 'Folge' : 'Folgen'}`;

/** ctx: gemeinsam plus konto() {rest, limit, reset} | null, berichte(), kaeufe(), grenze(), zahlen() */
export function erstelleBuchhalter(wurzel, ctx) {
  const z = { laedt: false, m: '', budget: false };
  async function lade() {
    if (z.laedt || !ctx.mcp()) return; z.laedt = true; z.m = ''; zeichne();
    try {
      const args = { connector: 'youtube', fields: FELDER, date_from: datenAb(Date.now(), SERIE_AB), date_to: tag(new Date()) }; let r;
      for (let i = 0; i < 6; i++) { r = (await ctx.mcp().callTool(WINDSOR, 'get_data', args, { cache: false })).payload; if (r?.status !== 'pending') break; }
      if (!Array.isArray(r?.data)) throw new Error(r?.status === 'pending' ? 'Windsor braucht länger. Später nochmals laden.' : 'Unerwartete Antwort von Windsor');
      const w = { zeit: new Date().toISOString(), zeilen: r.data.filter(v => v.video && v.video_title).map(v => Object.fromEntries(FELDER.map(f => [f, v[f] ?? null]))) };
      ctx.setzeZahlen(w); ctx.db()?.doc('zahlen/youtube').set(w).catch(() => {});
    } catch (e) { z.m = ctx.fehlertext(e, WINDSOR); } finally { z.laedt = false; zeichne(); }
  }
  function reichweite() {
    const k = ctx.konto(), teile = [neu('h2', 'So weit reichen die Credits')]; if (!k) return [...teile, neu('p', 'Der aktuelle Stand ist gerade nicht lesbar.', 'leise')];
    const b = ctx.berichte(), v = vorschau({ plan: ctx.plan(), bezahlt: id => b[id]?.gemessen > 0, ...k, reserve: ctx.grenze().reserve }), e = v.erneuerung;
    teile.push(neu('p', v.luecke ? (v.letzte ? `Bis ${v.letzte.label}, ${datum(v.letzte.datum)}` : 'Für keine weitere Folge') : e ? `Bis zur Erneuerung am ${datum(e.tag)}` : `Für alle ${folgen(v.gedeckt)} im Plan`, 'gross'));
    teile.push(neu('p', `${tausend(k.rest)} von ${tausend(k.limit)} Credits sind übrig. ${v.luecke ? `Für ${v.luecke.label} am ${datum(v.luecke.datum)} reicht es nicht${ctx.grenze().reserve ? ', wenn deine Reserve bleiben soll' : ''}.` : `Gedeckt sind ${folgen(v.gedeckt)}.`}`));
    const ol = neu('ul', null, 'zahlen'); for (const [n, x] of [[`Monatsende, ${datum(v.monatsende.tag)}`, v.monatsende], ...(e ? [[`Erneuerung, ${datum(e.tag)}`, e]] : [])].sort((a, c) => (a[1].tag < c[1].tag ? -1 : 1))) { const li = neu('li'); li.append(neu('strong', n), neu('span', `${folgen(x.n)} für ${tausend(x.kosten)}`), neu('span', x.rest < 0 ? `es fehlen ${tausend(-x.rest)}` : `${tausend(x.rest)} bleiben`, x.rest < 0 ? 'rot' : 'leise')); ol.append(li); }
    return [...teile, ol];
  }
  function gestoppt() {
    return ctx.pakete.liste().filter(p => p.stand === 'budget').map(p => { const f = ctx.plan().find(x => x.id === p.id), box = neu('div', null, 'kasten'); box.append(neu('h3', `${f?.label || p.id} wartet: Budgetgrenze`), neu('p', p.grund || 'Die Grenze wäre überschritten.', 'rot'), neu('p', 'Es wurde noch nichts bezahlt. Du kannst diese Folge einmalig erlauben. Ohne Klick erscheint sie nicht.'), ctx.weiter(p.id, 'budget') || neu('p', 'Ist schon unterwegs.', 'leise')); return box; });
  }
  function proFolge() {
    const l = kosten(ctx.plan(), ctx.berichte(), ctx.kaeufe(), nr => ctx.ergebnis(nr) === 'ok').reverse(), teile = [neu('h3', 'Kosten pro Folge')]; if (!l.length) return [...teile, neu('p', 'Noch keine Folge abgerechnet.', 'leise')];
    const g = ctx.grenze().folge, max = Math.max(g, ...l.map(x => Math.max(x.summe, x.plan))), ul = neu('ul', null, 'balken'), da = l.filter(x => x.gemessen != null);
    for (const x of l) {
      const li = neu('li'), kopf = neu('p'), spur = neu('div', null, 'spur'), b = neu('i'); b.style.width = `${100 * x.summe / max}%`; if (x.gemessen == null) b.className = 'geschaetzt'; spur.append(b); spur.setAttribute('aria-hidden', 'true');
      kopf.append(neu('strong', x.label), neu('span', x.gemessen == null ? `rund ${tausend(x.summe)}, geschätzt` : `${tausend(x.gemessen)}, geplant ${tausend(x.plan)}`)); li.append(kopf, spur);
      const bild = x.szenen.reduce((s, y) => s + y[1], 0), stimme = x.szenen.reduce((s, y) => s + y[2], 0), dazu = [x.szenen.length && `Bilder ${tausend(bild)}, Stimme ${tausend(stimme)}`, x.extra && `Nachkäufe ${tausend(x.extra)}`, x.fehlt && `${x.fehlt} Teile noch ohne Preis`].filter(Boolean).join(', '); if (dazu) li.append(neu('p', dazu, 'leise')); ul.append(li);
    }
    return [...teile, neu('p', da.length ? `Im Schnitt ${tausend(da.reduce((s, x) => s + x.gemessen, 0) / da.length)} Credits, gemessen an ${folgen(da.length)}.` : 'Noch keine Messung.', 'leise'), ul];
  }
  function budget() {
    const g = ctx.grenze(), box = neu('form', null, 'kasten'), w = ctx.warum(), sagt = (n, t) => (n ? `${t} ${tausend(n)}` : `${t} aus`); box.append(neu('h3', 'Budgetgrenze'), neu('p', `${sagt(g.folge, 'Pro Folge höchstens')}, ${sagt(g.reserve, 'Reserve')}.`));
    if (!z.budget) { box.append(neu('p', 'Würde eine Folge die Grenze überschreiten, stoppt sie vor dem ersten bezahlten Schritt und fragt dich.', 'leise'), reihe(knopf('Grenze ändern', () => { z.budget = true; zeichne(); }))); return box; }
    const f = eingabe('number', g.folge, { min: 0, max: 200000, step: 100, inputMode: 'numeric' }), r = eingabe('number', g.reserve, { min: 0, max: 200000, step: 100, inputMode: 'numeric' }), m = neu('p', '', 'rot'), ja = neu('button', 'Speichern', 'haupt'); m.setAttribute('role', 'status'); ja.disabled = !!w; box.noValidate = true;
    box.onsubmit = async e => {
      e.preventDefault(); const n = { folge: Number(f.value), reserve: Number(r.value) }, k = ctx.konto(), gut = x => Number.isInteger(x) && (x === 0 || x >= 1000 && x <= 200000);
      if (!f.value || !r.value || !gut(n.folge) || !gut(n.reserve)) { m.textContent = 'Bitte 0 oder eine ganze Zahl von 1000 bis 200000.'; return; } if (n.folge === g.folge && n.reserve === g.reserve) { m.textContent = 'Nichts geändert.'; return; }
      const heute = tag(new Date()), stopp = n.folge ? ctx.plan().filter(x => !x.gestrichen && x.datum >= heute && x.credits > n.folge && !(ctx.berichte()[x.id]?.gemessen > 0)) : [];
      if (await ctx.sende({ budget: n }, 'Budgetgrenze ändern?', [`${sagt(n.folge, 'Pro Folge höchstens')}, ${sagt(n.reserve, 'Reserve')}.`, stopp.length && `Nach heutigem Plan würden ${folgen(stopp.length)} anhalten, zuerst ${stopp[0].label}.`, k && n.reserve > k.rest && 'Deine Reserve ist höher als der jetzige Rest. Bis zur Erneuerung würde jede Folge anhalten.', 'Gilt ab der nächsten Produktion.'].filter(Boolean).join('\n'))) { z.budget = false; zeichne(); }
    };
    box.append(reihe(feld('Pro Folge (0 = aus)', f), feld('Reserve (0 = aus)', r)), m, reihe(ja, knopf('Abbrechen', () => { z.budget = false; zeichne(); })), ...(w ? [neu('p', w, 'leise')] : [])); return box;
  }
  function youtube() {
    const y = ctx.zahlen(), alt = !y || Date.now() - Date.parse(y.zeit) >= STUNDE, box = neu('div', null, 'kasten'); box.append(neu('h3', 'YouTube-Zahlen'));
    if (y) {
      const heute = tag(new Date()), ul = neu('ul', null, 'zahlen'); for (const f of ctx.plan().filter(f => !f.gestrichen && f.datum < heute || videoVon(f, y.zeilen)).reverse()) { const v = videoVon(f, y.zeilen), li = neu('li'); li.append(neu('strong', f.label)); if (v) li.append(neu('span', `${tausend(v.views || 0)} ${v.views === 1 ? 'Aufruf' : 'Aufrufe'}, ${Math.round(v.average_view_percentage || 0)} % angesehen`), neu('span', `${tausend(v.estimated_minutes_watched || 0)} Minuten, ${v.likes || 0} Likes, ${v.comments || 0} Kommentare, Abos +${v.subscribers_gained || 0}`, 'leise')); else li.append(neu('span', f.datum < datenAb(heute) ? 'Keine Aufrufe in den letzten 30 Tagen' : 'Noch keine Zahlen', 'leise')); ul.append(li); }
      box.append(ul, neu('p', `Stand ${datum(tag(new Date(y.zeit)))} ${uhr(new Date(y.zeit))}. Gezählt werden die letzten 30 Tage. YouTube liefert neue Zahlen ein bis zwei Tage verspätet.`, 'leise'));
    }
    if (z.m) { const m = neu('p', z.m, 'rot'); m.setAttribute('role', 'status'); box.append(m, reihe(knopf('Nochmals laden', lade))); } else if (z.laedt) box.append(neu('p', 'Wird geladen …', 'leise')); else if (alt && ctx.mcp()) queueMicrotask(lade); else if (!y) box.append(neu('p', 'Hier nicht verfügbar.', 'leise')); return box;
  }
  function zeichne() { wurzel.replaceChildren(...gestoppt(), ...reichweite(), ...proFolge(), budget(), youtube(), ...ctx.stand()); }
  return { zeige: zeichne, ruhig: () => !z.budget };
}
