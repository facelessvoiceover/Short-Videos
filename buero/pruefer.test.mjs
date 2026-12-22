import test from 'node:test'; import assert from 'node:assert/strict';
import { urteil, punkte, offeneFehler } from './pruefer.js'; import { wartetAufMich } from './chef.js';
const P = z => ['Bild und Ton', 'Länge', z, 'x'], S = [['Gesichter sauber', 'ok', '']], b = (p, x = {}) => ({ folge: 'J1F05', zeit: '2026-12-23T12:00:00+01:00', punkte: p, sicht: S, ...x }), jetzt = new Date('2026-12-23T12:00:00Z');
test('Urteil: Fehler vor Warnung, Lücken nie als bestanden', () => {
  assert.equal(urteil(b([P('ok')])).text, 'alles bestanden'); assert.equal(urteil(b([P('warnung'), P('fehler')])).text, '1 Fehler, 1 Warnung'); assert.equal(urteil(b([P('warnung')])).zustand, 'warnung');
  assert.deepEqual(urteil(b([P('ok')], { sicht: [] })), { zustand: 'offen', text: '1 Punkte bestanden, keine Fehler, 1 nicht aufgezeichnet' }); assert.equal(urteil(b([P('kaputt')])).zustand, 'offen');
  for (const x of [undefined, {}, b([])]) assert.equal(urteil(x).text, 'noch nicht geprüft'); assert.equal(urteil(b([P('ok')], { alt: true })).zustand, 'offen'); assert.equal(punkte(b([P('ok')])).length, 2);
});
test('Chefzimmer: nur offene Fehler, nie Warnungen, nicht doppelt', () => {
  const f = { J1F05: b([P('fehler')]) }, plan = [{ id: 'J1F05', label: 'Folge 5', titel: 'A', datum: '2026-12-23' }], e = [{ lauf: 'a', folge: 'J1F05', schritt: 'pruefung', zustand: 'problem', text: 'x', zeit: '2026-12-23T11:00:00Z' }];
  assert.equal(offeneFehler({ J1F05: b([P('warnung')]) }, jetzt).length, 0); assert.equal(offeneFehler({ J1F05: b([P('fehler')], { nachtraeglich: true }) }, jetzt).length, 0); assert.equal(offeneFehler(f, new Date('2027-01-20')).length, 0);
  assert.deepEqual(wartetAufMich({ plan, jetzt, berichte: f }).map(x => x.ziel), ['pruefung']); assert.equal(wartetAufMich({ plan, jetzt, berichte: f, events: e }).length, 1);
});
