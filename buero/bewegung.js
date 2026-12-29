// Bewegungen des Spielers: Laufen, Springen, Landen, Golfschwung, Dribbeln, Wurf, Boccia. Grundlage sind Animationslehren zum Gangzyklus und zum Golfschwung (Schultern drehen 90 Grad, Hüften 45).
import * as T from './vendor/three.module.js';
const { sin, cos, max, min, abs, PI } = Math, klemm = T.MathUtils.clamp, V = () => new T.Vector3(), X = V(), Y = V(), Z = V(), M = new T.Matrix4();
const hand = (H, s, o) => { H.hand[s] = { am: null, an: null, pol: null, w: 0, h: 'locker', ...o }; };
/** Schläger im Schwung: s −1 oben hinten, 0 Ball, 1 Durchschwung. Gibt Mitte der Hände und Richtung des Schafts, x zeigt zum Ziel. */
export function schwungbahn(s, putt) {
  const C = putt ? [0, 1.32, 0.06] : [0, 1.3, 0.04], R = putt ? 0.55 : 0.54, d = putt ? [0, -0.9, 0.436] : [0, -0.82, 0.572], a = putt ? s * 0.5 : s * (s < 0 ? 2.05 : 2.1), b = putt ? a : a * (s < 0 ? 1 + 0.72 * abs(s) : 1 + 0.55 * s), q = putt ? [0, -0.94, 0.34] : [0, -0.86, 0.51];
  return { p: [C[0] + R * sin(a), C[1] + R * cos(a) * d[1], C[2] + R * cos(a) * d[2] + (putt ? 0 : (s < 0 ? 0.1 : 0.17) * (1 - cos(a)))], r: [sin(b), cos(b) * q[1], cos(b) * q[2]], x: [cos(b), -sin(b) * q[1], -sin(b) * q[2]] };
}
/** Höhe des Balls beim Dribbeln über dem Boden, u = 0…1: hinunter, dann hoch. */
export const dribbelhoehe = u => 0.12 + 0.72 * (u < 0.42 ? 1 - (u / 0.42) ** 1.6 : 1 - (1 - (u - 0.42) / 0.58) ** 2);

