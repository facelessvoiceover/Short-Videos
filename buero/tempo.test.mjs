import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { spaeter, arbeite, wartet, WARTE } from './spaeter.js';
import { baueFigur } from './figuren.js';
import { stufeFuer } from './koerper.js';
import { verbuendle } from './buendel.js';
import { Kit } from './bauteile.js';
import * as T from './vendor/three.module.js';
const W = path.dirname(new URL(import.meta.url).pathname), lies = p => fs.readFileSync(path.join(W, p), 'utf8');

test('index.html lädt jedes Modul der Seite im Voraus und kein fremdes', () => {
  const da = new Set(), geh = p => { p = path.normalize(p); if (da.has(p)) return; da.add(p); const s = lies(p); for (const m of s.matchAll(/^\s*(?:import|export)\b[^'"\n]*?from\s*['"](\.[^'"]+)['"]/gm)) geh(path.join(path.dirname(p), m[1])); if (p === 'app.js') geh('szene.js'); };
  geh('app.js'); const im = [...lies('index.html').matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]); assert.deepEqual([...im].sort(), [...da].sort());
});
test('spaeter: arbeitet in Stücken, gibt den Wert zurück, wartet ohne zu blockieren und überlebt Fehler', async () => {
  let los = false; const l = [], a = spaeter((function* () { l.push(1); while (!los) yield WARTE; l.push(2); return 7; })()), b = spaeter((function* () { throw new Error('x'); })());
  assert.equal(arbeite(50), false); assert.deepEqual(l, [1]); los = true; b.catch(() => {}); assert.equal(arbeite(50), true); assert.equal(await a, 7); await assert.rejects(b); assert.equal(wartet(), false);
});
test('Figur in Stücken gebaut ist gleich wie auf einmal, auch wenn sie sich schon bewegt', () => {
  const g = [], f = baueFigur('plan', x => { g.push(x); return Promise.resolve(); }), e = baueFigur('plan'); assert.equal(f.netz.visible, false); f.n.rumpf.rotation.x = 1; for (const x of g) while (!x.next().done);
  assert.equal(f.netz.visible, true); assert.deepEqual(f.netz.geometry.attributes.position.array, e.netz.geometry.attributes.position.array); assert.deepEqual(f.netz.geometry.index.array, e.netz.geometry.index.array);
});
test('gröbere Stufen erst, wenn man den Unterschied nicht sieht', () => {
  const s = baueFigur('plan').netz.geometry.userData.stufen; assert.equal(s.length, 4); for (let i = 1; i < 4; i++) assert.ok(s[i][1] < s[i - 1][1] * 0.9); assert.ok(s[3][1] < s[0][1] * 0.25, String(s)); assert.equal(stufeFuer(400), 0); assert.equal(stufeFuer(60), 1); assert.equal(stufeFuer(30), 2); assert.equal(stufeFuer(15), 3);
});
test('Bündel hat jeden Punkt am selben Ort wie die einzelnen Netze', () => {
  const g = new T.Group(); g.position.set(3, 1, -2); g.rotation.y = Math.PI / 2; new Kit().box(1, 2, 0.5, 0xff0000, 0.3, 1, 0).an(g); new Kit().kugel(0.4, 0x00ff00, 0, 0, 1).an(g); g.updateMatrixWorld(true);
  const w = verbuendle(g.children); let r; do r = w.next(); while (!r.done); let i = 0; const v = new T.Vector3(), a = r.value.attributes.position; for (const o of g.children) for (let j = 0; j < o.geometry.attributes.position.count; j++, i++) assert.ok(v.fromBufferAttribute(o.geometry.attributes.position, j).applyMatrix4(o.matrixWorld).distanceTo(new T.Vector3().fromBufferAttribute(a, i)) < 1e-5); assert.equal(i, a.count);
});
