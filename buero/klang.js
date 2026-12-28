// Leise Bürogeräusche, im Browser erzeugt (keine Dateien). Startet nur nach einem Klick.
export function erstelleKlang() {
  let k = null, laut = null, regen = null, wetter = 'klar', donner = 0, tippt = false, uhr = null, puffer = null;
  const stoss = (f, dauer, staerke, art = 'bandpass') => { const q = k.createBufferSource(), fi = k.createBiquadFilter(), g = k.createGain(), t = k.currentTime; q.buffer = puffer; fi.type = art; fi.frequency.value = f; g.gain.setValueAtTime(staerke, t); g.gain.exponentialRampToValueAtTime(1e-4, t + dauer); q.connect(fi).connect(g).connect(laut); q.start(t, Math.random()); q.stop(t + dauer); };
  const ton = (f, start, staerke) => { const o = k.createOscillator(), g = k.createGain(), t = k.currentTime + start; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(staerke, t + 0.02); g.gain.exponentialRampToValueAtTime(1e-4, t + 1.4); o.connect(g).connect(laut); o.start(t); o.stop(t + 1.5); };
  const takt = () => { if (tippt && Math.random() < 0.75) stoss(1700 + Math.random() * 900, 0.05, 0.1); else if (Math.random() < 0.012) stoss(3200, 0.25, 0.03); if (wetter === 'sturm' && k.currentTime > donner) { if (donner) stoss(90, 3.2, 0.5, 'lowpass'); donner = k.currentTime + 25 + Math.random() * 40; } uhr = setTimeout(takt, 90 + Math.random() * 160); };
  // Einzelne Töne nach einem Klick im Rundgang klingen auch bei ausgeschaltetem Ton. Danach ist es wieder still
  let an = false, still = null; const kurz = (dauer, tu, immer = true) => { if (!an && !immer) return; try { if (!k) api.baue(); k.resume(); clearTimeout(still); if (!an) still = setTimeout(() => { if (!an) k.suspend(); }, dauer * 1000 + 400); tu(); } catch { /* ohne Ton weiter */ } };
  const MELODIE = [[392, 0], [440, 0.5], [392, 0.75], [330, 1], [392, 2], [440, 2.5], [392, 2.75], [330, 3], [587, 4], [587, 5], [494, 5.5], [523, 6.2], [523, 7.2], [392, 7.7]];
  const SCHRITT = { holz: [210, 0.09, 0.2], stein: [900, 0.05, 0.09], schnee: [1500, 0.16, 0.07], kies: [2300, 0.1, 0.09], gras: [420, 0.1, 0.12], wasser: [520, 0.3, 0.14] };
  const SPIEL = { abschlag: () => { stoss(2600, 0.05, 0.55); stoss(700, 0.09, 0.4); }, putt: () => stoss(1500, 0.05, 0.3), aufprall: s => stoss(240, 0.11, 0.35 * s, 'lowpass'), baum: () => stoss(480, 0.09, 0.4), platsch: () => stoss(700, 0.45, 0.35), loch: () => { for (let i = 0; i < 4; i++) setTimeout(() => k.state === 'running' && stoss(900 - i * 90, 0.05, 0.3), i * 55); ton(784, 0.3, 0.07); ton(1046, 0.45, 0.07); }, dribbel: s => { stoss(120, 0.12, 0.7 * s, 'lowpass'); stoss(420, 0.05, 0.16 * s); }, wurf: () => stoss(1200, 0.12, 0.05), netz: () => stoss(3600, 0.28, 0.2, 'highpass'), ring: s => { ton(523, 0, 0.05 * s); stoss(1300, 0.09, 0.3 * s); }, brett: s => stoss(330, 0.12, 0.5 * s), klack: () => { stoss(1900, 0.04, 0.5); stoss(950, 0.05, 0.3); } };
  let nass = null, nassSoll = 0;
  const api = {
    /** Töne der Spiele. «brunnen» ist das Rauschen, dessen Stärke mit dem Abstand sinkt. */
    spiel(name, s = 1) { if (name === 'brunnen') { nassSoll = s; nass?.gain.setTargetAtTime(s * 0.16, k.currentTime, 0.3); return; } if (SPIEL[name]) kurz(0.8, () => SPIEL[name](Math.max(0.1, s))); },
    /** Anfang von «Stille Nacht» (Gruber, 1818, gemeinfrei). */
    klavier() { kurz(10, () => { for (const [f, t] of MELODIE) { ton(f, t * 0.95, 0.16); ton(f * 2, t * 0.95, 0.03); } for (const [f, t] of [[131, 0], [131, 2], [98, 4], [131, 6.2]]) { ton(f, t * 0.95, 0.1); ton(f * 1.5, t * 0.95, 0.05); } }); },
    laeute() { kurz(8, () => { for (let i = 0; i < 4; i++) for (const [f, l] of [[262, 0.16], [524, 0.08], [629, 0.06], [786, 0.04]]) ton(f, 0.25 + i * 1.3, l); }); },
    schritt(art, stark) { const s = SCHRITT[art] || SCHRITT.stein; kurz(0.3, () => stoss(s[0] * (0.9 + Math.random() * 0.2), s[1], s[2] * stark, art === 'holz' ? 'lowpass' : 'bandpass'), false); },
    schnurr() { kurz(2, () => { for (let i = 0; i < 26; i++) setTimeout(() => k.state === 'running' && stoss(95, 0.06, i % 13 < 9 ? 0.5 : 0.2, 'lowpass'), i * 65); }); }, platsch() { kurz(0.6, () => { stoss(700, 0.35, 0.3); ton(1046, 0, 0.04); }); }, zisch() { kurz(1, () => { stoss(3000, 0.7, 0.1, 'highpass'); stoss(160, 0.4, 0.2, 'lowpass'); }); }, streich() { kurz(0.5, () => stoss(4200, 0.35, 0.12)); },
    an() { an = true; clearTimeout(still); this.baue(); k.resume(); clearTimeout(uhr); takt(); },
    baue() {
      if (!k) {
        k = new AudioContext(); laut = k.createGain(); laut.gain.value = 0.5; laut.connect(k.destination);
        puffer = k.createBuffer(1, k.sampleRate * 3, k.sampleRate); const a = puffer.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
        const r = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain(); r.buffer = puffer; r.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.05; r.connect(f).connect(g).connect(laut); r.start();
        const q = k.createBufferSource(), h = k.createBiquadFilter(); regen = k.createGain(); q.buffer = puffer; q.loop = true; h.type = 'highpass'; h.frequency.value = 2200; regen.gain.value = 0; q.connect(h).connect(regen).connect(laut); q.start(); this.wetter(wetter);
        const u = k.createBufferSource(), m = k.createBiquadFilter(); nass = k.createGain(); u.buffer = puffer; u.loop = true; u.playbackRate.value = 0.83; m.type = 'bandpass'; m.frequency.value = 1500; m.Q.value = 0.45; nass.gain.value = nassSoll * 0.16; u.connect(m).connect(nass).connect(laut); u.start();
      }
    },
    aus() { an = false; clearTimeout(uhr); k?.suspend(); },
    wetter(w) { wetter = w; regen?.gain.setTargetAtTime({ regen: 0.045, sturm: 0.08 }[w] || 0, k.currentTime, 1.5); },
    glocke() { if (an && k?.state === 'running') for (let i = 0; i < 5; i++) for (const [f, l] of [[262, 0.12], [524, 0.06], [629, 0.05], [786, 0.03]]) ton(f, 0.8 + i * 1.2, l); },
    arbeit(ja) { tippt = ja; },
    zeichen(art) { if (an && k?.state === 'running') (art === 'problem' ? [392, 311] : [523, 659, 784]).forEach((f, i) => ton(f, i * 0.16, 0.09)); },
  };
  return api;
}
