// Figuren aus einem Stück: jedes Glied ist ein Knochen, die ganze Figur ein einziger Zeichenaufruf.
// Die Arme werden aus dem Ziel der Hand berechnet, darum bleibt ein Becher immer aufrecht.
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Kit, FARBE as F, MATERIAL } from './bauteile.js';

// frisur: kurz, dutt, bob, locken, lang · jacke: hemd, blazer, rolli, schuerze, weste · werk: Gegenstand bei der Arbeit
export const LOOK = {
  plan: { haut: 0xeac0a0, haar: 0x3a261a, auge: 0x5b7a52, frisur: 'kurz', jacke: 'blazer', oben: 0x2f4a5a, innen: 0xf6f0e4, hose: 0xb9a68a, werk: 'karten' },
  credits: { haut: 0xe2b18c, haar: 0xc9c4bd, auge: 0x4f6f8a, frisur: 'kurz', jacke: 'weste', oben: 0x5a4636, innen: 0xe9eef0, hose: 0x3b3a3d, brille: 1, bart: 1, werk: 'muenzen' },
  skript: { haut: 0x8f5d3d, haar: 0x17110e, auge: 0x3a2417, frisur: 'dutt', jacke: 'rolli', oben: 0xa5553a, hose: 0x2b3440, werk: 'feder' },
  studio: { haut: 0xf1cdb3, haar: 0x8a4526, auge: 0x5b7a52, frisur: 'bob', jacke: 'schuerze', oben: 0xf6f0e4, innen: 0x7d8a6a, hose: 0x4a4038, werk: 'pinsel' },
  schnitt: { haut: 0xc08a60, haar: 0x231711, auge: 0x3a2417, frisur: 'locken', jacke: 'hemd', oben: 0x39544c, hose: 0x2c2a28, kopfhoerer: 1, werk: 'regler' },
  pruefung: { haut: 0xeac0a0, haar: 0xb98238, auge: 0x4f6f8a, frisur: 'lang', jacke: 'blazer', oben: 0xcdb898, innen: 0x2c2a28, hose: 0x3b3a3d, brille: 1, werk: 'lupe' },
  upload: { haut: 0x744629, haar: 0x15100d, auge: 0x2b1a10, frisur: 'kurz', jacke: 'blazer', oben: 0xc79a4b, innen: 0x2b3440, hose: 0x2b3440, kopfhoerer: 1, werk: 'mikrofon' },
  shorts: { haut: 0xf1cdb3, haar: 0xe0b364, auge: 0x4f6f8a, frisur: 'bob', jacke: 'hemd', oben: 0xc98f86, hose: 0x51607a, werk: 'handy' },
  analyse: { haut: 0xd9a57d, haar: 0x2a1c14, auge: 0x3a2417, frisur: 'lang', jacke: 'weste', oben: 0x7d8a6a, innen: 0xf6f0e4, hose: 0x6d5a45, werk: 'fernrohr' },
  community: { haut: 0xa56c45, haar: 0x3a1f16, auge: 0x3a2417, frisur: 'locken', jacke: 'rolli', oben: 0xd8b36a, hose: 0x3d4a3c, werk: 'briefe' },
  shop: { haut: 0xeac0a0, haar: 0x4a2f20, auge: 0x5b7a52, frisur: 'dutt', jacke: 'schuerze', oben: 0xdcd3c2, innen: 0x6d472e, hose: 0x2b3440, werk: 'pakete' },
};
export const HUEFTE = 0.93, OBERARM = 0.27, UNTERARM = 0.27, SCHULTER = [0.225, 0.52];
const dunkel = (f, k = 0.8) => new T.Color(f).multiplyScalar(k).getHex();

const schaedel = () => { const g = new T.SphereGeometry(0.185, 30, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.max(0, -p.getY(i) / 0.185), v = 1 - 0.24 * u * u; p.setXYZ(i, p.getX(i) * v, p.getY(i) * (1 + 0.1 * u), p.getZ(i) * v + 0.02 * u); } g.computeVertexNormals(); return g; };

