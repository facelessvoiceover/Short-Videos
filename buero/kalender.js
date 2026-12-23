// Arbeitsplatz Planer: Monatskalender. Änderungen werden gesammelt und als ein Auftrag an den Ausführer geschickt.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { wende, pruefePlan, pausiere, naechsteSpezial, produktion, vorlaufVon, zeitVon, istSpezial } from './plan.js';
import { tag } from './logik.js';

const kurz = d => new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'numeric' }).format(new Date(d));
const tausend = n => String(n).replace(/\B(?=(\d{3})+$)/g, "'");

/** ctx: plan() gültiger Plan, erledigt(id), rest() Credits oder null, sende(inhalt, titel, text), warum() Grund für gesperrtes Senden */
export function erstelleKalender(wurzel, ctx) {
  const z = { monat: tag(new Date()).slice(0, 7), entwurf: [], offen: null, art: '', meldung: '' };
  const heute = () => tag(new Date());
  const merke = a => { const id = a.neu?.id || a.id, i = z.entwurf.findIndex(x => (x.neu?.id || x.id) === id); if (i < 0) return [...z.entwurf, a]; const l = [...z.entwurf], alt = l[i]; l[i] = alt.neu ? { neu: { ...alt.neu, ...a } } : { ...alt, ...a }; return l; };
  const istFest = f => !ctx.verpasst?.(f) && (ctx.erledigt(f.id) || (!f.gestrichen && produktion(f) <= heute()));
  /** Ein offenes Formular weiss vielleicht noch nicht, dass die Folge inzwischen läuft oder hochgeladen ist. */
  const pruefeJetzt = liste => { const p = pruefePlan(ctx.plan(), liste, heute()), da = ctx.plan().filter(f => liste.some(a => a.id === f.id) && istFest(f)); return { ...p, fehler: [...da.map(f => `${f.label} ist schon in Produktion oder hochgeladen. Verwirf die Änderung.`), ...p.fehler] }; };
  function uebernimm(liste) { const p = pruefeJetzt(liste); if (p.fehler.length) return p.fehler.join('. '); z.entwurf = liste; z.meldung = p.warnungen.join(' '); z.offen = null; z.art = ''; zeichne(); return ''; }
  function monat(plan) {
    const [j, m] = z.monat.split('-').map(Number), erst = (new Date(Date.UTC(j, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(j, m, 0)).getUTCDate(), g = neu('div', null, 'monat');
    for (const t of ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']) g.append(neu('span', t, 'leise')); for (let i = 0; i < erst; i++) g.append(neu('span'));
    for (let t = 1; t <= n; t++) {
      const d = `${z.monat}-${String(t).padStart(2, '0')}`, f = plan.find(x => x.datum === d && !x.gestrichen), b = knopf(String(t), () => { z.offen = f?.id || null; z.art = f ? 'folge' : 'neu'; z.tag = d; zeichne(); });
      if (f) { b.dataset.art = istSpezial(f) ? 'spezial' : 'folge'; if (ctx.erledigt(f.id)) b.dataset.fertig = ''; if (z.entwurf.some(a => (a.neu?.id || a.id) === f.id)) b.dataset.neu = ''; }
      if (d === heute()) b.dataset.heute = ''; if (!f && d <= heute()) b.disabled = true; b.setAttribute('aria-label', `${kurz(d)}: ${f ? `${f.label}, ${f.titel}` : 'frei'}`); g.append(b);
    }
    const schieb = s => () => { z.monat = new Date(Date.UTC(j, m - 1 + s, 1)).toISOString().slice(0, 7); zeichne(); };
    const kopf = reihe(knopf('‹', schieb(-1)), neu('h3', new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(j, m - 1, 1)))), knopf('›', schieb(1))); kopf.className = 'monatskopf'; kopf.firstChild.setAttribute('aria-label', 'Voriger Monat'); kopf.lastChild.setAttribute('aria-label', 'Nächster Monat');
    return [kopf, g];
  }
  function folge(f) {
    const box = neu('form', null, 'kasten'), zu = knopf('Schliessen', () => { z.offen = null; z.art = ''; zeichne(); }), fest = istFest(ctx.plan().find(x => x.id === f.id) || f);
    box.append(neu('h3', `${f.label}: ${f.titel}`), neu('p', `${kurz(f.datum)} um ${zeitVon(f)}, ${f.stelle || 'ohne feste Stelle'}, rund ${tausend(f.credits)} Credits`, 'leise'));
    if (fest) { box.append(neu('p', 'Schon in Produktion oder hochgeladen. Den Termin änderst du beim Publisher.'), reihe(zu)); return box; }
    const datum = eingabe('date', f.datum), zeit = eingabe('time', zeitVon(f)), vor = eingabe('number', vorlaufVon(f), { min: 0, max: 7 }), fehler = neu('p', '', 'rot'), hin = neu('p', '', 'leise');
    const a = () => ({ id: f.id, ...(datum.value !== f.datum && { datum: datum.value }), ...(zeit.value !== zeitVon(f) && { uhrzeit: zeit.value }), ...(+vor.value !== vorlaufVon(f) && { vorlauf: +vor.value }) });
    const pruefe = () => { if (!datum.value || !zeit.value) { hin.textContent = ''; return; } hin.textContent = `Wird am ${kurz(produktion({ datum: datum.value, uhrzeit: zeit.value, vorlauf: +vor.value }))} produziert.${zeit.value < '14:00' ? ' Vor 14:00 immer mindestens am Vortag.' : ''}`; };
    box.oninput = pruefe; box.onsubmit = e => { e.preventDefault(); const x = a(); if (Object.keys(x).length < 2) { fehler.textContent = 'Nichts geändert.'; return; } fehler.textContent = uebernimm(merke(x)); };
    const ja = neu('button', 'Vormerken', 'haupt');
    box.append(reihe(feld('Datum', datum), feld('Uhrzeit', zeit), feld('Tage vorher produzieren', vor)), hin, fehler, reihe(ja, knopf('Folge streichen', () => { fehler.textContent = uebernimm(z.entwurf.some(x => x.neu?.id === f.id) ? z.entwurf.filter(x => x.neu?.id !== f.id) : merke({ id: f.id, gestrichen: true })); }), zu)); pruefe(); return box;
  }
  function neueFolge() {
    const box = neu('form', null, 'kasten'), datum = eingabe('date', z.tag), titel = eingabe('text', '', { maxLength: 70, required: true }), stelle = eingabe('text', '', { placeholder: 'z. B. Psalm 23' }), bot = eingabe('text', ''), fehler = neu('p', '', 'rot'), rest = ctx.rest();
    box.onsubmit = e => { e.preventDefault(); fehler.textContent = uebernimm(merke({ neu: { id: naechsteSpezial(wende(ctx.plan(), z.entwurf)), datum: datum.value, titel: titel.value.trim(), stelle: stelle.value.trim(), botschaft: bot.value.trim() } })); };
    box.append(neu('h3', 'Spezialfolge hinzufügen'), feld('Datum', datum), feld('Titel', titel), feld('Bibelstelle (kann leer bleiben)', stelle), feld('Botschaft in einem Satz', bot),
      neu('p', `Kostet rund 6'100 ElevenLabs-Credits.${rest == null ? ' Der aktuelle Rest ist gerade nicht lesbar.' : ` Übrig sind ${tausend(rest)}, danach reicht es noch für etwa ${Math.max(0, Math.floor((rest - 6100) / 7000))} Folgen.`}`, 'leise'), fehler, reihe(neu('button', 'Vormerken', 'haupt'), knopf('Schliessen', () => { z.art = ''; zeichne(); })));
    return box;
  }
  function pause() {
    const box = neu('form', null, 'kasten'), von = eingabe('date', ''), bis = eingabe('date', ''), fehler = neu('p', '', 'rot');
    box.onsubmit = e => { e.preventDefault(); if (!von.value || !bis.value || bis.value < von.value || von.value <= heute()) { fehler.textContent = 'Bitte einen Zeitraum ab morgen wählen.'; return; } const p = wende(ctx.plan(), z.entwurf), a = pausiere(p, von.value, bis.value, heute()); if (!a.length) { fehler.textContent = 'In diesem Zeitraum liegt keine reguläre Folge.'; return; } let l = z.entwurf; for (const x of a) { const alt = z.entwurf; z.entwurf = l; l = merke(x); z.entwurf = alt; } fehler.textContent = uebernimm(l); };
    box.append(neu('h3', 'Pause einplanen'), reihe(feld('Von', von), feld('Bis', bis)), neu('p', 'Reguläre Folgen rücken auf den nächsten Mi, Sa oder So nach. Spezialfolgen behalten ihr Datum.', 'leise'), fehler, reihe(neu('button', 'Vormerken', 'haupt'), knopf('Schliessen', () => { z.art = ''; zeichne(); })));
    return box;
  }
  const zeile = a => { const alt = ctx.plan().find(f => f.id === (a.neu?.id || a.id)); if (a.neu) return `Neu: ${a.neu.titel} am ${kurz(a.neu.datum)}`; return `${alt?.label}: ${a.gestrichen ? 'gestrichen' : [a.datum && `${kurz(alt.datum)} → ${kurz(a.datum)}`, a.uhrzeit && `${a.uhrzeit} Uhr`, a.vorlauf != null && `${a.vorlauf} Tage vorher produzieren`].filter(Boolean).join(', ')}`; };
  function zeichne() {
    const plan = wende(ctx.plan(), z.entwurf), f = plan.find(x => x.id === z.offen), w = ctx.warum(), l = z.entwurf, teile = [neu('h2', 'Folgenplan'), ...monat(plan)];
    if (z.art === 'folge' && f) teile.push(folge(f)); else if (z.art === 'neu') teile.push(neueFolge()); else if (z.art === 'pause') teile.push(pause()); else teile.push(neu('p', 'Tag antippen: Folge ändern oder Spezialfolge hinzufügen.', 'leise'), reihe(knopf('Pause einplanen', () => { z.art = 'pause'; zeichne(); })));
    if (z.meldung) teile.push(neu('p', z.meldung, 'rot'));
    if (l.length) { const ul = neu('ul', null, 'entwurf'); for (const a of l.slice(0, 8)) ul.append(neu('li', zeile(a))); if (l.length > 8) ul.append(neu('li', `und ${l.length - 8} weitere`, 'leise'));
      teile.push(neu('h3', `Vorgemerkt (${l.length})`), ul, reihe(knopf('Plan übernehmen', async () => { const p = pruefeJetzt(z.entwurf); if (p.fehler.length) { z.meldung = p.fehler.join('. '); return zeichne(); } if (await ctx.sende({ aenderungen: z.entwurf }, 'Plan übernehmen?', [...z.entwurf.slice(0, 8).map(zeile), ...(l.length > 8 ? [`und ${l.length - 8} weitere`] : []), ...p.warnungen].join('\n'))) { z.entwurf = []; z.meldung = ''; } zeichne(); }, { haupt: true, warum: w }), knopf('Verwerfen', () => { z.entwurf = []; z.meldung = ''; zeichne(); }))); if (w) teile.push(neu('p', w, 'leise')); }
    teile.push(...ctx.stand()); wurzel.replaceChildren(...teile);
  }
  return { zeige: zeichne, ruhig: () => !z.art };
}
