// Figuren aus einem Stück: jedes Glied ist ein Knochen, die ganze Figur ein einziger Zeichenaufruf.
// Die Arme werden aus dem Ziel der Hand berechnet, darum bleibt ein Becher immer aufrecht.
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Kit, FARBE as F, ART, MATERIAL, flaeche, groeber } from './bauteile.js';

// form: w | m · frisur: kurz, dutt, bob, locken, lang · jacke: hemd, blazer, rolli, schuerze, weste · werk: Gegenstand bei der Arbeit
export const LOOK = {
  plan: { krawatte: 0x7c3529, haut: 0xeac0a0, haar: 0x3a261a, auge: 0x5b7a52, frisur: 'kurz', jacke: 'blazer', oben: 0x2c3f50, innen: 0xf6f0e4, hose: 0x8f8068, werk: 'karten' },
  credits: { haut: 0xe2b18c, haar: 0xc9c4bd, auge: 0x4f6f8a, frisur: 'kurz', jacke: 'weste', oben: 0x5a4636, innen: 0xe9eef0, hose: 0x3b3a3d, brille: 1, bart: 1, werk: 'muenzen' },
  skript: { form: 'w', haut: 0x8f5d3d, haar: 0x17110e, auge: 0x3a2417, frisur: 'dutt', jacke: 'rolli', oben: 0x7a3a30, hose: 0x2b3440, werk: 'feder' },
  studio: { form: 'w', haut: 0xf1cdb3, haar: 0x8a4526, auge: 0x5b7a52, frisur: 'bob', jacke: 'schuerze', oben: 0xf6f0e4, innen: 0x7d8a6a, hose: 0x4a4038, werk: 'pinsel' },
  schnitt: { haut: 0xc08a60, haar: 0x231711, auge: 0x3a2417, frisur: 'locken', jacke: 'hemd', oben: 0x39544c, hose: 0x2c2a28, kopfhoerer: 1, werk: 'regler' },
  pruefung: { form: 'w', haut: 0xeac0a0, haar: 0xb98238, auge: 0x4f6f8a, frisur: 'lang', jacke: 'blazer', oben: 0x8f8474, innen: 0xefe9dd, hose: 0x3b3a3d, brille: 1, werk: 'lupe' },
  upload: { krawatte: 0x5f2529, haut: 0x744629, haar: 0x15100d, auge: 0x2b1a10, frisur: 'kurz', jacke: 'blazer', oben: 0x2b3446, innen: 0xefe9dd, hose: 0x2b3446, kopfhoerer: 1, werk: 'mikrofon' },
  shorts: { form: 'w', haut: 0xf1cdb3, haar: 0xe0b364, auge: 0x4f6f8a, frisur: 'bob', jacke: 'hemd', oben: 0x7d2f42, hose: 0x3c4a60, werk: 'handy' },
  analyse: { form: 'w', haut: 0xd9a57d, haar: 0x2a1c14, auge: 0x3a2417, frisur: 'lang', jacke: 'weste', oben: 0x7d8a6a, innen: 0xf6f0e4, hose: 0x6d5a45, werk: 'fernrohr' },
  community: { haut: 0xa56c45, haar: 0x3a1f16, auge: 0x3a2417, frisur: 'locken', jacke: 'rolli', oben: 0xb08a4e, hose: 0x3d4a3c, werk: 'briefe' },
  shop: { form: 'w', haut: 0xeac0a0, haar: 0x4a2f20, auge: 0x5b7a52, frisur: 'dutt', jacke: 'schuerze', oben: 0xdcd3c2, innen: 0x6d472e, hose: 0x2b3440, werk: 'pakete' },
};
export const HUEFTE = 0.93, OBERARM = 0.27, UNTERARM = 0.27, SCHULTER = [0.185, 0.52];
const dunkel = (f, k = 0.8) => new T.Color(f).multiplyScalar(k).getHex();

// ---- Kopf: aus einer Formel geformt. n = Höhe von Kinn (-1) bis Scheitel (1), Augen auf 0
const KH = 0.1215, KM = 0.0535, AUGE = 0.0315, G = (x, m, s) => Math.exp(-(((x - m) / s) ** 2)), weich = T.MathUtils.smoothstep, misch = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k).getHex();
function kopfform(w) {
  const breit = n => 0.0765 * (n > 0 ? 1 : 1 - (w ? 0.34 : 0.24) * (-n) ** 1.7), voll = n => Math.pow(Math.max(0, 1 - n * n), n < 0 ? 0.38 : 0.46);
  const zug = (x, y) => { const q = Math.abs(x), ruecken = weich(y, -0.043, -0.032) * (1 - weich(y, -0.03, 0.02) * 0.82); return -0.011 * G(q, AUGE, 0.017) * G(y, 0, 0.012) + (w ? 0.0035 : 0.006) * G(q, 0.026, 0.024) * G(y, 0.021, 0.009) + (w ? 0.019 : 0.0225) * G(x, 0, 0.0095) * ruecken + 0.0075 * G(q, 0.0105, 0.0065) * G(y, -0.034, 0.006) + 0.005 * G(q, 0.042, 0.02) * G(y, -0.026, 0.02) + 0.0045 * G(x, 0, 0.026) * G(y, -0.062, 0.015) - 0.004 * G(x, 0, 0.03) * G(y, -0.082, 0.007) + (w ? 0.006 : 0.0095) * G(x, 0, 0.022) * G(y, -0.102, 0.014); };
  /** Punkt der Haut: a = Winkel (0 vorne), n = Höhe, d = Abstand nach aussen. */
  const punkt = (a, n, d = 0) => { const s = voll(n), u = Math.max(0, -n), c = Math.cos(a), b = breit(n) * s + d, x = Math.sin(a) * b, y = n * KH + (d > 0 ? n * d : 0), tief = c > 0 ? 0.088 - 0.004 * u : 0.106 * (1 - 0.42 * u * u); return [x, KM + y, c * (tief * s + d) - 0.004 + (c > 0 ? zug(x, n * KH) * weich(c, 0, 0.5) : 0)]; };
  /** Vorderste Haut bei x, y (Augenhöhe = 0). */
  const vorn = (x, y) => { const n = y / KH, a = Math.asin(T.MathUtils.clamp(x / (breit(n) * voll(n)), -1, 1)); return punkt(a, n)[2]; };
  return { punkt, vorn };
}
const RING = 34, REIHE = 32, winkel = u => { const t = (u - 0.5) * 2 * Math.PI; return t - 0.62 * Math.sin(t); }, hoch = v => Math.cos(Math.PI * v + 0.35 * Math.sin(2 * Math.PI * v));
/** Schale über dem Kopf, z. B. Haar oder Bart: dick(a, n) in Metern, unter 0 verschwindet sie in der Haut. */
const schale = (kf, dick, nu = 30, nv = 22) => flaeche(nu, nv, (u, v) => { const a = (u - 0.5) * 2 * Math.PI, n = Math.cos(Math.PI * v); return kf.punkt(a, n, Math.max(-0.02, dick(Math.abs(a), n, a))); }, 0.35);
/** Haar, das rundum hinten fällt: Querschnitt als Sichel von a0 bis 2π - a0. b(v) → [Halbbreite, Halbtiefe, y, z] */
const vorhang = (a0, dick, form, nu = 30, nv = 9) => flaeche(nu, nv, (u, v) => { const [b, t, y, z] = form(v), aussen = u < 0.5, k = aussen ? u * 2 : 2 - u * 2, a = a0 + k * (2 * Math.PI - 2 * a0), rand = Math.sin(Math.PI * k) ** 0.35, ende = 1 - 0.7 * v ** 6, d = aussen ? dick * rand * ende * (1 + 0.12 * Math.sin(a * 13 + v * 3)) : 0; return [Math.sin(a) * (b + d), y, Math.cos(a) * (t + d) + z]; }, 0.4);

