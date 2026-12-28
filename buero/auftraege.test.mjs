import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sammle, fuer, taetig, gerade, gedanke, dauer, wasIst } from './auftraege.js';
const J = new Date('2026-12-28T20:00:00Z'), vor = min => new Date(+J - min * 6e4).toISOString();
test('Büro-Auftrag: Zwischenmeldungen zeigen den laufenden Schritt, das Ergebnis schliesst ihn ab', () => {
  const a = { id: '7', zeit: vor(2), inhalt: { schnitt: { folge: 'J1F05' } } }, f = [{ nr: '7', n: 1, text: 'Plan gelesen', zeit: vor(1.5) }, { nr: '7', n: 3, text: 'Rendert', zeit: vor(1) }, { nr: '9', n: 1, zeit: vor(1) }];
  let [x] = sammle({ auftraege: [a], fortschritt: f }, J); assert.equal(x.zustand, 'laeuft'); assert.equal(x.agent, 'schnitt'); assert.equal(gerade(x), 'Rendert'); assert.deepEqual(x.schritte.map(s => s.zustand).slice(0, 5), ['fertig', 'fertig', 'fertig', 'laeuft', 'offen']); assert.ok(taetig([x]).schnitt);
  [x] = sammle({ auftraege: [a], fortschritt: f, ergebnisse: { 7: { ok: true, zeit: vor(0) } } }, J); assert.equal(x.zustand, 'fertig'); assert.ok(x.schritte.every(s => s.zustand === 'fertig')); assert.deepEqual(taetig([x]), {});
  [x] = sammle({ auftraege: [a], ergebnisse: { 7: { ok: false, grund: 'Zu nah', zeit: vor(0) } } }, J); assert.equal(x.zustand, 'fehler'); assert.equal(x.antwort, 'Zu nah');
});
test('Ohne Rückmeldung wird ein Auftrag nach einer halben Stunde als still gemeldet, nach einem Tag verschwindet er', () => {
  const a = m => sammle({ auftraege: [{ id: '1', zeit: vor(m), inhalt: {} }] }, J); assert.equal(a(5)[0].zustand, 'laeuft'); assert.equal(a(40)[0].zustand, 'still'); assert.equal(a(1500).length, 0);
});
test('Serie: jeder Schritt gehört zu seiner Person und erscheint bei allen Beteiligten', () => {
  const events = [['plan', 'Fällig', 9], ['credits', 'Genug', 6], ['skript', 'Schreibt', 1]].map(([schritt, text, m]) => ({ lauf: 'L', folge: 'J1F05', titel: 'Adam', schritt, zustand: 'arbeitet', text, zeit: vor(m) })), l = sammle({ events }, J);
  assert.equal(l[0].agent, 'skript'); assert.equal(gerade(l[0]), 'Schreibt'); assert.equal(fuer(l, 'schnitt').length, 1); assert.equal(fuer(l, 'shop').length, 0); assert.equal(fuer(l, 'chef').length, 1); assert.deepEqual(taetig(l), {});
});
test('Shop-Auftrag und unbekannte Inhalte brechen nichts', () => {
  const [x] = sammle({ shopauftraege: [{ id: 's', zeit: vor(3), text: 'Preis ändern', fertig: true, ok: true, antwort: 'Erledigt', link: 'javascript:1' }] }, J); assert.equal(x.zustand, 'fertig'); assert.equal(x.link, ''); assert.equal(wasIst().agent, 'plan'); assert.equal(dauer(65e3), '1 Min.'); assert.deepEqual(sammle({}, J), []);
});
test('Gedanken: jetzt, warum und was danach kommt, frühere Notizen bleiben beim Schritt', () => {
  const a = { id: '7', zeit: vor(3), inhalt: { schnitt: {} } }, f = [{ nr: '7', n: 3, text: 'Rendert', warum: 'Zwei Sätze waren zu leise', naechstes: 'Ton prüfen', zeit: vor(1) }, { nr: '7', n: 3, text: 'Liest das Drehbuch', zeit: vor(2) }], [x] = sammle({ auftraege: [a], fortschritt: f }, J);
  assert.deepEqual(gedanke(x), { jetzt: 'Rendert', warum: 'Zwei Sätze waren zu leise', dann: 'Ton prüfen' }); assert.equal(x.schritte[3].notizen[0].text, 'Liest das Drehbuch');
  assert.equal(gedanke(sammle({ auftraege: [a], fortschritt: [{ nr: '7', n: 2, text: 'Prüft', zeit: vor(1) }] }, J)[0]).dann, 'Video rendern und prüfen'); assert.equal(gedanke(sammle({ auftraege: [a], ergebnisse: { 7: { ok: true, zeit: vor(0) } } }, J)[0]), null);
  assert.equal(gedanke(sammle({ auftraege: [a] }, J)[0]).dann, 'Auftrag und Plan lesen');
});
