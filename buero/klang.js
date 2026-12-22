// Leise Bürogeräusche, im Browser erzeugt (keine Dateien). Startet nur nach einem Klick.
export function erstelleKlang() {
  let k = null, laut = null, regen = null, wetter = 'klar', donner = 0, tippt = false, uhr = null, puffer = null;
  const stoss = (f, dauer, staerke, art = 'bandpass') => { const q = k.createBufferSource(), fi = k.createBiquadFilter(), g = k.createGain(), t = k.currentTime; q.buffer = puffer; fi.type = art; fi.frequency.value = f; g.gain.setValueAtTime(staerke, t); g.gain.exponentialRampToValueAtTime(1e-4, t + dauer); q.connect(fi).connect(g).connect(laut); q.start(t, Math.random()); q.stop(t + dauer); };
  const ton = (f, start, staerke) => { const o = k.createOscillator(), g = k.createGain(), t = k.currentTime + start; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(staerke, t + 0.02); g.gain.exponentialRampToValueAtTime(1e-4, t + 1.4); o.connect(g).connect(laut); o.start(t); o.stop(t + 1.5); };
  const takt = () => { if (tippt && Math.random() < 0.75) stoss(1700 + Math.random() * 900, 0.05, 0.1); else if (Math.random() < 0.012) stoss(3200, 0.25, 0.03); if (wetter === 'sturm' && k.currentTime > donner) { if (donner) stoss(90, 3.2, 0.5, 'lowpass'); donner = k.currentTime + 25 + Math.random() * 40; } uhr = setTimeout(takt, 90 + Math.random() * 160); };
  return {
    an() {
      if (!k) {
        k = new AudioContext(); laut = k.createGain(); laut.gain.value = 0.5; laut.connect(k.destination);
        puffer = k.createBuffer(1, k.sampleRate * 3, k.sampleRate); const a = puffer.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
        const r = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain(); r.buffer = puffer; r.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.05; r.connect(f).connect(g).connect(laut); r.start();
        const q = k.createBufferSource(), h = k.createBiquadFilter(); regen = k.createGain(); q.buffer = puffer; q.loop = true; h.type = 'highpass'; h.frequency.value = 2200; regen.gain.value = 0; q.connect(h).connect(regen).connect(laut); q.start(); this.wetter(wetter);
      }
      k.resume(); clearTimeout(uhr); takt();
    },
    aus() { clearTimeout(uhr); k?.suspend(); },
    wetter(w) { wetter = w; regen?.gain.setTargetAtTime({ regen: 0.045, sturm: 0.08 }[w] || 0, k.currentTime, 1.5); },
    glocke() { if (k?.state === 'running') for (let i = 0; i < 5; i++) for (const [f, l] of [[262, 0.12], [524, 0.06], [629, 0.05], [786, 0.03]]) ton(f, 0.8 + i * 1.2, l); },
    arbeit(ja) { tippt = ja; },
    zeichen(art) { if (k?.state === 'running') (art === 'problem' ? [392, 311] : [523, 659, 784]).forEach((f, i) => ton(f, i * 0.16, 0.09)); },
  };
}
