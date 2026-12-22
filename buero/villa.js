// Das Haus: Böden, Mauern mit Bögen, Hof mit Brunnen, Treppen, Galerie, Uhr. Einrichtung: zimmer.js, draussen: garten.js.
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Kit, FARBE as F, MATERIAL, textur } from './bauteile.js';
import { MAUERN, RAUM, OG, TIEF, hoehe } from './grundriss.js';

const P2 = Math.PI / 2, DICK = 0.22, WAND = 2.85;
const zufall = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const holz = textur(1024, 1024, (c, b, h) => {
  const z = zufall(7); c.fillStyle = '#a97e52'; c.fillRect(0, 0, b, h);
  for (let sp = 0; sp < 8; sp++) for (let i = -4; i < 30; i++) { c.save(); c.translate(sp * 128 + 64, i * 40); c.transform(1, sp % 2 ? 0.75 : -0.75, 0, 1, 0, 0); const v = z(); c.fillStyle = `hsl(${27 + v * 5} ${38 + v * 8}% ${45 + v * 11}%)`; c.fillRect(-63, -19, 126, 38); c.strokeStyle = 'rgb(90 55 25 / .13)'; for (let j = 0; j < 3; j++) { c.beginPath(); const y = -14 + z() * 28; c.moveTo(-63, y); c.lineTo(63, y + z() * 4 - 2); c.stroke(); } c.restore(); }
});
const fliesen = textur(1024, 1024, (c, b) => {
  const z = zufall(31), n = 12, g = b / n; c.fillStyle = '#d9c3a0'; c.fillRect(0, 0, b, b);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = z(); c.fillStyle = `hsl(${17 + v * 8} ${43 + v * 10}% ${56 + v * 9}%)`; c.beginPath(); c.roundRect(i * g + 3, j * g + 3, g - 6, g - 6, 5); c.fill(); }
  for (let i = 0; i < n; i += 2) for (let j = 0; j < n; j += 2) { c.save(); c.translate(i * g, j * g); c.rotate(Math.PI / 4); c.fillStyle = '#efe0c4'; c.fillRect(-17, -17, 34, 34); c.fillStyle = '#5f7f78'; c.fillRect(-9, -9, 18, 18); c.restore(); }
});
holz.wrapS = holz.wrapT = fliesen.wrapS = fliesen.wrapT = T.RepeatWrapping;

