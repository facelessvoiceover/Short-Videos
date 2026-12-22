// Figuren mit Knien und Ellbogen. Jedes Glied ist ein verschmolzenes Objekt.
import * as T from './vendor/three.module.js';
import { Kit, FARBE as F } from './bauteile.js';

// frisur: kurz, dutt, bob, locken, lang · jacke: hemd, blazer, rolli, schuerze, weste
export const LOOK = {
  plan: { haut: 0xeac0a0, haar: 0x3a261a, frisur: 'kurz', jacke: 'blazer', oben: 0x2f4a5a, innen: 0xf6f0e4, hose: 0xb9a68a },
  credits: { haut: 0xe2b18c, haar: 0xc9c4bd, frisur: 'kurz', jacke: 'weste', oben: 0x5a4636, innen: 0xe9eef0, hose: 0x3b3a3d, brille: 1 },
  skript: { haut: 0x8f5d3d, haar: 0x17110e, frisur: 'dutt', jacke: 'rolli', oben: 0xa5553a, hose: 0x2b3440 },
  studio: { haut: 0xf1cdb3, haar: 0x8a4526, frisur: 'bob', jacke: 'schuerze', oben: 0xf6f0e4, innen: 0x7d8a6a, hose: 0x4a4038 },
  schnitt: { haut: 0xc08a60, haar: 0x231711, frisur: 'locken', jacke: 'hemd', oben: 0x39544c, hose: 0x2c2a28, kopfhoerer: 1 },
  pruefung: { haut: 0xeac0a0, haar: 0xb98238, frisur: 'lang', jacke: 'blazer', oben: 0xcdb898, innen: 0x2c2a28, hose: 0x3b3a3d, brille: 1 },
  upload: { haut: 0x744629, haar: 0x15100d, frisur: 'kurz', jacke: 'blazer', oben: 0xc79a4b, innen: 0x2b3440, hose: 0x2b3440 },
  shorts: { haut: 0xf1cdb3, haar: 0xe0b364, frisur: 'bob', jacke: 'hemd', oben: 0xc98f86, hose: 0x51607a },
  analyse: { haut: 0xd9a57d, haar: 0x2a1c14, frisur: 'lang', jacke: 'weste', oben: 0x7d8a6a, innen: 0xf6f0e4, hose: 0x6d5a45 },
  community: { haut: 0xa56c45, haar: 0x3a1f16, frisur: 'locken', jacke: 'rolli', oben: 0xd8b36a, hose: 0x3d4a3c },
  shop: { haut: 0xeac0a0, haar: 0x4a2f20, frisur: 'dutt', jacke: 'schuerze', oben: 0xdcd3c2, innen: 0x6d472e, hose: 0x2b3440 },
};
const HUEFTE = 0.92;
function glied(eltern, x, y, z, baue) { const g = new T.Group(); g.position.set(x, y, z); eltern.add(g); const k = new Kit(); baue(k); k.an(g); return g; }