/** Knochengerüst sammeln, danach alles zu einer beweglichen Haut verschmelzen. */
export class Haut {
  constructor() { this.knochen = []; this.geos = []; this.wurzel = this.glied(null, 0, 0, 0); }
  glied(eltern, x, y, z, baue) {
    const b = new T.Bone(); b.position.set(x, y, z); b.userData.ruhe = new T.Vector3(x, y, z).add(eltern?.userData.ruhe || new T.Vector3()); eltern?.add(b); const nr = this.knochen.push(b) - 1;
    if (baue) { const k = new Kit(); baue(k); for (const g of Object.values(k.teile).flat()) { const n = g.attributes.position.count, i = new Uint16Array(n * 4), w = new Float32Array(n * 4), r = b.userData.ruhe; for (let j = 0; j < n; j++) { i[j * 4] = nr; w[j * 4] = 1; } g.translate(r.x, r.y, r.z); g.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); this.geos.push(g); } }
    return b;
  }
  fertig(gruppe) { const m = new T.SkinnedMesh(mergeGeometries(this.geos), MATERIAL.matt); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.wurzel); m.updateMatrixWorld(true); m.bind(new T.Skeleton(this.knochen)); gruppe.add(m); return m; }
}
export const ding = (eltern, baue) => { const g = new T.Group(), k = new Kit(); baue(k); for (const o of k.an(g)) o.frustumCulled = false; g.visible = false; eltern.add(g); return g; };

