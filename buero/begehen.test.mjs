import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Raster, schritt, geht, fuss, boden, treppe, wo, POOL, TREPPE } from './begehen.js';
import { OG, KAPELLE } from './grundriss.js';
const leer = () => [new Raster(-30, -19, 60, 44.5), new Raster(-30, -19, 60, 44.5)];
const lauf = (p, dx, dz, r, n = 100) => { for (let i = 0; i < n; i++) p = schritt(p, dx / n, dz / n, r); return p; };
const start = (x, z, e = 0) => ({ x, z, e, treppe: false });

test('Eine Wand hält auf, schräg dagegen gleitet man entlang', () => {
  const r = leer(); r[0].dreieck([-3, 0, 5, 3, 0, 5, 3, 3, 5], 0.35, 1.5); r[0].dreieck([-3, 0, 5, 3, 3, 5, -3, 3, 5], 0.35, 1.5); r[0].verbreitere(0.2);
  const p = lauf(start(-1, 7), 2, -4, r); assert.ok(p.z > 5.1, `z ${p.z}`); assert.ok(p.x > 0.5, `x ${p.x}`);
});
test('Was über dem Kopf oder unter der Stufe liegt, hält nicht auf', () => {
  const r = new Raster(0, 0, 4, 4); r.dreieck([1, 2, 1, 3, 2, 1, 3, 2, 3], 0.35, 1.5); r.dreieck([1, 0.1, 1, 3, 0.1, 1, 3, 0.1, 3], 0.35, 1.5); assert.ok(!r.zu.includes(1)); r.dreieck([1, 0.8, 1, 3, 0.8, 1, 3, 0.8, 3], 0.35, 1.5); assert.ok(!r.frei(2.5, 1.5));
});
test('Beide Treppen führen hinauf und wieder hinunter', () => {
  for (const s of [-1, 1]) { const r = leer(); let p = lauf(start(s * TREPPE.x, 2.2), 0, -8.2, r, 300); assert.equal(p.e, 1); assert.ok(!p.treppe && Math.abs(fuss(p) - OG) < 0.01, JSON.stringify(p)); p = lauf(p, 0, 9, r, 300); assert.equal(p.e, 0); assert.ok(!p.treppe && p.z > 1.55); assert.equal(fuss(p), 0); }
});
test('Seitlich kommt man weder auf die Treppe noch von ihr herunter', () => {
  const r = leer(); assert.equal(geht(start(5.15, -1), 5.25, -1, r), null); const p = { x: 5.7, z: -2, e: 1, treppe: true }; assert.ok(Math.abs(lauf(p, 2, 0, r).x - 5.7) <= TREPPE.b + 0.01);
});
test('Im Obergeschoss fällt niemand in den Innenhof', () => { const r = leer(), p = lauf(start(0, -7, 1), 0, 8, r); assert.ok(p.z < -5.4); assert.equal(p.e, 1); });
test('Pool: über Stufen hinein, tief wird es am Ende, heraus geht es überall', () => {
  assert.equal(boden(POOL.x, POOL.z - 4.9, 0), -0.32); assert.equal(boden(POOL.x, POOL.z + 4, 0), -POOL.tief); assert.equal(boden(POOL.x + 4, POOL.z, 0), 0); assert.ok(lauf(start(POOL.x, POOL.z), 6, 0, leer()).x > POOL.x + 3);
});
test('Kapelle zählt als eigener Raum mit erhöhtem Boden', () => { const p = start(KAPELLE.x, KAPELLE.z); assert.equal(wo(p), 'kapelle'); assert.equal(fuss(p), KAPELLE.y); assert.equal(treppe(0, 0), null); });
test('Wer in einem Möbel startet, steht daneben', () => { const r = new Raster(-2, -2, 4, 4); for (let x = -0.5; x <= 0.5; x += 0.05) for (let z = -0.5; z <= 0.5; z += 0.05) r.sperre(x, z); const [x, z] = r.nahe(0, 0); assert.ok(r.frei(x, z) && Math.hypot(x, z) < 1); });
