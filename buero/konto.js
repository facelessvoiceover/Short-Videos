// Rechnungen des Buchhalters: Budgetgrenze, Kosten pro Folge, Vorschau. Kein DOM, kein Netz.
// Die Budgetgrenze steht gleich in northloom/nl.py (budget_grund); budget_beispiele.json prüft beide.
import { produktion } from './plan.js';
import { tag } from './logik.js';

export const START = { folge: 11000, reserve: 10000 };          // 0 = aus
export const tausend = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "'");

export function budgetGrund({ gesamt, offen, rest }, b) {
  if (b.folge && gesamt > b.folge) return `Die Folge kostet rund ${tausend(gesamt)} Credits, deine Grenze pro Folge ist ${tausend(b.folge)}.`;
  if (b.reserve && offen && rest - offen < b.reserve) return `Danach blieben ${tausend(rest - offen)} Credits, deine Reserve ist ${tausend(b.reserve)}.`;
  return '';
}
/** Eine Zeile pro Folge mit Bericht. Nachkäufe aus dem Studio zählen dazu; sind sie übernommen, stecken sie schon im Bericht. */
export function kosten(plan, berichte, kaeufe, uebernommen) {
  return plan.filter(f => berichte[f.id]).map(f => {
    const b = berichte[f.id], extra = kaeufe.filter(k => k.folge === f.id && k.zustand !== 'fehler' && (k.ablage || !(k.nr && uebernommen(k.nr)))).reduce((s, k) => s + (+k.preis || 0), 0), da = Number.isFinite(b.gemessen) && b.gemessen > 0;
    return { id: f.id, label: f.label, titel: f.titel, plan: +b.plan || f.credits || 0, gemessen: da ? b.gemessen + extra : null, extra, fehlt: b.fehlt || 0, szenen: b.szenen || [], summe: (da ? b.gemessen : +b.plan || 0) + extra };
  });
}
/** Wie weit reichen die Credits? Gerechnet wird am Produktionstag. Am Tag der Erneuerung zählt noch der alte Rest, wie im täglichen Bericht. */
export function vorschau({ plan, bezahlt, rest, limit, reset, reserve = 0, jetzt = new Date() }) {
  const heute = tag(jetzt), neu = reset ? tag(new Date(reset)) : '9999', [j, m] = heute.split('-').map(Number), ende = new Date(Date.UTC(j, m, 0)).toISOString().slice(0, 10);
  const l = plan.filter(f => !f.gestrichen && !bezahlt(f.id) && produktion(f) >= heute).map(f => ({ ...f, prod: produktion(f) })).sort((a, b) => (a.prod < b.prod ? -1 : 1));
  const bis = d => { const vor = l.filter(f => f.prod <= d && f.prod <= neu), nach = l.filter(f => f.prod <= d && f.prod > neu), s = x => x.reduce((a, f) => a + (f.credits || 0), 0); return { tag: d, n: vor.length + nach.length, kosten: s(vor) + s(nach), rest: d > neu ? limit - s(nach) : rest - s(vor) }; };
  let r = rest - reserve, gedeckt = 0, luecke = null; for (const f of l.filter(f => f.prod <= neu)) { if (r < (f.credits || 0)) { luecke = f; break; } r -= f.credits || 0; gedeckt++; }
  return { gedeckt, luecke, letzte: gedeckt ? l[gedeckt - 1] : null, erneuerung: reset ? { ...bis(neu), tag: neu } : null, monatsende: bis(ende) };
}

// ---- OpenArt: bewegte Clips der Folge und Zeichentrick-Short
export const OPENART = { clips: 1350, short: 800, ueblich: 700 + 600 };      // Grenzen vom Besitzer (29. und 30.12.2026), üblich: 14 Clips und ein Short
export const openartKosten = (plan, berichte) => plan.filter(f => berichte[f.id]).map(f => { const o = berichte[f.id].openart || {}, clips = +o.clips || 0, short = +o.short || 0, extra = +o.zusatz || 0; return { id: f.id, label: f.label, clips, short, extra, summe: clips + short + extra }; });
/** Für wie viele Folgen reicht das Guthaben? Gemessen wird nur an Folgen, die beides haben. */
export function openartReicht(rest, k) { const voll = k.filter(x => x.clips && x.short), je = voll.length ? voll.reduce((s, x) => s + x.clips + x.short, 0) / voll.length : OPENART.ueblich; return { je, folgen: Math.max(0, Math.floor(rest / je)), gemessen: voll.length > 0 }; }