export function baueFigur(id) {
  const l = LOOK[id], g = new T.Group(), h = new Haut(), arm = l.jacke === 'weste' ? l.innen : l.oben, rumpf = h.glied(h.wurzel, 0, HUEFTE, 0);
  const koerper = h.glied(rumpf, 0, 0, 0, k => {
    const haupt = l.jacke === 'weste' ? l.innen : l.oben;
    k.kapsel(0.165, 0.3, haupt, 0, 0.31, 0, { s: [1.18, 1, 0.8] }).kapsel(0.16, 0.05, l.hose, 0, 0.03, 0, { s: [1.1, 0.95, 0.88] }).kapsel(0.075, 0.27, haupt, 0, 0.515, -0.005, { r: [0, 0, Math.PI / 2] });
    k.rohr(0.056, 0.066, 0.16, l.jacke === 'rolli' ? l.oben : l.haut, 0, 0.66, 0);
    if (l.jacke !== 'blazer') k.ring(0.166, 0.012, dunkel(l.hose, 0.6), 0, 0.09, 0, { r: [Math.PI / 2, 0, 0], s: [1.13, 0.83, 1] });
    if (l.jacke === 'blazer') { k.box(0.13, 0.36, 0.03, l.innen, 0, 0.42, 0.125, { r: [-0.08, 0, 0] }); for (const s of [-1, 1]) k.box(0.07, 0.34, 0.03, dunkel(l.oben), s * 0.072, 0.43, 0.136, { r: [-0.08, 0, s * -0.22] }); k.kapsel(0.172, 0.12, l.oben, 0, 0.08, 0, { s: [1.17, 0.8, 0.9] }).kugel(0.011, F.messing, 0.02, 0.16, 0.158); }
    if (l.jacke === 'weste') { k.kapsel(0.17, 0.2, l.oben, 0, 0.24, 0, { s: [1.19, 1, 0.86] }).box(0.1, 0.16, 0.03, l.innen, 0, 0.5, 0.122); for (let i = 0; i < 3; i++) k.kugel(0.011, F.messing, 0, 0.18 + i * 0.09, 0.15); }
    if (l.jacke === 'schuerze') { k.box(0.27, 0.62, 0.035, l.innen, 0, 0.17, 0.142, { k: 0.02 }); for (const s of [-1, 1]) k.box(0.028, 0.24, 0.02, l.innen, s * 0.1, 0.55, 0.115, { r: [-0.25, 0, 0] }); k.box(0.15, 0.09, 0.02, dunkel(l.innen), 0, 0.14, 0.163); }
    if (l.jacke === 'hemd') { k.box(0.018, 0.4, 0.02, F.creme, 0, 0.36, 0.134); for (const s of [-1, 1]) k.box(0.07, 0.032, 0.05, l.oben, s * 0.045, 0.6, 0.07, { r: [0.5, 0, s * 0.45] }); }
  });
  const kopf = h.glied(rumpf, 0, 0.87, 0, k => {
    const u = l.haut, a = l.haar;
    k.geo(schaedel(), u, [0, 0.02, 0], { s: [0.93, 1.06, 0.97] });
    k.kugel(0.026, u, 0, -0.03, 0.186, { s: [0.85, 0.8, 0.9] }).kapsel(0.015, 0.05, u, 0, 0.005, 0.176, { r: [-0.22, 0, 0] });                   // Nase
    for (const s of [-1, 1]) {
      k.kugel(0.034, u, s * 0.172, -0.005, 0, { s: [0.55, 1.1, 0.8] }).kugel(0.03, 0xfaf6f0, s * 0.066, 0.03, 0.151, { s: [1, 0.86, 0.72] }).kugel(0.0165, l.auge, s * 0.065, 0.03, 0.1665, { s: [1, 1, 0.55] }).kugel(0.0095, 0x140d0a, s * 0.065, 0.03, 0.1735, { s: [1, 1, 0.5] }).kugel(0.004, 0xffffff, s * 0.065 + 0.006, 0.037, 0.178);
      k.kapsel(0.0075, 0.038, a, s * 0.068, 0.081, 0.166, { r: [0.1, 0, Math.PI / 2 + s * 0.1] }).kugel(0.03, new T.Color(u).lerp(new T.Color(0xd86f5c), 0.35).getHex(), s * 0.102, -0.045, 0.1305, { s: [0.9, 0.55, 0.3] });
    }
    k.ring(0.04, 0.0072, 0xa2503f, 0, -0.062, 0.1655, { r: [0.3, 0, Math.PI * 1.2], bogen: Math.PI * 0.6 });
    if (l.bart) k.kapsel(0.014, 0.05, a, 0, -0.06, 0.171, { r: [0, 0, Math.PI / 2] });
    const kappe = (r, w, x = {}) => k.geo(new T.SphereGeometry(r, 26, 16, 0, Math.PI * 2, 0, w), a, [0, 0.045, -0.015], { r: [-0.42, 0, 0], ...x });
    kappe(0.2, 1.5, { s: [0.96, 1.07, 1.02] });
    if (l.frisur === 'kurz') { k.kapsel(0.045, 0.16, a, 0.02, 0.2, 0.085, { r: [0, 0, Math.PI / 2 - 0.15] }).kapsel(0.036, 0.13, a, 0.01, 0.222, 0.03, { r: [0, 0, Math.PI / 2 - 0.1] }); for (const s of [-1, 1]) k.kapsel(0.016, 0.05, a, s * 0.166, 0.02, 0.05); }
    if (l.frisur === 'dutt') k.kugel(0.08, a, 0, 0.245, -0.1).ring(0.055, 0.011, F.messing, 0, 0.203, -0.085, { r: [1.2, 0, 0] });
    if (l.frisur === 'bob') { for (const s of [-1, 1]) k.kapsel(0.052, 0.14, a, s * 0.153, -0.04, -0.02, { r: [0, 0, s * 0.08] }); k.kapsel(0.11, 0.08, a, 0, -0.05, -0.105, { s: [1.3, 1, 0.7] }).kapsel(0.03, 0.17, a, 0, 0.152, 0.14, { r: [0, 0, Math.PI / 2] }); }
    if (l.frisur === 'lang') { k.kapsel(0.12, 0.3, a, 0, -0.16, -0.115, { s: [1.25, 1, 0.55] }); for (const s of [-1, 1]) k.kapsel(0.036, 0.26, a, s * 0.16, -0.09, 0.0); }
    if (l.frisur === 'locken') for (let i = 0; i < 30; i++) { const w = i * 2.4, y = 0.06 + (i / 30) * 0.19, r = Math.sqrt(Math.max(0, 0.046 - (y - 0.03) ** 2)), z = Math.sin(w) * r - 0.03; if (z < 0.12 || y > 0.14) k.kugel(0.056, a, Math.cos(w) * r, y, z); }
    if (l.brille) { for (const s of [-1, 1]) k.ring(0.042, 0.006, F.messing, s * 0.067, 0.027, 0.187); k.box(0.04, 0.007, 0.007, F.messing, 0, 0.034, 0.19); }
    if (l.kopfhoerer) { k.ring(0.206, 0.015, F.stahl, 0, 0.02, -0.01, { bogen: Math.PI }); for (const s of [-1, 1]) k.rohr(0.056, 0.056, 0.045, F.stahl, s * 0.196, 0, 0, { r: [0, 0, Math.PI / 2] }); }
  });
  const lid = h.glied(kopf, 0, 0.06, 0.15, k => { for (const s of [-1, 1]) k.geo(new T.SphereGeometry(0.0335, 14, 10), l.haut, [s * 0.066, -0.03, 0.002], { s: [1.04, 0.95, 0.86] }); });
  // Hände: Handfläche nach innen, vier Finger in zwei Gliedern, Daumen vorne
  const arme = [-1, 1].map(s => {
    const o = h.glied(rumpf, s * SCHULTER[0], SCHULTER[1], 0, k => k.kapsel(0.053, 0.21, arm, 0, -0.13, 0));
    const u = h.glied(o, 0, -OBERARM, 0, k => { k.kapsel(0.041, 0.19, l.jacke === 'schuerze' ? l.haut : arm, 0, -0.12, 0).rohr(0.03, 0.034, 0.08, l.haut, 0, -0.245, 0); if (l.jacke !== 'schuerze') k.rohr(0.045, 0.045, 0.03, dunkel(arm, 0.85), 0, -0.215, 0); });
    const hand = h.glied(u, 0, -UNTERARM, 0, k => k.box(0.03, 0.085, 0.078, l.haut, 0, -0.04, 0, { k: 0.014 }).kapsel(0.0125, 0.034, l.haut, -s * 0.014, -0.036, 0.047, { r: [-0.55, 0, 0] }));
    const f1 = h.glied(hand, 0, -0.08, 0, k => { for (let i = 0; i < 4; i++) k.kapsel(0.0108, 0.022, l.haut, 0, -0.014, 0.029 - i * 0.0195); });
    const f2 = h.glied(f1, 0, -0.032, 0, k => { for (let i = 0; i < 4; i++) k.kapsel(0.0098, [0.017, 0.022, 0.02, 0.012][i], l.haut, 0, -0.012, 0.029 - i * 0.0195); });
    return { s, o, u, hand, f1, f2, ziel: new T.Vector3(s * 0.26, 0, 0.06), dreh: new T.Quaternion(), faust: 0.2 };
  });
  const beine = [-1, 1].map(s => {
    const o = h.glied(rumpf, s * 0.092, 0, 0, k => k.kapsel(0.076, 0.28, l.hose, 0, -0.2, 0)), u = h.glied(o, 0, -0.42, 0, k => k.kapsel(0.059, 0.28, l.hose, 0, -0.18, 0));
    const fuss = h.glied(u, 0, -0.42, 0, k => k.box(0.105, 0.07, 0.24, F.nuss, 0, -0.035, 0.05, { k: 0.034 }).box(0.11, 0.02, 0.245, F.creme, 0, -0.075, 0.05, { k: 0.008 })); return { o, u, fuss };
  });
  h.fertig(g); lid.scale.y = 0.02;
  // Gegenstände in der Faust. Örtlich zeigt nach dem Vorstrecken -y nach vorn, +z nach oben; auf = aufrecht
  const R = arme[0].hand, L = arme[1].hand, auf = { r: [Math.PI / 2, 0, 0] }, innen = 0.05;
  const dinge = {
    tasse: ding(R, k => k.geo(new T.CylinderGeometry(0.041, 0.032, 0.085, 20), F.creme, [innen + 0.016, -0.07, 0], auf).geo(new T.CylinderGeometry(0.034, 0.034, 0.004, 18), 0x4a2a18, [innen + 0.016, -0.07, 0.042], auf).ring(0.026, 0.0065, F.creme, 0.016, -0.07, 0, { r: [Math.PI / 2, 0, 0] })),
    buch: ding(L, k => { for (const s of [-1, 1]) k.box(0.15, 0.21, 0.018, l.oben, -0.13 + s * 0.075, -0.09, 0.02, { r: [0, s * -0.28, 0], k: 0.004 }).box(0.138, 0.195, 0.02, F.creme, -0.13 + s * 0.073, -0.09, 0.031, { r: [0, s * -0.28, 0], k: 0.004 }); }),
    kanne: ding(R, k => k.geo(new T.CylinderGeometry(0.085, 0.1, 0.17, 20), F.salbei, [innen, -0.07, -0.16], auf).geo(new T.CylinderGeometry(0.012, 0.02, 0.26, 10), F.salbei, [innen, -0.22, -0.1], { r: [0.75, 0, 0] }).geo(new T.CylinderGeometry(0.035, 0.014, 0.03, 12), F.messing, [innen, -0.31, -0.01], { r: [0.75, 0, 0] }).ring(0.07, 0.01, F.messing, innen, -0.07, -0.06, { r: [0, Math.PI / 2, 0] })),
    mappe: ding(rumpf, k => k.box(0.34, 0.03, 0.25, F.ofen, 0, 0.2, 0.36, { k: 0.008 }).box(0.32, 0.022, 0.235, F.creme, 0, 0.21, 0.362, { k: 0.004 }).box(0.345, 0.008, 0.25, F.ofen, 0, 0.225, 0.36, { k: 0.003 }).box(0.1, 0.004, 0.06, F.creme, 0, 0.231, 0.38)),
  };
  const stab = (k, len, f, z = 0.02) => k.geo(new T.CylinderGeometry(0.006, 0.006, len, 8), f, [innen * 0.6, -0.07, z], { r: [1.0, 0, 0] });
  const w = { feder: k => { stab(k, 0.12, F.creme, 0); k.geo(new T.SphereGeometry(0.02, 8, 8), F.creme, [innen * 0.6, -0.01, 0.1], { s: [0.4, 1.2, 5], r: [-0.55, 0, 0] }); }, pinsel: k => { stab(k, 0.26, F.eiche, 0); k.geo(new T.ConeGeometry(0.011, 0.035, 8), F.ofen, [innen * 0.6, -0.19, -0.075], { r: [1.0 + Math.PI, 0, 0] }); }, lupe: k => k.geo(new T.CylinderGeometry(0.01, 0.012, 0.13, 10), F.nuss, [0.03, -0.09, 0]).ring(0.06, 0.008, F.messing, 0.03, -0.215, 0, { r: [0, 0, 0] }).geo(new T.CylinderGeometry(0.056, 0.056, 0.004, 24), 0xdfeeee, [0.03, -0.215, 0], { r: [Math.PI / 2, 0, 0] }), muenzen: k => k.geo(new T.CylinderGeometry(0.026, 0.026, 0.008, 16), F.messing, [0.03, -0.12, 0], auf), karten: k => k.rohr(0.012, 0.03, 0.07, F.ofen, 0.03, -0.1, 0.0, auf).kugel(0.02, F.ofen, 0.03, -0.1, 0.045), briefe: k => k.box(0.2, 0.14, 0.006, F.creme, 0.12, -0.12, 0.02, { r: [0.35, 0, 0], k: 0.002 }).kugel(0.014, F.ofen, 0.12, -0.12, 0.026) }[l.werk];
  if (w) dinge.werk = ding(R, w); if (l.werk === 'pinsel') dinge.palette = ding(L, k => { k.geo(new T.CylinderGeometry(0.13, 0.13, 0.012, 24), F.eiche, [-0.08, -0.1, 0.02], { r: [Math.PI / 2 + 0.2, 0, 0], s: [1.2, 1, 0.85] }); [F.ofen, F.messing, F.salbei, 0x46607a, F.creme].forEach((f, i) => k.kugel(0.018, f, -0.08 + Math.cos(i * 1.1) * 0.09, -0.1 + Math.sin(i * 1.1) * 0.06, 0.036, { s: [1, 1, 0.4] })); });
  const ruf = ding(g, k => k.rohr(0.085, 0.045, 0.34, 0xd6402b, 0, 0.12, 0).kugel(0.058, 0xd6402b, 0, -0.15, 0)); ruf.position.y = 2.25;
  return { id, g, rumpf, koerper, kopf, lid, arme, beine, dinge, ruf, schritt: 0, nr: 0, werk: l.werk, neig: 0, naechstesBlinzeln: 1 };
}

