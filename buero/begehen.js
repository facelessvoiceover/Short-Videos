// Zu Fuss durch die Villa: wo man gehen kann, wie hoch der Boden ist, Treppen, Pool, Kapelle. Reine Rechnung ohne 3D, getestet in begehen.test.mjs.
import { OG, KAPELLE, raumBei } from './grundriss.js';
import { schneehoehe } from './schnee.js';

/** Raster der Hindernisse einer Ebene, m = Kantenlänge einer Zelle in Metern. */
export class Raster {
  constructor(x0, z0, b, t, m = 0.1) { Object.assign(this, { x0, z0, m, nx: Math.ceil(b / m), nz: Math.ceil(t / m) }); this.zu = new Uint8Array(this.nx * this.nz); }
  zelle(x, z) { const i = Math.floor((x - this.x0) / this.m), j = Math.floor((z - this.z0) / this.m); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  sperre(x, z) { const n = this.zelle(x, z); if (n >= 0) this.zu[n] = 1; }
  frei(x, z) { const n = this.zelle(x, z); return n >= 0 && !this.zu[n]; }
  linie(x1, z1, x2, z2) { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / (this.m * 0.6))); for (let i = 0; i <= n; i++) this.sperre(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n); }
  /** Ein Dreieck, soweit es zwischen den Höhen u und o liegt, von oben gesehen eintragen. p = 9 Zahlen. */
  dreieck(p, u, o) {
    const y = [p[1], p[4], p[7]]; if (Math.max(...y) < u || Math.min(...y) > o) return; let v = [[p[0], p[1], p[2]], [p[3], p[4], p[5]], [p[6], p[7], p[8]]];
    for (const [g, s] of [[u, 1], [o, -1]]) { const neu = []; v.forEach((a, i) => { const b = v[(i + 1) % v.length], da = (a[1] - g) * s, db = (b[1] - g) * s; if (da >= 0) neu.push(a); if (da * db < 0) { const k = da / (da - db); neu.push(a.map((w, q) => w + (b[q] - w) * k)); } }); v = neu; if (!v.length) return; }
    v.forEach((a, i) => { const b = v[(i + 1) % v.length]; this.linie(a[0], a[2], b[0], b[2]); }); if (v.length < 3) return;
    const X = v.map(a => a[0]), Z = v.map(a => a[2]), x1 = Math.min(...X), x2 = Math.max(...X), z1 = Math.min(...Z), z2 = Math.max(...Z); if (x2 - x1 < this.m || z2 - z1 < this.m) return;
    for (let z = z1 + this.m / 2; z < z2; z += this.m) { const s = []; v.forEach((a, i) => { const b = v[(i + 1) % v.length]; if ((a[2] <= z) !== (b[2] <= z)) s.push(a[0] + (z - a[2]) / (b[2] - a[2]) * (b[0] - a[0])); }); if (s.length > 1) this.linie(Math.min(...s), z, Math.max(...s), z); }
  }
  /** Hindernisse um den Körperradius verbreitern. Danach darf man sich als Punkt bewegen. */
  verbreitere(r) { const alt = this.zu.slice(), k = Math.ceil(r / this.m), l = []; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (Math.hypot(i, j) * this.m <= r + 0.01) l.push([i, j]); this.schmal = alt; for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) if (alt[j * this.nx + i]) for (const [a, b] of l) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < this.nx && z < this.nz) this.zu[z * this.nx + x] = 1; } return this; }
  /** Ist der Ort für die Kamera frei (ohne Körperbreite)? */
  luftig(x, z) { const n = this.zelle(x, z); return n >= 0 && !(this.schmal || this.zu)[n]; }
  /** Nächster freier Ort, falls jemand in einem Möbel steht. */
  nahe(x, z, geht = () => true) { if (this.frei(x, z) && geht(x, z)) return [x, z]; for (let r = this.m; r < 4; r += this.m) for (let i = 0, n = Math.ceil(r * 6.283 / this.m); i < n; i++) { const a = i / n * 6.283, q = x + Math.cos(a) * r, w = z + Math.sin(a) * r; if (this.frei(q, w) && geht(q, w)) return [q, w]; } return [x, z]; }
}

