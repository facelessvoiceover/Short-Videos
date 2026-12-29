// Die Agenten als einfache Cartoon-Figuren: runder Kopf, ovaler Körper, grosse Augen, dicke Finger. Bewegung: figuren.js, Gesten: gesten.js.
// Entscheid des Besitzers vom 29.12.2026: so simpel und lustig wie möglich, nicht realistisch. Das Skelett und alle Bewegungen sind geblieben.
import * as T from './vendor/three.module.js';
import { FARBE as F, ART, MATERIAL } from './bauteile.js';
import { gussSchritte, guss, ei, kapsel, smin, smax, achse } from './guss.js';

// form: w | m · leib: halbe Breite des Körpers · frisur: tolle, wuschel, glatze, turm, bob, pony, lang, locken, knoten, platt · jacke: hemd, polo, blazer, rolli, schuerze, weste
// schuh: [Farbe, Sohle] · werk: Gegenstand bei der Arbeit · nase: Grösse · hoerer: Kopfhörer · bart: voll | schnauz
export const LOOK = {
  plan: { leib: 0.227, krawatte: 0xc8402f, haut: 0xf0bd98, haar: 0x5a3822, frisur: 'tolle', jacke: 'blazer', oben: 0x27406f, innen: 0xfaf4e6, hose: 0xc4a578, schuh: [0x74401f, 0x3a2416], werk: 'karten', nase: 1.1 },
  credits: { leib: 0.250, haut: 0xf3c4a5, haar: 0xd2d0cc, frisur: 'glatze', jacke: 'weste', oben: 0x7a5636, innen: 0xbcd4f0, hose: 0x4b4e56, brille: 1, bart: 'schnauz', kette: 1, fliege: 0xc8402f, schuh: [0x33302e, 0x1a1817], werk: 'muenzen', nase: 1.45, alt: 1 },
  skript: { form: 'w', leib: 0.225, haut: 0x9a6240, haar: 0x241a17, frisur: 'turm', jacke: 'rolli', oben: 0xc93a2a, hose: 0x30406a, ohrring: 1, schuh: [0x7d4928, 0x3a2416], werk: 'feder', nase: 0.95 },
  studio: { form: 'w', leib: 0.242, haut: 0xf8cdb0, haar: 0xb8481f, frisur: 'bob', jacke: 'schuerze', oben: 0xf6eedc, innen: 0x7f9a55, pinsel: 1, hose: 0x6a4a30, schuh: [0x7a4a2c, 0x3a2416], werk: 'pinsel', nase: 0.85 },
  schnitt: { leib: 0.245, haut: 0xc78f64, haar: 0x2a1c17, frisur: 'locken', jacke: 'hemd', oben: 0x2f6b4b, hose: 0x43454c, hoerer: 0x2a2a2e, schuh: [0xf0ede6, 0xd8d3c8], werk: 'regler', nase: 1.15 },
  pruefung: { form: 'w', leib: 0.221, haut: 0xf4c7a8, haar: 0xe0ae5c, frisur: 'lang', jacke: 'blazer', oben: 0x9b897b, innen: 0xfaf4e6, hose: 0x45454d, brille: 1, schuh: [0x2c2a2a, 0x161515], werk: 'lupe', nase: 0.95 },
  upload: { leib: 0.250, krawatte: 0xc8402f, haut: 0x7d4b30, haar: 0x1f1714, frisur: 'platt', jacke: 'blazer', oben: 0x25407c, innen: 0xfaf4e6, hose: 0x25407c, hoerer: 0xd8a63c, schuh: [0x26221f, 0x141210], werk: 'mikrofon', nase: 1.25 },
  shorts: { form: 'w', leib: 0.223, haut: 0xf8cdb0, haar: 0xf2cd78, frisur: 'pony', jacke: 'hemd', oben: 0xa62a50, hose: 0x5f8cc4, schuh: [0xf0ede6, 0xd8d3c8], werk: 'handy', nase: 0.8 },
  analyse: { form: 'w', leib: 0.233, haut: 0xdca880, haar: 0x47291b, frisur: 'lang', welle: 1, jacke: 'weste', oben: 0x7f9a55, innen: 0xf8f0dd, hose: 0x9a744c, schuh: [0x7a4a2c, 0x3a2416], werk: 'fernrohr', nase: 1 },
  community: { leib: 0.250, haut: 0xb4774d, haar: 0x47281b, frisur: 'locken', jacke: 'rolli', oben: 0xe2a02c, hose: 0x5c6440, bart: 'voll', schuh: [0x7d4928, 0x3a2416], werk: 'briefe', nase: 1.2 },
  ich: { leib: 0.235, haut: 0xe6b48c, haar: 0x47301f, frisur: 'wuschel', jacke: 'polo', oben: 0x2f7a55, hose: 0x454850, schuh: [0xf4f2ec, 0xd8d3c8], werk: 'briefe', nase: 1 },
  shop: { form: 'w', leib: 0.250, haut: 0xf4c7a8, haar: 0x7a4a2c, frisur: 'knoten', jacke: 'schuerze', oben: 0xf0e2c4, innen: 0x8a5a34, hose: 0x35446a, schuh: [0x74401f, 0x3a2416], werk: 'pakete', nase: 0.9 },
};

// ---- Masse in Metern ab Boden
export const HUEFTE = 0.93, OBERARM = 0.275, UNTERARM = 0.25, OBERBEIN = 0.415, UNTERBEIN = 0.41, KNOECHEL = 0.075, AUGEN = 1.74, ARMWINKEL = 0.66, BEINWINKEL = 0.05;
export const BEINX = 0.092, SCHULTERY = 1.425, KOPF0 = [0, 1.575, -0.008], KOPFM = [0, 1.71, 0], KOPFR = [0.228, 0.212, 0.2], TIEF = 0.84, schulterx = frau => frau ? 0.155 : 0.176;
/** Augen und Mund, gemessen ab Kopfmitte. */
export const AUGX = 0.071, AUGZ = 0.158, AUGR = 0.058, MUNDY = -0.088, MUNDZ = 0.183;
const { sin, cos, exp, abs, hypot, atan2, PI, max, min, sign, sqrt } = Math, G = (x, m, s) => exp(-(((x - m) / s) ** 2)), weich = T.MathUtils.smoothstep, klemm = T.MathUtils.clamp;
const misch = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k).getHex(), dunkel = (f, k = 0.8) => new T.Color(f).multiplyScalar(k).getHex(), V = new T.Vector3();

