import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './vendor/three.module.js';
import { baueFigur, pose, LOOK, gangfuss, redner } from './figuren.js';
import { DINGE } from './griffe.js';
import { rumpfabstand, HUEFTE, KNOECHEL } from './koerper.js';
import { auswahl } from './gesten.js';
const GRAD = 180 / Math.PI, V = () => new T.Vector3(), ort = o => o.getWorldPosition(V());
const neu = (id, saat = 7) => { const f = baueFigur(id); f.nr = 0; f.zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647; return f; };
const kipp = d => Math.acos(Math.min(1, V().set(0, 1, 0).transformDirection(d.matrixWorld).y)) * GRAD;
const mit = (f, p, geste) => { const l = auswahl(f.id, { art: p.art, werk: p.art === 'arbeit' ? f.werk : null, sitzt: !!p.sitzt, tischda: !!p.tisch }); f.vorgabe = l[geste].d; f.bis = 0; return { ...p, geste }; };
test('Becher: aufrecht beim Halten, geneigt nur beim Trinken, stehend und sitzend', () => {
  for (const sitzt of [0, 1]) { const f = neu('plan'), p = { art: 'kaffee', sitzt }; let ruhe = 0, trink = 0, mund = 9;
    for (let i = 0; i < 240; i++) { f.bis = 1e9; pose(f, p, i / 60, 1 / 60, false); f.g.updateMatrixWorld(true); if (i > 60) ruhe = Math.max(ruhe, kipp(f.dinge.tasse.o)); }
    const q = mit(f, p, 'trinken'); for (let i = 0; i < 240; i++) { pose(f, q, i / 60, 1 / 60, false); f.g.updateMatrixWorld(true); trink = Math.max(trink, kipp(f.dinge.tasse.o)); mund = Math.min(mund, ort(f.dinge.tasse.o).distanceTo(ort(f.kopf))); }
    assert.ok(ruhe <= 5, `ruhig ${ruhe}`); assert.ok(trink > 15 && trink <= 60, `trinkt ${trink}`); assert.ok(mund < 0.24, `Mund ${mund}`); }
});
test('Hände erreichen ihr Ziel, Gegenstände stecken nicht im Körper', () => {
  for (const id of Object.keys(LOOK)) { const ab = rumpfabstand(id); for (const p of [{ art: 'arbeit' }, { art: 'lesen', sitzt: 1 }, { art: 'kaffee' }, { art: 'giessen' }]) { const f = neu(id); for (let i = 0; i < 900; i++) { pose(f, p, i / 30, 1 / 30, false); if (i < 60 || i % 5) continue; f.g.updateMatrixWorld(true);
    for (const a of f.arme) assert.ok(ort(a.hand).distanceTo(a.ziel) < 0.012, `${id} ${p.art} ${ort(a.hand).distanceTo(a.ziel)}`);
    const b = f.n.brust.matrixWorld.clone().invert(); for (const [n, d] of Object.entries(f.dinge)) if (d.o.visible) { const v = ort(d.o).applyMatrix4(b); assert.ok(ab(v.x, v.y + HUEFTE + 0.26, v.z) > 0, `${id} ${p.art} ${n} im Körper`); } } } }
});
test('Buch: beide Hände liegen an ihrem Griff', () => {
  for (const id of ['skript', 'credits', 'shorts']) { const f = neu(id); for (let i = 0; i < 120; i++) { f.bis = 1e9; pose(f, { art: 'lesen', sitzt: 1 }, i / 60, 1 / 60, false); } f.g.updateMatrixWorld(true); const b = f.dinge.buch.o; for (const [i, g] of [[0, 'r'], [1, 'l']]) { const soll = V().set(...DINGE.buch[g].p).applyMatrix4(b.matrixWorld), d = ort(f.arme[i].hand).distanceTo(soll); assert.ok(d < 0.015, `${id} ${g} ${d}`); } }
});
test('Freier Ablauf: keine Hand springt, jede Person wechselt ihre Gesten', () => {
  for (const id of Object.keys(LOOK)) { const f = neu(id, 23), da = new Set(); for (const p of [{ art: 'schauen' }, { art: 'arbeit' }, { art: 'reden', mit: 1 }]) { let vor = null; for (let i = 0; i < 60 * 40; i++) { pose(f, p, i / 60, 1 / 60, false); f.n.wurzel.updateMatrixWorld(true); const h = f.arme.map(a => ort(a.hand)); if (vor && i > 5) h.forEach((q, j) => { const v = q.distanceTo(vor[j]) * 60; assert.ok(v < 6, `${id} ${p.art} ${f.geste?.n}: ${v.toFixed(1)} m/s`); }); vor = h; if (f.geste) da.add(p.art + f.geste.n); } } assert.ok(da.size >= 9, `${id} nur ${da.size}`); }
});
test('Gang: Der Standfuss bleibt stehen, kein Fuss unter dem Boden', () => {
  const S = 1.3;
  for (let i = 0; i < 400; i++) assert.ok(gangfuss(i / 400, S).y > KNOECHEL - 0.012, `Umlauf ${i / 400}`);
  const f = neu('skript'), weg = V(); let gleit = 0, alt = null; for (let i = 0; i < 600; i++) { const v = 1.35 / 60; weg.z += v; f.schritt += v; f.g.position.copy(weg); pose(f, { art: 'geht', geht: 1 }, i / 60, 1 / 60, false); f.g.updateMatrixWorld(true); const z = [0, 1].map(k => ort(f.n[`zeh${k}`])); const tief = z[0].y < z[1].y ? 0 : 1; if (alt && alt.tief === tief && i > 120 && z[tief].y < 0.034) gleit = Math.max(gleit, Math.abs(z[tief].z - alt.z[tief].z)); alt = { tief, z }; }
  assert.ok(gleit < 0.012, `gleitet ${gleit} je Bild`);
});
test('Gespräch: Einer redet, der andere hört zu, und sie wechseln sich ab', () => { const r = []; for (let t = 0; t < 120; t++) { assert.equal(redner(2, 5, t), redner(5, 2, t)); r.push(redner(2, 5, t)); } assert.ok(r.includes(2) && r.includes(5)); });
test('Gleiche Haltung bei 30, 60 und 144 Bildern pro Sekunde', () => {
  const nach = hz => { const f = neu('skript'); for (let i = 0; i < hz * 2; i++) { f.bis = 1e9; pose(f, { art: 'lesen', sitzt: 1 }, i / hz, 1 / hz, false); } return [f.rumpf.position.y, f.arme[0].ziel.y, f.kopf.quaternion.x]; }, a = nach(30);
  for (const hz of [60, 144]) nach(hz).forEach((v, i) => assert.ok(Math.abs(v - a[i]) < 0.02, `${hz}: ${v} ${a[i]}`));
});
test('Eine Figur ist ein einziger Zeichenaufruf ohne Gegenstände', () => { const f = neu('studio'); pose(f, { geht: 1, art: 'geht' }, 0, 0.1, false); let n = 0; f.g.traverseVisible(o => o.isMesh && n++); assert.equal(n, 1); });
test('Gehen: Arme pendeln fast gestreckt, das Standbein trägt gestreckt', () => {
  const p = (f, n) => ort(f.n[n]), knick = (f, a, b, c) => { const m = p(f, b); return m.clone().sub(p(f, a)).angleTo(p(f, c).sub(m)) * GRAD; };
  for (const id of Object.keys(LOOK)) { const f = neu(id); let arm = 0, knie = 0;
    for (let i = 0; i < 260; i++) { f.bis = 1e9; f.schritt += 1.22 / 60; pose(f, { geht: 1, art: 'geht' }, i / 60, 1 / 60, false); if (i < 120) continue; f.g.updateMatrixWorld(true);
      arm = Math.max(arm, knick(f, 'oarm0', 'uarm0', 'hand0')); const u = f.umlauf % 1; if (u > 0.26 && u < 0.36) knie = Math.max(knie, knick(f, 'obein0', 'ubein0', 'fuss0')); }
    assert.ok(arm < 50, `${id} Ellbogen ${arm}`); assert.ok(knie < 25, `${id} Knie ${knie}`); }
});
