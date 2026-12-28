// Grundriss der Villa: Zimmer, Mauern, Plätze und Laufwege. Reine Daten und Berechnung, ohne 3D.
// x nach rechts, z nach vorn. Zimmer rechnen örtlich: Mitte = 0/0, +z zeigt zur Tür (zum Hof).
export const OG = 3.8, TIEF = 6;
const P2 = Math.PI / 2;
/** w Breite, tx Tür, a Arbeitsplatz [x, z, Blick, sitzt], via Weg zum Platz, u Übergabeort, m Ablage der Mappe [x, Höhe, z]. */
export const RAUM = {
  skript: { name: 'Bibliothek', e: 0, x: -10.2, z: -10, w: 7.6, d: 0, tx: 3, a: [-0.6, -0.48, 0, 1], via: [[1.1, -0.6]], u: [-0.2, 1.25], m: [-0.2, 0.83, 0.55] },
  studio: { name: 'Atelier', e: 0, x: -3.2, z: -10, w: 6.4, d: 0, tx: 0, a: [-0.25, -0.7, -P2, 0], via: [[0.2, 0.4]], u: [1.55, 0.85], m: [1.55, 0.8, 0.1] },
  schnitt: { name: 'Kinoraum', e: 0, x: 3.2, z: -10, w: 6.4, d: 0, tx: 0, a: [0.22, -0.6, -P2, 1], via: [[1.1, 0.5], [1.1, -0.6]], u: [-0.45, 1.05], m: [-0.45, 0.83, 0.4] },
  pruefung: { name: 'Lesezimmer', e: 0, x: 10.2, z: -10, w: 7.6, d: 0, tx: -3, a: [0.4, -0.55, 0, 0], via: [[-1.2, -0.6]], u: [0, 1.25], m: [-0.1, 1.01, 0.5] },
  credits: { name: 'Tresorzimmer', e: 0, x: -11, z: -4.2, w: 5.6, d: P2, tx: 0, a: [0, -0.63, 0, 1], via: [[-1.55, 1.3], [-1.55, -0.75]], u: [0.3, 1.1], m: [0.3, 0.83, 0.35] },
  shop: { name: 'Ladenzimmer', e: 0, x: 11, z: -4.5, w: 5, d: -P2, tx: 0, a: [0, -0.55, 0, 0], via: [[1.45, 1.2], [1.45, -0.7]] },
  shorts: { name: 'Handystudio', e: 0, x: 11, z: 0.5, w: 5, d: -P2, tx: 0, a: [0.45, -0.6, -P2, 0], via: [[0.4, 0.6]] },
  plan: { name: 'Kartenzimmer', e: 1, x: -10.2, z: -10, w: 7.6, d: 0, tx: 3, a: [-0.4, -0.62, 0, 0], via: [[1.4, -0.7]], u: [0, 1.25], m: [0.3, 1.01, 0.5] },
  analyse: { name: 'Sternwarte', e: 1, x: 3.2, z: -10, w: 6.4, d: 0, tx: 0, a: [0, -0.45, -2.3, 0], via: [[0.1, 0.7]] },
  upload: { name: 'Sendezimmer', e: 1, x: 10.2, z: -10, w: 7.6, d: 0, tx: -3, a: [0.5, -0.48, 0, 1], via: [[-1.2, -0.6]], u: [0.1, 1.25], m: [0, 0.83, 0.55] },
  community: { name: 'Postzimmer', e: 1, x: 11, z: -4.5, w: 5, d: -P2, tx: 0, a: [0, -0.63, 0, 1], via: [[1.5, 1.2], [1.5, -0.75]] },
  chef: { name: 'Chefzimmer', e: 1, x: -3.2, z: -10, w: 6.4, d: 0, tx: 0 },
  salon: { name: 'Salon', e: 0, x: -11, z: 3.3, w: 9.4, d: P2, tx: 0 },
  kueche: { name: 'Küche', e: 0, x: 11, z: 5.5, w: 5, d: -P2, tx: 0 },
  uhren: { name: 'Uhrenzimmer', e: 1, x: -11, z: -4.2, w: 5.6, d: P2, tx: 0 },
  frei1: { name: 'Freies Zimmer 1', e: 1, x: -11, z: 0.95, w: 4.7, d: P2, tx: 0, frei: 1 },
  frei2: { name: 'Freies Zimmer 2', e: 1, x: -11, z: 5.65, w: 4.7, d: P2, tx: 0, frei: 1 },
  frei3: { name: 'Freies Zimmer 3', e: 1, x: 11, z: 0.5, w: 5, d: -P2, tx: 0, frei: 1 },
  frei4: { name: 'Freies Zimmer 4', e: 1, x: 11, z: 5.5, w: 5, d: -P2, tx: 0, frei: 1 },
};
/** Die Kapelle im Garten: kein Zimmer der Villa, aber begehbar. w und tief innen gemessen, y Boden, hoch bis zur Traufe. */
export const KAPELLE = { name: 'Kapelle', e: 0, x: 22.5, z: 0.5, w: 4.4, tief: 7.4, d: 0, tx: 0, y: 0.2, hoch: 3.2 };
export const mass = id => (id === 'kapelle' ? KAPELLE : RAUM[id]);
/** Leere Zimmer für spätere Agenten: zieht jemand ein, frei streichen, Arbeitsplatz a eintragen und in zimmer.js einrichten. */
export const FREI = Object.keys(RAUM).filter(id => RAUM[id].frei);
export const AGENTEN = ['plan', 'credits', 'skript', 'studio', 'schnitt', 'pruefung', 'upload', 'shorts', 'analyse', 'community', 'shop'];
export const RUNDGANG = ['skript', 'studio', 'schnitt', 'pruefung', 'shop', 'shorts', 'kueche', 'salon', 'credits', 'uhren', 'plan', 'chef', 'analyse', 'upload', 'community', 'kapelle', 'frei1', 'frei2', 'frei3', 'frei4'];
export const hoehe = e => e ? OG : 0;
/** Örtlich im Zimmer → Villa. */
export function welt(id, x, z, y = 0) { const r = mass(id), c = Math.cos(r.d), s = Math.sin(r.d); return [r.x + x * c + z * s, hoehe(r.e) + (r.y || 0) + y, r.z - x * s + z * c]; }
export function raumBei(x, z, e) { return Object.keys(RAUM).find(id => { const r = RAUM[id], q = Math.abs(Math.sin(r.d)) > 0.5, b = q ? TIEF : r.w, t = q ? r.w : TIEF; return r.e === e && Math.abs(x - r.x) < b / 2 && Math.abs(z - r.z) < t / 2; }) || null; }

