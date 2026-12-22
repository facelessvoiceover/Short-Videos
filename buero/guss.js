// Formen aus Abstandsformeln: f(x, y, z) < 0 ist innen. Weich verschmolzen ergibt das einen Körper aus einem Guss.
// guss() legt ein Netz auf die Oberfläche. Reine Rechnung, ohne 3D.
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const { hypot, min, max, abs } = Math;
/** Strecke mit zwei Radien. */
export const kapsel = (a, b, r1, r2 = r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], q = 1 / (bx * bx + by * by + bz * bz); return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = min(1, max(0, (px * bx + py * by + pz * bz) * q)); return hypot(px - bx * h, py - by * h, pz - bz * h) - r1 - (r2 - r1) * h; }; };
/** Ellipsoid, r = [x, y, z]. */
export const ei = (m, r) => (x, y, z) => { const a = (x - m[0]) / r[0], b = (y - m[1]) / r[1], c = (z - m[2]) / r[2], k0 = hypot(a, b, c); return k0 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / hypot(a / r[0], b / r[1], c / r[2]); };
/** Gleichmässige Achse; dicht = [[Mitte, Breite, Faktor], …] macht dort feiner. */
export function achse(von, bis, h, dicht = []) { const l = [von]; let v = von; while (v < bis) { let s = h; for (const [m, b, f] of dicht) { const d = max(0, abs(v - m) - b) / (b + 3 * h); s = min(s, h * (f + (1 - f) * min(1, d))); } v += s; l.push(v); } return l; }

/** Netz auf f = 0 über den Gitterlinien xs, ys, zs. Gibt { p, n, i }: Punkte, Normalen, Dreiecke (gegen den Uhrzeigersinn von aussen). */
export function guss(...a) { const g = gussSchritte(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** Dasselbe in kleinen Schritten, damit das Bild dabei weiterläuft. */
export function* gussSchritte(f, xs, ys, zs) {
  const nx = xs.length, ny = ys.length, nz = zs.length, w = new Float32Array(nx * ny * nz), B = 4, nr = (i, j, k) => i + nx * (j + ny * k);
  // Erst grob: Blöcke weit weg von der Oberfläche müssen nicht einzeln gerechnet werden
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) { if (!(j / B & 3)) yield; for (let i = 0; i < nx; i += B) {
    const i2 = min(i + B, nx) - 1, j2 = min(j + B, ny) - 1, k2 = min(k + B, nz) - 1, d = f((xs[i] + xs[i2]) / 2, (ys[j] + ys[j2]) / 2, (zs[k] + zs[k2]) / 2), r = hypot(xs[i2] - xs[i] + (xs[1] - xs[0]), ys[j2] - ys[j] + (ys[1] - ys[0]), zs[k2] - zs[k] + (zs[1] - zs[0])) / 2, fern = abs(d) > r * 2.2;
    for (let c = k; c <= k2; c++) for (let b = j; b <= j2; b++) for (let a = i; a <= i2; a++) w[nr(a, b, c)] = fern ? d : f(xs[a], ys[b], zs[c]);
  } }
  yield; const p = [], ecke = new Int32Array(nx * ny * nz).fill(-1), ix = [], O = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const KANTEN = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = nr(i, j, k); let s = 0; for (let q = 0; q < 8; q++) { v[q] = w[o + O[q]]; if (v[q] < 0) s++; } if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of KANTEN) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    ecke[o] = p.length / 3; p.push(xs[i] + (xs[i + 1] - xs[i]) * x / n, ys[j] + (ys[j + 1] - ys[j]) * y / n, zs[k] + (zs[k + 1] - zs[k]) * z / n);
  }
  yield; const viereck = (a, b, c, d, um) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; um ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = nr(i, j, k), a = w[o] < 0, X = 1, Y = nx, Z = nx * ny;
    if (a !== w[o + X] < 0) viereck(ecke[o], ecke[o - Y], ecke[o - Y - Z], ecke[o - Z], a);
    if (a !== w[o + Y] < 0) viereck(ecke[o], ecke[o - Z], ecke[o - X - Z], ecke[o - X], a);
    if (a !== w[o + Z] < 0) viereck(ecke[o], ecke[o - X], ecke[o - X - Y], ecke[o - Y], a);
  }
  // Normale aus dem Gefälle, dann die Punkte genau auf die Oberfläche ziehen
  yield; const n = new Float32Array(p.length), e = 8e-4; for (let q = 0; q < p.length; q += 3) {
    if (q % 900 === 0) yield; const x = p[q], y = p[q + 1], z = p[q + 2], v1 = f(x + e, y - e, z - e), v2 = f(x - e, y - e, z + e), v3 = f(x - e, y + e, z - e), v4 = f(x + e, y + e, z + e); let a = v1 - v2 - v3 + v4, b = -v1 - v2 + v3 + v4, c = -v1 + v2 - v3 + v4; const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    const d = max(-0.004, min(0.004, (v1 + v2 + v3 + v4) / 4 / max(0.5, l / (4 * e)))); p[q] -= a * d; p[q + 1] -= b * d; p[q + 2] -= c * d; n[q] = a; n[q + 1] = b; n[q + 2] = c;
  }
  return { p: new Float32Array(p), n, i: ix };
}
