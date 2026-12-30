import test from 'node:test'; import assert from 'node:assert/strict';
import { naechsterUpload, wartende, uploadId } from './neufassung.js'; import { pruefeTipps, testFolge, TUN_MAX, laufend, traegt, mitTipps, ohneTipp, eingetragen } from './tipps.js'; import { erstelleAblage, zerlege } from './ablage.js';
const jetzt = Date.parse('2027-01-01T12:00:00+01:00'), sha = 'a'.repeat(40), f = (id, datum, x) => ({ id, label: id, titel: id, datum, ...x });
test('Nächster Upload: ein Upload pro Tag, Produktionstage gehören der Folge', () => {
  assert.equal(naechsterUpload([], {}, [], jetzt).wann, 'jetzt'); const voll = { x: { zustand: 'da', video_id: 'AAAAAAAAAAA', zeit: '2027-01-01T10:00:00Z' } }, r = naechsterUpload([f('J1F09', '2027-01-02')], voll, [], jetzt);
  assert.equal(r.wann, '2027-01-03'); assert.equal(r.folge.label, 'J1F09');
  assert.equal(naechsterUpload([f('J1F08', '2027-01-01', { video: 'v' })], {}, [], jetzt).wann, '2027-01-02');
});
test('Geänderte Fassungen warten, bis genau diese Fassung oben ist', () => { const F = { J1F07: { sha }, J1F08: { sha: 'kaputt' } }; assert.deepEqual(wartende(F, {}).map(x => x[0]), ['J1F07']); assert.deepEqual(wartende(F, { [uploadId('J1F07', F.J1F07)]: { sha, zustand: 'da', video_id: 'x' } }), []); assert.equal(wartende(F, { a: { sha, zustand: 'frei', video_id: 'x' } }).length, 1); });
test('Tipps von Claude: unvollständige fallen weg, Zeichen werden sauber', () => { const r = pruefeTipps([{ titel: 'Gross<b>', warum: 'w', tun: 'x'.repeat(900), messwert: 'erfunden' }, { titel: 'ohne' }, null], 'folge', 10); assert.equal(r.length, 1); assert.equal(r[0].titel, 'Grossb'); assert.equal(r[0].tun.length, TUN_MAX); assert.equal(r[0].messwert, 'prozent'); assert.equal(r[0].sicher, false); assert.deepEqual(pruefeTipps('nein', 'folge', 1), []); });
test('Test geht an die nächste freie Folge', () => { const p = [f('a', '2026-12-30', { video: 'v' }), f('b', '2027-01-02', { wunsch: { test: 'x' } }), f('c', '2027-01-06', { gestrichen: true }), f('d', '2027-01-09')]; assert.equal(testFolge(p, 'folge', '2027-01-01').id, 'b'); assert.equal(testFolge(p, 'folge', '2027-01-02').id, 'd'); assert.equal(testFolge(p, 'short', '2027-01-01').id, 'b'); });
test('Mehrere Tipps an einer Folge: anfügen, nichts doppelt, einzeln entfernen', () => {
  const a = { art: 'folge', tun: 'Eins.' }, b = { art: 'folge', tun: 'Zwei\n und mehr.' }, F = { wunsch: { ton: 'still', test: 'Eins.' } }, w = mitTipps(F, [a, b]);
  assert.deepEqual(w, { ton: 'still', test: 'Eins.\nZwei und mehr.' }); assert.ok(traegt({ wunsch: w }, b)); assert.ok(!traegt(F, b)); assert.equal(laufend({ wunsch: w }, 'folge').length, 2);
  assert.deepEqual(ohneTipp({ wunsch: w }, a), { ton: 'still', test: 'Zwei und mehr.' }); assert.deepEqual(ohneTipp(F, a), { ton: 'still' }); assert.deepEqual(mitTipps({}, [{ art: 'short', tun: 'Kurz.' }]), { test_short: 'Kurz.' });
  assert.equal(mitTipps(F, Array.from({ length: 8 }, (_, i) => ({ art: 'folge', tun: `${i}`.repeat(380) }))), null);
});
test('Tests: abgebrochene fallen erst mit dem Plan weg, jeder Tipp einmal', () => {
  const t = (nr, tun) => ({ nr, art: 'folge', folge: 'b', tun, zeit: nr }), e = nr => ({ 1: 'ok', 2: 'ok', 3: 'offen', 4: 'nein' })[nr], l = [t('1', 'Eins.'), t('1', 'Weg.'), t('2', 'Eins.'), t('3', 'Neu.'), t('4', 'Nein.')];
  assert.deepEqual(eingetragen(l, [{ id: 'b', wunsch: { test: 'Eins.' } }], e).map(x => [x.nr, x.tun]), [['3', 'Neu.'], ['2', 'Eins.']]);
});
test('Ablage: fehlende Folge und falsche Datei geben klare Fehler', async () => { assert.deepEqual(zerlege('J1F08/b03'), ['J1F08', 'b03']); const alt = globalThis.fetch; let n = 0; globalThis.fetch = async () => { n++; return { ok: true, json: async () => ({ folge: 'J1F07', teile: [] }) }; }; const a = erstelleAblage(() => ({ J1F08: { stoff: 's' } })); await assert.rejects(a.stoff('J1F09'), /nicht in der Ablage/); await assert.rejects(a.stoff('J1F08'), /anderen Folge/); await assert.rejects(a.stoff('J1F08')); assert.equal(n, 2); a.lege('J1F08/b01'); a.lege('J1F08/b01'); assert.deepEqual(a.korb(), ['J1F08/b01']); a.nimm('J1F08/b01'); assert.deepEqual(a.korb(), []); globalThis.fetch = alt; });
