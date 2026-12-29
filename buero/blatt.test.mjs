import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as T from './vendor/three.module.js'; import { lies, binde } from './blatt.js'; import { LOOK, skelett } from './koerper.js';
const datei = f => { const b = fs.readFileSync(new URL(`figuren/${f}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
for (const id of Object.keys(LOOK)) for (const stufe of ['nah', 'fern']) test(`Figur nach dem Sheet ${id} ${stufe}: lesbar, gewichtet, richtig gebunden`, () => {
  const d = lies(datei(`${id}_${stufe}.bin`)), { k, n } = skelett(LOOK[id].form === 'w'), inv = new T.Skeleton(k).boneInverses;
  assert.ok(fs.statSync(new URL(`figuren/${id}_${stufe}.webp`, import.meta.url)).size > 5e3); assert.ok(d.haut > 0); assert.ok(d.v < 65536 && d.ix.every(i => i < d.v)); for (const name of d.knochen) assert.ok(n[name], name);
  for (let i = 0; i < d.v; i++) assert.equal(d.w[i * 4] + d.w[i * 4 + 1] + d.w[i * 4 + 2] + d.w[i * 4 + 3], 255);
  k[0].updateMatrixWorld(true); const m = binde(d, new T.MeshBasicMaterial(), n, inv), v = new T.Vector3(); let hoch = 0, tief = 9, weit = 0;
  for (let i = 0; i < d.v; i += 3) { m.getVertexPosition(i, v); assert.ok(Number.isFinite(v.x + v.y + v.z)); hoch = Math.max(hoch, v.y); tief = Math.min(tief, v.y); weit = Math.max(weit, Math.abs(v.x)); }
  assert.ok(hoch > 1.7 && hoch < 2.05, `Höhe ${hoch}`); assert.ok(Math.abs(tief) < 0.05, `Boden ${tief}`); assert.ok(weit > 0.4 && weit < 0.65, `Arme ${weit}`);
});
test('Nahe Figuren: Haarsträhnen, Rauheit und Haarbild sind da', () => {
  assert.ok(fs.statSync(new URL('figuren/haar.webp', import.meta.url)).size > 2e3);
  for (const id of Object.keys(LOOK)) for (const [teil, min] of [['nah_r.webp', 2e3], ['haar.bin', 5e4]]) assert.ok(fs.statSync(new URL(`figuren/${id}_${teil}`, import.meta.url)).size > min, `${id}_${teil}`);
});
