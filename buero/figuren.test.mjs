import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './vendor/three.module.js';
import { baueFigur, pose, LOOK, SCHULTER } from './figuren.js';
const GRAD = 180 / Math.PI, neu = id => { const f = baueFigur(id); f.nr = 0; return f; };
const kipp = (f, d) => { f.g.updateMatrixWorld(true); return Math.acos(Math.min(1, new T.Vector3(0, 0, 1).transformDirection(d.matrixWorld).y)) * GRAD; };
test('Becher: aufrecht beim Halten, geneigt nur beim Trinken, stehend und sitzend', () => {
  for (const sitzt of [0, 1]) { const f = neu('plan'); for (let i = 0; i < 100; i++) pose(f, { art: 'kaffee', sitzt }, 0, 1 / 60, false); let ruhe = 0, trink = 0, mund = 9;
    for (let i = 0; i < 1600; i++) { const t = i / 60; pose(f, { art: 'kaffee', sitzt }, t, 1 / 60, false); const g = kipp(f, f.dinge.tasse); if (Math.sin(t * 0.5) < 0.3 && Math.sin((t - 1) * 0.5) < 0.6) ruhe = Math.max(ruhe, g); else trink = Math.max(trink, g); mund = Math.min(mund, f.arme[0].hand.getWorldPosition(new T.Vector3()).distanceTo(f.kopf.getWorldPosition(new T.Vector3()))); }
    assert.ok(ruhe <= 5, `ruhig ${ruhe}`); assert.ok(trink > 25 && trink <= 60, `trinkt ${trink}`); assert.ok(mund < 0.3, `Mund ${mund}`); }
});
test('Hände erreichen ihr Ziel bei jeder Tätigkeit', () => {
  for (const id of Object.keys(LOOK)) for (const sitzt of [0, 1]) { const f = neu(id); for (let i = 0; i < 400; i++) { pose(f, { art: 'arbeit', sitzt }, i / 30, 1 / 30, false); if (i > 60) for (const a of f.arme) { f.g.updateMatrixWorld(true); const w = f.rumpf.worldToLocal(a.hand.getWorldPosition(new T.Vector3())); assert.ok(w.distanceTo(a.ziel) < 0.03, `${id} ${sitzt} ${w.distanceTo(a.ziel).toFixed(3)} Abstand ${a.ziel.distanceTo(new T.Vector3(a.s * SCHULTER[0], SCHULTER[1], 0)).toFixed(2)}`); } } }
});
test('Gleiche Haltung bei 30, 60 und 144 Bildern pro Sekunde', () => {
  const nach = hz => { const f = neu('skript'); for (let i = 0; i < hz / 5; i++) pose(f, { art: 'lesen', sitzt: 1 }, 0, 1 / hz, false); return [f.rumpf.position.y, f.arme[0].ziel.y, f.kopf.rotation.x]; }, a = nach(30);
  for (const hz of [60, 145]) nach(hz).forEach((v, i) => assert.ok(Math.abs(v - a[i]) < 0.02, `${hz}: ${v} ${a[i]}`));
});
test('Eine Figur ist ein einziger Zeichenaufruf ohne Gegenstände', () => { const f = neu('studio'); pose(f, { geht: 1, art: 'geht' }, 0, 0.1, false); let n = 0; f.g.traverseVisible(o => o.isMesh && n++); assert.equal(n, 1); });
