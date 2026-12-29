// Spielplätze des Anwesens als reine Rechnung ohne 3D: Gelände des Golfplatzes, Ballflug, Basketballkorb, Boccia. Getestet in platz.test.mjs, gezeichnet in sport.js.
const klemm = (v, a, b) => Math.min(b, Math.max(a, v)), weich = (v, a, b) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const G = 9.81;

// ---- Golf: drei Bahnen hinter dem Haus. ab Abschlag, loch Fahne, r Grösse des Grüns
export const GOLF = { x1: -35, z1: -92, x2: 35, z2: -22 };
export const BAHNEN = [
  { nr: 1, par: 3, ab: [-27, -29], loch: [-23, -80], r: 5.6, weg: [[-26.5, -46], [-25, -64]] },
  { nr: 2, par: 3, ab: [-8, -84], loch: [2, -37], r: 5.2, weg: [[2, -72], [5, -54]] },
  { nr: 3, par: 3, ab: [16, -30], loch: [25, -79], r: 5.4, weg: [[19, -46], [24, -62]] },
];
/** Sandbunker und Teich als Ellipsen [x, z, rx, rz]. */
export const BUNKER = [[-29.6, -75.5, 2.6, 1.9], [-17.4, -83, 1.8, 2.7], [-4.6, -40.5, 2.0, 2.8], [8.6, -34.5, 2.1, 1.7], [18.6, -76, 2.2, 2.6], [30.6, -83.5, 2.0, 1.8]], TEICH = [-6.5, -60, 5.6, 7.2], TEICH_Y = -0.28;
/** Bäume auf dem Platz [x, z, Grösse, Art 0 Laub 1 Zypresse]. Der Stamm hält Ball und Mensch auf. */
export const BAEUME = [[-33, -38, 1.2, 0], [-32.6, -54, 1, 1], [-32.8, -67, 1.25, 0], [-17.2, -44, 1.15, 0], [-16.4, -52, 1, 1], [-17.6, -68, 1.2, 0], [-13.4, -76.5, 0.95, 1], [11.6, -47, 1.2, 0], [12.4, -61, 1.05, 1], [10.6, -76, 1.25, 0], [14.4, -86.5, 1, 1], [32.6, -40, 1.15, 0], [32.8, -55, 1.1, 1], [33, -70, 1.2, 0], [-30.5, -88.6, 1.15, 0], [2.4, -89, 1.1, 1], [-1.5, -47.5, 0.9, 1], [32.8, -89, 1.1, 0]];
const ell = (x, z, [a, b, r, s]) => Math.hypot((x - a) / r, (z - b) / s);
const huegel = (x, z) => { const u = Math.min(x - GOLF.x1, GOLF.x2 - x, z - GOLF.z1, GOLF.z2 - z); return weich(u, 0.5, 9) * (0.42 + 0.5 * Math.sin(x * 0.13 + 1.1) * Math.sin(z * 0.1 + 0.4) + 0.24 * Math.sin(x * 0.23 - z * 0.15) + 0.1 * Math.sin(x * 0.5 + z * 0.41)); };
/** Höhe des Rasens. Grün und Abschlag sind eben mit leichtem Gefälle, Bunker und Teich eingesenkt. */
export function gelaende(x, z) {
  let h = huegel(x, z);
  for (const b of BAHNEN) { const [lx, lz] = b.loch, d = Math.hypot(x - lx, z - lz); if (d < b.r + 5) { const w = 1 - weich(d, b.r, b.r + 5), eben = huegel(lx, lz) + 0.12 + 0.016 * (x - lx) * Math.cos(b.nr * 2) + 0.016 * (z - lz) * Math.sin(b.nr * 2); h += (eben - h) * w; } const e = Math.max(Math.abs(x - b.ab[0]), Math.abs(z - b.ab[1])); if (e < 3.4) h += (huegel(...b.ab) + 0.15 - h) * (1 - weich(e, 1.5, 3.2)); }
  for (const b of BUNKER) { const q = ell(x, z, b); if (q < 1.25) h -= 0.42 * (1 - weich(q, 0.55, 1.05)) - 0.07 * Math.exp(-(((q - 1.1) / 0.09) ** 2)); }
  const q = ell(x, z, TEICH); if (q < 1.5) h += ((q < 1 ? TEICH_Y - 0.75 * (1 - q * q) : TEICH_Y + 0.06 + (q - 1) * 0.3) - h) * (1 - weich(q, 1.02, 1.5));
  return h;
}
const strecke = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = klemm(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/** Worauf der Ball liegt: gruen | vorgruen | abschlag | fairway | sand | wasser | rough. */
export function lage(x, z) {
  if (ell(x, z, TEICH) < 0.985) return 'wasser'; for (const b of BUNKER) if (ell(x, z, b) < 0.96) return 'sand';
  for (const b of BAHNEN) { const d = Math.hypot(x - b.loch[0], z - b.loch[1]); if (d < b.r) return 'gruen'; if (d < b.r + 1.1) return 'vorgruen'; if (Math.abs(x - b.ab[0]) < 1.6 && Math.abs(z - b.ab[1]) < 1.6) return 'abschlag'; }
  for (const b of BAHNEN) { const p = [b.ab, ...b.weg, b.loch]; for (let i = 1; i < p.length; i++) if (strecke(x, z, p[i - 1], p[i]) < 3.9 && (i > 1 || Math.hypot(x - b.ab[0], z - b.ab[1]) > 6)) return 'fairway'; } return 'rough';
}
/** Reibung beim Rollen in m/s², Rückprall. */
export const BELAG = { gruen: [0.95, 0.3], vorgruen: [1.9, 0.3], abschlag: [2.2, 0.32], fairway: [2.9, 0.34], rough: [6.5, 0.2], sand: [18, 0.03], wasser: [30, 0] };
/** Schläger: Neigung in Grad, grösste Geschwindigkeit. Ohne Hindernis: Eisen etwa 72 m, Wedge 36 m, Putter bis 14 m Rollweg. */
export const SCHLAEGER = [{ id: 'eisen', name: 'Eisen 9', loft: 41, v: 26, weit: 72 }, { id: 'wedge', name: 'Wedge', loft: 56, v: 19.6, weit: 36 }, { id: 'putter', name: 'Putter', loft: 0, v: 5.2, weit: 14 }];
/** Was ein guter Caddie reichen würde. */
export const rate = (x, z, bahn) => { const d = Math.hypot(bahn.loch[0] - x, bahn.loch[1] - z), l = lage(x, z); return l === 'gruen' || l === 'vorgruen' && d < bahn.r + 1.1 ? 2 : d < 31 ? 1 : 0; };
/** Kraft 0..1 für eine Strecke auf ebenem Boden, nur als Marke auf der Anzeige. */
export function kraftFuer(d, s, belag = 'gruen') { const c = SCHLAEGER[s]; if (!c.loft) return klemm(Math.sqrt(2 * BELAG[belag][0] * d) / c.v, 0.05, 1); let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; (flug(m, s) < d ? (a = m) : (b = m)); } return klemm((a + b) / 2, 0.05, 1); }
const flug = (kraft, s) => { const b = schlag([0, 0, 0], 0, kraft, s); while (b.los) golfSchritt(b, 1 / 120, () => 0, () => 'fairway', []); return Math.hypot(b.p[0], b.p[2]); };
/** Ball schlagen: p Ort, w Richtung (0 = nach −z), kraft 0..1, s Schläger, quer Streuung im Bogenmass. */
export function schlag(p, w, kraft, s, quer = 0) { const c = SCHLAEGER[s], v = c.v * (c.loft ? 0.25 + 0.75 * kraft : Math.max(0.06, kraft)), l = c.loft * Math.PI / 180, a = w + quer; return { p: [...p], v: [-Math.sin(a) * v * Math.cos(l), v * Math.sin(l), -Math.cos(a) * v * Math.cos(l)], rollt: !c.loft, los: true, ende: null }; }
export const BALL_R = 0.045, LOCH_R = 0.13;
/** Ein Zeitschritt für den Golfball. Setzt ende: 'loch' | 'wasser' | 'aus' | 'liegt'. Gibt 'auf' bei einem Aufprall, 'baum' am Stamm zurück. */
export function golfSchritt(b, dt, hoch = gelaende, wo = lage, baeume = BAEUME, loch = null) {
  if (!b.los) return null; const { p, v } = b; let laut = null;
  if (b.rollt) {
    const l = wo(p[0], p[2]), [reib] = BELAG[l], e = 0.12, gx = (hoch(p[0] + e, p[2]) - hoch(p[0] - e, p[2])) / (2 * e), gz = (hoch(p[0], p[2] + e) - hoch(p[0], p[2] - e)) / (2 * e); let s = Math.hypot(v[0], v[2]);
    if (l === 'wasser') { b.los = false; b.ende = 'wasser'; return 'wasser'; }
    v[0] -= G * gx * 0.7 * dt; v[2] -= G * gz * 0.7 * dt; s = Math.hypot(v[0], v[2]); const n = Math.max(0, s - reib * dt); if (s > 0) { v[0] *= n / s; v[2] *= n / s; } v[1] = 0;
    if (n < 0.03 && Math.hypot(gx, gz) * G * 0.7 < reib) { b.los = false; b.ende = 'liegt'; }
    p[0] += v[0] * dt; p[2] += v[2] * dt; const y = hoch(p[0], p[2]); if (p[1] - y > 0.06) b.rollt = false; else p[1] = y;
    if (loch) { const d = Math.hypot(p[0] - loch[0], p[2] - loch[1]); if (d < LOCH_R && n < 2.6 || d < 0.05 && n < 3.4) { b.los = false; b.ende = 'loch'; return 'loch'; } }
  } else {
    const s = Math.hypot(...v), w = 0.0038 * s; v[0] -= v[0] * w * dt; v[1] -= (G + v[1] * w) * dt; v[2] -= v[2] * w * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
    const y = hoch(p[0], p[2]); if (p[1] <= y) { const l = wo(p[0], p[2]); p[1] = y; if (l === 'wasser') { b.los = false; b.ende = 'wasser'; return 'wasser'; } const [, zurueck] = BELAG[l], fall = -v[1]; laut = fall > 0.8 ? 'auf' : null; v[1] = fall * zurueck; const g = l === 'sand' ? 0.15 : l === 'rough' ? 0.5 : 0.62; v[0] *= g; v[2] *= g; if (v[1] < 0.55) { v[1] = 0; b.rollt = true; } if (loch && Math.hypot(p[0] - loch[0], p[2] - loch[1]) < LOCH_R * 0.7) { b.los = false; b.ende = 'loch'; return 'loch'; } }
  }
  for (const [x, z, gr, art] of baeume) { const d = Math.hypot(p[0] - x, p[2] - z), r = (art ? 0.45 : 0.19) * gr; if (d < r && p[1] - hoch(x, z) < (art ? 4 : 1.8) * gr) { const nx = (p[0] - x) / (d || 1), nz = (p[2] - z) / (d || 1), q = v[0] * nx + v[2] * nz; if (q < 0) { v[0] -= 1.45 * q * nx; v[2] -= 1.45 * q * nz; laut = 'baum'; } p[0] = x + nx * r; p[2] = z + nz * r; } }
  if (p[0] < GOLF.x1 + 0.3 || p[0] > GOLF.x2 - 0.3 || p[2] < GOLF.z1 + 0.3 || p[2] > GOLF.z2 + 0.2) if (loch) { b.los = false; b.ende = 'aus'; return 'aus'; }
  return laut;
}

