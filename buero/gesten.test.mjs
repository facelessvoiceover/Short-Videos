import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOK } from './koerper.js';
import { auswahl, waehleGeste } from './gesten.js';
const LAGEN = [{ art: 'kaffee' }, { art: 'kaffee', sitzt: true }, { art: 'reden', rede: 'spricht' }, { art: 'reden', rede: 'hoert' }, { art: 'lesen', sitzt: true }, { art: 'giessen' }, { art: 'schauen' }, { art: 'ausruhen', sitzt: true }, { art: 'planschen', sitzt: true }, { art: 'spuelen' }, { art: 'schnee' }, { art: 'da' }, { art: 'da', sitzt: true, tischda: true }];
test('Jede Tätigkeit hat mindestens fünf verschiedene Gesten zur Auswahl', () => { for (const id of Object.keys(LOOK)) for (const c of [...LAGEN, { art: 'arbeit', werk: LOOK[id].werk }]) { const n = Object.keys(auswahl(id, c)).length; assert.ok(n >= 5, `${id} ${JSON.stringify(c)}: ${n}`); } });
test('Dieselbe Geste kommt nie zweimal hintereinander, und mit der Zeit kommen alle dran', () => {
  for (const id of Object.keys(LOOK)) { let letzte = null, s = 11; const zufall = () => (s = (s * 16807) % 2147483647) / 2147483647, da = new Set(); for (let i = 0; i < 600; i++) { const g = waehleGeste(id, { art: 'schauen' }, letzte, zufall); assert.notEqual(g.n, letzte); letzte = g.n; da.add(g.n); } assert.equal(da.size, Object.keys(auswahl(id, { art: 'schauen' })).length, id); }
});
test('Charaktere: Die Personen gewichten ihre Gesten verschieden', () => { const bild = id => JSON.stringify(Object.entries(auswahl(id, { art: 'schauen' })).map(([n, g]) => [n, g.w])); assert.ok(new Set(Object.keys(LOOK).map(bild)).size >= 9); });
