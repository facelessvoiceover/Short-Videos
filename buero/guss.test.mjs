import test from 'node:test';
import assert from 'node:assert/strict';
import { guss, ei, kapsel, smin, achse } from './guss.js';
const a = achse(-0.15, 0.15, 0.012);
test('Kugel: Punkte auf der Oberfläche, Normalen und Dreiecke nach aussen, Netz geschlossen', () => {
  const g = guss(ei([0, 0, 0], [0.1, 0.1, 0.1]), a, a, a), P = i => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]]; assert.ok(g.i.length / 3 > 500);
  for (let i = 0; i < g.p.length / 3; i++) { const p = P(i), r = Math.hypot(...p); assert.ok(Math.abs(r - 0.1) < 0.001, `r ${r}`); assert.ok((p[0] * g.n[i * 3] + p[1] * g.n[i * 3 + 1] + p[2] * g.n[i * 3 + 2]) / r > 0.98); }
  const kanten = new Map(); for (let i = 0; i < g.i.length; i += 3) { const [x, y, z] = [P(g.i[i]), P(g.i[i + 1]), P(g.i[i + 2])], u = y.map((v, k) => v - x[k]), v = z.map((q, k) => q - x[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; assert.ok(n[0] * x[0] + n[1] * x[1] + n[2] * x[2] > 0); for (let k = 0; k < 3; k++) { const q = [g.i[i + k], g.i[i + (k + 1) % 3]].sort((m, o) => m - o).join(); kanten.set(q, (kanten.get(q) || 0) + 1); } }
  assert.ok([...kanten.values()].every(n => n === 2));
});
test('Weiche Verbindung hat keine Kerbe', () => { const k = 0.05, f = (x, y, z) => smin(kapsel([-0.05, 0, 0], [0.05, 0, 0], 0.03)(x, y, z), kapsel([0, -0.08, 0], [0, 0.08, 0], 0.03)(x, y, z), k); assert.ok(f(0.036, 0.036, 0) < 0); });
