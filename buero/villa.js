// Das Haus: Böden, Mauern mit Täfelung und Vorhängen, Decken, Hof mit Brunnen, Treppen, Galerie, Uhr. Einrichtung: zimmer.js, draussen: garten.js.
import { baueBrunnen } from './brunnen.js';
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Kit, FARBE as F, ART, mattes, textur, flicken, streifen } from './bauteile.js';
import { baueDach } from './dach.js';
import { BLATT, krone as laubkrone, hecke as laubhecke, bluete as blute } from './laub.js';
import { MAUERN, RAUM, FREI, OG, TIEF, AX, GX, HX, HZ, GZ, HOF, VZ, BZ, STIEGE, hoehe, raumBei } from './grundriss.js';
// Einmal anlegen: Ein neuer Formatierer kostet auf dem Handy fast eine Millisekunde
const UHRZEIT = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const P2 = Math.PI / 2, DICK = 0.22;
export const WAND = 3.1;
/** So weit nach vorn reichen die Galerien im Obergeschoss. */
const VORN = VZ - 0.5;
const GM = (GX + HX) / 2, GB = GX - HX, HM = (GZ + HOF) / 2, SEITE = (AX + GX) / 2;   // Mitte und Breite der Gänge, Mitte der Seitenflügel
/** Raumhöhe: unter dem Obergeschoss höher. */
export const lichte = id => !RAUM[id].e ? OG - 0.32 : WAND;
/** Kleid der Zimmer: Wand, Täfelung, Rahmen der Felder, Vorhang. */
const KLEID = {
  skript: [0x3f574b, F.nuss, 0x6b4128, 0x7a5a34], studio: [0xddd3c2, 0xeee6d8, 0xcdbfa8, 0x7d8a78], schnitt: [0x4a3039, F.nuss, 0x6b4128, 0x5f2529], pruefung: [0xaeb7a8, 0xe9e2d3, 0xc4b69c, 0xd9ccb4],
  credits: [0x32444f, F.nuss, 0x6b4128, 0x8a6a3c], salon: [0xd8ccb8, 0xefe7d9, F.messing, 0x8a6f52], shop: [0xd3c6b0, 0x5d6f5d, 0x7c8d7a, 0xb9a583], shorts: [0xcfb0a4, 0xefe6da, 0xd3bfae, 0xb98d80],
  kueche: [0xdfd7c8, 0x39514a, 0x587068, null], plan: [0x3a4d62, F.nuss, 0x6b4128, 0x8f7a56], chef: [0x5a302c, F.nuss, 0x6b4128, 0x39463c], analyse: [0x2b3750, 0x222c41, F.messing, 0x3d4a69],
  upload: [0x8a5d45, F.nuss, 0x6b4128, 0xcab48c], community: [0xb9c1b3, 0x5d6f5d, 0x7c8d7a, 0xe0d3ba],
  uhren: [0x2f4a45, F.nuss, 0x6b4128, 0x9a7a44], ...Object.fromEntries(FREI.map(id => [id, [0xddd6c8, 0xece5d8, 0xd6ccb9, 0xd9cfbd]])),
};
const zufall = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// Fischgrät aus Nussbaum: jedes Stäbchen eigen getönt, mit Maserung und feiner Fuge
const holz = textur(1024, 1024, (c, b, h) => {
  const z = zufall(7); c.fillStyle = '#4a3220'; c.fillRect(0, 0, b, h);
  for (let sp = 0; sp < 8; sp++) for (let i = -4; i < 30; i++) { c.save(); c.translate(sp * 128 + 64, i * 40); c.transform(1, sp % 2 ? 0.75 : -0.75, 0, 1, 0, 0); const v = z(); c.fillStyle = `hsl(${27 + v * 6} ${26 + v * 8}% ${32 + v * 10}%)`; c.fillRect(-63, -19, 126, 38); for (let j = 0; j < 7; j++) { c.strokeStyle = j % 2 ? 'rgb(60 32 12 / .20)' : 'rgb(230 190 140 / .12)'; c.lineWidth = 0.6 + z(); c.beginPath(); const y = -18 + z() * 36; c.moveTo(-63, y); c.bezierCurveTo(-20, y + z() * 5 - 2.5, 20, y + z() * 5 - 2.5, 63, y + z() * 3 - 1.5); c.stroke(); } c.restore(); }
});
const adern = (c, z, x, y, g, f, n) => { c.save(); c.beginPath(); c.rect(x, y, g, g); c.clip(); for (let i = 0; i < n; i++) { c.strokeStyle = f; c.lineWidth = 0.5 + z() * 1.8; c.beginPath(); let a = x + z() * g, b = y - 5; c.moveTo(a, b); while (b < y + g) { a += (z() - 0.35) * 26; b += 8 + z() * 16; c.lineTo(a, b); } c.stroke(); } c.restore(); };
// Marmor: helle Platten, dunkle Einleger an den Ecken
const marmor = textur(1024, 1024, (c, b) => {
  const z = zufall(31), n = 8, g = b / n; c.fillStyle = '#b3a68f'; c.fillRect(0, 0, b, b);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = z(); c.fillStyle = `hsl(${36 + v * 6} ${24 + v * 8}% ${79 + v * 6}%)`; c.fillRect(i * g + 1.5, j * g + 1.5, g - 3, g - 3); adern(c, z, i * g + 2, j * g + 2, g - 4, 'rgb(125 105 80 / .20)', 3); }
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { c.save(); c.translate(i * g, j * g); c.rotate(Math.PI / 4); c.fillStyle = '#a98a52'; c.fillRect(-15, -15, 30, 30); c.fillStyle = '#2f3d38'; c.fillRect(-13, -13, 26, 26); c.restore(); }
});
// Schachbrett aus weissem und dunklem Marmor
const schach = textur(1024, 1024, (c, b) => { const z = zufall(5), n = 8, g = b / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = z(), d = (i + j) % 2; c.fillStyle = d ? `hsl(160 9% ${20 + v * 4}%)` : `hsl(38 26% ${84 + v * 5}%)`; c.fillRect(i * g, j * g, g, g); adern(c, z, i * g, j * g, g, d ? 'rgb(220 215 200 / .22)' : 'rgb(120 105 85 / .22)', 3); c.strokeStyle = 'rgb(60 50 40 / .5)'; c.lineWidth = 1.5; c.strokeRect(i * g, j * g, g, g); } });
for (const x of [holz, marmor, schach]) x.wrapS = x.wrapT = T.RepeatWrapping;

