// Ablage im Studio: alle erzeugten Bilder, Clips und Stimmen ansehen, an den Cutter schicken oder eine neue Fassung bestellen.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';

const ARTEN = [['bild', 'Bilder'], ['clip', 'Videos'], ['stimme', 'Stimmen']], EINE = { bild: 'Bild', clip: 'Video', stimme: 'Stimme' };
/** Standbild zu einem Clip: v03 gehört zu b03, hv03 zu hb03. */
export const standbild = (teile, t) => t.bild || teile.find(x => x.id === t.id.replace('v', 'b'))?.bild || '';

/** ctx: gemeinsam plus ablage, gehe(id), REGELN; kauf: { tut(), kaufe(art, jobs, titel, bild, ziel), stand(k, art, ziel) } */
export function erstelleBibliothek(wurzel, ctx, kauf) {
  const z = { folge: '', art: 'bild', wahl: '', d: null, m: '', laedt: false, text: '', format: '16:9', stimme: 'narr', neu: '' }, A = ctx.ablage; let ruf = 0, klang = null, laeuft = '';
  const name = f => { const x = ctx.plan().find(p => p.id === f); return x ? `${x.label}: ${x.titel}` : f; };
  function still() { ruf++; if (klang) try { klang.stop(); } catch { /* fertig */ } klang = null; laeuft = ''; }
  async function oeffne(f) { still(); Object.assign(z, { folge: f, d: null, wahl: '', m: '', laedt: true, neu: '', asset: A.doc(f)?.stoff }); zeichne(); try { const d = await A.stoff(f); if (z.folge === f) { z.d = d; if (!d.teile.some(t => t.art === z.art)) z.art = 'bild'; } } catch (e) { if (z.folge === f) z.m = String(e?.message || e).slice(0, 160); } finally { if (z.folge === f) { z.laedt = false; zeichne(); } } }
  async function hoere(t) { const war = laeuft; still(); if (war === t.id) return zeichne(); const nr = ruf; const k = ctx.pakete.kontext(); await k.resume(); const q = k.createBufferSource(); q.buffer = await ctx.pakete.puffer(t); if (nr !== ruf) return; q.connect(k.destination); q.onended = () => { if (klang === q) { still(); zeichne(); } }; klang = q; laeuft = t.id; q.start(); zeichne(); }
  function clip(t) {
    const v = neu('video', null, t.hoch ? 'hoch' : 'sbild'); Object.assign(v, { muted: true, playsInline: true, loop: false, poster: standbild(z.d.teile, t) }); v.setAttribute('aria-label', t.name); v.style.objectFit = 'cover';
    const los = () => { v.currentTime = t.ab + 0.02; v.play().catch(() => {}); }; v.ontimeupdate = () => { if (v.currentTime >= t.ab + t.sek - 0.06 || v.currentTime < t.ab - 0.2) v.pause(); };
    A.clips(z.folge).then(u => { v.src = u; v.addEventListener('loadedmetadata', los, { once: true }); }).catch(e => v.replaceWith(neu('p', String(e.message || e), 'rot'))); return [v, knopf('Nochmals abspielen', los)];
  }
  function detail(t) {
    const box = neu('div', null, 'kasten'), im = A.korb().includes(t.q), tun = []; box.append(neu('h3', t.name));
    if (t.art === 'bild') box.append(Object.assign(neu('img', null, 'sbild'), { src: t.bild, alt: t.name })); if (t.art === 'clip') { const [v, k] = clip(t); box.append(v); tun.push(k); } if (t.art === 'stimme') tun.push(knopf(laeuft === t.id ? 'Stoppen' : 'Anhören', () => hoere(t).catch(() => { z.m = 'Ton nicht abspielbar.'; zeichne(); })));
    if (t.art === 'bild' && box.lastChild) box.lastChild.style.objectFit = 'contain';
    box.append(reihe(knopf(im ? 'Vom Cutter zurückholen' : 'An den Cutter', () => { if (im) A.nimm(t.q); else A.lege(t.q); zeichne(); }, { haupt: !im }), ...tun, ...(t.art === 'clip' ? [] : [knopf('Neue Fassung', () => { z.neu = t.art; z.name = t.name; zeichne(); })]))); return box;
  }
  function fassung() {
    const box = neu('div', null, 'kasten'), art = z.neu, ziel = { folge: z.folge, k: 'x', flow: z.d.flow || null, asset: '', ablage: true }, offen = kauf.stand('x', art, ziel), w = !ctx.mcp() || !ctx.db() ? 'Hier nicht verfügbar' : !ctx.gelesen('kaeufe') ? 'Deine früheren Käufe sind noch nicht gelesen.' : kauf.tut() ? 'Läuft gerade' : '';
    box.append(neu('h3', art === 'bild' ? 'Neues Bild' : 'Neue Stimme')); if (offen) { box.append(offen); return box; }
    const text = eingabe('textarea', z.text, { rows: 4, maxLength: 600, placeholder: art === 'bild' ? 'Zum Beispiel: Adam steht bei Sonnenaufgang im Garten, neben ihm ein Reh.' : 'Der Satz, der gesprochen werden soll.' }); text.oninput = () => { z.text = text.value; };
    const wahl = neu('select'), l = art === 'bild' ? [['16:9', 'Quer, für Folgen'], ['9:16', 'Hochkant, für Shorts']] : [['narr', 'Erzähler'], ['vers', 'Stimme für Bibelverse']]; for (const [v, t] of l) wahl.append(Object.assign(neu('option', t), { value: v })); wahl.value = art === 'bild' ? z.format : z.stimme; wahl.onchange = () => { z[art === 'bild' ? 'format' : 'stimme'] = wahl.value; };
    box.append(feld(art === 'bild' ? 'Was soll zu sehen sein?' : 'Text', text), feld(art === 'bild' ? 'Format' : 'Wer spricht?', wahl), neu('p', art === 'bild' ? 'Gemalt im Stil der Serie, rund 63 ElevenLabs-Credits. Das alte Bild bleibt.' : 'Die alte Aufnahme bleibt.', 'leise'), reihe(knopf('Preis anzeigen', () => {
      const t = z.text.trim(); if (t.length < 10) { z.m = art === 'bild' ? 'Bitte das Bild in einem Satz beschreiben.' : 'Bitte mindestens 10 Zeichen.'; return zeichne(); } ziel.name = `${art === 'bild' ? 'Neu' : 'Neu gesprochen'}: ${t.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()}`.slice(0, 80);
      const b = z.d.bildauftrag, stil = z.format === '9:16' ? z.d.stil.replace(/wide 16:9 landscape composition/, 'tall 9:16 portrait composition') : z.d.stil;
      kauf.kaufe(art, [art === 'bild' ? ['x_bild', 'creative_generate_image', { ...b, prompt: `${t.replace(/[. ]+$/, '')}.${ctx.REGELN} ${stil}`, model_parameters: { ...b.model_parameters, aspect_ratio: z.format } }] : ['x_1', 'creative_generate_speech', { prompt: t, model_id: 'eleven_v4', voice_id: z.d.stimmen[z.stimme] }]], art === 'bild' ? 'Neues Bild erzeugen?' : 'Neu sprechen?', null, ziel);
    }, { haupt: true, warum: w }), knopf('Abbrechen', () => { z.neu = ''; zeichne(); })), ...(w && !kauf.tut() ? [neu('p', w, 'leise')] : [])); return box;
  }
  function zeichne() {
    const rang = f => ctx.plan().findIndex(x => x.id === f), l = [...A.folgen()].sort((a, b) => rang(b) - rang(a)), t = [neu('h2', 'Ablage')]; if (!l.length) { wurzel.replaceChildren(...t, neu('p', ctx.db() ? 'Noch keine Folge in der Ablage.' : 'Hier nicht verfügbar.', 'leise')); return; }
    if (!l.includes(z.folge) || z.asset !== A.doc(z.folge).stoff) { oeffne(l.includes(z.folge) ? z.folge : l[0]); return; }
    const w = neu('select'); for (const f of l) w.append(Object.assign(neu('option', name(f)), { value: f })); w.value = z.folge; w.onchange = () => oeffne(w.value); t.push(feld('Folge', w)); if (z.laedt) t.push(neu('p', 'Wird geladen …', 'leise'));
    if (z.d) {
      const n = Object.fromEntries(ARTEN.map(([a]) => [a, z.d.teile.filter(x => x.art === a)])), g = neu('div', null, z.art === 'stimme' ? 'liste-stimmen' : 'galerie'), k = A.korb().length;
      t.push(reihe(...ARTEN.map(([a, s]) => { const b = knopf(`${s} ${n[a].length}`, () => { still(); z.art = a; z.wahl = z.neu = ''; zeichne(); }, { warum: n[a].length ? '' : 'Diese Folge hat keine einzelnen Clips' }); b.setAttribute('aria-pressed', z.art === a); return b; })));
      for (const x of n[z.art]) { const b = knopf('', () => { still(); z.wahl = z.wahl === x.id ? '' : x.id; z.neu = ''; zeichne(); }), kurz = x.name.replace(/^Szene (\d+).*?( \(Vers\))?$/, '$1$2'); if (z.art === 'stimme') b.append(neu('strong', x.name), neu('small', `${Math.round(x.sek)} s`)); else { const u = standbild(z.d.teile, x); if (u) b.append(Object.assign(neu('img'), { src: u, alt: '' })); b.append(neu('span', kurz.length > 14 ? x.id.replace(/\D+/, '') : kurz)); } if (A.korb().includes(x.q)) b.dataset.korb = ''; b.setAttribute('aria-pressed', z.wahl === x.id); b.setAttribute('aria-label', `${EINE[x.art]}: ${x.name}${A.korb().includes(x.q) ? ', liegt beim Cutter' : ''}`); g.append(b); }
      const x = z.d.teile.find(y => y.id === z.wahl); t.push(g, ...(x ? [detail(x)] : [neu('p', 'Antippen zum Ansehen, Anhören und Weitergeben.', 'leise')])); for (const a of ['bild', 'stimme']) if (!z.neu && kauf.stand('x', a, { folge: z.folge, ablage: true })) z.neu = a;
      if (z.neu) t.push(fassung()); if (k) t.push(reihe(knopf(`Zum Cutter (${k} ${k === 1 ? 'Stück' : 'Stücke'} bereit)`, () => { still(); ctx.gehe('schnitt'); })));
      if (!n.clip.length) t.push(neu('p', 'Bewegte Clips gibt es erst ab Folge 8 und in den Zeichentrick-Shorts.', 'leise'));
    }
    if (z.m) { const m = neu('p', z.m); m.setAttribute('role', 'status'); t.push(m, ...(z.d ? [] : [reihe(knopf('Nochmals laden', () => oeffne(z.folge)))])); } wurzel.replaceChildren(...t);
  }
  return { zeige: zeichne, still, ruhig: () => !klang && ![...wurzel.querySelectorAll('video')].some(v => !v.paused) };
}
