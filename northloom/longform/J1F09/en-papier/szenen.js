// Warum reute es Gott, dass er den Menschen gemacht hatte? (1. Mose 6,5-18). 14 Szenen. Bausteine: northloom/papier/README.md
import * as K from '/kit.js';
const { welt, mensch, baum, busch, stein, haus, kamera, nah, mix, ease, sm, STIMMUNG, T } = K;
const dazu = (sc, d, x, y, z, s = 1) => { d.position.set(x, y, z); d.scale.setScalar(s); sc.add(d); return d; };
const aus = (...l) => l.forEach(o => { (o.G || o).visible = false; });

const NOAH = { robe: '#8a5a34', cloth: '#9a2f2a', hair: '#cfc9c0', beard: '#cfc9c0', alt: true, sash: '#9a2f2a' };
const FRAU = { robe: '#3f6fa8', cloth: '#e6d3a8', hair: '#6a5a50', frau: true, sash: '#e6d3a8' };
const SOHN = [{ robe: '#6f8a3c', hair: '#2a1a14', beard: '#2a1a14' }, { robe: '#c98a3a', hair: '#3a2218', beard: '#3a2218' }, { robe: '#7a4a7a', hair: '#1c1416', beard: null }];
const bau = (sc, o) => { const m = mensch(o); sc.add(m.G); return m; };
const dunkelwolke = (b, h) => { const c = K.wolke('#1c1020', b, h); return c; };

// ---- Welt 1: bedrohliche Stadt (01, 03, 05, 07)
const A = welt({ ...STIMMUNG.bedrohlich, boden: '#a8683f' });
const haeuser = [[-7.5, -7, '#c98a5a'], [-3.4, -11, '#b87a4e'], [1.2, -13, '#d09a66'], [5.2, -10, '#b87a4e'], [9, -6.5, '#c98a5a']].map(([x, z, f], i) => dazu(A, haus({ b: 3.6, h: 4.4 + i % 2 * 1.6, farbe: f }), x, 0, z));
const nA = bau(A, NOAH), m1 = bau(A, { robe: '#a03a2a', hair: '#1c1416', beard: '#1c1416' }), m2 = bau(A, { robe: '#3a5f74', hair: '#5a3018', beard: '#5a3018' });
const vater = bau(A, SOHN[1]), mutter = bau(A, { ...FRAU, robe: '#3f8a7a' }), kind = bau(A, { robe: '#d8b04a', hair: '#3a2218', beard: null, kind: true });
const krugA = dazu(A, K.krug(), 0, 0, 3), scherben = K.spritzer(A, ['#c0693a', '#8a4a28'], 18);
const front = [-9, -3, 3, 9].map((x, i) => dazu(A, dunkelwolke(13, 7.5), x, 13, -5 - i * .2));
const schA = dazu(A, K.schaf(), 0, 0, 1), eselA = dazu(A, K.esel(3.2), 0, 0, 0), taubeA = dazu(A, K.taube(1.5), 0, 6, .5);
K.wehen(A, '#8a5a3a', 18, 1.6);
const leerA = () => { aus(nA, m1, m2, vater, mutter, kind, krugA, schA, eselA, taubeA, ...front); scherben.los(-1); };

// ---- Welt 2: heller Garten (02)
const B = welt({ boden: '#7fb04e' });
for (const [x, z, h] of [[-7, -7, 8], [-3, -12, 10], [3.5, -12, 9], [7.5, -7, 8], [0, -17, 11]]) dazu(B, baum({ hoehe: h, laubfarbe: z % 2 ? '#5fa84a' : '#4f9645', frucht: '#e0503a' }), x, 0, z);
for (const [x, z] of [[-4.5, -3], [4.8, -3.5]]) dazu(B, busch(1.2, '#5fa048', '#f0d060'), x, 0, z);
const adam = bau(B, { robe: '#3f7a35', blatt: true, hair: '#3a2218', beard: '#3a2218', sash: '#8a5a30', barfuss: true }), eva = bau(B, { robe: '#d9a33a', blatt: true, hair: '#1c1416', frau: true, sash: '#8a5a30', barfuss: true });
const schB = dazu(B, K.schaf('#fff6e4', 1.9), 0, 0, 1.6), taubeB = dazu(B, K.taube(1.3), 0, 6, 0);