// ---- Basketball: Feld 22 × 12 m, zwei Körbe an den Schmalseiten
export const FELDBALL = { x1: 9.6, z1: 18, x2: 31.6, z2: 30, dreier: 5.8 }, BB = { r: 0.12, ring: 0.235, hoch: 3.05 };
const MZ = (FELDBALL.z1 + FELDBALL.z2) / 2;
/** Körbe: Mitte des Rings [x, y, z], n zeigt vom Brett ins Feld. */
export const KOERBE = [{ p: [FELDBALL.x1 + 1.35, BB.hoch, MZ], n: 1 }, { p: [FELDBALL.x2 - 1.35, BB.hoch, MZ], n: -1 }];
const BRETT = { ab: 0.38, b: 1.8, u: 2.95, o: 4.0 };
/** Der schönste Wurf vom Ort p in den Korb k: Geschwindigkeit für einen Bogen mit 46 Grad Einfall. */
export function idealwurf(p, k) { const [x, y, z] = k.p, d = Math.hypot(x - p[0], z - p[2]), h = y - p[1], a = Math.atan(1.05 + 2 * h / Math.max(d, 0.4)), n = 2 * Math.cos(a) ** 2 * (d * Math.tan(a) - h), v = Math.sqrt(G * d * d / Math.max(n, 0.05)); return { v, a, w: Math.atan2(-(x - p[0]), -(z - p[2])), d }; }
/** Ein Zeitschritt für den Basketball. Gibt 'korb', 'ring', 'brett', 'boden' oder null. */
export function ballSchritt(b, dt, r = BB.r, boden = 0, koerbe = KOERBE) {
  const { p, v } = b, y0 = p[1]; let laut = null; v[1] -= G * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
  const stoss = (nx, ny, nz, tief, e) => { p[0] += nx * tief; p[1] += ny * tief; p[2] += nz * tief; const q = v[0] * nx + v[1] * ny + v[2] * nz; if (q >= 0) return 0; v[0] -= (1 + e) * q * nx; v[1] -= (1 + e) * q * ny; v[2] -= (1 + e) * q * nz; return -q; };
  for (const [i, k] of koerbe.entries()) {
    const [x, y, z] = k.p, dx = p[0] - x, dz = p[2] - z, l = Math.hypot(dx, dz) || 1e-6; if (l > 1.6) continue;
    { const qx = x + dx / l * BB.ring, qz = z + dz / l * BB.ring, ax = p[0] - qx, ay = p[1] - y, az = p[2] - qz, d = Math.hypot(ax, ay, az); if (d < r + 0.012 && d > 1e-6 && stoss(ax / d, ay / d, az / d, r + 0.012 - d, 0.42) > 0.5) laut = 'ring'; }
    { const bx = x - k.n * BRETT.ab, ab = (p[0] - bx) * k.n; if (Math.abs(p[2] - z) < BRETT.b / 2 + r * 0.6 && p[1] > BRETT.u - r * 0.6 && p[1] < BRETT.o + r * 0.6 && Math.abs(ab) < r + 0.02) { const s = ab >= 0 ? 1 : -1; if (stoss(k.n * s, 0, 0, r + 0.02 - Math.abs(ab), 0.55) > 0.5) laut = 'brett'; } }
    if (y0 > y && p[1] <= y && v[1] < 0 && l < BB.ring - 0.03) { b.korb = i; laut = 'korb'; v[0] *= 0.35; v[2] *= 0.35; v[1] *= 0.55; }                                                      // das Netz bremst
  }
  if (p[1] < boden + r) { p[1] = boden + r; const f = -v[1]; if (f > 0) { v[1] = f > 0.7 ? f * 0.74 : 0; if (f > 0.7) laut ||= 'boden'; } const h = Math.hypot(v[0], v[2]), n = Math.max(0, h - 0.9 * dt); if (h) { v[0] *= n / h; v[2] *= n / h; } b.ruht = !v[1] && n < 0.05; } else b.ruht = false;
  return laut;
}

