// Grundriss der Villa: Zimmer, Mauern, Plätze und Laufwege. Reine Daten und Berechnung, ohne 3D.
// x nach rechts, z nach vorn. Zimmer rechnen örtlich: Mitte = 0/0, +z zeigt zur Tür (zum Hof).
export const OG = 3.8, TIEF = 7.2;
/** Achsen der Villa. AX, HZ, VZ: Aussenmauern. GX, GZ: Mauern zwischen Zimmern und Gang. HX, HOF: Arkaden am Hof. BZ: Brunnen. */
export const AX = 17.7, GX = 10.5, HX = 8.2, HZ = -15.8, GZ = -8.6, HOF = -6.3, VZ = 10.4, BZ = 1.6;
/** Freitreppen: Mitte ±x, halbe Breite b, oberste und unterste Kante. */
export const STIEGE = { x: 7.2, b: 0.8, oben: -6.02, bis: 1.6 };
const P2 = Math.PI / 2;
/** w Breite, tx Tür, a Arbeitsplatz [x, z, Blick, sitzt], via Weg zum Platz, u Übergabeort, m Ablage der Mappe [x, Höhe, z]. */
export const RAUM = {
  skript: { name: 'Bibliothek', e: 0, x: -12.95, z: -12.2, w: 9.5, d: 0, tx: 3.6, a: [-0.6, -0.48, 0, 1], via: [[1.1, -0.6]], u: [-0.2, 1.25], m: [-0.2, 0.83, 0.55] },
  studio: { name: 'Atelier', e: 0, x: -4.1, z: -12.2, w: 8.2, d: 0, tx: 0, a: [-0.25, -0.7, -P2, 0], via: [[0.2, 0.4]], u: [1.55, 0.85], m: [1.55, 0.8, 0.1] },
  schnitt: { name: 'Kinoraum', e: 0, x: 4.1, z: -12.2, w: 8.2, d: 0, tx: 0, a: [0.22, -0.6, -P2, 1], via: [[1.1, 0.5], [1.1, -0.6]], u: [-0.45, 1.05], m: [-0.45, 0.83, 0.4] },
  pruefung: { name: 'Lesezimmer', e: 0, x: 12.95, z: -12.2, w: 9.5, d: 0, tx: -3.6, a: [0.4, -0.55, 0, 0], via: [[-1.2, -0.6]], u: [0, 1.25], m: [-0.1, 1.01, 0.5] },
  credits: { name: 'Tresorzimmer', e: 0, x: -14.1, z: -5.1, w: 7, d: P2, tx: 0, a: [0, -0.63, 0, 1], via: [[-1.55, 1.3], [-1.55, -0.75]], u: [0.3, 1.1], m: [0.3, 0.83, 0.35] },
  shop: { name: 'Ladenzimmer', e: 0, x: 14.1, z: -5.4, w: 6.4, d: -P2, tx: 0, a: [0, -0.55, 0, 0], via: [[1.45, 1.2], [1.45, -0.7]] },
  shorts: { name: 'Handystudio', e: 0, x: 14.1, z: 0.95, w: 6.3, d: -P2, tx: 0, a: [0.45, -0.6, -P2, 0], via: [[0.4, 0.6]] },
  plan: { name: 'Kartenzimmer', e: 1, x: -12.95, z: -12.2, w: 9.5, d: 0, tx: 3.6, a: [-0.4, -0.62, 0, 0], via: [[1.4, -0.7]], u: [0, 1.25], m: [0.3, 1.01, 0.5] },
  analyse: { name: 'Sternwarte', e: 1, x: 4.1, z: -12.2, w: 8.2, d: 0, tx: 0, a: [0, -0.45, -2.3, 0], via: [[0.1, 0.7]] },
  upload: { name: 'Sendezimmer', e: 1, x: 12.95, z: -12.2, w: 9.5, d: 0, tx: -3.6, a: [0.5, -0.48, 0, 1], via: [[-1.2, -0.6]], u: [0.1, 1.25], m: [0, 0.83, 0.55] },
  community: { name: 'Postzimmer', e: 1, x: 14.1, z: -5.4, w: 6.4, d: -P2, tx: 0, a: [0, -0.63, 0, 1], via: [[1.5, 1.2], [1.5, -0.75]] },
  chef: { name: 'Chefzimmer', e: 1, x: -4.1, z: -12.2, w: 8.2, d: 0, tx: 0 },
  salon: { name: 'Salon', e: 0, x: -14.1, z: 4.4, w: 12, d: P2, tx: 0 },
  kueche: { name: 'Küche', e: 0, x: 14.1, z: 7.25, w: 6.3, d: -P2, tx: 0 },
  uhren: { name: 'Uhrenzimmer', e: 1, x: -14.1, z: -5.1, w: 7, d: P2, tx: 0 },
  frei1: { name: 'Freies Zimmer 1', e: 1, x: -14.1, z: 1.4, w: 6, d: P2, tx: 0, frei: 1 },
  frei2: { name: 'Freies Zimmer 2', e: 1, x: -14.1, z: 7.4, w: 6, d: P2, tx: 0, frei: 1 },
  frei3: { name: 'Freies Zimmer 3', e: 1, x: 14.1, z: 0.95, w: 6.3, d: -P2, tx: 0, frei: 1 },
  frei4: { name: 'Freies Zimmer 4', e: 1, x: 14.1, z: 7.25, w: 6.3, d: -P2, tx: 0, frei: 1 },
};
/** Die Kapelle im Garten: kein Zimmer der Villa, aber begehbar. w und tief innen gemessen, y Boden, hoch bis zur Traufe. */
export const KAPELLE = { name: 'Kapelle', e: 0, x: 27.2, z: 0.5, w: 4.4, tief: 7.4, d: 0, tx: 0, y: 0.2, hoch: 3.2 };
export const mass = id => (id === 'kapelle' ? KAPELLE : RAUM[id]);
/** Leere Zimmer für spätere Agenten: zieht jemand ein, frei streichen, Arbeitsplatz a eintragen und in zimmer.js einrichten. */
export const FREI = Object.keys(RAUM).filter(id => RAUM[id].frei);
export const AGENTEN = ['plan', 'credits', 'skript', 'studio', 'schnitt', 'pruefung', 'upload', 'shorts', 'analyse', 'community', 'shop'];
export const RUNDGANG = ['skript', 'studio', 'schnitt', 'pruefung', 'shop', 'shorts', 'credits', 'uhren', 'plan', 'chef', 'analyse', 'upload', 'community', 'kapelle'];
/** Räume ohne Schild und ohne Eintrag in der Zimmerliste (Besitzer 30.12.2026): Sie gehören zur Villa, benutzt werden sie im Bild und im Rundgang. */
export const OHNE_SCHILD = ['kueche', 'salon', 'frei1', 'frei2', 'frei3', 'frei4'];
export const hoehe = e => e ? OG : 0;
/** Örtlich im Zimmer → Villa. */
export function welt(id, x, z, y = 0) { const r = mass(id), c = Math.cos(r.d), s = Math.sin(r.d); return [r.x + x * c + z * s, hoehe(r.e) + (r.y || 0) + y, r.z - x * s + z * c]; }
export function raumBei(x, z, e) { return Object.keys(RAUM).find(id => { const r = RAUM[id], q = Math.abs(Math.sin(r.d)) > 0.5, b = q ? TIEF : r.w, t = q ? r.w : TIEF; return r.e === e && Math.abs(x - r.x) < b / 2 && Math.abs(z - r.z) < t / 2; }) || null; }

