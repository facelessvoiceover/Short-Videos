import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tagNummer, tagesbilder, tagesvers, VERSE } from './heute.js';
const B = JSON.parse(readFileSync(new URL('../northloom/bible/luther1912.json', import.meta.url)));
test('Höchstens drei Gemälde, jeden Tag andere, und alle Folgen kommen dran', () => {
  for (const n of [0, 1, 2, 3, 4, 7, 20, 58]) { const l = Array.from({ length: n }, (_, i) => i), da = new Set(); for (let t = 0; t < 60; t++) { const h = tagesbilder(l, 20000 + t); assert.ok(h.length <= 3); if (n) assert.ok(h.length); h.forEach(x => da.add(x)); if (n > 1) assert.notDeepEqual(h, tagesbilder(l, 20001 + t)); } assert.equal(da.size, n); }
});
test('Der Tag wechselt um Mitternacht in Zürich', () => { assert.equal(tagNummer(new Date('2026-12-28T22:59:00Z')) + 1, tagNummer(new Date('2026-12-28T23:01:00Z'))); assert.notDeepEqual(tagesvers(1), tagesvers(2)); });
test('Jeder Vers steht wörtlich in der Lutherbibel 1912', () => {
  const alles = Object.values(B.text).flatMap(b => Object.values(b)).map(k => Object.values(k).join(' ')).join(' ').replaceAll('ß', 'ss').replace(/\s+/g, ' '); assert.ok(VERSE.length > 50); assert.equal(new Set(VERSE.map(v => v[0])).size, VERSE.length);
  for (const [stelle, text] of VERSE) { assert.ok(!text.includes('ß')); assert.ok(alles.includes(text), stelle); }
});
