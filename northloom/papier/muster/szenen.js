// Muster: Adam und Eva geben sich die Schuld (1. Mose 3). 14 Szenen, zwei Gärten. Aufbau und alle Bausteine: ../README.md
import * as K from '/kit.js';
const { welt, mensch, baum, busch, stein, kamera, nah, mix, ease, sm, STIMMUNG, T } = K;

// ---- Figuren: einmal beschreiben, in jeder Welt neu aufstellen
const ADAM = { robe: '#3f7a35', blatt: true, hair: '#3a2218', beard: '#3a2218', sash: '#8a5a30', barfuss: true };
const EVA = { robe: '#d9a33a', blatt: true, hair: '#1c1416', frau: true, sash: '#8a5a30', barfuss: true };
const ADAM_FELL = { ...ADAM, robe: '#b98a5a', blatt: false, fell: true }, EVA_FELL = { ...EVA, robe: '#d8b98a', blatt: false, fell: true };
const dazu = (sc, d, x, y, z, s = 1) => { d.position.set(x, y, z); d.scale.setScalar(s); sc.add(d); return d; };

// ---- Welt 1: Garten in der Dämmerung, unruhig
const A = welt({ himmel: ['#2a1a4a', '#d8683a'], nebel: ['#7a3f5a', 20, 62], licht: ['#ffb080', 2.3, -9, 14, 12], umgebung: ['#a890e8', '#40284a', 1.5], boden: '#54703c', wolken: ['#5a2a50', 8] });
for (const [x, z, h] of [[-9, -9, 9], [-4.5, -13, 11], [5, -12, 10], [9.5, -8, 9], [13, -14, 12], [-14, -15, 12], [0, -20, 13]]) dazu(A, baum({ hoehe: h, laubfarbe: z % 2 ? '#35683f' : '#2f5a44' }), x, 0, z);
for (const [x, z, s] of [[-6, -4, 1.3], [6.5, -5, 1.5], [-10, -5, 1.6], [3.6, -8, 1.2]]) dazu(A, busch(1.2, '#3c7040', '#e0604a'), x, 0, z, s);
const stamm = dazu(A, baum({ hoehe: 11, laubfarbe: '#3a7040', frucht: '#e8a020' }), 1.5, 0, 1.2); stamm.scale.set(1.5, 1, 1.5);
const frucht = dazu(A, K.kugel('#e8a020', .36), -1.5, .33, 4), biss = K.add(frucht, new T.SphereGeometry(.2, 14, 10), K.toon('#fff0c0', { n: 30 }), .2, .13, .24, 0);
const sch = dazu(A, K.schlange('#5fae3a', 3.6), 2.35, 3.05, 1.9), ast = K.add(A, new T.CylinderGeometry(.16, .24, 5, 8), K.toon('#6d4226'), 3.6, 3.2, 1.5, .05); ast.rotation.z = 1.45;
const a = mensch(ADAM), e = mensch(EVA); A.add(a.G, e.G);
const lA = K.licht(A, 0, 0, 2.6, 0); K.wehen(A, '#8aa03a', 22, 1.3);
const leer = () => { a.G.visible = e.G.visible = stamm.visible = frucht.visible = sch.visible = ast.visible = false; lA.op(0); };