function boeden(eltern, teile, map, mass, roughness = 0.38) {
  const l = teile.map(([x1, z1, x2, z2, y]) => { const g = new T.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-P2).translate((x1 + x2) / 2, y, (z1 + z2) / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / mass, p.getZ(i) / mass); return g; });
  const o = new T.Mesh(mergeGeometries(l), new T.MeshStandardMaterial({ map, roughness, envMapIntensity: 0.8, color: map === marmor ? 0xd6c6aa : 0xffffff })); o.receiveShadow = true; eltern.add(o);
}
/** Mauerstück als Platte mit ausgeschnittenen Bögen, liegt auf der x-Achse ab 0. */
function platte(lang, hoch, offen, dick = DICK) {
  const s = new T.Shape(); s.moveTo(0, 0);
  // Türen und Arkaden sind unten offen, Fenster sind Löcher in der Platte
  for (const [m, b, , scheitel] of offen.filter(o => !o[2]).sort((a, c) => a[0] - c[0])) { const r = b / 2, y = scheitel - r; s.lineTo(m - r, 0); s.lineTo(m - r, y); s.absarc(m, y, r, Math.PI, 0, true); s.lineTo(m + r, 0); }
  s.lineTo(lang, 0); s.lineTo(lang, hoch); s.lineTo(0, hoch); s.lineTo(0, 0);
  for (const [m, b, unten, scheitel] of offen.filter(o => o[2])) { const r = b / 2, h = new T.Path(), y = scheitel - r; h.moveTo(m - r, unten); h.lineTo(m + r, unten); h.lineTo(m + r, y); h.absarc(m, y, r, 0, Math.PI, false); h.lineTo(m - r, unten); s.holes.push(h); }
  return new T.ExtrudeGeometry(s, { depth: dick, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -dick / 2);
}
const quer = (x1, z1, x2) => x1 === x2 ? -P2 : 0;

/** Ganze Strecke ohne die Türen: [[von, bis], …] */
const ohneTuer = (lang, loch, rand) => { const l = []; let von = 0; for (const [m, b, u] of [...loch, [lang + 9, 18, 0]].sort((a, b2) => a[0] - b2[0])) { if (u) continue; const bis = m - b / 2 - rand; if (Math.min(bis, lang) - von > 0.06) l.push([von, Math.min(bis, lang)]); von = m + b / 2 + rand; } return l; };
/** Vorhang: eine gefaltete Stoffbahn, oben gerafft gehalten, in der Mitte gebunden. */
const vorhang = (w, f, x, y, hoch, zz, s) => w.geo(flicken(16, 5, (u, v) => { const h = v * hoch, taille = 1 - 0.45 * Math.exp(-(((h - 1.05) / 0.42) ** 2)); return [(u - (s > 0 ? 0 : 1)) * 0.42 * taille, h, Math.sin(u * 28) * 0.028 + 0.05]; }), f, [x, y, zz], { r: [0, zz < 0 ? Math.PI : 0, 0], a: ART.stoff });
const olive = (k, x, y, z, s) => { k.rohr(0.36 * s, 0.27 * s, 0.6 * s, F.stein, x, y + 0.3 * s, z).ring(0.35 * s, 0.035 * s, F.stein, x, y + 0.58 * s, z, { r: [P2, 0, 0] }).rohr(0.31 * s, 0.31 * s, 0.02, 0x3a2a1e, x, y + 0.61 * s, z).rohr(0.035 * s, 0.06 * s, 0.9 * s, 0x6d5a47, x, y + 1.0 * s, z, { r: [0, 0, 0.08] }); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = (i ? 0.32 : 0) * s; laubkrone(k, [0x7d8a62, 0x8a9670, 0x6c7a54][i % 3], x + Math.cos(a) * r, y + (1.6 + (i % 4) * 0.15) * s, z + Math.sin(a) * r, [0.27 * s, 0.22 * s, 0.27 * s], { art: BLATT.olive, gross: 0.24, dicht: 60 }); } };

