// Arbeitsplatz Autor: Thema, Stelle und Wünsche vor der Produktion; Skript neu schreiben lassen, solange nichts bezahlt ist.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { pruefePlan, produktion, istSpezial } from './plan.js';
import { tag } from './logik.js';

const TON = ['Wie immer: ruhig und andächtig', 'Tröstlich', 'Ermutigend', 'Nachdenklich', 'Erzählend, wie eine Geschichte'], LANG = ['Wie immer, 8 bis 12 Minuten', 'Eher kurz, rund 8 Minuten', 'Eher lang, rund 12 Minuten'];
const wahl = (l, w) => { const s = neu('select'); l.forEach((t, i) => s.append(Object.assign(neu('option', t), { value: i ? t : '' }))); s.value = l.includes(w) ? w : ''; return s; };

/** ctx: plan(), pakete, sende(), warum(), weiter(), stopp(), stand() */
export function erstelleAutor(wurzel, ctx) {
  const z = { id: '', m: '', p: {} };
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
  function zeige() {
    z.schmutz = false;
    const heute = tag(new Date()), l = ctx.plan().filter(f => !f.gestrichen && produktion(f) > heute).slice(0, 12), f = l.find(x => x.id === z.id) || l[0], teile = [neu('h2', 'Themen und Wünsche'), ...skripte()];
    if (f) {
      const form = neu('form', null, 'kasten'), s = neu('select'); form.append(neu('h3', 'Kommende Folgen')); for (const x of l) s.append(Object.assign(neu('option', `${x.label}, ${x.datum.slice(8)}.${x.datum.slice(5, 7)}.: ${x.titel}`), { value: x.id })); s.value = f.id; s.onchange = () => { z.id = s.value; z.m = ''; zeige(); };
      const titel = eingabe('text', f.titel, { maxLength: 80 }), stelle = eingabe('text', f.stelle || '', { maxLength: 60 }), ton = wahl(TON, f.wunsch?.ton), lang = wahl(LANG, f.wunsch?.laenge), ged = eingabe('textarea', f.wunsch?.gedanke || '', { rows: 3, maxLength: 400, placeholder: 'Zum Beispiel: Gott lässt niemanden allein' });
      form.onsubmit = async e => {
        e.preventDefault(); const a = { id: f.id }, wunsch = Object.fromEntries([['ton', ton.value], ['laenge', lang.value], ['gedanke', ged.value.trim()]].filter(x => x[1]));
        if (titel.value.trim() !== f.titel) a.titel = titel.value.trim(); if (stelle.value.trim() !== (f.stelle || '')) a.stelle = stelle.value.trim(); if (JSON.stringify(wunsch) !== JSON.stringify(f.wunsch || {})) a.wunsch = wunsch;
        const fehler = Object.keys(a).length < 2 ? 'Nichts geändert.' : 'titel' in a && !a.titel ? 'Der Titel fehlt.' : !stelle.value.trim() && !istSpezial(f) ? 'Die Bibelstelle fehlt.' : /[ß@<>]/.test(titel.value + stelle.value) ? 'Titel und Stelle bitte ohne ß, @, < und >.' : pruefePlan(ctx.plan(), [a], heute).fehler.join('. '); if (fehler) { z.m = fehler; m.textContent = fehler; return; }
        const text = [a.titel && `Titel: ${a.titel}`, a.stelle && `Stelle: ${a.stelle}. Prüfe, ob sie zur Reihenfolge passt.`, a.wunsch && `Wünsche: ${Object.values(wunsch).join('; ') || 'keine mehr'}`].filter(Boolean).join('\n'); if (await ctx.sende({ aenderungen: [a] }, `${f.label} ändern?`, text)) { z.m = ''; zeige(); }
      };
      const ja = neu('button', 'Übernehmen', 'haupt'), w = ctx.warum(); ja.disabled = !!w; const m = neu('p', z.m, 'rot'); m.setAttribute('role', 'status');
      form.append(feld('Folge', s), feld('Titel', titel), feld('Bibelstelle', stelle), reihe(feld('Ton', ton), feld('Länge', lang)), feld('Gedanke, der vorkommen soll', ged), m, reihe(ja), ...(w ? [neu('p', w, 'leise')] : [])); teile.push(form);
    }
    teile.push(ctx.stopp('skript'), ...ctx.stand()); wurzel.replaceChildren(...teile);
  }
  return { zeige, ruhig: () => !z.schmutz && !(document.activeElement?.matches('input,textarea,select') && wurzel.contains(document.activeElement)) };
}
