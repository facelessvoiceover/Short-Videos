import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOK, KOPFR, HUEFTE, rumpfabstand, skelett, baueNetz } from './koerper.js';
for (const id of Object.keys(LOOK)) test(`Körper ${id}: Grösse, Gewichte, Umfang`, () => {
  const s = skelett(LOOK[id].form === 'w');
  const g = baueNetz(id, s.n), w = g.attributes.skinWeight.array, p = g.attributes.position.array; assert.ok(g.index.count / 3 < 30000, `${g.index.count / 3} Dreiecke`); assert.ok(p.every(Number.isFinite), 'Lage ist eine Zahl');
  for (let i = 0; i < w.length; i += 4) assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-5, `Gewicht bei ${i / 4}`);
  g.computeBoundingBox(); const b = g.boundingBox; assert.ok(b.min.y > -0.005 && b.max.y > 1.9 && b.max.y < 2.12, `${b.min.y} bis ${b.max.y}`);
});
test('Cartoon: Der Kopf ist eine runde Kugel, der Körper ein Ei', () => {
  for (const id of Object.keys(LOOK)) { const ab = rumpfabstand(id), W = LOOK[id].leib, breit = yr => { let x = 0; while (ab(x, HUEFTE + yr, 0) < 0 && x < 1) x += 0.002; return x; }; assert.ok(KOPFR[0] / KOPFR[1] < 1.15); assert.ok(breit(0.1) > W * 0.97 && breit(0.4) < W * 0.9 && breit(-0.25) < W * 0.6, id); }
});