const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), X = new T.Vector3(1, 0, 0);
/** Schulter und Ellbogen so drehen, dass die Handwurzel am Ziel (Rumpfmass) steht. */
function greife(a) {
  V.set(a.s * SCHULTER[0], SCHULTER[1], 0); W.copy(a.ziel).sub(V); const d = T.MathUtils.clamp(W.length(), 0.12, OBERARM + UNTERARM - 0.004); W.normalize();
  const b = Math.acos(T.MathUtils.clamp((d * d - OBERARM ** 2 - UNTERARM ** 2) / (2 * OBERARM * UNTERARM), -1, 1)); a.u.quaternion.setFromAxisAngle(X, -b);
  V.set(0, -OBERARM - UNTERARM * Math.cos(b), UNTERARM * Math.sin(b)).normalize(); a.o.quaternion.setFromUnitVectors(V, W).premultiply(Q.setFromAxisAngle(W, a.s * -0.16 * Math.min(1, b)));
  Q.copy(a.o.quaternion).multiply(a.u.quaternion).invert(); a.hand.quaternion.copy(Q).multiply(a.dreh);
  a.f1.rotation.z = -a.s * a.faust * 1.35; a.f2.rotation.z = -a.s * a.faust * 1.5;
}
const HAENGT = [0, 0, 0], VOR = [-Math.PI / 2, 0, 0];
const flach = s => { E.set(-Math.PI / 2, 0, 0); Q.setFromEuler(E); return Q.premultiply(Q2.setFromAxisAngle(V.set(0, 0, 1), s * Math.PI / 2)); };

