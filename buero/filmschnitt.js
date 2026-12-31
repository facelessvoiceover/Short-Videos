// Cutter für fertige Videos: Folge oder Short zurückholen, kürzen, umstellen und mit Bild, Clip, Stimme und Text ergänzen. Das Original bleibt, gerendert wird in der Cloud (nl.py film).
import { zusatz } from './shortneu.js';
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { erstelleCutter } from './cutter.js';
import * as F from './film.js';
import { zerlege } from './ablage.js';

export const zeit = (s, fein = false) => { const x = fein ? Math.round(s * 10) / 10 : Math.floor(s), m = Math.floor(x / 60), r = x - m * 60; return `${m}:${fein ? r.toFixed(1).padStart(4, '0') : String(r).padStart(2, '0')}`; };
/** «1:23.5», «83,5» oder «83» in Sekunden, sonst null. */
export const sekunden = t => { const m = String(t).trim().replace(',', '.').match(/^(?:(\d{1,3}):)?(\d{1,3}(?:\.\d+)?)$/); return m ? (+m[1] || 0) * 60 + +m[2] : null; };
const auswahl = (werte, wert) => { const s = neu('select'); for (const [w, t] of werte) s.append(Object.assign(neu('option', t), { value: w })); s.value = wert; return s; };
const ART = { film: 'Video', bild: 'Bild', clip: 'Clip', stimme: 'Stimme', text: 'Text' };

