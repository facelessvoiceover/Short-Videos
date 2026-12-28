// Die Kapelle im Garten: begehbar, mit sechs Farbfenstern für die sechs Tage der Schöpfung und einem Rosenfenster für den siebten.
// Kerzen zum Anzünden, Glockenseil, aufgeschlagene Bibel mit dem Wort des Tages. Alles gebaut und gemalt, keine Bilddateien.
import * as T from './vendor/three.module.js';
import { Kit, FARBE as F, ART, textur, bild } from './bauteile.js';
import { KAPELLE as M } from './grundriss.js';
import { zeilen } from './umbruch.js';

const P2 = Math.PI / 2, W = 0.2, Y = M.y, H = M.hoch, B = M.w / 2, L = M.tief / 2, FIRST = 2.0, FEN = { z: [-2.35, 0, 2.35], b: 0.84, u: 0.95, h: 1.75 };
export const TAGE = ['Licht', 'Himmel und Wasser', 'Land und Pflanzen', 'Sonne, Mond und Sterne', 'Fische und Vögel', 'Tiere und Garten'];
/** Glas: kleine Scheiben in zwei Farbtönen, darüber das Motiv, alles mit Bleiruten. */
function scheibe(b, h, farben, motiv) {
  return textur(b, h, c => {
    const n = 5, m = Math.round(n * h / b), p = (i, j) => [i / n * b + (i && i < n ? Math.sin(i * 7.3 + j * 3.1) * b * 0.05 : 0), j / m * h + (j && j < m ? Math.cos(i * 4.7 + j * 5.9) * b * 0.05 : 0)], blei = '#1d1a18'; c.lineJoin = 'round';
    const feld = (pts, f, dick = 3) => { c.beginPath(); pts.forEach(q => c.lineTo(...q)); c.closePath(); c.fillStyle = f; c.fill(); c.lineWidth = dick; c.strokeStyle = blei; c.stroke(); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j / m, f = farben(o, i * 13 + j * 7); feld([p(i, j), p(i + 1, j), p(i, j + 1)], f[0]); feld([p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], f[1]); }
    const kreis = (x, y, r, f, dick = 5) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); c.lineWidth = dick; c.strokeStyle = blei; c.stroke(); };
    const pfad = (d, f, x = 0, y = 0, s = 1, dick = 5) => { c.save(); c.translate(x, y); c.scale(s, Math.abs(s)); const q = new Path2D(d); c.fillStyle = f; c.fill(q); c.lineWidth = dick / Math.abs(s); c.strokeStyle = blei; c.stroke(q); c.restore(); };
    motiv?.({ c, feld, kreis, pfad, b, h, blei }); c.strokeStyle = blei; c.lineWidth = 12; c.strokeRect(0, 0, b, h);
  });
}
const wahl = (...p) => (o, n) => { const k = Math.min(p.length - 1, Math.floor(o * p.length + ((n * 7) % 5) * 0.08)), l = p[k]; return [l[n % l.length], l[(n + 1) % l.length]]; };
const NACHT = ['#1c2f6b', '#253f86', '#30509c'], BLAU = ['#3f79b8', '#5b95cc', '#7fb2dc'], GOLD = ['#f2b53a', '#f7cf6b', '#e8953a'], GRUEN = ['#3f8a4e', '#5ba35a', '#2f7048'], MEER = ['#1f6f86', '#2c8b9c', '#195a78'], ROT = ['#b8382e', '#d0573a', '#96283a'];
const vogel = 'M0 0C14 -26 40 -34 62 -26C46 -20 36 -8 30 6C48 4 64 8 74 18C52 22 30 24 14 18C4 26 -12 28 -26 24L-14 12C-20 6 -12 -2 0 0Z', fisch = 'M-40 0C-20 -24 20 -24 38 -2L60 -20L56 22L38 4C18 26 -20 24 -40 0Z';
const MOTIV = [
  [wahl(NACHT, GOLD, ['#fbe7a8', '#f7cf6b'], NACHT), ({ feld, kreis, b, h }) => { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 118 : 165; feld([[b / 2 + Math.cos(a - 0.12) * 40, h * 0.42 + Math.sin(a - 0.12) * 40], [b / 2 + Math.cos(a) * r, h * 0.42 + Math.sin(a) * r], [b / 2 + Math.cos(a + 0.12) * 40, h * 0.42 + Math.sin(a + 0.12) * 40]], i % 2 ? '#f7cf6b' : '#fff0bd', 4); } kreis(b / 2, h * 0.42, 50, '#fffbe6'); }],
  [wahl(BLAU, ['#a9cfe8', '#cfe5f2'], MEER, MEER), ({ pfad, b, h }) => { for (const [x, y, s] of [[70, 110, 1.1], [170, 190, 1.3]]) pfad('M-50 18C-70 -6 -36 -24 -24 -14C-14 -40 26 -36 28 -12C54 -18 62 14 44 18Z', '#f6fafc', x, y, s); for (let i = 0; i < 4; i++) pfad(`M-20 0C20 -34 50 -34 80 -6C110 -34 150 -34 180 -6C210 -34 240 -34 290 0L290 40L-20 40Z`, ['#7fc0cf', '#4aa3b5', '#2c8b9c', '#195a78'][i], -i * 14, h * 0.56 + i * 52); }],
  [wahl(BLAU, ['#a9cfe8', '#cfe5f2'], GRUEN, ['#8a5a34', '#a06a3c']), ({ pfad, kreis, feld, b, h }) => { pfad(`M0 ${h * 0.7}C60 ${h * 0.6} 170 ${h * 0.62} 256 ${h * 0.7}L256 ${h}L0 ${h}Z`, '#3f8a4e'); feld([[b / 2 - 13, h * 0.8], [b / 2 - 8, h * 0.4], [b / 2 + 8, h * 0.4], [b / 2 + 13, h * 0.8]], '#7a4a2a'); for (const [x, y, r] of [[-52, 0.38, 42], [52, 0.38, 42], [0, 0.29, 50], [-26, 0.46, 34], [28, 0.46, 34]]) kreis(b / 2 + x, h * y, r, '#5ba35a'); for (const [x, y] of [[-50, 0.36], [46, 0.4], [4, 0.27], [-16, 0.45], [26, 0.33]]) kreis(b / 2 + x, h * y, 10, '#d0382e', 3); for (const x of [40, 210]) { feld([[x - 2, h * 0.9], [x, h * 0.8], [x + 2, h * 0.9]], '#2f7048', 3); kreis(x, h * 0.79, 13, '#f2b53a', 4); } }],
  [wahl(GOLD, ['#e8953a', '#d0573a'], NACHT, NACHT), ({ feld, kreis, pfad, b, h }) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; feld([[b / 2 + Math.cos(a - 0.16) * 46, h * 0.25 + Math.sin(a - 0.16) * 46], [b / 2 + Math.cos(a) * 88, h * 0.25 + Math.sin(a) * 88], [b / 2 + Math.cos(a + 0.16) * 46, h * 0.25 + Math.sin(a + 0.16) * 46]], '#fbe7a8', 4); } kreis(b / 2, h * 0.25, 46, '#f7b733'); pfad('M20 -50A52 52 0 1 0 20 50A40 40 0 1 1 20 -50Z', '#f3efd9', 96, h * 0.7, 1.05); for (const [x, y, r] of [[190, 0.58, 18], [212, 0.74, 13], [168, 0.86, 16], [40, 0.88, 12], [60, 0.55, 12]]) feld(Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * Math.PI / 5) * (i % 2 ? r * 0.42 : r), h * y - Math.cos(i * Math.PI / 5) * (i % 2 ? r * 0.42 : r)]), '#fff0bd', 3); }],
  [wahl(['#cfe5f2', '#a9cfe8'], BLAU, MEER, MEER), ({ pfad, h }) => { pfad(vogel, '#fbf3df', 70, 105, 1.25); pfad(vogel, '#f2b53a', 185, 190, -1.0); pfad(`M-10 0C30 -26 70 -26 100 0C130 -26 180 -26 270 0L270 30L-10 30Z`, '#7fc0cf', 0, h * 0.53); for (const [x, y, s, f] of [[90, 0.67, 1.2, '#e8953a'], [170, 0.79, -1.1, '#d0382e'], [84, 0.9, 0.9, '#f7cf6b']]) pfad(fisch, f, x, h * y, s); }],
  [wahl(['#cfe5f2', '#a9cfe8'], GRUEN, ['#5ba35a', '#7db560'], GRUEN), ({ pfad, kreis, b, h }) => { pfad(`M0 ${h * 0.62}C70 ${h * 0.52} 180 ${h * 0.55} 256 ${h * 0.6}L256 ${h}L0 ${h}Z`, '#4c9450'); pfad('M-62 60L-62 12C-60 -14 -30 -20 6 -16C22 -34 28 -48 26 -70L38 -58L44 -76L52 -56C66 -52 68 -38 56 -32C50 -18 50 0 46 14L46 60L34 60L32 24L-40 24L-46 60Z', '#b9743a', 112, h * 0.62, 1.15); kreis(66, h * 0.86, 30, '#f6f1e4'); kreis(98, h * 0.835, 15, '#4a3a30'); pfad(vogel, '#fbf3df', 150, h * 0.2, 1.1); for (const x of [180, 214, 150]) kreis(x, h * 0.9, 9, '#d0382e', 3); }],
];
export function baueKapelle(st) {
  const winter = st.jahreszeit === 'winter', g = new T.Group(), k = new Kit(), drin = new T.Group(), q = new Kit(), dach = winter ? 0xf1f5f7 : F.ziegel, x0 = M.x, z0 = M.z, bx = (b, h, t, f, x, y, z, o) => k.box(b, h, t, f, x0 + x, y, z0 + z, o); g.add(drin);
  // ---- Mauern mit echten Öffnungen
  bx(M.w + 0.7, Y - 0.02, M.tief + 0.7, F.stein, 0, (Y - 0.02) / 2 - 0.01, 0, { k: 0.02 }); bx(1.7, 0.1, 0.5, F.stein, 0, 0.05, L + 0.55, { k: 0.02 });
  for (const s of [-1, 1]) {
    const x = s * (B + W / 2), oben = Y + FEN.u + FEN.h; bx(W, FEN.u, M.tief + 2 * W, F.kalk, x, Y + FEN.u / 2, 0, { k: 0.005 }); bx(W, H - FEN.u - FEN.h, M.tief + 2 * W, F.kalk, x, (oben + Y + H) / 2, 0, { k: 0.005 });
    const kanten = [-L - W, ...FEN.z.flatMap(z => [z - FEN.b / 2, z + FEN.b / 2]), L + W]; for (let i = 0; i < kanten.length; i += 2) bx(W, FEN.h, kanten[i + 1] - kanten[i], F.kalk, x, Y + FEN.u + FEN.h / 2, (kanten[i] + kanten[i + 1]) / 2, { k: 0.005 });
    for (const z of FEN.z) { bx(0.3, 0.07, FEN.b + 0.2, F.stein, x + s * 0.06, Y + FEN.u - 0.02, z, { k: 0.01 }); bx(0.3, 0.09, FEN.b + 0.2, F.stein, x + s * 0.06, oben + 0.03, z, { k: 0.01 }); }
    bx(0.34, 2.5, 0.42, F.kalk, s * (B + W + 0.12), 1.25, -1.18, { k: 0.02 }); bx(0.34, 2.5, 0.42, F.kalk, s * (B + W + 0.12), 1.25, 1.18, { k: 0.02 });
  }
  const TB = 1.3, TH = 2.3; for (const s of [-1, 1]) bx(B - TB / 2, H, W, F.kalk, s * (B + TB / 2) / 2, Y + H / 2, L + W / 2, { k: 0.005 }); bx(TB, H - TH, W, F.kalk, 0, Y + (H + TH) / 2, L + W / 2, { k: 0.005 }); bx(M.w, H, W, F.kalk, 0, Y + H / 2, -L - W / 2, { k: 0.005 });
  for (const s of [-1, 1]) bx(0.14, TH + 0.06, 0.3, F.stein, s * (TB / 2 + 0.05), Y + TH / 2, L + W / 2, { k: 0.015 }); bx(TB + 0.4, 0.16, 0.32, F.stein, 0, Y + TH + 0.07, L + W / 2, { k: 0.015 });
  const giebel = loch => { const f = new T.Shape([[-B - W, 0], [B + W, 0], [0, FIRST]].map(p => new T.Vector2(...p))); if (loch) { const c = new T.Path(); c.absarc(0, 0.72, 0.5, 0, Math.PI * 2, true); f.holes.push(c); } return new T.ExtrudeGeometry(f, { depth: W, bevelEnabled: false, curveSegments: 24 }); };
  k.geo(giebel(false), F.kalk, [x0, Y + H, z0 + L]).geo(giebel(true), F.kalk, [x0, Y + H, z0 - L - W]);
  // ---- Dach und Türmchen
  const w = Math.atan2(FIRST, B + W), lang = Math.hypot(FIRST, B + W) + 0.42; for (const s of [-1, 1]) { const mx = s * (B + W + 0.3) / 2, my = Y + H + FIRST - (B + W + 0.3) / 2 * Math.tan(w); bx(lang, 0.08, M.tief + 0.9, F.nuss, mx, my + 0.05, 0, { r: [0, 0, -s * w], k: 0.005 }); const n = 14; for (let i = 0; i < n; i++) bx(lang + 0.06, 0.07, (M.tief + 1) / n - 0.012, i % 2 && !winter ? 0x6d5a50 : dach, mx + s * 0.05, my + 0.14, -(M.tief + 1) / 2 + (i + 0.5) * (M.tief + 1) / n, { r: [0, 0, -s * w], k: 0.03 }); }
  const tz = L - 0.55, ty = Y + H + FIRST; bx(1.5, 0.8, 0.8, F.kalk, 0, ty + 0.1, tz); for (const s of [-1, 1]) bx(0.28, 1.2, 0.6, F.kalk, s * 0.55, ty + 1.05, tz); bx(1.55, 0.2, 0.74, F.kalk, 0, ty + 1.72, tz); k.geo(new T.ConeGeometry(1.02, 0.7, 4), dach, [x0, ty + 2.17, z0 + tz], { r: [0, Math.PI / 4, 0], s: [1, 1, 0.62] }); bx(0.05, 0.62, 0.05, F.messing, 0, ty + 2.78, tz); bx(0.32, 0.05, 0.05, F.messing, 0, ty + 2.88, tz);
  const glocke = new T.Group(); glocke.position.set(x0, ty + 1.55, z0 + tz); g.add(glocke); new Kit().geo(new T.LatheGeometry([[0.03, 0], [0.13, -0.05], [0.17, -0.3], [0.27, -0.46], [0.24, -0.46]].map(p => new T.Vector2(...p)), 20), F.messing, [0, 0, 0]).kugel(0.05, F.stahl, 0, -0.47, 0).an(glocke);
  // Türe steht offen, Laternen links und rechts
  for (const s of [-1, 1]) { k.box(TB / 2, TH - 0.04, 0.07, F.nuss, x0 + s * (TB / 2 + 0.06 + 0.3), Y + TH / 2, z0 + L + W + 0.18, { r: [0, s * 0.35, 0], k: 0.01 }); k.box(0.16, 0.24, 0.16, F.stahl, x0 + s * 1.5, 2.05, z0 + L + W + 0.12, { k: 0.02 }).box(0.11, 0.17, 0.17, 0, x0 + s * 1.5, 2.05, z0 + L + W + 0.12, { m: 'lampe' }); }
  k.an(g);

  // ---- Farbfenster: leuchten von innen am Tag, von aussen bei Nacht
  const scheiben = []; const glas = (t, geo, x, y, z, r) => { const m = new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.8, side: T.DoubleSide, roughness: 0.35 }), o = new T.Mesh(geo, m); o.position.set(x0 + x, y, z0 + z); o.rotation.y = r; g.add(o); scheiben.push(m); return o; };
  const texte = MOTIV.map(([f, m]) => scheibe(256, 512, f, m)); texte.forEach((t, i) => { const s = i < 3 ? -1 : 1, z = FEN.z[i < 3 ? 2 - i : i - 3]; glas(t, new T.PlaneGeometry(FEN.b, FEN.h), s * (B + 0.1), Y + FEN.u + FEN.h / 2, z, -s * P2); });
  const rose = scheibe(512, 512, wahl(NACHT, NACHT), ({ c, feld, kreis }) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, u = a + Math.PI / 6, r = 236, p = (w1, q1) => [256 + Math.cos(w1) * q1, 256 + Math.sin(w1) * q1]; feld([p(a, 96), p(a, r), p((a + u) / 2, r + 12), p(u, r), p(u, 96)], [ROT, GOLD, BLAU][i % 3][0], 7); kreis(...p((a + u) / 2, 168), 26, [GOLD, ROT, GOLD][i % 3][1], 6); } kreis(256, 256, 100, '#2c5f9e', 8); c.save(); c.translate(236, 262); c.scale(1.5, 1.5); const v = new Path2D(vogel); c.fillStyle = '#fffaf0'; c.fill(v); c.lineWidth = 4; c.strokeStyle = '#1d1a18'; c.stroke(v); c.restore(); });
  glas(rose, new T.CircleGeometry(0.52, 40), 0, Y + H + 0.72, -L - 0.1, 0);

  // ---- Innen
  const I = (b, h, t, f, x, y, z, o) => q.box(b, h, t, f, x0 + x, Y + y, z0 + z, o), R = (a, b, h, f, x, y, z, o) => q.rohr(a, b, h, f, x0 + x, Y + y, z0 + z, o);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 13; j++) I(M.w / 8 - 0.008, 0.03, M.tief / 13 - 0.008, (i + j) % 2 ? 0xd8cdb9 : 0xb9a98f, -B + (i + 0.5) * M.w / 8, -0.013, -L + (j + 0.5) * M.tief / 13, { a: ART.stein });
  I(1.0, 0.014, 5.6, 0x7a2430, 0, 0.012, 0.7, { a: ART.teppich, k: 0.004 }); I(M.w - 0.02, 0.16, 1.7, F.stein, 0, 0.08, -L + 0.86, { k: 0.01 }); for (const s of [-1, 1]) { I(0.03, 0.1, M.tief - 0.02, F.nuss, s * (B - 0.02), 0.05, 0); I(0.02, 0.05, M.tief - 0.02, F.nuss, s * (B - 0.015), 0.86, 0); }
  for (const z of [-2.7, -1.1, 0.5, 2.1]) { for (const s of [-1, 1]) q.box(Math.hypot(FIRST, B) + 0.1, 0.16, 0.13, F.nuss, x0 + s * B / 2, Y + H + FIRST - B / 2 * Math.tan(w) - 0.16, z0 + z, { r: [0, 0, -s * w], k: 0.01 }); I(M.w, 0.15, 0.14, F.nuss, 0, H + 0.02, z, { k: 0.01 }); }
  // Altar, schlichtes Kreuz, Blumen
  I(1.7, 0.86, 0.62, F.stein, 0, 0.59, -L + 0.72, { k: 0.02 }); I(1.86, 0.07, 0.76, F.stein, 0, 1.055, -L + 0.72, { k: 0.015 }); I(0.7, 0.012, 0.8, 0xf7f2e6, 0, 1.098, -L + 0.72, { a: ART.stoff }); I(0.7, 0.55, 0.012, 0xf7f2e6, 0, 0.83, -L + 1.107, { a: ART.stoff }); I(0.3, 0.04, 0.008, F.messing, 0, 0.72, -L + 1.118); I(0.04, 0.3, 0.008, F.messing, 0, 0.78, -L + 1.119);
  I(0.13, 1.9, 0.08, F.nuss, 0, 2.2, -L + 0.06, { k: 0.01 }); I(1.05, 0.13, 0.08, F.nuss, 0, 2.62, -L + 0.065, { k: 0.01 });
  for (const s of [-1, 1]) { R(0.07, 0.09, 0.03, F.messing, s * 0.62, 1.105, -L + 0.62); R(0.018, 0.018, 0.22, F.messing, s * 0.62, 1.22, -L + 0.62); R(0.032, 0.032, 0.3, 0xf3ead8, s * 0.62, 1.48, -L + 0.62); q.kugel(0.017, 0, x0 + s * 0.62, Y + 1.665, z0 - L + 0.62, { m: 'lampe', s: [0.7, 1.8, 0.7] }); R(0.1, 0.07, 0.3, F.creme, s * 1.35, 0.31, -L + 0.6, { a: ART.lack }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.04 + (i % 4) * 0.045; q.kugel(0.06, i % 3 ? (i % 2 ? 0xf6efe2 : 0xe9b8b0) : 0x55704a, x0 + s * 1.35 + Math.cos(a) * r, Y + 0.56 + (i % 5) * 0.05, z0 - L + 0.6 + Math.sin(a) * r); } }
  // Bänke
  for (const z of [-0.55, 0.45, 1.45]) for (const s of [-1, 1]) { const x = s * 1.3; I(1.42, 0.05, 0.4, F.eiche, x, 0.45, z, { k: 0.012 }); I(1.42, 0.5, 0.045, F.eiche, x, 0.75, z + 0.22, { r: [0.1, 0, 0], k: 0.012 }); I(1.42, 0.04, 0.12, F.nuss, x, 1.0, z + 0.255, { k: 0.01 }); for (const e of [-1, 1]) I(0.055, 0.9, 0.46, F.nuss, x + e * 0.72, 0.46, z + 0.04, { k: 0.015 }); }
  // Pult mit der Bibel
  const PULT = [1.35, -1.75]; R(0.17, 0.2, 0.04, F.nuss, PULT[0], 0.03, PULT[1]); R(0.035, 0.045, 1.0, F.nuss, PULT[0], 0.53, PULT[1]); I(0.66, 0.04, 0.48, F.nuss, PULT[0], 1.08, PULT[1], { r: [0.5, 0, 0], k: 0.01 }); I(0.66, 0.05, 0.04, F.nuss, PULT[0], 1.0, PULT[1] + 0.225, { r: [0.5, 0, 0] }); I(0.6, 0.035, 0.42, 0x3a1f16, PULT[0], 1.115, PULT[1] - 0.012, { r: [0.5, 0, 0], a: ART.leder });
  const seite = textur(1024, 700, () => {}), buch = bild(drin, 0.58, 0.397, seite, x0 + PULT[0], Y + 1.148, z0 + PULT[1] + 0.004, 0.3); buch.rotation.x = 0.5 - P2;
  // Kerzentisch und Glockenseil
  const KZ = [-1.45, -1.8]; I(0.92, 0.05, 0.5, F.stahl, KZ[0], 0.78, KZ[1], { a: ART.metall, k: 0.01 }); I(0.92, 0.05, 0.25, F.stahl, KZ[0], 0.9, KZ[1] - 0.125, { a: ART.metall, k: 0.01 }); for (const a of [-1, 1]) for (const c of [-1, 1]) R(0.014, 0.014, 0.76, F.stahl, KZ[0] + a * 0.42, 0.38, KZ[1] + c * 0.21);
  const lichter = Array.from({ length: 12 }, (_, i) => [KZ[0] - 0.35 + (i % 6) * 0.14, i < 6 ? 0.805 : 0.925, KZ[1] + (i < 6 ? 0.12 : -0.13)]); for (const [x, y, z] of lichter) { R(0.036, 0.03, 0.05, 0x9e2f2a, x, y + 0.025, z, { a: ART.lack }); R(0.022, 0.022, 0.034, 0xf6efdf, x, y + 0.05, z); }
  const SEIL = [-1.75, L - 0.4]; R(0.014, 0.014, H + 0.6, 0xc9b184, SEIL[0], 1.15 + (H + 0.6) / 2, SEIL[1], { a: ART.stoff }); const quaste = new T.Group(), qk = new Kit(); qk.rohr(0.024, 0.024, 0.34, 0x8c2f36, 0, -0.17, 0, { a: ART.stoff }).kugel(0.045, 0xc9b184, 0, -0.36, 0).rohr(0.03, 0.055, 0.12, 0xc9b184, 0, -0.45, 0, { a: ART.stoff }); qk.an(quaste); quaste.position.set(x0 + SEIL[0], Y + 1.16, z0 + SEIL[1]); drin.add(quaste);
  q.an(drin);
  const flamme = new T.InstancedMesh(new T.SphereGeometry(0.014, 8, 6), new T.MeshBasicMaterial({ color: 0xffd98a }), 12); flamme.count = 0; flamme.frustumCulled = false; drin.add(flamme);
  // Bunte Lichtflecken auf dem Boden, wie sie die Sonne durch Farbglas wirft
  const flecken = texte.map((t, i) => { const s = i < 3 ? -1 : 1, z = FEN.z[i < 3 ? 2 - i : i - 3], m = new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), geo = new T.PlaneGeometry(1.25, 0.8), o = new T.Mesh(geo, m), uv = geo.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getY(j), uv.getX(j)); o.rotation.x = -P2; o.position.set(x0 + s * 1.2, Y + 0.022, z0 + z + 0.15); o.renderOrder = 2; drin.add(o); return { o, s }; });
  const griff = (b, h, t, x, y, z, ziel) => { const o = new T.Mesh(new T.BoxGeometry(b, h, t), new T.MeshBasicMaterial()); o.visible = false; o.position.set(x0 + x, Y + y, z0 + z); o.userData.ziel = ziel; drin.add(o); o.updateMatrixWorld(); return o; };
  const griffe = [griff(1.0, 0.5, 0.6, KZ[0], 0.95, KZ[1], 'kerzen'), griff(0.75, 0.6, 0.6, PULT[0], 1.15, PULT[1], 'bibel'), griff(0.35, 1.5, 0.35, SEIL[0], 1.2, SEIL[1], 'glocke')];

  let laeuten = 0, brennt = 0; const mat = new T.Matrix4();
  const api = {
    g, drin, griffe, laeute() { laeuten = 7; },
    /** So viele Kerzen brennen. */
    kerzen(n) { brennt = Math.max(0, Math.min(12, n)); flamme.count = brennt; for (let i = 0; i < brennt; i++) flamme.setMatrixAt(i, mat.makeScale(0.8, 1.9, 0.8).setPosition(x0 + lichter[i][0], Y + lichter[i][1] + 0.095, z0 + lichter[i][2])); flamme.instanceMatrix.needsUpdate = true; return brennt; }, brennt: () => brennt,
    vers({ stelle, text }) { const c = seite.image.getContext('2d'), b = 1024, h = 700; c.fillStyle = '#f8f0dc'; c.fillRect(0, 0, b, h); const v = c.createLinearGradient(440, 0, 584, 0); v.addColorStop(0, '#0000'); v.addColorStop(0.5, '#5a401f66'); v.addColorStop(1, '#0000'); c.fillStyle = v; c.fillRect(440, 0, 144, h); c.fillStyle = '#7a2430'; c.font = '600 34px Cormorant Garamond,Georgia,serif'; c.textAlign = 'center'; c.fillText('Wort des Tages', 250, 70); c.fillText(stelle, 774, h - 60); c.fillStyle = '#2b1d15'; c.textAlign = 'left';
      let gr = 58, l; do { gr -= 2; c.font = `600 ${gr}px Cormorant Garamond,Georgia,serif`; l = zeilen(text, 400, x => c.measureText(x).width); } while (l.length * gr * 1.14 > 900 && gr > 26); const proSeite = Math.floor(480 / (gr * 1.14)); l.forEach((z, i) => { const re = i >= proSeite, j = re ? i - proSeite : i; c.fillText(z, re ? 574 : 50, 130 + gr * 0.7 + j * gr * 1.14); }); seite.needsUpdate = true; },
    /** nacht: Fenster leuchten nach aussen. kraft: wie stark die Sonne scheint, zur: Richtung der Sonne. */
    licht(nacht, kraft, zur) { for (const m of scheiben) m.emissiveIntensity = nacht ? 0.55 : 0.45 + 0.5 * kraft; for (const { o, s } of flecken) { const auf = nacht ? 0 : Math.max(0, zur[0] * s); o.material.opacity = Math.min(0.75, auf * 1.3) * kraft; } },
    bewege(t, dt) { if (laeuten > 0) { laeuten -= dt; const a = Math.sin(t * 5.2) * Math.min(1, laeuten / 2); glocke.rotation.z = a * 0.55; quaste.position.y = Y + 1.16 - 0.16 * Math.max(0, a); } if (drin.visible && brennt) flamme.material.color.setHSL(0.11, 1, 0.74 + 0.05 * Math.sin(t * 11) + 0.03 * Math.sin(t * 27)); },
  };
  return api;
}