// ---- Mauern: [Ebene, x1, z1, x2, z2, Öffnungen]. Öffnung: [Stelle, Breite, 't' Tür | 'f' Fenster]
const t = (p, b = 1.2) => [p, b, 't'], f = (p, b = 1.15) => [p, b, 'f'];
// Hof innen x ±8.2, Gänge 2.3 breit, Seitenflügel ab x ±10.5.
const HINTEN = [[-AX, -HX, [], [-16.2, -11.2]], [-HX, 0, [-5.3], [-6.6, -1.6]], [0, HX, [], [2.6]], [HX, AX, [15.9], [11.6, 15.9]]], TUER = [-9.35, -4.1, 4.1, 9.35];
/** Wand zum Hof. Jenseits von ±GX trennt sie zwei Zimmer, darum dort geteilt: Ein Stück mit zwei Farben auf einer Seite würde flackern. */
const hofwand = (e, a, b, tuer) => a < -GX ? [[e, a, GZ, -GX, GZ, []], [e, -GX, GZ, b, GZ, [t(tuer, 1.3)]]] : b > GX ? [[e, a, GZ, GX, GZ, [t(tuer, 1.3)]], [e, GX, GZ, b, GZ, []]] : [[e, a, GZ, b, GZ, [t(tuer, 1.3)]]];
const reihe = e => HINTEN.flatMap(([a, b, ...fen], i) => [[e, a, HZ, b, HZ, fen[e].map(p => f(p, i === 3 ? 0.95 : 1.15))], ...hofwand(e, a, b, TUER[i]), ...(i ? [[e, a, HZ, a, GZ, []]] : [])]);
const L1 = -1.6, L2 = 4.4, R1 = -2.2, R2 = 4.1;   // Zwischenmauern links und rechts
export const MAUERN = [
  ...reihe(0), ...reihe(1),
  [0, -AX, HZ, -AX, GZ, []], [1, -AX, HZ, -AX, GZ, [f(-14.2, 1.2)]], [0, AX, HZ, AX, GZ, [f(-12.2, 1.5)]], [1, AX, HZ, AX, GZ, [f(-12.2, 1.5)]],
  [0, -AX, GZ, -AX, L1, [f(-5.02, 0.8)]], [0, -AX, L1, -AX, VZ, []], [0, -GX, GZ, -GX, L1, [t(-5.1, 1.3)]], [0, -GX, L1, -GX, VZ, [f(1.0), t(4.4, 2.0), f(7.8)]],
  [0, -AX, L1, -GX, L1, []], [0, -AX, VZ, -GX, VZ, [f(-15.6), f(-12.8)]],
  [0, AX, GZ, AX, R1, []], [0, AX, R1, AX, R2, [f(1.2, 1.1)]], [0, AX, R2, AX, VZ, [f(6.5, 1.1)]],
  [0, GX, GZ, GX, R1, [t(-5.4, 1.3)]], [0, GX, R1, GX, R2, [t(0.95, 1.3)]], [0, GX, R2, GX, VZ, [t(7.25, 1.3)]],
  [0, GX, R1, AX, R1, []], [0, GX, R2, AX, R2, []], [0, GX, VZ, AX, VZ, [f(12.8), f(15.6)]],
  [1, AX, GZ, AX, R1, []], [1, GX, GZ, GX, R1, [t(-5.4, 1.3)]], [1, GX, R1, AX, R1, []],
  // Obergeschoss der Seitenflügel
  [1, -AX, GZ, -AX, L1, []], [1, -AX, L1, -AX, L2, [f(1.4, 1.1)]], [1, -AX, L2, -AX, VZ, [f(7.4, 1.1)]], [1, -AX, VZ, -GX, VZ, [f(-15.6), f(-12.8)]],
  [1, -GX, GZ, -GX, L1, [t(-5.1, 1.3)]], [1, -GX, L1, -GX, L2, [t(1.4, 1.3)]], [1, -GX, L2, -GX, VZ, [t(7.4, 1.3)]], [1, -AX, L1, -GX, L1, []], [1, -AX, L2, -GX, L2, []],
  [1, AX, R1, AX, R2, [f(0.95, 1.1)]], [1, AX, R2, AX, VZ, [f(7.25, 1.1)]], [1, GX, VZ, AX, VZ, [f(12.8), f(15.6)]],
  [1, GX, R1, GX, R2, [t(0.95, 1.3)]], [1, GX, R2, GX, VZ, [t(7.25, 1.3)]], [1, GX, R2, AX, R2, []],
];

