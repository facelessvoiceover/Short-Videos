import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from './film.js';
import { sekunden, zeit } from './filmschnitt.js';

const B = JSON.parse(readFileSync(new URL('./film_beispiele.json', import.meta.url)));
for (const b of B.beispiele) test(`Schnittliste: ${b.name}`, () => { const f = F.pruefe(b.liste, B.sek, B.stoff); assert.equal(!!f.length, !!b.fehler, f.join()); });

const basis = () => ({ ...F.neueListe('J1F05', 60), ueber: [{ art: 'text', text: 'A', ab: 5, dauer: 3 }, { art: 'text', text: 'B', ab: 40, dauer: 3 }] });
test('teilen ändert die Länge nicht', () => { const l = F.teile(basis(), 20); assert.equal(l.teile.length, 2); assert.equal(F.gesamt(l), 60); assert.deepEqual(F.starts(l), [0, 20]); assert.equal(F.teile(l, 20.1), l); });
test('herausschneiden zieht spätere Einblendungen nach', () => { const l = F.schneide(basis(), 10, 30); assert.equal(F.gesamt(l), 40); assert.deepEqual(l.ueber.map(x => x.ab), [5, 20]); assert.deepEqual(l.teile.map(x => [x.von, x.bis]), [[0, 10], [30, 60]]); });
test('nur das Markierte behalten', () => { const l = F.schneide(basis(), 30, 50, true); assert.deepEqual(l.teile.map(x => [x.von, x.bis]), [[30, 50]]); assert.deepEqual(l.ueber.map(x => [x.text, x.ab]), [['B', 10]]); });
test('Markierung bis an den Rand', () => { assert.equal(F.gesamt(F.schneide(basis(), 0, 12)), 48); assert.equal(F.gesamt(F.schneide(basis(), 50, 60)), 50); assert.equal(F.gesamt(F.schneide(basis(), 0, 60)), 60); });
test('eine Einblendung im entfernten Stück fällt weg', () => assert.deepEqual(F.schneide(basis(), 2, 9).ueber.map(x => x.text), ['B']));
test('verschieben nimmt die Einblendungen mit', () => { const l = F.schiebe(F.teile(basis(), 20), 0, 1); assert.deepEqual(l.ueber.map(x => x.ab), [45, 20]); assert.equal(F.gesamt(l), 60); });
test('einfügen schiebt nach hinten', () => { const l = F.einfuegen(F.teile(basis(), 20), 1, { art: 'bild', q: 'J1F08/b03', dauer: 5 }); assert.deepEqual(l.ueber.map(x => x.ab), [5, 45]); assert.equal(F.gesamt(l), 65); });
test('Teil vorn und hinten kürzen', () => { let l = F.setze(basis(), 0, { von: 10 }); assert.equal(F.gesamt(l), 50); assert.deepEqual(l.ueber.map(x => [x.text, x.ab]), [['B', 30]]); l = F.setze(basis(), 0, { bis: 41 }); assert.equal(F.gesamt(l), 41); assert.deepEqual(l.ueber.map(x => [x.ab, x.dauer]), [[5, 3], [40, 1]]); });
test('Original erkannt', () => { assert.ok(F.gleich(F.neueListe('J1F05', 60), 60)); assert.ok(!F.gleich(basis(), 60)); });
test('Stelle im Quellvideo', () => { const l = F.schneide(basis(), 10, 30), b = F.beiZeit(l, 15); assert.equal(b.i, 1); assert.equal(b.quelle, 35); });
test('Zeiteingabe', () => { assert.equal(sekunden('1:23.5'), 83.5); assert.equal(sekunden('83,5'), 83.5); assert.equal(sekunden('x'), null); assert.equal(zeit(83.5, true), '1:23.5'); assert.equal(zeit(59.97, true), '1:00.0'); });
