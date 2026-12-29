// Alles, was die Villa von aussen schliesst: Ziegeldächer, Glasdach über dem Hof, Uhrgaube, Vorderfront mit Portal.
import { nassesGlas } from './wasser.js';
import * as T from './vendor/three.module.js';
import { Kit, FARBE as F, ART, MATERIAL, mattes, textur } from './bauteile.js';
import { AX, GX, HZ, GZ, VZ } from './grundriss.js';

const P2 = Math.PI / 2, HOLZ = 0x3a2a1f, EISEN = 0x2b3f37, KUPFER = 0x7d5b3d, SCHNEE = new T.Color(0xf1f4f7);
const wurf = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const ZIEGEL = [0xb16e4e, 0xa4634a, 0xbd7d59, 0x985a43, 0xc18c67].map(c => new T.Color(c));

/** Eine Dachfläche aus Hohlziegeln. a: Ecke der Traufe [x, z], d: Richtung der Traufe, n: Richtung zum First, je [x, z]. l, r: 1 = schräger Grat, 0 = gerade. */
function ziegel(kit, a, d, n, lang, y0, tief, neig, l, r, schnee) {
  const B = 0.31, L = 0.44, nn = Math.hypot(1, neig), N = [-n[0] * neig / nn, 1 / nn, -n[1] * neig / nn], sp = Math.max(1, Math.round(lang / B)), b = lang / sp, p = [], ix = [], art = [];
  const welt = (s, t, h) => [a[0] + d[0] * s + n[0] * t + N[0] * h, y0 + t * neig + N[1] * h, a[1] + d[1] * s + n[1] * t + N[2] * h], um = d[1] * n[0] - d[0] * n[1] < 0, dreh = (i, j, k) => um ? ix.push(i, k, j) : ix.push(i, j, k);
  const PROFIL = [[-0.5, 0.01], [-0.3, 0.075], [0, 0.1], [0.3, 0.075], [0.5, 0.01]], grenze = s => Math.min(tief, l ? s / l : tief, r ? (lang - s) / r : tief);
  for (let c = 0; c < sp; c++) {
    const s = (c + 0.5) * b, ende = grenze(s), rand = [grenze(c * b), grenze((c + 1) * b)];
    for (let j = 0, t = -0.06; t < Math.max(...rand) - 0.02; j++, t += L / nn) {
      const i0 = p.length / 3, bis = t + (L + 0.06) / nn, w = wurf(c + a[0] * 3, j + a[1] * 7), liegt = schnee && wurf(Math.floor(c / 3) + a[1], Math.floor(j / 2) + a[0]) + 0.35 * w > (j ? 0.24 : 0.75);
      for (const [q, h] of PROFIL) { const g = q < 0 ? ende + (rand[0] - ende) * -q * 2 : ende + (rand[1] - ende) * q * 2, u = s + q * b * 1.02; p.push(...welt(u, Math.min(t, g), h * (liegt ? 0.55 : 1) + 0.04 + (liegt ? 0.055 : 0)), ...welt(u, Math.min(bis, g), h * (liegt ? 0.55 : 1) + (liegt ? 0.07 : 0.012))); const f = liegt ? SCHNEE : ZIEGEL[Math.floor(w * 5)]; art.push(f, f); }
      for (let q = 0; q < 4; q++) { const e = i0 + q * 2; dreh(e, e + 2, e + 1); dreh(e + 1, e + 2, e + 3); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); let i = 0; kit.geo(g, () => art[ix[i++]], [0, 0, 0], { a: ART.matt });
  // Unterdach, von oben und unten zu sehen
  const o = [welt(0, 0, 0), welt(lang, 0, 0), welt(lang - r * tief, tief, 0), welt(l * tief, tief, 0)], u = new T.BufferGeometry(); u.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].flatMap(q => o[q]), 3)); u.computeVertexNormals(); kit.geo(u, HOLZ, [0, 0, 0]);
  // Sparrenköpfe unter der Traufe, wie an toskanischen Villen
  // Nur wo die Traufe frei liegt: Wo ein Flügel an den anderen stösst, ragte sie sonst durch die Zimmer im Obergeschoss
  const frei = s => { const [x, , z] = welt(s, -0.12, 0); return Math.abs(x) > AX || z < HZ || z > VZ || (Math.abs(x) < GX && z > GZ); }; let von = 0, bis = lang; while (von < lang && !frei(von)) von += 0.05; while (bis > von && !frei(bis)) bis -= 0.05; const ganz = lang; lang = bis - von; if (lang < 0.2) return;
  for (let i = 0; i <= Math.floor(ganz / 0.6); i++) { const q = welt((i + 0.5) * 0.6, 0.26, 0), s = (i + 0.5) * 0.6; if (s > von + 0.05 && s < bis - 0.05) kit.box(d[0] ? 0.1 : 0.52, 0.13, d[0] ? 0.52 : 0.1, HOLZ, q[0], y0 - 0.02, q[2], { k: 0.005, a: ART.holz }); }
  // Dachrinne
  const m = welt(von + lang / 2, -0.12, 0); kit.rohr(0.075, 0.075, lang + 0.2, KUPFER, m[0], y0 - 0.03, m[2], { r: d[0] ? [0, 0, P2] : [P2, 0, 0], n: 8, a: ART.metall }).box(d[0] ? lang + 0.1 : 0.05, 0.16, d[0] ? 0.05 : lang + 0.1, F.nuss, m[0] + n[0] * 0.1, y0 - 0.06, m[2] + n[1] * 0.1, { k: 0.005 });
}
const AUF = new T.Vector3(0, 1, 0);
/** Reihe von Firstziegeln zwischen zwei Punkten. */
function first(kit, p, q, schnee) {
  const v = new T.Vector3(...q).sub(new T.Vector3(...p)), l = v.length(), n = Math.max(1, Math.round(l / 0.42)), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(AUF, v.normalize()));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; kit.geo(new T.CylinderGeometry(0.13, 0.16, l / n + 0.07, 8, 1, true), schnee && wurf(i, l) > 0.25 ? SCHNEE.getHex() : ZIEGEL[Math.floor(wurf(i, p[0]) * 5)].getHex(), p.map((x, j) => x + (q[j] - x) * t + (j === 1 ? 0.03 : 0)), { r: [e.x, e.y, e.z], a: ART.matt }); }
}
/** Dach über einem Rechteck, First längs der x- oder z-Achse. v, h: Ende als Walm (1) oder an eine Mauer stossend (0). */
function walm(kit, [x1, z1, x2, z2], y, neig, laengs, v, h, schnee) {
  const quer = laengs === 'x' ? z2 - z1 : x2 - x1, t = quer / 2, oben = y + t * neig + 0.08, b = x2 - x1, l = z2 - z1;
  if (laengs === 'x') {
    ziegel(kit, [x1, z2], [1, 0], [0, -1], b, y, t, neig, v, h, schnee); ziegel(kit, [x1, z1], [1, 0], [0, 1], b, y, t, neig, v, h, schnee);
    if (v) ziegel(kit, [x1, z1], [0, 1], [1, 0], l, y, t, neig, 1, 1, schnee); if (h) ziegel(kit, [x2, z1], [0, 1], [-1, 0], l, y, t, neig, 1, 1, schnee);
    const m = (z1 + z2) / 2, a = [x1 + v * t, oben, m], c = [x2 - h * t, oben, m]; first(kit, a, c, schnee); if (v) for (const z of [z1, z2]) first(kit, [x1, y + 0.08, z], a, schnee); if (h) for (const z of [z1, z2]) first(kit, [x2, y + 0.08, z], c, schnee);
  } else {
    ziegel(kit, [x1, z1], [0, 1], [1, 0], l, y, t, neig, v, h, schnee); ziegel(kit, [x2, z1], [0, 1], [-1, 0], l, y, t, neig, v, h, schnee);
    if (v) ziegel(kit, [x1, z1], [1, 0], [0, 1], b, y, t, neig, 1, 1, schnee); if (h) ziegel(kit, [x1, z2], [1, 0], [0, -1], b, y, t, neig, 1, 1, schnee);
    const m = (x1 + x2) / 2, a = [m, oben, z1 + v * t], c = [m, oben, z2 - h * t]; first(kit, a, c, schnee); if (v) for (const x of [x1, x2]) first(kit, [x, y + 0.08, z1], a, schnee); if (h) for (const x of [x1, x2]) first(kit, [x, y + 0.08, z2], c, schnee);
  }
}

