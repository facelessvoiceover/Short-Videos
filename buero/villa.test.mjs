import test from 'node:test';
import assert from 'node:assert/strict';
import { RAUM, AGENTEN, RUNDGANG, OHNE_SCHILD, MAUERN, PAUSE, ORT, NETZ, OG, welt, raumBei, route, wegAb } from './grundriss.js';
import { erstelleLeben, partner } from './leben.js';
import { fahrt } from './kamera.js';
import { stimmung } from './wetter.js';

const kanten = Object.entries(NETZ).flatMap(([a, l]) => l.filter(b => a < b).map(b => [a, b]));
import { stufe, GRENZE, SPIEL } from './stufen.js';
test('Wege: kein Stück geht durch eine Mauer, nur durch Türen', () => {
  for (const [a, b] of kanten) {
    const p = ORT[a], q = ORT[b]; if (p[1] !== q[1]) { assert.ok(/^t[lr]/.test(a) && /^t[lr]/.test(b), `${a}-${b} wechselt die Ebene`); continue; }
    for (const [e, x1, z1, x2, z2, offen] of MAUERN) {
      if ((e ? OG : 0) !== p[1]) continue;
      const quer = x1 === x2, c = quer ? x1 : z1, i = quer ? 0 : 2, j = 2 - i; if ((p[i] - c) * (q[i] - c) > 0 || p[i] === q[i]) continue;
      const s = p[j] + (q[j] - p[j]) * (c - p[i]) / (q[i] - p[i]), [u, o] = quer ? [z1, z2] : [x1, x2]; if (s < u || s > o) continue;
      assert.ok(offen.some(([m, br, art]) => art === 't' && Math.abs(s - m) <= br / 2 - 0.2), `${a}-${b} durch Mauer ${[e, x1, z1, x2, z2]}`);
    }
  }
});
test('Jeder Platz ist von jedem Zimmer aus erreichbar', () => { for (const id of Object.keys(RAUM)) for (const n of Object.keys(ORT)) assert.ok(route(`i:${id}`, n).laenge < 110, `${id} → ${n}`); });
test('Jeder Agent arbeitet in seinem eigenen Zimmer, der Rundgang zeigt alle', () => {
  for (const id of AGENTEN) { const p = ORT[`a:${id}`]; assert.equal(raumBei(p[0], p[2], RAUM[id].e), id); }
  assert.deepEqual([...RUNDGANG].sort(), [...Object.keys(RAUM), 'kapelle'].filter(id => !OHNE_SCHILD.includes(id)).sort());
  const blick = new Set(AGENTEN.map(id => Math.round((RAUM[id].d + RAUM[id].a[2]) * 10))); assert.ok(blick.size >= 4, 'Agenten schauen in verschiedene Richtungen');
});
test('Pausenplätze: keiner doppelt, drinnen Platz für alle elf', () => {
  const l = Object.values(PAUSE); l.forEach((a, i) => l.slice(i + 1).forEach(b => assert.ok(Math.hypot(...a.p.map((v, k) => v - b.p[k])) > 0.8))); assert.ok(l.filter(p => !p.draussen).length > AGENTEN.length + 1);
});
test('Umkehren mitten auf der Treppe: zurück ohne Sprung', () => {
  const w = wegAb([-5.7, 3.0, -4.0], 'tlo', 'tlu', 'a:plan'); assert.equal(w[0], 'tlo'); assert.equal(w.at(-1), 'a:plan');
  assert.equal(wegAb([-5.7, 0.3, 1.0], 'tlo', 'tlu', 'a:credits')[0], 'tlu');
  assert.deepEqual(wegAb(ORT['a:plan'], 'a:plan', null, 'a:plan'), []);
});

