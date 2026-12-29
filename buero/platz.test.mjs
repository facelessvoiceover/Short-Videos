import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOLF, BAHNEN, BAEUME, SCHLAEGER, gelaende, lage, rate, kraftFuer, schlag, golfSchritt, KOERBE, idealwurf, ballSchritt, BOCCIA, kugelSchritt, ruhig } from './platz.js';
const spiele = (p, w, k, s, loch) => { const b = schlag(p, w, k, s); let n = 0; while (b.los && n++ < 6e3) golfSchritt(b, 1 / 120, gelaende, lage, BAEUME, loch); return b; };
const hin = (p, l) => Math.atan2(-(l[0] - p[0]), -(l[1] - p[2]));

test('Der Golfplatz schliesst eben an den Garten an und bleibt sanft', () => {
  for (let x = -34; x < 35; x += 3) assert.ok(Math.abs(gelaende(x, GOLF.z2)) < 0.01); let steil = 0; for (let x = -33; x < 33; x += 0.5) for (let z = -90; z < -23; z += 0.5) steil = Math.max(steil, Math.abs(gelaende(x + 0.1, z) - gelaende(x, z)) / 0.1); assert.ok(steil < 1.2, steil);
});
test('Abschlag, Fairway und Grün jeder Bahn liegen richtig, kein Baum steht im Weg', () => { for (const b of BAHNEN) { assert.equal(lage(...b.ab), 'abschlag'); assert.equal(lage(...b.loch), 'gruen'); for (const p of b.weg) assert.equal(lage(...p), 'fairway'); for (const [x, z] of BAEUME) assert.ok(!['gruen', 'fairway', 'sand', 'wasser', 'abschlag'].includes(lage(x, z)), `${x},${z}`); } });
test('Schläger tragen so weit wie angegeben', () => { for (const [i, s] of SCHLAEGER.entries()) { const b = schlag([0, 0, 0], 0, 1, i); while (b.los) golfSchritt(b, 1 / 120, () => 0, () => (s.loft ? 'fairway' : 'gruen'), []); const d = Math.hypot(b.p[0], b.p[2]); assert.ok(Math.abs(d - s.weit) < s.weit * 0.15, `${s.name} ${d}`); } });
test('Jede Bahn ist mit dem Rat des Caddies in höchstens sechs Schlägen zu schaffen', () => {
  for (const b of BAHNEN) { let p = [b.ab[0], gelaende(...b.ab), b.ab[1]], n = 0, e = null; while (e !== 'loch' && n < 6) { const s = rate(p[0], p[2], b), d = Math.hypot(b.loch[0] - p[0], b.loch[1] - p[2]), q = spiele(p, hin(p, b.loch), kraftFuer(d + (s === 2 ? 0.35 : 0), s), s, b.loch); n++; e = q.ende; assert.notEqual(e, 'aus'); if (e !== 'wasser') p = q.p; } assert.equal(e, 'loch', `Bahn ${b.nr} nach ${n}`); }
});
test('Der ideale Wurf trifft von überall auf dem Feld, ein zu schwacher nicht', () => {
  for (const k of KOERBE) for (const [dx, dz] of [[3, 0], [4.5, 2.5], [6.5, -3], [9, 1], [1.6, 1.4]]) { const p = [k.p[0] + k.n * dx, 2.05, k.p[2] + dz], w = idealwurf(p, k), wurf = f => { const b = { p: [...p], v: [-Math.sin(w.w) * Math.cos(w.a) * w.v * f, Math.sin(w.a) * w.v * f, -Math.cos(w.w) * Math.cos(w.a) * w.v * f] }; let ja = false; for (let i = 0; i < 900; i++) ja ||= ballSchritt(b, 1 / 240) === 'korb'; return ja; }; assert.ok(wurf(1), `${dx},${dz}`); assert.ok(!wurf(0.85)); }
});
test('Der Basketball kommt zur Ruhe, Bocciakugeln stossen sich und bleiben auf der Bahn', () => {
  const b = { p: [20, 3, 24], v: [2, 0, 1] }; for (let i = 0; i < 6000; i++) ballSchritt(b, 1 / 120); assert.ok(b.ruht);
  const l = [{ p: [-24, 0.055, 22], v: [0, 0, 0] }, { p: [-19, 0.055, 22], v: [-4, 0, 0] }]; for (let i = 0; i < 1500; i++) kugelSchritt(l, 1 / 120); assert.ok(l[0].p[0] < -24.2 && ruhig(l)); for (const k of l) assert.ok(k.p[0] > BOCCIA.x1 && k.p[0] < BOCCIA.x2);
});