// ---- Rumpf: [Höhe, Halbbreite, Tiefe vorn, Tiefe hinten]
const FORM = {
  m: [[-0.13, 0.05, 0.045, 0.05], [-0.08, 0.12, 0.09, 0.1], [0, 0.168, 0.112, 0.12], [0.08, 0.16, 0.108, 0.106], [0.17, 0.152, 0.106, 0.098], [0.28, 0.164, 0.116, 0.106], [0.38, 0.178, 0.12, 0.114], [0.46, 0.186, 0.106, 0.108], [0.515, 0.178, 0.084, 0.09], [0.555, 0.128, 0.067, 0.076], [0.59, 0.06, 0.054, 0.062], [0.61, 0.045, 0.045, 0.05]],
  w: [[-0.13, 0.05, 0.045, 0.05], [-0.08, 0.12, 0.088, 0.1], [0, 0.168, 0.106, 0.122], [0.08, 0.15, 0.1, 0.1], [0.17, 0.127, 0.092, 0.084], [0.28, 0.14, 0.108, 0.09], [0.36, 0.155, 0.13, 0.098], [0.44, 0.166, 0.108, 0.096], [0.505, 0.166, 0.08, 0.084], [0.548, 0.118, 0.061, 0.069], [0.59, 0.053, 0.048, 0.055], [0.61, 0.04, 0.04, 0.045]],
};
function rumpfform(art) {
  const l = FORM[art], an = y => { let i = 0; while (i < l.length - 2 && y > l[i + 1][0]) i++; const p = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]], t = T.MathUtils.clamp((y - p[1][0]) / (p[2][0] - p[1][0]), 0, 1); return [1, 2, 3].map(q => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t ** 3)); };
  const punkt = (a, y, d = 0) => { const [b, v, h] = an(y), s = Math.sin(a), c = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** 0.88 * (b + d), y, c * ((c > 0 ? v : h) + d)]; };
  const hemd = (y0, y1, d = 0, nu = 26, nv = 16, falte = 0.0018) => flaeche(nu, nv + 2, (u, v) => { const j = Math.round(v * (nv + 2)), y = y0 + (y1 - y0) * T.MathUtils.clamp((j - 1) / nv, 0, 1), a = u * 2 * Math.PI; if (!j || j === nv + 2) return [0, y, 0]; return punkt(a, y, d + falte * Math.sin(a * 5 + y * 55) * G(y, 0.13, 0.12)); }, 0.6);
  /** Stoffbahn auf dem Rumpf: Mitte m(y), halber Winkel h(y), Abstand d, Dicke q. */
  const bahn = (y0, y1, m, h, d, q, nv = 10, nu = 16) => flaeche(nu, nv + 2, (u, v) => { const j = Math.round(v * (nv + 2)), y = y0 + (y1 - y0) * T.MathUtils.clamp((j - 1) / nv, 0, 1), aussen = u < 0.5, k = aussen ? u * 2 : 2 - u * 2, zu = !j || j === nv + 2, p = punkt(m(y) + (k * 2 - 1) * h(y), Math.max(y, 0.005), d + (zu ? q / 2 : aussen ? q : 0)); return [p[0], y, p[2]]; }, 0.6);
  return { punkt, hemd, bahn };
}
/** Schlauch aus Ringen [y, Radius x, Radius z, z-Versatz]. */
const schlauch = (x, l, nu = 12, falten = []) => flaeche(nu, l.length - 1, (u, v) => { const [y, a, b, z = 0] = l[Math.round(v * (l.length - 1))], w = u * 2 * Math.PI, f = 1 + falten.reduce((s, m) => s + 0.045 * G(y, m, 0.06) * Math.sin(y * 210 + w * 2), 0); return [x + Math.cos(w) * a * f, y, Math.sin(w) * b * f + z]; }, 0.5);

