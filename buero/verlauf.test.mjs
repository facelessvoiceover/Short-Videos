import test from 'node:test'; import assert from 'node:assert/strict'; import { ordner, ablauf, klicks } from './verlauf.js';
const plan = [{ id: 'J1F05', label: 'Folge 5', titel: 'A', datum: '2026-12-23' }, { id: 'J1F04', label: 'Folge 4', titel: 'B', datum: '2026-12-20' }, { id: 'J1F06', label: 'Folge 6', titel: 'C', datum: '2026-12-26' }, { id: 'J1F03', label: 'F3', titel: 'D', datum: '2026-12-19', gestrichen: true }], P = z => ['g', 'n', z, ''], b = (z, x = {}) => ({ zeit: '2026-12-20', punkte: [P(z)], sicht: [['s', 'ok', '']], ...x });
test('Ordner: Farbe nur bei Fehler oder Lücke, Zukunft und Gestrichenes fehlen', () => {
  const f = x => ordner({ plan, heute: '2026-12-24', ...x }).map(o => [o.id, o.zustand]);
  assert.deepEqual(f({ berichte: { J1F04: b('ok'), J1F05: b('warnung') } }), [['J1F04', 'ok'], ['J1F05', 'ok']]); assert.deepEqual(f({ berichte: { J1F04: b('fehler'), J1F05: b('ok', { alt: true }) } }), [['J1F04', 'fehler'], ['J1F05', 'offen']]);
  assert.deepEqual(f({}), [['J1F04', 'offen'], ['J1F05', 'offen']]); assert.deepEqual(f({ events: [{ folge: 'J1F06', zustand: 'problem', zeit: '1' }] }).at(-1), ['J1F06', 'fehler']);
});
test('Ablauf: Läufe getrennt, Dauer, kaputte Zeiten fallen weg', () => {
  const e = (lauf, zeit, schritt) => ({ lauf, zeit, schritt, zustand: 'arbeitet', text: 't' }), a = ablauf([e('b', '2026-12-23T12:00:00Z', 'upload'), e('a', '2026-12-23T10:12:00Z', 'skript'), e('a', '2026-12-23T10:00:00Z', 'plan'), e('a', 'x', 'plan')]);
  assert.deepEqual(a.map(x => [x.minuten, x.schritte.map(s => [s.wer, s.minuten])]), [[12, [['Planer', 12], ['Autor', null]]], [0, [['Publisher', null]]]]);
});
test('Klicks: nur diese Folge, der Reihe nach, Abgelehntes rot', () => {
  const l = klicks('J1F05', { auftraege: [{ id: '1', zeit: '3', inhalt: { aenderungen: [{ id: 'J1F05' }] } }, { id: '2', zeit: '1', inhalt: { schnitt: { folge: 'J1F05' } } }, { id: '3', zeit: '2', inhalt: { freigabe: 'auto' } }], ergebnisse: { 2: { ok: false, grund: 'alt' } }, kaeufe: [{ folge: 'J1F05', szene: '03', art: 'bild', preis: 63, zeit: '2', zustand: 'fertig' }, { folge: 'J1F06', zeit: '0' }], uploads: { J1F05: { zustand: 'frei', zeit: '9' } } });
  assert.deepEqual(l.map(x => [x[0], x[2]]), [['1', true], ['2', false], ['3', false]]); assert.match(l[1][1], /Szene 3 gekauft, 63 Credits/);
});
