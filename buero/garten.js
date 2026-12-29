// Draussen: Gelände, Bäume, Pool, Kapelle, Einfahrt mit Kurier. Dazu Regen, Schnee, Blüten und Laub.
import * as T from './vendor/three.module.js';
import { baueKapelle } from './kapelle.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Kit, FARBE as F, ART, textur, bild, flicken } from './bauteile.js';
import { lavendel, baueBecken } from './pool.js';
import { FELD, WEGE, RONDELL as RZ, imHaus, baueSchnee } from './schnee.js';
import { WASSER, wasserflaeche } from './wasser.js';

const P2 = Math.PI / 2, zufall = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Tor vorn, Hecke hinten. In der Mitte der Hecke geht es zum Golfplatz. */
export const TZ = 31.4, HINTEN_Z = -21.6;
export function baueGarten(szene, st) {
  const winter = st.jahreszeit === 'winter', herbst = st.jahreszeit === 'herbst', bluete = st.jahreszeit === 'fruehling', k = new Kit(), z = zufall(11), g = new T.Group(); szene.add(g);
  // ---- Gelände als gemalte Karte, mit Aussparung für das Becken
  const wiese = winter ? '#c6d0d6' : herbst ? '#8f8f58' : '#7f9a5a', POOL = { x: -24.7, z: 1.6, b: 6, t: 10 };
  const karte = textur(2560, 1991, (c, b, h) => {
    const m = b / FELD.b, X = x => (x - FELD.x + FELD.b / 2) * m, Z = y => (y - FELD.z + FELD.t / 2) * m, feld = (x1, z1, x2, z2, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(X(x1), Z(z1), (x2 - x1) * m, (z2 - z1) * m, r * m); c.fill(); };
    c.fillStyle = wiese; c.fillRect(0, 0, b, h);
    for (let i = 0; i < 9000; i++) { const v = z(); c.fillStyle = winter ? `hsl(208 22% ${76 + v * 12}% / .5)` : herbst ? `hsl(${40 + v * 25} 34% ${36 + v * 16}% / .35)` : `hsl(${80 + v * 20} 32% ${36 + v * 16}% / .35)`; c.beginPath(); c.ellipse(z() * b, z() * h, 3 + v * 11, 2 + v * 5, v * 3, 0, 7); c.fill(); }
    if (!winter) for (let i = 0; i < FELD.b; i += 2) { c.fillStyle = 'rgb(255 255 220 / .05)'; c.fillRect(i * m, 0, m, h); }                       // Mähstreifen
    if (herbst || bluete) for (let i = 0; i < 1100; i++) { c.fillStyle = herbst ? ['#b9652a', '#c4913a', '#94432a'][i % 3] : ['#f4c9d4', '#fff', '#f3e08a'][i % 3]; c.beginPath(); c.arc(z() * b, z() * h, 2 + z() * 1.6, 0, 7); c.fill(); }
    const kies = winter ? '#bdb8ae' : '#cdbd9f', rand = winter ? '#a39e95' : '#a8977a', weg = WEGE;
    for (const [d, f] of [[0.14, rand], [0, kies]]) { for (const [x1, y1, x2, y2] of weg) feld(x1 - d, y1 - d, x2 + d, y2 + d, 0.3, f); c.beginPath(); c.arc(X(0), Z(RZ), (4.9 + d) * m, 0, 7); c.fill(); }
    const drauf = (x, y) => Math.hypot(x, y - RZ) < 4.8 || weg.some(([a, b2, c2, d]) => x > a && x < c2 && y > b2 && y < d); for (let i = 0; i < 16000; i++) { const x = FELD.x + (z() - 0.5) * FELD.b, y = FELD.z + (z() - 0.5) * FELD.t; if (!drauf(x, y)) continue; c.fillStyle = `hsl(36 18% ${50 + z() * 34}% / .5)`; c.beginPath(); c.arc(X(x), Z(y), 1 + z() * 1.6, 0, 7); c.fill(); }
    c.fillStyle = rand; c.beginPath(); c.arc(X(0), Z(RZ), 2.14 * m, 0, 7); c.fill(); c.fillStyle = wiese; c.beginPath(); c.arc(X(0), Z(RZ), 2 * m, 0, 7); c.fill();
    feld(-32.3, -5.6, -17.8, 8.6, 0.1, winter ? '#a49c8e' : '#b3a68e'); for (let x = -32.3; x < -17.9; x += 0.9) for (let y = -5.6; y < 8.5; y += 0.9) { const v = z(); feld(x + 0.02, y + 0.02, Math.min(x + 0.88, -17.82), Math.min(y + 0.88, 8.58), 0.02, `hsl(${36 + v * 6} ${winter ? 10 : 20 + v * 6}% ${winter ? 72 + v * 8 : 73 + v * 8}%)`); }
  });
  let boden; { const s = new T.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new T.Vector2(x * FELD.b / 2, y * FELD.t / 2))), px = POOL.x - FELD.x, pz = FELD.z - POOL.z; s.holes.push(new T.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => new T.Vector2(px + x * POOL.b / 2, pz + y * POOL.t / 2)))); const geo = new T.ShapeGeometry(s), p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / FELD.b + 0.5, p.getY(i) / FELD.t + 0.5); geo.rotateX(-P2);
    boden = new T.Mesh(geo, new T.MeshStandardMaterial({ map: karte, roughness: 0.95 })); boden.position.set(FELD.x, -0.02, FELD.z); boden.receiveShadow = true; g.add(boden); }
  // Die Erde hält Abstand zur Beckenwand: lägen beide in derselben Ebene, flackerte das Becken bei jeder Kamerabewegung
  { const f = winter ? 0x8d8577 : 0x6d5640, x0 = -FELD.b / 2, x1 = FELD.b / 2, z0 = FELD.z - FELD.t / 2, z1 = FELD.z + FELD.t / 2, LUFT = 0.08, pl = POOL.x - POOL.b / 2 - LUFT, pr = POOL.x + POOL.b / 2 + LUFT, po = POOL.z - POOL.t / 2 - LUFT, pu = POOL.z + POOL.t / 2 + LUFT, klotz = (a, b, c, d) => k.box(c - a, 1.6, d - b, f, (a + c) / 2, -0.84, (b + d) / 2, { k: 0.005 }); klotz(x0 - 0.1, z0 - 0.1, pl, z1 + 0.1); klotz(pr, z0 - 0.1, x1 + 0.1, z1 + 0.1); klotz(pl, z0 - 0.1, pr, po); klotz(pl, pu, pr, z1 + 0.1); }

  // ---- Pflanzen: Kronen mit unruhiger Oberfläche, im Winter liegt oben Schnee
  const laub = winter ? [0x5f6f55, 0x56684f] : herbst ? [0xb0622a, 0xc08a36, 0x94452a] : [0x5b7a40, 0x6d8c4c, 0x4c6a38], baeume = [], SCHNEE = new T.Color(0xeef2f5), hell = new T.Color(), v3 = new T.Vector3();
  const krone = (kit, f, x, y, zz, s, fein = 2, schnee = 0.42) => { const o = new T.IcosahedronGeometry(1, s[0] < 0.3 ? 1 : fein), p = o.attributes.position; for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); const w = 1 + 0.09 * Math.sin(v3.x * 9 + x) * Math.sin(v3.y * 8 + y) + 0.07 * Math.sin(v3.z * 11 + zz + v3.x * 5); p.setXYZ(i, v3.x * w, v3.y * w, v3.z * w); } const c = new T.Color(f); kit.geo(o, v => winter && v.y > schnee + 0.16 * Math.sin(v.x * 7 + v.z * 5) ? SCHNEE : hell.copy(c).multiplyScalar(0.72 + 0.3 * (v.y + 1) / 2 + 0.12 * Math.sin(v.x * 13 + v.z * 17)), [x, y, zz], { s, a: ART.matt }); };
  const zypresse = (x, y, s) => { k.rohr(0.08 * s, 0.12 * s, 0.5 * s, 0x5a4230, x, 0.25 * s, y); for (const [h, r, l] of [[1.35, 0.5, 1.15], [2.35, 0.43, 1.2], [3.35, 0.29, 1.15]]) krone(k, 0x3b5740, x, h * s, y, [r * s, l * s, r * s], 2, h > 3 ? 0.2 : 0.75); };
  const baum = (x, y, s) => { const q = new Kit(), o = new T.Group(); o.position.set(x, 0, y); q.rohr(0.1 * s, 0.19 * s, 1.6 * s, 0x6a5240, 0, 0.8 * s, 0, { a: ART.holz }); for (let i = 0; i < 5; i++) { const a = i * 1.257; q.rohr(0.03 * s, 0.075 * s, 1.1 * s, 0x6a5240, Math.cos(a) * 0.32 * s, 1.85 * s, Math.sin(a) * 0.32 * s, { r: [Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65], a: ART.holz }); } for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i ? 0.72 : 0) * s, d = (0.56 + (i % 3) * 0.1) * s; krone(q, laub[i % laub.length], Math.cos(a) * r, (2.35 + (i ? (i % 3) * 0.28 : 0.75)) * s, Math.sin(a) * r, [d, d * 0.76, d]); } if (bluete || herbst) for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 1.15 * s; q.kugel(bluete ? 0.08 : 0.065, bluete ? 0xf6d3dc : 0xa83e2a, Math.cos(a) * r, (2.1 + (i % 5) * 0.2) * s, Math.sin(a) * r); } q.an(o); g.add(o); baeume.push(o); };
  for (const [x, y, s] of [[-4.8, 28.6, 1.1], [4.8, 28.6, 1.1], [-6.2, 21.6, 1], [6.2, 21.6, 1], [-5.2, 25.2, 1], [5.2, 25.2, 1], [-32.7, -7.5, 1.15], [-30.2, -11.2, 1.1], [-20.4, -13.5, 1.2], [-20.2, -17.6, 1.05], [21, -17, 1.2], [23.4, -13.4, 1], [33.2, -3, 1.1], [33.2, 9.6, 1.05], [21, -4.4, 0.9], [21, 6.4, 0.9]]) zypresse(x, y, s);
  for (const [x, y, s] of [[-12, 28.4, 1.15], [-23.6, 16.6, 1.3], [32.4, 15.4, 1.1], [-32.4, 27.4, 1.1], [29, -11.6, 1.3], [-26, -17.4, 1.2], [-32.6, 13.4, 1]]) baum(x, y, s);
  const hecke = (x, y, b, t) => { k.box(b, 0.9, t, winter ? 0x4d6048 : 0x47633c, x, 0.44, y, { k: 0.1 }).box(b + 0.06, 0.5, t + 0.06, F.stein, x, 0.06, y, { k: 0.02 }); if (winter) k.box(b - 0.02, 0.09, t, 0xeef2f5, x, 0.91, y, { k: 0.04 }); }; for (const s of [-1, 1]) { hecke(s * 19.1, 32, 31.8, 0.7); hecke(s * 35, 5, 0.7, 53.3); hecke(s * 25.2, HINTEN_Z, 19, 0.7); }
  // Rondell: Rosen und Buchs um eine Marmorurne
  { const x = 0, y = RZ; for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 0.75 + Math.sqrt(i / 40) * 1.05; krone(k, winter ? 0x5f7056 : [0x4c6a38, 0x5b7a40][i % 2], x + Math.cos(a) * q, 0.17, y + Math.sin(a) * q, [0.2, 0.17, 0.2], 1, 0.6); if (!winter) for (let j = 0; j < 2; j++) k.kugel(0.055, [0xb9584a, 0xefdcd2, 0xd9a99c][(i + j) % 3], x + Math.cos(a + j) * q, 0.36, y + Math.sin(a + j * 0.2) * q); } k.box(0.7, 0.62, 0.7, F.stein, x, 0.31, y, { k: 0.03 }).box(0.86, 0.09, 0.86, F.stein, x, 0.65, y, { k: 0.02 }).geo(new T.LatheGeometry([[0, 0], [0.2, 0], [0.12, 0.1], [0.12, 0.18], [0.36, 0.4], [0.42, 0.68], [0.5, 0.74], [0.5, 0.8], [0, 0.72]].map(p => new T.Vector2(...p)), 28), F.stein, [x, 0.7, y]); for (let i = 0; i < 7; i++) krone(k, winter ? 0x5f7056 : 0x5b7a40, x + Math.cos(i * 0.9) * 0.24 * (i ? 1 : 0), 1.62 + (i ? 0 : 0.18), y + Math.sin(i * 0.9) * 0.24 * (i ? 1 : 0), [0.24, 0.2, 0.24], 1, 0.3); }
  const topf = (x, y, s = 1, y0 = 0) => { k.rohr(0.3 * s, 0.21 * s, 0.5 * s, F.ziegel, x, y0 + 0.25 * s, y).ring(0.3 * s, 0.025, F.messing, x, y0 + 0.46 * s, y, { r: [P2, 0, 0] }).rohr(0.035, 0.045, 0.7 * s, 0x6a5240, x, y0 + 0.8 * s, y); krone(k, winter ? 0x5f7056 : 0x4f6e3c, x, y0 + 1.38 * s, y, [0.42 * s, 0.42 * s, 0.42 * s], 2, 0.5); if (!winter) for (let i = 0; i < 9; i++) k.kugel(0.045, bluete ? 0xfdf3ea : 0xd99a34, x + Math.cos(i * 2.4) * 0.4 * s, y0 + (1.25 + (i % 4) * 0.11) * s, y + Math.sin(i * 2.4) * 0.4 * s); };
  for (const s of [-1, 1]) { topf(s * 2.35, 11.4); topf(s * 10.2, 11.3, 0.9); topf(s * 3.5, 29.6, 1.1); }
  for (const [x, y, l, r] of [[-14.2, 11.1, 5.4, 0], [14.2, 11.1, 5.4, 0], [-6.2, 11.3, 5.6, 0], [6.2, 11.3, 5.6, 0], [18.45, 0.6, 7.4, 1], [-3.35, 23, 3.6, 1], [3.35, 23, 3.6, 1]]) lavendel(k, x, y, l, r, winter);
  // Bank im Hof, Bänke am Rondell
  const bank = (x, y, r) => { const alt = k.lage; k.lage = new T.Matrix4().makeRotationY(r).setPosition(x, 0, y); for (let i = 0; i < 4; i++) k.box(1.9, 0.035, 0.1, F.eiche, 0, 0.47, -0.16 + i * 0.115, { k: 0.01 }); for (let i = 0; i < 3; i++) k.box(1.9, 0.1, 0.03, F.eiche, 0, 0.62 + i * 0.13, -0.25 - i * 0.022, { k: 0.01 }); for (const s of [-0.85, 0.85]) k.box(0.05, 0.46, 0.44, F.stahl, s, 0.23, 0, { k: 0.01 }).box(0.05, 0.5, 0.05, F.stahl, s, 0.72, -0.28, { k: 0.01, r: [-0.16, 0, 0] }).box(0.05, 0.04, 0.42, F.eiche, s, 0.66, 0, { k: 0.01 }).kugel(0.03, F.messing, s, 0.99, -0.32); k.lage = alt; };
  bank(-4.6, -4.52, 0); bank(-3.4, 19.3, 2.35); bank(3.4, 19.3, -2.35);
  // Pollerleuchten an den Wegen
  for (const [x, y] of [[-3.05, 12.4], [3.05, 12.4], [-6.5, 14.0], [-11.5, 14.0], [-16.6, 14.0], [7, 13.9], [12, 13.9], [17, 13.9], [22, 13.9], [25.9, 9], [28.5, 9], [-18.2, -10.2], [-18.2, -15], [21.4, 0.6], [21.4, -8], [-3, 26], [3, 26]]) k.rohr(0.045, 0.055, 0.6, F.stahl, x, 0.3, y).rohr(0.04, 0.04, 0.1, 0, x, 0.64, y, { m: 'lampe' }).rohr(0.075, 0.075, 0.025, F.messing, x, 0.71, y);
  const becken = baueBecken(g, k, POOL, { winter, topf, krone });

  const decke = winter ? baueSchnee(g) : null;
  // ---- Pfützen: nach dem Regen stehen sie auf Wegen und Terrasse und spiegeln Haus und Himmel
  const pfuetzen = new T.Mesh(mergeGeometries([[1.0, 12.6, 0.8], [-1.6, 11.8, 0.55], [-3.4, 15.5, 0.75], [3.1, 18.1, 0.9], [1.3, 22.2, 0.75], [-1.2, 25.8, 0.95], [-6.1, 12.7, 0.7], [-13.4, 12.4, 0.95], [6.9, 15, 0.6], [12.8, 14.8, 0.8], [22.4, 15.2, 0.5], [27.1, 8.6, 0.6], [-30.9, -3.2, 0.75], [-30.4, 4.6, 0.85], [-18.6, 10.7, 0.5]].map(([x, y, r], i) => {
    const n = 40, p = [x, 0, y], u = [0.5, 0.5], ix = []; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, q = r * (1 + 0.22 * Math.sin(a * 2 + i) + 0.13 * Math.sin(a * 3 + i * 2.1) + 0.07 * Math.sin(a * 7 + i)); p.push(x + Math.cos(a) * q * 1.3, 0, y + Math.sin(a) * q * 0.85); u.push(0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2); ix.push(0, (j + 1) % n + 1, j + 1); }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); o.setIndex(ix); o.computeVertexNormals(); return o; })), wasserflaeche({ farbe: 0x4a4238, unruhe: 0.12, klar: 0.62, rand: 1 }));
  pfuetzen.material.defines = { ...pfuetzen.material.defines, USE_UV: '' }; pfuetzen.position.y = 0.004; pfuetzen.visible = false; pfuetzen.receiveShadow = true; g.add(pfuetzen);

  // ---- Kapelle
  const kap = baueKapelle(st), kapelle = kap.g; g.add(kapelle);

  // ---- Tor, Mauer und Kurier
  for (const s of [-1, 1]) { k.box(0.7, 2.3, 0.7, F.kalk, s * 2.75, 1.15, TZ).box(0.86, 0.14, 0.86, F.stein, s * 2.75, 2.35, TZ).box(0.3, 0.42, 0.3, F.stahl, s * 2.75, 2.65, TZ, { k: 0.03 }).box(0.22, 0.3, 0.31, 0, s * 2.75, 2.65, TZ, { m: 'lampe' }).box(0.31, 0.3, 0.22, 0, s * 2.75, 2.65, TZ, { m: 'lampe' }); for (let i = 0; i < 9; i++) k.rohr(0.018, 0.018, 1.45 + Math.sin(i / 8 * P2) * 0.4, F.stahl, s * 2.38, (1.45 + Math.sin(i / 8 * P2) * 0.4) / 2 + 0.1, TZ - 0.3 - i * 0.25); k.rohr(0.02, 0.02, 2.0, F.stahl, s * 2.38, 0.35, TZ - 1.3, { r: [P2, 0, 0] }).rohr(0.02, 0.02, 2.0, F.stahl, s * 2.38, 1.25, TZ - 1.3, { r: [P2, 0, 0] }); for (const y of [14.6, 24]) k.rohr(0.03, 0.05, 1.7, F.stahl, s * (y < 18 ? 5.4 : 3.2), 0.85, y).box(0.24, 0.34, 0.24, F.stahl, s * (y < 18 ? 5.4 : 3.2), 1.85, y, { k: 0.03 }).box(0.17, 0.24, 0.25, 0, s * (y < 18 ? 5.4 : 3.2), 1.85, y, { m: 'lampe' }).box(0.25, 0.24, 0.17, 0, s * (y < 18 ? 5.4 : 3.2), 1.85, y, { m: 'lampe' }); }
  const kurier = new T.Group(); kurier.position.set(1.1, 0, 27.4); g.add(kurier); const q = new Kit(); q.box(1.5, 1.35, 2.2, F.laden, 0, 1.05, 0.35, { k: 0.1 }).box(1.46, 0.75, 0.9, F.laden, 0, 0.75, -1.0, { k: 0.14 }).box(1.3, 0.5, 0.08, 0x9fc0c6, 0, 1.38, -0.86, { r: [0.35, 0, 0] }).box(1.54, 0.08, 3.0, F.creme, 0, 0.62, -0.1).box(1.2, 0.12, 0.1, F.stahl, 0, 0.45, -1.46); for (const x of [-0.72, 0.72]) for (const y of [-0.95, 0.95]) q.rohr(0.27, 0.27, 0.16, F.stahl, x, 0.28, y, { r: [0, 0, P2] }).rohr(0.14, 0.14, 0.17, F.creme, x, 0.28, y, { r: [0, 0, P2] }); for (const x of [-0.5, 0.5]) q.kugel(0.1, 0, x, 0.72, -1.44, { m: 'lampe' }); q.box(0.5, 0.36, 0.4, F.sand, 0, 1.92, 0.4).box(0.07, 0.365, 0.405, F.ofen, 0, 1.92, 0.4).box(0.36, 0.26, 0.34, F.eicheHell, 0.05, 1.87, 0.95); q.an(kurier); { const t = textur(256, 100, (c, b, h) => { c.fillStyle = '#5f7f78'; c.fillRect(0, 0, b, h); c.fillStyle = '#fff6e4'; c.font = '600 56px Cormorant Garamond,Georgia,serif'; c.textAlign = 'center'; c.fillText('Northloom', b / 2, 66, b - 16); }); for (const s of [-1, 1]) { const o = bild(kurier, 1.5, 0.58, t, s * 0.765, 1.2, 0.35); o.rotation.y = s * P2; } }
  k.an(g);

  // ---- Niederschlag und Blätter: nur über Garten und Hof, nie in den Zimmern
  const HOCH = 16, ort = haus => { for (;;) { const x = FELD.x + (z() - 0.5) * (FELD.b - 1), y = FELD.z + (z() - 0.5) * (FELD.t - 1); if (imHaus(x, y, 0.6) === haus) return [x, y]; } };
  const fall = (n, linie, material, haus = false) => { const p = []; for (let i = 0; i < n; i++) { const [x, y] = ort(haus), h = z() * HOCH; for (const o of [0, HOCH]) { p.push(x, h + o, y); if (linie) p.push(x, h + o + linie, y); } } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const o = linie ? new T.LineSegments(geo, material) : new T.Points(geo, material); o.visible = false; o.frustumCulled = false; g.add(o); material.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), haus ? -7.4 : 0), new T.Plane(new T.Vector3(0, -1, 0), HOCH)]; return o; };
  const punkt = textur(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 13, 0, 7); c.fill(); });
  const regen = fall(2000, 0.55, new T.LineBasicMaterial({ color: 0x9db8c8, transparent: true, opacity: 0.55 })), schnee = fall(2400, 0, new T.PointsMaterial({ color: 0xffffff, size: 0.13, map: punkt, transparent: true, depthWrite: false, opacity: 0.95 })), blatt = (herbst || bluete) ? fall(110, 0, new T.PointsMaterial({ color: herbst ? 0xc9742f : 0xf4c3d0, size: 0.17, map: punkt, transparent: true, depthWrite: false })) : null;
  // Über dem Haus fällt es nur bis auf das Dach
  const regenHaus = fall(420, 0.55, regen.material.clone(), true), schneeHaus = fall(420, 0, schnee.material.clone(), true); let zu = true;
  let wetter = 'klar', fahrt = 1, viel = true;
  return {
    kapelle, kap, becken, schnee: decke, pfuetzen, POOL,
    /** Nasser Boden ist dunkler und glänzt. */
    nass(n) { if (pfuetzen.visible === n) return; pfuetzen.visible = n; boden.material.roughness = n ? 0.42 : 0.95; boden.material.color.setScalar(n ? 0.74 : 1); },
    g, stelle(w) { wetter = w; WASSER.regen.value = w === 'regen' ? 1 : w === 'sturm' ? 1.4 : 0; regen.visible = viel && (w === 'regen' || w === 'sturm'); schnee.visible = viel && w === 'schnee'; regenHaus.visible = zu && regen.visible; schneeHaus.visible = zu && schnee.visible; if (blatt) blatt.visible = viel && w !== 'regen'; }, dach(d) { zu = d; this.stelle(wetter); }, sparen() { viel = false; this.stelle(wetter); },
    laeute() { kap.laeute(); fahrt = 0; },
    bewege(t, dt) {
      const sturm = wetter === 'sturm'; if (regen.visible) { regen.position.y = -(t * 15 % HOCH); regen.rotation.z = sturm ? 0.09 : 0.02; } if (schnee.visible) { schnee.position.y = -(t * 1.3 % HOCH); schnee.position.x = Math.sin(t * 0.5) * 0.5; } regenHaus.position.y = regen.position.y; schneeHaus.position.y = schnee.position.y; if (blatt?.visible) { blatt.position.y = -(t * 0.7 % HOCH); blatt.position.x = Math.sin(t * 0.8) * 0.6; }
      baeume.forEach((b, i) => { b.rotation.z = Math.sin(t * (sturm ? 2.6 : 0.9) + i) * (sturm ? 0.055 : 0.01); }); becken.bewege(t);
      kap.bewege(t, dt); if (fahrt < 1) { fahrt = Math.min(1, fahrt + dt / 9); const u = fahrt, w = u < 0.4 ? u / 0.4 : u < 0.65 ? 1 : 1 - (u - 0.65) / 0.35; kurier.position.z = 27.4 - w * w * (3 - 2 * w) * 5.4; }
      return sturm ? Math.max(0, Math.sin(t * 0.37) - 0.985) * Math.max(0, Math.sin(t * 23)) * 40 : 0;   // seltenes Wetterleuchten
    },
  };
}