// ---- Welt 3: Nacht (04, 08, 09)
const C = welt({ ...STIMMUNG.nacht, boden: '#3a3f5c' });
K.sterne(C, 40);
const wand = K.add(C, new T.BoxGeometry(16, 12, .6), K.toon('#8a5a44', { planks: 9, wieder: [2, 1] }), 0, 6, -2.6, .05);
const boese = bau(C, { robe: '#4a3a4a', hair: '#1c1416', beard: '#1c1416', sash: '#7a2a2a' }), glut = K.feuer(C, 1.35, .1, 1.1, 1.15);
const schatten = bau(C, { robe: '#2a1420', skin: '#2a1420', hair: '#2a1420', sash: '#2a1420', beard: null }); schatten.G.traverse(o => { o.castShadow = false; });
const sitz = dazu(C, stein(.75, '#6a5a60'), -.75, 0, -.3);
const glanz = new T.PointLight('#ff8a3a', 60, 16, 1.6); glanz.position.set(1.3, 2, 2); C.add(glanz);
const huegelC = [[-8, -14, 5], [7, -16, 6], [0, -22, 7]].map(([x, z, r]) => { const h = K.add(C, new T.SphereGeometry(r, 24, 14), K.toon('#2c3358'), x, -1.5, z, .08); h.scale.set(1.7, .8, 1); return h; });
const zeltC = dazu(C, K.zelt({ farbe: '#7a5a5a' }), -2.6, 0, -5), nC = bau(C, NOAH), lC = K.licht(C, 0, 0, 2.4, 0);
const leerC = () => { aus(wand, boese, glut, schatten, sitz, glanz, zeltC, nC, ...huegelC); lC.op(0); };