export function baueFigur(id) {
  const l = LOOK[id], g = new T.Group(), rumpf = new T.Group(); rumpf.position.y = HUEFTE; g.add(rumpf);
  const arm = l.jacke === 'weste' ? l.innen : l.jacke === 'schuerze' ? l.oben : l.oben;
  const koerper = glied(rumpf, 0, 0, 0, k => {
    const haupt = l.jacke === 'weste' || l.jacke === 'schuerze' ? (l.jacke === 'weste' ? l.innen : l.oben) : l.oben;
    k.kapsel(0.175, 0.3, haupt, 0, 0.31, 0, { s: [1.18, 1, 0.82] }).kapsel(0.165, 0.04, l.hose, 0, 0.03, 0, { s: [1.12, 0.95, 0.88] });
    k.rohr(0.062, 0.07, 0.14, l.jacke === 'rolli' ? l.oben : l.haut, 0, 0.66, 0);
    if (l.jacke === 'blazer') { k.box(0.13, 0.36, 0.03, l.innen, 0, 0.42, 0.138, { r: [-0.08, 0, 0] }); for (const s of [-1, 1]) k.box(0.075, 0.34, 0.03, new T.Color(l.oben).multiplyScalar(0.8).getHex(), s * 0.072, 0.43, 0.15, { r: [-0.08, 0, s * -0.22] }); k.kapsel(0.18, 0.12, l.oben, 0, 0.08, 0, { s: [1.17, 0.8, 0.9] }); }
    if (l.jacke === 'weste') { k.kapsel(0.18, 0.2, l.oben, 0, 0.24, 0, { s: [1.18, 1, 0.86] }); k.box(0.1, 0.16, 0.03, l.innen, 0, 0.5, 0.135); for (let i = 0; i < 3; i++) k.kugel(0.012, F.messing, 0, 0.18 + i * 0.09, 0.158, { m: 'metall' }); }
    if (l.jacke === 'schuerze') { k.box(0.27, 0.62, 0.035, l.innen, 0, 0.17, 0.15, { k: 0.02 }); for (const s of [-1, 1]) k.box(0.03, 0.24, 0.02, l.innen, s * 0.1, 0.55, 0.125, { r: [-0.25, 0, 0] }); k.box(0.15, 0.09, 0.02, new T.Color(l.innen).multiplyScalar(0.8).getHex(), 0, 0.14, 0.172); }
    if (l.jacke === 'hemd') { k.box(0.018, 0.4, 0.02, F.creme, 0, 0.36, 0.148); for (const s of [-1, 1]) k.box(0.075, 0.035, 0.05, l.oben, s * 0.045, 0.6, 0.075, { r: [0.5, 0, s * 0.45] }); }
  });
  const kopf = glied(rumpf, 0, 0.88, 0, k => {
    k.kugel(0.2, l.haut, 0, 0, 0, { s: [0.93, 1.08, 0.97] }).kugel(0.028, l.haut, 0, -0.025, 0.197, { s: [0.8, 1, 0.9] });
    for (const s of [-1, 1]) { k.kugel(0.035, l.haut, s * 0.186, -0.01, 0); k.kugel(0.021, 0x241a16, s * 0.07, 0.025, 0.18, { s: [0.9, 1.2, 0.6] }); k.box(0.062, 0.012, 0.014, l.haar, s * 0.072, 0.083, 0.182, { r: [0, s * 0.3, s * -0.12] }); k.kugel(0.03, 0xd98f78, s * 0.105, -0.06, 0.152, { s: [1, 0.55, 0.35] }); }
    k.ring(0.045, 0.009, 0x9a4b3e, 0, -0.07, 0.178, { r: [0.15, 0, Math.PI * 1.15], bogen: Math.PI * 0.7 });
    const h = l.haar, kappe = (r, w, x = {}) => k.geo(new T.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, w), h, [0, 0.03, -0.015], { r: [-0.42, 0, 0], ...x });
    kappe(0.214, 1.5, { s: [0.96, 1.08, 1.02] });
    if (l.frisur === 'kurz') k.kapsel(0.05, 0.17, h, 0.02, 0.2, 0.095, { r: [0, 0, Math.PI / 2 - 0.15] });
    if (l.frisur === 'dutt') k.kugel(0.085, h, 0, 0.25, -0.1).ring(0.06, 0.012, F.messing, 0, 0.205, -0.085, { r: [1.2, 0, 0], m: 'metall' });
    if (l.frisur === 'bob') { for (const s of [-1, 1]) k.kapsel(0.06, 0.13, h, s * 0.165, -0.05, -0.02, { r: [0, 0, s * 0.08] }); k.kapsel(0.12, 0.08, h, 0, -0.06, -0.11, { s: [1.3, 1, 0.7] }).kapsel(0.035, 0.18, h, 0, 0.15, 0.155, { r: [0, 0, Math.PI / 2] }); }
    if (l.frisur === 'lang') { k.kapsel(0.13, 0.3, h, 0, -0.17, -0.12, { s: [1.25, 1, 0.55] }); for (const s of [-1, 1]) k.kapsel(0.042, 0.26, h, s * 0.172, -0.1, 0.01); }
    if (l.frisur === 'locken') for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.05 + (i / 26) * 0.2, r = Math.sqrt(Math.max(0, 0.052 - (y - 0.02) ** 2)); const z = Math.sin(a) * r - 0.03; if (z < 0.13 || y > 0.13) k.kugel(0.062, h, Math.cos(a) * r, y, z); }
    if (l.brille) { for (const s of [-1, 1]) k.ring(0.046, 0.007, F.messing, s * 0.07, 0.022, 0.202, { m: 'metall' }); k.box(0.045, 0.008, 0.008, F.messing, 0, 0.03, 0.207, { m: 'metall' }); }
    if (l.kopfhoerer) { k.ring(0.222, 0.016, F.stahl, 0, 0.01, -0.01, { bogen: Math.PI }); for (const s of [-1, 1]) k.rohr(0.062, 0.062, 0.05, F.stahl, s * 0.212, 0, 0, { r: [0, 0, Math.PI / 2] }); }
  });
  const arme = [-1, 1].map(s => {
    const o = glied(rumpf, s * 0.235, 0.52, 0, k => k.kapsel(0.057, 0.2, arm, 0, -0.13, 0));
    const u = glied(o, 0, -0.27, 0, k => { k.kapsel(0.047, 0.17, l.jacke === 'schuerze' ? l.haut : arm, 0, -0.11, 0).kugel(0.052, l.haut, 0, -0.255, 0, { s: [0.85, 1.15, 0.7] }); if (s < 0) k.ring(0.047, 0.01, F.messing, 0, -0.205, 0, { r: [Math.PI / 2, 0, 0], m: 'metall' }); });
    return { o, u, s };
  });
  const beine = [-1, 1].map(s => {
    const o = glied(rumpf, s * 0.095, 0, 0, k => k.kapsel(0.08, 0.28, l.hose, 0, -0.2, 0));
    const u = glied(o, 0, -0.42, 0, k => k.kapsel(0.064, 0.28, l.hose, 0, -0.18, 0).box(0.115, 0.075, 0.25, F.nuss, 0, -0.45, 0.05, { k: 0.035 }).box(0.12, 0.02, 0.255, F.creme, 0, -0.488, 0.05, { k: 0.008 }));
    return { o, u, s };
  });
  const tasse = glied(arme[1].u, 0, -0.29, 0.07, k => k.rohr(0.045, 0.035, 0.085, F.creme, 0, 0, 0));
  const ruf = glied(g, 0, 2.35, 0, k => k.rohr(0.085, 0.045, 0.34, 0xd6402b, 0, 0.12, 0).kugel(0.058, 0xd6402b, 0, -0.15, 0)); ruf.visible = false;
  return { g, rumpf, koerper, kopf, arme, beine, tasse, ruf };
}

