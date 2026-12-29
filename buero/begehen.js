// Zu Fuss über das Anwesen: Hitboxen, Boden, Treppen, Springen, Pool, Kapelle, Golfplatz. Reine Rechnung ohne 3D, getestet in begehen.test.mjs.
// Jede Säule des Rasters merkt sich in 32 Höhenstufen zu 10 cm, wo etwas Festes ist. So lässt sich über Bänke springen, auf Tische steigen und unter Bögen durchgehen.
import { OG, AX, GX, HX, HZ, HOF, VZ, STIEGE, KAPELLE, raumBei } from './grundriss.js';
import { FELD, schneehoehe } from './schnee.js';
import { GOLF, gelaende } from './platz.js';

/** So hoch steigt man ohne Sprung. GROSS: Körpergrösse. */
export const STUFE = 0.36, GROSS = 1.7, HOCH = 0.1;
const LAGEN = 32;
/** Raster einer Ebene, m = Kantenlänge einer Zelle, y0 = Boden der Ebene. */
export class Raster {
  constructor(x0, z0, b, t, m = 0.1, y0 = 0) { Object.assign(this, { x0, z0, m, y0, nx: Math.ceil(b / m), nz: Math.ceil(t / m) }); this.voll = new Uint32Array(this.nx * this.nz); this.schmal = null; }
  zelle(x, z) { const i = Math.floor((x - this.x0) / this.m), j = Math.floor((z - this.z0) / this.m); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  setze(x, y, z) { const k = Math.floor((y - this.y0) / HOCH); if (k < 0 || k >= LAGEN) return; const n = this.zelle(x, z); if (n >= 0) this.voll[n] |= 1 << k; }
  /** Fester Quader, für Prüfungen und Dinge ohne Netz. */
  quader(x1, z1, x2, z2, u, o) { for (let x = x1; x <= x2 + 1e-9; x += this.m / 2) for (let z = z1; z <= z2 + 1e-9; z += this.m / 2) for (let y = u + 0.01; y < o; y += HOCH / 2) this.setze(x, y, z); return this; }
  /** Ein Dreieck abtasten: von der längsten Kante aus in Reihen, höchstens 7 cm Abstand, sonst blieben schräge Lücken. p = 9 Zahlen. */
  dreieck(p) {
    const u = this.y0 + 0.07, o = this.y0 + LAGEN * HOCH; if (p[1] < u && p[4] < u && p[7] < u || p[1] > o && p[4] > o && p[7] > o) return;
    const S = this.m * 0.7, l = (a, b) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), k = [l(0, 3), l(3, 6), l(6, 0)], w = k[0] >= k[1] && k[0] >= k[2] ? 0 : k[1] >= k[2] ? 1 : 2, a = w * 3, b = (w * 3 + 3) % 9, c = (w * 3 + 6) % 9;   // a–b ist die längste Kante
    const n = Math.ceil(k[w] / S), t0 = ((p[c] - p[a]) * (p[b] - p[a]) + (p[c + 1] - p[a + 1]) * (p[b + 1] - p[a + 1]) + (p[c + 2] - p[a + 2]) * (p[b + 2] - p[a + 2])) / (k[w] * k[w] || 1);
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0, q = t < t0 ? t / (t0 || 1) : (1 - t) / (1 - t0 || 1), e = t < t0 ? a : b;   // Gegenpunkt auf den beiden kurzen Kanten
      const x = p[a] + (p[b] - p[a]) * t, y = p[a + 1] + (p[b + 1] - p[a + 1]) * t, z = p[a + 2] + (p[b + 2] - p[a + 2]) * t, dx = p[e] + (p[c] - p[e]) * q - x, dy = p[e + 1] + (p[c + 1] - p[e + 1]) * q - y, dz = p[e + 2] + (p[c + 2] - p[e + 2]) * q - z, m = Math.ceil(Math.hypot(dx, dy, dz) / S);
      for (let j = 0; j <= m; j++) { const s = m ? j / m : 0, yy = y + dy * s; if (yy >= u && yy <= o) this.setze(x + dx * s, yy, z + dz * s); }
    }
  }
  /** Um den Körperradius verbreitern. Danach darf man sich als Punkt bewegen. */
  verbreitere(r) {
    const alt = this.voll, neu = alt.slice(), k = Math.ceil(r / this.m), l = []; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if ((i || j) && Math.hypot(i, j) * this.m <= r + 0.01) l.push([i, j]);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const w = alt[j * this.nx + i]; if (w) for (const [a, b] of l) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < this.nx && z < this.nz) neu[z * this.nx + x] |= w; } } this.schmal = alt; this.voll = neu; return this;
  }
  /** Oberkante des Höchsten, worauf man von y aus treten kann, oder null. */
  stand(x, z, y) { const n = this.zelle(x, z), w = n < 0 ? 0 : this.voll[n]; if (!w) return null; for (let k = Math.min(LAGEN - 1, Math.floor((y + STUFE - this.y0) / HOCH + 1e-6) - 1); k >= 0; k--) if (w & (1 << k)) return this.y0 + (k + 1) * HOCH; return null; }
  /** Passt der Körper mit den Füssen auf y hierhin? */
  frei(x, z, y = this.y0) { const n = this.zelle(x, z); if (n < 0) return false; const w = this.voll[n]; if (!w) return true; const f = Math.max(y, this.stand(x, z, y) ?? y); for (let k = Math.max(0, Math.floor((y + STUFE - this.y0) / HOCH + 1e-6)), o = Math.min(LAGEN - 1, Math.floor((f + GROSS - this.y0) / HOCH)); k <= o; k++) if (w & (1 << k)) return false; return true; }
  /** Ist der Ort für die Kamera frei (ohne Körperbreite)? */
  luftig(x, z, y = this.y0 + 1.6) { const n = this.zelle(x, z), k = Math.floor((y - this.y0) / HOCH); return n >= 0 && (k < 0 || k >= LAGEN || !((this.schmal || this.voll)[n] & (1 << k))); }
  /** Nächster freier Ort am Boden, falls jemand in einem Möbel steht. */
  nahe(x, z, geht = () => true) { const f = (a, b) => this.frei(a, b) && this.stand(a, b, this.y0) === null && geht(a, b); if (f(x, z)) return [x, z]; for (let r = this.m; r < 4; r += this.m) for (let i = 0, n = Math.ceil(r * 6.283 / this.m); i < n; i++) { const a = i / n * 6.283, q = x + Math.cos(a) * r, w = z + Math.sin(a) * r; if (f(q, w)) return [q, w]; } return [x, z]; }
}