export const TREPPE = { x: 5.7, b: 0.5, oben: -5.45, von: -5.15, bis: 1.55 };
/** Höhe der Freitreppe an diesem Ort oder null. */
export function treppe(x, z) { const T = TREPPE; if (Math.abs(Math.abs(x) - T.x) > T.b || z < T.oben || z > T.bis) return null; return OG * Math.min(1, (T.bis - z) / (T.bis - T.von)); }
export const POOL = { x: -21, z: 1.6, b: 6, t: 10, tief: 1.35 };
const inPool = (x, z) => Math.abs(x - POOL.x) < POOL.b / 2 && Math.abs(z - POOL.z) < POOL.t / 2;
export const inKapelle = (x, z, rand = 0) => Math.abs(x - KAPELLE.x) < KAPELLE.w / 2 + rand && Math.abs(z - KAPELLE.z) < KAPELLE.tief / 2 + rand;
/** Boden der Ebene: Garten mit Schnee, Pool mit Stufen, Kapelle. */
export function boden(x, z, e, winter = false) {
  if (e) return OG; if (inPool(x, z)) { const v = z - (POOL.z - POOL.t / 2); return Math.max(-POOL.tief, -0.32 - Math.floor(v / 0.42) * 0.26); }
  if (inKapelle(x, z, 0.35)) return KAPELLE.y; return winter ? schneehoehe(x, z) * 0.6 : 0;
}
/** Im Obergeschoss gibt es nur Boden über den Zimmern und auf den Galerien. */
export const hatBoden = (x, z) => (Math.abs(x) < 13.8 && z > -12.8 && z < -5.5) || (Math.abs(x) > 6.5 && Math.abs(x) < 13.8 && z >= -5.5 && z < 7.4);
const GARTEN = [-29.4, -18.4, 29.4, 24.2];

/** Darf man von hier (x, z, Ebene, auf der Treppe?) nach dort? Gibt den neuen Stand zurück oder null. */
export function geht(p, x, z, raster) {
  const h = treppe(x, z);
  if (p.treppe) { if (h !== null) return { x, z, e: h > OG / 2 ? 1 : 0, treppe: true }; if (z > TREPPE.bis && Math.abs(Math.abs(x) - TREPPE.x) <= TREPPE.b) return { x, z, e: 0, treppe: false }; if (z < TREPPE.oben) return raster[1].frei(x, z) ? { x, z, e: 1, treppe: false } : null; return null; }
  if (h !== null) { if (p.e && h > OG - 0.35) return { x, z, e: 1, treppe: true }; if (!p.e && h < 0.45) return { x, z, e: 0, treppe: true }; if (p.e || h < 2.3) return null; }
  if (p.e) return hatBoden(x, z) && raster[1].frei(x, z) ? { x, z, e: 1, treppe: false } : null;
  if (x < GARTEN[0] || z < GARTEN[1] || x > GARTEN[2] || z > GARTEN[3]) return null; return raster[0].frei(x, z) ? { x, z, e: 0, treppe: false } : null;
}
/** Einen Schritt gehen. An einer Wand gleitet man entlang. */
export function schritt(p, dx, dz, raster) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.06)); let q = p;
  for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n, neu = geht(q, q.x + a, q.z + b, raster) || (Math.abs(a) > Math.abs(b) ? geht(q, q.x + a, q.z, raster) || geht(q, q.x, q.z + b, raster) : geht(q, q.x, q.z + b, raster) || geht(q, q.x + a, q.z, raster)); if (!neu) break; q = neu; } return q;
}
/** Höhe der Füsse an diesem Stand. */
export const fuss = (p, winter) => (p.treppe ? treppe(p.x, p.z) ?? hoeheVon(p) : boden(p.x, p.z, p.e, winter)), hoeheVon = p => (p.e ? OG : 0);
/** Zimmer, in dem man steht. */
export const wo = p => (p.treppe ? null : !p.e && inKapelle(p.x, p.z) ? 'kapelle' : raumBei(p.x, p.z, p.e));