/** Knochengerüst sammeln, danach alles zu einer beweglichen Haut verschmelzen. */
export class Haut {
  constructor() { this.knochen = []; this.geos = []; this.wurzel = this.glied(null, 0, 0, 0); }
  glied(eltern, x, y, z, baue) {
    const b = new T.Bone(); b.position.set(x, y, z); b.userData.nr = this.knochen.length; b.userData.ruhe = new T.Vector3(x, y, z).add(eltern?.userData.ruhe || new T.Vector3()); eltern?.add(b); const nr = this.knochen.push(b) - 1;
    if (baue) { const k = new Kit(); baue(k); for (const g of Object.values(k.teile).flat()) { const n = g.attributes.position.count, i = new Uint16Array(n * 4), w = new Float32Array(n * 4), r = b.userData.ruhe; for (let j = 0; j < n; j++) { i[j * 4] = nr; w[j * 4] = 1; } g.translate(r.x, r.y, r.z); g.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); this.geos.push(g); } }
    return b;
  }
  /** Weiche Haut über mehrere Knochen: gewicht(V) → [[Knochen, Anteil], …] in Ruhelage. */
  haut(gewicht, baue) { const k = new Kit(), p = new T.Vector3(); baue(k); for (const g of Object.values(k.teile).flat()) { const n = g.attributes.position.count, i = new Uint16Array(n * 4), w = new Float32Array(n * 4); for (let j = 0; j < n; j++) gewicht(p.fromBufferAttribute(g.attributes.position, j)).forEach(([b, a], q) => { i[j * 4 + q] = b.userData.nr; w[j * 4 + q] = a; }); g.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); this.geos.push(g); } }
  fertig(gruppe) { const m = new T.SkinnedMesh(mergeGeometries(this.geos), MATERIAL.matt); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.wurzel); m.updateMatrixWorld(true); m.bind(new T.Skeleton(this.knochen)); gruppe.add(m); return m; }
}
export const ding = (eltern, baue) => { const g = new T.Group(), k = new Kit(); baue(k); for (const o of k.an(g)) o.frustumCulled = false; g.visible = false; eltern.add(g); return g; };