// ---- Mauern: [Ebene, x1, z1, x2, z2, Öffnungen]. Öffnung: [Stelle, Breite, 't' Tür | 'f' Fenster]
const t = (p, b = 1.2) => [p, b, 't'], f = (p, b = 1.15) => [p, b, 'f'];
// Aussenmass x ±14, z -13 bis 8. Hof innen x ±6.4, Gänge 1.6 breit, Seitenflügel ab x ±8.
const HINTEN = [[-14, -6.4, [], [-12.9, -8.7]], [-6.4, 0, [-4.1], [-5.2, -1.2]], [0, 6.4, [], [2.0]], [6.4, 14, [12.6], [9.0, 12.6]]], TUER = [-7.2, -3.2, 3.2, 7.2];
const reihe = e => HINTEN.flatMap(([a, b, ...fen], i) => [[e, a, -13, b, -13, fen[e].map(p => f(p, i === 3 ? 0.95 : 1.15))], [e, a, -7, b, -7, [t(TUER[i])]], ...(i ? [[e, a, -13, a, -7, []]] : [])]);
export const MAUERN = [
  ...reihe(0), ...reihe(1),
  [0, -14, -13, -14, -7, []], [1, -14, -13, -14, -7, [f(-11.7, 1.2)]], [0, 14, -13, 14, -7, [f(-10, 1.5)]], [1, 14, -13, 14, -7, [f(-10, 1.5)]],
  [0, -14, -7, -14, -1.4, [f(-4.12, 0.8)]], [0, -14, -1.4, -14, 8, []], [0, -8, -7, -8, -1.4, [t(-4.2)]], [0, -8, -1.4, -8, 8, [f(0.7), t(3.3, 1.8), f(5.9)]],
  [0, -14, -1.4, -8, -1.4, []], [0, -14, 8, -8, 8, [f(-12), f(-10)]],
  [0, 14, -7, 14, -2, []], [0, 14, -2, 14, 3, [f(0.75, 1.1)]], [0, 14, 3, 14, 8, [f(4.75, 1.1)]],
  [0, 8, -7, 8, -2, [t(-4.5)]], [0, 8, -2, 8, 3, [t(0.5)]], [0, 8, 3, 8, 8, [t(5.5)]],
  [0, 8, -2, 14, -2, []], [0, 8, 3, 14, 3, []], [0, 8, 8, 14, 8, [f(10), f(12)]],
  [1, 14, -7, 14, -2, []], [1, 8, -7, 8, -2, [t(-4.5)]], [1, 8, -2, 14, -2, []],
  // Obergeschoss der Seitenflügel
  [1, -14, -7, -14, -1.4, []], [1, -14, -1.4, -14, 3.3, [f(0.95, 1.1)]], [1, -14, 3.3, -14, 8, [f(5.65, 1.1)]], [1, -14, 8, -8, 8, [f(-12), f(-10)]],
  [1, -8, -7, -8, -1.4, [t(-4.2)]], [1, -8, -1.4, -8, 3.3, [t(0.95)]], [1, -8, 3.3, -8, 8, [t(5.65)]], [1, -14, -1.4, -8, -1.4, []], [1, -14, 3.3, -8, 3.3, []],
  [1, 14, -2, 14, 3, [f(0.5, 1.1)]], [1, 14, 3, 14, 8, [f(5.5, 1.1)]], [1, 8, 8, 14, 8, [f(10), f(12)]],
  [1, 8, -2, 8, 3, [t(0.5)]], [1, 8, 3, 8, 8, [t(5.5)]], [1, 8, 3, 14, 3, []],
];