// ---- Welt 2: derselbe Garten im Morgenlicht, ruhig
const B = welt({ ...STIMMUNG.gnade, boden: '#7fa04e' });
for (const [x, z, h] of [[-9, -9, 9], [-5.5, -14, 11], [6.5, -13, 10], [10, -8, 9], [14, -15, 12], [-14, -15, 12]]) dazu(B, baum({ hoehe: h, laubfarbe: z % 2 ? '#5fa04a' : '#4f8f45' }), x, 0, z);
for (const [x, z] of [[-6, -4], [6.5, -5], [-10, -3], [4, -9]]) dazu(B, busch(1.5, '#5f9a48', '#f0d060'), x, 0, z);
const sitz = K.add(B, new T.CylinderGeometry(.5, .5, 6, 12), K.toon('#7a4a28', { planks: 5 }), 0, .5, -.5, .06); sitz.rotation.z = Math.PI / 2;
const felle = [dazu(B, K.gewand(ADAM_FELL), -1.25, 4.3, .5, 1.25), dazu(B, K.gewand(EVA_FELL), 1.25, 4.3, .5, 1.2)], stange = new T.Group(); B.add(stange);
const holz = K.toon('#7a4a28'); K.add(stange, new T.CylinderGeometry(.11, .13, 6.2, 8), holz, 0, 4.25, .3, .05).rotation.z = Math.PI / 2; for (const x of [-2.8, 2.8]) K.add(stange, new T.CylinderGeometry(.13, .18, 4.6, 8), holz, x, 2.3, .3, .05);
const sonne = K.karte(300, 300, g => { const v = g.createRadialGradient(150, 150, 20, 150, 150, 145); v.addColorStop(0, '#fff8d8'); v.addColorStop(.35, '#ffe9a0'); v.addColorStop(.4, 'rgba(255,225,140,.0)'); g.fillStyle = v; g.beginPath(); g.arc(150, 150, 60, 0, 7); g.fill(); }, 15, 15); sonne.material.fog = false; sonne.castShadow = false; sonne.position.set(0, 9, -33); B.add(sonne);
const a1 = mensch(ADAM), e1 = mensch(EVA), a2 = mensch(ADAM_FELL), e2 = mensch(EVA_FELL); B.add(a1.G, e1.G, a2.G, e2.G);
const lB = K.licht(B, 0, 0, 3.4, 0);
const leerB = () => { for (const m of [a1, e1, a2, e2]) m.G.visible = false; sitz.visible = stange.visible = sonne.visible = false; felle.forEach(f => f.visible = false); lB.op(0); };