// ---- Pausenplätze: art, Blick in der Villa, sitzt, draussen (bei Wetter geschlossen)
const PAUSE = {};
const imRaum = (n, id, x, z, b, art, sitzt, via = []) => { PAUSE[n] = { p: welt(id, x, z), b: b + RAUM[id].d, art, sitzt, raum: id, via: via.map(q => welt(id, ...q)) }; };
imRaum('k1', 'kueche', -0.75, 0.2, P2, 'kaffee', 1, [[-1.1, 1.3]]); imRaum('k2', 'kueche', 0.95, 0.2, -P2, 'kaffee', 1, [[1.2, 1.3]]); imRaum('k3', 'kueche', -1.62, -1.72, 2.2, 'kaffee', 0, [[-1.45, 1.2]]); imRaum('k4', 'kueche', -0.75, -2.45, Math.PI, 'spuelen', 0, [[-1.45, 1.2], [-1.3, -1.5]]);
imRaum('s1', 'salon', -2.55, -0.55, P2, 'reden', 1, [[-1.75, 1.5], [-1.75, -0.55]]); imRaum('s2', 'salon', -2.55, 0.45, P2, 'reden', 1, [[-1.75, 1.5], [-1.75, 0.45]]);
imRaum('s3', 'salon', 2.05, -0.3, -P2, 'lesen', 1, [[1.3, 1.2], [1.3, -0.3]]); imRaum('s4', 'salon', -0.65, -1.35, 2.7, 'kaffee', 0, [[-1.1, 0.8]]); imRaum('s5', 'salon', 2.7, -1.45, Math.PI, 'schauen', 0, [[2.95, 1.2]]);
const frei = (n, x, y, z, b, art, sitzt, an, draussen = 0, via = [], mehr = {}) => { PAUSE[n] = { p: [x, y, z], b, art, sitzt, an, draussen, via, ...mehr }; };
frei('a1', -5.6, 0, 9.35, P2, 'reden', 0, 'v1'); frei('a2', -4.65, 0, 9.35, -P2, 'reden', 0, 'v1');
frei('g1', -1.8, OG, -6.58, 0, 'kaffee', 0, 'og1'); frei('g2', 1.8, OG, -6.58, 0, 'schauen', 0, 'og2'); frei('g3', 8.58, OG, -3.2, -P2, 'kaffee', 0, 'og3');
frei('h1', -5.05, 0, -4.4, 0, 'reden', 1, 'hof1'); frei('h2', -4.15, 0, -4.4, 0, 'reden', 1, 'hof1');
frei('h3', 3.6, 0, -3.4, 0.5, 'giessen', 0, 'hof2'); frei('h4', 4.5, 0, 5.6, 0.5, 'giessen', 0, 'v2');
frei('t1', -19.05, 0, 1.2, -P2, 'ausruhen', 1, 'gart2', 1); frei('t2', -19.05, 0, 3.6, -P2, 'lesen', 1, 'gart2', 1);
// Poolrand: Füsse im Wasser. Im Garten: im Winter durch den Schnee, sonst auf dem Rasen
frei('t4', -21.56, 0, 2.4, -P2, 'planschen', 1, 'gart2', 1, [[-20.6, 0, 6.2], [-20.6, 0, 2.4]], { rand: 1 });
frei('t3', -8.4, 0, 17.6, Math.PI - 0.35, 'schauen', 0, 'gart0', 1, [[-8.8, 0, 15]], { winter: 'schnee' }); frei('t5', 8.8, 0, 18.6, Math.PI + 0.35, 'schauen', 0, 'tor', 1, [[6.4, 0, 15], [8.6, 0, 15.8]], { winter: 'schnee' });
export { PAUSE };

