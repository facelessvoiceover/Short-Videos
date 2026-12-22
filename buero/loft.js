// Das Loft: unten Produktion in Glasräumen, oben Galerie, vorn Lounge und Bar.
import * as T from './vendor/three.module.js';
import { Kit, FARBE as F, MATERIAL, textur, bild } from './bauteile.js';

import { GALERIE, TREPPE } from './wege.js';
// x, Ebene und Pausenplatz [x, z, Blick, sitzt, Zugang]
const RAUM = {
  plan: { x: -11.9, oben: 1, pause: { x: -9.6, z: -2.95, oben: 1, blick: 0.15 } },
  credits: { x: -7.15, oben: 1, pause: { x: -8.3, z: 6.28, blick: 0, sitzt: 1, zu: [[-10.3, 4.3], [-10.3, 6.9], [-8.3, 6.9]] } },
  analyse: { x: -2.4, oben: 1, pause: { x: -0.4, z: -2.95, oben: 1, blick: -0.2 } },
  upload: { x: 2.35, oben: 1, pause: { x: -6.7, z: 6.28, blick: 0, sitzt: 1, zu: [[-4.7, 4.3], [-4.7, 6.9], [-6.7, 6.9]] } },
  community: { x: 7.1, oben: 1, pause: { x: 9.3, z: -2.95, oben: 1, blick: -0.1 } },
  shop: { x: 11.85, oben: 1, pause: { x: 12.9, z: 6.1, blick: -0.5 } },
  skript: { x: -9.4, pause: { x: -11.05, z: 7.55, blick: 1.45, sitzt: 1, zu: [[-10.4, 4.3], [-10.4, 7.55]] } },
  studio: { x: -4, pause: { x: -1.6, z: 6.2, blick: 0.7 } },
  schnitt: { x: 1.4, pause: { x: 10.0, z: 5.9, blick: 0.35 } },
  pruefung: { x: 6.8, pause: { x: 0.2, z: 7.5, blick: -0.9 } },
  shorts: { x: 12.2, pause: { x: 5.0, z: 6.4, blick: 0.2 } },
};
export const PLATZ = Object.fromEntries(Object.entries(RAUM).map(([id, r]) => [id, { ...r, y: r.oben ? GALERIE : 0, z: r.oben ? -6.2 : 1.4, pause: { ...r.pause, y: r.pause.oben ? GALERIE : 0 } }]));
export const FOLGE = Object.keys(PLATZ);