/** Höhe der Freitreppe an diesem Ort oder null. Oben ein kleines Podest bis zur Galerie. */
export function treppe(x, z) { const S = STIEGE; if (Math.abs(Math.abs(x) - S.x) > S.b || z < HOF - 0.05 || z > S.bis) return null; return OG * Math.min(1, (S.bis - z) / (S.bis - S.oben)); }
export const POOL = { x: -24.7, z: 1.6, b: 6, t: 10, tief: 1.35 };
export const inPool = (x, z) => Math.abs(x - POOL.x) < POOL.b / 2 && Math.abs(z - POOL.z) < POOL.t / 2;
export const inKapelle = (x, z, rand = 0) => Math.abs(x - KAPELLE.x) < KAPELLE.w / 2 + rand && Math.abs(z - KAPELLE.z) < KAPELLE.tief / 2 + rand;
/** Nackter Boden der Ebene: Garten mit Schnee, Pool mit Stufen, Kapelle, Golfplatz. */
export function boden(x, z, e, winter = false) {
  if (e) return OG; if (z < GOLF.z2) return gelaende(x, z); if (inPool(x, z)) { const v = z - (POOL.z - POOL.t / 2); return Math.max(-POOL.tief, -0.32 - Math.floor(v / 0.42) * 0.26); }
  if (inKapelle(x, z, 0.35)) return KAPELLE.y; return winter ? schneehoehe(x, z) * 0.6 : 0;
}
/** Im Obergeschoss gibt es nur Boden über den Zimmern und auf den Galerien. */
export const hatBoden = (x, z) => (Math.abs(x) < AX - 0.2 && z > HZ + 0.2 && z < HOF) || (Math.abs(x) > HX && Math.abs(x) < AX - 0.2 && z >= HOF && z < (Math.abs(x) > GX ? VZ - 0.2 : VZ - 0.5));
const RAND = 0.6, GARTEN = [FELD.x - FELD.b / 2 + 1.6, GOLF.z1 + RAND, FELD.x + FELD.b / 2 - 1.6, FELD.z + FELD.t / 2 - 1.6];

