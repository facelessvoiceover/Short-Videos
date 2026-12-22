import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { wende, pruefePlan, pausiere, produktion, zeitVon, naechsteSpezial, auftragstext } from './plan.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
const B = JSON.parse(readFileSync(new URL('./plan_beispiele.json', import.meta.url)));
for (const f of B.faelle) test(`Plan: ${f.name}`, () => {
  const p = pruefePlan(B.folgen, f.aenderungen, B.heute); assert.equal(!p.fehler.length, f.ok, p.fehler.join());
  if (f.ok) for (const [id, soll] of Object.entries(f.plan)) { const x = wende(B.folgen, f.aenderungen).find(y => y.id === id); assert.deepEqual([x.datum, zeitVon(x), produktion(x)], soll); }
});
test('Reihenfolge warnt, zweimal anwenden ändert nichts', () => {
  const a = [{ id: 'J1F08', datum: '2027-01-13' }]; assert.match(pruefePlan(B.folgen, a, B.heute).warnungen[0], /Reihenfolge/);
  const neu = [...a, { neu: { id: 'J1S03', datum: '2027-01-07', titel: 'x' } }]; assert.deepEqual(wende(wende(B.folgen, neu), neu), wende(B.folgen, neu)); assert.equal(naechsteSpezial(B.folgen), 'J1S03');
});
test('Pause: Folgen rücken nach, Spezialtag bleibt frei, Ergebnis ist gültig', () => {
  const a = pausiere(B.folgen, '2026-12-30', '2027-01-03', B.heute); assert.deepEqual(a, [{ id: 'J1F08', datum: '2027-01-09' }, { id: 'J1F09', datum: '2027-01-10' }, { id: 'J1F10', datum: '2027-01-13' }]);
  assert.deepEqual(pruefePlan(B.folgen, a, B.heute), { fehler: [], warnungen: [] });
});
test('Termine in Zürcher Zeit', () => {
  assert.equal(zuerich('2026-12-23', '18:00'), '2026-12-23T18:00:00+01:00'); assert.equal(zuerich('2027-06-02', '18:00'), '2027-06-02T18:00:00+02:00');
  assert.equal(zuerich('2027-03-28', '02:30'), null); assert.equal(zuerich('2027-02-30', '10:00'), null); assert.equal(zuerich('', '10:00'), null);
  const v = { privacy_status: 'private' }, j = new Date('2026-12-23T17:00:00+01:00');
  assert.ok(pruefeTermin('2026-12-23T18:00:00+01:00', v, j).ok); for (const t of ['2026-12-23T17:10:00+01:00', '2026-12-22T18:00:00+01:00', null]) assert.ok(!pruefeTermin(t, v, j).ok);
  assert.match(pruefeTermin('2026-12-24T18:00:00+01:00', { privacy_status: 'public' }, j).grund, /öffentlich/);
});
test('YouTube-Texte', () => {
  const g = { titel: 'Titel', beschreibung: 'x northloom-ch.com', tags: ['Bibel'] }; assert.deepEqual(pruefeTexte(g), []);
  assert.equal(pruefeTexte({ ...g, titel: 'x'.repeat(101) }).length, 1); assert.equal(pruefeTexte({ ...g, titel: '' }).length, 1); assert.equal(pruefeTexte({ ...g, beschreibung: `${'x'.repeat(5000)}northloom-ch.com` }).length, 1);
  assert.equal(pruefeTexte({ titel: 'Straße @a', beschreibung: '', tags: [] }).length, 3);
});
test('Auftrag trägt eine Prüfsumme über den genauen Text', async () => { const a = await auftragstext('n1', { freigabe: 'warten' }); assert.equal(a.sha, createHash('sha256').update(a.json).digest('hex')); assert.equal(a.text.split('\n')[2], a.json); });