// Vorderfront vor dem Hof: Giebel aus Kalkstein, Bogenfenster, Portal mit zwei Flügeln
export const FZ = VZ + 0.3; const FB = GX + 0.1, TRAUFE = 6.1, SPITZE = 7.7;
function baueFront(eltern, schnee) {
  const w = new Kit(), s = new T.Shape([[-FB, 0], [FB, 0], [FB, TRAUFE], [0, SPITZE + 0.12], [-FB, TRAUFE]].map(p => new T.Vector2(...p))), loch = [[0, 2.6, 0.001, 3.7], ...[-1, 1].flatMap(q => [[q * 3.35, 2.3, 0.95, 4.9], [q * 6.05, 2.3, 0.95, 4.9], [q * 8.75, 2.3, 0.95, 4.9]])];
  for (const [m, b, u, o] of loch) { const r = b / 2, h = new T.Path(); h.moveTo(m - r, u); h.lineTo(m + r, u); h.lineTo(m + r, o - r); h.absarc(m, o - r, r, 0, Math.PI, false); h.lineTo(m - r, u); s.holes.push(h); }
  w.geo(new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), F.ocker, [0, 0, FZ - 0.15], {});
  const steig = Math.atan2(SPITZE - TRAUFE, FB), schr = Math.hypot(SPITZE - TRAUFE, FB);
  for (const q of [-1, 1]) {
    w.box(schr + 0.25, 0.16, 0.56, F.stein, q * FB / 2, (TRAUFE + SPITZE) / 2 + 0.2, FZ, { r: [0, 0, -q * steig], k: 0.03 }).box(0.62, TRAUFE, 0.62, F.ocker, q * (FB - 0.2), TRAUFE / 2, FZ - 0.05, { k: 0.02 }).box(0.76, 0.2, 0.76, F.stein, q * (FB - 0.2), TRAUFE - 0.28, FZ - 0.05, { k: 0.03 }).box(0.72, 0.6, 0.72, F.stein, q * (FB - 0.2), 0.3, FZ - 0.05, { k: 0.03 });
    for (const x of [1.74, 4.7, 7.4]) w.box(0.34, 5.1, 0.1, F.ocker, q * x, 2.95, FZ + 0.18, { k: 0.02 }).box(0.44, 0.16, 0.18, F.stein, q * x, 5.45, FZ + 0.19, { k: 0.02 }).box(0.44, 0.44, 0.18, F.stein, q * x, 0.22, FZ + 0.19, { k: 0.02 });
  }
  // Hohlziegel auf dem Giebel, damit die Front zum Dach gehört
  for (const z of [-0.2, 0, 0.2]) for (const q of [-1, 1]) first(w, [q * (FB + 0.1), TRAUFE + 0.27, FZ + z], [0, SPITZE + 0.3, FZ + z], schnee);
  w.box(2 * FB - 0.4, 0.2, 0.2, F.stein, 0, 5.66, FZ + 0.2, { k: 0.03 }).box(2 * FB - 0.5, 0.07, 0.12, F.stein, 0, 5.5, FZ + 0.18, { k: 0.02 }).box(3.2, 0.06, 0.9, F.stein, 0, 0.02, FZ + 0.25, { k: 0.02 }).ring(0.34, 0.05, F.messing, 0, 6.45, FZ + 0.17).kugel(0.16, F.messing, 0, 6.45, FZ + 0.17, { s: [1, 1, 0.4] });
  for (const [m, b, u, o] of loch) {
    const r = b / 2, by = o - r, tuer = !m; w.ring(r + 0.07, 0.07, F.stein, m, by, FZ + 0.16, { bogen: Math.PI }).box(0.24, 0.32, 0.16, F.stein, m, o + 0.08, FZ + 0.19, { k: 0.03 }); for (const q of [-1, 1]) w.box(0.14, by - u, 0.1, F.stein, m + q * (r + 0.07), (by + u) / 2, FZ + 0.16, { k: 0.02 });
    if (!tuer) { w.box(b + 0.4, 0.1, 0.5, F.stein, m, u - 0.04, FZ + 0.04, { k: 0.02 }); for (const x of [-r / 3, r / 3]) w.box(0.045, by - u + r * 0.93, 0.05, EISEN, m + x, (u + by + r * 0.93) / 2, FZ); for (let i = 1; i < 5; i++) w.box(b, 0.035, 0.05, EISEN, m, u + (by - u) * i / 4, FZ); } else w.box(b, 0.1, 0.12, EISEN, m, by, FZ).box(0.05, r, 0.06, EISEN, m, by + r / 2, FZ);
    w.ring(r - 0.03, 0.035, EISEN, m, by, FZ, { bogen: Math.PI }); for (const q of [-1, 1]) w.box(0.05, by - u, 0.06, EISEN, m + q * (r - 0.03), (by + u) / 2, FZ);
    if (tuer) for (const a of [0.52, 1.05, 2.09, 2.62]) w.box(r, 0.035, 0.05, EISEN, m + Math.cos(a) * r / 2, by + Math.sin(a) * r / 2, FZ, { r: [0, 0, a] });
    const g = new T.Shape(); g.moveTo(m - r, tuer ? by : u); g.lineTo(m + r, tuer ? by : u); g.lineTo(m + r, by); g.absarc(m, by, r, 0, Math.PI, false); w.geo(new T.ShapeGeometry(g, 14), 0, [0, 0, FZ], { m: 'glas' });
  }
  // Laternen am Portal
  for (const q of [-1, 1]) w.box(0.09, 0.3, 0.05, F.messing, q * 1.72, 2.55, FZ + 0.25, { k: 0.01 }).rohr(0.012, 0.012, 0.22, F.messing, q * 1.72, 2.62, FZ + 0.36, { r: [P2, 0, 0] }).box(0.2, 0.3, 0.2, EISEN, q * 1.72, 2.4, FZ + 0.46, { k: 0.02 }).box(0.15, 0.22, 0.21, 0, q * 1.72, 2.4, FZ + 0.46, { m: 'lampe' }).box(0.21, 0.22, 0.15, 0, q * 1.72, 2.4, FZ + 0.46, { m: 'lampe' }).geo(new T.ConeGeometry(0.17, 0.12, 4), F.messing, [q * 1.72, 2.61, FZ + 0.46], { r: [0, Math.PI / 4, 0] });
  const [o, ...rest] = w.an(eltern, true, true), mat = o.material = mattes(); for (const x of rest) o.add(x);
  { const t = textur(1024, 160, (c, b, h) => { c.fillStyle = '#8a6a34'; c.font = '600 118px Cormorant Garamond,Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '26px'; c.fillText('NORTHLOOM', b / 2 + 13, h / 2, b - 40); }), n = new T.Mesh(new T.PlaneGeometry(3.0, 0.47), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, metalness: 0.3 })); n.position.set(0, 4.55, FZ + 0.158); o.add(n); }
  // Türflügel: gehen auf, sobald jemand kommt
  const fluegel = [-1, 1].map(q => { const g = new T.Group(), k = new Kit(), b = 1.25, h = 2.36, x = -q * b / 2; g.position.set(q * 1.27, 0.03, FZ + 0.02); k.box(b, 0.62, 0.06, F.laden, x, 0.31, 0, { k: 0.01 }).box(b - 0.3, 0.36, 0.08, 0x3b564b, x, 0.32, 0, { k: 0.02 }).box(b, 0.14, 0.06, F.laden, x, h - 0.07, 0, { k: 0.01 }); for (const s of [-1, 1]) k.box(0.13, h, 0.06, F.laden, x + s * (b / 2 - 0.065), h / 2, 0, { k: 0.01 }); k.box(0.03, 1.6, 0.05, F.laden, x, 1.42, 0); for (const y of [1.15, 1.68]) k.box(b - 0.2, 0.03, 0.05, F.laden, x, y, 0); k.box(b - 0.2, 1.62, 0.012, 0, x, 1.42, 0, { m: 'glas' });
    for (const s of [-1, 1]) k.box(0.05, 0.2, 0.012, F.messing, -q * (b - 0.065), 1.05, s * 0.035, { k: 0.004 }).rohr(0.011, 0.011, 0.07, F.messing, -q * (b - 0.065), 1.09, s * 0.065, { r: [P2, 0, 0] }).rohr(0.011, 0.011, 0.13, F.messing, -q * (b - 0.13), 1.09, s * 0.1, { r: [0, 0, P2] }); k.an(g, true, true)[0].material = mat; o.add(g); return g; });
  let offen = 0; const tor = (nah, dt) => { const ziel = nah ? 1 : 0; if (offen === ziel) return false; offen = dt ? offen + T.MathUtils.clamp(ziel - offen, -dt * 1.4, dt * 1.4) : ziel; const w = offen * offen * (3 - 2 * offen) * 1.65; fluegel[0].rotation.y = -w; fluegel[1].rotation.y = w; return true; };
  return { front: { o, mat, fluegel, e: 0, front: 1, mitte: new T.Vector3(0, 1.5, FZ), dr: 0, lang: 2 * FB, sicht: 1, ziel: 1 }, tor };
}

export function baueDach(szene, { schnee, tafel }) {
  const g = new T.Group(), k = new Kit(); szene.add(g);
  const haupt = 0.62, YH = 6.74;
  walm(k, [-AX - 0.45, HZ - 0.45, AX + 0.45, GZ + 0.45], YH, haupt, 'x', 1, 1, schnee);
  walm(k, [GX - 0.45, -12, AX + 0.45, VZ + 0.45], YH, haupt, 'z', 0, 1, schnee); walm(k, [-AX - 0.45, -12, -GX + 0.45, VZ + 0.45], YH, haupt, 'z', 0, 1, schnee);
  // Kamine mit Tonhauben
  for (const [x, z, y, h] of [[-16.7, 4.0, 7.1, 2.8], [-13.4, -13.6, 7.6, 2.8], [7.2, -13.6, 7.6, 2.7], [15.4, 4.0, 7.5, 2.5]]) { k.box(0.95, h, 0.66, F.ocker, x, y + h / 2, z, { k: 0.02 }).box(1.1, 0.12, 0.82, F.stein, x, y + h, z, { k: 0.03 }).box(1.04, 0.1, 0.75, F.stein, x, y + h - 0.35, z, { k: 0.03 }); for (const q of [-0.24, 0.24]) k.rohr(0.12, 0.15, 0.34, 0x8c5c45, x + q, y + h + 0.2, z, { offen: 1 }).rohr(0.11, 0.11, 0.02, 0x15110e, x + q, y + h + 0.3, z); if (schnee) k.box(1.08, 0.07, 0.8, 0xf4f6f8, x, y + h + 0.08, z, { k: 0.03 }); }
  // Fallrohre an den Ecken
  for (const [x, z, h] of [[-AX - 0.2, HZ - 0.2, 6.6], [AX + 0.2, HZ - 0.2, 6.6], [-AX - 0.2, VZ + 0.2, 6.6], [AX + 0.2, VZ + 0.2, 6.6]]) k.rohr(0.045, 0.045, h, KUPFER, x, h / 2, z, { a: ART.metall, n: 8 });
  // Uhrgaube über dem Hof
  { const y = 7.55, z = GZ - 0.45, P = [[2.1, 0], [2.1, 1.0], [1.5, 1.35], [1.15, 1.95], [0, 2.6]]; k.geo(new T.ExtrudeGeometry(new T.Shape([...P, ...P.slice(0, -1).reverse().map(([a, b]) => [-a, b])].map(p => new T.Vector2(...p))), { depth: 1.9, bevelEnabled: false }), F.ocker, [0, y, z - 1.9], {}); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) { const [a, b] = P[i], [c, d] = P[i + 1]; k.box(Math.hypot(a - c, b - d) + 0.08, 0.1, 2.1, schnee ? 0xf1f4f7 : F.stein, s * (a + c) / 2, y + (b + d) / 2 + 0.03, z - 0.9, { r: [0, 0, s * Math.atan2(d - b, c - a)], k: 0.02 }); } k.ring(0.62, 0.05, F.messing, 0, y + 1.35, z + 0.01).kugel(0.12, F.messing, 0, y + 2.75, z - 0.9);
    const u = new T.Mesh(tafel.geometry, tafel.material.clone()); u.position.set(0, y + 1.0, z + 0.02); u.name = 'uhr'; g.add(u); }
  // ---- Glasdach: Eisenrahmen mit Scheiben, seitlich auf den Mauern
  const zv = FZ - 0.1, zh = GZ - 0.05, sx = GX - 0.1, tief = zv - zh, neig = Math.atan2(SPITZE - TRAUFE, sx), schr = Math.hypot(SPITZE - TRAUFE, sx), n = 18;
  k.box(0.14, 0.2, tief, EISEN, 0, SPITZE + 0.02, (zv + zh) / 2, { k: 0.02 });
  for (const s of [-1, 1]) {
    k.box(0.2, 0.18, tief, EISEN, s * sx, TRAUFE, (zv + zh) / 2, { k: 0.02 });
    for (let i = 0; i <= n; i++) { const z = zh + tief * i / n; k.box(schr, i % 2 ? 0.07 : 0.13, i % 2 ? 0.045 : 0.08, EISEN, s * sx / 2, (TRAUFE + SPITZE) / 2, z, { r: [0, 0, -s * neig], k: 0.01 }); }
    for (const t of [0.25, 0.5, 0.75]) k.box(0.05, 0.05, tief, EISEN, s * sx * t, SPITZE + (TRAUFE - SPITZE) * t, (zv + zh) / 2, { k: 0.01 });
  }
  // zugbänder quer durch den Hof halten den Rahmen
  for (let i = 2; i < n; i += 4) k.rohr(0.018, 0.018, sx * 2, EISEN, 0, TRAUFE + 0.02, zh + tief * i / n, { r: [0, 0, P2], n: 6 });
  const netze = k.an(g, true, true), mat = mattes(); netze[0].material = mat;
  const quad = [], q4 = (a, b, c, d) => quad.push(...a, ...b, ...c, ...a, ...c, ...d); for (const s of [-1, 1]) q4([0, SPITZE + 0.05, zh], [s * sx, TRAUFE + 0.05, zh], [s * sx, TRAUFE + 0.05, zv], [0, SPITZE + 0.05, zv]);
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(quad, 3)); gg.computeVertexNormals();
  const glas = nassesGlas(new T.MeshStandardMaterial({ color: 0xbfd2d4, transparent: true, opacity: 0.34, roughness: 0.04, metalness: 0.35, side: T.DoubleSide, depthWrite: false, emissive: 0xffbf78, emissiveIntensity: 0 })), scheibe = new T.Mesh(gg, glas); scheibe.renderOrder = 2; g.add(scheibe);
  const uhr = g.children.find(o => o.name === 'uhr'), alle = [[mat, 1], [glas, 0.34], [uhr.material, 1]];
  const { front, tor } = baueFront(szene, schnee); let himmel = null;
  return {
    g, front, tor, sicht: 1,
    /** 1 = zu, 0 = weg. Dazwischen löst sich das Dach weich auf. */
    zeige(a) { this.sicht = a; g.visible = a > 0.01; for (const [m, o] of alle) m.opacity = o * a; mat.transparent = a < 1; mat.depthWrite = a > 0.6; netze[0].castShadow = a > 0.5; },
    /** Das Glas spiegelt den Himmel der Tageszeit und leuchtet nachts von innen. */
    himmel(l) {
      const t = textur(64, 128, (c, b, h) => { const v = c.createLinearGradient(0, 0, 0, h); l.himmel.forEach((f, i) => v.addColorStop(i * 0.24, f)); v.addColorStop(0.52, l.berge[0]); v.addColorStop(1, l.berge[2]); c.fillStyle = v; c.fillRect(0, 0, b, h); }); t.mapping = T.EquirectangularReflectionMapping; himmel?.dispose(); himmel = t;
      glas.envMap = t; glas.envMapIntensity = l.nacht ? 0.7 : 1.1; glas.emissiveIntensity = l.nacht ? 0.42 : l.lampe > 1 ? 0.2 : 0; glas.needsUpdate = true; uhr.material.emissiveIntensity = l.nacht ? 0.75 : 0.12;
    },
  };
}