// ---- Boccia: Bahn 13 × 3.2 m, geworfen wird vom rechten Ende
export const BOCCIA = { x1: -30, z1: 20.4, x2: -17, z2: 23.6, r: 0.055, start: -18 };
/** Kugeln auf der Bahn: rollen aus, stossen einander und die Bande. */
export function kugelSchritt(l, dt) {
  const { x1, z1, x2, z2, r } = BOCCIA; let laut = null; for (const b of l) { const { p, v } = b; v[1] -= G * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt; if (p[1] < r) { p[1] = r; if (v[1] < -0.7) { v[1] *= -0.22; laut = 'boden'; v[0] *= 0.72; v[2] *= 0.72; } else v[1] = 0; const h = Math.hypot(v[0], v[2]), n = Math.max(0, h - 1.15 * dt); if (h) { v[0] *= n / h; v[2] *= n / h; } } if (p[1] < 0.3) { if (p[0] < x1 + r + 0.05) { p[0] = x1 + r + 0.05; v[0] = Math.abs(v[0]) * 0.3; } if (p[0] > x2 - r) { p[0] = x2 - r; v[0] = -Math.abs(v[0]) * 0.3; } if (p[2] < z1 + r + 0.05) { p[2] = z1 + r + 0.05; v[2] = Math.abs(v[2]) * 0.4; } if (p[2] > z2 - r - 0.05) { p[2] = z2 - r - 0.05; v[2] = -Math.abs(v[2]) * 0.4; } } }
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], d = Math.hypot(dx, dz), m = r * 2; if (d < m && d > 1e-6 && Math.abs(a.p[1] - b.p[1]) < m) { const nx = dx / d, nz = dz / d, q = (a.v[0] - b.v[0]) * nx + (a.v[2] - b.v[2]) * nz, t = (m - d) / 2; a.p[0] -= nx * t; a.p[2] -= nz * t; b.p[0] += nx * t; b.p[2] += nz * t; if (q > 0) { const s = q * 0.93; a.v[0] -= s * nx; a.v[2] -= s * nz; b.v[0] += s * nx; b.v[2] += s * nz; laut = 'klack'; } } }
  return laut;
}
export const ruhig = l => l.every(b => Math.hypot(...b.v) < 0.02 && b.p[1] < BOCCIA.r + 0.01);