/** Worauf man steht, wenn die Füsse auf p.y sind. */
export function fuss(p, raster, winter) {
  const h = treppe(p.x, p.z); if (h !== null && (p.treppe || p.y >= h - STUFE)) return h;
  const e = p.e && hatBoden(p.x, p.z) ? 1 : 0, b = boden(p.x, p.z, e, winter), s = raster?.[e]?.stand(p.x, p.z, Math.max(p.y, b)); return s == null ? b : Math.max(b, s);
}
/** Darf man von hier nach dort? p = { x, z, y Füsse, e Ebene, treppe }. koerper: bewegliche Hindernisse [{ x, z, y, r, h }]. */
export function geht(p, x, z, raster, koerper = []) {
  for (const k of koerper) { const n = Math.hypot(k.x - x, k.z - z); if (n < k.r && n < Math.hypot(k.x - p.x, k.z - p.z) && p.y < k.y + k.h && p.y + GROSS > k.y) return null; }
  const h = treppe(x, z), da = treppe(p.x, p.z);
  if (h !== null) { if (p.y >= h - STUFE) return { x, z, y: p.y, e: h > OG / 2 ? 1 : 0, treppe: true }; if (h - 0.4 < p.y + GROSS) return null; }
  else if (p.treppe && da > 0.45 && da < OG - 0.02 && p.y < da + 0.8) return null;                 // Geländer: nur mit einem Sprung darüber
  else if (!p.treppe) for (const q of [-0.2, 0.2]) { const n = treppe(x + q, z); if (n !== null && n - STUFE > p.y && n - 0.4 < p.y + GROSS) return null; }
  if (p.treppe ? da > OG - 0.4 && z < HOF + 0.3 : p.e) { if (hatBoden(x, z)) return raster[1].frei(x, z, p.y) ? { x, z, y: p.y, e: 1, treppe: false } : null; if (Math.abs(x) > HX - 0.1 || z < HOF - 0.1 || z > VZ - 0.4) return null; return { x, z, y: p.y, e: 0, treppe: false }; }   // über das Geländer in den Hof hinunter
  if (x < GARTEN[0] || z < GARTEN[1] || x > GARTEN[2] || z > GARTEN[3]) return null;
  const b = boden(x, z, 0); if (b > p.y + STUFE + 0.2 && !inPool(p.x, p.z)) return null;
  return raster[0].frei(x, z, p.y) ? { x, z, y: p.y, e: 0, treppe: false } : null;
}
/** An Säulen und Ecken schlüpft man seitlich vorbei, wenn höchstens 40 cm fehlen. Vor Personen bleibt man stehen. */
function vorbei(G, a, b) { const l = Math.hypot(a, b); if (l < 1e-6) return null; const u = a / l, v = b / l; for (const o of [0.1, 0.2, 0.3, 0.4]) for (const s of [1, -1]) if (G(-v * o * s + u * 0.12, u * o * s + v * 0.12)) { const n = G(-v * s * l * 0.8, u * s * l * 0.8); if (n) return n; } return null; }
/** Einen Schritt gehen. An einer Wand gleitet man entlang, an der untersten Stufe zieht es einen sanft zur Mitte der Treppe. */
export function schritt(p, dx, dz, raster, koerper) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.06)); let q = p; const G = (a, b) => geht(q, q.x + a, q.z + b, raster, koerper);
  for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n; let neu = G(a, b); if (!neu) { const s = Math.sign(q.x) * STIEGE.x - q.x; if (!q.treppe && !q.e && b < 0 && Math.abs(q.z - STIEGE.bis) < 1.1 && Math.abs(s) > STIEGE.b - 0.1 && Math.abs(s) < STIEGE.b + 0.5) neu = G(Math.sign(s) * Math.abs(b), 0); const l = Math.hypot(a, b) * 0.3; neu ||= (Math.abs(a) > Math.abs(b) ? G(a, 0) || Math.abs(b) > l && G(0, b) : G(0, b) || Math.abs(a) > l && G(a, 0)) || null; } if (!neu && !geht(q, q.x + a, q.z + b, raster)) neu = vorbei(G, a, b); if (!neu) break; q = neu; } return q;
}
/** Zimmer, in dem man steht. */
export const wo = p => (p.treppe ? null : !p.e && inKapelle(p.x, p.z) ? 'kapelle' : raumBei(p.x, p.z, p.e));