/** ctx: gemeinsam plus ablage, filme(), shortVideo(folge) -> { url, dauer }, shorts(), gehe(id) */
export function erstelleFilmschnitt(wurzel, ctx) {
  const z = { quelle: '', l: null, sek: 0, t: 0, wahl: null, zurueck: [], m: '', laedt: false, spielt: false, von: null, bis: null, frage: 0 }; let el = null, film = null, laut = null, sicher = 0, takt = 0;
  const A = ctx.ablage, clips = new Map(), bilder = new Map(), stimmen = new Map(), hoch = () => z.quelle.endsWith('-short'), folge = q => q.replace('-short', ''), name = q => { const f = ctx.plan().find(x => x.id === folge(q)); return `${q.endsWith('-short') ? 'Short, ' : ''}${f ? `${f.label}: ${f.titel}` : q}`; };
  const rang = q => { const i = ctx.plan().findIndex(x => x.id === folge(q)); return i < 0 ? 1e6 : i; };   // neuste Folge zuerst, Spezialfolgen nach Datum
  const quellen = () => [...A.folgen().filter(f => A.doc(f).film), ...ctx.shorts().filter(s => s.asset && !zusatz(s.id)).map(s => `${s.id}-short`)].sort((a, b) => rang(b) - rang(a) || a.length - b.length);
  const doc = q => ctx.db()?.doc(`entwuerfe/film-${q}`);

  // ---- Laden
  const warte = (v, was) => new Promise((ok, nein) => { v.addEventListener(was, ok, { once: true }); v.addEventListener('error', () => nein(new Error('Das Video lässt sich nicht abspielen.')), { once: true }); });
  function video(url, stumm) { const v = document.createElement('video'); Object.assign(v, { src: url, muted: stumm, playsInline: true, preload: 'auto' }); v.addEventListener('seeked', () => { if (!z.spielt) male(); }); return v; }
  async function oeffne(q) {
    halte(); clearTimeout(sicher); if (z.l && z.schmutz) sichere(); const nr = ++z.frage; Object.assign(z, { quelle: q, l: null, t: 0, wahl: null, zurueck: [], m: '', laedt: true, von: null, bis: null, schmutz: false }); film?.pause(); film = null; laut = null; zeichne();
    try {
      const kurz = q.endsWith('-short'), s = kurz ? await ctx.shortVideo(folge(q)) : { url: await A.film(q), dauer: A.doc(q).dauer }; if (!s) throw new Error('Der Short ist nicht lesbar.'); const v = video(s.url, false); await warte(v, 'loadeddata'); if (z.frage !== nr) return;
      film = v; z.sek = Math.floor(Math.min(v.duration, s.dauer || 1e9) * 100) / 100; const e = await doc(q)?.get().catch(() => null), alt = e?.exists ? e.data().liste : null; if (alt) await A.fuer(alt);
      if (z.frage !== nr) return; z.l = alt && !F.pruefe(alt, z.sek, A.index()).length ? structuredClone(alt) : F.neueListe(q, z.sek); if (alt && !F.gleich(z.l, z.sek)) z.m = 'Dein letzter Entwurf ist wieder da.'; else if (alt && !F.gleich(alt, z.sek)) z.m = 'Der frühere Entwurf passt nicht mehr zum Material, darum beginnt es beim Original.';
      await Promise.all(A.korb().map(k => A.stoff(zerlege(k)[0]).catch(() => null))); await ladeMaterial();
    } catch (x) { if (z.frage === nr) z.m = `Video nicht lesbar: ${String(x?.message || x).slice(0, 160)}`; } finally { if (z.frage === nr) { z.laedt = false; zeichne(); stelle(0); } }
  }
  /** Bilder und Clip-Dateien der Liste bereitstellen. */
  async function ladeMaterial() {
    await Promise.all([...z.l.teile, ...z.l.ueber].filter(x => x.q).map(async x => {
      const s = A.finde(x.q); if (!s) return;
      if (x.art === 'bild' && !bilder.has(x.q)) { const b = new Image(); b.src = s.bild; bilder.set(x.q, b); await b.decode().catch(() => {}); }
      if (x.art === 'clip') { const f = zerlege(x.q)[0]; if (!clips.has(f)) { const u = await A.clips(f).catch(() => null); if (!u) { z.m = 'Ein Clip dieses Entwurfs liegt nicht mehr in der Ablage.'; return; } const v = video(u, true); clips.set(f, v); await warte(v, 'loadeddata').catch(() => clips.delete(f)); } }
    }));
  }
  function sichere() { z.schmutz = false; const q = z.quelle, l = structuredClone(z.l); doc(q)?.set({ liste: l, zeit: new Date().toISOString() }).catch(() => { z.m = 'Der Entwurf liess sich nicht speichern.'; }); }
  function aendere(l, { merken = true, t = z.t, wahl } = {}) { if (l === z.l) return; halte(); if (merken) z.zurueck = [...z.zurueck.slice(-40), z.l]; z.l = l; z.m = ''; if (wahl !== undefined) z.wahl = wahl; const w = z.wahl; if (w && !(w[0] === 'teil' ? l.teile : l.ueber)[w[1]]) z.wahl = null; z.von = z.bis = null; z.schmutz = true; clearTimeout(sicher); sicher = setTimeout(sichere, 800); ladeMaterial().then(male).catch(() => {}); zeichne(); stelle(Math.min(t, F.gesamt(l))); }

  // ---- Vorschau
  const aktiv = (t, art) => z.l.ueber.filter(x => (!art || x.art === art) && t >= x.ab - 0.001 && t < x.ab + x.dauer);
  function decke(c, bild, W, H, zoom = 1, q = null) { const [sx, sy, b, h] = q || [0, 0, bild.naturalWidth || bild.videoWidth, bild.naturalHeight || bild.videoHeight]; if (!b || !h) return; const s = Math.max(W / b, H / h) * zoom; c.drawImage(bild, sx, sy, b, h, (W - b * s) / 2, (H - h * s) / 2, b * s, h * s); }
  const ausschnitt = s => (s.hoch ? [140, 0, 360, 640] : [0, 140, 640, 360]);
  function maleClip(c, x, W, H) { const s = A.finde(x.q), v = clips.get(zerlege(x.q)[0]); if (s && v?.readyState >= 2) decke(c, v, W, H, 1, ausschnitt(s)); }
  function male() {
    if (!el || !z.l) return; const c = el.getContext('2d'), W = el.width, H = el.height, b = F.beiZeit(z.l, z.t), x = z.l.teile[b.i]; c.fillStyle = '#181411'; c.fillRect(0, 0, W, H);
    if (x.art === 'film') { if (film?.readyState >= 2) decke(c, film, W, H); } else if (x.art === 'bild') { const p = b.in / F.laenge(x), i = bilder.get(x.q); if (i?.naturalWidth) decke(c, i, W, H, x.zoom === 'rein' ? 1 + F.NAH * p : x.zoom === 'raus' ? 1 + F.NAH * (1 - p) : 1); } else maleClip(c, x, W, H);
    for (const u of aktiv(z.t)) if (u.art === 'bild') { const i = bilder.get(u.q); if (i?.naturalWidth) decke(c, i, W, H); } else if (u.art === 'clip') maleClip(c, u, W, H); else if (u.art === 'text') schrift(c, u, W, H);
  }
  function schrift(c, u, W, H) {
    const g = Math.round(Math.min(W, H) * 0.062), zl = []; let r = ''; c.font = `600 ${g}px "Cormorant Garamond",Georgia,serif`; for (const w of u.text.trim().split(/\s+/)) if (r && c.measureText(`${r} ${w}`).width > W * 0.8) { zl.push(r); r = w; } else r = r ? `${r} ${w}` : w; zl.push(r);
    const hoehe = Math.round(g * 1.25), rand = Math.round(g * 0.5), k = hoehe * zl.length + rand, br = Math.max(...zl.map(q => c.measureText(q).width)), y = { oben: H * 0.1, mitte: (H - k) / 2, unten: H * 0.88 - k }[u.lage || 'unten'];
    c.fillStyle = '#181411b9'; c.beginPath(); c.roundRect((W - br) / 2 - rand, y, br + 2 * rand, k, rand * 0.7); c.fill(); c.fillStyle = '#faf3e4'; c.textAlign = 'center'; c.textBaseline = 'middle'; zl.forEach((q, i) => c.fillText(q, W / 2, y + rand / 2 + hoehe * (i + 0.5))); c.textBaseline = 'alphabetic';
  }
  const setzeZeit = (v, t) => { if (Math.abs(v.currentTime - t) > 0.02) v.currentTime = t; else male(); };
  const clipZeit = (x, in_) => A.finde(x.q).ab + (x.von || 0) + in_;
  /** Im Stand an eine Stelle gehen: alle beteiligten Videos dorthin setzen. */
  function stelle(t) {
    if (!z.l || !film) return; z.t = Math.max(0, Math.min(t, F.gesamt(z.l))); const b = F.beiZeit(z.l, z.t), x = z.l.teile[b.i]; if (x.art === 'film') setzeZeit(film, Math.min(b.quelle, z.sek - 0.05)); else if (x.art === 'clip' && A.finde(x.q)) { const v = clips.get(zerlege(x.q)[0]); if (v) setzeZeit(v, clipZeit(x, b.in)); }
    for (const u of aktiv(z.t, 'clip')) { const v = clips.get(zerlege(u.q)[0]); if (v && A.finde(u.q)) setzeZeit(v, clipZeit(u, z.t - u.ab)); } male(); anzeige();
  }
  function anzeige() { const s = wurzel.querySelector('.czeit'), r = wurzel.querySelector('.cleiste'); if (s) s.textContent = `${zeit(z.t, true)} von ${zeit(F.gesamt(z.l), true)}`; if (r) r.value = z.t; const b = F.beiZeit(z.l, z.t); wurzel.querySelectorAll('.streifen button').forEach((k, i) => k.toggleAttribute('data-laeuft', i === b.i)); }
  function halte() { cancelAnimationFrame(takt); z.spielt = false; film?.pause(); for (const v of clips.values()) v.pause(); for (const q of stimmen.values()) try { q.stop(); } catch { /* fertig */ } stimmen.clear(); const k = wurzel.querySelector('.cplay'); if (k) k.textContent = 'Abspielen'; }
  async function spiele() {
    if (z.spielt) return halte(); const k = ctx.pakete.kontext(), l = z.l, g = F.gesamt(l); await k.resume(); if (z.t >= g - 0.1) z.t = 0; z.spielt = true; wurzel.querySelector('.cplay').textContent = 'Lädt …';
    if (!laut) { laut = k.createGain(); k.createMediaElementSource(film).connect(laut); laut.connect(k.destination); }
    try { await ladeMaterial(); for (const u of l.ueber) if (u.art === 'stimme') await ctx.pakete.puffer(A.finde(u.q)); } catch { halte(); z.m = 'Bild oder Ton liess sich nicht laden.'; return zeichne(); }
    if (!z.spielt || z.l !== l) return; wurzel.querySelector('.cplay').textContent = 'Anhalten'; const s = F.starts(l); let i = -1, vorher = performance.now(), gestartet = null;
    const lauf = jetzt => {
      if (!z.spielt) return; const dt = Math.min(0.2, (jetzt - vorher) / 1000); vorher = jetzt; if (!wurzel.isConnected || !el?.checkVisibility()) return halte();
      const x0 = l.teile[i]; if (x0?.art === 'film' && !gestartet) { const w = s[i] + film.currentTime - x0.von; if (w > z.t - 0.5) z.t = Math.max(z.t, w); if (film.ended) z.t = s[i] + F.laenge(x0); } else if (x0 && !gestartet) z.t += dt;
      if (z.t >= g - 0.02) { z.t = g; halte(); return stelle(g); } const b = F.beiZeit(l, z.t), x = l.teile[b.i];
      if (b.i !== i) {
        const nahtlos = x.art === 'film' && l.teile[i]?.art === 'film' && Math.abs(film.currentTime - b.quelle) < 0.15; i = b.i;
        if (x.art === 'film') { if (!nahtlos) { film.pause(); film.currentTime = b.quelle; gestartet = warte(film, 'seeked').catch(() => {}).then(() => { gestartet = null; vorher = performance.now(); if (z.spielt && l.teile[i]?.art === 'film') film.play().catch(() => halte()); }); } else if (film.paused) film.play().catch(() => halte()); } else film.pause();
      }
      const st = aktiv(z.t, 'stimme'); laut.gain.value = x.stumm ? 0 : st.length ? st[0].leiser ?? 0.2 : 1;
      for (const [u, q] of stimmen) if (!st.includes(u) || gestartet) { try { q.stop(); } catch { /* fertig */ } stimmen.delete(u); }
      if (!gestartet) for (const u of st) if (!stimmen.has(u)) { const q = k.createBufferSource(), in_ = z.t - u.ab; q.buffer = A.finde(u.q).puffer; q.connect(k.destination); q.start(0, (u.von || 0) + in_, Math.max(0.01, u.dauer - in_)); stimmen.set(u, q); }
      const laeuft = new Map(); for (const [u, in_] of [...(x.art === 'clip' ? [[x, z.t - s[i]]] : []), ...aktiv(z.t, 'clip').map(u => [u, z.t - u.ab])]) { const v = clips.get(zerlege(u.q)[0]); if (v) laeuft.set(v, clipZeit(u, in_)); }
      for (const [v, soll] of laeuft) { if (Math.abs(v.currentTime - soll) > 0.35) v.currentTime = soll; if (v.paused) v.play().catch(() => {}); } for (const v of clips.values()) if (!laeuft.has(v)) v.pause();
      male(); anzeige(); takt = requestAnimationFrame(lauf);
    }; takt = requestAnimationFrame(lauf);
  }

  // ---- Bedienung
  const stoffName = q => { const s = A.finde(q), [f] = zerlege(q), p = ctx.plan().find(x => x.id === f); return s ? `${p?.label || f}, ${s.name}` : q; };
  function streifen() {
    const s = neu('div', null, 'streifen'), st = F.starts(z.l), g = F.gesamt(z.l); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Zeitleiste');
    z.l.teile.forEach((x, i) => { const b = knopf('', () => { halte(); z.wahl = ['teil', i]; zeichne(); stelle(st[i] + 0.02); }); b.style.width = `${Math.max(76, 330 * F.laenge(x) / g)}px`; const q = x.q && A.finde(x.q); if (q?.bild) b.style.backgroundImage = `url(${q.bild})`; else b.classList.add('film'); b.setAttribute('aria-pressed', z.wahl?.[0] === 'teil' && z.wahl[1] === i); b.setAttribute('aria-label', `Teil ${i + 1}, ${ART[x.art]}, ${Math.round(F.laenge(x))} Sekunden`); b.append(neu('span', x.art === 'film' ? `${i + 1}  ${zeit(F.laenge(x))}` : `${ART[x.art]} ${zeit(F.laenge(x))}`)); s.append(b); }); return s;
  }
  const zeitfeld = (n, wert, tu) => { const e = eingabe('text', zeit(wert, true), { inputMode: 'decimal' }); e.onchange = () => { const s = sekunden(e.value); if (s == null) { z.m = 'Zeit bitte als Minuten:Sekunden, zum Beispiel 1:23.5'; return zeichne(); } tu(Math.round(s * 100) / 100); }; return feld(n, e); };
  function stueck() {                                         // das Häufigste zuerst: eine Stelle herausschneiden
    const box = neu('div', null, 'kasten'), ok = z.von != null && z.bis != null && z.bis - z.von >= 0.3; box.append(neu('h3', 'Stück herausschneiden'), neu('p', z.von == null && z.bis == null ? 'Geh in der Vorschau an die Stelle und markiere Anfang und Ende.' : `Markiert: ${z.von == null ? 'Anfang fehlt' : zeit(z.von, true)} bis ${z.bis == null ? 'Ende fehlt' : zeit(z.bis, true)}`, z.von != null && z.bis != null && !ok ? 'rot' : 'leise'),
      reihe(knopf('Anfang markieren', () => { halte(); z.von = z.t; zeichne(); }), knopf('Ende markieren', () => { halte(); z.bis = z.t; zeichne(); })), reihe(knopf('Herausschneiden', () => aendere(F.schneide(z.l, z.von, z.bis), { t: z.von, wahl: null }), { warum: ok ? '' : 'Zuerst Anfang und Ende markieren', haupt: ok }), knopf('Nur das behalten', () => aendere(F.schneide(z.l, z.von, z.bis, true), { t: 0, wahl: null }), { warum: ok ? '' : 'Zuerst Anfang und Ende markieren' }))); return box;
  }
  function teil(i) {
    const x = z.l.teile[i], n = z.l.teile.length, box = neu('div', null, 'kasten'), set = w => aendere(F.setze(z.l, i, w)), s = x.q && A.finde(x.q); box.append(neu('h3', `Teil ${i + 1}: ${x.art === 'film' ? 'aus dem Video' : stoffName(x.q)}`));
    if (x.art === 'bild') { const zo = auswahl([['aus', 'Kein Zoom'], ['rein', 'Langsam näher'], ['raus', 'Langsam weiter weg']], x.zoom || 'aus'); zo.onchange = () => set({ zoom: zo.value }); box.append(reihe(zeitfeld('Dauer', x.dauer, d => set({ dauer: Math.max(0.5, Math.min(60, d)) })), feld('Zoom', zo))); }
    else { const max = x.art === 'film' ? z.sek : s?.sek || x.bis; box.append(reihe(zeitfeld('Beginnt im Original bei', x.von, v => set({ von: Math.max(0, Math.min(v, x.bis - 0.3)) })), zeitfeld('Endet im Original bei', x.bis, v => set({ bis: Math.min(max, Math.max(v, x.von + 0.3)) })))); }
    if (x.art === 'film') { const c = eingabe('checkbox', ''), l = neu('label', ' Ton dieses Teils ausschalten'); c.checked = !!x.stumm; c.onchange = () => { const y = { ...x }; delete y.stumm; const k = structuredClone(z.l); k.teile[i] = c.checked ? { ...y, stumm: true } : y; aendere(k); }; l.prepend(c); box.append(l); }
    box.append(reihe(knopf('Nach vorn', () => aendere(F.schiebe(z.l, i, i - 1), { wahl: ['teil', i - 1] }), { warum: i ? '' : 'Ist schon der erste Teil' }), knopf('Nach hinten', () => aendere(F.schiebe(z.l, i, i + 1), { wahl: ['teil', i + 1] }), { warum: i < n - 1 ? '' : 'Ist schon der letzte Teil' }), knopf('Löschen', () => aendere(F.loesche(z.l, i), { wahl: null }), { warum: n > 1 ? '' : 'Ein Teil muss bleiben' }))); return box;
  }
  function einblendungen() {
    const box = neu('div', null, 'kasten'); box.append(neu('h3', 'Darübergelegt')); if (!z.l.ueber.length) { box.append(neu('p', 'Noch nichts. Lege Bild, Clip oder Stimme aus der Auswahl unten darüber oder blende einen Text ein.', 'leise')); }
    const ul = neu('ul', null, 'zahlen'); [...z.l.ueber.keys()].sort((a, b) => z.l.ueber[a].ab - z.l.ueber[b].ab).forEach(i => {
      const x = z.l.ueber[i], li = neu('li'), auf = z.wahl?.[0] === 'ueber' && z.wahl[1] === i, b = knopf(`${ART[x.art]}: ${x.art === 'text' ? `«${x.text}»` : stoffName(x.q)}`, () => { halte(); z.wahl = auf ? null : ['ueber', i]; zeichne(); stelle(x.ab + 0.02); }), set = w => aendere(F.setzeUeber(z.l, i, w)), s = x.q && A.finde(x.q); b.className = 'zeile'; b.setAttribute('aria-expanded', auf); li.append(b, neu('span', `${zeit(x.ab, true)} bis ${zeit(x.ab + x.dauer, true)}`, 'leise'));
      if (auf) {
        const max = Math.min(F.gesamt(z.l) - x.ab, x.art === 'bild' || x.art === 'text' ? 750 : (s?.sek || x.dauer) - (x.von || 0)); li.append(reihe(zeitfeld('Beginnt bei', x.ab, v => set({ ab: Math.min(v, F.gesamt(z.l) - 0.5) })), zeitfeld('Dauer', x.dauer, d => set({ dauer: Math.max(0.3, Math.min(d, max)) })), ...(x.art === 'clip' || x.art === 'stimme' ? [zeitfeld('Ab Stelle im Material', x.von || 0, v => { const von = Math.max(0, Math.min(v, (s?.sek || 1) - 0.3)); set({ von, dauer: Math.min(x.dauer, Math.floor(((s?.sek || 1) - von) * 100) / 100) }); })] : [])));
        if (x.art === 'text') { const t = eingabe('text', x.text, { maxLength: 120 }), la = auswahl([['oben', 'Oben'], ['mitte', 'Mitte'], ['unten', 'Unten']], x.lage || 'unten'); t.onchange = () => { if (t.value.trim()) set({ text: t.value.trim() }); }; la.onchange = () => set({ lage: la.value }); li.append(reihe(feld('Text', t), feld('Lage', la))); }
        if (x.art === 'stimme') { const w = auswahl([[0, 'Ganz aus'], [0.2, 'Leise im Hintergrund'], [0.5, 'Halblaut'], [1, 'Gleich laut']], x.leiser ?? 0.2); w.onchange = () => set({ leiser: +w.value }); li.append(feld('Ton des Videos währenddessen', w)); }
        li.append(reihe(knopf('An die Stelle der Vorschau', () => set({ ab: Math.round(z.t * 100) / 100 })), knopf('Entfernen', () => aendere(F.nimmWeg(z.l, i), { wahl: null }))));
      } ul.append(li);
    }); box.append(ul, reihe(knopf('Text einblenden', () => { const l = F.lege(z.l, { art: 'text', text: 'Dein Text', ab: z.t, dauer: 4, lage: hoch() ? 'mitte' : 'unten' }); aendere(l, { wahl: ['ueber', l.ueber.length - 1] }); }))); return box;
  }
  function auswahlkorb() {
    const box = neu('div', null, 'kasten'), l = A.korb().filter(q => A.finde(q)); box.append(neu('h3', 'Aus dem Studio'), neu('p', l.length ? 'Eingefügt wird an der Stelle, an der die Vorschau steht.' : 'Wähle im Studio Bilder, Clips oder Stimmen und schicke sie mit «An den Cutter» hierher.', 'leise')); const ul = neu('ul', null, 'korb');
    for (const q of l) {
      const s = A.finde(q), li = neu('li'), r = neu('div'); if (s.bild) li.append(Object.assign(neu('img'), { src: s.bild, alt: '' })); else li.append(neu('i', ART[s.art])); r.append(neu('strong', `${ART[s.art]}: ${stoffName(q)}`), ...(s.sek ? [neu('span', `${Math.round(s.sek)} Sekunden`, 'leise')] : []));
      const drauf = () => { const x = s.art === 'bild' ? { art: 'bild', q, ab: z.t, dauer: 5 } : { art: s.art, q, ab: z.t, von: 0, dauer: s.sek, ...(s.art === 'stimme' && { leiser: 0.2 }) }, n = F.lege(z.l, x); aendere(n, { wahl: ['ueber', n.ueber.length - 1] }); };
      const rein = () => { const x = s.art === 'bild' ? { art: 'bild', q, dauer: 5, zoom: 'rein' } : { art: 'clip', q, von: 0, bis: s.sek }, g = F.gesamt(z.l), n0 = F.teile(z.l, z.t), i = z.t >= g - 0.3 ? n0.teile.length : F.starts(n0).findIndex(a => a >= z.t - 0.3), k = i < 0 ? n0.teile.length : i; aendere(F.einfuegen(n0, k, x), { wahl: ['teil', k] }); };
      r.append(reihe(knopf('Darüberlegen', drauf), ...(s.art === 'stimme' ? [] : [knopf('Als Teil einfügen', rein)]), knopf('Weg', () => { A.nimm(q); zeichne(); }))); li.append(r); ul.append(li);
    } box.append(ul, reihe(knopf('Im Studio aussuchen', () => ctx.gehe('studio')))); return box;
  }
  function fertig() {
    const f = ctx.filme()[z.quelle]; if (!f?.asset) return []; const box = neu('div', null, 'kasten'), v = neu('video', null, hoch() ? 'hoch' : 'cbild'); Object.assign(v, { controls: true, playsInline: true, preload: 'none' }); v.setAttribute('aria-label', 'Dein letztes geändertes Video'); A.datei(f.asset).then(u => { v.src = u; }).catch(() => v.replaceWith(neu('p', 'Vorschau nicht lesbar.', 'rot')));
    box.append(neu('h3', 'Dein geändertes Video ist fertig'), v, neu('p', `${zeit(f.dauer)} lang. ${hoch() ? 'Hochladen kannst du es beim Shorts-Macher oder beim Publisher.' : 'Hochladen kannst du es beim Publisher.'}`, 'leise'), reihe(knopf('Zum Publisher', () => ctx.gehe('upload')))); return [box];
  }
  function zeichne() {
    const l = quellen(), t = []; el = null; if (!l.length) { wurzel.replaceChildren(neu('p', ctx.db() ? 'Noch kein fertiges Video in der Ablage.' : 'Hier nicht verfügbar.', 'leise')); return; }
    if (!l.includes(z.quelle)) { oeffne(l[0]); return; } const s = auswahl(l.map(q => [q, name(q)]), z.quelle); s.onchange = () => oeffne(s.value); t.push(feld('Welches Video?', s)); if (z.laedt) t.push(neu('p', 'Video wird geladen …', 'leise')); if (z.m) { const m = neu('p', z.m); m.setAttribute('role', 'status'); t.push(m); if (!z.l && !z.laedt) t.push(reihe(knopf('Nochmals laden', () => oeffne(z.quelle)))); }
    if (z.l) {
      const g = F.gesamt(z.l), p = F.pruefe(z.l, z.sek, A.index()), w = ctx.warum(), un = F.gleich(z.l, z.sek); el = Object.assign(neu('canvas', null, hoch() ? 'hoch' : 'cbild'), hoch() ? { width: 540, height: 960 } : { width: 960, height: 540 }); el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Vorschau');
      const r = eingabe('range', z.t, { min: 0, max: g, step: 0.05 }); r.className = 'cleiste'; r.value = z.t; r.setAttribute('aria-label', 'Zeit im Video'); r.oninput = () => { halte(); stelle(+r.value); }; const play = knopf('Abspielen', spiele, { haupt: true }), sp = d => knopf(`${d > 0 ? '+' : '−'}${String(Math.abs(d)).replace('.', ',')} s`, () => { halte(); stelle(z.t + d); }); play.classList.add('cplay');
      t.push(el, r, reihe(play, neu('span', '', 'czeit')), reihe(sp(-5), sp(-0.5), sp(0.5), sp(5), knopf('Hier teilen', () => aendere(F.teile(z.l, z.t)))), reihe(knopf('Rückgängig', () => { const v = z.zurueck.pop(); if (v) aendere(v, { merken: false }); }, { warum: z.zurueck.length ? '' : 'Noch nichts geändert' }), knopf('Original', async () => { if (await ctx.frage({ titel: 'Zurück zum Original?', text: 'Alle Schnitte an diesem Video werden verworfen. «Rückgängig» holt sie zurück.', ja: 'Zurücksetzen' })) aendere(F.neueListe(z.quelle, z.sek), { t: 0, wahl: null }); }, { warum: un ? 'Ist schon das Original' : '' })),
        streifen(), ...(z.wahl?.[0] === 'teil' ? [teil(z.wahl[1])] : []), stueck(), einblendungen(), auswahlkorb()); for (const x of p) t.push(neu('p', x, 'rot'));
      t.push(neu('p', 'Untertitel sind fest im Bild. Unter einem darübergelegten Bild sieht man sie nicht.', 'leise'), reihe(knopf('Video erstellen', async () => { if (await ctx.sende({ film: structuredClone(z.l) }, 'Video erstellen?', `${name(z.quelle)}, neu ${zeit(g)} lang. Dauert rund ${hoch() ? '5' : '15'} Minuten und kostet keine Credits. Das Original und das Video auf YouTube bleiben, wie sie sind.`)) { z.m = 'Wird in der Cloud erstellt. Es erscheint danach hier und beim Publisher.'; zeichne(); } }, { haupt: true, warum: p[0] || (un ? 'Noch nichts geändert' : w) })), ...(w && !un ? [neu('p', w, 'leise')] : []), ...fertig());
    }
    wurzel.replaceChildren(...t); if (el) { male(); anzeige(); document.fonts?.load?.('600 30px "Cormorant Garamond"').then(male).catch(() => {}); }
  }
  /** Neues aus dem Studio ist vielleicht noch nicht geladen. */
  async function zeige() { const f = A.korb().filter(q => !A.finde(q)); if (f.length) await Promise.all([...new Set(f.map(q => zerlege(q)[0]))].map(x => A.stoff(x).catch(() => null))); if (!z.spielt) zeichne(); }
  return { zeige, halte, oeffne: q => { if (z.quelle !== q || !z.l) return oeffne(q); zeichne(); }, ruhig: () => !z.spielt && !z.laedt && !(document.activeElement?.matches('input,textarea,select') && wurzel.contains(document.activeElement)) };
}

