import test from 'node:test';
import assert from 'node:assert/strict';
import { wartetAufMich, naechsterTermin } from './chef.js';
const plan = [{ id: 'J1F05', label: 'Folge 5', titel: 'Adam und Eva', datum: '2026-12-23' }, { id: 'J1F06', label: 'Folge 6', titel: 'Sündenfall', datum: '2026-12-26', uhrzeit: '09:00' }], jetzt = new Date('2026-12-23T12:00:00Z');
test('Chefzimmer: leer, wenn nichts wartet', () => assert.deepEqual(wartetAufMich({ plan, jetzt }), []));
test('Chefzimmer: Freigabe, Pakete, Problem und abgelehnter Auftrag führen an den richtigen Platz', () => {
  const l = wartetAufMich({ plan, jetzt, events: [{ lauf: 'a', folge: 'J1F05', schritt: 'upload', zustand: 'wartet', zeit: '2026-12-23T11:00:00Z' }], pakete: [{ id: 'J1F06', stand: 'skript' }, { id: 'B', stand: 'budget', grund: 'zu teuer' }, { id: 'X', stand: 'schnitt' }, { id: 'Y', stand: 'unterwegs' }, { id: 'Z', stand: 'fertig' }], auftraege: [{ id: '1', zeit: '2026-12-23T10:00:00Z', inhalt: { ersatz: {} } }], ergebnisse: { 1: { ok: false, grund: 'zu alt' } } });
  assert.deepEqual(l.map(x => x.ziel), ['upload', 'skript', 'credits', 'upload', 'studio']); assert.match(l[0].text, /Folge 5 «Adam und Eva»/);
  assert.equal(wartetAufMich({ plan, jetzt, events: [{ lauf: 'a', folge: 'J1F05', schritt: 'pruefung', zustand: 'problem', text: 'Bild 7', zeit: '2026-12-23T11:00:00Z' }] })[0].ziel, 'pruefung');
});
test('Freigegebene Folge verschwindet, sobald eine spätere Meldung da ist', () => assert.equal(wartetAufMich({ plan, jetzt, events: [{ lauf: 'a', folge: 'J1F05', schritt: 'upload', zustand: 'wartet', zeit: '2026-12-23T11:00:00Z' }, { lauf: 'a', folge: 'J1F05', schritt: 'upload', zustand: 'ende', zeit: '2026-12-23T11:30:00Z' }] }).length, 0));
test('Uhr: nächster Termin, gestrichene Folgen zählen nicht', () => {
  assert.equal(naechsterTermin(plan, jetzt), Date.parse('2026-12-23T16:00:00+01:00')); assert.equal(naechsterTermin(plan, new Date('2026-12-23T15:01:00Z')), Date.parse('2026-12-26T09:00:00+01:00'));
  assert.equal(naechsterTermin([{ ...plan[0], gestrichen: true }], jetzt), null);
});