// ---- Wegnetz: Knoten mit Ort, Kanten sind gerade und frei
export const ORT = {}, NETZ = {};
const ort = (n, p) => { ORT[n] = p; NETZ[n] ||= []; return n; };
const kante = (a, b) => { NETZ[a].push(b); NETZ[b].push(a); };
const kette = l => l.slice(1).forEach((b, i) => kante(l[i], b));
const gang = (namen, achse) => kette([...namen].sort((a, b) => ORT[a][achse] - ORT[b][achse]));
for (const [n, x, z] of [['hl', -9.4, -7.4], ['hr', 9.4, -7.4], ['vl', -9.4, 9.5], ['vr', 9.4, 9.5], ['v0', 0, 9.5], ['v1', -4.9, 9.5], ['v2', 3.8, 9.5], ['l1', -9.4, 4.4], ['r1', 9.4, 4.35], ['hof1n', -3.28, -7.4], ['hof2n', 3.28, -7.4]]) ort(n, [x, 0, z]);
for (const [n, x, z] of [['ohl', -9.4, -7.4], ['ohr', 9.4, -7.4], ['og1', -1.8, -7.4], ['og2', 1.8, -7.4], ['og3', 9.4, -3.2], ['otl', -STIEGE.x, -7.4], ['otr', STIEGE.x, -7.4]]) ort(n, [x, OG, z]);
for (const id of Object.keys(RAUM)) { const r = RAUM[id]; ort(`d:${id}`, welt(id, r.tx, TIEF / 2 + 1.1)); ort(`i:${id}`, welt(id, r.tx, TIEF / 2 - 0.75)); kante(`d:${id}`, `i:${id}`); }
const tuer = l => l.map(id => `d:${id}`);
gang(['hl', 'hr', 'hof1n', 'hof2n', ...tuer(['studio', 'schnitt'])], 0); gang(['vl', 'v1', 'v0', 'v2', 'vr'], 0);
gang(['hl', 'l1', 'vl', ...tuer(['credits'])], 2); gang(['hr', 'r1', 'vr', ...tuer(['shop', 'shorts', 'kueche'])], 2);
kante('d:skript', 'hl'); kante('d:pruefung', 'hr'); kante('d:plan', 'ohl'); kante('d:upload', 'ohr'); kante('d:salon', 'l1');
gang(['ohl', 'ohr', 'og1', 'og2', 'otl', 'otr', ...tuer(['chef', 'analyse'])], 0); gang(['ohr', 'og3', ...tuer(['community', 'frei3', 'frei4'])], 2); gang(['ohl', ...tuer(['uhren', 'frei1', 'frei2'])], 2);
for (const [s, x, g] of [['l', -STIEGE.x, 'l1'], ['r', STIEGE.x, 'r1']]) { ort(`t${s}o`, [x, OG, STIEGE.oben]); ort(`t${s}u`, [x, 0, STIEGE.bis]); ort(`t${s}f`, [x, 0, 4.4]); kette([`ot${s}`, `t${s}o`, `t${s}u`, `t${s}f`, g]); }
ort('hof1', [-3.28, 0, -3.5]); kante('hof1n', 'hof1'); ort('hof2', [3.28, 0, -4.1]); kante('hof2n', 'hof2');
ort('tor', [0, 0, 12.6]); kante('v0', 'tor'); ort('gart1', [-18.9, 0, 12.6]); ort('gart0', [-8.6, 0, 12.6]); kette(['tor', 'gart0', 'gart1']); ort('gart2', [-18.4, 0, 6.2]); kante('gart1', 'gart2');
function platz(n, p, via, von) { const l = [von, ...via.map((q, i) => ort(`${n}/${i}`, q)), ort(n, p)]; kette(l); }
for (const id of AGENTEN) { const r = RAUM[id]; platz(`a:${id}`, welt(id, r.a[0], r.a[1]), r.via.map(q => welt(id, ...q)), `i:${id}`); if (r.u) { platz(`u:${id}`, welt(id, ...r.u), [], `i:${id}`); } }
for (const [n, p] of Object.entries(PAUSE)) platz(`p:${n}`, p.p, p.via, p.raum ? `i:${p.raum}` : p.an);
// Katze: eigene Ruheplätze
export const KATZE = ['z:kissen', 'z:brunnen', 'z:teppich', 'z:kueche'];
platz('z:kissen', welt('chef', 1.7, 0.9), [], 'i:chef'); platz('z:brunnen', [-1.1, 0, 5.4], [], 'v0'); platz('z:teppich', welt('salon', 0.3, 0.6), [], 'i:salon'); platz('z:kueche', welt('kueche', 1.5, 1.4), [], 'i:kueche');

