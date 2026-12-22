import test from 'node:test';
import assert from 'node:assert/strict';
import { phase } from './licht.js';
import { GALERIE, TREPPE, weg, sitzplatz, pausenplatz } from './wege.js';
import { ableiten, sperre, leseZeitplan, baueZeitplan, klartext, naechste } from './logik.js';
const J = new Date('2026-12-23T10:30:00Z');
const e = (schritt, zustand, zeit, x = {}) => ({ lauf: 'A', folge: 'J1F05', titel: 'Adam und Eva', schritt, zustand, text: 'x', zeit, ...x });
const serie = { name: 'Northloom Serie – Folge Mi+Sa+So', enabled: true, last_fired_at: '2026-12-22T09:47:00Z', next_run_at: '2026-12-24T09:47:00Z', last_run: { status: 'ROUTINE_RUN_STATUS_SUCCEEDED', finished_at: 'x' } };

test('Schritt arbeitet, frühere fertig, spätere Pause', () => {
  const s = ableiten([e('plan', 'arbeitet', '2026-12-23T10:00:00Z'), e('studio', 'arbeitet', '2026-12-23T10:20:00Z')], J);
  assert.equal(s.rollen.plan.zustand, 'fertig'); assert.equal(s.rollen.studio.zustand, 'arbeitet');
  assert.equal(s.rollen.upload.zustand, 'pause'); assert.ok(s.laeuft); assert.equal(s.titel, 'Adam und Eva');
});
test('Ende: alle fertig; am nächsten Tag alle Pause', () => {
  const l = [e('upload', 'ende', '2026-12-23T10:20:00Z')];
  assert.ok(Object.values(ableiten(l, J).rollen).every(r => r.zustand === 'fertig'));
  assert.ok(Object.values(ableiten(l, new Date('2026-12-24T10:00:00Z')).rollen).every(r => r.zustand === 'pause'));
});
test('Künftige und ungültige Zeiten zählen nicht', () => {
  const s = ableiten([e('plan', 'arbeitet', '2026-12-23T10:20:00Z'), e('upload', 'ende', '2027-12-23T10:20:00Z', { lauf: 'B' }), e('upload', 'ende', 'bald')], J);
  assert.equal(s.rollen.plan.zustand, 'arbeitet');
});
test('45 Minuten still: stumm statt arbeitet, Neustart nur mit Warnung', () => {
  const l = [e('schnitt', 'arbeitet', '2026-12-23T09:00:00Z')];
  assert.equal(ableiten(l, J).rollen.schnitt.zustand, 'stumm');
  const p = sperre(serie, l, J); assert.equal(p.gesperrt, false); assert.match(p.warnung, /doppelt/);
});
test('Tageswechsel zählt in Zürich', () => {
  const l = [e('upload', 'problem', '2026-12-23T22:30:00Z')];
  assert.equal(ableiten(l, new Date('2026-12-23T22:50:00Z')).problem, true);
  assert.equal(ableiten(l, new Date('2026-12-23T23:10:00Z')).problem, false);
});
test('Sperre der Serie', () => {
  assert.equal(sperre(serie, null, J).gesperrt, true);
  assert.equal(sperre(serie, [e('plan', 'arbeitet', '2026-12-23T10:20:00Z')], J).gesperrt, true);
  assert.equal(sperre({ ...serie, last_fired_at: '2026-12-23T09:47:00Z' }, [], J).gesperrt, true);
  assert.equal(sperre({ ...serie, next_run_at: '2026-12-23T11:00:00Z' }, [], J).gesperrt, true);
  assert.equal(sperre({ ...serie, last_run: { status: 'ROUTINE_RUN_STATUS_RUNNING' } }, [], J).gesperrt, true);
  assert.match(sperre(serie, [e('upload', 'problem', '2026-12-23T08:00:00Z')], J).warnung, /Problem/);
  assert.deepEqual(sperre(serie, [], J), { gesperrt: false, grund: '', warnung: '' });
});
test('Zeitplan lesen und schreiben', () => {
  assert.deepEqual(leseZeitplan('CRON_TZ=Europe/Zurich 47 10 * * *'), { h: 10, m: 47, tage: [0, 1, 2, 3, 4, 5, 6] });
  assert.equal(klartext('CRON_TZ=Europe/Zurich 5 8 * * 1-5'), 'Montag bis Freitag um 08:05');
  assert.equal(klartext('CRON_TZ=Europe/Zurich 5 8 * * 0,3,6'), 'Mi, Sa, So um 08:05');
  for (const c of ['CRON_TZ=Europe/Zurich 47 10 * * *', 'CRON_TZ=Europe/Zurich 0 7 * * 0,3,6']) assert.equal(baueZeitplan(leseZeitplan(c)), c);
  for (const c of ['47 10 * * *', 'CRON_TZ=Europe/Zurich 0 */4 * * *', 'CRON_TZ=Europe/Zurich 0 7 1 * *', 'CRON_TZ=Europe/Zurich 0 25 * * *', '', null]) assert.equal(leseZeitplan(c), null);
  assert.throws(() => baueZeitplan({ h: 1, m: 1, tage: [] }));
});
test('Nächste Folgen ohne erledigte und vergangene', () => {
  const f = [['J1F04', '2026-12-20'], ['J1F05', '2026-12-23'], ['J1S01', '2026-12-24']].map(([id, datum]) => ({ id, datum }));
  assert.deepEqual(naechste(f, [], J).map(x => x.id), ['J1F05', 'J1S01']);
  assert.deepEqual(naechste(f, [e('upload', 'ende', '2026-12-23T10:20:00Z')], J).map(x => x.id), ['J1S01']);
});

test('Tageslicht folgt der Zürcher Uhrzeit', () => {
  assert.equal(phase(new Date('2026-12-22T11:00:00Z')), 'tag');
  assert.equal(phase(new Date('2026-12-22T15:50:00Z')), 'daemmerung');
  assert.equal(phase(new Date('2026-12-22T21:00:00Z')), 'nacht');
  assert.equal(phase(new Date('2026-06-21T18:00:00Z')), 'tag');
});

test('Laufwege: verbunden, Ebenenwechsel nur über die Treppe', () => {
  const p = { x: 2, y: GALERIE, z: -6.2, pause: { x: -6.7, y: 0, z: 6.28, zu: [[-4.7, 4.3], [-4.7, 6.9], [-6.7, 6.9]] } };
  for (const ziel of ['tisch', 'pause']) {
    const w = weg(p, ziel);
    assert.deepEqual(w.at(-1), ziel === 'tisch' ? sitzplatz(p) : pausenplatz(p));
    w.slice(1).forEach((b, i) => { if (b[1] !== w[i][1]) assert.ok(b[0] === TREPPE && w[i][0] === TREPPE); });
  }
  const oben = { ...p, pause: { x: 0, y: GALERIE, z: -2.95 } };
  assert.ok(weg(oben, 'pause').every(q => q[1] === GALERIE));
});

test('Wartet auf Freigabe: Publisher wartet, Lauf ist zu Ende, Folge gilt als produziert', () => {
  const l = [{ lauf: 'A', folge: 'J1F05', schritt: 'upload', zustand: 'wartet', zeit: '2026-12-23T10:20:00Z' }], j = new Date('2026-12-23T12:00:00Z'), s = ableiten(l, j);
  assert.equal(s.rollen.upload.zustand, 'wartet'); assert.equal(s.rollen.pruefung.zustand, 'fertig'); assert.equal(s.laeuft, false); assert.equal(s.problem, false);
  assert.equal(naechste([{ id: 'J1F05', datum: '2026-12-23' }], l, j).length, 0);
});