export function baueLoft(szene) {
  const k = new Kit(), extra = {}, plus = (id, m, an = 1.6) => (extra[id] ||= []).push([m, an]);
  const glueh = (id, farbe, an) => { const m = new T.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.12, roughness: 0.6 }); plus(id, m, an); return m; };
  const lose = (geo, m, x, y, z, r = [0, 0, 0]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(...r); szene.add(o); return o; };

  // ---- Böden: Eiche im Fischgrat
  const parkett = textur(1024, 1024, (c, b, h) => {
    c.fillStyle = '#a97e52'; c.fillRect(0, 0, b, h); let s = 7; const zufall = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let sp = 0; sp < 8; sp++) for (let i = -4; i < 30; i++) { c.save(); c.translate(sp * 128 + 64, i * 40); c.transform(1, sp % 2 ? 0.75 : -0.75, 0, 1, 0, 0); const v = zufall(); c.fillStyle = `hsl(${29 + v * 5} ${36 + v * 8}% ${49 + v * 11}%)`; c.fillRect(-63, -19, 126, 38); c.strokeStyle = 'rgb(90 55 25 / .13)'; for (let j = 0; j < 3; j++) { c.beginPath(); const y = -14 + zufall() * 28; c.moveTo(-63, y); c.lineTo(63, y + zufall() * 4 - 2); c.stroke(); } c.restore(); }
  });
  parkett.wrapS = parkett.wrapT = T.RepeatWrapping;
  const boden = (b, t, x, y, z) => { const g = new T.PlaneGeometry(b, t), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * b / 5, u.getY(i) * t / 5); const o = lose(g, new T.MeshStandardMaterial({ map: parkett, roughness: 0.55 }), x, y, z, [-Math.PI / 2, 0, 0]); o.receiveShadow = true; };
  boden(30, 11.4, 0, 0.012, 3.3); boden(30, 6.6, 0, GALERIE + 0.012, -5.7);
  k.box(30.6, 0.5, 18.6, F.stahl, 0, -0.26, 0, { k: 0.08 }).box(30, GALERIE, 6.55, F.nuss, 0, GALERIE / 2, -5.72);
  for (let i = 0; i < 74; i++) if (i % 2) k.box(0.2, GALERIE - 0.12, 0.05, F.eiche, -11.9 + i * 0.365, GALERIE / 2, -2.42);   // Lamellen
  k.box(30, 0.12, 0.16, F.messing, 0, GALERIE - 0.02, -2.4, { m: 'metall' });

  // ---- Rückwand mit Panoramafenstern, linke Wand mit Kunst
  const oben = 7.4, yF = 5.15;
  k.box(30.4, 0.9, 0.35, F.putz, 0, GALERIE + 0.45, -9.15).box(30.4, 0.75, 0.35, F.putz, 0, oben - 0.35, -9.15);
  for (const x of [-15, -9.52, -4.77, -0.02, 4.72, 9.47, 15]) k.box(x === -15 || x === 15 ? 0.7 : 0.5, 4.4, 0.36, F.putz, x, GALERIE + 2.4, -9.15);
  for (const id of FOLGE) if (PLATZ[id].oben) { const x = PLATZ[id].x; for (const d of [-1.05, 1.05]) k.box(0.06, 3.5, 0.08, F.stahl, x + d, yF, -9.1); k.box(4.4, 0.06, 0.08, F.stahl, x, yF + 0.75, -9.1).box(4.4, 0.07, 0.4, F.eiche, x, GALERIE + 0.93, -8.95); }
  const himmel = textur(2048, 512, () => {}); const pano = lose(new T.PlaneGeometry(30.2, 4.9), new T.MeshBasicMaterial({ map: himmel, toneMapped: false }), 0, 4.6, -9.4);
  k.box(0.35, 7.5, 18.2, F.putz, -15.15, 3.6, 0);
  for (const z of [-0.4, 3.1, 6.6]) { k.box(0.1, 3.6, 2.5, F.stahl, -14.95, 3.6, z).box(0.12, 0.05, 2.4, F.stahl, -14.9, 4.5, z); }
  const seite = [-0.4, 3.1, 6.6].map(z => lose(new T.PlaneGeometry(2.3, 3.4), new T.MeshBasicMaterial({ map: himmel, toneMapped: false }), -14.88, 3.6, z, [0, Math.PI / 2, 0]));
  seite.forEach((o, i) => { const u = o.geometry.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (u.getX(j) * 0.09) + 0.2 + i * 0.12); });
  for (const z of [-1.95, 1.35, 4.85, 8.5]) k.box(0.18, 4.6, 0.8, F.leinen, -14.85, 3.3, z, { k: 0.08 });      // Vorhänge

  // ---- Treppe und Geländer
  for (let i = 0; i < 12; i++) k.box(1.8, 0.09, 0.42, F.eiche, TREPPE, GALERIE - (i + 0.5) * GALERIE / 12, -2.2 + i * 0.37);
  for (const s of [-0.92, 0.92]) k.box(0.05, 0.2, 5.1, F.stahl, TREPPE + s, 1.1, -0.1, { r: [0.497, 0, 0] });
  k.rohr(0.03, 0.03, 5.1, F.messing, TREPPE + 0.92, 2.1, -0.1, { r: [Math.PI / 2 + 0.497, 0, 0], m: 'metall' });
  k.box(27.3, 0.85, 0.03, 0xffffff, 1.35, GALERIE + 0.5, -2.52, { m: 'glas' }).rohr(0.032, 0.032, 27.4, F.messing, 1.35, GALERIE + 0.97, -2.52, { r: [0, 0, Math.PI / 2], m: 'metall' });
  for (let i = 0; i < 12; i++) k.rohr(0.018, 0.018, 0.95, F.messing, -12.3 + i * 2.48, GALERIE + 0.5, -2.52, { m: 'metall' });

  // ---- Glaswände zwischen den Räumen
  const wand = (x, y, z, t, h = 2.3) => { k.box(0.03, h, t, 0xffffff, x, y + h / 2, z, { m: 'glas' }); for (const d of [-t / 2, 0, t / 2]) k.box(0.05, h, 0.05, F.stahl, x, y + h / 2, z + d); k.box(0.06, 0.06, t, F.stahl, x, y + h, z).box(0.06, 0.06, t, F.stahl, x, y + 0.03, z); };
  for (const x of [-9.52, -4.77, -0.02, 4.72, 9.47]) wand(x, GALERIE, -6.8, 4);
  for (const x of [-12.1, -6.7, -1.3, 4.1, 9.5]) wand(x, 0, 0.6, 4.2);

  // ---- Arbeitsplätze
  const teppich = (b, t, f, rand, x, y, z) => k.box(b, 0.03, t, rand, x, y + 0.03, z, { k: 0.01 }).box(b - 0.2, 0.034, t - 0.2, f, x, y + 0.034, z, { k: 0.01 });
  const ton = { plan: 0x8d9aa0, credits: 0x9c8b73, analyse: 0x98a285, upload: 0xc9a765, community: 0xd3b277, shop: 0xb7a48b, skript: 0xb87a5f, studio: 0x9aa386, schnitt: 0x6f8079, pruefung: 0xc4b294, shorts: 0xc49a90 };
  const lampen = {};
  for (const id of FOLGE) {
    const { x, y, z } = PLATZ[id];
    teppich(3.4, 2.6, ton[id], F.leinen, x, y, z - 0.35);
    k.box(2.3, 0.07, 0.95, F.eicheHell, x, y + 0.78, z).box(2.1, 0.05, 0.8, F.nuss, x, y + 0.72, z);
    for (const a of [-1, 1]) for (const b of [-0.36, 0.36]) k.rohr(0.022, 0.016, 0.74, F.messing, x + a * 0.98, y + 0.37, z + b, { m: 'metall' });
    k.box(0.5, 0.09, 0.48, F.leinen, x, y + 0.5, z - 0.98, { k: 0.04 }).box(0.48, 0.5, 0.08, F.leinen, x, y + 0.86, z - 1.24, { k: 0.04, r: [-0.12, 0, 0] }).rohr(0.025, 0.025, 0.4, F.messing, x, y + 0.26, z - 0.98, { m: 'metall' }).rohr(0.26, 0.27, 0.03, F.stahl, x, y + 0.07, z - 0.98);
    k.box(0.5, 0.02, 0.33, 0xbdb7ac, x, y + 0.825, z - 0.12, { m: 'metall', k: 0.008 }).box(0.5, 0.33, 0.018, 0xbdb7ac, x, y + 0.98, z + 0.09, { m: 'metall', r: [0.22, 0, 0], k: 0.008 });
    // Tischlampe aus Messing und Hängeleuchte
    k.rohr(0.09, 0.1, 0.025, F.messing, x - 0.92, y + 0.83, z - 0.15, { m: 'metall' }).rohr(0.012, 0.012, 0.42, F.messing, x - 0.92, y + 1.04, z - 0.15, { m: 'metall' }).rohr(0.07, 0.15, 0.15, F.creme, x - 0.92, y + 1.3, z - 0.15, { offen: true });
    const m = new T.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc67a, emissiveIntensity: 0.1 }); lose(new T.SphereGeometry(0.055, 14, 10), m, x - 0.92, y + 1.26, z - 0.15); lampen[id] = m;
  }
  for (const id of FOLGE) { const p = PLATZ[id], y = p.oben ? 6.1 : 0; if (p.oben) k.rohr(0.008, 0.008, 1.0, F.stahl, p.x + 0.4, y + 0.6, p.z + 0.5).geo(new T.SphereGeometry(0.24, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), F.messing, [p.x + 0.4, y - 0.05, p.z + 0.5], { m: 'metall' }).kugel(0.1, 0, p.x + 0.4, y - 0.04, p.z + 0.5, { m: 'lampe' }); }

  // ---- Rollen-Ausstattung. o: oben auf der Galerie an der Fensterbank, u: unten an der Lamellenwand
  { const { x, y } = PLATZ.plan; const t = textur(384, 288, (c, b, h) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, b, h); c.fillStyle = '#a5553a'; c.fillRect(0, 0, b, 50); for (let r = 0; r < 5; r++) for (let s = 0; s < 7; s++) { c.fillStyle = [2, 5, 6].includes(s) ? '#c79a4b' : '#e4dac8'; c.fillRect(20 + s * 50, 66 + r * 42, 42, 34); } });
    k.box(1.9, 1.45, 0.07, F.eiche, x + 0.9, y + 1.35, -8.55, { r: [-0.08, 0, 0] }); bild(szene, 1.76, 1.31, t, x + 0.9, y + 1.36, -8.5).rotation.x = -0.08; for (const d of [0.2, 1.6]) k.rohr(0.02, 0.02, 1.4, F.nuss, x + d, y + 0.65, -8.55);
    k.rohr(0.13, 0.11, 0.2, F.ofen, x + 0.85, y + 0.92, -6.2); for (let i = 0; i < 4; i++) k.rohr(0.012, 0.012, 0.3, [F.messing, F.salbei, F.tinte, F.ofen][i], x + 0.8 + i * 0.035, y + 1.06, -6.2 + (i % 2) * 0.05, { r: [0.1 * (i - 1.5), 0, 0.15 * (i - 1.5)] }); }
  { const { x, y } = PLATZ.credits; k.box(1.15, 1.35, 0.85, 0x39443f, x + 1.35, y + 0.7, -8.35, { k: 0.06 }).box(0.95, 1.12, 0.06, 0x4a5852, x + 1.35, y + 0.7, -7.9).ring(0.16, 0.022, F.messing, x + 1.45, y + 0.75, -7.83, { m: 'metall' }).rohr(0.05, 0.05, 0.06, F.messing, x + 1.45, y + 0.75, -7.84, { r: [Math.PI / 2, 0, 0], m: 'metall' });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j * 2; i++) k.rohr(0.065, 0.065, 0.025, F.messing, x + 0.55 + j * 0.16, y + 0.83 + i * 0.027, -6.05, { m: 'metall' }); [0.18, 0.3, 0.24, 0.4].forEach((h, i) => lose(new T.BoxGeometry(0.12, h, 0.05), glueh('credits', 0x8fbf8a, 1), x - 1.5 + i * 0.17, y + 1.0 + h / 2, -8.75)); }
  { const { x, y } = PLATZ.analyse; const t = textur(384, 256, (c, b, h) => { c.fillStyle = '#26312f'; c.fillRect(0, 0, b, h); c.strokeStyle = '#ffffff22'; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(20, i * 50); c.lineTo(b - 20, i * 50); c.stroke(); } c.lineWidth = 6; c.strokeStyle = '#d9b56a'; c.beginPath(); [200, 170, 182, 130, 140, 90, 60].forEach((v, i) => c.lineTo(24 + i * 56, v)); c.stroke(); c.strokeStyle = '#9db58a'; c.beginPath(); [220, 210, 190, 185, 150, 145, 120].forEach((v, i) => c.lineTo(24 + i * 56, v)); c.stroke(); });
    k.box(2.0, 1.36, 0.07, F.stahl, x + 0.7, y + 1.65, -8.6); const o = bild(szene, 1.88, 1.24, t, x + 0.7, y + 1.65, -8.56, 0.35); plus('analyse', o.material, 0.8); k.rohr(0.03, 0.03, 1, F.stahl, x + 0.7, y + 0.5, -8.6).rohr(0.3, 0.32, 0.04, F.stahl, x + 0.7, y + 0.04, -8.6); }
  { const { x, y } = PLATZ.upload; k.kugel(0.24, 0x7f9aa0, x + 0.8, y + 1.16, -6.15).ring(0.28, 0.013, F.messing, x + 0.8, y + 1.16, -6.15, { m: 'metall', r: [0, 0.5, 0.4] }).rohr(0.02, 0.12, 0.1, F.messing, x + 0.8, y + 0.87, -6.15, { m: 'metall' });
    k.box(1.5, 0.5, 0.1, F.stahl, x + 0.9, y + 1.9, -8.6); const t = textur(300, 100, (c, b, h) => { c.fillStyle = '#5a1f16'; c.fillRect(0, 0, b, h); c.fillStyle = '#fff2dc'; c.font = '600 54px Manrope,sans-serif'; c.textAlign = 'center'; c.fillText('AUF SENDUNG', b / 2, 70, b - 24); }); const o = bild(szene, 1.42, 0.42, t, x + 0.9, y + 1.9, -8.54, 0.12); plus('upload', o.material, 1.8);
    k.box(1.6, 0.8, 0.45, F.eiche, x + 0.9, y + 0.42, -8.5).box(0.74, 0.62, 0.02, F.eicheHell, x + 0.5, y + 0.42, -8.27).box(0.74, 0.62, 0.02, F.eicheHell, x + 1.3, y + 0.42, -8.27); k.rohr(0.012, 0.02, 0.7, F.messing, x + 1.5, y + 1.15, -8.5, { m: 'metall' }).ring(0.12, 0.01, F.messing, x + 1.5, y + 1.5, -8.5, { m: 'metall' }); }
  { const { x, y } = PLATZ.community; [[0.5, 1.75, 0.8, F.creme], [1.35, 1.45, 0.62, 0xd8b36a], [0.75, 1.15, 0.5, F.salbei]].forEach(([d, h, b, f]) => k.box(b, 0.36, 0.09, f, x + d, y + h, -8.6, { k: 0.04 }).geo(new T.ConeGeometry(0.07, 0.14, 4), f, [x + d - b / 4, y + h - 0.22, -8.6], { r: [Math.PI, 0, 0] }).rohr(0.006, 0.006, 5.2 - h, F.stahl, x + d, y + h + (5.2 - h) / 2, -8.6)); k.box(0.16, 0.3, 0.02, F.stahl, x + 0.75, y + 0.97, -6.1, { r: [-0.25, 0.3, 0] }); lose(new T.PlaneGeometry(0.13, 0.26), glueh('community', 0xe8c98a, 1), x + 0.754, y + 0.972, -6.085, [-0.25, 0.3, 0]); }
  { const { x, y } = PLATZ.shop; for (const h of [0.1, 0.75, 1.4]) k.box(2.3, 0.05, 0.42, F.eiche, x + 0.7, y + h, -8.55); for (const d of [-0.42, 1.82]) k.box(0.05, 1.7, 0.42, F.stahl, x + d, y + 0.85, -8.55);
    for (let i = 0; i < 4; i++) k.box(0.4, 0.3, 0.32, i % 2 ? F.sand : F.eicheHell, x - 0.12 + i * 0.53, y + 0.28, -8.5).box(0.06, 0.305, 0.325, F.creme, x - 0.12 + i * 0.53, y + 0.28, -8.5); for (let i = 0; i < 5; i++) k.rohr(0.075, 0.065, 0.17, [F.creme, F.ofen, F.salbei, F.creme, F.tinte][i], x - 0.15 + i * 0.4, y + 0.87, -8.5); k.box(0.07, 0.5, 0.06, F.messing, x + 0.1, y + 1.68, -8.5, { m: 'metall' }).box(0.3, 0.07, 0.06, F.messing, x + 0.1, y + 1.78, -8.5, { m: 'metall' }).box(0.42, 0.42, 0.05, F.tinte, x + 0.8, y + 1.66, -8.5).box(0.4, 0.12, 0.3, F.leinen, x + 1.45, y + 1.49, -8.5);
    k.box(0.4, 0.26, 0.3, F.eicheHell, x + 0.75, y + 0.95, -6.15).box(0.06, 0.265, 0.305, F.ofen, x + 0.75, y + 0.95, -6.15); }
  { const { x } = PLATZ.skript; for (const h of [0.08, 0.7, 1.32, 1.94]) k.box(3.6, 0.05, 0.36, F.nuss, x + 0.1, h, -2.12); for (const d of [-1.7, 0.1, 1.9]) k.box(0.05, 1.9, 0.36, F.nuss, x + d, 1, -2.12); const f = [F.ofen, F.tinte, F.salbei, F.creme, F.messing, 0x6b4a5c, F.sand]; for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) if ((i * 5 + r * 7) % 11 > 1) { const h = 0.34 + ((i * 7 + r) % 5) * 0.035; k.box(0.11, h, 0.25, f[(i * 3 + r) % 7], x - 1.6 + i * 0.147, 0.12 + r * 0.62 + h / 2, -2.08, { k: 0.01, r: [0, 0, (i + r) % 9 === 0 ? 0.13 : 0] }); }
    [F.tinte, F.ofen, F.creme].forEach((c, i) => k.box(0.36, 0.06, 0.26, c, x + 0.8, 0.85 + i * 0.062, 1.4, { r: [0, i * 0.3, 0], k: 0.01 })); }
  { const { x } = PLATZ.studio; const t = textur(384, 288, (c, b, h) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#46607a'); v.addColorStop(0.5, '#d9986a'); v.addColorStop(1, '#f0d3a0'); c.fillStyle = v; c.fillRect(0, 0, b, h); c.fillStyle = '#fff1cf'; c.beginPath(); c.arc(210, 140, 26, 0, 7); c.fill(); for (const [y, f] of [[170, '#7d6a78'], [205, '#5b4a58'], [240, '#3f3442']]) { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (let i = 0; i <= 8; i++) c.lineTo(i * 48, y + Math.sin(i * 1.9 + y) * 16); c.lineTo(b, h); c.fill(); } });
    k.box(1.6, 1.22, 0.06, F.creme, x + 1.2, 1.35, -1.6, { r: [-0.12, -0.15, 0] }); const o = bild(szene, 1.5, 1.12, t, x + 1.195, 1.355, -1.56); o.rotation.set(-0.12, -0.15, 0); for (const d of [-0.5, 0.5]) k.box(0.05, 2.1, 0.05, F.eiche, x + 1.2 + d, 1.0, -1.7, { r: [-0.12, 0, d * -0.2] }); k.box(1.3, 0.05, 0.16, F.eiche, x + 1.2, 0.72, -1.52);
    k.rohr(0.012, 0.012, 0.36, F.messing, x + 0.75, 1.0, 1.35, { m: 'metall' }).kapsel(0.055, 0.1, F.stahl, x + 0.75, 1.24, 1.35).ring(0.09, 0.01, F.messing, x + 0.75, 1.24, 1.35, { m: 'metall' }); lose(new T.SphereGeometry(0.025, 10, 8), glueh('studio', 0xe2492f, 3), x + 0.75, 1.03, 1.38); for (let i = 0; i < 6; i++) k.box(0.42, 0.5, 0.06, i % 2 ? 0x8f8371 : 0xa3967f, x - 1.5 + (i % 3) * 0.44, 0.9 + (i / 3 | 0) * 0.54, -2.34); }
  { const { x } = PLATZ.schnitt; const t = textur(512, 256, (c, b, h) => { c.fillStyle = '#1f2624'; c.fillRect(0, 0, b, h); c.fillStyle = '#8c6b4c'; c.fillRect(150, 14, 212, 118); c.fillStyle = '#d9a877'; c.beginPath(); c.arc(256, 74, 30, 0, 7); c.fill(); [['#d9b56a', 150], ['#9db58a', 180], ['#c98f86', 210]].forEach(([f, y], r) => { c.fillStyle = f; for (let i = 0, p = 16; p < b - 60; i++) { const w = 40 + ((i * 37 + r * 23) % 60); c.fillRect(p, y, Math.min(w, b - 20 - p), 22); p += w + 6; } }); c.fillStyle = '#fff'; c.fillRect(250, 142, 3, 100); });
    k.box(2.4, 1.24, 0.07, F.stahl, x + 0.7, 1.5, -2.2); const o = bild(szene, 2.3, 1.15, t, x + 0.7, 1.5, -2.15, 0.35); plus('schnitt', o.material, 0.95); k.box(0.24, 0.42, 0.26, F.nuss, x - 1.0, 1.05, -2.1).rohr(0.075, 0.075, 0.02, F.stahl, x - 1.0, 1.0, -1.96, { r: [Math.PI / 2, 0, 0] }).box(0.6, 0.84, 0.4, F.eiche, x - 1.0, 0.42, -2.12); k.box(0.42, 0.04, 0.26, F.stahl, x + 0.75, 0.84, 1.35); for (let i = 0; i < 4; i++) k.rohr(0.025, 0.025, 0.04, F.messing, x + 0.62 + i * 0.09, 0.875, 1.35, { m: 'metall' }); }
  { const { x } = PLATZ.pruefung; lose(new T.BoxGeometry(0.6, 0.03, 0.4), glueh('pruefung', 0xfff3dc, 1.2), x + 0.72, 0.835, 1.4); for (let i = 0; i < 3; i++) k.box(0.14, 0.01, 0.28, [F.ofen, F.salbei, F.tinte][i], x + 0.54 + i * 0.18, 0.858, 1.4); k.ring(0.085, 0.013, F.messing, x - 0.45, 0.835, 1.55, { r: [Math.PI / 2, 0, 0], m: 'metall' }).box(0.03, 0.025, 0.16, F.nuss, x - 0.45, 0.835, 1.72);
    k.box(1.5, 1.2, 0.06, F.eiche, x + 0.8, 1.45, -2.25); for (let i = 0; i < 6; i++) k.box(0.38, 0.4, 0.02, [F.creme, 0xc98f86, F.sand, 0x9db0ae, F.creme, 0xd8b36a][i], x + 0.33 + (i % 3) * 0.47, 1.72 - (i / 3 | 0) * 0.52, -2.2, { r: [0, 0, (i % 3 - 1) * 0.04] }); }
  { const { x } = PLATZ.shorts; k.box(0.78, 1.38, 0.07, F.stahl, x + 1.0, 1.45, -1.7, { k: 0.06 }); const t = textur(180, 320, (c, b, h) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#c98f86'); v.addColorStop(1, '#6b4a5c'); c.fillStyle = v; c.fillRect(0, 0, b, h); c.fillStyle = '#fff8ea'; c.beginPath(); c.moveTo(70, 125); c.lineTo(70, 195); c.lineTo(125, 160); c.fill(); c.fillRect(20, 270, 110, 10); c.fillRect(20, 288, 70, 10); }); const o = bild(szene, 0.7, 1.28, t, x + 1.0, 1.45, -1.66, 0.35); plus('shorts', o.material, 0.9); for (const a of [-0.35, 0, 0.35]) k.rohr(0.015, 0.015, 0.85, F.stahl, x + 1.0 + a * 0.5, 0.4, -1.75 + (a ? 0.1 : -0.15), { r: [a ? 0.15 : -0.15, 0, a * 0.6] });
    k.rohr(0.014, 0.014, 1.5, F.stahl, x - 1.1, 0.75, -1.5); lose(new T.TorusGeometry(0.3, 0.035, 10, 36), glueh('shorts', 0xfff0d8, 2), x - 1.1, 1.75, -1.5); }

  // ---- Lounge, Bar, langer Tisch
  teppich(7.2, 3.7, 0xd9cdb8, F.ofen, -7.8, 0, 7.0);
  k.box(4.0, 0.3, 1.0, F.salbei, -7.5, 0.33, 6.25, { k: 0.1 }).box(4.0, 0.6, 0.28, F.salbei, -7.5, 0.65, 5.75, { k: 0.12 }); for (const d of [-1.95, 1.95]) k.box(0.3, 0.5, 1.05, F.salbei, -7.5 + d, 0.5, 6.25, { k: 0.12 }); for (const [d, f] of [[-1.35, F.leinen], [1.35, F.ofen]]) k.box(0.45, 0.42, 0.14, f, -7.5 + d, 0.68, 5.98, { k: 0.07, r: [-0.25, 0, d * 0.08] });
  k.rohr(0.72, 0.72, 0.06, F.nuss, -7.5, 0.42, 7.75, { n: 40 }).rohr(0.05, 0.05, 0.36, F.messing, -7.5, 0.2, 7.75, { m: 'metall' }).rohr(0.35, 0.38, 0.03, F.messing, -7.5, 0.06, 7.75, { m: 'metall' }).box(0.4, 0.04, 0.3, F.creme, -7.65, 0.47, 7.7, { r: [0, 0.3, 0] }).box(0.34, 0.04, 0.26, F.tinte, -7.65, 0.51, 7.7, { r: [0, 0.1, 0] }).rohr(0.05, 0.04, 0.09, F.creme, -7.15, 0.49, 7.95);
  const sessel = (x, z, r, f) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r; szene.add(g); const s = new Kit(); s.box(0.85, 0.24, 0.8, f, 0, 0.36, 0, { k: 0.09 }).box(0.85, 0.62, 0.2, f, 0, 0.72, -0.36, { k: 0.09, r: [-0.12, 0, 0] }); for (const d of [-0.42, 0.42]) s.box(0.14, 0.36, 0.78, f, d, 0.5, 0, { k: 0.06 }).rohr(0.02, 0.014, 0.24, F.messing, d * 0.8, 0.12, 0.3, { m: 'metall' }).rohr(0.02, 0.014, 0.24, F.messing, d * 0.8, 0.12, -0.3, { m: 'metall' }); s.an(g); }; sessel(-11.1, 7.55, 1.45, F.ofen);
  k.box(3.6, 0.09, 1.15, F.eiche, 2.4, 0.92, 7.4).box(0.12, 0.9, 0.9, F.stahl, 0.95, 0.46, 7.4).box(0.12, 0.9, 0.9, F.stahl, 3.85, 0.46, 7.4); for (const x of [1.2, 2.4, 3.6]) k.rohr(0.19, 0.19, 0.06, F.nuss, x, 0.66, 8.4).rohr(0.02, 0.02, 0.62, F.messing, x, 0.34, 8.4, { m: 'metall' }).rohr(0.17, 0.18, 0.02, F.messing, x, 0.05, 8.4, { m: 'metall' }); k.rohr(0.09, 0.13, 0.3, F.ofen, 2.4, 1.1, 7.4); for (let i = 0; i < 7; i++) k.rohr(0.006, 0.006, 0.5, F.salbei, 2.4 + Math.cos(i * 0.9) * 0.1, 1.42, 7.4 + Math.sin(i * 0.9) * 0.1, { r: [Math.sin(i * 0.9) * 0.3, 0, -Math.cos(i * 0.9) * 0.3] }).kugel(0.05, i % 2 ? F.creme : 0xc98f86, 2.4 + Math.cos(i * 0.9) * 0.17, 1.67, 7.4 + Math.sin(i * 0.9) * 0.17); k.rohr(0.16, 0.12, 0.08, F.creme, 1.4, 1.0, 7.3); for (let i = 0; i < 3; i++) k.kugel(0.065, [0xb5452f, 0xc7a04a, 0xb5452f][i], 1.36 + i * 0.06, 1.07, 7.28 + (i % 2) * 0.08);
  k.box(4.6, 1.02, 0.7, F.nuss, 11, 0.51, 7.3).box(4.8, 0.07, 0.9, F.creme, 11, 1.06, 7.3); for (let i = 0; i < 22; i++) k.box(0.1, 0.92, 0.04, F.eiche, 8.8 + i * 0.21, 0.5, 7.67); k.box(0.62, 0.42, 0.42, F.stahl, 12.2, 1.3, 7.2).box(0.64, 0.05, 0.44, F.messing, 12.2, 1.53, 7.2, { m: 'metall' }).rohr(0.025, 0.025, 0.1, F.messing, 12.2, 1.2, 7.44, { m: 'metall' }); for (let i = 0; i < 5; i++) k.rohr(0.045, 0.035, 0.08, F.creme, 9.4 + i * 0.13, 1.13, 7.2 + (i % 2) * 0.12); k.rohr(0.2, 0.2, 0.02, F.eiche, 10.7, 1.1, 7.3).geo(new T.SphereGeometry(0.18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff, [10.7, 1.11, 7.3], { m: 'glas' }).kugel(0.09, 0xc58a4e, 10.66, 1.14, 7.3, { s: [1.2, 0.6, 1] });
  // Bogenlampe an der Lounge
  k.rohr(0.24, 0.26, 0.05, F.stahl, -4.4, 0.05, 8.3).ring(1.5, 0.02, F.messing, -5.9, 1.4, 8.3, { bogen: Math.PI, m: 'metall' }).rohr(0.02, 0.02, 1.4, F.messing, -4.4, 0.7, 8.3, { m: 'metall' }).geo(new T.SphereGeometry(0.28, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), F.messing, [-7.4, 1.3, 8.3], { m: 'metall' }).kugel(0.12, 0, -7.4, 1.32, 8.3, { m: 'lampe' });

  // ---- Pflanzen
  const pflanze = (x, y, z, s, art = 0) => { k.rohr(0.24 * s, 0.17 * s, 0.42 * s, [F.creme, F.ofen, F.stahl][art % 3], x, y + 0.22 * s, z); const n = art % 2 ? 11 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, h = (0.75 + (i / n) * 0.95) * s, r = (0.36 - (i / n) * 0.18) * s, f = [0x55704a, 0x6b8559, 0x466343][i % 3]; k.geo(new T.SphereGeometry(0.2 * s, 9, 7), f, [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], { s: art % 2 ? [0.35, 1.5, 0.12] : [1, 0.22, 0.65], r: [Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.6 + (art % 2 ? 0 : 0.45)] }); } k.rohr(0.02 * s, 0.03 * s, 1.0 * s, 0x5b4632, x, y + 0.8 * s, z); };
  pflanze(-14.2, 0, 4.6, 1.5, 1); pflanze(-4.2, 0, 5.4, 1, 0); pflanze(14.2, 0, 4.9, 1.45, 1); pflanze(6.0, 0, 8.3, 1.1, 2); pflanze(-14.1, GALERIE, -8.4, 1.15, 0); pflanze(-0.75, GALERIE, -8.3, 0.8, 1); pflanze(5.3, GALERIE, -8.3, 0.85, 2); pflanze(14.3, GALERIE, -5, 1, 1); pflanze(-2.0, 0, -1.7, 0.95, 1); pflanze(4.8, 0, -1.75, 0.9, 2);
  // Jahreszeit: Christbaum im Dezember bis Dreikönig
  const d = new Date(), advent = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
  if (advent) { const x = -13.4, z = 7.9; k.rohr(0.28, 0.24, 0.35, F.ofen, x, 0.18, z).rohr(0.07, 0.09, 0.4, F.nuss, x, 0.45, z); for (let i = 0; i < 5; i++) k.geo(new T.ConeGeometry(0.98 - i * 0.18, 0.85, 14), i % 2 ? 0x3f5c43 : 0x486a4c, [x, 0.95 + i * 0.44, z]); for (let i = 0; i < 34; i++) { const h = i / 34, a = i * 2.4, r = 0.92 * (1 - h) + 0.09, y = 0.66 + h * 2.2; if (i % 3) k.kugel(0.03, 0, x + Math.cos(a) * r, y, z + Math.sin(a) * r, { m: 'lampe' }); else k.kugel(0.065, i % 2 ? F.messing : 0xa8412c, x + Math.cos(a) * r, y, z + Math.sin(a) * r, { m: 'metall' }); } k.geo(new T.OctahedronGeometry(0.15), 0, [x, 3.2, z], { m: 'lampe' }); for (let i = 0; i < 3; i++) k.box(0.34, 0.26, 0.3, [F.creme, F.ofen, F.salbei][i], x + 0.7 + (i % 2) * 0.3, 0.14, z - 0.35 + i * 0.36).box(0.05, 0.265, 0.305, F.messing, x + 0.7 + (i % 2) * 0.3, 0.14, z - 0.35 + i * 0.36, { m: 'metall' }); }
  k.an(szene);

  // ---- Aussicht: Alpen, Farben nach Tageszeit
  function aussicht(l) {
    const c = himmel.userData.x, b = 2048, h = 512, v = c.createLinearGradient(0, 0, 0, h * 0.8); l.himmel.forEach((f, i) => v.addColorStop(i / (l.himmel.length - 1), f)); c.fillStyle = v; c.fillRect(0, 0, b, h);
    if (l.nacht) { c.fillStyle = '#fff'; for (let i = 0; i < 150; i++) { c.globalAlpha = 0.25 + (i % 5) * 0.13; c.fillRect((i * 379) % b, (i * 83) % 230, 2.2, 2.2); } c.globalAlpha = 1; }
    l.berge.forEach((f, r) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); const y0 = 205 + r * 78; for (let x = 0; x <= b; x += 8) { const t = x * (0.006 + r * 0.0016) + r * 9; c.lineTo(x, y0 - Math.abs(Math.sin(t)) * (95 - r * 26) - Math.abs(Math.sin(t * 2.7 + 1)) * (34 - r * 8) - Math.sin(t * 9) * 4); } c.lineTo(b, h); c.fill(); });
    if (l.nacht) { c.fillStyle = '#ffd48a'; for (let i = 0; i < 130; i++) c.fillRect((i * 211) % b, 405 + (i * 47) % 100, 4, 3); }
    himmel.needsUpdate = true;
  }
  return { lampen, extra, aussicht };
}