// ---- Welt 4: Staubebene mit Fussspuren (06)
const D = welt({ ...STIMMUNG.abend, himmel: ['#2c1838', '#c8553a'], nebel: ['#a8604a', 26, 75], boden: '#c8966a', wolken: ['#4a2440', 9] });
const spuren = []; for (let i = 0; i < 13; i++) { const q = i % 2 ? 1 : -1, s = K.karte(70, 130, g => { g.lineWidth = .01; g.fillStyle = '#5a3020'; g.beginPath(); g.ellipse(35, 62, 19, 27, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(35, 104, 15, 19, 0, 0, 7); g.fill(); [[15, 30, 7], [25, 23, 7], [36, 19, 8], [48, 23, 9]].forEach(([x, y, r]) => { g.beginPath(); g.arc(q > 0 ? 70 - x : x, y, r, 0, 7); g.fill(); }); }, 1.15, 2.1); s.castShadow = false; s.rotation.x = -Math.PI / 2; s.position.set(q * .62, .04, 7 - i * 2.1); D.add(s); spuren.push(s); }
K.wehen(D, '#e6bd90', 60, 2.4);
for (const [x, z, s] of [[-6, -9, 1.3], [7, -13, 1.8]]) dazu(D, stein(s, '#8a5a48'), x, 0, z);

// ---- Welt 5: Gnade, Arche auf trockenem Land (10, 11, 14)
const E = welt({ ...STIMMUNG.gnade, boden: '#8fae58' });
const arche = dazu(E, K.arche(), 0, 0, -10), nE = bau(E, NOAH), fE = bau(E, FRAU), soehne = SOHN.map(o => bau(E, o));
const holz = K.toon('#8a5a34', { n: 60 }), hammer = new T.Group(); K.add(hammer, new T.CylinderGeometry(.07, .07, 1.1, 8), holz, 0, .1, 0, .035); K.add(hammer, new T.BoxGeometry(.75, .42, .4), K.toon('#6b4226', { n: 60 }), 0, .65, 0, .04); hammer.rotation.z = Math.PI; nE.halte('A2', hammer);
const balken = [0, 1, 2].map(i => { const b = K.add(E, new T.BoxGeometry(3.4, .4, .5), K.toon('#b87a42', { planks: 2 }), -1.6 + (i == 2 ? .15 : 0), .2 + (i == 2 ? .42 : 0), 3 - (i % 2) * .6, .045); return b; });
const tiere = [K.schaf(), K.schaf('#e8dcc4', 2), K.loewe(2.8), K.esel(2.9)].map(d => dazu(E, d, 0, 0, 0)), taubeE = dazu(E, K.taube(1.3), 0, 7, 0);
for (const [x, z, h] of [[-11, -16, 8], [12, -17, 9]]) dazu(E, baum({ hoehe: h }), x, 0, z);
const sonne = K.karte(300, 300, g => { g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(150, 150, 120, 0, 7); g.fill(); }, 9, 9); sonne.material.fog = false; sonne.castShadow = false; sonne.position.set(0, 11, -33); E.add(sonne);
const lE = K.licht(E, 0, 0, 3.4, 0);
const leerE = () => { aus(arche, nE, fE, ...soehne, hammer, ...balken, ...tiere, taubeE, sonne); arche.position.set(0, 0, -10); lE.op(0); };

// ---- Welt 6: stilles Land unter Wolken, ohne Menschen (12, 13)
const F = welt({ himmel: ['#2c3358', '#e0a070'], nebel: ['#a88a8a', 24, 80], licht: ['#ffd9a0', 2.2, -10, 14, 9], umgebung: ['#b0b8f0', '#5a4a60', 1.5], boden: '#7a8a5c', wolken: null });
for (const [x, z, r] of [[-9, -18, 7], [9, -20, 8], [0, -26, 9]]) { const h = K.add(F, new T.SphereGeometry(r, 28, 16), K.toon('#68795a'), x, -2, z, .08); h.scale.set(1.8, .7, 1); }
const doerfli = [[-3.4, -7, '#a88a70'], [3.6, -9, '#9a7c66']].map(([x, z, f]) => dazu(F, haus({ farbe: f }), x, 0, z)); dazu(F, stein(.9, '#7a7070'), 2.8, 0, -2); dazu(F, busch(.9, '#5f7a48'), -3, 0, -2);
const regen = K.regen(F), lF = K.licht(F, 0, -4, 3.6, 0), decke = [-1, 1].flatMap(q => [0, 1, 2].map(i => { const c = dazu(F, dunkelwolke(13, 8), 0, 0, -14 - i * .4 - (q > 0 ? .2 : 0)); c.userData = { q, i }; return c; }));
const wolkenweg = k => decke.forEach(c => { const { q, i } = c.userData; c.position.x = q * (3.2 + i * 1.6 + k * 8); c.position.y = 10.5 + i * 3.6; });

export const szenen = {
  '01': ({ t, p }) => { leerA(); nA.at(0, 0, 0).face(t < .9 ? 1 : 3, t < .9 ? 2 : 0).arms(-.2, .2); front.forEach((c, i) => { c.visible = true; c.position.set(-9 + i * 6, mix(17, 9.5, ease(t / 1.6)), -5 - i * .2); }); nah(nA, { d: mix(8, 5.4, ease(t / 1.1)), x: -.4, y: -.3, blick: .76 }); return A; },
  '02': ({ t, p }) => {
    const h = Math.abs(Math.sin(t * 5)) * .12; adam.at(-1.05, h, 0).face(0, 4).arms(-2.3 + Math.sin(t * 7) * .2, 1.2); eva.at(1.05, .12 - h, .1, .96, -1).face(0, 4).arms(-2.3 + Math.sin(t * 7 + 1) * .2, 1.2);
    schB.position.set(mix(-2.6, -.2, sm(p)), Math.abs(Math.sin(t * 8)) * .1, 1.9); taubeB.position.set(mix(-3, 1.8, p), 5.3 + Math.sin(t * 4) * .3, .4); taubeB.scale.y = 1 + Math.sin(t * 18) * .15;
    kamera([0, 2.6, 15.5], [0, 2.9, 0], { nach: [0, 2.8, 13], k: ease(t / 1.4) }); return B;
  },
  '03': ({ t, zeit, p }) => {
    leerA(); const r = ease(t / .6), s = Math.sin(t * 13) * .12 * r; m1.at(mix(-3.6, -1.25, r) + s, 0, 0).face(2, 3, t > .6 ? 1 : 0); m2.at(mix(3.6, 1.25, r) + s, 0, .15, 1, -1).face(2, 3);
    if (r < .97) { m1.run(zeit * 17); m2.run(zeit * 17 + 1); } else { m1.arms(1.3, 1.75 + Math.sin(t * 15) * .2); m2.arms(1.3, 1.75 - Math.sin(t * 15) * .2); m1.G.rotation.z = -.14; m2.G.rotation.z = .14; }
    krugA.visible = t < .75; krugA.position.set(0, 0, 2.2); scherben.los(t - .75, 0, .4, 2.2, .5); kamera([0, 2.2, 14], [0, 2.5, 0], { nach: [.5, 2.5, 11.6], k: ease(t / 1), wackel: .03, t }); return A;
  },
  '04': ({ t, p }) => {
    leerC(); for (const o of [wand, glut, sitz, glanz]) o.visible = true; glanz.intensity = 60 + Math.sin(t * 19) * 9; boese.at(-.75, .1, .3).sitzt().face(2, t > 2.6 ? 4 : 0).arms(.5, .75 + Math.sin(t * 9) * .1); boese.kopf.rotation.z = -.06;
    const k = mix(1.15, 1.85, sm(p)); schatten.at(.5, 0, -2.2, k).hinten().arms(-1.5 - .5 * p + Math.sin(t * 6) * .05, 1.5 + .7 * p + Math.sin(t * 7) * .05);
    kamera([.3, 2.7, 13.4], [.2, 3.3, 0], { nach: [.2, 2.8, 11.4], k: sm(p) }); return C;
  },
  '05': ({ t, p }) => {
    leerA(); front.forEach((c, i) => { c.visible = true; c.position.set(-9 + i * 6 + t * .5, 10.5, -5 - i * .2); }); const z = ease((t - .2) / .35); vater.at(-1.35, 0, 0).face(3, 1).arms(-.2, .4); mutter.at(1.35, 0, .05, .96, -1).face(3, 1).arms(mix(-.2, -2.3, z), .4); kind.at(0, 0, .9).face(3, 2).arms(-.3, mix(.2, 2.2, z) + Math.sin(t * 12) * .06);
    kamera([0, 1.5, 11], [0, 3, 0], { nach: [0, 1.3, 13.6], aufNach: [0, 3.7, 0], k: ease(t / 1.2) }); return A;
  },
  '06': ({ t, p }) => { spuren.forEach((s, i) => { const k = 1 - sm((p * 1.25 - (12 - i) / 13) / .12); s.visible = k > .02; s.scale.setScalar(Math.max(k, .02)); }); kamera([.5, 5.4, 15], [0, 1.2, 0], { nach: [0, 4.4, 13], k: sm(p) }); return D; },
  '07': ({ t, zeit, p }) => {
    leerA(); front.forEach((c, i) => { c.visible = true; c.scale.setScalar(1.25); c.position.set(mix(-15, -5, sm(p)) + i * 4.5, 8 + (i % 2) * 2.5, -5 - i * .2); }); const x = mix(-1.6, 1, p), hop = k => Math.abs(Math.sin(zeit * 12 + k)) * .35;
    for (const o of [schA, eselA, taubeA]) o.visible = true; vater.at(x + .6, 0, 0).face(6, 3).run(zeit * 17); mutter.at(x - 1.3, 0, .3, .96).face(1, 2).run(zeit * 17 + 2);
    schA.position.set(x + 2, hop(0), 1.6); eselA.position.set(x - 2.9, hop(1), -1.4); taubeA.position.set(x + .5, 6.1 + Math.sin(t * 6) * .3, .5); taubeA.scale.y = 1 + Math.sin(t * 24) * .25;
    kamera([0, 2.3, 15], [0, 3.1, 0], { nach: [.4, 2.5, 16.5], k: ease(t / 1.2), wackel: .04, t }); return A;
  },
  '08': ({ t, p }) => { leerC(); huegelC.forEach(h => { h.visible = true; }); lC.position.set(0, 14.6, -6); lC.op(.3 * sm((t - .2) / 1)); nC.at(0, 0, -5.6).knie().face(3, 0).beten(); kamera([0, 2.4, 13], [0, 4.4, -8], { nach: [0, 2.5, 9], k: sm(p) }); return C; },
  '09': ({ t, p }) => { leerC(); huegelC.forEach(h => { h.visible = true; }); zeltC.visible = true; lC.position.set(0, 14.6, -.3); lC.op(mix(.1, .24, sm(t / 1.5))); nC.at(0, 0, 0).face(t < .8 ? 1 : 3, t < 1.8 ? 0 : 4).arms(mix(-.2, -.95, sm((t - .6) / 1.2)), mix(.2, .95, sm((t - .6) / 1.2))).atme(t); kamera([0, 2.6, 14], [0, 3, 0], { nach: [0, 2.7, 9.4], aufNach: [0, 2.9, 0], k: sm(p) }); return C; },
  '10': ({ t, zeit, p }) => {
    leerE(); arche.visible = hammer.visible = taubeE.visible = true; balken.forEach(b => { b.visible = true; }); nE.at(-1.55, 0, 1.4).face(0, 4).arms(-.2, 1.5 + Math.max(0, Math.sin(t * 6)) * .9);
    tiere.forEach((d, i) => { d.visible = true; d.scale.x = -1; d.position.set([2.3, 4.2, 6.4, 9.2][i] - p * 3.4, Math.abs(Math.sin(t * 6 + i)) * .1, [3.2, 2.2, .8, -.6][i]); }); taubeE.position.set(mix(4, -1, p), 7.5 + Math.sin(t * 3) * .3, -4); taubeE.scale.set(-1, 1 + Math.sin(t * 16) * .18, 1);
    kamera([0, 3.4, 20], [0, 3.6, -2], { nach: [0, 3.8, 22.5], k: sm(p) }); return E;
  },
  '11': ({ t, p }) => { leerE(); arche.visible = true; arche.position.set(0, 0, -7); nE.at(-1.05, 0, 1).face(6, 0).arms(-.2, 1.2).atme(t); fE.at(1.05, 0, .9, .95, -1).face(3, 0).arms(-.25, .35).atme(t + 1); nE.kopf.rotation.z += -.06 * sm(t); kamera([-.6, 3, 13.4], [0, 2.9, 0], { nach: [.2, 2.9, 11.6], k: sm(p) }); return E; },
  '12': ({ t, p }) => { regen.visible = true; wolkenweg(.12 * sm(p)); lF.position.set(0, 14.6, -4); lF.op(.12 + .08 * sm(p)); kamera([0, 2.8, 15], [0, 4.6, -6], { nach: [0, 3, 13.6], k: sm(p) }); return F; },
  '13': ({ t, p }) => { regen.visible = false; wolkenweg(.12 + .88 * sm(p * 1.3)); lF.position.set(0, 14.6, -4); lF.op(mix(.2, .36, sm(p))); kamera([0, 3, 13.6], [0, 4.6, -6], { nach: [0, 3.2, 12.6], aufNach: [0, 5.2, -6], k: sm(p) }); return F; },
  '14': ({ t, p }) => {
    leerE(); arche.visible = sonne.visible = true; arche.position.set(0, 0, -17); sonne.position.y = mix(9.5, 12.5, sm(p)); nE.at(-.62, 0, 1).hinten().arms(-.25, 1.15).atme(t); fE.at(.62, 0, .8, .95).hinten().arms(-1.15, .25).atme(t + 1);
    [[-1.95, 0], [1.95, 0], [3.1, -.6]].forEach(([x, z], i) => soehne[i].at(i == 2 ? -3.1 : x, 0, z, .95).hinten().arms(-.2, .2).atme(t + i)); kamera([0, 3.3, 18], [0, 4, -4], { nach: [0, 4, 20.5], aufNach: [0, 5, -6], k: sm(p) }); return E;
  },
};