// ---- Skelett in Ruhelage
export function skelett(frau) {
  const k = [], n = {}, neu = (name, eltern, x, y, z, q) => { const b = new T.Bone(); b.name = name; b.userData.nr = k.push(b) - 1; n[name] = b; const e = n[eltern]; b.position.set(x, y, z); if (q) b.quaternion.copy(q); if (e) { e.updateWorldMatrix(true, false); e.worldToLocal(b.position); if (q) b.quaternion.premultiply(e.getWorldQuaternion(new T.Quaternion()).invert()); e.add(b); } b.updateWorldMatrix(true, false); b.userData.ruhe = b.quaternion.clone(); b.userData.ort = b.position.clone(); return b; };
  const lokal = (name, eltern, x, y, z, q) => { const v = n[eltern].localToWorld(new T.Vector3(x, y, z)), w = n[eltern].getWorldQuaternion(new T.Quaternion()); if (q) w.multiply(q); return neu(name, eltern, v.x, v.y, v.z, w); };
  neu('wurzel', null, 0, 0, 0); neu('rumpf', 'wurzel', 0, HUEFTE, 0); neu('po', 'rumpf', 0, HUEFTE, 0); neu('bauch', 'rumpf', 0, HUEFTE + 0.1, 0); neu('brust', 'bauch', 0, HUEFTE + 0.26, 0); neu('atem', 'brust', 0, HUEFTE + 0.33, 0); neu('hals', 'brust', 0, 1.49, -0.024); neu('kopf', 'hals', ...KOPF0);
  const [ex, ey, ez] = [KOPFM[0], AUGEN, KOPFM[2] + AUGZ]; for (const [i, s] of [[0, -1], [1, 1]]) neu(`auge${i}`, 'kopf', s * AUGX, ey, ez); neu('lidO', 'kopf', ex, ey, ez); neu('lidU', 'kopf', ex, ey, ez); neu('braue', 'kopf', 0, KOPFM[1] + 0.118, ez); neu('kiefer', 'kopf', 0, KOPFM[1] + 0.02, KOPFM[2]); for (const [i, s] of [[0, -1], [1, 1]]) neu(`mund${i}`, 'kopf', s * 0.055, KOPFM[1] + MUNDY + 0.024, KOPFM[2] + MUNDZ);
  for (const [i, s] of [[0, -1], [1, 1]]) {
    neu(`schl${i}`, 'brust', s * 0.02, SCHULTERY + 0.02, 0.01); const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), s * ARMWINKEL); neu(`oarm${i}`, `schl${i}`, s * schulterx(frau), SCHULTERY, -0.008, q);
    lokal(`ellb${i}`, `oarm${i}`, 0, -OBERARM, 0); lokal(`uarm${i}`, `oarm${i}`, 0, -OBERARM, 0); lokal(`dreh${i}`, `uarm${i}`, 0, -UNTERARM * 0.55, 0); lokal(`hand${i}`, `uarm${i}`, 0, -UNTERARM, 0);
    FINGER.forEach((f, j) => { const q0 = new T.Quaternion().fromArray(f.q); if (s > 0) { q0.y *= -1; q0.z *= -1; } lokal(`f${i}${j}0`, `hand${i}`, -s * f.b[0], f.b[1], f.b[2], q0); lokal(`f${i}${j}1`, `f${i}${j}0`, 0, -f.l[0], 0); lokal(`f${i}${j}2`, `f${i}${j}1`, 0, -f.l[1], 0); });
    const qb = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), s * BEINWINKEL); neu(`hueft${i}`, 'rumpf', s * BEINX, HUEFTE - 0.03, 0, qb); neu(`obein${i}`, 'rumpf', s * BEINX, HUEFTE - 0.03, 0, qb); lokal(`knie${i}`, `obein${i}`, 0, -OBERBEIN, 0); lokal(`ubein${i}`, `obein${i}`, 0, -OBERBEIN, 0);
    const a = n[`ubein${i}`].localToWorld(new T.Vector3(0, -UNTERBEIN, 0)); neu(`fuss${i}`, `ubein${i}`, a.x, a.y, a.z, new T.Quaternion()); neu(`zeh${i}`, `fuss${i}`, a.x, a.y - 0.05, 0.095, new T.Quaternion());
  }
  for (const i of [0, 1]) { n[`hand${i}`].scale.setScalar(1.22); n[`hand${i}`].updateWorldMatrix(false, true); }
  return { k, n };
}

