import test from 'node:test';
import assert from 'node:assert/strict';
import { sonnenstand, sonnenlicht } from './sonne.js';
import { schneehoehe, FELD } from './schnee.js';
import { stimmung } from './wetter.js';
import { PAUSE, ORT, NETZ } from './grundriss.js';

test('Sonnenstand Zürich: Mittagshöhe im Sommer und Winter, Himmelsrichtung', () => {
  const hoechste = tag => Math.max(...Array.from({ length: 288 }, (_, i) => sonnenstand(new Date(Date.parse(tag) + i * 3e5)).hoehe));
  assert.ok(Math.abs(hoechste('2027-06-21T00:00:00Z') - 66.1) < 0.4); assert.ok(Math.abs(hoechste('2026-12-21T00:00:00Z') - 19.2) < 0.4);
  const m = sonnenstand(new Date('2027-06-21T11:28:00Z')); assert.ok(Math.abs(m.richtung - 180) < 3); assert.ok(sonnenstand(new Date('2027-06-21T06:00:00Z')).richtung < 100); assert.ok(sonnenstand(new Date('2027-06-21T17:00:00Z')).richtung > 260);
});
test('Licht: morgens von Osten, mittags von vorn, abends von Westen, nie von unten', () => {
  const z = t => sonnenlicht(new Date(t), false).zur; assert.ok(z('2027-06-21T06:00:00Z')[0] > 0.6); assert.ok(z('2027-06-21T11:28:00Z')[2] > 0.3); assert.ok(z('2027-06-21T17:00:00Z')[0] < -0.6);
  for (let i = 0; i < 365; i++) { const t = new Date(Date.UTC(2027, 0, 1) + i * 864e5 + (i * 7 % 24) * 36e5), l = sonnenlicht(t, false); assert.ok(l.zur[1] > 0.15); assert.ok(Math.abs(Math.hypot(...l.zur) - 1) < 1e-9); assert.ok(l.kraft >= 0.3 && l.kraft <= 1 && l.warm >= 0 && l.warm <= 1); }
  assert.ok(sonnenlicht(new Date('2026-12-23T07:30:00Z'), false).warm > sonnenlicht(new Date('2026-12-23T11:30:00Z'), false).warm);
});
test('Schnee: uneben im Garten, geräumt auf Wegen, am Haus und auf der Poolterrasse', () => {
  for (const [x, z] of [[0, 10], [0, 24], [-10, 10.2], [15, 15], [0, 0], [-15.3, 2], [-21, 1], [27.2, 2], [3.5, 14], [20, 24], [-24, 22]]) assert.equal(schneehoehe(x, z), 0, `${x},${z}`);
  const h = []; for (let i = 0; i < 200; i++) h.push(schneehoehe(-28 + (i % 20) * 0.6, 25 + (i / 20 | 0) * 0.7)); assert.ok(Math.min(...h) > 0.03 && Math.max(...h) < 0.3 && Math.max(...h) - Math.min(...h) > 0.04); assert.ok(FELD.b === 72);
});
test('Winterplätze liegen im Schnee, der Weg dorthin beginnt auf dem geräumten Weg', () => {
  const l = Object.entries(PAUSE).filter(([, p]) => p.winter); assert.ok(l.length >= 2); for (const [n, p] of l) { assert.ok(schneehoehe(p.p[0], p.p[2]) > 0.03, n); assert.ok(p.draussen); }
  for (const [n, p] of Object.entries(PAUSE)) if (p.draussen && !p.winter) assert.equal(schneehoehe(p.p[0], p.p[2]), 0, n);
});
test('Nach dem Regen bleibt es den Tag über nass, vorher und an klaren Tagen trocken', () => {
  let regen = 0; for (let i = 0; i < 365; i++) { let war = false; for (let h = 0; h < 22; h++) { const s = stimmung(new Date(Date.UTC(2027, 0, 1 + i, h))); if (s.wetter === 'regen' || s.wetter === 'sturm') { war = true; regen++; assert.ok(s.nass); } else assert.equal(!!s.nass, war); } } assert.ok(regen > 50);
});