/** netzNur: gibt nur die Form zurück, für die leichte Fassung aus der Ferne. */
export function baueFigur(id, netzNur = false) {
  const l = LOOK[id], g = new T.Group(), h = new Haut(), frau = l.form === 'w', arm = l.jacke === 'weste' || l.jacke === 'schuerze' ? (l.jacke === 'weste' ? l.innen : l.oben) : l.oben, rumpf = h.glied(h.wurzel, 0, HUEFTE, 0), koerper = h.glied(rumpf, 0, 0, 0), rf = rumpfform(l.form || 'm'), kf = kopfform(frau);
  const STOFF = { a: ART.stoff }, LEDER = { a: ART.leder }, HAUT = { a: ART.haut }, HAAR = { a: ART.haar }, lippe = misch(l.haut, 0x93302f, frau ? 0.5 : 0.24), schatten = dunkel(l.haut, 0.55), O = [0, HUEFTE, 0];
  const beine = [-1, 1].map(s => { const o = h.glied(rumpf, s * 0.088, 0, 0), u = h.glied(o, 0, -0.42, 0); return { s, o, u, fuss: h.glied(u, 0, -0.42, 0, k => {
    const nz = 9; k.geo(flaeche(12, nz + 1, (a, v) => { const z = -0.072 + v * 0.262, w = a * 2 * Math.PI, zu = Math.min(1, Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, v))) * 2.4) ** 0.6, b = (0.036 + 0.008 * G(z, 0.1, 0.06)) * zu, oben = (z < 0.03 ? 0.072 : 0.072 - 0.042 * weich(z, 0.02, 0.15)) * zu, c = Math.sin(w); return [Math.cos(w) * b, c > 0 ? -0.066 + c * oben : -0.066 + c * 0.012, z]; }), F.nuss, [0, 0, 0], { a: ART.leder }).box(0.083, 0.018, 0.255, 0x2a1b12, 0, -0.082, 0.06, { k: 0.008 }).box(0.07, 0.022, 0.07, 0x2a1b12, 0, -0.078, -0.036, { k: 0.008 }); for (let i = 0; i < 3; i++) k.box(0.034, 0.005, 0.006, F.creme, 0, -0.004 - i * 0.012, 0.045 + i * 0.02, { r: [0.5, 0, 0] }); }) }; });
  h.haut(p => { const y = p.y - HUEFTE, s = p.x < 0 ? 0 : 1, b = beine[s]; if (y > -0.2) { const o = weich(y, -0.125, -0.02) * (Math.abs(p.x) < 0.03 ? 1 : 1); return [[rumpf, o], [b.o, 1 - o]]; } const k = weich(y, -0.475, -0.365); return [[b.u, 1 - k], [b.o, k]]; }, k => {
    for (const b of beine) k.geo(schlauch(b.s * 0.088, [[0.03, 0.001, 0.001], [0.02, 0.06, 0.07], [-0.03, 0.082, 0.098], [-0.1, 0.084, 0.096], [-0.18, 0.077, 0.087], [-0.27, 0.068, 0.076], [-0.35, 0.061, 0.067], [-0.4, 0.058, 0.063, 0.003], [-0.44, 0.056, 0.06, 0.002], [-0.5, 0.055, 0.06, -0.005], [-0.58, 0.054, 0.06, -0.01], [-0.68, 0.05, 0.055, -0.006], [-0.79, 0.047, 0.053], [-0.812, 0.048, 0.055], [-0.814, 0.03, 0.03]], 14, [-0.41, -0.76]), l.hose, O, STOFF);
  });
  // Oberkörper: Hüfte, Hemd, darüber Weste, Blazer oder Schürze
  h.haut(() => [[rumpf, 1]], k => k.geo(rf.hemd(-0.13, 0.075, 0.002, 24, 8, 0), l.hose, O, STOFF));
  h.haut(() => [[koerper, 1]], k => {
    const haupt = l.jacke === 'weste' || l.jacke === 'blazer' ? l.innen : l.oben, null_ = () => 0, setze = (a, y, d) => { const p = rf.punkt(a, y, d); return [p[0], p[1] + HUEFTE, p[2]]; }, knopf = (a, y, d, f = F.messing, q = 0.006) => { const p = setze(a, y, d); k.kugel(q, f, ...p, { s: [1, 1, 0.6] }); };
    k.geo(rf.hemd(0.055, 0.605, 0.004), haupt, O, STOFF); k.geo(flaeche(16, 5, (u, v) => { const a = u * 2 * Math.PI, y = 0.56 + v * 0.13, q = [0.054, 0.048, 0.046, 0.047, 0.05, 0.052][Math.round(v * 5)] * (frau ? 0.88 : 1); return [Math.cos(a) * q, y, Math.sin(a) * q * 1.06 - 0.006 + v * 0.008]; }), l.jacke === 'rolli' ? l.haut : l.haut, O, HAUT);
    k.geo(rf.hemd(0.05, 0.082, 0.009, 24, 2, 0), 0x2a1b12, O, LEDER).box(0.036, 0.03, 0.01, F.messing, ...setze(0, 0.066, 0.012), { k: 0.004 });
    const kragen = f => { for (const s of [-1, 1]) k.geo(flaeche(10, 6, (u, v) => { const a = s * (0.25 + v * (Math.PI - 0.3)), w = u * 2 * Math.PI, breit = 0.017 + 0.011 * (1 - v) ** 2, r = (frau ? 0.05 : 0.057) + 0.004 * Math.cos(w) + 0.009 * (Math.sin(w) < 0 ? -Math.sin(w) : 0); return [Math.sin(a) * r, 0.605 + Math.sin(w) * breit - 0.012 * (1 - v) ** 2, Math.cos(a) * r * 1.06 - 0.004]; }), f, O, STOFF); };
    if (l.jacke === 'rolli') { k.geo(flaeche(18, 6, (u, v) => { const a = u * 2 * Math.PI, d = [0, 0.004, 0.009, 0.01, 0.009, 0.004, -0.004][Math.round(v * 6)] * (1 + 0.1 * Math.sin(a * 9)); return [Math.cos(a) * (0.049 + d), 0.588 + v * 0.06, Math.sin(a) * (0.052 + d) - 0.004]; }), l.oben, O, STOFF); k.geo(rf.hemd(0.07, 0.1, 0.009, 24, 2, 0), dunkel(l.oben, 0.85), O, STOFF); if (frau) { for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 2.0, p = setze(a, 0.535 - 0.075 * Math.cos(a * 1.35), 0.01); k.kugel(0.005, F.messing, ...p); } } }
    if (l.jacke === 'hemd') { kragen(l.oben); k.geo(rf.bahn(0.09, 0.585, null_, () => 0.075, 0.004, 0.004, 10, 8), misch(l.oben, 0xffffff, 0.12), O, STOFF); for (let i = 0; i < 6; i++) knopf(0, 0.13 + i * 0.075, 0.01, 0xefe6d6, 0.005); k.geo(rf.bahn(0.33, 0.41, () => 0.72, () => 0.24, 0.005, 0.004, 4, 8), dunkel(l.oben, 0.92), O, STOFF); if (frau) k.geo(rf.hemd(0.545, 0.585, 0.012, 24, 3, 0.004), 0xe8dcc8, O, STOFF); }
    if (l.jacke === 'blazer') {
      kragen(l.innen); const luecke = y => y < 0.17 ? 0.05 + (0.17 - y) * 0.9 : 0.05 + (y - 0.17) * (frau ? 1.3 : 1.45);
      k.geo(rf.bahn(-0.115, 0.592, () => Math.PI, y => Math.PI - luecke(y), 0.008, 0.012, 14, 40), l.oben, O, STOFF);
      for (const s of [-1, 1]) { k.geo(rf.bahn(0.19, 0.585, y => s * (luecke(y) + 0.12 * Math.sin(Math.PI * T.MathUtils.clamp((y - 0.17) / 0.43, 0, 1)) + 0.03), y => 0.03 + 0.17 * Math.sin(Math.PI * T.MathUtils.clamp((y - 0.17) / 0.4, 0, 1)) ** 1.2, 0.02, 0.006, 10, 10), dunkel(l.oben, 0.82), O, STOFF); k.geo(rf.bahn(0.06, 0.078, () => s * 0.95, () => 0.3, 0.021, 0.005, 2, 8), dunkel(l.oben, 0.82), O, STOFF); }
      knopf(0.1, 0.165, 0.022); knopf(0.13, 0.09, 0.022); k.box(0.04, 0.02, 0.008, 0xefe6d6, ...setze(0.78, 0.4, 0.024), { r: [0, 0.8, 0.15], k: 0.003 });
      if (l.krawatte) k.geo(rf.bahn(0.13, 0.572, null_, y => 0.09 + 0.1 * weich(0.56 - y, 0, 0.35), 0.007, 0.007, 8, 8), l.krawatte, O, STOFF).box(0.03, 0.026, 0.02, l.krawatte, 0, HUEFTE + 0.585, 0.055, { k: 0.008, a: ART.stoff }); else for (let i = 0; i < 4; i++) knopf(0, 0.22 + i * 0.085, 0.008, 0xd9ccb4, 0.0045);
    }
    if (l.jacke === 'weste') { kragen(l.innen); const luecke = y => 0.03 + Math.max(0, y - 0.32) * 2.0; k.geo(rf.bahn(0.03, 0.545, () => Math.PI, y => Math.PI - luecke(y), 0.007, 0.009, 12, 36), l.oben, O, STOFF); for (let i = 0; i < 4; i++) knopf(0.06, 0.08 + i * 0.075, 0.018); k.geo(rf.bahn(0.15, 0.162, () => 0.7, () => 0.24, 0.016, 0.004, 2, 8), dunkel(l.oben, 0.75), O, STOFF); for (let i = 0; i < 9; i++) { const u = i / 8, p = setze(0.12 + u * 0.55, 0.155 - Math.sin(u * Math.PI) * 0.03, 0.02); k.kugel(0.0038, F.messing, ...p); } if (!frau) for (const s of [-1, 1]) k.box(0.042, 0.03, 0.016, 0x5f2529, s * 0.024, HUEFTE + 0.582, 0.062, { k: 0.007, a: ART.stoff }); }
    if (l.jacke === 'schuerze') { kragen(l.oben); k.geo(rf.bahn(-0.1, 0.43, null_, y => y < 0.2 ? 1.15 : 1.15 - (y - 0.2) * 2.6, 0.012, 0.007, 12, 22), l.innen, O, LEDER); for (const s of [-1, 1]) k.geo(rf.bahn(0.42, 0.6, y => s * (0.5 + (y - 0.42) * 1.4), () => 0.09, 0.012, 0.006, 6, 8), l.innen, O, LEDER); k.geo(rf.hemd(0.125, 0.15, 0.021, 24, 2, 0), dunkel(l.innen, 0.8), O, LEDER); k.geo(rf.bahn(0.0, 0.1, null_, () => 0.55, 0.02, 0.005, 4, 12), dunkel(l.innen, 0.85), O, LEDER); for (const s of [-1, 1]) knopf(s * 0.5, 0.415, 0.022); }
  });
  const mundY = -0.0625, mundbreit = frau ? 0.0225 : 0.025;
  const kopf = h.glied(rumpf, 0, 0.668, 0, k => {
    const u = l.haut, a = l.haar, rot = new T.Color(misch(u, 0xc05048, frau ? 0.3 : 0.2)), basis = new T.Color(u), tief = new T.Color(dunkel(u, 0.72)), c = new T.Color(), stoppel = new T.Color(misch(u, a, 0.28));
    k.geo(flaeche(RING, REIHE, (i, v) => kf.punkt(winkel(i), hoch(v)), 0.3), p => { const y = p.y - KM, q = Math.abs(p.x), v = p.z > 0 ? 1 : 0; c.copy(basis).lerp(rot, v * (0.75 * G(q, 0.043, 0.018) * G(y, -0.03, 0.017) + 0.4 * G(p.x, 0, 0.012) * G(y, -0.034, 0.009))).lerp(tief, v * 0.5 * G(q, AUGE, 0.017) * G(y, 0.004, 0.012)); if (!frau && !l.bart) c.lerp(stoppel, v * 0.55 * weich(-y, 0.045, 0.075)); return c; }, [0, 0, 0], HAUT);
    for (const s of [-1, 1]) {
      const z = kf.vorn(AUGE, 0) - 0.0048, x = s * AUGE; k.kugel(0.0122, 0xf4efe8, x, KM, z, { s: [1.12, 1, 1], a: ART.lack }).geo(new T.SphereGeometry(0.0058, 14, 8), l.auge, [x, KM, z + 0.0083], { s: [1, 1, 0.72], a: ART.lack }).geo(new T.SphereGeometry(0.0028, 10, 6), 0x0c0806, [x, KM, z + 0.0112], { s: [1, 1, 0.6], a: ART.lack }).geo(new T.SphereGeometry(0.0011, 6, 5), 0xffffff, [x + 0.002, KM + 0.0024, z + 0.0126]);
      const lid = (w, r) => k.geo(new T.SphereGeometry(0.0131, 14, 6, 0, Math.PI * 2, 0, w), dunkel(u, 0.93), [x, KM, z], { r: [r, 0, s * -0.06], s: [1.14, 1, 1.02], ...HAUT }); lid(0.9, 0.06); lid(0.98, Math.PI);
      k.ring(0.0107, frau ? 0.0014 : 0.0009, 0x1a100b, x, KM + 0.0077, z, { r: [Math.PI / 2 + 0.06, 0, 0], bogen: Math.PI, s: [1.14, 1.0, 1] }); if (frau) k.box(0.006, 0.0014, 0.003, 0x1a100b, x + s * 0.0145, KM + 0.0082, z + 0.004, { r: [0, 0, s * 0.45] });
      for (let i = 0; i < 4; i++) { const q = 0.0165 + i * 0.0092, y = 0.0195 + [0.0032, 0.0046, 0.0044, 0.0008][i] + (frau ? 0.0015 : 0); k.kapsel((frau ? 0.0021 : 0.0032) * [1, 1.05, 0.9, 0.6][i], 0.0085, dunkel(a, 0.8), s * q, KM + y, kf.vorn(q, y) + 0.0012, { r: [0, s * 0.35, Math.PI / 2 + s * [0.16, 0.05, -0.14, -0.42][i]], ...HAAR }); }
      const ox = kf.punkt(Math.PI / 2, -0.06)[0]; k.kugel(0.02, u, s * (ox + 0.003), KM - 0.011, -0.01, { s: [0.34, 1.35, 0.8], r: [0.15, 0, s * -0.12], ...HAUT }).ring(0.0165, 0.0034, u, s * (ox + 0.008), KM - 0.008, -0.012, { r: [0.15, Math.PI / 2 - s * 0.25, 0], s: [0.85, 1.4, 1], ...HAUT }); if (frau) k.kugel(0.0045, F.messing, s * (ox + 0.008), KM - 0.042, -0.004);
      k.kugel(0.0028, schatten, s * 0.0068, KM - 0.0405, kf.vorn(0.004, -0.0375) - 0.004, { s: [1.3, 0.6, 1.3] });
    }
    const lippen = (y0, d, f) => k.geo(flaeche(8, 10, (i, v) => { const x = (v * 2 - 1) * mundbreit, q = Math.max(0, 1 - (x / mundbreit) ** 2), w = i * 2 * Math.PI, y = mundY + y0 * q ** 0.5 + 0.0056 * (x / mundbreit) ** 2 + Math.sin(w) * d * q ** 0.65; return [x, KM + y, kf.vorn(x, y) + 0.0004 + Math.cos(w) * 0.0035 * q ** 0.6]; }), f, [0, 0, 0], HAUT);
    lippen(0.0034, 0.0036, lippe); k.geo(flaeche(6, 8, (i, v) => { const x = (v * 2 - 1) * mundbreit * 0.98, w = i * 2 * Math.PI, q = Math.max(0, 1 - (x / mundbreit) ** 2), y = mundY - 0.001 + 0.0056 * (x / mundbreit) ** 2 + Math.sin(w) * 0.0026 * q ** 0.5; return [x, KM + y, kf.vorn(x, y) + 0.0012 + Math.cos(w) * 0.0012]; }), 0x3a1512, [0, 0, 0]);
    // Haar: Ansatz je Winkel, dann nach Frisur dicker, länger oder gelockt
    const P = [[0, 0.62], [0.55, 0.58], [0.95, 0.42], [1.3, 0.08], [1.6, 0.02], [1.95, -0.3], [2.5, -0.6], [3.2, -0.68]], ansatz = w => { let i = 0; while (i < P.length - 2 && w > P[i + 1][0]) i++; const q = weich(w, P[i][0], P[i + 1][0]); return P[i][1] + (P[i + 1][1] - P[i][1]) * q; };
    const kappe = (seite, oben, form = () => 0) => k.geo(schale(kf, (w, n, vz) => { const d = weich(n, ansatz(w) - 0.03, ansatz(w) + 0.12); return d * (seite + (oben - seite) * weich(n, 0.2, 0.9) + form(w, n, vz)) - (1 - d) * 0.012; }), a, [0, 0, 0], HAAR);
    if (l.frisur === 'kurz') { kappe(0.007, 0.02, (w, n, vz) => 0.011 * G(w, 0, 0.7) * G(n, 0.72, 0.2) + 0.004 * Math.sin(vz * 3 + n * 9) * weich(n, 0.4, 0.8)); for (let i = 0; i < 5; i++) k.kapsel(0.011, 0.055, a, 0.034 - i * 0.016, KM + 0.112 + Math.sin(i * 0.9) * 0.008, 0.052 - i * 0.005, { r: [0.95, 0, -0.75 + i * 0.12], s: [1, 1, 0.7], ...HAAR }); }
    if (l.frisur === 'dutt') { kappe(0.008, 0.013, (w, n) => 0.003 * Math.sin(w * 14) * weich(n, 0, 0.4)); k.geo(new T.SphereGeometry(0.04, 18, 14), a, [0, KM + 0.115, -0.082], { s: [1.1, 0.9, 1], ...HAAR }).ring(0.026, 0.005, F.messing, 0, KM + 0.097, -0.063, { r: [0.95, 0, 0] }); }
    if (l.frisur === 'bob') { kappe(0.013, 0.02, (w, n, vz) => 0.006 * G(w, 0.5, 0.5) * G(n, 0.65, 0.2) + 0.002 * Math.sin(vz * 12)); k.geo(vorhang(1.02, 0.02, v => [0.079 + 0.007 * Math.sin(v * 2.6) - 0.008 * v, 0.092 + 0.012 * Math.sin(v * 2.6), KM + 0.062 - v * 0.15, -0.013]), a, [0, 0, 0], HAAR); k.geo(flaeche(10, 8, (u, v) => { const w = u * 2 * Math.PI, x = 0.062 - v * 0.118, y = 0.078 - 0.02 * v - 0.01 * Math.sin(v * 3.1), n = Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, v))) ** 0.5; return [x, KM + y + Math.sin(w) * 0.016 * n, kf.vorn(x * 0.9, y - 0.01) + 0.006 + Math.cos(w) * 0.009 * n]; }), a, [0, 0, 0], HAAR); }
    if (l.frisur === 'lang') { kappe(0.011, 0.017, (w, n, vz) => 0.002 * Math.sin(vz * 12) + 0.004 * G(w, 0.6, 0.4) * G(n, 0.7, 0.2)); k.geo(vorhang(1.12, 0.021, v => [0.077 + 0.018 * v, 0.094 + 0.02 * v, KM + 0.05 - v * 0.29, -0.014 - 0.03 * weich(v, 0.3, 1)], 32, 12), a, [0, 0, 0], HAAR); }
    if (l.frisur === 'locken') { kappe(0.016, 0.022); for (let i = 0; i < 46; i++) { const w = i * 2.4, n = 0.98 - (i / 46) * 1.25, q = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); if (n < ansatz(q) + 0.04) continue; k.geo(new T.SphereGeometry(0.021 + (i % 3) * 0.003, 7, 5), a, kf.punkt(w, n, 0.019), { r: [i, i * 2, 0], ...HAAR }); } }
    if (l.bart) { k.geo(schale(kf, (w, n) => { const o = weich(w, 1.75, 1.45), y = n * KH, mund = G(w, 0, 0.33) * G(y, mundY, 0.013), d = o * weich(-y, 0.03 + 0.02 * weich(0.9 - w, 0, 0.7), 0.058 + 0.016 * weich(0.9 - w, 0, 0.7)); return d * 0.011 * (1 - 1.6 * mund) - (1 - d) * 0.012; }, 30, 26), a, [0, 0, 0], HAAR); for (const s of [-1, 1]) k.kapsel(0.0058, 0.018, a, s * 0.0125, KM - 0.05, kf.vorn(0.012, -0.05) + 0.003, { r: [0, s * 0.3, Math.PI / 2 - s * 0.35], ...HAAR }); }
    if (l.brille) { const z = kf.vorn(AUGE, 0) + 0.0135; for (const s of [-1, 1]) k.ring(0.0205, 0.0017, F.messing, s * 0.0325, KM - 0.001, z, { s: [1.08, 0.95, 1], r: [0, s * 0.1, 0] }).box(0.0022, 0.0035, 0.092, F.messing, s * 0.0725, KM + 0.004, z - 0.048, { r: [0, s * -0.22, 0] }); k.box(0.019, 0.0022, 0.0022, F.messing, 0, KM + 0.003, z + 0.002); }
    if (l.kopfhoerer) { k.ring(0.104, 0.0075, F.stahl, 0, KM + 0.022, -0.012, { bogen: Math.PI, s: [0.95, 1.13, 1.6], a: ART.leder }); for (const s of [-1, 1]) k.rohr(0.032, 0.034, 0.026, F.stahl, s * 0.093, KM - 0.008, -0.01, { r: [0, 0, Math.PI / 2], a: ART.leder }).rohr(0.02, 0.02, 0.004, F.messing, s * 0.108, KM - 0.008, -0.01, { r: [0, 0, Math.PI / 2] }); }
  });
  const mund = h.glied(kopf, 0, 0, 0, k => k.geo(flaeche(8, 10, (i, v) => { const x = (v * 2 - 1) * mundbreit * 0.94, q = Math.max(0, 1 - (x / mundbreit) ** 2), w = i * 2 * Math.PI, y = mundY - 0.0052 * q ** 0.5 + 0.0056 * (x / mundbreit) ** 2 + Math.sin(w) * 0.0042 * q ** 0.65; return [x, KM + y, kf.vorn(x, y) + 0.0002 + Math.cos(w) * 0.0045 * q ** 0.6]; }), lippe, [0, 0, 0], HAUT));
  const lz = kf.vorn(AUGE, 0) - 0.0048, lid = h.glied(kopf, 0, KM + 0.0115, lz, k => { for (const s of [-1, 1]) k.geo(new T.SphereGeometry(0.0134, 12, 8), dunkel(l.haut, 0.93), [s * AUGE, -0.0115, 0], { s: [1.12, 0.95, 1], ...HAUT }); });
  // Arme: durchgehender Ärmel über Schulter und Ellbogen. Hände: Handfläche nach innen, vier Finger in zwei Gliedern, Daumen vorne
  const dick = frau ? 0.84 : 1, rollt = l.jacke === 'schuerze', jacke = l.jacke === 'blazer' ? 0.006 : 0;
  const arme = [-1, 1].map(s => {
    const o = h.glied(rumpf, s * SCHULTER[0], SCHULTER[1], 0), u = h.glied(o, 0, -OBERARM, 0), y0 = HUEFTE + SCHULTER[1], x = s * SCHULTER[0], q = (y, a, b = a) => [y, a * dick + jacke, b * dick + jacke];
    h.haut(p => { const y = p.y - y0; if (y > -0.13) { const a = weich(y, -0.06, 0.05) * 0.55 * weich(SCHULTER[0] + 0.04 - Math.abs(p.x), 0, 0.08); return [[o, 1 - a], [koerper, a]]; } const e = weich(y, -0.325, -0.215); return [[u, 1 - e], [o, e]]; }, k => {
      const l1 = [[0.026, 0.001, 0.001], q(0.022, 0.024, 0.03), q(0.008, 0.037, 0.045), q(-0.022, 0.047, 0.054), q(-0.065, 0.051, 0.055), q(-0.12, 0.047, 0.051), q(-0.19, 0.043, 0.046), q(-0.24, 0.041, 0.043), q(-0.27, 0.041, 0.043), q(-0.3, 0.041, 0.043)];
      k.geo(schlauch(x, rollt ? [...l1.slice(0, 9), q(-0.285, 0.047), q(-0.32, 0.047), [-0.322, 0.03, 0.03]] : [...l1, q(-0.35, 0.039, 0.042), q(-0.42, 0.035, 0.038), q(-0.5, 0.031, 0.034), q(-0.515, 0.033, 0.036), [-0.517, 0.02, 0.02]], 12, [-0.27, -0.45]), arm, [0, y0, 0], STOFF);
      k.geo(schlauch(x, [q(rollt ? -0.3 : -0.49, rollt ? 0.036 : 0.027).map((v, i) => i ? v - jacke : v), ...(rollt ? [[-0.36, 0.036 * dick, 0.038 * dick], [-0.44, 0.031 * dick, 0.033 * dick]] : []), [-0.51, 0.0245 * dick, 0.029 * dick], [-0.545, 0.022 * dick, 0.029 * dick]], 12), l.haut, [0, y0, 0], HAUT);
      if (l.jacke === 'blazer') k.geo(schlauch(x, [[-0.5, 0.03, 0.033], [-0.524, 0.031, 0.034], [-0.526, 0.02, 0.02]], 12), 0xf2ece0, [0, y0, 0], STOFF); if (l.jacke === 'rolli') k.geo(schlauch(x, [[-0.48, 0.03 * dick, 0.034 * dick], [-0.485, 0.036 * dick, 0.039 * dick], [-0.522, 0.035 * dick, 0.038 * dick], [-0.524, 0.02, 0.02]], 12), dunkel(l.oben, 0.85), [0, y0, 0], STOFF);
      if (s > 0) k.ring(0.029 * dick + (rollt ? 0 : 0.007), 0.0045, 0x3a2316, x, y0 - (rollt ? 0.5 : 0.5), 0, { r: [Math.PI / 2, 0, 0], s: [0.92, 1.05, 1], a: ART.leder }).rohr(0.0165, 0.0165, 0.008, F.messing, x + 0.034 * dick + (rollt ? -0.004 : 0.004), y0 - 0.5, 0, { r: [0, 0, Math.PI / 2] });
    });
    const f = frau ? 0.9 : 1, nagel = misch(l.haut, frau ? 0xa8433f : 0xf3dcd0, 0.45);
    const hand = h.glied(u, 0, -UNTERARM, 0, k => k.geo(flaeche(12, 6, (i, v) => { const w = i * 2 * Math.PI, [y, a, b, z] = [[0.012, 0.001, 0.001, 0], [0.008, 0.019, 0.025, 0], [-0.02, 0.0165, 0.029, 0.002], [-0.045, 0.0155, 0.036, 0.001], [-0.07, 0.0135, 0.037, 0], [-0.088, 0.0105, 0.035, 0], [-0.09, 0.001, 0.02, 0]][Math.round(v * 6)]; return [Math.cos(w) * a * f, y, Math.sin(w) * b * f + z]; }), l.haut, [0, 0, 0], HAUT).kapsel(0.0112 * f, 0.026, l.haut, -s * 0.009, -0.032, 0.037 * f, { r: [-0.75, 0, 0], ...HAUT }).kapsel(0.0095 * f, 0.02, l.haut, -s * 0.013, -0.058, 0.052 * f, { r: [-0.3, 0, 0], ...HAUT }));
    const reihe = i => (0.027 - i * 0.0178) * f, f1 = h.glied(hand, 0, -0.082, 0, k => { for (let i = 0; i < 4; i++) k.kapsel(0.0091 * f, [0.026, 0.03, 0.027, 0.02][i], l.haut, 0, -0.016, reihe(i), HAUT); });
    const f2 = h.glied(f1, 0, -0.035, 0, k => { for (let i = 0; i < 4; i++) { const n = [0.019, 0.025, 0.022, 0.013][i]; k.kapsel(0.0081 * f, n, l.haut, 0, -0.013, reihe(i), HAUT).box(0.003, 0.009, 0.0095 * f, nagel, s * 0.0068 * f, -0.017 - n / 2, reihe(i), { a: ART.lack }); } });
    return { s, o, u, hand, f1, f2, ziel: new T.Vector3(s * 0.26, 0, 0.06), dreh: new T.Quaternion(), faust: 0.2 };
  });
  if (netzNur) return mergeGeometries(h.geos);
  const netz = h.fertig(g), fein = netz.geometry, fern = groeber(0.45, () => baueFigur(id, true)); lid.scale.y = 0.02;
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
  const ruf = ding(g, k => k.rohr(0.085, 0.045, 0.34, 0xd6402b, 0, 0.12, 0).kugel(0.058, 0xd6402b, 0, -0.15, 0)); ruf.position.y = 2.15;
  return { id, g, nah: an => { netz.geometry = an ? fein : fern; }, rumpf, koerper, kopf, lid, mund, arme, beine, dinge, ruf, schritt: 0, nr: 0, werk: l.werk, neig: 0, naechstesBlinzeln: 1 };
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
  zu(f.rumpf.position, 'y', sitzt ? (liegt ? 0.5 : 0.58) : HUEFTE + (geht ? Math.abs(sin(q)) * 0.025 - 0.012 : 0)); zu(f, 'neig', neig); f.rumpf.rotation.x = f.neig; f.koerper.scale.y = 1 + sin(ph * 1.6) * 0.007 * w; const wiege = geht ? sin(q) * 0.022 : sitzt ? 0 : sin(ph * 0.42) * 0.014 * w; zu(f.rumpf.rotation, 'z', wiege); zu(f.rumpf.rotation, 'y', geht ? sin(q) * 0.09 : 0);
  f.beine.forEach((b, i) => { const c = q + i * Math.PI, ob = geht ? sin(c) * -0.46 : liegt ? -1.0 : sitzt ? -1.45 : 0, un = geht ? 0.12 + Math.max(0, Math.cos(c)) * 0.75 : liegt ? 0.35 : sitzt ? 1.42 : 0; zu(b.o.rotation, 'x', ob - (geht ? 0 : f.neig)); zu(b.u.rotation, 'x', un); zu(b.fuss.rotation, 'x', geht ? -(ob + un) * 0.6 : liegt ? 0.2 : 0); b.o.rotation.z = -f.rumpf.rotation.z; b.o.rotation.y = -f.rumpf.rotation.y; });
  // Tischhöhe im Rumpfmass: Sitzende haben die Platte bei 0.80, Stehende bei 0.98
  const tisch = sitzt ? 0.25 : 0.1, trinkt = art === 'kaffee' ? T.MathUtils.smoothstep(sin(ph * 0.5), 0.72, 0.92) * w : 0, R = f.arme[0], L = f.arme[1];
  for (const a of f.arme) {
    const s = a.s; let x = s * 0.25, y = 0.0, z = 0.07, faust = 0.25, h = HAENGT, fl = false;
    if (geht && art !== 'bringt') { const c = sin(q + (s < 0 ? Math.PI : 0)); y = 0.01 + Math.abs(c) * 0.03; z = 0.04 - c * 0.2; E.set(-0.2 + c * 0.3, 0, 0); h = null; Q.setFromEuler(E); }
    else if (art === 'bringt') { x = s * 0.15; y = 0.2; z = 0.31; h = VOR; faust = 0.45; }
    else if (art === 'ruft' && s < 0) { x = -0.3; y = 0.86 + sin(t * 5) * 0.03 * w; z = 0.08; h = null; E.set(Math.PI, 0, sin(t * 5) * 0.25 * w); Q.setFromEuler(E); faust = 0; }
    else if (p.winkt && s < 0) { x = -0.34 + sin(t * 6) * 0.05 * w; y = 0.74; z = 0.12; h = null; E.set(Math.PI, 0, 0.15 + sin(t * 6) * 0.3 * w); Q.setFromEuler(E); faust = 0; }
    else if (art === 'kaffee') { if (s < 0) { const v = T.MathUtils.lerp; x = v(-0.15, -0.066, trinkt); y = v(0.31, 0.63, trinkt); z = v(0.27, 0.178, trinkt); h = null; E.set(-Math.PI / 2 - trinkt * 0.75, 0, 0); Q.setFromEuler(E); faust = 0.85; } else if (sitzt) { x = 0.17; y = 0.17; z = 0.2; fl = true; } }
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
      if (werk === 'fernrohr') { x = s * 0.09 - 0.02; y = 0.5 - (s > 0 ? 0.08 : 0) + sin(t * 0.6) * 0.012 * w; z = 0.38; h = VOR; fl = false; faust = 0.55; }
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
  const spricht = p.spricht || (art === 'reden' && !p.allein && sin(ph * 0.7) > -0.2); zu(f.mund.position, 'y', spricht ? -Math.abs(sin(t * 9 + f.nr)) * (0.6 + 0.4 * sin(t * 3.1)) * 0.0055 * w : 0);
  if (f.ruf.visible) f.ruf.position.y = (sitzt ? 1.8 : 2.15) + sin(t * 4) * 0.05 * w;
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