/** Laufen: rennen 0…1 mischt vom Gehen zum Rennen. ph2 = Umlauf im Bogenmass. */
export function rennen(H, k, ph2, gang) {
  const g = k * gang; if (g < 0.01) return; H.rumpfr[0] += 0.16 * g; H.brust[0] += 0.05 * g; H.kopf[0] -= 0.13 * g; H.becken[1] += g * (0.018 * cos(ph2 * 2 + 1.1) - 0.02); H.brust[1] -= 0.14 * g * cos(ph2); H.rumpfr[1] += 0.07 * g * cos(ph2);
  for (const s of [0, 1]) { const q = (s ? 1 : -1) * cos(ph2 - 0.15), h = H.hand[s], z = [0.2 - 0.05 * max(0, q), 1.06 + 0.17 * max(0, q) - 0.05 * max(0, -q), 0.12 + 0.24 * q]; h.p = h.p.map((v, i) => v + (z[i] - v) * k); h.f = [h.f[0] - 0.25 * k * max(0, q), h.f[1] * (1 - k) + k * (0.55 * q - 0.05), h.f[2] * (1 - k) + k]; h.i = [-1, 0, -0.1]; if (k > 0.5) h.h = 'faust'; h.pol = [0.5, -0.5, -1]; }
}
/** In der Luft: Beine anziehen, Arme hoch, beim Fallen ausbreiten. Landen geht in die Knie. */
export function springen(H, luft, fall, landet) {
  if (luft) { const auf = klemm(fall / 4.5, -1, 1), h = max(0, auf); H.rumpfr[0] += 0.1 * h; H.brust[0] -= 0.08 * h; H.kopf[0] -= 0.1 * h; for (const s of [0, 1]) hand(H, s, { p: [0.36 + 0.1 * (1 - h), 1.16 + 0.28 * h, 0.16 + 0.12 * h], f: [0.45, -0.1 + 0.6 * h, 0.7], i: [-0.5, -0.8, 0], h: 'offen', w: 16, pol: [0.8, -0.5, -0.6] }); }
  if (landet > 0) { const l = sin(min(1, landet) * PI); H.becken[1] -= 0.17 * l; H.rumpfr[0] += 0.26 * l; H.kopf[0] -= 0.14 * l; if (!luft) for (const s of [0, 1]) hand(H, s, { p: [0.36, 0.95, 0.22], f: [0.3, -0.5, 1], i: [-0.4, -0.8, 0], h: 'offen', w: 14 }); }
}
/** Sporthaltung: p = { art, schwung, putt, ph, hub, los }. */
export function sport(H, p) {
  if (p.art === 'golf') {
    const s = p.schwung, a = p.putt ? s * 0.16 : s; for (const k of ['rumpfr', 'bauch', 'brust']) H[k] = [0, 0, 0]; H.rumpfr = [0.3, a < 0 ? a * 0.62 : a * 0.95, 0]; H.bauch = [0.1, a * 0.32, 0]; H.brust = [0.14, a * 0.55, 0]; H.becken = [a > 0 && !p.putt ? 0.09 * a : 0.02 * a, -0.05 + 0.03 * max(0, a), -0.09]; H.kopf = [0.3 - 0.35 * max(0, s) * (p.putt ? 0.3 : 1), -(H.rumpfr[1] + H.bauch[1] + H.brust[1]) * (s > 0.35 && !p.putt ? 0.15 : 0.85), 0]; H.hals = [0.1, 0, 0];
    const b = schwungbahn(s, p.putt); Y.set(...b.r).negate(); X.set(...b.x); Z.crossVectors(X, Y).normalize(); H.ding = { schlaeger: { p: b.p, r: [0, 0, 0], q: new T.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)), w: 60 } }; hand(H, 1, { an: ['schlaeger', 'l'], w: 40, pol: [0.35, -1, -0.2] }); hand(H, 0, { an: ['schlaeger', 'r'], w: 40, pol: [0.45, -1, -0.25] }); H.leer = {}; return { breit: p.putt ? 0.15 : 0.215, tor: -a * 0.2 };
  }
  if (p.art === 'dribbelt') { const y = dribbelhoehe(p.ph) + 0.13, u = klemm(y, 0.74, 1.0); H.rumpfr[0] += 0.12; H.becken[1] -= 0.05; H.kopf[0] -= 0.06; hand(H, 0, { p: [0.26, u, 0.44], f: [-0.05, -0.12 - (1 - u) * 1.4, 1], i: [0, -1, -0.15], h: 'offen', w: 40, pol: [0.9, -0.4, -0.7] }); return { breit: 0.14 }; }
  if (p.art === 'wirft') { const h = p.hub || 0, l = p.los || 0, q = sin(min(1, l * 2.2) * PI / 2), ab = klemm((l - 0.55) / 0.45, 0, 1); H.becken[1] -= 0.09 * h * (1 - q); H.rumpfr[0] += 0.05 * (1 - h); H.kopf[0] -= 0.16 * h; const y = 1.0 + 0.88 * h + 0.1 * q - ab * 0.8, z = 0.44 - 0.06 * h + 0.12 * q; hand(H, 0, { p: [0.05 + ab * 0.2, y - 0.06, z - 0.1], f: [0, 1 - q * 1.25, 0.25 + q], i: [0.1 - 0.2, 0.1 - 0.7 * q, 1], h: 'offen', w: 26, pol: [0.5, -0.5, 0.5] }); hand(H, 1, { p: [0.13 + ab * 0.14 + 0.05 * q, y - 0.02 - 0.12 * q, z], f: [-0.2, 1, 0.25], i: [-1, 0, 0.1], h: 'offen', w: 26, pol: [0.6, -0.5, 0.4] }); return { breit: 0.14 }; }
  if (p.art === 'boccia') { const s = p.schwung, a = s < 0 ? s * 1.05 : s * 1.35, w = min(1, abs(s) * 1.3); H.rumpfr[0] += 0.2 + 0.14 * w; H.becken[1] -= 0.05 + 0.06 * w; H.kopf[0] -= 0.12; H.brust[1] += a * 0.12; hand(H, 0, { p: [0.2, 1.3 - 0.52 * cos(a), 0.12 + 0.52 * sin(a)], f: [0, -cos(a), sin(a) + 0.15], i: [0, sin(a), cos(a)], h: s < 0.05 ? 'umfassen' : 'offen', w: 34, pol: [0.3, -0.4, -1] }); hand(H, 1, { p: [0.24, 0.92, 0.18], f: [0, -0.7, 0.6], i: [-0.4, -0.6, -0.4], w: 12 }); return { breit: 0.13, schritt: 0.24 }; }
  return null;
}
