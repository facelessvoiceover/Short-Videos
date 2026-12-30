// Arbeitsplatz Autor: Ideen für ungeplante Videos sammeln, Skripte der Folgen lesen, ein wartendes Skript neu schreiben lassen.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { produktion } from './plan.js';
import { tag } from './logik.js';

const TON = ['Wie immer: ruhig und andächtig', 'Tröstlich', 'Ermutigend', 'Nachdenklich', 'Erzählend, wie eine Geschichte'], LANG = ['Wie immer, 8 bis 12 Minuten', 'Eher kurz, rund 8 Minuten', 'Eher lang, rund 12 Minuten'];
const wahl = (l, w) => { const s = neu('select'); l.forEach((t, i) => s.append(Object.assign(neu('option', t), { value: i ? t : '' }))); s.value = l.includes(w) ? w : ''; return s; };

/** ctx: gemeinsam plus ideen(), texte() {J1F08: {titel, stelle, szenen, woerter}} */
export function erstelleAutor(wurzel, ctx) {
  const z = { m: '', p: {}, ansicht: 'ideen', offen: '', vor: {} };
  function skripte() {
    return ctx.pakete.liste().filter(p => p.stand === 'skript').map(p => {
      const box = neu('div', null, 'kasten'), d = z.p[p.asset]; box.append(neu('h3', `${p.id}: Skript wartet auf dich`));
      if (!d) { ctx.pakete.hole(p.id).then(x => { z.p[p.asset] = x; zeige(); }).catch(() => { z.p[p.asset] = { fehler: true }; zeige(); }); box.append(neu('p', 'Wird geladen …', 'leise')); return box; }
      if (d.fehler) return box.append(neu('p', 'Zusammenfassung nicht lesbar.', 'rot'), reihe(knopf('Nochmals laden', () => { delete z.p[p.asset]; zeige(); }))), box;
      const ol = neu('ol'); for (const k of Object.keys(d.kapitel).sort()) ol.append(neu('li', d.kapitel[k])); box.append(neu('p', `«${d.titel}», ${d.stelle}. ${d.woerter} Wörter, etwa ${Math.round(d.woerter / 130 + 1.5)} Minuten.`), ol);
      const was = neu('select'); was.append(Object.assign(neu('option', 'Ganzes Skript'), { value: '' })); for (const k of Object.keys(d.kapitel).sort()) was.append(Object.assign(neu('option', `Nur Szene ${+k}: ${d.kapitel[k]}`), { value: k }));
      const w = eingabe('textarea', '', { rows: 3, maxLength: 400, placeholder: 'Zum Beispiel: mehr Trost, weniger Hintergrundwissen' });
      box.append(ctx.weiter(p.id, 'skript') || neu('p', 'Ist schon unterwegs.', 'leise'), feld('Neu schreiben lassen', was), feld('Dein Wunsch', w), reihe(knopf('Neu schreiben', () => { if (w.value.trim().length < 5) { z.m = 'Bitte einen Wunsch angeben.'; return zeige(); } ctx.neuSchreiben(p.id, { szene: was.value, wunsch: w.value.trim() }); }, { warum: ctx.weiterWarum(p.id) })), neu('p', 'Danach wartet das Skript nochmals auf dich. Kostet keine ElevenLabs-Credits.', 'leise')); return box;
    });
  }
  wurzel.addEventListener('input', () => { z.schmutz = true; });      // Eingaben nie durch eine Meldung überschreiben
  /** Ideen warten, bis der Besitzer sich an einem Sonntag meldet (Entscheid 30.12.2026). Nichts wird von selbst eingeplant. */
  function ideen() {
    const l = [...ctx.ideen()].sort((a, b) => (a.zeit < b.zeit ? 1 : -1)), form = neu('form', null, 'kasten'), v = z.vor, t = eingabe('text', v.titel || '', { maxLength: 80, placeholder: 'Zum Beispiel: Der verlorene Sohn' }), s = eingabe('text', v.stelle || '', { maxLength: 60, placeholder: 'Zum Beispiel: Lukas 15,11–32' }), ton = wahl(TON, v.ton), lang = wahl(LANG, v.laenge), g = eingabe('textarea', v.gedanke || '', { rows: 3, maxLength: 400, placeholder: 'Zum Beispiel: Gott lässt niemanden allein' }), m = neu('p', z.m, 'rot'), ja = neu('button', 'Idee speichern', 'haupt'); m.setAttribute('role', 'status'); ja.disabled = !ctx.db();
    form.oninput = () => { z.vor = { titel: t.value, stelle: s.value, ton: ton.value, laenge: lang.value, gedanke: g.value }; };
    form.onsubmit = async e => {
      e.preventDefault(); const d = Object.fromEntries([['titel', t.value.trim()], ['stelle', s.value.trim()], ['ton', ton.value], ['laenge', lang.value], ['gedanke', g.value.trim()]].filter(x => x[1])); if (!d.titel && !d.stelle) { m.textContent = 'Bitte ein Thema oder eine Bibelstelle angeben.'; return; } if (/[ß@<>]/.test(Object.values(d).join(' '))) { m.textContent = 'Bitte ohne ß, @, < und >.'; return; }
      ja.disabled = true; try { await ctx.db().doc(`ideen/${Date.now()}`).set({ ...d, zeit: new Date().toISOString() }); z.vor = {}; z.m = ''; zeige(); } catch { m.textContent = 'Nicht gespeichert. Bitte nochmals.'; ja.disabled = false; }
    };
    form.append(neu('h3', 'Neue Idee'), feld('Thema', t), feld('Bibelstelle', s), reihe(feld('Ton', ton), feld('Länge', lang)), feld('Gedanke, der vorkommen soll', g), m, reihe(ja), neu('p', 'Die Idee bleibt hier liegen. Schreib Claude an einem Sonntag, dann entsteht daraus nach einem kurzen Interview ein Video.', 'leise'));
    const ul = neu('ul', null, 'zahlen'); for (const x of l) { const li = neu('li'), dazu = [x.titel && x.stelle, x.ton, x.laenge, x.gedanke].filter(Boolean).join('. '); li.append(neu('strong', x.titel || x.stelle), ...(dazu ? [neu('span', dazu, 'leise')] : []), reihe(knopf('Löschen', async () => { if (await ctx.frage({ titel: 'Idee löschen?', text: `«${x.titel || x.stelle}» wird endgültig gelöscht.`, ja: 'Löschen' })) ctx.db().doc(`ideen/${x.id}`).delete().catch(() => { z.m = 'Nicht gelöscht. Bitte nochmals.'; zeige(); }); }))); ul.append(li); }
    return [neu('p', 'Für Videos, die nicht im Plan stehen. Die geplanten Folgen schreibt der Autor von selbst.', 'leise'), form, neu('h3', 'Gesammelte Ideen'), l.length ? ul : neu('p', 'Noch keine.', 'leise')];
  }
  function lesen() {
    const heute = tag(new Date()), T = ctx.texte(), p = ctx.plan().filter(f => !f.gestrichen), kommt = p.filter(f => f.datum >= heute).slice(0, 10), war = p.filter(f => f.datum < heute && T[f.id]).reverse(), ds = d => `${+d.slice(8)}.${+d.slice(5, 7)}.`;
    const zeile = f => {
      const li = neu('li'), d = T[f.id], b = knopf('', () => { z.offen = z.offen === f.id ? '' : f.id; zeige(); }); b.append(neu('strong', `${f.label}: ${f.titel}`), neu('span', d ? `${ds(f.datum)}, ${d.stelle || f.stelle || ''}. ${d.woerter} Wörter` : `${ds(f.datum)}, ${f.stelle || ''}. Skript entsteht am ${ds(produktion(f))}`, 'leise')); b.disabled = !d; if (d) b.setAttribute('aria-expanded', z.offen === f.id); li.append(b);
      if (d && z.offen === f.id) { const box = neu('div', null, 'skript'); let sz = []; try { sz = JSON.parse(d.szenen); } catch { box.append(neu('p', 'Skript nicht lesbar.', 'rot')); } for (const [k, n, teile] of sz) { box.append(neu('h3', `${+k}. ${n || 'Szene'}`)); for (const [wer, text] of teile) box.append(neu('p', text, wer === 'vers' ? 'zitat' : '')); } li.append(box); } return li;
    };
    const liste = l => { const ul = neu('ul', null, 'videos'); ul.append(...l.map(zeile)); return ul; }; return [neu('h3', 'Geplante Folgen'), kommt.length ? liste(kommt) : neu('p', 'Keine geplant.', 'leise'), ...(war.length ? [neu('h3', 'Erschienene Folgen'), liste(war)] : [])];
  }
  function zeige() {
    z.schmutz = false; const w = skripte(); wurzel.replaceChildren(neu('h2', 'Themen und Skripte'), ...w, reihe(...[['ideen', 'Themen und Wünsche'], ['lesen', 'Skripte']].map(([k, n]) => { const b = knopf(n, () => { z.ansicht = k; zeige(); }); b.setAttribute('aria-pressed', z.ansicht === k); return b; })), ...(z.ansicht === 'ideen' ? ideen() : lesen()), ctx.stopp('skript'));
  }
  return { zeige, vorbereiten(t) { z.ansicht = 'ideen'; z.vor = { ...t }; z.m = ''; zeige(); }, ruhig: () => !z.schmutz && !(document.activeElement?.matches('input,textarea,select') && wurzel.contains(document.activeElement)) };
}