/** Haltung weich anpassen. p.art: geht | bringt | arbeit | da | ruft | traurig | kaffee | reden | lesen | giessen | ausruhen | schauen */
export function pose(f, p, t, dt, ruhig) {
  const k = ruhig ? 1 : 1 - Math.exp(-9 * dt), w = ruhig ? 0 : 1, ph = t + f.nr * 1.7, sitzt = !!p.sitzt, geht = !!p.geht, art = p.art, sin = Math.sin, zu = (o, a, v) => { o[a] += (v - o[a]) * k; };
  const werk = art === 'arbeit' ? f.werk : null, q = f.schritt * 4.1, liegt = art === 'ausruhen';
  const neig = geht ? 0.05 : liegt ? -0.5 : { feder: 0.16, muenzen: 0.12, regler: 0.12, lupe: 0.3, karten: 0.26, fernrohr: 0.2, pakete: 0.16, briefe: 0.08 }[werk] ?? (art === 'traurig' ? 0.22 : art === 'giessen' ? 0.12 : art === 'da' && sitzt ? 0.05 : 0);
  zu(f.rumpf.position, 'y', sitzt ? (liegt ? 0.5 : 0.58) : HUEFTE + (geht ? Math.abs(sin(q)) * 0.025 - 0.012 : 0)); zu(f, 'neig', neig); f.rumpf.rotation.x = f.neig; f.koerper.scale.y = 1 + sin(ph * 1.6) * 0.007 * w;
  f.beine.forEach((b, i) => { const c = q + i * Math.PI, ob = geht ? sin(c) * -0.46 : liegt ? -1.0 : sitzt ? -1.45 : 0, un = geht ? 0.12 + Math.max(0, Math.cos(c)) * 0.75 : liegt ? 0.35 : sitzt ? 1.42 : 0; zu(b.o.rotation, 'x', ob - (geht ? 0 : f.neig)); zu(b.u.rotation, 'x', un); zu(b.fuss.rotation, 'x', geht ? -(ob + un) * 0.6 : liegt ? 0.2 : 0); });
  // Tischhöhe im Rumpfmass: Sitzende haben die Platte bei 0.80, Stehende bei 0.98
  const tisch = sitzt ? 0.25 : 0.1, trinkt = art === 'kaffee' ? T.MathUtils.smoothstep(sin(ph * 0.5), 0.72, 0.92) * w : 0, R = f.arme[0], L = f.arme[1];
  for (const a of f.arme) {
    const s = a.s; let x = s * 0.25, y = 0.0, z = 0.07, faust = 0.25, h = HAENGT, fl = false;
    if (geht && art !== 'bringt') { const c = sin(q + (s < 0 ? Math.PI : 0)); y = 0.01 + Math.abs(c) * 0.03; z = 0.04 - c * 0.2; E.set(-0.2 + c * 0.3, 0, 0); h = null; Q.setFromEuler(E); }
    else if (art === 'bringt') { x = s * 0.15; y = 0.2; z = 0.31; h = VOR; faust = 0.45; }
    else if (art === 'ruft' && s < 0) { x = -0.36; y = 0.93 + sin(t * 5) * 0.03 * w; z = 0.08; h = null; E.set(Math.PI, 0, sin(t * 5) * 0.25 * w); Q.setFromEuler(E); faust = 0; }
    else if (p.winkt && s < 0) { x = -0.38 + sin(t * 6) * 0.05 * w; y = 0.8; z = 0.12; h = null; E.set(Math.PI, 0, 0.15 + sin(t * 6) * 0.3 * w); Q.setFromEuler(E); faust = 0; }
    else if (art === 'kaffee') { if (s < 0) { const v = T.MathUtils.lerp; x = v(-0.15, -0.06, trinkt); y = v(0.33, 0.765, trinkt); z = v(0.27, 0.205, trinkt); h = null; E.set(-Math.PI / 2 - trinkt * 0.75, 0, 0); Q.setFromEuler(E); faust = 0.85; } else if (sitzt) { x = 0.17; y = 0.17; z = 0.2; fl = true; } }
    else if (art === 'reden') { const g = Math.max(0, sin(ph * 0.7 + s)) * w * (p.allein ? 0.2 : 1); x = s * (0.2 + g * 0.06); y = (sitzt ? 0.14 : 0.16) + g * (0.16 + sin(ph * 3.1 + s) * 0.03); z = 0.24 + g * 0.08; h = VOR; faust = 0.35 - g * 0.3; }
    else if (art === 'lesen') { x = s * 0.13; y = 0.3; z = 0.27; h = null; E.set(-Math.PI / 2 + 0.95, 0, 0); Q.setFromEuler(E); faust = 0.4; if (s < 0 && sin(ph * 0.37) > 0.96) { x = 0.02; z = 0.3; } }
    else if (art === 'giessen' && s < 0) { x = -0.13; y = 0.24 + sin(ph) * 0.02 * w; z = 0.36; h = null; E.set(-Math.PI / 2 + 0.38 + sin(ph * 0.8) * 0.12 * w, 0, 0); Q.setFromEuler(E); faust = 0.9; }
    else if (liegt) { x = s * 0.12; y = 0.16; z = 0.17; fl = true; }
    else if (art === 'schauen') { x = s * 0.1; y = 0.05; z = -0.17; }                                                     // Hände auf dem Rücken
    else if (werk) {
      x = s * 0.2; y = tisch; z = sitzt ? 0.34 : 0.27; fl = true; faust = 0.12;
      if (werk === 'feder' && s < 0) { x = -0.12 + ((t * 0.09) % 0.16) * w; y = tisch + 0.03 + sin(t * 9) * 0.006 * w; z = (sitzt ? 0.33 : 0.27) + sin(t * 7) * 0.012 * w; h = VOR; fl = false; faust = 0.8; }
      if (werk === 'pinsel') { h = VOR; fl = false; if (s < 0) { x = -0.1 + sin(t * 0.9) * 0.13 * w; y = 0.48 + sin(t * 1.35) * 0.1 * w; z = 0.36; faust = 0.8; } else { x = 0.2; y = 0.27; z = 0.24; faust = 0.5; } }
      if (werk === 'regler') { z = (sitzt ? 0.35 : 0.24) + sin(t * 1.3 + s * 1.2) * 0.05 * w; x = s * (0.13 + sin(t * 0.5) * 0.04 * w); y = tisch + 0.02; }
      if (werk === 'muenzen' && s < 0) { const c = (sin(t * 1.7) + 1) / 2; x = -0.26 + c * 0.24 * w; y = tisch + 0.04 + sin(c * Math.PI) * 0.12 * w; z = sitzt ? 0.35 : 0.27; h = VOR; fl = false; faust = 0.6; }
      if (werk === 'lupe' && s < 0) { x = -0.02 + sin(t * 0.7) * 0.12 * w; y = tisch + 0.14; z = 0.24 + sin(t * 0.45) * 0.04 * w; h = null; E.set(-Math.PI / 2, 0, -1.45); Q.setFromEuler(E); fl = false; faust = 0.75; }
      if (werk === 'karten' && s < 0) { x = -0.14 + sin(t * 0.6) * 0.14 * w; y = tisch + 0.05 + Math.max(0, sin(t * 1.2)) * 0.08 * w; z = 0.29; h = VOR; fl = false; faust = 0.6; }
      if (werk === 'handy' || werk === 'mikrofon') { const g = Math.max(0, sin(ph * 0.9 + s * 1.3)) * w; if (werk === 'handy' || s < 0) { x = s * (0.24 + g * 0.08); y = 0.22 + g * 0.2 + sin(t * 3) * 0.02 * w; z = 0.28 + g * 0.06; h = VOR; fl = false; faust = 0.1; } }
      if (werk === 'fernrohr') { x = s * 0.09 - 0.02; y = 0.56 - (s > 0 ? 0.08 : 0) + sin(t * 0.6) * 0.012 * w; z = 0.38; h = VOR; fl = false; faust = 0.55; }
      if (werk === 'briefe') { x = s * 0.11; y = tisch + 0.1 + sin(t * 0.8) * 0.05 * w; z = 0.33; h = VOR; fl = false; faust = 0.55; }
      if (werk === 'pakete') { x = s * 0.21; y = tisch + 0.09 + (s < 0 ? sin(t * 1.6) * 0.05 * w : 0); z = 0.31 + (s < 0 ? sin(t * 1.6 + 1) * 0.05 * w : 0); h = VOR; fl = false; faust = 0.2; }
    } else if (sitzt) { x = s * 0.15; y = art === 'da' || art === 'ruft' || art === 'traurig' ? tisch : 0.15; z = art === 'da' || art === 'ruft' || art === 'traurig' ? 0.32 : 0.24; fl = true; faust = 0.15; }
    if (fl) flach(s); else if (h) { E.set(...h); Q.setFromEuler(E); }
    a.dreh.slerp(Q, k); a.ziel.lerp(V.set(x, y, z), k); zu(a, 'faust', faust); greife(a);
  }
  const d = f.dinge, still = !geht; d.tasse.visible = still && art === 'kaffee'; d.buch.visible = still && art === 'lesen'; d.kanne.visible = still && art === 'giessen'; d.mappe.visible = art === 'bringt'; if (d.werk) d.werk.visible = still && !!werk; if (d.palette) d.palette.visible = still && !!werk;
  zu(f.kopf.rotation, 'x', (geht ? 0 : liegt ? 0.35 : trinkt ? -0.12 : { feder: 0.3, muenzen: 0.3, lupe: 0.3, karten: 0.3, pakete: 0.32, briefe: 0.3, regler: 0.1, fernrohr: -0.3 }[werk] ?? (art === 'lesen' ? 0.4 : art === 'traurig' ? 0.35 : art === 'giessen' ? 0.3 : 0.02)) + (art === 'reden' && !p.allein ? sin(ph * 2.1) * 0.05 * w : 0));
  zu(f.kopf.rotation, 'y', p.blick ?? (geht || werk || art === 'lesen' || trinkt ? sin(ph * 0.4) * 0.07 * w : sin(ph * 0.45) * 0.4 * w));
  if (w && t > f.naechstesBlinzeln) { f.lid.scale.y = Math.max(0.02, sin((t - f.naechstesBlinzeln) / 0.16 * Math.PI)); if (t > f.naechstesBlinzeln + 0.16) { f.naechstesBlinzeln = t + 2 + ((t * 7.3 + f.nr) % 3.5); f.lid.scale.y = 0.02; } } else f.lid.scale.y = liegt && sin(ph * 0.1) > 0 ? 1 : 0.02;
  if (f.ruf.visible) f.ruf.position.y = (sitzt ? 1.95 : 2.25) + sin(t * 4) * 0.05 * w;
}