function boeden(eltern, teile, map, mass) {
  const l = teile.map(([x1, z1, x2, z2, y]) => { const g = new T.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-P2).translate((x1 + x2) / 2, y, (z1 + z2) / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / mass, p.getZ(i) / mass); return g; });
  const o = new T.Mesh(mergeGeometries(l), new T.MeshStandardMaterial({ map, roughness: 0.62 })); o.receiveShadow = true; eltern.add(o);
}
/** Mauerstück als Platte mit ausgeschnittenen Bögen, liegt auf der x-Achse ab 0. */
function platte(lang, hoch, offen, dick = DICK) {
  const s = new T.Shape([[0, 0], [lang, 0], [lang, hoch], [0, hoch]].map(p => new T.Vector2(...p)));
  for (const [m, b, unten, scheitel] of offen) { const r = b / 2, h = new T.Path(), y = scheitel - r; h.moveTo(m - r, unten || 0.001); h.lineTo(m + r, unten || 0.001); h.lineTo(m + r, y); h.absarc(m, y, r, 0, Math.PI, false); h.lineTo(m - r, unten || 0.001); s.holes.push(h); }
  return new T.ExtrudeGeometry(s, { depth: dick, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -dick / 2);
}
const quer = (x1, z1, x2) => x1 === x2 ? -P2 : 0;

export function baueVilla(szene, st) {
  const eg = new T.Group(), og = new T.Group(), treppe = new T.Group(); szene.add(eg, og, treppe);
  const schnee = st.jahreszeit === 'winter', kappe = schnee ? 0xf4f6f8 : F.ziegel;
  // ---- Böden
  const flaeche = id => { const r = RAUM[id], q = Math.abs(Math.sin(r.d)) > 0.5, b = (q ? TIEF : r.w) / 2, t = (q ? r.w : TIEF) / 2; return [r.x - b, r.z - t, r.x + b, r.z + t, hoehe(r.e) + 0.012]; };
  const ids = Object.keys(RAUM), stein = ['kueche', 'shop', 'analyse'];
  boeden(eg, ids.filter(i => !RAUM[i].e && !stein.includes(i)).map(flaeche), holz, 4.4); boeden(eg, [...ids.filter(i => !RAUM[i].e && stein.includes(i)).map(flaeche), [-6.6, -5.6, 6.6, 6.6, 0.011]], fliesen, 4.8);
  boeden(og, ids.filter(i => RAUM[i].e && !stein.includes(i)).map(flaeche), holz, 4.4); boeden(og, [...ids.filter(i => RAUM[i].e && stein.includes(i)).map(flaeche), [-6.6, -5.6, 6.6, -4.2, OG + 0.011], [5.2, -4.2, 6.6, -1.6, OG + 0.011]], fliesen, 4.8);
  const k = new Kit(), o = new Kit();
  k.geo(new T.BoxGeometry(23.6, 0.3, 17.6, 12, 1, 9), F.stein, [0, -0.15, -2]);   // in Felder geteilt: riesige Dreiecke verdecken sonst bei naher Kamera den Boden
  o.box(23.4, 0.3, 5.1, F.kalk, 0, OG - 0.16, -8.1, { k: 0.02 }).box(13.2, 0.3, 1.5, F.kalk, 0, OG - 0.16, -4.93, { k: 0.02 }).box(5.1, 0.3, 4.1, F.kalk, 9.12, OG - 0.16, -3.6, { k: 0.02 }).box(1.5, 0.3, 2.7, F.kalk, 5.88, OG - 0.16, -2.92, { k: 0.02 });
  for (let i = 0; i < 27; i++) o.box(0.11, 0.13, 1.5, F.nuss, -6.4 + i * 0.492, OG - 0.36, -4.95, { k: 0.02 });                      // Holzbalken unter der Galerie

  // ---- Mauern: jede für sich, damit sie ausblenden kann. Der Sockel bleibt.
  const mauern = [];
  for (const [e, x1, z1, x2, z2, offen] of MAUERN) {
    const w = new Kit(), dr = quer(x1, z1, x2), lang = dr ? z2 - z1 : x2 - x1, ab = dr ? z1 : x1, y = hoehe(e), h = !e && z1 === z2 && z1 === -5.6 || (!e && (z1 === -10.6 || Math.abs(x1) === 5.2 || x1 === 0) && z1 < -5.6) ? OG - 0.3 : WAND, deckel = h === WAND;
    w.lage = new T.Matrix4().makeRotationY(dr).setPosition(x1, y, z1);
    const loch = offen.map(([m, b, art]) => [m - ab, b, art === 't' ? 0 : 0.95, art === 't' ? 2.45 : 2.3]);
    w.geo(platte(lang + DICK * 0.98, h, loch.map(([m, ...r]) => [m + DICK * 0.49, ...r])), F.kalk, [-DICK * 0.49, 0, 0]);
    if (deckel) { w.box(lang + 0.36, 0.07, 0.4, kappe, lang / 2, h + 0.02, 0, { k: 0.03 }); for (let i = 0; i < lang / 0.3; i++) w.geo(new T.CylinderGeometry(0.1, 0.1, 0.44, 5, 1, false, -P2, Math.PI), i % 3 && !schnee ? F.ziegel : schnee ? 0xe9edf1 : 0xc9744f, [0.12 + i * 0.3, h + 0.03, 0], { r: [P2, Math.PI, Math.PI] }); }
    for (const [m, b, u, sch] of loch) {
      const r = b / 2, by = sch - r; w.ring(r + 0.035, 0.035, F.stein, m, by, 0, { bogen: Math.PI, s: [1, 1, 4] });                          // Bogenrahmen
      for (const s of [-1, 1]) w.box(0.07, by - u, 0.28, F.stein, m + s * (r + 0.035), (by + u) / 2, 0, { k: 0.01 });
      if (u) { w.box(b + 0.3, 0.06, 0.36, F.stein, m, u - 0.02, 0, { k: 0.015 }).box(0.035, by - u + r, 0.04, F.nuss, m, (u + sch) / 2, 0).box(b, 0.035, 0.04, F.nuss, m, by, 0);
        const aussen = z1 === -10.6 ? -1 : 1; if (z1 === -10.6 && !dr || Math.abs(x1) === 11.6 && dr || z1 === 6.6 && !dr) for (const s of [-1, 1]) { const zz = (dr ? -Math.sign(x1) : aussen) * 0.15; w.box(b * 0.5, by - u, 0.045, F.laden, m + s * (b * 0.78 + 0.05), (by + u) / 2, zz, { k: 0.01 }); for (let i = 0; i < 7; i++) w.box(b * 0.4, 0.02, 0.02, 0x4d6a64, m + s * (b * 0.78 + 0.05), u + 0.12 + i * (by - u - 0.2) / 6, zz + Math.sign(zz) * 0.025, { k: 0.004 }); } }
    }
    const [m] = w.an(e ? og : eg), mat = m.material = MATERIAL.matt.clone(), sockel = new Kit(); sockel.lage = w.lage;
    let von = 0; for (const [m2, b, u] of [...loch, [lang, 0, 0]].sort((a, b2) => a[0] - b2[0])) { if (u) continue; const bis = m2 - b / 2; if (bis - von > 0.05) sockel.box(bis - von, 0.34, DICK * 0.94, F.stein, (von + bis) / 2, 0.17, 0, { k: 0.02 }); von = m2 + b / 2; }
    (e ? o : k).teile.matt = [...((e ? o : k).teile.matt || []), ...sockel.teile.matt];
    mauern.push({ o: m, mat, e, mitte: new T.Vector3((x1 + x2) / 2, y + 1.3, (z1 + z2) / 2), dr, lang, sicht: 1, ziel: 1 });
  }

  // ---- Arkaden rund um den Hof
  const arkade = (x1, z1, x2, z2, n, hoch, e = 0) => { const w = new Kit(), dr = quer(x1, z1, x2), lang = dr ? z2 - z1 : x2 - x1, f = lang / n; w.lage = new T.Matrix4().makeRotationY(dr).setPosition(x1, 0, z1);
    w.geo(platte(lang, hoch - 1.75, Array.from({ length: n }, (_, i) => [f * (i + 0.5), f - 0.34, 0, Math.min(hoch - 1.95, f / 2 + 0.08)]), 0.3), F.kalk, [0, 1.75, 0]);
    for (let i = 0; i <= n; i++) w.rohr(0.12, 0.14, 1.5, F.kalk, i * f, 0.95, 0, { n: 14 }).box(0.38, 0.14, 0.38, F.stein, i * f, 1.73, 0, { k: 0.03 }).box(0.4, 0.22, 0.4, F.stein, i * f, 0.12, 0, { k: 0.03 });
    if (hoch < 3) { w.box(lang + 0.3, 0.06, 0.44, kappe, lang / 2, hoch + 0.02, 0); for (let i = 0; i < lang / 0.3; i++) w.geo(new T.CylinderGeometry(0.1, 0.1, 0.48, 5, 1, false, -P2, Math.PI), kappe, [0.12 + i * 0.3, hoch + 0.03, 0], { r: [P2, Math.PI, Math.PI] }); }
    const [m] = w.an(eg), mat = m.material = MATERIAL.matt.clone(); mauern.push({ o: m, mat, e, arkade: 1, mitte: new T.Vector3((x1 + x2) / 2, 1.5, (z1 + z2) / 2), dr, lang, sicht: 1, ziel: 1 }); };
  arkade(-5.2, -4.2, 5.2, -4.2, 5, OG - 0.3); arkade(-5.2, -4.2, -5.2, 5.2, 5, 2.75); arkade(5.2, -4.2, 5.2, 5.2, 5, 2.75);
  // Vorne niedrig mit Portal, damit man in den Hof sieht
  for (const s of [-1, 1]) { k.box(5.0, 0.85, 0.26, F.kalk, s * 4.1, 0.42, 6.6, { k: 0.02 }).box(5.1, 0.08, 0.38, kappe, s * 4.1, 0.88, 6.6, { k: 0.03 }).box(0.42, 1.25, 0.42, F.kalk, s * 1.5, 0.62, 6.6, { k: 0.02 }).box(0.54, 0.1, 0.54, F.stein, s * 1.5, 1.28, 6.6).kugel(0.17, F.ziegel, s * 1.5, 1.48, 6.6); for (const x of [2.7, 4.1, 5.5]) k.rohr(0.17, 0.12, 0.28, F.ziegel, s * x, 1.06, 6.6).kugel(0.2, schnee ? 0xe4eae6 : 0x5f7d4d, s * x, 1.28, 6.6, { s: [1, 0.8, 1] }); }

  // ---- Treppen aus Stein mit Geländer
  const q = new Kit(); for (const s of [-1, 1]) { const x = s * 4.6, n = 18; for (let i = 0; i < n; i++) q.box(1.05, OG / n + 0.02, 6.1 / n + 0.04, i % 2 ? 0xd3c5ac : F.stein, x, OG - (i + 0.5) * OG / n, -4.05 + (i + 0.5) * 6.1 / n, { k: 0.015 });
    for (const d of [-0.5, 0.5]) q.box(0.09, 0.28, 7.0, F.kalk, x + d, OG / 2 - 0.1, -1.0, { r: [Math.atan2(OG, 6.1), 0, 0], k: 0.02 });
    q.rohr(0.022, 0.022, 7.0, F.stahl, x - s * 0.5, OG / 2 + 0.86, -1.0, { r: [P2 + Math.atan2(OG, 6.1), 0, 0] }); for (let i = 0; i < 13; i++) q.rohr(0.01, 0.01, 0.95, F.stahl, x - s * 0.5, OG - (i + 0.5) * OG / 13 + 0.45, -4.05 + (i + 0.5) * 6.1 / 13); }
  q.an(treppe);
  const gelaender = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), dr = quer(x1, z1, x2), m = [(x1 + x2) / 2, (z1 + z2) / 2]; o.rohr(0.028, 0.028, l, F.nuss, m[0], OG + 1.0, m[1], { r: dr ? [P2, 0, 0] : [0, 0, P2] }).rohr(0.014, 0.014, l, F.stahl, m[0], OG + 0.12, m[1], { r: dr ? [P2, 0, 0] : [0, 0, P2] }); const n = Math.round(l / 0.16); for (let i = 0; i <= n; i++) { const t = i / n; o.rohr(0.009, 0.009, 0.92, F.stahl, x1 + (x2 - x1) * t, OG + 0.54, z1 + (z2 - z1) * t, { n: 6 }); if (i % 6 === 3 && i < n) o.ring(0.06, 0.008, F.messing, x1 + (x2 - x1) * t, OG + 0.55, z1 + (z2 - z1) * t, { r: [0, dr ? P2 : 0, 0] }); } };
  gelaender(-4.0, -4.24, 4.0, -4.24); gelaender(-6.6, -4.24, -5.2, -4.24); gelaender(5.24, -4.2, 5.24, -1.62); gelaender(5.24, -1.62, 6.6, -1.62); gelaender(-6.58, -5.5, -6.58, -4.24);

  // ---- Brunnen
  const rund = (r1, r2, h, f, y) => k.geo(new T.LatheGeometry([[r1, 0], [r2, 0], [r2, h], [r2 - 0.16, h], [r2 - 0.16, 0.05], [r1, 0.05]].map(p => new T.Vector2(...p)), 40), f, [0, y, 0.8]);
  rund(0, 1.45, 0.42, F.stein, 0.01); k.rohr(0.16, 0.24, 0.9, F.stein, 0, 0.45, 0.8).geo(new T.LatheGeometry([[0.05, 0], [0.62, 0.2], [0.66, 0.26], [0.58, 0.24], [0.05, 0.08]].map(p => new T.Vector2(...p)), 30), F.stein, [0, 0.88, 0.8]).rohr(0.07, 0.11, 0.4, F.stein, 0, 1.2, 0.8).kugel(0.12, F.stein, 0, 1.46, 0.8);
  const wasser = new T.MeshStandardMaterial({ color: schnee ? 0xbfd6dd : 0x6fb3b8, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85 }), spiegel = new T.Mesh(mergeGeometries([new T.CircleGeometry(1.3, 36).rotateX(-P2).translate(0, 0.33, 0.8), new T.CircleGeometry(0.6, 28).rotateX(-P2).translate(0, 1.1, 0.8)]), wasser); eg.add(spiegel);
  const tropfen = new T.InstancedMesh(new T.SphereGeometry(0.022, 4, 3), new T.MeshStandardMaterial({ color: 0xe4f4f6, roughness: 0.1, transparent: true, opacity: 0.8 }), 72); tropfen.frustumCulled = false; eg.add(tropfen);
  const M = new T.Matrix4(); const brunnen = t => { for (let i = 0; i < 72; i++) { const oben = i < 32, u = (t * (oben ? 0.9 : 1.1) + i * 0.618) % 1, a = i * 2.399, r = oben ? 0.08 + u * 0.36 : 0.62 + u * 0.32, y = oben ? 1.5 + u * 1.1 - u * u * 1.5 : 1.12 + u * 0.12 - u * u * 0.9; M.makeTranslation(Math.cos(a) * r, y, 0.8 + Math.sin(a) * r); tropfen.setMatrixAt(i, M); } tropfen.instanceMatrix.needsUpdate = true; }; brunnen(0.3);

  // ---- Uhrgiebel über dem Hof: zählt bis zur nächsten Folge
  const gk = new Kit(); gk.geo(new T.ExtrudeGeometry(new T.Shape([[-1.9, 0], [1.9, 0], [1.9, 1.0], [1.35, 1.35], [1.05, 1.95], [0, 2.55], [-1.05, 1.95], [-1.35, 1.35], [-1.9, 1.0]].map(p => new T.Vector2(...p))), { depth: 0.3, bevelEnabled: false }), F.kalk, [0, OG + WAND + 0.05, -10.75]);
  gk.ring(0.62, 0.05, F.messing, 0, OG + WAND + 1.35, -10.44); const [giebel] = gk.an(og);
  const zeit = textur(512, 640, () => {}), tafel = new T.Mesh(new T.PlaneGeometry(1.6, 2.0), new T.MeshStandardMaterial({ map: zeit, roughness: 0.9, transparent: true, emissive: 0xffffff, emissiveMap: zeit, emissiveIntensity: 0.12 })); tafel.position.set(0, OG + WAND + 1.0, -10.435); og.add(tafel);
  let schonUhr = '';
  function uhr(jetzt, ziel) {
    const [h, m] = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(jetzt).split(':').map(Number), rest = ziel ? Math.max(0, ziel - jetzt) / 6e4 : 0, st1 = Math.floor(rest / 60), text = !ziel ? 'Serie pausiert' : rest < 1 ? 'gleich' : st1 >= 24 ? `in ${Math.floor(st1 / 24)} T ${st1 % 24} Std` : st1 ? `in ${st1} Std ${Math.floor(rest % 60)} Min` : `in ${Math.floor(rest)} Min`, s = `${h}:${m} ${text}`;
    if (s === schonUhr) return false; schonUhr = s; const c = zeit.userData.x; c.clearRect(0, 0, 512, 640); c.fillStyle = '#fbf4e4'; c.beginPath(); c.arc(256, 208, 190, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#2b241f'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { c.save(); c.translate(256, 208); c.rotate(i * Math.PI / 6); c.fillRect(-5, -176, i % 3 ? 6 : 11, i % 3 ? 20 : 34); c.restore(); }
    for (const [w, l, d] of [[(h % 12 + m / 60) / 12, 96, 15], [m / 60, 148, 9]]) { c.lineWidth = d; c.beginPath(); c.moveTo(256, 208); c.lineTo(256 + Math.sin(w * 2 * Math.PI) * l, 208 - Math.cos(w * 2 * Math.PI) * l); c.stroke(); }
    c.fillStyle = '#a5553a'; c.beginPath(); c.arc(256, 208, 14, 0, 7); c.fill(); c.fillStyle = '#39443f'; c.beginPath(); c.roundRect(16, 446, 480, 170, 26); c.fill(); c.fillStyle = '#e9c987'; c.textAlign = 'center'; c.font = '500 44px Manrope,sans-serif'; c.fillText('Nächste Folge', 256, 508, 450); c.fillStyle = '#fff6e4'; c.font = '600 62px Manrope,sans-serif'; c.fillText(text, 256, 582, 450); zeit.needsUpdate = true; return true;
  }
  // Laternen im Hof und unter den Arkaden
  const lk = new Kit(); for (const [x, z] of [[-5.9, 0.6], [5.9, 1.4], [-5.9, 4.8], [5.9, 5.9]]) lk.rohr(0.006, 0.006, 0.5, F.stahl, x, 2.75, z).box(0.16, 0.24, 0.16, F.stahl, x, 2.4, z, { k: 0.02 }).box(0.12, 0.17, 0.17, 0, x, 2.4, z, { m: 'lampe' }).box(0.17, 0.17, 0.12, 0, x, 2.4, z, { m: 'lampe' });
  for (const x of [-3.7, 0, 3.7]) lk.box(0.15, 0.22, 0.15, F.stahl, x, 2.72, -4.9, { k: 0.02 }).box(0.11, 0.15, 0.16, 0, x, 2.72, -4.9, { m: 'lampe' });
  lk.an(treppe);
  return { eg, og, treppe, k, o, mauern, brunnen, uhr, schnee, tafel, giebel };
}
