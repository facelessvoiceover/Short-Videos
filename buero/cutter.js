// Arbeitsplatz Cutter: Zeitleiste und Vorschau. Gespeichert wird nur die Schnittliste, das Original bleibt erhalten.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import * as S from './schnitt.js';

const uhr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const auswahl = (werte, wert) => { const s = neu('select'); for (const [w, t] of werte) s.append(Object.assign(neu('option', t), { value: w })); s.value = wert; return s; };

/** ctx: pakete, db(), frage(), sende(), warum(), stopp(schritt), stand(), meldung */
export function erstelleCutter(wurzel, ctx) {
  const z = { folge: '', d: null, l: null, i: 0, t: 0, spielt: false, zurueck: [], fehler: '', laedt: false }; let quellen = [], start = 0, takt = 0, sicher = 0, el = null;
  const M = () => z.d.szenen, bilder = new Map();
  async function oeffne(folge) {
    halte(); Object.assign(z, { folge, d: null, l: null, i: 0, t: 0, zurueck: [], fehler: '', laedt: true }); zeichne();
    try {
      const d = await ctx.pakete.hole(folge); if (z.folge !== folge) return; if (!Object.keys(d.szenen).length) throw new Error('Diese Folge hat noch keine Bilder und keinen Ton.');
      const e = await ctx.db()?.doc(`entwuerfe/${folge}`).get().catch(() => null), gut = l => l && !S.pruefe(l, d.szenen).fehler.length ? structuredClone(l) : null;
      z.d = d; const w = e?.exists ? e.data() : null; z.l = gut(w?.liste && S.passeAn(w.liste, d.szenen, w.dauern)) || gut(d.schnitt) || S.standard(d.szenen);
      await Promise.all(Object.entries(d.szenen).map(async ([k, s]) => { const b = new Image(); b.src = s.bild; await b.decode().catch(() => {}); bilder.set(k, b); }));
    } catch (x) { z.fehler = `Folge nicht lesbar: ${String(x?.message || x).slice(0, 160)}`; } finally { if (z.folge === folge) { z.laedt = false; zeichne(); } }
  }
  function aendere(neuL, merken = true) { if (neuL === z.l) return; halte(); if (merken) z.zurueck = [...z.zurueck.slice(-40), z.l]; z.l = neuL; z.i = Math.min(z.i, z.l.clips.length - 1); z.t = Math.min(z.t, S.zeiten(z.l).gesamt); speichere(); zeichne(); }
  function speichere() { clearTimeout(sicher); const f = z.folge, l = z.l, dauern = Object.fromEntries(Object.entries(M()).map(([k, s]) => [k, s.dauer])); sicher = setTimeout(() => ctx.db()?.doc(`entwuerfe/${f}`).set({ liste: structuredClone(l), dauern, zeit: new Date().toISOString() }).catch(() => { z.fehler = 'Der Entwurf liess sich nicht speichern.'; }), 800); }

  // ---- Vorschau
  function male() {
    if (!el) return; const c = el.getContext('2d'), W = 960, H = 540, b = S.beiZeit(z.l, z.t), papier = a => { c.globalAlpha = a; c.fillStyle = '#f5ecdd'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }; papier(1);
    const karte = (k, felder) => { c.textAlign = 'center'; for (const [n, y, g, f] of felder) if (k[n]) { c.fillStyle = f; c.font = `${g}px "Cormorant Garamond",Georgia,serif`; c.fillText(k[n], W / 2, y, W - 120); } };
    const [t0, e0] = z.d.karten, gold = '#966e28', dunkel = '#201c1a';
    if (b.art === 'titel') return karte({ ...t0, ...z.l.titel }, [['l1', 190, 32, gold], ['l2', 262, 60, dunkel], ['l3', 330, 29, dunkel]]);
    if (b.art === 'ende') return karte({ ...e0, ...z.l.ende }, [['l1', 190, 29, gold], ['l2', 254, 52, dunkel], ['l3', 326, 26, dunkel], ['l4', 390, 23, gold]]);
    const x = z.l.clips[b.i], s = b.z, lang = s.vor + s.ton + s.nach + s.wisch, zoom = s.z0 + (s.z1 - s.z0) * Math.min(1, b.rest / lang), bild = bilder.get(x.bild || x.szene);
    if (!s.weiter) c.globalAlpha = Math.min(1, b.rest / 1.5); if (bild?.naturalWidth) c.drawImage(bild, W / 2 * (1 - zoom), H / 2 * (1 - zoom), W * zoom, H * zoom); c.globalAlpha = 1;
    const w = s.wisch ? (b.rest - (lang - s.wisch)) / s.wisch : 0;
    if (w > 0) { if (x.uebergang === 'blende') papier(w); else { const g = c.createLinearGradient(W * w * 1.3 - W * 0.3, 0, W * w * 1.3, 0); g.addColorStop(0, '#f5ecdd'); g.addColorStop(1, '#f5ecdd00'); c.fillStyle = g; c.fillRect(0, 0, W, H); } }
    const cue = (z.l.untertitel ?? true) && S.cues(x, M()).find(([a, e]) => b.rest - s.vor >= a - 0.1 && b.rest - s.vor < e);
    if (cue) { c.font = '23px "Cormorant Garamond",Georgia,serif'; const zl = []; let r = ''; for (const o of cue[2].split(' ')) { if (r && c.measureText(`${r} ${o}`).width > W - 210) { zl.push(r); r = o; } else r = r ? `${r} ${o}` : o; } zl.push(r);
      const h = zl.length * 30 + 18, br = Math.max(...zl.map(q => c.measureText(q).width)) + 40; c.fillStyle = '#181411aa'; c.beginPath(); c.roundRect((W - br) / 2, H - 35 - h, br, h, 11); c.fill(); c.fillStyle = '#faf3e4'; c.textAlign = 'center'; zl.forEach((q, i) => c.fillText(q, W / 2, H - 35 - h + 30 + i * 30)); }
  }
  function zeit() { const g = S.zeiten(z.l); const s = wurzel.querySelector('.czeit'), r = wurzel.querySelector('.cleiste'); if (s) s.textContent = `${uhr(z.t)} von ${uhr(g.gesamt)}`; if (r) r.value = z.t; const b = S.beiZeit(z.l, z.t); wurzel.querySelectorAll('.streifen button').forEach((k, i) => k.toggleAttribute('data-laeuft', b.art === 'clip' && b.i === i)); }
  function halte() { cancelAnimationFrame(takt); for (const q of quellen) try { q.stop(); } catch { /* schon fertig */ } quellen = []; z.spielt = false; const k = wurzel.querySelector('.cplay'); if (k) k.textContent = 'Abspielen'; }
  async function spiele() {
    if (z.spielt) return halte(); const k = ctx.pakete.kontext(); await k.resume(); const g = S.zeiten(z.l), l = z.l; if (z.t >= g.gesamt - 0.1) z.t = 0;
    z.spielt = true; wurzel.querySelector('.cplay').textContent = 'Lädt Ton …'; const ab = g.clips.map((c, i) => [c, l.clips[i]]).filter(([c]) => c.start + c.vor + c.ton > z.t);
    let puf; try { puf = await Promise.all(ab.map(([, x]) => ctx.pakete.puffer(M()[x.szene]))); } catch { z.spielt = false; z.fehler = 'Der Ton liess sich nicht laden.'; return zeichne(); }
    if (!z.spielt || z.l !== l) return; const laut = k.createGain(); laut.gain.value = l.stimme ?? 1; laut.connect(k.destination); start = k.currentTime + 0.08 - z.t;
    ab.forEach(([c, x], i) => { const q = k.createBufferSource(), wo = c.start + c.vor, rein = Math.max(0, z.t - wo); q.buffer = puf[i]; q.connect(laut); q.start(start + wo + rein, x.von + rein, c.ton - rein); quellen.push(q); });
    wurzel.querySelector('.cplay').textContent = 'Anhalten';
    const lauf = () => { if (!z.spielt) return; z.t = Math.max(z.t, k.currentTime - start); if (!wurzel.isConnected || wurzel.hidden || z.t >= g.gesamt) { z.t = Math.min(z.t, g.gesamt); return halte(); } male(); zeit(); takt = requestAnimationFrame(lauf); }; lauf();
  }

  // ---- Bedienung
  function streifen() {
    const s = neu('div', null, 'streifen'), g = S.zeiten(z.l); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Zeitleiste');
    z.l.clips.forEach((c, i) => { const b = knopf('', () => { halte(); z.i = i; z.t = g.clips[i].start + (g.clips[i].weiter ? 0 : 1.6); zeichne(); }); b.style.width = `${Math.max(64, g.clips[i].ton * 3.2)}px`; b.style.backgroundImage = `url(${M()[c.bild || c.szene].bild})`; b.setAttribute('aria-pressed', i === z.i); b.setAttribute('aria-label', `Teil ${i + 1}, Szene ${+c.szene}, ${Math.round(g.clips[i].ton)} Sekunden`); b.append(neu('span', `${+c.szene}`)); s.append(b); }); return s;
  }
  function teil() {
    const i = z.i, c = z.l.clips[i], s = M()[c.szene], n = z.l.clips.length, box = neu('div', null, 'kasten'), set = w => aendere(S.setze(z.l, i, w));
    const punkte = [...new Set([0, ...s.cues.map(q => S.raste(q[0], s)), s.dauer])].sort((a, b) => a - b), satz = t => (s.cues.find(q => q[0] + 0.05 >= t) || s.cues.at(-1))?.[2].slice(0, 34) || '';
    const von = auswahl(punkte.filter(t => c.bis - t >= 1).map(t => [t, `${uhr(t)}  ${satz(t)}`]), c.von), bis = auswahl(punkte.filter(t => t - c.von >= 1).map(t => [t, t === s.dauer ? `${uhr(t)}  Schluss` : `${uhr(t)}  vor «${satz(t)}»`]), c.bis);
    const zoom = auswahl([['aus', 'Kein Zoom'], ['rein', 'Langsam näher'], ['raus', 'Langsam weiter weg']], c.zoom), ueb = auswahl([['wischen', 'Wischen'], ['blende', 'Ausblenden'], ['hart', 'Harter Schnitt']], c.uebergang), bild = auswahl(Object.keys(M()).sort().map(k => [k, k === c.szene ? 'Eigenes Bild' : `Bild aus Szene ${+k}`]), c.bild || c.szene);
    von.onchange = () => set({ von: +von.value }); bis.onchange = () => set({ bis: +bis.value }); zoom.onchange = () => set({ zoom: zoom.value }); ueb.onchange = () => set({ uebergang: ueb.value }); bild.onchange = () => set({ bild: bild.value === c.szene ? null : bild.value });
    const g = S.zeiten(z.l).clips[i], hier = c.von + z.t - g.start - g.vor, kann = hier > c.von && hier < c.bis && S.teile(z.l, i, hier, M()) !== z.l;
    box.append(neu('h3', `Teil ${i + 1}: Szene ${+c.szene}${z.d.kapitel[c.szene] ? `, ${z.d.kapitel[c.szene]}` : ''}`),
      reihe(knopf('Nach vorn', () => { const l = S.schiebe(z.l, i, i - 1); z.i = i - 1; aendere(l); }, { warum: i ? '' : 'Ist schon der erste Teil' }), knopf('Nach hinten', () => { const l = S.schiebe(z.l, i, i + 1); z.i = i + 1; aendere(l); }, { warum: i < n - 1 ? '' : 'Ist schon der letzte Teil' }), knopf('Hier teilen', () => aendere(S.teile(z.l, i, hier, M())), { warum: kann ? '' : 'Zuerst in der Vorschau an die gewünschte Stelle dieses Teils gehen' }), knopf('Löschen', () => aendere(S.loesche(z.l, i)), { warum: n > 1 ? '' : 'Ein Teil muss bleiben' })),
      reihe(feld('Beginnt bei', von), feld('Endet bei', bis)), reihe(feld('Zoom', zoom), feld('Übergang danach', ueb), feld('Bild', bild)));
    const u = neu('details'), ui = neu('div'); u.append(neu('summary', 'Untertitel dieses Teils'), ui); const aus = eingabe('checkbox', ''), al = neu('label', ' Untertitel zeigen'); aus.checked = !c.stumm; al.prepend(aus); aus.onchange = () => set({ stumm: aus.checked ? null : true }); ui.append(al);
    for (const [, , t, k] of S.cues({ ...c, stumm: false }, M())) { const e = eingabe('text', t, { maxLength: 140 }); e.setAttribute('aria-label', 'Untertitel'); e.onchange = () => { const x = { ...(z.l.clips[i].texte || {}) }; if (e.value.trim() === s.cues[k][2]) delete x[k]; else x[k] = e.value.trim(); set({ texte: Object.keys(x).length ? x : null }); }; ui.append(e); }
    u.open = z.uAuf; u.ontoggle = () => { z.uAuf = u.open; }; ui.classList.add('utexte'); box.append(u); return box;
  }
  function ganzes() {
    const d = neu('details'), box = neu('div'); d.append(neu('summary', 'Titel, Schluss, Musik und Lautstärke'), box); d.open = z.gAuf; d.ontoggle = () => { z.gAuf = d.open; };
    const global = w => aendere({ ...structuredClone(z.l), ...w });
    [['titel', 'Titelkarte', ['l1', 'l2', 'l3']], ['ende', 'Schlusskarte', ['l1', 'l2', 'l3', 'l4']]].forEach(([n, name, fs], j) => { box.append(neu('h3', name)); fs.forEach((f, q) => { const e = eingabe('text', { ...z.d.karten[j], ...z.l[n] }[f], { maxLength: 80 }); e.onchange = () => global({ [n]: { ...z.l[n], [f]: e.value.trim() } }); box.append(feld(`Zeile ${q + 1}`, e)); });
      const s = auswahl([5, 6, 7, 8, 9, 10, 12, 15].map(x => [x, `${x} Sekunden`]), z.l[n]?.dauer ?? 9); s.onchange = () => global({ [n]: { ...z.l[n], dauer: +s.value } }); box.append(feld('Dauer', s)); });
    const regler = (n, name, lo, hi) => { const e = eingabe('range', z.l[n] ?? 1, { min: lo, max: hi, step: 0.05 }); e.value = z.l[n] ?? 1; const p = neu('small', `${Math.round(e.value * 100)} %`, 'leise'); e.oninput = () => { p.textContent = `${Math.round(e.value * 100)} %`; }; e.onchange = () => global({ [n]: +e.value }); return feld(name, e, p); };
    const ut = eingabe('checkbox', ''), ul = neu('label', ' Untertitel im ganzen Video'); ut.checked = z.l.untertitel ?? true; ul.prepend(ut); ut.onchange = () => global({ untertitel: ut.checked });
    box.append(reihe(regler('stimme', 'Stimme', 0.5, 1.2), regler('musik', 'Musik', 0, 2)), neu('p', 'Die Musik hörst du erst im fertigen Video.', 'leise'), ul); return d;
  }
  function zeichne() {
    const l = ctx.pakete.liste().filter(p => ['bilder', 'schnitt'].includes(p.stand)), teile = [neu('h2', 'Schnittplatz')]; el = null;
    if (!l.length) teile.push(neu('p', 'Hier liegt noch keine Folge. Stelle unten «Auf mich warten» ein, dann landet die nächste Folge vor dem Hochladen hier.'), neu('p', 'Folgen 1 bis 4 lassen sich nicht schneiden, ihre einzelnen Bilder und Tonspuren sind nicht gespeichert.', 'leise'));
    else {
      if (!l.some(p => p.id === z.folge)) { oeffne(l.at(-1).id); return; }
      if (l.length > 1) { const s = auswahl(l.map(p => [p.id, p.id]), z.folge); s.onchange = () => oeffne(s.value); teile.push(feld('Folge', s)); }
      if (z.laedt) teile.push(neu('p', 'Bilder und Ton werden geladen …', 'leise'));
      if (z.fehler) teile.push(neu('p', z.fehler, 'rot'), ...(z.d ? [] : [reihe(knopf('Nochmals laden', () => oeffne(z.folge)))]));
      if (z.d) {
        const p = S.pruefe(z.l, M()), w = ctx.warum(), g = S.zeiten(z.l); el = Object.assign(neu('canvas', null, 'cbild'), { width: 960, height: 540 }); el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Vorschau');
        const r = eingabe('range', z.t, { min: 0, max: g.gesamt, step: 0.1 }); r.className = 'cleiste'; r.value = z.t; r.setAttribute('aria-label', 'Zeit im Video'); r.oninput = () => { halte(); z.t = +r.value; const b = S.beiZeit(z.l, z.t); if (b.art === 'clip') z.i = b.i; male(); zeit(); }; r.onchange = () => zeichne();
        const play = knopf('Abspielen', spiele, { haupt: true }); play.classList.add('cplay');
        teile.push(neu('p', `${z.d.label}: ${z.d.titel}`), el, r, reihe(play, neu('span', '', 'czeit'), knopf('Rückgängig', () => { const v = z.zurueck.pop(); if (v) aendere(v, false); }, { warum: z.zurueck.length ? '' : 'Noch nichts geändert' }), knopf('Original', async () => { if (await ctx.frage({ titel: 'Zurück zum Original?', text: 'Alle Schnitte an dieser Folge werden verworfen. «Rückgängig» holt sie zurück.', ja: 'Zurücksetzen' })) aendere(S.standard(M())); })), streifen(), teil(), ganzes());
        for (const x of [...p.fehler, ...p.warnungen]) teile.push(neu('p', x, 'rot'));
        const gleich = JSON.stringify(z.d.schnitt || S.standard(M())) === JSON.stringify(z.l), fertig = ctx.pakete.stand(z.folge)?.stand === 'schnitt';
        teile.push(reihe(knopf('Video erstellen', async () => { if (await ctx.sende({ schnitt: { folge: z.folge, liste: z.l } }, 'Video erstellen?', [`Länge ${uhr(g.gesamt)}. Dauert rund 15 Minuten, kostet keine ElevenLabs-Credits.`, ...p.warnungen].join('\n'))) zeichne(); }, { haupt: true, warum: p.fehler[0] || (gleich && fertig ? 'Dieses Video ist schon erstellt' : w) })),
          neu('p', gleich && fertig ? 'Dieses Video ist fertig. Hochladen kannst du es beim Publisher.' : w || 'Hochgeladen wird erst, wenn du es beim Publisher freigibst.', 'leise'));
      }
    }
    teile.push(ctx.stopp('schnitt'), ...ctx.stand()); wurzel.replaceChildren(...teile); if (el) { male(); zeit(); document.fonts?.ready.then(male); wurzel.querySelector('.streifen [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  }
  return { async vorbereiten(t) { if (z.folge !== t.folge || !z.d) await oeffne(t.folge); const i = z.l?.clips.findIndex(c => c.szene === t.szene) ?? -1; if (i < 0) return; const c = S.zeiten(z.l).clips[i]; halte(); z.i = i; z.t = c.start + (c.weiter ? 0 : 1.6); zeichne(); }, zeige: zeichne, halte, ruhig: () => !z.spielt && !(document.activeElement?.matches('input,textarea,select') && wurzel.contains(document.activeElement)) };
}