// ---- Pausenplätze: art, Blick in der Villa, sitzt, draussen (bei Wetter geschlossen)
const PAUSE = {};
const imRaum = (n, id, x, z, b, art, sitzt, via = []) => { PAUSE[n] = { p: welt(id, x, z), b: b + RAUM[id].d, art, sitzt, raum: id, via: via.map(q => welt(id, ...q)) }; };
imRaum('k1', 'kueche', -0.75, 0.2, P2, 'kaffee', 1, [[-1.1, 1.3]]); imRaum('k2', 'kueche', 0.95, 0.2, -P2, 'kaffee', 1, [[1.2, 1.3]]); imRaum('k3', 'kueche', -1.62, -1.12, 2.2, 'kaffee', 0, [[-1.45, 1.2]]); imRaum('k4', 'kueche', -0.75, -1.85, Math.PI, 'spuelen', 0, [[-1.45, 1.2], [-1.3, -0.9]]);
imRaum('s1', 'salon', -2.55, -0.55, P2, 'reden', 1, [[-1.75, 1.5], [-1.75, -0.55]]); imRaum('s2', 'salon', -2.55, 0.45, P2, 'reden', 1, [[-1.75, 1.5], [-1.75, 0.45]]);
imRaum('s3', 'salon', 2.05, -0.3, -P2, 'lesen', 1, [[1.3, 1.2], [1.3, -0.3]]); imRaum('s4', 'salon', -0.65, -1.35, 2.7, 'kaffee', 0, [[-1.1, 0.8]]); imRaum('s5', 'salon', 2.7, -1.45, Math.PI, 'schauen', 0, [[2.95, 1.2]]);
const frei = (n, x, y, z, b, art, sitzt, an, draussen = 0, via = [], mehr = {}) => { PAUSE[n] = { p: [x, y, z], b, art, sitzt, an, draussen, via, ...mehr }; };
frei('a1', -4.6, 0, 7.05, P2, 'reden', 0, 'v1'); frei('a2', -3.65, 0, 7.05, -P2, 'reden', 0, 'v1');
frei('g1', -1.5, OG, -5.68, 0, 'kaffee', 0, 'og1'); frei('g2', 1.5, OG, -5.68, 0, 'schauen', 0, 'og2'); frei('g3', 6.78, OG, -2.9, -P2, 'kaffee', 0, 'og3');
frei('h1', -4.35, 0, -3.8, 0, 'reden', 1, 'hof1'); frei('h2', -3.45, 0, -3.8, 0, 'reden', 1, 'hof1');
frei('h3', 2.9, 0, -2.9, 0.5, 'giessen', 0, 'hof2'); frei('h4', 3.55, 0, 4.3, 0.5, 'giessen', 0, 'v2');
frei('t1', -15.35, 0, 1.2, -P2, 'ausruhen', 1, 'gart2', 1); frei('t2', -15.35, 0, 3.6, -P2, 'lesen', 1, 'gart2', 1);
// Poolrand: Füsse im Wasser. Im Garten: im Winter durch den Schnee, sonst auf dem Rasen
frei('t4', -17.86, 0, 2.4, -P2, 'planschen', 1, 'gart2', 1, [[-16.9, 0, 6.2], [-16.9, 0, 2.4]], { rand: 1 });
frei('t3', -8.4, 0, 15.2, Math.PI - 0.35, 'schauen', 0, 'gart0', 1, [[-8.8, 0, 12.6]], { winter: 'schnee' }); frei('t5', 8.8, 0, 16.2, Math.PI + 0.35, 'schauen', 0, 'tor', 1, [[6.4, 0, 12.6], [8.6, 0, 13.4]], { winter: 'schnee' });
export { PAUSE };