const reihe = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const rollen = x => Object.fromEntries(AGENTEN.map(id => [id, { zustand: x[id] || 'pause' }]));
test('Pausen: nie zwei am selben Platz, bei Wetter niemand draussen, Wechsel nach 2 bis 5 Minuten', () => {
  const l = erstelleLeben({ zufall: reihe() }); let vor = {}, seit = {};
  for (let t = 0; t < 4 * 36e5; t += 10e3) {
    const regen = t > 36e5 && t < 2 * 36e5, { ziele } = l.schritt(t, rollen({}), { schlechtesWetter: regen }), o = AGENTEN.map(id => ziele[id].ort); assert.equal(new Set(o).size, o.length);
    AGENTEN.forEach((id, i) => { if (regen) assert.ok(!PAUSE[o[i].slice(2)].draussen); if (vor[id] !== o[i]) { if (vor[id] && t !== 36e5 + 10e3) assert.ok(t - seit[id] >= 12e4 && t - seit[id] <= 31e4); vor[id] = o[i]; seit[id] = t; } });
  }
});
test('Mappe: wird getragen, bei Sprüngen liegt sie sofort richtig', () => {
  const l = erstelleLeben({ zufall: reihe() }), s = (x, o) => l.schritt(0, rollen(x), o);
  assert.equal(s({ skript: 'arbeitet' }).mappe.bei, 'skript');
  let r = s({ skript: 'fertig', studio: 'arbeitet' }); assert.equal(r.mappe.traeger, 'skript'); assert.equal(r.ziele.skript.ort, 'u:studio'); assert.equal(r.ziele.studio.ort, 'a:studio');
  l.abgegeben(); r = s({ skript: 'fertig', studio: 'arbeitet' }); assert.deepEqual([r.mappe.bei, r.mappe.traeger], ['studio', null]); assert.match(r.ziele.skript.ort, /^p:/);
  r = s({ upload: 'arbeitet' }); assert.deepEqual([r.mappe.bei, r.mappe.traeger], ['upload', null]);
  r = s({}); assert.equal(r.mappe.bei, null);
  s({ skript: 'arbeitet' }); r = s({ studio: 'arbeitet' }, { ruhig: true }); assert.equal(r.mappe.traeger, null);
});
test('Weiter, während die Mappe noch unterwegs ist: sie liegt beim Neuen', () => {
  const l = erstelleLeben({ zufall: reihe() }), s = x => l.schritt(0, rollen(x)); s({ skript: 'arbeitet' }); s({ studio: 'arbeitet' }); const r = s({ schnitt: 'arbeitet' });
  assert.deepEqual([r.mappe.bei, r.mappe.traeger], ['schnitt', null]);
});
test('Reden nur mit Nachbar', () => { assert.equal(partner('s1', ['s1', 's2']), 's2'); assert.equal(partner('s1', ['s1', 'h1']), null); assert.equal(partner('s1', ['s1', 's3']), null); });

test('Kamerafahrt: nie näher an der Mitte als Start oder Ziel, ruhig, Enden genau', () => {
  const punkte = [{ ort: [0, 22, 46], mitte: [0, 1, 0] }, { ort: [-1, 7, 3], mitte: [-8.4, 1, -8] }, { ort: [-2, 6, 3], mitte: [-9, 1, 3] }, { ort: [3, 9, -2], mitte: [9, 5, -3] }, { ort: [30, 20, -30], mitte: [0, 1, 0] }];
  for (const a of punkte) for (const b of punkte) { if (a === b) continue;
    const f = fahrt(a, b), r = p => Math.hypot(p[0], p[2]), weite = (p, q) => Math.hypot(...p.map((v, k) => v - q[k])); let vor = f(0).ort, lang = 0; for (let i = 1; i <= 96; i++) lang += weite(f(i / 96).ort, f((i - 1) / 96).ort);
    f(0).ort.forEach((v, i) => assert.ok(Math.abs(v - a.ort[i]) < 1e-9)); f(1).ort.forEach((v, i) => assert.ok(Math.abs(v - b.ort[i]) < 1e-6));
    for (let i = 1; i <= 96; i++) { const p = f(i / 96).ort; assert.ok(r(p) >= Math.min(r(a.ort), r(b.ort)) - 1e-6); assert.ok(weite(p, vor) < lang * 0.03, `Schritt ${weite(p, vor) / lang}`); vor = p; }
  }
});
test('Wetter: 20 bis 30 % der Tage, Winter Schnee, Schmuck nur bis Dreikönig', () => {
  const tage = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i, 11))), s = tage.map(stimmung), nass = s.filter(x => x.tagesart !== 'klar').length / 365;
  assert.ok(nass >= 0.2 && nass <= 0.3, String(nass)); assert.ok(s.some(x => x.tagesart === 'sturm')); assert.ok(s.every(x => (x.tagesart === 'schnee') <= (x.jahreszeit === 'winter')));
  assert.equal(s.filter(x => x.schmuck).length, 37); assert.ok(stimmung(new Date('2026-12-22T11:00:00Z')).schmuck); assert.equal(stimmung(new Date('2027-01-07T11:00:00Z')).schmuck, false);
  assert.deepEqual(stimmung(tage[40]), stimmung(tage[40]));
});

test('Zoomstufen: zuerst das Dach, dann die Wände, zurück umgekehrt, ohne Flackern', () => {
  assert.deepEqual([1, 0.7, 0.3].map(w => stufe(null, w)), [0, 1, 2]);
  let s = 0; const hin = [], her = []; for (let w = 1; w > 0.2; w -= 0.01) hin.push(s = stufe(s, w)); for (let w = 0.2; w < 1; w += 0.01) her.push(s = stufe(s, w));
  assert.deepEqual([...new Set(hin)], [0, 1, 2]); assert.deepEqual([...new Set(her)], [2, 1, 0]);
  for (const g of GRENZE) { s = stufe(stufe(0, g + SPIEL / 2), g - 0.001); let n = 0; for (let i = 0; i < 50; i++) { const a = s; s = stufe(s, g + (i % 2 ? 1 : -1) * SPIEL * 0.4); n += a !== s; } assert.equal(n, 0); }
  assert.equal(stufe(0, 0.05), 2); assert.equal(stufe(2, 1), 0);
});
test('Innenhof hat ein Glasdach: Regen vertreibt dort niemanden, nur aus dem Garten', () => {
  for (const [n, p] of Object.entries(PAUSE)) assert.equal(!!p.draussen, n[0] === 't', n);
});