export function baueVilla(szene, st) {
  const eg = new T.Group(), og = new T.Group(), treppe = new T.Group(); szene.add(eg, og, treppe);
  const schnee = st.jahreszeit === 'winter';
  // ---- Böden
  const feld = id => { const r = RAUM[id], q = Math.abs(Math.sin(r.d)) > 0.5, b = (q ? TIEF : r.w) / 2, t = (q ? r.w : TIEF) / 2; return [r.x - b, r.z - t, r.x + b, r.z + t, hoehe(r.e) + 0.012]; };
  const ids = Object.keys(RAUM), stein = ['kueche', 'shop'];
  boeden(eg, ids.filter(i => !RAUM[i].e && !stein.includes(i)).map(feld), holz, 3.4); boeden(eg, ids.filter(i => stein.includes(i)).map(feld), schach, 4.8, 0.25); boeden(eg, [[-GX, GZ, GX, VZ, 0.011]], marmor, 6.4, 0.3);
  boeden(og, ids.filter(i => RAUM[i].e).map(feld), holz, 3.4); boeden(og, [[-GX, GZ, GX, HOF, OG + 0.011], [HX, HOF, GX, VORN, OG + 0.011], [-GX, HOF, -HX, VORN, OG + 0.011]], marmor, 6.4, 0.3);
  const k = new Kit(), o = new Kit();
  k.geo(new T.BoxGeometry(2 * AX + 0.5, 0.3, VZ - HZ + 0.5, 18, 1, 13), F.stein, [0, -0.15, (HZ + VZ) / 2]);   // in Felder geteilt: riesige Dreiecke verdecken sonst bei naher Kamera den Boden
  o.box(2 * AX + 0.2, 0.3, TIEF + 0.1, F.kalk, 0, OG - 0.16, (HZ + GZ) / 2, { k: 0.02 }).box(2 * GX, 0.3, GB + 0.06, F.kalk, 0, OG - 0.16, HM, { k: 0.02 });
  for (const s of [-1, 1]) o.box(TIEF + 0.2, 0.3, VZ - GZ, F.kalk, s * SEITE, OG - 0.16, (VZ + GZ) / 2, { k: 0.02 }).box(GB + 0.06, 0.3, VORN - HOF, F.kalk, s * GM, OG - 0.16, (VORN + HOF) / 2, { k: 0.02 }).box(0.1, 0.09, VORN - HOF, F.stein, s * (HX - 0.04), OG - 0.06, (VORN + HOF) / 2, { k: 0.02 });
  for (const s of [-1, 1]) for (let i = 0; i < 29; i++) o.box(GB - 0.1, 0.15, 0.13, F.nuss, s * GM, OG - 0.38, HOF + 0.5 + i * 0.55, { k: 0.005 });
  for (let i = 0; i < 38; i++) o.box(0.13, 0.15, GB - 0.1, F.nuss, -10.17 + i * 0.55, OG - 0.38, HM, { k: 0.005 });                      // Holzbalken unter der Galerie
  o.box(2 * HX + 0.1, 0.09, 0.1, F.stein, 0, OG - 0.06, HOF + 0.04, { k: 0.02 });

  // ---- Mauern: jede für sich. Von aussen verschwindet die vorderste, im Zimmer stehen alle. Der Sockel bleibt immer.
  const mauern = [];
  /** Wie weit ein Mauerstück über sein Ende hinausgeht: gar nicht, wo die Mauer gerade weiterläuft, sonst bis ins Innere der Querwand. So liegt nie Fläche auf Fläche, sonst flackert es. */
  const ueber = (e, x, z, quer, selbst) => MAUERN.some(m => m !== selbst && m[0] === e && (m[1] === m[3]) === quer && (m[1] === x && m[2] === z || m[3] === x && m[4] === z)) ? 0 : DICK * 0.42;
  for (const stueck of MAUERN) { const [e, x1, z1, x2, z2, offen] = stueck;
    const w = new Kit(), dr = quer(x1, z1, x2), lang = dr ? z2 - z1 : x2 - x1, ab = dr ? z1 : x1, y = hoehe(e), h = e ? WAND : OG - 0.3, deckel = h === WAND, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    w.lage = new T.Matrix4().makeRotationY(dr).setPosition(x1, y, z1);
    const loch = offen.map(([m, b, art]) => [m - ab, b, art === 't' ? 0 : 0.88, art === 't' ? 2.5 : 2.45]);
    const zimmer = { 1: null, [-1]: null }; for (const s of [-1, 1]) zimmer[s] = raumBei(mx + (dr ? -s * 0.7 : 0), mz + (dr ? 0 : s * 0.7), e);
    const aussen = dr ? Math.abs(x1) === AX : z1 === HZ || z1 === VZ, farbe = s => zimmer[s] ? KLEID[zimmer[s]][0] : aussen ? F.ocker : F.hof, putzart = v => zimmer[v.z > 0 ? 1 : -1] ? ART.putz : ART.fassade;
    const ua = ueber(e, x1, z1, x1 === x2, stueck), ub = ueber(e, x2, z2, x1 === x2, stueck); w.geo(platte(lang + ua + ub, h, loch.map(([m, ...r]) => [m + ua, ...r])), v => farbe(v.z > 0 ? 1 : -1), [-ua, 0, 0], { a: putzart });
    if (deckel) w.box(lang + 0.3, 0.07, 0.3, F.stein, lang / 2, h + 0.01, 0, { k: 0.02 });
    // Fassade: Sockel, Gesims und Eckquader aus Stein
    const fass = [-1, 1].find(s => !zimmer[s]); if (fass && (dr ? Math.abs(x1) === AX : z1 === HZ || z1 === VZ)) {
      const d = t => fass * (DICK / 2 + t); w.box(lang + 0.2, 0.2, 0.16, F.serena, lang / 2, h - 0.2, d(0.06), { k: 0.03 }).box(lang + 0.12, 0.07, 0.1, F.serena, lang / 2, h - 0.36, d(0.03), { k: 0.02 });
      if (e) w.box(lang + 0.16, 0.36, 0.12, F.serena, lang / 2, -0.14, d(0.04), { k: 0.03 }).box(lang + 0.18, 0.08, 0.18, F.serena, lang / 2, 0.06, d(0.06), { k: 0.02 }); else w.box(lang + 0.14, 0.46, 0.09, F.serena, lang / 2, 0.23, d(0.03), { k: 0.02 }).box(lang + 0.16, 0.07, 0.13, F.serena, lang / 2, 0.48, d(0.045), { k: 0.02 });
      for (const [q, r] of [[0, 1], [lang, -1]]) { const ax = dr ? x1 : x1 + q, az = dr ? z1 + q : z1; if (Math.abs(ax) !== AX || ![HZ, VZ].includes(az)) { if (r > 0 && Math.abs(ax) !== GX) w.box(0.44, h - 0.3, 0.07, F.ocker, q, h / 2 - 0.05, d(0.02), { k: 0.015 }); continue; } for (let i = 0, y0 = e ? 0.28 : 0.68; y0 + i * 0.3 < h - 0.5; i++) { const b = i % 2 ? 0.3 : 0.5; w.box(b, 0.28, 0.05, F.serena, q + r * (b / 2 - 0.14), y0 + i * 0.3, d(0.015), { k: 0.015 }); } }
    }
    for (const s of [-1, 1]) {
      const id = zimmer[s], zz = s * DICK / 2, d = t => zz + s * t; if (!id) { for (const [a, b] of ohneTuer(lang, loch, 0.1)) w.box(b - a, 0.05, 0.03, F.stein, (a + b) / 2, 0.98, d(0.012), { k: 0.005 }); continue; }
      const [, taefel, rahm, stoff] = KLEID[id], hoch = 0.84;
      for (const [a, b] of ohneTuer(lang, loch, 0.1)) {
        const l = b - a, m = (a + b) / 2, n = Math.max(1, Math.round(l / 0.78)), f = l / n; w.box(l, hoch, 0.02, taefel, m, hoch / 2, d(0.01), { k: 0.005 }).box(l, 0.17, 0.045, taefel, m, 0.085, d(0.022), { k: 0.005 }).box(l, 0.055, 0.06, taefel, m, hoch + 0.02, d(0.03), { k: 0.005 }).box(l, 0.016, 0.066, F.messing, m, hoch - 0.02, d(0.03), { k: 0.004 });
        for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * f, b2 = f - 0.17; if (b2 < 0.15) continue; for (const t of [0.25, 0.75]) w.box(b2, 0.022, 0.016, rahm, x, t, d(0.026), { k: 0.004 }); for (const t of [-1, 1]) w.box(0.022, 0.52, 0.016, rahm, x + t * b2 / 2, 0.5, d(0.026), { k: 0.004 }); }
      }
      w.box(lang, 0.05, 0.03, rahm, lang / 2, 2.72, d(0.015), { k: 0.005 }).box(lang, 0.09, 0.12, 0xefe7d9, lang / 2, h - 0.06, d(0.06), { k: 0.005 }).box(lang, 0.05, 0.06, 0xefe7d9, lang / 2, h - 0.13, d(0.03), { k: 0.005 });
      for (const [m, b, u, sch] of loch) if (u) { if (!stoff) continue; w.rohr(0.014, 0.014, b + 0.95, F.messing, m, sch + 0.13, d(0.09), { r: [0, 0, P2] }); for (const q of [-1, 1]) { vorhang(w, stoff, m + q * s * (b / 2 + 0.42) * 1, 0.04, sch + 0.08, d(0.05), -1 * q); w.kugel(0.03, F.messing, m + q * (b / 2 + 0.49), sch + 0.13, d(0.09)).ring(0.1, 0.012, F.messing, m + q * (b / 2 + 0.27), 1.1, d(0.1), { r: [P2, 0, 0], s: [1.1, 0.7, 1] }); } }
    }
    const scheiben = new Kit(); scheiben.lage = w.lage;   // dunkles Glas von aussen, hängt an der Wand und verschwindet mit ihr
    const innenS = zimmer[1] ? 1 : -1, gangS = zimmer[1] ? -1 : 1;
    for (const [m, b, u, sch] of loch) {
      const r = b / 2, by = sch - r, rf0 = u ? F.stein : F.nuss; let rf = rf0; for (const s of [-1, 1]) { rf = u && aussen && !zimmer[s] ? F.serena : rf0; w.ring(r + 0.045, 0.045, rf, m, by, s * 0.115, { bogen: Math.PI }).ring(r + 0.09, 0.016, u ? F.stein : F.messing, m, by, s * 0.125, { bogen: Math.PI }); for (const q of [-1, 1]) w.box(0.1, by - u, 0.06, rf, m + q * (r + 0.045), (by + u) / 2, s * 0.12, { k: 0.01 }); }
      for (const q of [-1, 1]) w.box(0.02, by - u, 0.24, rf, m + q * (r - 0.008), (by + u) / 2, 0, { k: 0.005 });
      if (u) {
        w.box(b + 0.34, 0.06, 0.4, F.stein, m, u - 0.012, 0, { k: 0.015 }).box(0.04, sch - u, 0.05, 0xefe7d9, m, (u + sch) / 2, 0).box(b, 0.04, 0.05, 0xefe7d9, m, by, 0).box(b, 0.03, 0.04, 0xefe7d9, m, u + (by - u) / 2, 0); for (const q of [-1, 1]) w.box(0.04, by - u, 0.05, 0xefe7d9, m + q * (r - 0.03), (by + u) / 2, 0);
        const g = (e ? o : k), alt = g.lage; g.lage = w.lage; g.box(b, sch - u, 0.012, 0, m, (u + sch) / 2, 0, { m: 'glas' }); if (!zimmer[gangS]) scheiben.geo(new T.PlaneGeometry(b, sch - u), 0, [m, (u + sch) / 2, gangS * 0.012], { r: [0, gangS < 0 ? Math.PI : 0, 0], m: 'fenster' }); g.lage = alt;
        if (!zimmer[gangS] && (z1 === HZ || Math.abs(x1) === AX || (z1 === VZ && !dr))) for (const q of [-1, 1]) { const zz = gangS * 0.15; w.box(b * 0.5, by - u, 0.045, F.laden, m + q * (b * 0.78 + 0.08), (by + u) / 2, zz, { k: 0.01 }); for (let i = 0; i < 8; i++) w.box(b * 0.4, 0.025, 0.02, 0x466256, m + q * (b * 0.78 + 0.08), u + 0.12 + i * (by - u - 0.2) / 7, zz + gangS * 0.025, { k: 0.004 }); }
      } else {
        // Türflügel aus Nussbaum, ganz aufgeschlagen an der Gangwand
        w.box(b, 0.025, 0.26, F.messing, m, 0.012, 0, { k: 0.004 });
        for (const q of [-1, 1]) { const x = m + q * (b + 0.1), l = r - 0.03, zz = gangS * 0.16; w.box(l, by + r * 0.55, 0.05, F.nuss, x - q * (b / 2 - r / 2 - 0.02), (by + r * 0.55) / 2 + 0.02, zz, { k: 0.01 }); const xm = x - q * (b / 2 - r / 2 - 0.02); for (const [yy, hh] of [[0.45, 0.6], [1.45, 1.05]]) for (const t of [-1, 1]) { w.box(l - 0.16, 0.024, 0.014, 0x7a4c30, xm, yy + t * hh / 2, zz + gangS * 0.03, { k: 0.004 }).box(0.024, hh, 0.014, 0x7a4c30, xm + t * (l - 0.16) / 2, yy, zz + gangS * 0.03, { k: 0.004 }); } w.kugel(0.03, F.messing, xm + q * (l / 2 - 0.06), 1.03, zz + gangS * 0.06); }
        if (!st.schlicht) for (const q of [-1, 1]) if (m + q * (r + 0.95) > 0.2 && m + q * (r + 0.95) < lang - 0.2) { const x = m + q * (r + 0.95), z = gangS * 0.2; w.box(0.07, 0.2, 0.03, F.messing, x, 1.85, gangS * 0.125, { k: 0.01 }).rohr(0.055, 0.035, 0.16, 0xf6e6c4, x, 2.0, z); }
      }
    }
    const [m] = w.an(e ? og : eg, true, true), mat = m.material = mattes(), sockel = new Kit(); scheiben.an(m, false); sockel.lage = w.lage;
    for (const [a, b] of ohneTuer(lang, loch, 0)) sockel.box(b - a, 0.3, DICK * 0.94, F.stein, (a + b) / 2, 0.15, 0, { k: 0.02 });
    (e ? o : k).teile.matt = [...((e ? o : k).teile.matt || []), ...(sockel.teile.matt || [])];
    mauern.push({ o: m, mat, e, mitte: new T.Vector3(mx, y + 1.3, mz), dr, lang, sicht: 1, ziel: 1 });
  }

  // ---- Decken: nur zu sehen, wenn man im Zimmer steht. Stuck, Kassetten und Kronleuchter
  const decken = {};
  for (const id of ids) {
    const r = RAUM[id], h = lichte(id), b = r.w, t = TIEF, q = new Kit(), g = new T.Group(); q.lage = new T.Matrix4().makeRotationY(r.d).setPosition(r.x, hoehe(r.e), r.z); const holzig = KLEID[id][1] === F.nuss, grund = holzig ? 0xeae3d6 : 0xf3eee4, leiste = holzig ? 0x8a6a4c : 0xe8e0d1;
    q.box(b + 0.1, 0.06, t + 0.1, grund, 0, h + 0.02, 0, { a: ART.putz });
    // Freiliegende Eichenbalken wie im Landhaus: ein Unterzug, darüber viele schmale Balken quer
    if (holzig || id === 'kueche' || id === 'salon') { const n = Math.round(b / 1.05); for (let i = 0; i <= n; i++) q.box(0.15, 0.17, t - 0.02, 0x8a6a4c, -b / 2 + 0.1 + i * (b - 0.2) / n, h - 0.075, 0, { k: 0.018, a: ART.balken }); q.box(b - 0.02, 0.24, 0.24, 0x7c5e42, 0, h - 0.27, 0, { k: 0.026, a: ART.balken }); for (const e of [-1, 1]) q.box(0.2, 0.34, 0.3, F.serena, e * (b / 2 - 0.1), h - 0.55, 0, { k: 0.02 }).box(0.3, 0.09, 0.36, F.serena, e * (b / 2 - 0.15), h - 0.43, 0, { k: 0.015 }); }
    else { for (const [f, d] of [[0.5, 0.05], [0.66, 0.03]]) { for (const s of [-1, 1]) q.box(b - f * 2, 0.03, d, leiste, 0, h - 0.02, s * (t / 2 - f)).box(d, 0.03, t - f * 2, leiste, s * (b / 2 - f), h - 0.02, 0); } q.ring(0.62, 0.035, leiste, 0, h - 0.015, 0, { r: [P2, 0, 0] }).ring(0.42, 0.02, leiste, 0, h - 0.015, 0, { r: [P2, 0, 0] }); }
    const n = 6, y = h - 0.82; q.rohr(0.09, 0.05, 0.05, F.messing, 0, h - 0.03, 0).rohr(0.012, 0.012, 0.72, F.messing, 0, h - 0.4, 0).kugel(0.07, F.messing, 0, y + 0.04, 0).kugel(0.045, F.messing, 0, y - 0.1, 0).ring(0.42, 0.013, F.messing, 0, y, 0, { r: [P2, 0, 0] });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); q.rohr(0.009, 0.009, 0.42, F.messing, c * 0.21, y, s * 0.21, { r: [0, -a, P2] }).rohr(0.03, 0.018, 0.04, F.messing, c * 0.42, y + 0.03, s * 0.42).rohr(0.013, 0.013, 0.09, 0xf6eedd, c * 0.42, y + 0.09, s * 0.42).kugel(0.03, 0, c * 0.42, y + 0.17, s * 0.42, { m: 'lampe', s: [0.8, 1.4, 0.8] }); for (let j = 0; j < 3; j++) q.geo(new T.OctahedronGeometry(0.018), 0xe9f0f0, [c * (0.4 - j * 0.12), y - 0.05 - j * 0.035, s * (0.4 - j * 0.12)], { a: ART.lack }); }
    q.an(g); g.visible = false; (r.e ? og : eg).add(g); decken[id] = g;
  }

  // ---- Arkaden rund um den Hof
  const arkade = (x1, z1, x2, z2, n, hoch, e = 0) => { const w = new Kit(), dr = quer(x1, z1, x2), lang = dr ? z2 - z1 : x2 - x1, f = lang / n; w.lage = new T.Matrix4().makeRotationY(dr).setPosition(x1, 0, z1);
    w.geo(platte(lang, hoch - 1.95, Array.from({ length: n }, (_, i) => [f * (i + 0.5), f - 0.4, 0, Math.min(hoch - 2.12, f / 2 - 0.12)]), 0.3), F.hof, [0, 1.95, 0]);
    for (let i = 0; i < n; i++) w.box(0.16, 0.26, 0.36, F.stein, f * (i + 0.5), 1.95 + Math.min(hoch - 2.12, f / 2 - 0.12) + 0.08, 0, { k: 0.03 });
    for (let i = 0; i <= n; i++) w.rohr(0.115, 0.14, 1.62, F.stein, i * f, 1.05, 0, { n: 16 }).ring(0.135, 0.022, F.stein, i * f, 0.27, 0, { r: [P2, 0, 0] }).ring(0.122, 0.018, F.stein, i * f, 1.8, 0, { r: [P2, 0, 0] }).box(0.4, 0.12, 0.4, F.stein, i * f, 1.92, 0, { k: 0.03 }).box(0.42, 0.22, 0.42, F.stein, i * f, 0.12, 0, { k: 0.03 });
    if (hoch < 3.3) w.box(lang + 0.3, 0.07, 0.46, F.stein, lang / 2, hoch + 0.02, 0, { k: 0.02 });
    const [m] = w.an(eg, true, true), mat = m.material = mattes(); mauern.push({ o: m, mat, e, arkade: 1, mitte: new T.Vector3((x1 + x2) / 2, 1.5, (z1 + z2) / 2), dr, lang, sicht: 1, ziel: 1 }); };
  arkade(-HX, HOF, HX, HOF, 5, OG - 0.3); arkade(-HX, HOF, -HX, 8.8, 5, OG - 0.3); arkade(HX, HOF, HX, 8.8, 5, OG - 0.3);
  // Vorne niedrig mit Portal, damit man in den Hof sieht
  for (const s of [-1, 1]) { k.box(8.6, 0.85, 0.26, F.ocker, s * 6.1, 0.42, VZ, { k: 0.02 }).box(8.7, 0.1, 0.4, F.stein, s * 6.1, 0.88, VZ, { k: 0.03 }).box(0.5, 1.45, 0.5, F.ocker, s * 1.65, 0.72, VZ, { k: 0.02 }).box(0.62, 0.12, 0.62, F.stein, s * 1.65, 1.48, VZ).box(0.6, 0.16, 0.6, F.stein, s * 1.65, 0.08, VZ).kugel(0.2, F.stein, s * 1.65, 1.74, VZ).ring(0.13, 0.025, F.messing, s * 1.65, 1.56, VZ, { r: [P2, 0, 0] }); for (const x of [3.1, 5.2, 7.3, 9.4]) { k.rohr(0.19, 0.13, 0.3, F.terrakotta, s * x, 1.08, VZ).ring(0.19, 0.022, F.terrakotta, s * x, 1.22, VZ, { r: [P2, 0, 0] }); laubkrone(k, 0x4f7034, s * x, 1.4, VZ, [0.24, 0.24, 0.24], { gross: 0.11, dicht: 80 }); } }

  // ---- Freitreppen: Marmorstufen, Läufer mit Messingstangen, schmiedeeisernes Geländer
  const q = new Kit(), TV = STIEGE.oben, TL = STIEGE.bis - STIEGE.oben, SB = STIEGE.b, neig = Math.atan2(OG, TL), schraeg = Math.hypot(OG, TL); for (const s of [-1, 1]) { const x = s * STIEGE.x, n = 22; for (let i = 0; i < n; i++) { const y = OG - (i + 0.5) * OG / n, z = TV + (i + 0.5) * TL / n, d = TL / n; q.box(2 * SB + 0.05, OG / n + 0.02, d + 0.05, F.hof, x, y, z, { k: 0.005 }).box(2 * SB + 0.1, 0.035, d + 0.07, F.stein, x, y + OG / n / 2, z, { k: 0.01 }).box(1.1, 0.012, d + 0.075, 0x5f2529, x, y + OG / n / 2 + 0.024, z, { k: 0.004, a: ART.stoff }).box(1.1, OG / n, 0.012, 0x5f2529, x, y - 0.0, z + d / 2 + 0.035, { k: 0.004, a: ART.stoff }).rohr(0.009, 0.009, 1.18, F.messing, x, y + OG / n / 2 - 0.13, z + d / 2 + 0.05, { r: [0, 0, P2] }); }
    for (const d of [-SB - 0.02, SB + 0.02]) q.box(0.1, 0.32, schraeg + 0.1, F.hof, x + d, OG / 2 - 0.12, TV + TL / 2, { r: [neig, 0, 0], k: 0.02 });
    const gx = x - s * (SB + 0.02); q.rohr(0.03, 0.03, schraeg, F.nuss, gx, OG / 2 + 0.96, TV + TL / 2, { r: [P2 + neig, 0, 0] }).rohr(0.012, 0.012, schraeg, F.messing, gx, OG / 2 + 0.82, TV + TL / 2, { r: [P2 + neig, 0, 0] }); for (let i = 0; i < 24; i++) { const y = OG - (i + 0.5) * OG / 24, z = TV + (i + 0.5) * TL / 24; q.rohr(0.01, 0.01, 0.9, F.stahl, gx, y + 0.46, z); if (i % 3 === 1) q.ring(0.07, 0.008, F.messing, gx, y + 0.5, z, { r: [0, P2, 0] }); }
    q.rohr(0.06, 0.08, 1.15, F.nuss, gx, 0.58, TV + TL + 0.05).kugel(0.09, F.messing, gx, 1.22, TV + TL + 0.05); }
  q.an(treppe);
  const gelaender = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), dr = quer(x1, z1, x2), m = [(x1 + x2) / 2, (z1 + z2) / 2]; o.rohr(0.032, 0.032, l, F.nuss, m[0], OG + 1.02, m[1], { r: dr ? [P2, 0, 0] : [0, 0, P2] }); for (const y of [0.12, 0.9]) o.rohr(0.012, 0.012, l, y < 0.5 ? F.stahl : F.messing, m[0], OG + y, m[1], { r: dr ? [P2, 0, 0] : [0, 0, P2] }); const n = Math.round(l / 0.17); for (let i = 0; i <= n; i++) { const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t; if (i % 12 === 0 || i === n) o.box(0.07, 1.05, 0.07, F.nuss, x, OG + 0.52, z, { k: 0.01 }).kugel(0.05, F.messing, x, OG + 1.1, z); else o.rohr(0.009, 0.009, 0.92, F.stahl, x, OG + 0.54, z, { n: 6 }); if (i % 4 === 2 && i < n) o.ring(0.07, 0.008, F.messing, x, OG + 0.52, z, { r: [0, dr ? P2 : 0, 0] }); } };
  gelaender(-STIEGE.x + SB + 0.08, HOF - 0.04, STIEGE.x - SB - 0.08, HOF - 0.04); for (const s of [-1, 1]) { gelaender(s * (HX + 0.04), HOF, s * (HX + 0.04), VORN - 0.05); gelaender(Math.min(s * (HX + 0.04), s * (GX - 0.1)), VORN - 0.05, Math.max(s * (HX + 0.04), s * (GX - 0.1)), VORN - 0.05); }

  // ---- Gänge: Läufer, Konsolen mit Vasen, Bilder
  /** Läufer aus nebeneinander liegenden Streifen: nichts liegt dicht übereinander, so flackert auch von weitem nichts. */
  const laeufer = (kit, x1, z1, x2, z2, y, f) => streifen(kit, (x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1, y, [[0.05, F.messing], [0.06, f], [0.03, F.messing], [0, f]]);
  laeufer(k, -7.9, HM - 0.6, 7.9, HM + 0.6, 0, 0x39463f); for (const s of [-1, 1]) { laeufer(k, s * GM - 0.6, -5.6, s * GM + 0.6, 8.8, 0, 0x39463f); laeufer(o, s * GM - 0.6, HM + 0.72, s * GM + 0.6, VORN - 0.4, OG, 0x5f2529); } laeufer(o, -10.1, HM - 0.6, 10.1, HM + 0.6, OG, 0x5f2529);
  const konsole = (kit, x, y, z, r, i) => { const alt = kit.lage; kit.lage = new T.Matrix4().makeRotationY(r).setPosition(x, y, z); kit.box(0.95, 0.04, 0.26, F.stein, 0, 0.84, 0.14, { k: 0.01 }).box(0.88, 0.08, 0.22, F.nuss, 0, 0.78, 0.14, { k: 0.01 }); for (const s of [-1, 1]) kit.rohr(0.018, 0.012, 0.76, F.messing, s * 0.4, 0.38, 0.2); kit.geo(new T.LatheGeometry([[0, 0], [0.05, 0], [0.09, 0.1], [0.07, 0.2], [0.03, 0.25], [0.045, 0.29]].map(p => new T.Vector2(...p)), 14), [0x3e5a68, 0xefe7d9, 0x5d6f5d][i % 3], [0, 0.86, 0.14], { a: ART.lack }); for (let j = 0; j < 9; j++) { const a = j * 2.4; kit.rohr(0.004, 0.004, 0.24, 0x5c6f55, Math.cos(a) * 0.05, 1.24, 0.14 + Math.sin(a) * 0.04, { r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], n: 4 }).kugel(0.035, [0xefe3da, 0xd9a99c, 0xb9584a][(i + j) % 3], Math.cos(a) * 0.1, 1.36 + (j % 3) * 0.03, 0.14 + Math.sin(a) * 0.07); }
    kit.box(0.62, 0.78, 0.03, F.messing, 0, 1.95, 0.02, { k: 0.01 }).box(0.54, 0.7, 0.034, 0xd9dcd6, 0, 1.95, 0.022, { a: ART.lack }); kit.lage = alt; };
  for (const [q, y, a] of [[k, 0, 0], [o, OG, 1]]) { konsole(q, -6.7, y, GZ + 0.12, 0, a); konsole(q, 6.7, y, GZ + 0.12, 0, a + 1); konsole(q, 0, y, GZ + 0.12, 0, a + 2); konsole(q, -GX + 0.12, y, -1.6, P2, a + 1); konsole(q, GX - 0.12, y, 4.1, -P2, a); konsole(q, GX - 0.12, y, -2.2, -P2, a + 2); } konsole(o, -GX + 0.12, OG, 4.4, P2, 0);

  // ---- Hof: Brunnen, Olivenbäume, Buchs und Rosen
  const brunnen = baueBrunnen(k, eg);
  for (const [x, z, s] of [[4.3, -2.6, 0.95], [5.3, 6.9, 0.95], [-5.5, 6.7, 1.1], [-4.9, 1.6, 0.9], [4.9, 1.8, 0.9]]) olive(k, x, 0, z, s);
  for (const s of [-1, 1]) for (const v of [-1, 1]) { for (let i = 0; i < 7; i++) { const a = (0.28 + i * 0.165) * P2 * 1.0, x = Math.cos(a) * 3.55 * s, z = BZ + Math.sin(a) * 3.55 * v; laubhecke(k, 0.99, 0.36, 0.34, 0x4a6a30, x, 0.2, z, { dicht: 95, gross: 0.12, r: s * v * (P2 - a) }); if (i % 2) for (let j = 0; j < 4; j++) blute(k, x + Math.cos(j * 2.4 + i) * 0.13, 0.41, z + Math.sin(j * 2.4 + i) * 0.13, 0.06, [0xf4e6dc, 0xc24a40, 0xe3a298][(i + j) % 3]); } }

  // ---- Uhrgiebel über dem Hof: zählt bis zur nächsten Folge
  const gk = new Kit(), GI = HZ - 0.15; gk.geo(new T.ExtrudeGeometry(new T.Shape([[-2.1, 0], [2.1, 0], [2.1, 1.0], [1.5, 1.35], [1.15, 1.95], [0, 2.6], [-1.15, 1.95], [-1.5, 1.35], [-2.1, 1.0]].map(p => new T.Vector2(...p))), { depth: 0.3, bevelEnabled: false }), F.ocker, [0, OG + WAND + 0.05, GI]);
  for (const [x1, y1, x2, y2] of [[2.1, 1, 1.5, 1.35], [1.5, 1.35, 1.15, 1.95], [1.15, 1.95, 0, 2.6]]) for (const s of [-1, 1]) gk.box(Math.hypot(x2 - x1, y2 - y1) + 0.06, 0.09, 0.42, F.stein, s * (x1 + x2) / 2, OG + WAND + 0.07 + (y1 + y2) / 2, GI + 0.15, { r: [0, 0, s * Math.atan2(y2 - y1, x2 - x1) + (s < 0 ? 0 : 0)], k: 0.02 });
  gk.ring(0.62, 0.05, F.messing, 0, OG + WAND + 1.35, GI + 0.31); const [giebel] = gk.an(og, true, true);
  const zeit = textur(512, 640, () => {}), tafel = new T.Mesh(new T.PlaneGeometry(1.6, 2.0), new T.MeshStandardMaterial({ map: zeit, roughness: 0.9, transparent: true, emissive: 0xffffff, emissiveMap: zeit, emissiveIntensity: 0.12 })); tafel.position.set(0, OG + WAND + 1.0, GI + 0.315); og.add(tafel);
  let schonUhr = '';
  function uhr(jetzt, ziel) {
    const [h, m] = UHRZEIT.format(jetzt).split(':').map(Number), rest = ziel ? Math.max(0, ziel - jetzt) / 6e4 : 0, st1 = Math.floor(rest / 60), text = !ziel ? 'Serie pausiert' : rest < 1 ? 'gleich' : st1 >= 24 ? `in ${Math.floor(st1 / 24)} T ${st1 % 24} Std` : st1 ? `in ${st1} Std ${Math.floor(rest % 60)} Min` : `in ${Math.floor(rest)} Min`, s = `${h}:${m} ${text}`;
    if (s === schonUhr) return false; schonUhr = s; const c = zeit.userData.x; c.clearRect(0, 0, 512, 640); c.fillStyle = '#fbf4e4'; c.beginPath(); c.arc(256, 208, 190, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#2b241f'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { c.save(); c.translate(256, 208); c.rotate(i * Math.PI / 6); c.fillRect(-5, -176, i % 3 ? 6 : 11, i % 3 ? 20 : 34); c.restore(); }
    for (const [w, l, d] of [[(h % 12 + m / 60) / 12, 96, 15], [m / 60, 148, 9]]) { c.lineWidth = d; c.beginPath(); c.moveTo(256, 208); c.lineTo(256 + Math.sin(w * 2 * Math.PI) * l, 208 - Math.cos(w * 2 * Math.PI) * l); c.stroke(); }
    c.fillStyle = '#7c3529'; c.beginPath(); c.arc(256, 208, 14, 0, 7); c.fill(); c.fillStyle = '#2f463c'; c.beginPath(); c.roundRect(16, 446, 480, 170, 26); c.fill(); c.fillStyle = '#e9c987'; c.textAlign = 'center'; c.font = '500 44px Manrope,sans-serif'; c.fillText('Nächste Folge', 256, 508, 450); c.fillStyle = '#fff6e4'; c.font = '600 62px Manrope,sans-serif'; c.fillText(text, 256, 582, 450); zeit.needsUpdate = true; return true;
  }
  // Laternen im Hof und unter den Arkaden
  const lk = new Kit(), laterne = (x, y, z) => lk.rohr(0.006, 0.006, 0.35, F.messing, x, y + 0.38, z).box(0.18, 0.27, 0.18, F.stahl, x, y, z, { k: 0.02 }).box(0.13, 0.19, 0.19, 0, x, y, z, { m: 'lampe' }).box(0.19, 0.19, 0.13, 0, x, y, z, { m: 'lampe' }).geo(new T.ConeGeometry(0.15, 0.1, 4), F.messing, [x, y + 0.18, z], { r: [0, Math.PI / 4, 0] });
  for (const x of [-GM, GM]) for (const z of [-1.8, 1.2, 4.2, 7.2]) laterne(x, 2.85, z); for (const x of [-6.56, -3.28, 0, 3.28, 6.56]) laterne(x, 2.85, HM);
  lk.an(treppe);
  const dach = baueDach(szene, { schnee, tafel }); mauern.push(dach.front);
  return { eg, og, treppe, k, o, mauern, decken, brunnen, uhr, schnee, tafel, giebel, dach };
}