// ---- Wegnetz: Knoten mit Ort, Kanten sind gerade und frei
export const ORT = {}, NETZ = {};
const ort = (n, p) => { ORT[n] = p; NETZ[n] ||= []; return n; };
const kante = (a, b) => { NETZ[a].push(b); NETZ[b].push(a); };
const kette = l => l.slice(1).forEach((b, i) => kante(l[i], b));
const gang = (namen, achse) => kette([...namen].sort((a, b) => ORT[a][achse] - ORT[b][achse]));
for (const [n, x, z] of [['hl', -7.2, -6.2], ['hr', 7.2, -6.2], ['vl', -7.2, 7.2], ['vr', 7.2, 7.2], ['v0', 0, 7.2], ['v1', -3.9, 7.2], ['v2', 3.0, 7.2], ['l1', -7.2, 3.3], ['r1', 7.2, 3.3], ['hof1n', -2.56, -6.2], ['hof2n', 2.56, -6.2]]) ort(n, [x, 0, z]);
for (const [n, x, z] of [['ohl', -7.2, -6.2], ['ohr', 7.2, -6.2], ['og1', -1.5, -6.2], ['og2', 1.5, -6.2], ['og3', 7.2, -2.9], ['otl', -5.7, -6.2], ['otr', 5.7, -6.2]]) ort(n, [x, OG, z]);
for (const id of Object.keys(RAUM)) { const r = RAUM[id]; ort(`d:${id}`, welt(id, r.tx, TIEF / 2 + 0.8)); ort(`i:${id}`, welt(id, r.tx, 2.25)); kante(`d:${id}`, `i:${id}`); }
const tuer = l => l.map(id => `d:${id}`);
gang(['hl', 'hr', 'hof1n', 'hof2n', ...tuer(['studio', 'schnitt'])], 0); gang(['vl', 'v1', 'v0', 'v2', 'vr'], 0);
gang(['hl', 'l1', 'vl', ...tuer(['credits'])], 2); gang(['hr', 'r1', 'vr', ...tuer(['shop', 'shorts', 'kueche'])], 2);
kante('d:skript', 'hl'); kante('d:pruefung', 'hr'); kante('d:plan', 'ohl'); kante('d:upload', 'ohr'); kante('d:salon', 'l1');
gang(['ohl', 'ohr', 'og1', 'og2', 'otl', 'otr', ...tuer(['chef', 'analyse'])], 0); gang(['ohr', 'og3', ...tuer(['community', 'frei3', 'frei4'])], 2); gang(['ohl', ...tuer(['uhren', 'frei1', 'frei2'])], 2);
for (const [s, x, g] of [['l', -5.7, 'l1'], ['r', 5.7, 'r1']]) { ort(`t${s}o`, [x, OG, -5.15]); ort(`t${s}u`, [x, 0, 1.55]); ort(`t${s}f`, [x, 0, 2.5]); kette([`ot${s}`, `t${s}o`, `t${s}u`, `t${s}f`, g]); }
ort('hof1', [-2.56, 0, -3.0]); kante('hof1n', 'hof1'); ort('hof2', [2.56, 0, -3.5]); kante('hof2n', 'hof2');
ort('tor', [0, 0, 10.2]); kante('v0', 'tor'); ort('gart1', [-15.2, 0, 10.2]); ort('gart0', [-8.6, 0, 10.2]); kette(['tor', 'gart0', 'gart1']); ort('gart2', [-14.7, 0, 6.2]); kante('gart1', 'gart2');
function platz(n, p, via, von) { const l = [von, ...via.map((q, i) => ort(`${n}/${i}`, q)), ort(n, p)]; kette(l); }
for (const id of AGENTEN) { const r = RAUM[id]; platz(`a:${id}`, welt(id, r.a[0], r.a[1]), r.via.map(q => welt(id, ...q)), `i:${id}`); if (r.u) { platz(`u:${id}`, welt(id, ...r.u), [], `i:${id}`); } }
for (const [n, p] of Object.entries(PAUSE)) platz(`p:${n}`, p.p, p.via, p.raum ? `i:${p.raum}` : p.an);
// Katze: eigene Ruheplätze
export const KATZE = ['z:kissen', 'z:brunnen', 'z:teppich', 'z:kueche'];
platz('z:kissen', welt('chef', 1.7, 0.9), [], 'i:chef'); platz('z:brunnen', [-1.1, 0, 4.4], [], 'v0'); platz('z:teppich', welt('salon', 0.3, 0.6), [], 'i:salon'); platz('z:kueche', welt('kueche', 1.5, 1.4), [], 'i:kueche');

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