/** Körperhaltung weich anpassen. pose: geht, tippt, sitzt, tasse, winkt, traurig */
export function pose(f, p, t, dt, ruhig) {
  const k = ruhig ? 1 : Math.min(1, dt * 9), z = (o, a, v) => { o[a] += (v - o[a]) * k; }, ph = t + f.nr * 1.7, w = ruhig ? 0 : 1, s = t * 7.5;
  z(f.rumpf.position, 'y', p.sitzt ? 0.6 : HUEFTE + (p.geht ? Math.abs(Math.sin(s)) * 0.035 : 0));
  z(f.rumpf.rotation, 'x', p.geht ? 0.06 : p.tippt ? 0.12 : p.traurig ? 0.2 : 0);
  f.koerper.scale.y = 1 + Math.sin(ph * 1.6) * 0.008 * w;
  f.beine.forEach((b, i) => { const q = s + i * Math.PI; z(b.o.rotation, 'x', p.geht ? Math.sin(q) * 0.55 : p.sitzt ? -1.5 : 0); z(b.u.rotation, 'x', p.geht ? Math.max(0, Math.cos(q)) * 0.8 : p.sitzt ? 1.45 : 0); });
  f.arme.forEach((a, i) => {
    const q = s + (i ? 0 : Math.PI); let o = -0.05, u = -0.18, sz = a.s * 0.1;
    if (p.geht) { o = Math.sin(q) * 0.5; u = -0.35; }
    else if (p.winkt && i) { o = -0.3; sz = 2.7 + Math.sin(t * 5) * 0.12 * w; u = -0.15; }
    else if (p.tippt) { o = -0.62 + Math.sin(t * 11 + i * 2) * 0.04 * w; u = -1.05 + Math.sin(t * 14 + i * 2.6) * 0.09 * w; sz = a.s * -0.05; }
    else if (p.amTisch) { o = -0.6; u = -0.95; sz = a.s * -0.08; }
    else if (p.tasse && i) { const trinkt = Math.max(0, Math.sin(ph * 0.55) - 0.55) * 1.6 * w; o = -0.35 - trinkt * 0.6; u = -1.35 - trinkt * 0.6; }
    else if (p.sitzt) { o = -0.35; u = -0.75; }
    z(a.o.rotation, 'x', o); z(a.o.rotation, 'z', sz); z(a.u.rotation, 'x', u);
  });
  f.tasse.visible = !!p.tasse;
  z(f.kopf.rotation, 'x', p.tippt ? 0.16 : p.traurig ? 0.35 : 0.02); z(f.kopf.rotation, 'y', p.geht || p.tippt ? Math.sin(ph * 0.4) * 0.08 * w : Math.sin(ph * 0.45) * 0.45 * w);
  if (f.ruf.visible) f.ruf.position.y = 2.35 + Math.sin(t * 4) * 0.05 * w;
}