// ---- Hand: Handfläche zeigt bei der rechten Hand nach +x, Finger nach -y, Daumen nach +z
const nachUnten = v => new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(...v).normalize()).toArray();
export const FINGER = [
  { b: [0.001, -0.086, 0.0275], v: [0, -1, 0.07], l: [0.041, 0.025, 0.02], r: [0.0092, 0.0084, 0.0072] }, { b: [0, -0.09, 0.0092], v: [0, -1, 0.02], l: [0.045, 0.029, 0.021], r: [0.0093, 0.0085, 0.0073] },
  { b: [0.0005, -0.087, -0.0092], v: [0, -1, -0.04], l: [0.042, 0.027, 0.02], r: [0.0089, 0.0081, 0.007] }, { b: [0.002, -0.08, -0.0265], v: [0, -1, -0.11], l: [0.033, 0.02, 0.018], r: [0.0079, 0.0072, 0.0063] },
  { b: [0.008, -0.022, 0.02], v: [0.3, -0.62, 0.72], l: [0.042, 0.031, 0.024], r: [0.0128, 0.0106, 0.0088], daumen: 1 },
].map(f => ({ ...f, q: nachUnten(f.v) }));
/** Achse, um die der Daumen zur Handfläche beugt, örtlich im Daumen. */
export const DAUMENACHSE = (() => { const t = new T.Vector3(...FINGER[4].v).normalize(), z = new T.Vector3(0.75, -0.45, -0.5); return t.clone().cross(z).normalize().applyQuaternion(new T.Quaternion().fromArray(FINGER[4].q).invert()); })();
// ---- Netz sammeln: alles in dieselben Felder, am Schluss ein einziges Objekt
class Haut {
  constructor(n) { this.n = n; this.p = []; this.no = []; this.fa = []; this.ko = []; this.si = []; this.sw = []; this.ix = []; }
  punkt(x, y, z, a, b, c, f, k, art, g) {
    const w = g.filter(q => q[1] > 0.004).sort((q, r) => r[1] - q[1]).slice(0, 4), s = w.reduce((q, r) => q + r[1], 0); this.p.push(x, y, z); this.no.push(a * 32767, b * 32767, c * 32767, 0); this.fa.push(min(1, f.r) * 65535, min(1, f.g) * 65535, min(1, f.b) * 65535, 65535); for (const v of k) this.ko.push(klemm(v / 16, -1, 1) * 32767); this.ko.push(art / 16 * 32767); for (let i = 0; i < 4; i++) { this.si.push(w[i] ? this.n[w[i][0]].userData.nr : 0); this.sw.push(w[i] ? w[i][1] / s : 0); }
  }
  /** Gegossene Form: farbe Zahl oder (x, y, z) → Color, gewicht (x, y, z) → Liste, o Versatz, koord eigene Lage für Maserung. */
  form(g, farbe, art, gewicht, o = [0, 0, 0], koord) { const b = this.p.length / 3, c = new T.Color(), fest = typeof farbe !== 'function'; if (fest) c.set(farbe); for (let i = 0; i < g.p.length; i += 3) { const x = g.p[i], y = g.p[i + 1], z = g.p[i + 2]; this.punkt(x + o[0], y + o[1], z + o[2], g.n[i], g.n[i + 1], g.n[i + 2], fest ? c : farbe(x, y, z), koord ? koord(x, y, z) : [x, y, z], art, gewicht(x, y, z)); } for (const i of g.i) this.ix.push(i + b); }
  /** Fertige Form setzen: farbe Zahl oder (V) → Color, gewicht Knochenname oder (x, y, z) → Liste, p Ort, r Drehung, s Streckung. */
  netz(g, farbe, gewicht, p = [0, 0, 0], { r = [0, 0, 0], s = [1, 1, 1], q, a = ART.matt } = {}) {
    const m = new T.Matrix4().compose(new T.Vector3(...p), q || new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)), nm = new T.Matrix3().getNormalMatrix(m), w = new T.Vector3(), c = new T.Color(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, fest = typeof gewicht === 'string' ? [[gewicht, 1]] : null; if (typeof farbe !== 'function') c.set(farbe);
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i); if (typeof farbe === 'function') c.copy(farbe(V)); V.applyMatrix4(m); w.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.punkt(V.x, V.y, V.z, w.x, w.y, w.z, c, [V.x, V.y, V.z], a, fest || gewicht(V.x, V.y, V.z)); }
    for (let i = 0; i < g.index.count; i++) this.ix.push(b + g.index.getX(i)); return this;
  }
  fertig() { const g = new T.BufferGeometry(), a = (n, F2, l, s, norm) => g.setAttribute(n, new T.BufferAttribute(new F2(l), s, norm)); a('position', Float32Array, this.p, 3); a('normal', Int16Array, this.no, 4, true); a('color', Uint16Array, this.fa, 4, true); a('koord', Int16Array, this.ko, 4, true); a('skinIndex', Uint16Array, this.si, 4); a('skinWeight', Float32Array, this.sw, 4); g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.ix, 1) : new T.Uint16BufferAttribute(this.ix, 1)); return g; }
}
const spiegelachse = l => [...l.slice(1).reverse().map(v => -v), ...l.map(v => v || 0)];

// ---- Hand: drei dicke Finger und ein Daumen an denselben Gelenken wie vorher, darum greift sie genau gleich
let handform = null;
function hand() {
  if (handform) return handform; const D = FINGER.map(f => new T.Vector3(...f.v).normalize()), J = [0, 1, 3, 4], mitte = j => { const b = [...FINGER[j].b]; if (j === 1) b[2] = 0; return b; }, R = [0.0152, 0.0152, 0.0142, 0.0162];
  const glied = J.map((j, q) => { const b = mitte(j), l = FINGER[j].l.reduce((a, v) => a + v) - 0.008; return kapsel(b, b.map((v, i) => v + D[j].getComponent(i) * l), R[q], R[q] * 0.98); }), teller = ei([0.001, -0.05, 0], [0.024, 0.052, 0.043]), gelenk = kapsel([0, 0.02, 0], [0, -0.03, 0], 0.03, 0.03);
  const f = (x, y, z) => { let d = smin(teller(x, y, z), gelenk(x, y, z), 0.02); const q = min(glied[0](x, y, z), glied[1](x, y, z), glied[2](x, y, z)); return smin(smin(d, q, 0.012), glied[3](x, y, z), 0.014); }, h = 0.0112, n = guss(f, achse(-0.05, 0.085, h), achse(-0.215, 0.06, h), achse(-0.06, 0.11, h)), gew = [], z = 0.01;
  for (let i = 0; i < n.p.length; i += 3) { const [x, y, c] = [n.p[i], n.p[i + 1], n.p[i + 2]]; let j = 0, best = 9; for (let q = 0; q < 4; q++) { const d = glied[q](x, y, c); if (d < best) { best = d; j = q; } } j = J[j]; const fg = FINGER[j], b = mitte(j), t = (x - b[0]) * D[j].x + (y - b[1]) * D[j].y + (c - b[2]) * D[j].z, m = weich(t, j === 4 ? -0.015 : -z, j === 4 ? 0.016 : z), a = weich(t, fg.l[0] - z, fg.l[0] + z), e = weich(t, fg.l[0] + fg.l[1] - z, fg.l[0] + fg.l[1] + z); gew.push([['hand', 1 - m], [`f${j}0`, m * (1 - a)], [`f${j}1`, m * a * (1 - e)], [`f${j}2`, m * e]]); }
  return handform = { ...n, gew };
}