/** Hauskatze: sitzt, schläft, läuft. */
export function baueKatze() {
  const g = new T.Group(), h = new Haut(), f = 0xd59a5c, c = 0xf6ead6, rumpf = h.glied(h.wurzel, 0, 0.25, 0, k => k.kapsel(0.085, 0.24, f, 0, 0, 0, { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.05] }).kapsel(0.06, 0.12, c, 0, -0.04, 0.05, { r: [Math.PI / 2, 0, 0] }));
  const kopf = h.glied(rumpf, 0, 0.1, 0.2, k => { k.kugel(0.082, f, 0, 0, 0, { s: [1.05, 0.95, 0.95] }).kugel(0.036, c, 0, -0.025, 0.062).kugel(0.01, 0xc77a6a, 0, -0.008, 0.097); for (const s of [-1, 1]) k.geo(new T.ConeGeometry(0.03, 0.06, 4), f, [s * 0.048, 0.082, -0.005], { r: [0, 0, s * -0.2] }).kugel(0.012, 0x2b241f, s * 0.034, 0.014, 0.07); });
  const beine = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => h.glied(rumpf, x * 0.05, -0.03, z * 0.13, k => k.kapsel(0.024, 0.15, f, 0, -0.1, 0).kugel(0.027, c, 0, -0.19, 0.012, { s: [1, 0.7, 1.2] }))), s1 = h.glied(rumpf, 0, 0.05, -0.2, k => k.kapsel(0.02, 0.15, f, 0, 0.08, 0)), s2 = h.glied(s1, 0, 0.17, 0, k => k.kapsel(0.018, 0.12, f, 0, 0.06, 0).kugel(0.02, c, 0, 0.13, 0));
  h.fertig(g); return { g, rumpf, kopf, beine, s1, s2, schritt: 0 };
}
export function poseKatze(f, geht, schlaeft, t, dt, ruhig) {
  const k = ruhig ? 1 : 1 - Math.exp(-7 * dt), w = ruhig ? 0 : 1, zu = (o, a, v) => { o[a] += (v - o[a]) * k; };
  zu(f.rumpf.position, 'y', geht ? 0.235 : schlaeft ? 0.09 : 0.21); zu(f.rumpf.rotation, 'x', geht || schlaeft ? 0 : -0.55);
  f.beine.forEach((b, i) => zu(b.rotation, 'x', geht ? Math.sin(f.schritt * 13 + (i % 3 ? 0 : Math.PI)) * 0.5 : schlaeft ? (i < 2 ? -1.5 : 1.5) : i < 2 ? 0.55 : -1.0));
  zu(f.kopf.rotation, 'x', schlaeft ? 0.5 : geht ? 0 : 0.5); zu(f.kopf.rotation, 'y', schlaeft || geht ? 0 : Math.sin(t * 0.5) * 0.6 * w); zu(f.s1.rotation, 'x', geht ? -0.5 : -1.5); zu(f.s2.rotation, 'x', geht ? -0.3 : 0.2); f.s2.rotation.z = Math.sin(t * 1.4) * 0.4 * w;
}
