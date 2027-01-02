// Arbeitsplatz Studio: Ablage aller Folgen (bibliothek.js); in der wartenden Folge Bild ersetzen oder Szene neu sprechen. Bezahlt wird erst nach Preis und Klick, jeder Aufruf genau einmal.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { allein, liesFrisch } from './sperre.js';
import { erstelleBibliothek } from './bibliothek.js';

const E = 'ElevenLabs', tausend = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "'");
export const REGELN = ' Jesus is never shown with a visible face, God is never shown as a person.';
const link = r => { const u = (r?.generation_links || []).map(l => l.download_url || l.fallback_download_url).find(x => /^https:\/\//.test(x || '')); return u || ''; };

/** ctx: mcp(), db(), pakete, frage(), sende(), warum(), rest(), stopp(), fehlertext(), kaeufe() */
export function erstelleStudio(wurzel, ctx) {
  const z = { folge: '', d: null, k: '', laedt: false, m: '', tut: false }; let klang = null, zug = 0;
  const ruf = async (t, i) => (await ctx.mcp().callTool(E, t, i, { cache: false })).payload;
  const speichere = (id, w) => ctx.db().doc(`kaeufe/${id}`).set(w);
  async function oeffne(f) { Object.assign(z, { folge: f, d: null, k: '', m: '', laedt: true }); zeichne(); try { const d = await ctx.pakete.hole(f); if (z.folge === f) z.d = d; } catch (x) { z.m = `Folge nicht lesbar: ${String(x?.message || x).slice(0, 160)}`; } finally { if (z.folge === f) { z.laedt = false; zeichne(); } } }
  const hier = () => ({ folge: z.folge, k: z.k, flow: z.d?.flow, asset: ctx.pakete.stand(z.folge)?.asset || '' });
  const kaufVon = (k, art, folge = z.folge) => ctx.kaeufe().filter(x => x.folge === folge && x.szene === k && x.art === art).at(-1);
  // Ziel: Szene der wartenden Folge (hier) oder die Ablage einer fertigen Folge ({ ablage: true, k: 'x', name })
  async function kaufe(art, jobs, titel, bild, ziel = hier()) {
    if (z.tut) return; z.tut = true; z.m = 'Preis wird abgefragt …'; zeichne();
    const { folge, k, flow, asset } = ziel, mit = flow ? { flow_id: flow } : {}, vorher = kaufVon(k, art, folge), schon = !ziel.ablage && vorher?.zustand === 'fehler' && vorher.asset === asset && vorher.flow === flow ? vorher.sessions || {} : {}; jobs = jobs.filter(([j]) => !schon[j]);   // bezahlte Teile eines abgebrochenen Kaufs nie nochmals kaufen
    const ende = t => { z.tut = false; z.m = t; zeichne(); };
    let preis = 0; try { for (const [, t, a] of jobs) { const c = (await ruf(t, { ...a, ...mit, generations_count: 1, estimate_only: true }))?.estimate?.credits; if (!(c > 0)) throw new Error('kein Preis'); preis += c; } } catch (e) { return ende(`Preis nicht lesbar, nichts gekauft. ${ctx.fehlertext(e, E)}`); }
    const rest = ctx.rest(); preis = Math.ceil(preis); if (rest == null) return ende('Dein Credits-Rest ist gerade nicht lesbar. Nichts gekauft.'); if (rest < preis) return ende(`Zu wenig Credits: ${tausend(preis)} nötig, ${tausend(rest)} übrig.`); const zuviel = ctx.budget(folge, preis); if (zuviel) return ende(`Nichts gekauft: Budgetgrenze. ${zuviel} Ändern kannst du sie beim Buchhalter.`);
    if (!await ctx.frage({ titel, text: `Kostet ${tausend(preis)} ElevenLabs-Credits.\nÜbrig sind ${tausend(rest)}, danach ${tausend(rest - preis)}. Das reicht noch für etwa ${Math.floor((rest - preis) / 10200)} Folgen.`, ja: `Für ${tausend(preis)} Credits erzeugen` })) return ende('');
    const id = `${folge}-${k}-${art}-${Date.now()}`, kauf = { folge, szene: k, art, preis, zeit: new Date().toISOString(), zustand: 'gesendet', asset, flow: flow || '', sessions: { ...schon }, ...(bild && { bild }), ...(ziel.ablage && { ablage: true, name: ziel.name }) };
    const frei = await allein(ctx.db(), `kauf-${folge}-${k}-${art}`, async () => {
      const l = (await liesFrisch(ctx.db().collection('kaeufe').where('folge', '==', folge))).docs.map(d => d.data()).filter(x => x.szene === k && x.art === art);
      if (l.some(x => ['gesendet', 'laeuft', 'unklar'].includes(x.zustand) || x.zustand === 'fertig' && !x.nr)) return 'Für diese Szene ist schon ein Kauf unterwegs. Bitte die Seite neu laden.'; await speichere(id, kauf); return '';
    }, { zurueck: () => ctx.db().doc(`kaeufe/${id}`).delete() }); if (!frei.ok) return ende(`Nichts gekauft: ${frei.grund}`);
    z.m = 'Wird erzeugt …'; zeichne();
    for (const [j, t, a] of jobs) {
      try { const r = await ruf(t, { ...a, ...mit, generations_count: 1 }), s = r?.session_ids?.[0]; if (!s) throw new Error('keine Session'); kauf.sessions[j] = s; if (!kauf.flow) kauf.flow = r.flow_id || ''; await speichere(id, kauf).catch(() => {}); }
      catch (e) { const nichts = ctx.sicherNichts(e) && Object.keys(kauf.sessions).length === Object.keys(schon).length; kauf.zustand = nichts ? 'fehler' : 'unklar'; await speichere(id, kauf).catch(() => {}); return ende(nichts ? `Nichts gekauft. ${ctx.fehlertext(e, E)}` : 'Unklar, ob erzeugt und bezahlt wurde. Nicht nochmals klicken, zuerst in ElevenLabs nachsehen.'); }
    }
    kauf.zustand = 'laeuft'; await speichere(id, kauf).catch(() => {}); z.tut = false; schaue(id, kauf);
  }
  async function schaue(id, kauf) {
    const { id: _, ...k } = structuredClone(kauf); z.m = 'Wird erzeugt, das dauert etwa eine Minute …'; zeichne();
    for (let i = 0; i < 30; i++) {
      let r; try { r = await ruf('creative_get_flow_run_status', { flow_id: k.flow, session_ids: Object.values(k.sessions) }); } catch (e) { z.m = `Stand nicht lesbar. ${ctx.fehlertext(e, E)}`; return zeichne(); }
      if (r?.has_failures) { k.zustand = 'fehler'; k.sessions = {}; z.m = 'ElevenLabs meldet einen Fehler. Es wurde nichts übernommen.'; await speichere(id, k).catch(() => {}); return zeichne(); }
      if (r?.all_completed) { k.zustand = 'fertig'; k.link = link(r); z.m = ''; await speichere(id, k).catch(() => {}); return zeichne(); }
      await new Promise(f => setTimeout(f, Math.max(4, Math.min(15, r?.poll_after_seconds || 5)) * 1000));
    }
    z.m = 'Dauert länger als üblich. Später «Stand prüfen» antippen.'; zeichne();
  }
  function kaufstand(k, art, ziel = {}) {
    const x = kaufVon(k, art, ziel.folge), e = x?.nr && ctx.ergebnis(x.nr); if (!x || ['verworfen', 'fehler'].includes(x.zustand) || e === 'ok') return null; if (z.tut) return neu('p', 'Wird erzeugt …', 'leise'); if (e === 'offen') return neu('p', x.ablage ? 'Wird in die Ablage gelegt …' : 'Wird in die Folge übernommen …', 'leise'); const box = neu('div', null, 'kasten');
    if (x.zustand === 'fertig') { const a = neu('a', art === 'bild' ? 'Neues Bild ansehen' : 'Neue Aufnahme anhören'); a.href = x.link; a.target = '_blank'; a.rel = 'noopener';
      box.append(neu('h3', art === 'bild' ? 'Neues Bild ist da' : 'Neue Aufnahme ist da'), ...(x.link ? [a] : []), reihe(x.ablage ? knopf('In die Ablage legen', async () => { const { id, ...w } = x, nr = await ctx.sende({ stoff: { folge: x.folge, art, flow: x.flow, session: Object.values(x.sessions)[0], name: x.name } }, 'In die Ablage legen?', 'Danach kannst du es an den Cutter schicken. Das Alte bleibt. Kostet keine Credits mehr und dauert ein paar Minuten.'); if (nr) speichere(id, { ...w, nr }).catch(() => {}); }, { haupt: true, warum: ctx.warum() }) : knopf('In die Folge übernehmen', async () => { const { id, ...w } = x, nr = await ctx.sende({ ersatz: { folge: x.folge, flow: x.flow, sessions: x.sessions, ...(x.bild && { bilder: { [k]: x.bild } }) } }, 'In die Folge übernehmen?', 'Das alte wird ersetzt. Das Video musst du danach beim Cutter neu erstellen.'); if (nr) speichere(id, { ...w, nr }).catch(() => {}); }, { haupt: true, warum: ctx.warum() }), knopf('Verwerfen', () => { const { id, ...w } = x; speichere(id, { ...w, zustand: 'verworfen' }).catch(() => {}); })), ...(ctx.warum() ? [neu('p', ctx.warum(), 'leise')] : [])); return box; }
    const flow = neu('a', 'In ElevenLabs nachsehen'); flow.href = `https://elevenlabs.io/app/flows/${encodeURIComponent(x.flow)}`; flow.target = '_blank'; flow.rel = 'noopener'; const voll = x.zustand === 'laeuft';
    box.append(neu('p', voll ? 'Wird noch erzeugt.' : 'Unklar, ob dieser Kauf ausgeführt wurde. Er wird nicht automatisch wiederholt.', voll ? 'leise' : 'rot'), flow, reihe(voll ? knopf('Stand prüfen', () => { const { id, ...w } = x; schaue(id, w); }) : knopf('Geprüft, Sperre aufheben', async () => { const { id, ...w } = x; if (await ctx.frage({ titel: 'Sperre aufheben?', text: 'Nur wenn du in ElevenLabs gesehen hast, dass nichts erzeugt wurde. Sonst zahlst du doppelt.', ja: 'Aufheben' })) speichere(id, { ...w, zustand: 'fehler' }).catch(() => {}); }))); return box;
  }
  function still() { zug++; if (klang) try { klang.stop(); } catch { /* fertig */ } klang = null; }
  async function hoere(s) { const lief = klang; still(); if (lief) return; const nr = zug, k = ctx.pakete.kontext(); await k.resume(); const q = k.createBufferSource(); q.buffer = await ctx.pakete.puffer(s); if (nr !== zug) return; klang = q; q.connect(k.destination); q.onended = () => { if (klang === q) klang = null; }; q.start(); }
  function szene() {
    const k = z.k, s = z.d.szenen[k], box = neu('div', null, 'kasten'), b = Object.assign(neu('img', null, 'sbild'), { src: s.bild, alt: `Szene ${+k}` }), w = !ctx.mcp() || !ctx.db() ? 'Hier nicht verfügbar' : !z.d.flow ? 'Der ElevenLabs-Ablauf dieser Folge fehlt' : !ctx.gelesen('kaeufe') ? 'Deine früheren Käufe sind noch nicht gelesen.' : z.tut ? 'Läuft gerade' : '';
    const text = eingabe('textarea', z.text ?? '', { rows: 4, maxLength: 600, placeholder: 'Zum Beispiel: Adam steht bei Sonnenaufgang im Garten, neben ihm ein Reh.' }); text.oninput = () => { z.text = text.value; }; const q = neu('select'); for (const [v, t] of [['medium', 'Normal, rund 63 Credits'], ['high', 'Sehr detailliert, rund 190 Credits']]) q.append(Object.assign(neu('option', t), { value: v })); q.value = z.qual || 'medium'; q.onchange = () => { z.qual = q.value; };
    const jobs = z.d.jobs.filter(j => j[0].startsWith(`${k}_`)), ba = kaufstand(k, 'bild'), sa = kaufstand(k, 'stimme');
    box.append(neu('h3', `Szene ${+k}${z.d.kapitel[k] ? `, ${z.d.kapitel[k]}` : ''}`), b, reihe(knopf('Stimme anhören oder stoppen', () => hoere(s).catch(() => { z.m = 'Ton nicht abspielbar'; zeichne(); }))),
      ba || neu('h3', 'Bild ersetzen'), ...(ba ? [] : [feld('Was soll zu sehen sein?', text), feld('Qualität', q), neu('p', 'Malstil und feste Regeln kommen automatisch dazu: bekleidet, keine Schrift, Jesus nie mit Gesicht.', 'leise'),
        reihe(knopf('Preis anzeigen', () => { const t = (z.text || '').trim(); if (t.length < 10) { z.m = 'Bitte das Bild in einem Satz beschreiben.'; return zeichne(); } const [j, w0, a] = jobs.find(x => x[0].endsWith('_bild')), besch = `${t.replace(/[. ]+$/, '')}.${REGELN}`; kaufe('bild', [[j, w0, { ...a, prompt: `${besch.replace(/[. ]+$/, '')}. ${z.d.stil}`, model_parameters: { ...a.model_parameters, quality: q.value } }]], 'Neues Bild erzeugen?', besch); }, { haupt: true, warum: w }))]),
      sa || neu('h3', 'Neu sprechen'), ...(sa ? [] : [neu('p', 'Gleicher Text, gleiche Stimmen, neue Aufnahme der ganzen Szene.', 'leise'), reihe(knopf('Preis anzeigen', () => kaufe('stimme', jobs.filter(x => !x[0].endsWith('_bild')), 'Szene neu sprechen?'), { warum: w }))]), ...(w && !z.tut ? [neu('p', w, 'leise')] : [])); return box;
  }
  const oben = neu('div', null, 'platz'), unten = neu('div', null, 'platz'), ablage = erstelleBibliothek(oben, { ...ctx, REGELN }, { tut: () => z.tut, kaufe, stand: kaufstand }); wurzel.replaceChildren(oben, unten);
  function zeichne() {
    ablage.zeige(); const l = ctx.pakete.liste().filter(p => ['bilder', 'schnitt'].includes(p.stand)), teile = [neu('h2', 'Wartende Folge')];
    if (!l.length) teile.push(neu('p', 'Hier liegt noch keine Folge. Stelle unten «Auf mich warten» ein, dann siehst du Bilder und Stimme der nächsten Folge, bevor das Video entsteht.'));
    else { if (!l.some(p => p.id === z.folge)) { oeffne(l.at(-1).id); return; } if (z.laedt) teile.push(neu('p', 'Bilder werden geladen …', 'leise'));
      if (z.d) { const g = neu('div', null, 'galerie'); for (const k of Object.keys(z.d.szenen).sort()) { const b = knopf('', () => { z.k = z.k === k ? '' : k; z.m = ''; z.text = ''; zeichne(); }), i = Object.assign(neu('img'), { src: z.d.szenen[k].bild, alt: '' }); b.append(i, neu('span', `${+k}`)); b.setAttribute('aria-pressed', z.k === k); b.setAttribute('aria-label', `Szene ${+k}`); g.append(b); } teile.push(neu('p', `${z.d.label}: ${z.d.titel}`), g, z.k ? szene() : neu('p', 'Bild antippen, um es zu ersetzen oder die Szene neu sprechen zu lassen.', 'leise')); } }
    if (z.m) { const m = neu('p', z.m); m.setAttribute('role', 'status'); teile.push(m); }
    teile.push(...(l.length && z.d ? [ctx.weiter(z.folge, 'bilder')].filter(Boolean) : []), ctx.stopp('bilder')); unten.replaceChildren(...teile);
  }
  return { frei: () => (z.tut ? 'Im Studio läuft gerade etwas.' : ''), async vorbereiten(t) { if (z.folge !== t.folge || !z.d) await oeffne(t.folge); z.k = t.szene; z.m = ''; if (t.bild) z.text = t.bild; zeichne(); }, zeige: zeichne, halte: () => { still(); ablage.still(); }, ruhig: () => !z.tut && ablage.ruhig() && !(document.activeElement?.matches('input,textarea,select') && wurzel.contains(document.activeElement)) };
}