/** Schneideraum: wartende Folge (szenenweise) oder fertiges Video. */
export function erstelleSchneideraum(wurzel, ctx) {
  const kopf = neu('div'), a = neu('div'), b = neu('div'), cutter = erstelleCutter(a, ctx), film = erstelleFilmschnitt(b, ctx); let art = ''; for (const x of [kopf, a, b]) x.className = 'platz'; wurzel.replaceChildren(kopf, a, b);
  const wartet = () => ctx.pakete.liste().some(p => ['bilder', 'schnitt'].includes(p.stand)), halte = () => { cutter.halte(); film.halte(); };
  function zeige() {
    const jetzt = art || (wartet() ? 'folge' : 'film'); kopf.replaceChildren(reihe(...[['folge', 'Wartende Folge'], ['film', 'Fertiges Video']].map(([k, t]) => { const x = knopf(t, () => { halte(); art = k; zeige(); }); x.setAttribute('aria-pressed', jetzt === k); return x; })));
    a.hidden = jetzt !== 'folge'; b.hidden = jetzt !== 'film'; (jetzt === 'folge' ? cutter : film).zeige();
  }
  return { zeige, halte, ruhig: () => cutter.ruhig() && film.ruhig(), vorbereiten(t) { halte(); art = 'folge'; zeige(); return cutter.vorbereiten(t); }, oeffne(q) { halte(); art = 'film'; const p = film.oeffne(q); zeige(); return p; } };
}