// ---- Körper: ein Ei. Höhe über der Hüfte → Anteil der vollen Breite
const EI = { m: 0.1, o: 0.48, u: 0.4 }, umriss = yr => { const k = yr > EI.m ? 2.02 : 2; return max(0, 1 - abs((yr - EI.m) / (yr > EI.m ? EI.o : EI.u)) ** k) ** (1 / k); };
const rumpfgewicht = (x, y, z) => { const yr = y - HUEFTE, a = weich(yr, 0.03, 0.17), b = weich(yr, 0.17, 0.34), at = weich(z, 0, 0.1) * G(yr, 0.33, 0.12) * 0.8; const po = weich(-yr, -0.03, 0.03); return [['po', po], ['rumpf', (1 - a) * (1 - po)], ['bauch', a * (1 - b)], ['atem', a * b * at], ['brust', a * b * (1 - at)]]; };
/** Gitter f(u, v) → Punkt, v zeigt nach oben, u gegen den Uhrzeigersinn von oben. zu: u schliesst sich. */
function gitter(nu, nv, f, zu) {
  const p = [], ix = [], b = zu ? nu : nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i < b; i++) p.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * b + i, c = j * b + (i + 1) % b; ix.push(a, c, a + b, c, c + b, a + b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** Schlauch entlang einer Linie: an(t) → Mitte, r(t) → Halbmesser, Anfang und Ende rund geschlossen. */
function schlauch(an, von, bis, r, n = 14, seg = 14) {
  const a = an(von), b = an(bis), D = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), D), W = new T.Vector3(), K = 3, N = n + K * 2;
  return gitter(seg, N, (u, v) => { const j = N - Math.round(v * N), w = u * 2 * PI; let t, s; if (j < K) { const e = j / K * PI / 2; t = von - cos(e) * r(von); s = sin(e) * r(von); } else if (j > N - K) { const e = (N - j) / K * PI / 2; t = bis + cos(e) * r(bis) * 0.6; s = sin(e) * r(bis); } else { t = von + (bis - von) * (j - K) / n; s = r(t); } W.set(sin(w) * s, 0, cos(w) * s).applyQuaternion(q); const m = an(t); return [m[0] + W.x, m[1] + W.y, m[2] + W.z]; }, true);
}
const strecke = (S, D) => t => S.map((v, i) => v + D[i] * t), armlinie = (frau, s) => strecke([s * schulterx(frau), SCHULTERY, -0.008], [s * sin(ARMWINKEL), -cos(ARMWINKEL), 0]), beinlinie = s => strecke([s * BEINX, HUEFTE - 0.03, 0], [s * sin(BEINWINKEL), -cos(BEINWINKEL), 0]);
const lang = (an, x, y) => { const a = an(0), b = an(1); return (x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]); };

// ---- Haare, gemessen ab Kopfmitte: eine Kappe mit rundem Ausschnitt fürs Gesicht, dazu je Frisur ein paar Kugeln
function haarform(l) {
  const [a, b, c] = KOPFR, kappe = (d, hoch = d) => ei([0, (hoch - d) / 2, -0.004], [a + d, b + (hoch + d) / 2, c + d]), aus = (hy = 0.175, bx = 0.2) => ei([0, -0.06, 0.2], [bx, hy, 0.215]), viele = (fs, k) => (x, y, z) => { let d = 9; for (const f of fs) d = smin(d, f(x, y, z), k); return d; }, unten = -0.085;
  const kurz = (d, extra, hy, nacken = 0.055) => { const K = kappe(d), A = aus(hy); return (x, y, z) => { const q = smax(smax(K(x, y, z), -A(x, y, z), 0.02), unten - nacken + (0.12 + nacken) * weich(z, -0.1, 0.12) - y, 0.03); return extra ? smin(q, extra(x, y, z), 0.03) : q; }; };
  switch (l.frisur) {
    case 'tolle': return kurz(0.022, viele([kapsel([-0.13, 0.17, 0.1], [0.05, 0.235, 0.12], 0.034, 0.058), kapsel([0.05, 0.235, 0.12], [0.13, 0.2, 0.06], 0.055, 0.035)], 0.02));
    case 'wuschel': return kurz(0.022, viele([[-0.14, 0.13, 0.06, -0.2, 0.2, 0.08], [-0.07, 0.18, 0.07, -0.1, 0.27, 0.1], [0.02, 0.19, 0.08, 0.04, 0.285, 0.12], [0.1, 0.17, 0.05, 0.17, 0.25, 0.07], [0.0, 0.17, -0.08, -0.02, 0.27, -0.12], [-0.12, 0.14, -0.07, -0.19, 0.21, -0.12], [0.13, 0.13, -0.06, 0.21, 0.19, -0.1]].map(q => kapsel(q.slice(0, 3), q.slice(3), 0.05, 0.014)), 0.02));
    case 'glatze': { const t = viele([-1, 1].flatMap(s => [ei([s * 0.215, 0.0, -0.05], [0.055, 0.06, 0.07]), ei([s * 0.235, 0.05, -0.07], [0.045, 0.045, 0.05]), ei([s * 0.19, -0.03, -0.12], [0.06, 0.06, 0.06])]).concat([ei([0, -0.03, -0.17], [0.15, 0.06, 0.055])]), 0.02); return t; }
    case 'turm': return kurz(0.014, viele([ei([0, 0.265, -0.02], [0.105, 0.082, 0.1]), ...[0, 1, 2, 3, 4, 5, 6].map(i => ei([sin(i * 0.9) * 0.075, 0.272 + 0.016 * (i % 2), -0.02 + cos(i * 0.9) * 0.07], [0.045, 0.045, 0.045]))], 0.008), 0.18);
    case 'platt': return kurz(0.012, (x, y, z) => smax(ei([0, 0.14, -0.01], [0.185, 0.17, 0.17])(x, y, z), y - 0.262, 0.03), 0.18, 0);
    case 'knoten': return kurz(0.02, viele([ei([0, 0.215, -0.13], [0.092, 0.085, 0.085])], 0.01), 0.165);
    case 'locken': { const k = []; for (let i = 0; i < 64; i++) { const n = 1 - 1.5 * (i + 0.5) / 64, w = i * 2.39996, r = sqrt(1 - n * n), p = [sin(w) * r * a * 1.06, n * b * 1.08 + 0.015, cos(w) * r * c * 1.06]; if (p[2] > 0.02 && p[1] < 0.125 || p[1] < -0.07) continue; k.push(ei(p, [0.05, 0.048, 0.05])); } return viele([kurz(0.022), ...k], 0.01); }
    case 'bob': case 'pony': { const K = kappe(0.024), R = ei([0, -0.045, -0.03], [0.285, 0.2, 0.235]), A = l.frisur === 'pony' ? aus(0.15, 0.185) : aus(0.178, 0.185), welle = l.frisur === 'bob' ? 0.007 : 0; return (x, y, z) => smax(smax(smin(K(x, y, z), R(x, y, z), 0.05) - welle * sin(atan2(x, z) * 9), -A(x, y, z), 0.02), -0.165 - y, 0.05); }
    default: { const K = kappe(0.024), R = viele([ei([0, -0.16, -0.13], [0.255, 0.29, 0.115]), ...[-1, 1].map(s => kapsel([s * 0.205, 0.05, -0.02], [s * 0.2, -0.25, -0.0], 0.062, 0.05))], 0.09), A = viele([...[-1, 1].map(s => ei([s * 0.075, -0.05, 0.2], [0.125, 0.185, 0.215])), kapsel([0, -0.12, 0.19], [0, -0.5, 0.19], 0.165, 0.165)], 0.02); return (x, y, z) => smax(smin(K(x, y, z), R(x, y, z), 0.05) - (l.welle ? 0.011 * sin(y * 42) * weich(-y, -0.02, 0.1) : 0), -A(x, y, z), 0.02); }
  }
}

