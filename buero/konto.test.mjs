import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { budgetGrund, kosten, vorschau } from './konto.js';
for (const f of JSON.parse(readFileSync(new URL('./budget_beispiele.json', import.meta.url)))) test(`Budget: ${f.name}`, () => { const g = budgetGrund(f, f.grenze); assert.equal(!!g, !!f.stopp); assert.ok(g.includes(f.stopp)); });
const f = (id, datum, credits, x = {}) => ({ id, label: id, titel: id, datum, credits, ...x }), plan = [f('J1F01', '2026-12-14', 6100), f('J1F05', '2026-12-23', 5000), f('J1F06', '2026-12-26', 8000), f('J1F07', '2027-01-14', 7000, { uhrzeit: '16:00' }), f('J1F08', '2027-01-16', 9000)];
const v = x => vorschau({ plan, bezahlt: () => false, rest: 30000, limit: 100000, reset: Date.parse('2027-01-14T14:00:00Z'), jetzt: new Date('2026-12-22T11:00:00Z'), ...x });
test('Kosten: Nachkauf zählt einmal, übernommen steckt er im Bericht, Fehler kosten nichts', () => {
  const b = { J1F01: { plan: 6100, gemessen: null }, J1F05: { plan: 5700, gemessen: 5500, szenen: [['01', 63, 400]] } }, k = [{ folge: 'J1F05', preis: 63, zustand: 'fertig' }, { folge: 'J1F05', preis: 190, zustand: 'verworfen' }, { folge: 'J1F05', preis: 500, zustand: 'fertig', nr: 'a' }, { folge: 'J1F05', preis: 999, zustand: 'fehler' }];
  const l = kosten(plan, b, k, nr => nr === 'a'); assert.deepEqual(l.map(x => [x.id, x.gemessen, x.summe]), [['J1F01', null, 6100], ['J1F05', 5753, 5753]]); assert.equal(kosten(plan, b, k, () => false)[1].gemessen, 6253);
});
test('Vorschau: bis Monatsende alter Rest, nach der Erneuerung neuer', () => {
  const x = v(); assert.deepEqual([x.gedeckt, x.luecke, x.monatsende], [3, null, { tag: '2026-12-31', n: 2, kosten: 13000, rest: 17000 }]); assert.deepEqual(x.erneuerung, { tag: '2027-01-14', n: 3, kosten: 20000, rest: 10000 });
  const jan = v({ jetzt: new Date('2027-01-05T11:00:00Z') }); assert.deepEqual(jan.monatsende, { tag: '2027-01-31', n: 2, kosten: 16000, rest: 91000 });
  const gleich = v({ reset: Date.parse('2026-12-31T10:00:00Z') }); assert.equal(gleich.monatsende.rest, 17000);
});
test('Vorschau: Lücke, Reserve, bezahlte und gestrichene Folgen', () => {
  assert.deepEqual([v({ rest: 13000 }).gedeckt, v({ rest: 13000 }).luecke.id], [2, 'J1F07']); assert.equal(v({ reserve: 10000 }).luecke, null); assert.equal(v({ reserve: 10001 }).luecke.id, 'J1F07'); assert.equal(v({ rest: 100 }).letzte, null);
  assert.equal(v({ bezahlt: id => id === 'J1F05' }).monatsende.kosten, 8000); assert.equal(vorschau({ plan: plan.map(x => ({ ...x, gestrichen: true })), bezahlt: () => false, rest: 5, limit: 9, reset: 0, jetzt: new Date() }).erneuerung, null);
});
test('Vorproduktion: gezahlt wird am Produktionstag', () => { const p = [f('A', '2027-01-01', 5000, { vorlauf: 2 })]; assert.equal(vorschau({ plan: p, bezahlt: () => false, rest: 9000, limit: 9000, reset: Date.parse('2027-01-14'), jetzt: new Date('2026-12-22') }).monatsende.kosten, 5000); });
