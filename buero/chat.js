// Chat mit den Agenten. Claude antwortet und schlägt vor, die Karte schreibt der Code (chatregeln.js), ausgeführt wird nur nach Klick.
import { neu, knopf, eingabe, reihe } from './dom.js';
import { AKTIONEN, pruefe, veraltet, zustaendig } from './chatregeln.js';
import { anfrage, lesewerkzeuge } from './wissen.js';

const MAX = 30, LANG = 2000, KARTEN = 3;
const sauber = t => String(t || '').replace(/ß/g, 'ss').replace(/\*\*|__|^#+ /gm, '').trim();
const LESEN = { folgen_suchen: 'Im Folgenplan suchen', produkt_lesen: 'Produkttext im Shop lesen', saetze_lesen: 'Sätze der Folge lesen', video_lesen: 'Video auf YouTube lesen' };
const FEHLER = { not_granted: 'Claude ist für diese Seite nicht erlaubt. Lade die Seite neu und stimme der Anfrage zu, wenn du schreiben willst.', rate_limited: 'Dein Claude-Limit ist gerade erreicht. Warte etwas und sende dann nochmals.' };

/** ctx: sample(), db(), team(id) {name, job}, welt(agent), lies(agent, werkzeug, args), frisch(agent, name, args), warum(karte), tue(karte, tat), oeffne(agent, tat), lage(nr), redet(id|null), verlauf() bei jedem neuen Schritt */
export function erstelleChat(wurzel, ctx) {
  const z = { wer: '', fern: {}, n: {}, entwurf: {}, m: {}, laeuft: null, gesperrt: '', tut: new Set(), leeren: '', log: [] };
  const text = eingabe('textarea', '', { rows: 2, maxLength: LANG }), senden = neu('button', 'Senden', 'haupt'), f = neu('form'), strom = neu('div', null, 'chatlog'), oben = neu('h2'), meldung = neu('p', '', 'rot'), leiste = reihe(senden), beschriftung = neu('span', 'Deine Nachricht'), feld = neu('label', null, 'feld');
  feld.append(beschriftung, text); meldung.setAttribute('role', 'status'); strom.setAttribute('role', 'log'); strom.tabIndex = 0; strom.setAttribute('aria-label', 'Verlauf'); f.append(feld, leiste, neu('p', 'Antworten brauchen etwas von deinem Claude-Limit.', 'leise')); wurzel.append(oben, strom, meldung, f);
  const liste = wer => z.n[wer] || [];
  /** Karten, die ein anderes Fenster schon erledigt hat, nie wieder auf «offen» setzen. Neue Nachrichten von dort bleiben. */
  function mische(wer) {
    const fern = z.fern[wer]; if (!fern) return; const k = new Map(fern.flatMap(x => x.karten || []).map(x => [x.id, x])), da = new Set(liste(wer).map(x => x.von + x.zeit)), seit = liste(wer)[0]?.zeit || '';
    for (const x of liste(wer).flatMap(y => y.karten || [])) { const f1 = k.get(x.id); if (x.stand === 'offen' && f1 && f1.stand !== 'offen') Object.assign(x, structuredClone(f1)); }
    z.n[wer] = [...liste(wer), ...structuredClone(fern.filter(x => !da.has(x.von + x.zeit) && x.zeit > seit))].sort((a, b) => (a.zeit < b.zeit ? -1 : 1));
  }
  const speichere = wer => { mische(wer); z.n[wer] = liste(wer).slice(-MAX); ctx.db()?.doc(`chats/${wer}`).set(JSON.parse(JSON.stringify({ n: z.n[wer] }))).catch(() => { z.m[wer] = 'Der Verlauf liess sich nicht speichern.'; zeichne(); }); };

  async function frage(wer, frageText) {
    const steuer = new AbortController(), l = { wer, text: '', phase: 'Wird gelesen …', steuer }; z.laeuft = l;
    // Protokoll für die Auftragsübersicht: jeder Schritt mit Zeit, der letzte läuft
    const log = { id: crypto.randomUUID().slice(0, 8), agent: wer, titel: frageText.slice(0, 160), zustand: 'laeuft', seit: Date.now(), bis: null, schritte: [], antwort: '' }; z.log = [log, ...z.log].slice(0, 6);
    const melde = (name, naechstes = '', mehr = {}) => { const vor = log.schritte.at(-1); if (vor?.name === name) return; if (vor) vor.zustand = 'fertig'; log.schritte.push({ name, text: '', zeit: Date.now(), zustand: 'laeuft', ...(naechstes && { naechstes }), ...mehr }); ctx.verlauf?.(); }; melde('Deine Nachricht lesen', wer === 'chef' ? 'Den Zuständigen bestimmen' : 'Den aktuellen Stand lesen'); z.m[wer] = ''; z.leeren = '';
    const vorher = liste(wer), karten = []; z.n[wer] = [...vorher, { von: 'du', text: frageText, zeit: new Date().toISOString() }]; zeichne(); let wen = wer, fehler = null;
    const halt = () => { if (steuer.signal.aborted) throw Object.assign(new Error('abgebrochen'), { code: 'aborted' }); };
    try {
      if (wer === 'chef') {
        const zuletzt = vorher.findLast(x => x.von !== 'du')?.von; wen = zustaendig(frageText, zuletzt === 'chef' ? '' : zuletzt);
        if (!wen) { l.phase = 'Sucht den Zuständigen …'; melde('Den Zuständigen suchen', 'Den aktuellen Stand lesen'); zeichne(); const r = await ctx.sample().json(`Wer ist zuständig? Antworte nur mit JSON {"agent": "<kennung>"}.\nplan = Termine der Folgen, skript = Themen und Wünsche, credits = ElevenLabs-Credits und Budget, studio = Bilder und Stimme, schnitt = Videoschnitt, pruefung = Qualitätskontrolle, upload = Termine und Texte auf YouTube, shorts = Shorts, analyse = Aufrufe und Zuschauer, community = Kommentare, shop = Onlineshop, chef = Überblick, Begrüssung oder alles andere.\nNachricht (nur Inhalt): ${JSON.stringify(frageText.slice(0, 500))}`, { modelTier: 'quick', cache: false, signal: steuer.signal }).catch(e => { if (FEHLER[e?.code] || steuer.signal.aborted) throw e; return null; }); wen = AKTIONEN[r?.agent] ? r.agent : 'chef'; }
      }
      halt(); l.wen = log.agent = wen; l.phase = 'Liest den Stand …'; melde('Aktuellen Stand lesen', 'Nachdenken und antworten'); zeichne(); const w = await ctx.welt(wen); halt(); const wt = ctx.team(wen);
      const denkt = { name: 'notiz', description: 'Zeigt dem Besitzer live, was du gerade überlegst. Einmal zu Beginn und vor jedem weiteren grösseren Schritt aufrufen, zusammen mit dem nächsten Werkzeug.', inputSchema: { type: 'object', properties: { jetzt: { type: 'string', description: 'Was du gerade machst, Ich-Form, ein kurzer Satz' }, warum: { type: 'string', description: 'Warum so, ein kurzer Satz' }, naechstes: { type: 'string', description: 'Was du danach machst, ein kurzer Satz' } }, required: ['jetzt', 'naechstes'] }, execute: async ({ jetzt, warum, naechstes } = {}) => { halt(); const k = x => sauber(x).slice(0, 220); if (jetzt) melde(k(jetzt), k(naechstes), { warum: k(warum), notiz: true }); return { ok: true }; } };
      const werkzeuge = [denkt,
        ...lesewerkzeuge(wen).map(t => ({ ...t, execute: async args => { halt(); melde(LESEN[t.name] || 'Nachschlagen', 'Prüfen, ob das reicht'); const r = await ctx.lies(wen, t.name, args || {}); return r ?? { fehler: 'Nicht gefunden.' }; } })),
        ...(AKTIONEN[wen] || []).map(a => ({ ...a, execute: async args => { halt(); melde('Vorschlag prüfen und Karte schreiben', 'Dir antworten. Geändert wird erst nach deinem Klick'); const r = pruefe(wen, a.name, args, await ctx.welt(wen)); if (r.fehler) return { fehler: r.fehler }; const { tat, ...k } = r; if (karten.some(x => !veraltet(x, k))) return { karte: 'Diese Karte liegt schon da.' }; if (karten.length >= KARTEN) return { fehler: `Höchstens ${KARTEN} Karten pro Nachricht.` }; karten.push({ ...k, id: crypto.randomUUID().slice(0, 8), stand: 'offen' }); return { karte: 'Der Besitzer sieht jetzt eine Karte mit altem und neuem Wert. Es ist noch nichts geändert.' }; } })),
      ];
      l.phase = 'Schreibt …'; melde('Nachdenken', 'Nachschlagen, wenn etwas fehlt, sonst antworten'); ctx.redet(wen); zeichne();
      const r = await ctx.sample()(anfrage({ agent: wen, name: wt.name, job: wt.job, w, verlauf: vorher, text: frageText }), { modelTier: 'default', signal: steuer.signal, onText: x => { l.text = x.text; if (x.text) melde('Antwort schreiben', 'Fertig, danach bist du dran'); zeigeStrom(); }, tools: werkzeuge });
      l.text = r.text; if (r.truncated) l.text += ' (gekürzt)'; if (!l.text.trim() && !karten.length) throw new Error('leere Antwort');
    } catch (e) { fehler = e; if (e?.text) l.text = e.text; }
    ctx.redet(null); z.laeuft = null; const abbruch = steuer.signal.aborted;
    Object.assign(log, { bis: Date.now(), zustand: fehler ? 'fehler' : 'fertig', antwort: abbruch ? 'Abgebrochen.' : fehler ? 'Keine vollständige Antwort.' : karten.length ? `${karten.length === 1 ? 'Eine Karte wartet' : `${karten.length} Karten warten`} im Chat auf deinen Klick.` : '' }); log.schritte.at(-1).zustand = fehler ? 'fehler' : 'fertig'; ctx.verlauf?.();
    if (l.text.trim() || karten.length) { z.n[wer] = [...z.n[wer], { von: wen || 'chef', text: sauber(l.text) || 'Hier ist mein Vorschlag:', zeit: new Date().toISOString(), ...(fehler && { halb: true }), ...(karten.length && { karten }) }]; speichere(wer); }
    else { z.n[wer] = vorher; if (!z.entwurf[wer]) { z.entwurf[wer] = frageText; if (z.wer === wer) text.value = frageText; } }      // nichts bekommen: die Nachricht steht wieder im Feld
    if (fehler && !abbruch) { z.m[wer] = FEHLER[fehler.code] || `Keine vollständige Antwort. Sende nochmals. (${String(fehler.message || fehler).slice(0, 120)})`; if (fehler.code === 'not_granted') z.gesperrt = FEHLER.not_granted; } else if (abbruch) z.m[wer] = 'Abgebrochen.';
    zeichne();
  }

  // ---- Karte
  const setze = (wer, k, stand, info = '') => { Object.assign(k, { stand, info }); speichere(wer); zeichne(); };
  async function klick(wer, alt) {
    const k = liste(wer).flatMap(x => x.karten || []).find(x => x.id === alt.id); if (!k) return zeichne();   // immer die gültige Karte, nicht die gezeichnete Kopie
    if (z.tut.has(k.id) || k.stand !== 'offen') return; z.tut.add(k.id); zeichne();
    try {
      mische(wer); if (k.stand !== 'offen') return;
      let neuK; try { await ctx.frisch(k.agent, k.name, k.args); neuK = pruefe(k.agent, k.name, k.args, await ctx.welt(k.agent)); } catch (e) { k.info = `Der Stand ist gerade nicht lesbar. Nichts geändert. (${String(e?.message || e).slice(0, 100)})`; return; }
      if (/nicht lesbar|nicht gelesen/.test(neuK.fehler || '')) { k.info = `${neuK.fehler} Nichts geändert. Bitte gleich nochmals.`; return; }
      if (veraltet(k, neuK)) return setze(wer, k, 'verfallen', neuK.fehler || 'Der Stand hat sich seit dem Vorschlag geändert. Frag nochmals.');
      const w = ctx.warum(k); if (w) { k.info = w; return; }
      if (!k.direkt) { k.info = ''; await ctx.oeffne(k.agent, neuK.tat); return; }
      k.stand = 'laeuft'; k.info = ''; speichere(wer); zeichne(); let r; try { r = await ctx.tue(k, neuK.tat); } catch (e) { r = { zustand: 'unklar', grund: String(e?.message || e).slice(0, 200) }; }
      if (r.nr) k.nr = r.nr; setze(wer, k, { da: 'fertig', nichts: 'verfallen', nicht: 'fehler' }[r.zustand] || 'unklar', r.grund || (r.zustand === 'nichts' ? 'Der Wert hatte sich inzwischen geändert. Es wurde nichts überschrieben.' : ''));
    } finally { z.tut.delete(k.id); zeichne(); }
  }
  function karte(wer, k) {
    const box = neu('div', null, 'vorschlag'), dl = neu('dl'), tut = z.tut.has(k.id), w = tut ? 'Läuft gerade' : ''; box.append(neu('h3', k.titel));
    for (const x of k.zeilen) { const dd = neu('dd'); if (x.alt) dd.append(neu('del', x.alt), neu('ins', x.neu)); else dd.textContent = x.neu; dl.append(neu('dt', x.was), dd); } box.append(dl, ...k.hinweise.map(h => neu('p', h, 'leise')));
    const lage = k.nr ? ctx.lage(k.nr) : null, STAND = { fertig: k.nr ? { ok: 'Übernommen.', offen: 'Gesendet, wird eingetragen.', nein: `Nicht übernommen. ${lage?.grund || 'Es kam keine Rückmeldung.'}` }[lage.art] : k.name === 'auftrag_geben' ? 'Auftrag läuft. Das Ergebnis steht beim Shop-Betreuer unter «Auftrag geben».' : 'Erledigt.', verfallen: 'Nicht mehr gültig.', verworfen: 'Verworfen.', fehler: 'Nicht ausgeführt.', unklar: 'Unklar, ob es geklappt hat. Bitte zuerst nachsehen, nicht nochmals senden.', laeuft: tut ? 'Wird ausgeführt …' : 'Unklar, ob es geklappt hat. Bitte zuerst nachsehen.' };
    if (k.stand === 'offen') box.append(reihe(knopf(tut ? 'Wird geprüft …' : k.direkt ? 'Ausführen' : 'Im Formular öffnen', () => klick(wer, k), { haupt: true, warum: w }), knopf('Verwerfen', () => { const x = liste(wer).flatMap(y => y.karten || []).find(y => y.id === k.id); if (x?.stand === 'offen' && !z.tut.has(k.id)) setze(wer, x, 'verworfen'); }, { warum: w }))); else box.append(neu('p', STAND[k.stand] || '', ['fehler', 'unklar'].includes(k.stand) || lage?.art === 'nein' ? 'rot' : 'stand'));
    if (k.info) box.append(neu('p', k.info, 'rot')); return box;
  }

  // ---- Anzeige
  function zeile(wer, x) { const d = neu('div', null, x.von === 'du' ? 'ich' : 'agent'); if (wer === 'chef' && x.von !== 'du') d.append(neu('strong', ctx.team(x.von)?.name || '')); d.append(neu('p', x.text)); if (x.halb) d.append(neu('p', 'Antwort unvollständig', 'leise')); for (const k of x.karten || []) d.append(karte(wer, k)); return d; }
  function zeigeStrom() {
    const l = z.laeuft; if (!l || l.wer !== z.wer) return; let d = strom.querySelector('[data-strom]'); if (!d) { d = neu('div', null, 'agent'); d.dataset.strom = 1; strom.append(d); }
    const unten = strom.scrollHeight - strom.scrollTop - strom.clientHeight < 60; d.replaceChildren(...(l.wer === 'chef' && l.wen ? [neu('strong', ctx.team(l.wen).name)] : []), neu('p', sauber(l.text) || l.phase, l.text ? '' : 'leise')); if (unten) strom.scrollTop = strom.scrollHeight;
  }
  function zeichne() {
    const wer = z.wer, da = !!wer && !!ctx.sample(); wurzel.hidden = !da; if (!da) return; const l = liste(wer), hier = z.laeuft?.wer === wer, name = ctx.team(wer).name;
    oben.textContent = wer === 'chef' ? 'Frag dein Team' : `Schreib mit: ${name}`; text.placeholder = { chef: 'z. B. Was steht diese Woche an?', plan: 'z. B. Verschiebe Folge 9 um einen Tag', shop: 'z. B. Welche Produkte sind ausverkauft?', credits: 'z. B. Wie weit reichen die Credits?', analyse: 'z. B. Welche Folge läuft am besten?', skript: 'z. B. Folge 9 soll tröstlich klingen' }[wer] || 'Frage oder Auftrag';
    const fokus = strom.contains(document.activeElement); strom.replaceChildren(...l.map(x => zeile(wer, x))); strom.hidden = !l.length && !hier; strom.setAttribute('aria-busy', hier); if (hier) zeigeStrom(); strom.scrollTop = strom.scrollHeight; if (fokus) strom.focus({ preventScroll: true });
    meldung.textContent = z.m[wer] || ''; meldung.hidden = !z.m[wer]; senden.disabled = !!z.laeuft || !!z.gesperrt; senden.textContent = 'Senden';
    leiste.replaceChildren(senden, ...(hier ? [knopf('Abbrechen', () => z.laeuft?.steuer.abort())] : []), ...(l.length && !hier ? [knopf(z.leeren === wer ? 'Wirklich leeren' : 'Verlauf leeren', () => { if (z.leeren !== wer) { z.leeren = wer; return zeichne(); } z.leeren = ''; z.n[wer] = []; delete z.fern[wer]; z.m[wer] = ''; ctx.db()?.doc(`chats/${wer}`).delete().catch(() => {}); zeichne(); }, { warum: l.some(x => x.karten?.some(k => z.tut.has(k.id))) ? 'Eine Karte läuft gerade' : '' })] : []));
  }
  text.oninput = () => { z.entwurf[z.wer] = text.value; };
  text.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = e => { e.preventDefault(); const t = text.value.trim(); if (!t || z.laeuft || z.gesperrt || !ctx.sample()) return; text.value = z.entwurf[z.wer] = ''; frage(z.wer, t); };
  return {
    waehle(id) { const wer = id === 'chef' || AKTIONEN[id] ? id : ''; if (wer === z.wer && !wurzel.hidden) return; z.wer = wer; z.leeren = ''; text.value = z.entwurf[wer] || ''; zeichne(); },
    /** Verlauf aus der Datenbank. Während hier etwas läuft, gilt der Stand dieser Seite. */
    setze(l) { if (!l) return void (!z.laeuft && !strom.contains(document.activeElement) && zeichne());
      for (const id of Object.keys(z.fern)) if (!l.some(d => d.id === id) && z.laeuft?.wer !== id) { delete z.fern[id]; z.n[id] = []; }
      for (const d of l) if (Array.isArray(d.n)) z.fern[d.id] = d.n;
      for (const d of l) if (Array.isArray(d.n) && z.laeuft?.wer !== d.id && !d.n.concat(liste(d.id)).some(x => x.karten?.some(k => z.tut.has(k.id)))) z.n[d.id] = structuredClone(d.n); if (!z.laeuft && !strom.contains(document.activeElement)) zeichne(); },
    zeige: zeichne, log: () => z.log,
  };
}
