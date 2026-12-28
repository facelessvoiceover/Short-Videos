import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Raster, schritt, geht, fuss, boden, treppe, wo, POOL, STUFE } from './begehen.js';
import { OG, KAPELLE, STIEGE, HOF, HX, GX } from './grundriss.js';
const leer = () => [new Raster(-36, -30, 72, 63), new Raster(-36, -30, 72, 63, 0.1, OG)];
/** Gehen wie im Rundgang: Schritt für Schritt, die Füsse folgen dem Boden. */
const lauf = (p, dx, dz, r, n = 100, k) => { for (let i = 0; i < n; i++) { p = schritt(p, dx / n, dz / n, r, k); const b = fuss(p, r); if (b <= p.y + STUFE + 0.2) p.y = b; } return p; };
const start = (x, z, e = 0, y = e ? OG : 0) => ({ x, z, y, e, treppe: false });
/** Sprung mit Anlauf nach vorn (−z), wie rundgang.js ihn rechnet. */
const sprung = (p, v, r, dt = 1 / 60) => { let fall = 4.5; for (let i = 0; i < 200; i++) { fall -= 9.8 * dt; p.y += fall * dt; const y = p.y; p = schritt(p, 0, -v * dt, r); p.y = y; const b = fuss(p, r); if (p.y <= b && fall <= 0) { p.y = b; break; } } return p; };

test('Eine Wand hält auf, schräg dagegen gleitet man entlang', () => { const r = leer(); r[0].dreieck([-3, 0, 5, 3, 0, 5, 3, 3, 5]); r[0].dreieck([-3, 0, 5, 3, 3, 5, -3, 3, 5]); r[0].verbreitere(0.2); const p = lauf(start(-1, 7), 2, -4, r); assert.ok(p.z > 5.1, `z ${p.z}`); assert.ok(p.x > 0.5, `x ${p.x}`); });
test('Dreiecke jeder Form ergeben eine dichte Fläche', () => { const r = new Raster(0, 0, 4, 4); r.dreieck([0.5, 1, 0.5, 3.5, 1, 0.5, 3.5, 1, 3.5]); r.dreieck([0.5, 1, 0.5, 3.5, 1, 3.5, 0.5, 1, 3.5]); for (let x = 0.6; x < 3.45; x += 0.1) for (let z = 0.6; z < 3.45; z += 0.1) assert.ok(r.voll[r.zelle(x, z)], `${x},${z}`); });
test('Unter einem Bogen geht man durch, ein flacher Teppich hält nicht auf, ein Tisch schon', () => { const r = leer(); r[0].quader(-2, 3, 2, 3.4, 2.1, 2.6).quader(-2, 1, 2, 2, 0, 0.05).quader(-2, -2, 2, -1, 0.7, 0.8); assert.ok(lauf(start(0, 5), 0, -5, r).z < 0.1); assert.ok(lauf(start(0, 0), 0, -3, r).z > -1); });
test('Über eine Bank springt man, auf einen Tisch kann man steigen, über eine Mauer nicht', () => {
  const r = leer(); r[0].quader(-2, 0, 2, 0.4, 0, 0.5); r[0].verbreitere(0.2); assert.ok(lauf(start(0, 2), 0, -3, r).z > 0.4); assert.ok(sprung(start(0, 1.4), 3, r).z < -0.3);
  const t = leer(); t[0].quader(-2, -2, 2, 0, 0, 0.8); t[0].verbreitere(0.2); const p = sprung(start(0, 1), 2.4, t); assert.ok(p.z < 0.2 && Math.abs(p.y - 0.8) < 0.11, JSON.stringify(p)); const q = lauf(p, 1.6, 0, t); assert.equal(q.y >= 0.7, true);
  const m = leer(); m[0].quader(-2, 0, 2, 0.4, 0, 2); m[0].verbreitere(0.2); assert.ok(sprung(start(0, 1.4), 3, m).z > 0.5);
});
test('Beide Treppen führen hinauf und hinunter, auch wenn man schräg oder am Rand ankommt', () => {
  for (const s of [-1, 1]) for (const dx of [0, 0.6, -0.6, 0.95, -0.95]) { const r = leer(); let p = lauf(start(s * STIEGE.x + dx, STIEGE.bis + 1), 0, HOF - STIEGE.bis - 2.2, r, 400); assert.equal(p.e, 1, `${s} ${dx} ${JSON.stringify(p)}`); assert.ok(!p.treppe && Math.abs(p.y - OG) < 0.01, JSON.stringify(p)); p = lauf(p, 0, 11, r, 400); assert.equal(p.e, 0); assert.ok(!p.treppe && p.z > STIEGE.bis && p.y === 0); }
});
test('Das Geländer hält, die hohe Seite der Treppe ist zu, unter dem hohen Teil geht man durch', () => {
  const r = leer(), S = STIEGE; assert.equal(geht(start(S.x - S.b - 0.05, -1), S.x - S.b + 0.05, -1, r), null); const p = { x: S.x, z: -2, y: treppe(S.x, -2), e: 1, treppe: true }; assert.ok(Math.abs(lauf(p, 2, 0, r).x - S.x) <= S.b + 0.01); assert.ok(lauf(start(S.x - 2, HOF + 0.6), 3.5, 0, r).x > S.x + S.b);
});
test('Personen haben eine Hitbox: man geht um sie herum, nicht hindurch', () => { const r = leer(), k = [{ x: 0, z: 0, y: 0, r: 0.45, h: 1.75 }], p = lauf(start(0, 2), 0, -4, r, 100, k); assert.ok(p.z > 0.4); const q = lauf(start(0.3, 2), 0, -4, r, 200, k); assert.ok(Math.hypot(q.x, q.z) >= 0.44); });
test('Im Obergeschoss hält das Geländer. Wer hinüberspringt, landet im Hof', () => { const r = leer(); r[1].quader(-6, HOF - 0.06, 6, HOF, OG, OG + 1.05); r[1].verbreitere(0.2); assert.equal(lauf(start(0, -8, 1), 0, 8, r).e, 1); const p = schritt(start(0, HOF - 0.05, 1, OG + 1.1), 0, 0.4, r); assert.equal(p.e, 0); assert.equal(fuss({ ...p, y: 1 }, r), 0); assert.ok(HX < GX); });
test('Pool: über Stufen hinein, tief wird es am Ende, heraus geht es überall', () => { assert.equal(boden(POOL.x, POOL.z - 4.9, 0), -0.32); assert.equal(boden(POOL.x, POOL.z + 4, 0), -POOL.tief); assert.equal(boden(POOL.x + 4, POOL.z, 0), 0); assert.ok(lauf(start(POOL.x, POOL.z, 0, -1.35), 6, 0, leer()).x > POOL.x + 3); });
test('Kapelle zählt als eigener Raum mit erhöhtem Boden', () => { const p = start(KAPELLE.x, KAPELLE.z); assert.equal(wo(p), 'kapelle'); assert.equal(fuss(p, leer()), KAPELLE.y); assert.equal(treppe(0, 0), null); });
test('Wer in einem Möbel startet, steht daneben', () => { const r = new Raster(-2, -2, 4, 4).quader(-0.5, -0.5, 0.5, 0.5, 0, 1); const [x, z] = r.nahe(0, 0); assert.ok(r.frei(x, z) && Math.hypot(x, z) < 1); });