const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Kürzester Weg als Knotenliste samt Länge (Dijkstra). */
export function route(von, nach) {
  const w = { [von]: 0 }, vor = {}, offen = new Set([von]);
  while (offen.size) {
    let n = null; for (const o of offen) if (n === null || w[o] < w[n]) n = o;
    if (n === nach) break; offen.delete(n);
    for (const m of NETZ[n]) { const l = w[n] + abstand(ORT[n], ORT[m]); if (l < (w[m] ?? Infinity)) { w[m] = l; vor[m] = n; offen.add(m); } }
  }
  const knoten = [nach]; while (knoten[0] !== von) knoten.unshift(vor[knoten[0]]);
  return { knoten, laenge: w[nach] };
}
/** Weg für jemanden, der bei pos zwischen zwei Knoten steht: weitergehen oder umkehren, was kürzer ist. */
export function wegAb(pos, letzter, naechster, ziel) {
  if (!naechster || naechster === letzter) return route(letzter, ziel).knoten.slice(abstand(pos, ORT[letzter]) < 0.02 ? 1 : 0);
  const a = route(letzter, ziel), b = route(naechster, ziel);
  return abstand(pos, ORT[letzter]) + a.laenge < abstand(pos, ORT[naechster]) + b.laenge ? a.knoten : b.knoten;
}
