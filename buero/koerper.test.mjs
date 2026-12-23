import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOK, skelett, baueNetz } from './koerper.js';
for (const id of Object.keys(LOOK)) test(`Körper ${id}: Grösse, Gewichte, Umfang`, () => {
  const s = skelett(LOOK[id].form === 'w');
  for (const [fern, hoechst] of [[true, 19000], [false, 110000]]) { const g = baueNetz(id, s.n, fern), w = g.attributes.skinWeight.array, p = g.attributes.position.array; assert.ok(g.index.count / 3 < hoechst, `${g.index.count / 3} Dreiecke`); assert.ok(p.every(Number.isFinite), 'Lage ist eine Zahl');
    for (let i = 0; i < w.length; i += 4) assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-5, `Gewicht bei ${i / 4}`);
    g.computeBoundingBox(); assert.ok(g.boundingBox.min.y > -0.005 && g.boundingBox.max.y > 1.72 && g.boundingBox.max.y < 1.88, `${g.boundingBox.min.y} bis ${g.boundingBox.max.y}`); }
});