/** Oberfläche einer Figur. */
export function baueNetz(...a) { const g = baueSchritte(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export function* baueSchritte(id, n) {
  const l = LOOK[id], frau = l.form === 'w', H = new Haut(n), W = l.leib, C = new T.Color(), [X0, Y0, Z0] = KOPFM, K = (x, y, z) => [X0 + x, Y0 + y, Z0 + z], kugel = (r, a = 16, b = 11) => new T.SphereGeometry(r, a, b), rohr = (r, h, a = 16) => new T.CylinderGeometry(r, r, h, a), ring = (r, d, a = 24, bogen) => new T.TorusGeometry(r, d, 7, a, bogen), stab = (r, h) => new T.CapsuleGeometry(r, h, 3, 8);
  /** Punkt auf dem Ei: Winkel ab vorn, Höhe über der Hüfte, Abstand zur Haut. */
  const auf = (a, yr, d = 0) => { const p = umriss(yr); return [sin(a) * (W * p + d), HUEFTE + yr, cos(a) * (W * TIEF * p + d)]; };
  /** Stoff auf dem Ei zwischen zwei Höhen und zwei Winkeln; die Ränder laufen rund in den Körper. */
  const stueck = (y0, y1, a0, a1, d, f, nu = 28, nv = 16) => { const A = typeof a0 === 'function' ? a0 : () => a0, B = typeof a1 === 'function' ? a1 : () => a1, rand = (u, n2) => { const j = Math.round(u * n2); return j === 0 || j === n2 ? 0 : 1; }, um = (u, n2) => klemm((Math.round(u * n2) - 1) / (n2 - 2), 0, 1); H.netz(gitter(nu, nv, (u, v) => { const yr = y0 + (y1 - y0) * um(v, nv), a = A(yr), b = B(yr); return auf(a + (b - a) * um(u, nu), yr, rand(u, nu) && rand(v, nv) ? d : -0.012); }), f, rumpfgewicht); };
  const rund = (y0, y1, d, f, nv = 14) => H.netz(gitter(32, nv, (u, v) => { const j = Math.round(v * nv), yr = y0 + (y1 - y0) * klemm((j - 1) / (nv - 2), 0, 1); return auf(u * 2 * PI, yr, j && j < nv ? d : -0.02); }, true), f, rumpfgewicht);
  const knopf = (a, yr, d, f = F.messing, r = 0.011) => H.netz(kugel(r, 10, 7), f, rumpfgewicht, auf(a, yr, d), { r: [0, a, 0], s: [1, 1, 0.55] });
  // ---- Hose und Oberteil
  const hemd = l.jacke === 'blazer' || l.jacke === 'weste' ? l.innen : l.oben, ob = l.jacke === 'weste' ? -0.1 : -0.13;
H.netz(gitter(32, 12, (u, v) => { const yr = EI.m - EI.u * cos(v * PI * 0.45); return auf(u * 2 * PI, min(yr, -0.1), v === 0 ? -W * umriss(yr) : 0); }, true), l.hose, rumpfgewicht); rund(ob, 0.565, 0.003, hemd, 18);
  if (l.jacke === 'blazer') { const v = y => 0.1 + max(0, y - 0.13) * 1.55 + max(0, 0.05 - y) * 1.7; stueck(-0.19, 0.53, v, y => 2 * PI - v(y), 0.013, l.oben, 40, 20); for (const s of [-1, 1]) stueck(0.17, 0.53, y => s > 0 ? v(y) - 0.03 : -v(y) - 0.02 - 0.42 * sin(PI * klemm((y - 0.17) / 0.38, 0, 1)), y => s > 0 ? v(y) + 0.02 + 0.42 * sin(PI * klemm((y - 0.17) / 0.38, 0, 1)) : -v(y) + 0.03, 0.02, dunkel(l.oben, 0.72), 8, 12); knopf(0.0, 0.1, 0.018, F.messing, 0.015); knopf(0.0, 0.03, 0.018, F.messing, 0.015); if (!l.krawatte) for (const y of [0.24, 0.34]) knopf(0, y, 0.004, 0xd8ccb4, 0.009); }
  if (l.krawatte) { stueck(0.14, 0.44, y => -0.1 - 0.2 * weich(0.44 - y, 0, 0.24) + 0.16 * weich(0.2 - y, 0, 0.06), y => 0.1 + 0.2 * weich(0.44 - y, 0, 0.24) - 0.16 * weich(0.2 - y, 0, 0.06), 0.011, l.krawatte, 8, 12); H.netz(kugel(0.026, 12, 8), dunkel(l.krawatte, 0.85), rumpfgewicht, auf(0, 0.455, 0.01), { s: [1.1, 0.8, 0.7] }); }
  if (l.jacke === 'weste') { const v = y => 0.05 + max(0, y - 0.24) * 1.9; stueck(-0.12, 0.53, v, y => 2 * PI - v(y), 0.012, l.oben, 36, 16); for (const y of [-0.06, 0.03, 0.12, 0.21]) knopf(0.09, y, 0.016); if (l.kette) for (let i = 0; i < 11; i++) { const u = i / 10; H.netz(kugel(0.0075, 7, 5), F.messing, rumpfgewicht, auf(0.14 + u * 0.72, 0.08 - sin(u * PI) * 0.05, 0.017)); } }
  if (l.jacke === 'schuerze') { stueck(-0.22, 0.3, y => -0.95 + max(0, y - 0.12) * 1.6, y => 0.95 - max(0, y - 0.12) * 1.6, 0.013, l.innen, 24, 16); rund(0.09, 0.12, 0.017, dunkel(l.innen, 0.75), 4); stueck(-0.09, 0.04, -0.42, 0.42, 0.019, dunkel(l.innen, 0.85), 12, 6); for (const s of [-1, 1]) stueck(0.28, 0.55, s * 0.6 - 0.12, s * 0.6 + 0.12, 0.01, l.innen, 5, 10); if (l.pinsel) [0xd8402f, 0x3b78c4, 0xe8b53a].forEach((f, i) => { const p = auf(-0.22 + i * 0.2, 0.055, 0.022); H.netz(stab(0.007, 0.07), 0xb98a52, rumpfgewicht, p, { r: [0, 0, (1 - i) * 0.18] }).netz(kugel(0.014, 8, 6), f, rumpfgewicht, [p[0] - (1 - i) * 0.009, p[1] + 0.05, p[2]], { s: [0.8, 1.4, 0.8] }); }); }
  if (l.jacke === 'hemd') { stueck(-0.11, 0.46, -0.09, 0.09, 0.007, dunkel(l.oben, 0.82), 5, 12); for (let i = 0; i < 5; i++) knopf(0, -0.04 + i * 0.105, 0.009, 0xf6eedc, 0.01); }
  if (l.jacke === 'polo') { stueck(0.29, 0.46, -0.1, 0.1, 0.007, dunkel(l.oben, 0.8), 5, 8); for (const y of [0.33, 0.39]) knopf(0, y, 0.009, 0xf6eedc, 0.009); }
  if (l.jacke === 'rolli') { H.netz(ring(0.105, 0.03, 26), dunkel(l.oben, 0.88), 'brust', [0, HUEFTE + 0.55, 0], { r: [PI / 2, 0, 0], s: [1.1, 0.95, 1] }); rund(ob, -0.085, 0.012, dunkel(l.oben, 0.85), 5); } else H.netz(ring(0.1, 0.02, 26), l.jacke === 'blazer' || l.jacke === 'weste' ? l.innen : misch(l.oben, 0xffffff, 0.2), 'brust', [0, HUEFTE + 0.525, 0.006], { r: [PI / 2 + 0.12, 0, 0], s: [1.12, 0.98, 1.2] });
  if (l.fliege) { for (const s of [-1, 1]) H.netz(kugel(0.03, 12, 8), l.fliege, rumpfgewicht, [s * 0.036, HUEFTE + 0.5, 0.135], { r: [0, 0, s * 0.12], s: [1.25, 0.85, 0.6] }); H.netz(kugel(0.016, 10, 7), dunkel(l.fliege, 0.75), rumpfgewicht, [0, HUEFTE + 0.5, 0.147]); }
  if (l.jacke === 'hemd' || l.jacke === 'polo') rund(ob, -0.1, 0.009, dunkel(l.oben, 0.85), 4);
  yield;
  // ---- Arme, Hände, Beine, Schuhe
  const hf = hand(), kurz = l.jacke === 'polo' ? OBERARM - 0.07 : l.jacke === 'schuerze' ? OBERARM - 0.02 : 0, AL = OBERARM + UNTERARM, stoff = l.jacke === 'weste' ? l.innen : l.oben, dick = frau ? 0.9 : 1;
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const A = armlinie(frau, s), ag = (x, y) => { const t = lang(A, x, y), e = weich(t, OBERARM - 0.055, OBERARM), u = weich(t, OBERARM, OBERARM + 0.055), d = weich(t, OBERARM + UNTERARM * 0.4, AL - 0.03); return [[`oarm${i}`, 1 - e], [`ellb${i}`, e * (1 - u)], [`uarm${i}`, u * (1 - d)], [`dreh${i}`, u * d]]; }, r = t => (0.047 - 0.006 * klemm(t / AL, 0, 1)) * dick;
    const bund = (t, R, f, d = 0.0085) => H.netz(ring(R, d, 18), f, ag, A(t), { q: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...A(1)).sub(new T.Vector3(...A(0)))) });
    H.netz(schlauch(strecke([s * 0.07, SCHULTERY - 0.03, -0.006], [s * (schulterx(frau) - 0.07), 0.03, -0.002]), 0, 1, () => r(0) * 0.99, 5), stoff, x => { const q = weich(abs(x), 0.09, schulterx(frau)); return [['brust', 1 - q], [`schl${i}`, q]]; });
    if (kurz) { H.netz(schlauch(A, kurz - 0.03, AL, t => r(t) - 0.007, 12), l.haut, ag); H.netz(schlauch(A, 0, kurz, r, 9), stoff, ag); bund(kurz, r(kurz) - 0.001, dunkel(stoff, 0.86), 0.01); } else { H.netz(schlauch(A, 0, AL - 0.02, r, 18), stoff, ag); bund(AL - 0.018, r(AL) - 0.001, l.jacke === 'blazer' ? l.innen : dunkel(stoff, 0.85), 0.01); }
    const m = n[`hand${i}`].matrixWorld, g = { p: new Float32Array(hf.p.length), n: new Float32Array(hf.p.length), i: s < 0 ? hf.i : hf.i.map((v, j) => hf.i[j - j % 3 + [0, 2, 1][j % 3]]) }, gew = []; for (let q = 0; q < hf.p.length; q += 3) { V.set(-s * hf.p[q], hf.p[q + 1], hf.p[q + 2]).applyMatrix4(m).toArray(g.p, q); V.set(-s * hf.n[q], hf.n[q + 1], hf.n[q + 2]).transformDirection(m).toArray(g.n, q); gew.push(hf.gew[q / 3].map(([k, w]) => [k[0] === 'f' ? `f${i}${k.slice(1)}` : k + i, w])); } let qf = 0; H.form(g, l.haut, ART.matt, () => gew[qf++]);
    const B = beinlinie(s), BL = OBERBEIN + UNTERBEIN, bg = (x, y) => { const t = lang(B, x, y), h = weich(t, 0, 0.09), k = weich(t, OBERBEIN - 0.07, OBERBEIN), u = weich(t, OBERBEIN, OBERBEIN + 0.07); return [[`hueft${i}`, 1 - h], [`obein${i}`, h * (1 - k)], [`knie${i}`, h * k * (1 - u)], [`ubein${i}`, h * u]]; }, br = t => (0.056 - 0.004 * klemm(t / BL, 0, 1)) * (frau ? 0.94 : 1);
    H.netz(schlauch(B, 0.02, BL - 0.02, br, 20, 16), l.hose, bg); H.netz(ring(br(BL) + 0.001, 0.0095, 20), dunkel(l.hose, 0.85), bg, B(BL - 0.018), { r: [PI / 2, 0, 0] });
    const x0 = n[`fuss${i}`].getWorldPosition(new T.Vector3()).x, sg = (x, y, z) => { const q = weich(z, 0.07, 0.12); return [[`fuss${i}`, 1 - q], [`zeh${i}`, q]]; }, schuh = gitter(20, 9, (u, v) => { const e = v * PI / 2, w = u * 2 * PI, z = cos(w), rr = cos(e) ** 0.7, hoch = 0.016 + sin(e) * (0.092 - 0.02 * max(0, z) * rr); return [x0 + sin(w) * rr * (0.07 + 0.008 * z), hoch, 0.052 + z * rr * 0.143 - (1 - rr) * 0.03]; }, true); H.netz(schuh, l.schuh[0], sg);
    H.netz(gitter(20, 5, (u, v) => { const j = Math.round(v * 5), w = u * 2 * PI, z = cos(w), rr = [0, 0.98, 1.05, 1.05, 0.98, 0.9][j], y = [0.001, 0.001, 0.006, 0.019, 0.025, 0.026][j]; return [x0 + sin(w) * rr * (0.07 + 0.008 * z), y, 0.052 + z * rr * 0.143]; }, true), l.schuh[1], sg);
    yield;
  }
  // ---- Kopf: eine Kugel mit roten Backen, Nase und Ohren
  const haut = new T.Color(l.haut), wange = new T.Color(misch(l.haut, 0xe0523f, 0.45)); H.netz(new T.SphereGeometry(1, 36, 24), v => C.copy(haut).lerp(wange, 0.85 * (1 - weich(hypot((abs(v.x) - 0.62) / 0.2, (v.y + 0.27) / 0.17), 0.45, 1)) * weich(v.z, 0.2, 0.45)), 'kopf', KOPFM, { s: KOPFR });
  H.netz(kugel(0.03 * l.nase, 16, 11), misch(l.haut, 0xd8604a, 0.24), 'kopf', K(0, -0.03, 0.204), { s: [1.12, 0.95, 1] }); if (!l.hoerer && !['bob', 'pony', 'lang'].includes(l.frisur)) for (const s of [-1, 1]) H.netz(kugel(0.045, 14, 10), misch(l.haut, 0xd8604a, 0.1), 'kopf', K(s * 0.24, -0.012, -0.004), { s: [0.55, 1, 0.85] });
  // Augen: weisse Kugeln, die Pupille dreht mit; Lider als halbe Schalen
  const lidf = dunkel(l.haut, 0.9);
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const o = K(s * AUGX, AUGEN - Y0, AUGZ), vor = { r: [PI / 2 + 0.02, 0, -s * 0.1], a: ART.lack }, st = (a, b, f, nv) => H.netz(new T.SphereGeometry(AUGR, 24, nv, 0, PI * 2, a, b - a), f, `auge${i}`, o, vor); st(0, 0.44, 0x17110f, 4); st(0.44, 1.75, 0xfdfbf6, 7); H.netz(kugel(0.0085, 8, 6), 0xffffff, `auge${i}`, [o[0] - 0.012, o[1] + 0.017, o[2] + AUGR - 0.0065], { s: [1, 1, 0.5] });
    H.netz(new T.SphereGeometry(AUGR + 0.0035, 22, 8, 0, PI * 2, 0, PI / 2), lidf, 'lidO', o, { r: [-0.78, 0, 0] }); H.netz(new T.SphereGeometry(AUGR + 0.0028, 22, 6, 0, PI * 2, PI / 2, PI / 2), lidf, 'lidU', o, { r: [0.72, 0, 0] });
    if (frau) for (let j = 0; j < 3; j++) { const w = 0.55 + j * 0.33, e = 0.78, r = AUGR + 0.01, p = [s * sin(w) * r, sin(e) * cos(w) * r, cos(e) * cos(w) * r]; H.netz(stab(0.0036, 0.022), 0x1c1310, 'lidO', p.map((v, q) => o[q] + v * 1.08), { r: [0.5, 0, -s * (0.5 + j * 0.28)] }); }
    const by = 0.118, bx = 0.074, bz = KOPFR[2] * sqrt(1 - (bx / KOPFR[0]) ** 2 - (by / KOPFR[1]) ** 2); H.netz(stab(frau ? 0.0085 : 0.0125, 0.052), l.alt ? 0xb4b1ac : dunkel(l.haar, l.haar > 0xa00000 ? 0.62 : 0.85), 'braue', K(s * bx, by, bz + 0.008), { r: [-0.45, s * 0.35, PI / 2 - s * 0.16] });
  }
  yield;
  // Mund: dunkle Form, deren Unterkante mit dem Kiefer aufgeht; die Ecken ziehen zum Lachen hoch
  const mw = frau ? 0.05 : 0.06, mundz = (x, y) => KOPFR[2] * sqrt(max(0, 1 - (x / KOPFR[0]) ** 2 - (y / KOPFR[1]) ** 2)) + 0.004, mb = l.bart === 'voll' ? 0.012 : 0;
  { const NU = 18, NV = 7, F1 = new T.Color(0x4a1512), F2 = new T.Color(0xe0665c), g = gitter(NU, NV, (u, v) => { const x = (u * 2 - 1) * mw, k = sqrt(max(0, 1 - (x / mw) ** 2)), y = MUNDY + 0.024 * (x / mw) ** 2 + (v - 0.5) * 0.0125 * (0.35 + 0.65 * k); return [x, y, mundz(x, y) + mb]; }), P = []; let q = 0;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const x = (i / NU * 2 - 1), v = 1 - j / NV, e = x * x; P.push([[`mund${x < 0 ? 0 : 1}`, e * e], ['kiefer', v * (1 - e) * (1 - e * e)], ['kopf', max(0, 1 - e * e - v * (1 - e) * (1 - e * e))]]); }
    let c = 0; H.netz(g, () => { const i = c % (NU + 1), j = c / (NU + 1) | 0; c++; const x = i / NU * 2 - 1; return C.copy(abs(x) < 0.5 && j > 0 && j < 3 ? F2 : F1); }, () => P[q++], KOPFM); for (const [i, s] of [[0, -1], [1, 1]]) H.netz(kugel(0.0062, 8, 6), 0x4a1512, `mund${i}`, K(s * mw, MUNDY + 0.024, mundz(mw, MUNDY + 0.024) - 0.002 + mb)); }
  // ---- Haare und Bart
  const hh = 0.0185, f = haarform(l), lh = l.frisur === 'lang' || l.frisur === 'bob' || l.frisur === 'pony'; H.form(yield* gussSchritte(f, spiegelachse(achse(0, 0.31, hh)), achse(l.frisur === 'lang' ? -0.46 : -0.2, 0.38, hh), achse(-0.29, 0.24, hh)), l.haar, ART.matt, lh ? (x, y) => { const b = weich(-y, 0.14, 0.34); return [['kopf', 1 - b], ['brust', b]]; } : () => [['kopf', 1]], KOPFM);
  if (l.bart === 'voll') { const S = ei([0, -0.004, 0.002], [KOPFR[0] + 0.018, KOPFR[1] + 0.02, KOPFR[2] + 0.02]), M = ei([0, MUNDY - 0.004, 0.21], [0.075, 0.034, 0.07]), O = ei([0, 0.035, 0.17], [0.19, 0.092, 0.2]); H.form(yield* gussSchritte((x, y, z) => smax(smax(smax(S(x, y, z), y + 0.0, 0.03), -0.05 - z, 0.03), max(-M(x, y, z), -O(x, y, z)), 0.014), spiegelachse(achse(0, 0.27, 0.0135)), achse(-0.26, 0.03, 0.0135), achse(-0.08, 0.25, 0.0135)), dunkel(l.haar, 0.95), ART.matt, () => [['kopf', 1]], KOPFM); }
  if (l.bart === 'schnauz') for (const s of [-1, 1]) H.netz(kugel(0.036, 16, 10), l.haar, `mund${s < 0 ? 0 : 1}`, K(s * 0.036, -0.064, 0.193), { r: [0, s * 0.2, -s * 0.32], s: [1.35, 0.58, 0.62] }).netz(kugel(0.018, 12, 8), l.haar, `mund${s < 0 ? 0 : 1}`, K(s * 0.082, -0.07, 0.176), { r: [0, 0, s * 0.5], s: [1.3, 0.7, 0.8] });
  if (l.brille) { const f2 = l.alt ? F.messing : 0x3a332c; for (const s of [-1, 1]) H.netz(ring(0.069, 0.0058, 32), f2, 'kopf', K(s * 0.0735, AUGEN - Y0, 0.193), { r: [0, s * 0.12, 0] }).netz(schlauch(strecke(K(s * 0.142, 0.034, 0.184), [s * 0.093, -0.012, -0.19]), 0, 1, () => 0.005, 3, 7), f2, 'kopf'); H.netz(stab(0.0055, 0.006), f2, 'kopf', K(0, AUGEN - Y0 + 0.012, 0.2), { r: [0, 0, PI / 2] }); }
  if (l.ohrring) for (const s of [-1, 1]) H.netz(ring(0.032, 0.0055, 22), F.messing, 'kopf', K(s * 0.243, -0.085, -0.008), { r: [0, 0.9 * s, 0] });
  if (l.hoerer) { const R = l.frisur === 'locken' ? 0.283 : 0.258; H.netz(ring(R, 0.0135, 30, PI), l.hoerer, 'kopf', K(0, -0.005, -0.01), { s: [1, l.frisur === 'platt' ? 1.07 : 1.02, 1.5] }); for (const s of [-1, 1]) H.netz(rohr(0.066, 0.045, 22), l.hoerer, 'kopf', K(s * (R - 0.008), -0.012, -0.01), { r: [0, 0, PI / 2] }).netz(ring(0.052, 0.02, 20), dunkel(l.hoerer, 0.55), 'kopf', K(s * (R - 0.032), -0.012, -0.01), { r: [0, PI / 2, 0] }); }
  return H.fertig();
}
/** Abstand zum Rumpf in Ruhelage, für die Prüfung, dass nichts im Körper steckt. */
export const rumpfabstand = id => { const W = LOOK[id].leib; return (x, y, z) => { const p = umriss(y - HUEFTE); return p < 0.01 ? 0.1 : (hypot(x / (W * p), z / (W * TIEF * p)) - 1) * W * p; }; };
// ---- Gröbere Fassungen für die Ferne: dieselben Punkte, nur weniger Dreiecke. Nahe Punkte fallen in ein Kästchen zusammen
const KASTEN = [0.012, 0.03, 0.06];
function stufen(g) {
  const p = g.attributes.position, s = g.attributes.skinIndex, f = g.attributes.color, ix = g.index.array, l = [ix], teile = [[0, ix.length]]; let ab = ix.length;
  for (const h of KASTEN) { const m = new Map(), v = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / h)},${Math.round(p.getY(i) / h)},${Math.round(p.getZ(i) / h)},${s.array[i * 4]},${f.array[i * 4] >> 11},${f.array[i * 4 + 1] >> 11},${f.array[i * 4 + 2] >> 11}`; let q = m.get(k); if (q === undefined) m.set(k, q = i); v[i] = q; }
    const o = []; for (let i = 0; i < ix.length; i += 3) { const a = v[ix[i]], b = v[ix[i + 1]], c = v[ix[i + 2]]; if (a !== b && b !== c && a !== c) o.push(a, b, c); } l.push(o); teile.push([ab, o.length]); ab += o.length; }
  const alle = new ix.constructor(ab); let q = 0; for (const x of l) { alle.set(x, q); q += x.length; } g.setIndex(new T.BufferAttribute(alle, 1)); g.userData.stufen = teile; stelleStufe(g, 0);
}
export function stelleStufe(g, i) { const t = g.userData.stufen?.[i]; if (t) g.setDrawRange(t[0], t[1]); }
/** Wie grob die Figur sein darf, damit man es nicht sieht. punkte: Bildpunkte je Meter an ihrem Ort. */
export const stufeFuer = punkte => { let s = KASTEN.length; while (s && punkte * KASTEN[s - 1] >= 1.2) s--; return s; };
/** Ein winziges Dreieck mit allen Feldern: So steht das Grafikprogramm schon bereit, bevor die Figur geformt ist. */
const platzhalter = () => { const g = new T.BufferGeometry(), a = (n, F2, l, norm) => g.setAttribute(n, new T.BufferAttribute(new F2(3 * l), l, norm)); a('position', Float32Array, 3); a('normal', Int16Array, 4, true); a('color', Uint16Array, 4, true); a('koord', Int16Array, 4, true); a('skinIndex', Uint16Array, 4); a('skinWeight', Float32Array, 4); return g; };
/** spaeter: Aufgabe annehmen und die Oberfläche in Stücken nachliefern. Gerechnet wird an einem eigenen Skelett in Ruhelage, denn das andere bewegt sich schon. */
export function baueHaut(id, n, knochen, gruppe, spaeter) {
  const m = new T.SkinnedMesh(spaeter ? platzhalter() : baueNetz(id, n), MATERIAL.figur), fertig = () => { if (!m.geometry.userData.stufen) stufen(m.geometry); m.visible = true; }; m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.7); m.add(knochen[0]); m.updateMatrixWorld(true); m.bind(new T.Skeleton(knochen)); gruppe.add(m);
  if (!spaeter) return fertig(), m; m.visible = false;
  m.userData.da = spaeter((function* () { const g = yield* baueSchritte(id, skelett(LOOK[id].form === 'w').n), alt = m.geometry; yield; stufen(g); m.geometry = g; alt.dispose(); fertig(); })()); return m;
}