export const szenen = {
  '01': ({ t, p }) => { leer(); a.at(0, 0, 0).face(t < .9 ? 1 : 6, 0).arms(-.15 + Math.sin(t * 20) * .03, .15); nah(a, { d: mix(7.5, 5, ease(t / 1.2)), x: -.5, y: .2, blick: .74 }); return A; },
  '02': ({ t, zeit }) => {
    leer(); stamm.visible = frucht.visible = true; const r = ease(t / .7); a.at(mix(-5, .55, r), 0, -.2, 1, r < 1 ? 1 : -1).face(1, r < 1 ? 3 : 0); if (r < .97) a.run(zeit * 17); else a.arms(-.3, .5).atme(t, 3).G.position.y -= .25 * sm((t - .8) / .3);
    kamera([-3, 1.4, 11], [-1, 2.2, 1], { nach: [-1.5, 2.4, 13.4], aufNach: [-.6, 3, 1], k: ease(t / 1.4) }); return A;
  },
  '03': ({ t, p }) => { leer(); lA.position.set(0, 14.6, -5); lA.op(.28 * sm(t / .5)); kamera([0, 2.2, 15], [0, 4.5, -6], { nach: [0, 2.6, 12], k: sm(p) }); return A; },
  '04': ({ t, p }) => { leer(); lA.position.set(.1, 14.6, .2); lA.op(.15); const z = ease((t - .1) / .3); a.at(0, 0, 0).face(t < 1.6 ? 1 : 6, t < .6 ? 2 : 0).arms(mix(-.2, -2.3, z) + Math.sin(t * 24) * .03, mix(.2, 2.3, z)); nah(a, { d: mix(11.5, 9, ease(p * 1.4)), x: .8, blick: .6 }); return A; },
  '05': ({ t, mund }) => {
    leer(); lA.position.set(-1, 14.6, 0); lA.op(.1); const z = ease((t - .35) / .22); e.at(1.55, 0, -.7, .97, -1).face(t > .5 ? 1 : 0, 0).arms(-.2, .25); e.G.position.x += .35 * ease((t - .6) / .3); a.at(-1.05, 0, .4).face(3, mund).arms(-.5 + Math.sin(t * 9) * .25, mix(.2, 1.62, z) + Math.sin(t * 15) * .05);
    kamera([-1.8, 2.6, 11.5], [0, 2.8, 0], { nach: [-.4, 2.7, 13], aufNach: [.05, 2.7, 0], k: ease(t / 1) }); return A;
  },
  '06': ({ t, p, mund }) => { leer(); lA.position.set(0, 14.6, -.6); lA.op(.13); a.at(0, 0, 0).face(t < 1.4 ? 3 : 6, mund).arms(-1.1 + Math.sin(t * 7) * .3, 1.1 - Math.sin(t * 7 + 1) * .3); a.kopf.rotation.z = Math.sin(t * 8) * .07; nah(a, { d: mix(7, 5.6, sm(p)), x: .7, blick: .7 }); return A; },
  '07': ({ t, p }) => { leer(); a.at(-1.5, 0, -2.6, 1, -1).hinten().arms(-.15, .15); e.at(.45, 0, 1.2).face(t < 1 ? 1 : 5, 0).arms(-.1, .1); e.kopf.rotation.z = -.1 * sm((t - 1) / .6); kamera([1.6, 3.3, 9.4], [.1, 3, 0], { nach: [.3, 3.2, 8], k: sm(p) }); return A; },
  '08': ({ t, mund }) => {
    leer(); sch.visible = ast.visible = true; sch.scale.set(-1, 1 + Math.sin(t * 5) * .04, 1); const z = ease((t - .15) / .25); e.at(-1.15, 0, .2).face(t < 1.6 ? 1 : 5, mund).arms(-.4 + Math.sin(t * 8) * .2, mix(.2, 2.05, z) + Math.sin(t * 13) * .05);
    kamera([-2, 2.6, 10], [0, 3, 1], { nach: [.5, 3.1, 13.4], aufNach: [.5, 3.1, 1], k: ease(t / 1.1) }); return A;
  },
  '09': ({ t, p }) => { leer(); const z = sm((t - .5) / .7); a.at(-1.15, 0, 0, 1, -1).face(z > .5 ? 5 : 2, 0).arms(1.3, -1.25); e.at(1.15, 0, 0).face(z > .5 ? 5 : 2, 0).arms(1.3, -1.25); a.kopf.rotation.z = e.kopf.rotation.z = -.12 * z; kamera([0, 2.6, 10.5], [0, 2.6, 0], { nach: [0, 3.4, 15], aufNach: [0, 2.9, 0], k: ease(p) }); return A; },
  '10': ({ t, p }) => { leerB(); lB.position.set(0, 15, -8); lB.op(.3 * sm(t / 1.2)); kamera([0, 1.4, 12], [0, 9, -12], { nach: [0, 1.6, 11.4], k: sm(p) }); return B; },
  '11': ({ t, p }) => {
    leerB(); sitz.visible = true; lB.position.set(0, 14.6, -.2); lB.op(.16 * sm((t - 1.5) / 2)); a1.at(-1.15, .15, .2).sitzt().face(5, 0).arms(.45, -.3).atme(t); e1.at(1.15, .15, .2, .96, -1).sitzt().face(5, 0).arms(.45, -.3).atme(t + 1);
    kamera([0, 3.4, 13.5], [0, 2.6, 0], { nach: [0, 2.9, 11.4], k: sm(p) }); return B;
  },
  '12': ({ t, p }) => { leerB(); stange.visible = true; felle.forEach((f, i) => { f.visible = true; f.rotation.z = Math.sin(t * 1.6 + i) * .05; f.scale.setScalar(1.25 * ease((t - .1 - i * .3) / .35) + .001); }); lB.position.set(0, 14.9, .4); lB.op(.2); kamera([-1.2, 3.4, 13], [0, 3, .4], { nach: [.3, 3.2, 12.6], k: sm(p) }); return B; },
  '13': ({ t, p }) => { leerB(); lB.position.set(0, 14.6, 0); lB.op(.13); a2.at(-1.1, 0, 0).face(t < 1 ? 5 : 3, t < 1 ? 0 : 4).arms(-.15, .35).atme(t); e2.at(1.1, 0, .05, .96, -1).face(t < 1.3 ? 5 : 3, t < 1.3 ? 0 : 4).arms(-.15, .35).atme(t + 1); kamera([0, 3, 12.5], [0, 2.6, 0], { nach: [0, 2.8, 10.8], k: sm(p) }); return B; },
  '14': ({ t, p }) => {
    leerB(); sonne.visible = true; const g = t * 1.1; a2.at(-1.05, 0, mix(1, -6, sm(p))).hinten().run(t * 6, .32); e2.at(1.05, 0, mix(1, -6, sm(p)), .96).hinten().run(t * 6 + 1.5, .32); for (const m of [a2, e2]) m.G.rotation.z = 0;
    a2.arms(-.25, 1.15); e2.arms(-1.15, .25); kamera([0, 3.2, 12], [0, 4, -8], { nach: [0, 4.2, 9.5], aufNach: [0, 5, -14], k: sm(p) }); return B;
  },
};
