// Die Agenten in Bewegung: Haltung aus gesten.js, weich nachgeführt; Arme und Beine werden aus dem Ziel von Hand und Fuss berechnet.
// Gegenstände gehören zur Figur, die Hände folgen ihren Griffen genau. Darum schwebt nichts und steckt nichts in der Hand.
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Kit, FARBE as F, ART, MATERIAL } from './bauteile.js';
import { LOOK, HUEFTE, OBERARM, UNTERARM, OBERBEIN, UNTERBEIN, KNOECHEL, BEINX, SCHULTERY, KOPF0, KOPFM, MUNDY, DAUMENACHSE, schulterx, skelett, baueHaut, baueNetz, baueSchritte } from './koerper.js';
import { ladeStufe } from './blatt.js';
import { DINGE, STELLUNG, baueDing } from './griffe.js';
import { rennen, springen, sport } from './bewegung.js';
import { CHARAKTER, jetzt, waehleGeste, gruss, bringt } from './gesten.js';
export { LOOK, HUEFTE };

/** Beckenhöhe im Sitzen und auf der Liege. */
export const SITZ = 0.64, LIEGE = 0.56, RANDSITZ = 0.215;
export class Haut {
  constructor() { this.knochen = []; this.geos = []; this.wurzel = this.glied(null, 0, 0, 0); }
  glied(eltern, x, y, z, baue) {
    const b = new T.Bone(); b.position.set(x, y, z); b.userData.nr = this.knochen.length; b.userData.ruhe = new T.Vector3(x, y, z).add(eltern?.userData.ruhe || new T.Vector3()); eltern?.add(b); const nr = this.knochen.push(b) - 1;
    if (baue) { const k = new Kit(); baue(k); for (const g of Object.values(k.teile).flat()) { const n = g.attributes.position.count, i = new Uint16Array(n * 4), w = new Float32Array(n * 4), r = b.userData.ruhe; for (let j = 0; j < n; j++) { i[j * 4] = nr; w[j * 4] = 1; } g.translate(r.x, r.y, r.z); g.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); this.geos.push(g); } }
    return b;
  }
  /** Weiche Haut über mehrere Knochen: gewicht(V) → [[Knochen, Anteil], …] in Ruhelage. */
  haut(gewicht, baue) { const k = new Kit(), p = new T.Vector3(); baue(k); for (const g of Object.values(k.teile).flat()) { const n = g.attributes.position.count, i = new Uint16Array(n * 4), w = new Float32Array(n * 4); for (let j = 0; j < n; j++) gewicht(p.fromBufferAttribute(g.attributes.position, j)).forEach(([b, a], q) => { i[j * 4 + q] = b.userData.nr; w[j * 4 + q] = a; }); g.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); this.geos.push(g); } }
  fertig(gruppe) { const m = new T.SkinnedMesh(mergeGeometries(this.geos), MATERIAL.matt); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.wurzel); m.updateMatrixWorld(true); m.bind(new T.Skeleton(this.knochen)); gruppe.add(m); return m; }
}

const { sin, cos, abs, exp, hypot, atan2, min, max, PI, sqrt } = Math, klemm = T.MathUtils.clamp, weich = T.MathUtils.smoothstep, V = () => new T.Vector3(), Q = () => new T.Quaternion();
const E = new T.Euler(), X = V(), Y = V(), Z = V(), M = new T.Matrix4(), va = V(), vb = V(), vc = V(), vd = V(), ve = V(), qa = Q(), qb = Q(), qc = Q(), EINS = Q();
/** Kritisch gedämpfte Feder, exakt gelöst: gleiches Ergebnis bei jeder Bildrate. a = [Ort, Tempo, …] */
function feder(a, i, ziel, w, dt) { const x = a[i] - ziel, v = a[i + 1], e = exp(-w * dt), b = v + w * x; a[i] = ziel + (x + b * dt) * e; a[i + 1] = (v - w * b * dt) * e; return a[i]; }
/** Drehung aus Fingerrichtung und Handfläche; s = Seite. */
export function handdrehung(q, f, p, s) { Y.copy(f).negate().normalize(); X.copy(p).multiplyScalar(-s); X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 1e-6) X.set(Y.y, -Y.x, 0.01); X.normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }

export function baueFigur(id) {
  const g = new T.Group(), l = LOOK[id], frau = l.form === 'w', { k, n } = skelett(frau), netz = baueHaut(id, n, k, g), fern = netz.geometry; let fein = null;
  const ruf = new T.Group(), kr = new Kit(); kr.rohr(0.085, 0.045, 0.34, 0xd6402b, 0, 0.12, 0).kugel(0.058, 0xd6402b, 0, -0.15, 0); kr.an(ruf); ruf.position.y = 2.15; ruf.visible = false; g.add(ruf);
  const dinge = {}, f = { id, g, ruf, n, netz, dinge, schritt: 0, nr: 0, werk: l.werk, look: l, frau, rumpf: n.rumpf, kopf: n.kopf, zeit: 0, zufall: Math.random };
  // Aussehen wie auf dem Charakter-Sheet: zuerst die leichte Stufe, die feine erst aus der Nähe. Bis dahin und ohne Netz steht die gebaute Figur da.
  f.ges = { a: new T.Vector4(), b: new T.Vector2() }; const umkehr = netz.skeleton.boneInverses, stufen = {}, laedt = {};
  const haende = async (s, haut) => { const r = baueSchritte(id, skelett(frau).n, s === 'fern', haut); let a; do { a = r.next(); await new Promise(z => setTimeout(z)); } while (!a.done); return a.value; };
  const lade = s => { if (laedt[s] || typeof document === 'undefined') return; laedt[s] = 1; ladeStufe(id, s, n, umkehr, g, f.ges).then(async m => { m.userData.hand = await haende(s, m.userData.haut); stufen[s] = m; f.blatt = true; zeige(); }).catch(() => { setTimeout(() => { laedt[s] = 0; }, 20e3); }); };
  let nahe = false; const zeige = () => { const m = nahe && stufen.nah || stufen.fern || stufen.nah; if (!m) return; netz.geometry = m.userData.hand; for (const s of ['nah', 'fern']) if (stufen[s]) stufen[s].visible = stufen[s] === m; };
  /** Feine Stufe nur aus der Nähe. sofort: ohne Sheet-Dateien die gebaute Figur gleich fertig rechnen. */
  f.nah = (an, sofort) => {
    if (an !== nahe) { nahe = an; zeige(); } lade(an ? 'nah' : 'fern'); if (f.blatt) return !an || !!stufen.nah;
    if (sofort && an && !fein) fein = baueNetz(id, skelett(frau).n, false);
    const soll = an && fein ? fein : fern; if (netz.geometry !== soll) netz.geometry = soll; return !!fein;
  };
  /** Schuhe aus: nackte Füsse mit hochgekrempelter Hose, die Schuhe stehen daneben. */
  f.barfuss = an => {
    if (!an && !f.nackt) return; f.nackt ||= [0, 1].map(i => { const s = i ? 1 : -1, o = new T.Group(), q = new Kit(), H = { a: ART.haut }; q.kugel(0.036, l.haut, 0, -0.032, -0.036, { s: [0.95, 1, 1.05], ...H }).kapsel(0.031, 0.1, l.haut, 0, -0.035, 0.035, { r: [PI / 2 + 0.2, 0, 0], ...H }).kugel(0.043, l.haut, 0, -0.05, 0.1, { s: [1, 0.5, 0.9], ...H }); [[0, 0.0165, 0.152], [0.021, 0.0115, 0.153], [0.037, 0.0105, 0.146], [0.051, 0.0098, 0.136], [0.062, 0.009, 0.123]].forEach(([x, r, z]) => q.kugel(r, l.haut, s * (x - 0.026), -0.056, z, { s: [1, 0.85, 1.35], ...H })); q.an(o); g.add(o); const u = new T.Group(), k = new Kit(); k.rohr(0.036, 0.034, 0.16, l.haut, 0, 0.07, 0, H).ring(0.05, 0.015, l.hose, 0, 0.135, 0, { r: [PI / 2, 0, 0], a: ART.stoff }).rohr(0.054, 0.051, 0.05, l.hose, 0, 0.16, 0, { a: ART.stoff }); k.an(u); g.add(u); o.userData.bein = u; return o; });
    if (!f.schuhe) { f.schuhe = new T.Group(); const q = new Kit(); for (const s of [-1, 1]) q.kugel(0.042, 0x2f241d, s * 0.055, 0.032, 0.09, { s: [1, 0.75, 1.6], a: ART.leder }).kapsel(0.037, 0.1, 0x2f241d, s * 0.055, 0.042, 0, { r: [PI / 2, 0, 0], a: ART.leder }).ring(0.034, 0.008, 0x3a2d24, s * 0.055, 0.082, -0.02, { r: [PI / 2, 0, 0], s: [1, 1.3, 1], a: ART.leder }).box(0.078, 0.014, 0.25, 0x1a1512, s * 0.055, 0.008, 0.045, { k: 0.006 }); q.an(f.schuhe); f.schuhe.position.set(-0.48, 0.02, -0.12); f.schuhe.rotation.y = 0.25; f.schuhe.scale.setScalar(1.12); g.add(f.schuhe); }
    f.schuhe.visible = an; for (const i of [0, 1]) { const u = f.nackt[i].userData.bein; u.visible = f.nackt[i].visible = an; n[`fuss${i}`].scale.setScalar(an ? 0.001 : 1); if (an) { const z = lage(n[`fuss${i}`]); f.nackt[i].position.copy(z.p); f.nackt[i].quaternion.copy(z.q); u.position.copy(z.p); u.quaternion.copy(lage(n[`ubein${i}`]).q); } }
  };
  f.ding = name => dinge[name] ||= { o: baueDing(name, l, g), z: null, w: 0 };
  return f;
}

// ---- Gerüst: Lage jedes Knochens im Mass der Figur, ohne Umweg über die Szene
const lage = b => b.userData.lage ||= { p: V(), q: Q() };
function fuehre(b) { const l = lage(b), e = b.parent?.isBone ? lage(b.parent) : null; if (!e) { l.p.copy(b.position); l.q.copy(b.quaternion); } else { l.p.copy(b.position).applyQuaternion(e.q).add(e.p); l.q.copy(e.q).multiply(b.quaternion); } return l; }
/** Knochen auf eine Drehung im Mass der Figur stellen. */
function stelle(b, q) { b.quaternion.copy(lage(b.parent).q).invert().multiply(q); return fuehre(b); }
const beuge = (b, x, y, z) => { b.quaternion.setFromEuler(E.set(x, y, z, 'YXZ')); return fuehre(b); };
/** Zwei Glieder zum Ziel. vor: 1 Knie, −1 Ellbogen. Gibt den Punkt zurück, den das Ende wirklich erreicht. */
function glieder(oben, unten, l1, l2, ziel, pol, vor, qo, qu) {
  const S = lage(oben).p; va.copy(ziel).sub(S); const d = klemm(va.length(), abs(l1 - l2) + 0.03, l1 + l2 - 0.0015); va.normalize(); vb.copy(pol).addScaledVector(va, -pol.dot(va)); if (vb.lengthSq() < 1e-6) vb.set(0, -1, 0).addScaledVector(va, va.y); vb.normalize();
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = sqrt(max(0, 1 - c * c)); vc.copy(va).multiplyScalar(c).addScaledVector(vb, h).normalize(); vd.copy(va).multiplyScalar(d).addScaledVector(vc, -l1).normalize();
  ve.crossVectors(vc, vd).multiplyScalar(vor); if (ve.lengthSq() < 1e-7) ve.crossVectors(vb, va).multiplyScalar(-vor); ve.normalize();
  X.copy(ve); Y.copy(vc).negate(); Z.crossVectors(X, Y); qo.setFromRotationMatrix(M.makeBasis(X, Y, Z)); Y.copy(vd).negate(); Z.crossVectors(X, Y); qu.setFromRotationMatrix(M.makeBasis(X, Y, Z)); return d;
}

// ---- Gang: Der Standfuss bleibt am Boden, wo er aufsetzt. p = 0…1 Umlauf, S = Weg je Umlauf
const STAND = 0.6;
/** Gang: Aufsetzpunkt vor dem Becken, Abrollwinkel, Zeitpunkt, an dem sich die Ferse hebt. */
const VORN = 0.33, AB = 0.98, FER = 0.6;
export function gangfuss(p, S, aus = {}, lauf = 0) {
  const STAND = 0.6 - 0.24 * lauf, vorn = VORN + (0.32 - VORN) * lauf, weg = STAND * S; let z, dreh, hub = 0;
  if (p < STAND) { const u = p / STAND; z = vorn - weg * u; dreh = -0.3 * (1 - weich(u, 0, 0.16)) + AB * weich(u, FER, 1.12); }
  else { const u = (p - STAND) / (1 - STAND), h = 1 - STAND, a = vorn - weg, m = -S * h, u2 = u * u, u3 = u2 * u; z = (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * vorn + (u3 - u2) * m; dreh = AB * weich(1, FER, 1.12) * (1 - weich(u, 0, 0.62)) - 0.3 * weich(u, 0.45, 0.95); hub = 0.05 * sin(PI * u) ** 1.5 + lauf * 0.27 * sin(PI * min(1, u * 1.25)) ** 1.4; dreh += lauf * 0.75 * sin(PI * min(1, u * 1.6)); }
  // Beim Aufsetzen dreht der Fuss um die Ferse, beim Abstossen um den Ballen
  const dz = dreh > 0 ? 0.1 : -0.055, c = cos(dreh), s = sin(dreh), y0 = KNOECHEL, z0 = -dz; aus.z = z + dz + y0 * s + z0 * c; aus.y = y0 * c - z0 * s + hub; aus.dreh = dreh; aus.zeh = max(0, dreh) * (p < STAND + 0.08 ? 1 : 0.3); return aus;
}
const FA = {}, NULL3 = [0, 0, 0], kopfnull = V().set(KOPFM[0] - KOPF0[0], KOPFM[1] - KOPF0[1], KOPFM[2] - KOPF0[2]);
const KANAL = ['becken', 'rumpfr', 'bauch', 'brust', 'hals', 'kopf'];

/** Wer gerade spricht: Paare wechseln sich ab, beide kennen dieselbe Reihenfolge. */
export const redner = (a, b, t) => { const i = min(a, b), j = max(a, b), takt = Math.floor(t / 4.6 + i * 0.37 + j * 0.11), x = sin(takt * 12.9898 + i * 78.2 + j * 37.7) * 43758.5453; return (x - Math.floor(x) + (takt % 2) * 0.55) % 1 > 0.5 ? i : j; };

/** Eine Haltung für diesen Augenblick. p: { art, geht, sitzt, tisch, allein, mit, blick, winkt, spricht } */
const puls1 = s => klemm((s - 0.9) * 4, 0, 1);
export function pose(f, p, t, dt, ruhig) {
  const id = f.id, ch = CHARAKTER[id], n = f.n, geht = !!p.geht, sitzt = !!p.sitzt && !geht, liegt = sitzt && p.art === 'ausruhen', amrand = sitzt && p.art === 'planschen', erst = !f.a; dt = min(dt, 0.25); f.zeit += dt; if (erst) f.a = new Float64Array(96); const a = f.a, sofort = erst || ruhig, w = 7.5 * ch.tempo ** 0.5, fe = (i, z, wi = w) => sofort ? (a[i + 1] = 0, a[i] = z) : feder(a, i, z, wi, dt);
  // ---- Was tut die Person gerade?
  const senk = sitzt ? (liegt ? LIEGE : amrand ? RANDSITZ : SITZ) - HUEFTE : 0, tisch = p.tisch ?? (p.art === 'arbeit' || (sitzt && ['da', 'traurig', 'ruft'].includes(p.art)) ? (sitzt ? 0.8 : 0.98) : 0);
  const c = { t: f.zeit + f.nr * 7.3, te: ch.tempo, art: p.art, werk: p.art === 'arbeit' ? f.werk : null, sitzt, ruhig, stand: f.stand || (f.nr % 2 ? 1 : -1), T: (tisch || 0.8) - senk, tischda: !!tisch };
  if (p.art === 'reden') c.rede = p.allein || p.mit === undefined ? null : redner(f.nr, p.mit, t) === f.nr ? 'spricht' : 'hoert'; if (p.spricht && ['da', 'reden', 'schauen'].includes(p.art)) { c.art = 'reden'; c.rede = 'spricht'; }
  const lageart = `${geht}|${c.art}|${c.werk}|${sitzt}|${c.rede}`; if (f.lageart !== lageart) { if (f.geste && f.lageart) f.letzte = f.geste.n; f.geste = null; f.lageart = lageart; f.bis = f.zeit + (c.rede ? 0.15 : 0.6) + f.zufall() * (c.rede ? 0.4 : ch.pause[0] * 0.8); }
  if (!ruhig && !geht && !p.winkt && p.art !== 'bringt') {
    if (f.geste && f.zeit >= f.geste.ende) { f.letzte = f.geste.n; if (f.geste.H?.stand) f.stand = f.geste.H.stand; f.geste = null; f.bis = f.zeit + (c.rede ? 0.2 + f.zufall() * 0.8 : ch.pause[0] + f.zufall() * (ch.pause[1] - ch.pause[0])) * (c.art === 'kaffee' || c.art === 'reden' ? 0.6 : 1); }
    if (!f.geste && f.zeit >= f.bis) { const g = p.geste ? { n: p.geste, d: f.vorgabe } : waehleGeste(id, c, f.letzte, f.zufall); if (g?.d) { const [k, l] = g.d, dauer = (k + (l - k) * f.zufall()) / ch.tempo ** 0.5; f.geste = { ...g, start: f.zeit, dauer, ende: f.zeit + dauer, c: { s: f.zufall() < 0.5 ? 0 : 1, z: f.zufall() } }; } }
  } else f.geste = null;
  if (f.geste) f.geste.u = klemm((f.zeit - f.geste.start) / f.geste.dauer, 0, 1);
  const H = jetzt(id, { ...c, art: geht || p.art === 'bringt' ? 'geht' : c.art }, f.geste); if (f.geste) f.geste.H = H;
  if (c.art === 'arbeit' && p.spricht) H.mund += 0.32 * max(0, sin(c.t * 9.3)); if (p.art === 'bringt') bringt(H); if (p.winkt) gruss(H, c.t, id);
  if (c.tischda) for (const h of H.hand) if (!h.am && !h.an && h.p && h.p[1] < c.T + 0.03 && h.p[2] > 0.1) { h.p = [h.p[0], c.T + 0.042, max(h.p[2], 0.27)]; h.f = [h.f[0], max(h.f[1], -0.05), h.f[2]]; }
  if (p.blick !== undefined) { const b = p.blick; H.kopf[1] = b * 0.62 + (H.kopf[1] - b * 0.3) * 0.25; H.brust[1] += b * 0.16; H.auge[0] = b * 0.2; if (!c.werk) H.auge[1] *= 0.3; }
  // ---- Gang
  const lauf = fe(76, geht ? klemm(((p.tempo || 0) - 2.7) / 1.6, 0, 1) : 0, 9), S = 1.3 * ch.gang[0] * (1 + 0.95 * lauf), gang = fe(0, geht ? 1 : 0, 11); f.umlauf = (f.umlauf ?? f.nr * 0.31) + (f.schritt - (f.weit ?? f.schritt)) / S; f.weit = f.schritt; const ph = f.umlauf % 1, ph2 = ph * PI * 2;
  if (gang > 0.003) { const [, arm, huefte] = ch.gang, dop = cos(ph2 * 2 - 0.5); H.becken[1] += gang * (-0.007 - 0.004 * dop); H.becken[0] += gang * 0.017 * huefte * -sin(ph2 + 0.35); H.rumpfr[1] += gang * 0.09 * huefte * cos(ph2); H.rumpfr[2] += gang * 0.035 * huefte * sin(ph2 + 0.35); H.rumpfr[0] += gang * 0.018; H.bauch[1] -= gang * 0.09 * huefte * cos(ph2); H.brust[1] -= gang * 0.1 * arm * cos(ph2); H.kopf[1] += gang * 0.09 * arm * cos(ph2); H.brust[2] -= gang * 0.03 * huefte * sin(ph2 + 0.35); H.bauch[0] += gang * 0.012 * dop;
    if (geht && p.art !== 'bringt') for (const s of [0, 1]) { const q = (s ? -1 : 1) * cos(ph2 - 0.15) * -1 * arm, a = 0.04 + q * (q > 0 ? 0.42 : 0.36), r = 0.516 - 0.026 * max(0, q); H.hand[s] = { um: [f.frau ? 0.09 : 0.08, -r * cos(a), r * sin(a)], umw: gang * (1 - lauf), am: null, an: null, pol: [0.25, -0.5, -1], w: 24, h: 'locker', p: [0.25 - max(0, q) * 0.025, 1.4 - r * cos(a), -0.005 + r * sin(a)], f: [0.05 - max(0, q) * 0.1, -cos(a + 0.12), sin(a + 0.12 + 0.14 * max(0, q))], i: [-1, 0, -0.15] }; } }
  rennen(H, lauf, ph2, gang); springen(H, p.luft, p.fall || 0, p.landet || 0); const spiel = p.sport ? sport(H, p.sport) : null;
  // ---- Rumpf und Kopf weich nachführen
  if (!sitzt && !geht && !spiel) { H.becken[0] += H.stand * 0.026; H.becken[1] -= 0.0015; H.rumpfr[2] += H.stand * -0.038; H.bauch[2] += H.stand * 0.032; H.brust[2] += H.stand * 0.016; }
  if (liegt) { H.rumpfr[0] -= 0.72; H.bauch[0] += 0.06; H.brust[0] += 0.06; H.kopf[0] += 0.1; } else if (sitzt) H.rumpfr[0] -= 0.03;
  const schnell = p.sport?.art === 'golf' ? 34 : gang > 0.5 || p.luft || p.landet > 0 ? 26 : 0, W = {}; KANAL.forEach((k, i) => { W[k] = [0, 1, 2].map(j => fe(2 + i * 6 + j * 2, H[k][j], schnell || (i > 3 ? w * 1.15 : w * 0.85))); }); const hoehe = fe(38, senk, 5.2), sitz = klemm(hoehe / (SITZ - HUEFTE), 0, 1.3);
  const rumpf = n.rumpf; rumpf.position.set(W.becken[0], HUEFTE + hoehe + W.becken[1], W.becken[2]); fuehre(n.wurzel);
  // Füsse: gehen, stehen oder sitzen
  const fuss = f.fuss ||= [{}, {}], bodenvor = [0, 1].map(i => { const s = i ? 1 : -1, g = gangfuss((ph + (i ? 0.5 : 0)) % 1, S, FA, lauf), st = H.stand || 1, q = fuss[i], sx = s * (sitz > 0.5 ? (f.frau ? 0.085 : 0.125) : spiel?.breit || 0.105), sz = spiel ? -s * (spiel.schritt || 0) * 0.5 : liegt ? 0.78 : amrand ? 0.46 - i * 0.03 : sitz > 0.5 ? 0.4 - (i ? 0.03 : -0.03) : s * st > 0 ? -0.01 : 0.055; const k = 40 + i * 6; q.x = fe(k, sx, 7) * (1 - gang) + s * 0.055 * gang; q.z = fe(k + 2, sz, 7) * (1 - gang) + g.z * gang; q.y = (KNOECHEL + fe(k + 4, liegt ? 0.36 : amrand ? -0.3 : p.luft ? (i ? 0.3 : 0.17) * klemm(0.55 + (p.fall || 0) / 8, 0.15, 1) : 0, p.luft || p.landet > 0 ? 18 : 7)) * (1 - gang) + g.y * gang; if (amrand) { const w = c.t * 2.6 + i * PI, k2 = H.planscht * puls1(sitz); q.z += sin(w) * 0.07 * k2; q.y += max(0, cos(w)) * 0.07 * k2; } q.dreh = g.dreh * gang + (1 - gang) * (fe(52 + i * 2, liegt ? -0.5 : p.luft ? 0.45 : i ? 0 : H.fusswippt - (H.fusswippt ? 0.15 : 0), 14)); q.zeh = g.zeh * gang; q.aus = s * (0.17 * (1 - gang) + 0.06 * gang); return q; });
  // Becken so tief, dass jedes Bein seinen Fuss erreicht: kein Schweben, kein Durchstrecken
  let tief = 0; beuge(rumpf, ...W.rumpfr); for (const i of [0, 1]) { const h = n[`obein${i}`], q = bodenvor[i], hp = fuehre(h).p, dx = hypot(hp.x - q.x, hp.z - q.z), L = OBERBEIN + UNTERBEIN - 0.006; if (dx < L) tief = max(tief, hp.y - q.y - sqrt(L * L - dx * dx)); } if (sitz < 0.6) rumpf.position.y -= tief; fuehre(rumpf);
  const atem = ruhig ? 0 : sin(c.t * (liegt ? 1.1 : 1.65)); beuge(n.bauch, ...W.bauch); beuge(n.brust, W.brust[0] - atem * 0.006, W.brust[1], W.brust[2]); n.atem.position.copy(n.atem.userData.ort); n.atem.position.z += 0.0035 * atem; n.atem.position.y += 0.002 * atem; fuehre(n.atem); beuge(n.hals, W.hals[0] + W.kopf[0] * 0.4, W.kopf[1] * 0.35, W.kopf[2] * 0.4); const kopf = beuge(n.kopf, W.kopf[0] * 0.6, W.kopf[1] * 0.65, W.kopf[2] * 0.6);
  // ---- Gegenstände: Ort weich nachgeführt, beim Trinken führt der Mund den Becher
  const trinkt = fe(56, H.trinkt, 6.5); H.ding.tasse && trinkt > 0.004 && tasseAnMund(H.ding.tasse, trinkt, kopf, senk, H.hand[1].an ? -0.3 : 0.4);
  for (const [name, z] of Object.entries(H.ding)) { const d = f.ding(name), r = z.r; d.soll = 1; qa.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')); if (z.q) qa.copy(z.q); vb.set(z.p[0], z.p[1] + senk, z.p[2]); if (!d.z) { d.z = new Float64Array(14); [vb.x, vb.y, vb.z, qa.x, qa.y, qa.z, qa.w].forEach((v, i) => { d.z[i * 2] = v; }); d.w = 0; } else { const q = d.z; if (q[6] * qa.x + q[8] * qa.y + q[10] * qa.z + q[12] * qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); const wi = z.w || (trinkt > 0.004 && name === 'tasse' ? 26 : ['feder', 'stift', 'pinsel', 'brief', 'lupe', 'muenze', 'karte'].includes(name) ? 13 : 9); [vb.x, vb.y, vb.z, qa.x, qa.y, qa.z, qa.w].forEach((v, i) => { if (sofort) { q[i * 2] = v; q[i * 2 + 1] = 0; } else feder(q, i * 2, v, wi, dt); }); } d.o.position.set(d.z[0], d.z[2], d.z[4]); d.o.quaternion.set(d.z[6], d.z[8], d.z[10], d.z[12]).normalize(); }
  for (const [name, d] of Object.entries(f.dinge)) if (!H.ding[name]) d.soll = 0;
  // ---- Arme
  f.arme ||= [0, 1].map(i => ({ s: i ? 1 : -1, hand: n[`hand${i}`], ziel: V(), dreh: Q(), pol: V(), z: new Float64Array(14), rahmen: null, vp: V(), vq: Q(), w: 1, wv: 0, h: new Float64Array(16), pz: new Float64Array(6), neu: 1 }));
  const zuerst = H.hand[0].an ? [0, 1] : [1, 0]; for (const i of zuerst) arm(f, i, H, W, kopf, senk, c, dt, sofort, fe, w);
  // ---- Beine
  for (const i of [0, 1]) { const s = i ? 1 : -1, q = bodenvor[i], ob = n[`obein${i}`], un = n[`ubein${i}`], fu = n[`fuss${i}`]; fuehre(ob); va.set(q.x, q.y, q.z); ve.set(s * (sitz > 0.5 ? (f.frau ? 0.02 : 0.16) : 0.12), sitz > 0.5 ? 0.35 : 0.0, 1); glieder(ob, un, OBERBEIN, UNTERBEIN, vb.copy(va).clone(), ve.clone(), 1, qa, qb); stelle(ob, qa); stelle(un, qb); qc.setFromEuler(E.set(q.dreh, q.aus, 0, 'YXZ')); stelle(fu, qc); n[`zeh${i}`].quaternion.setFromEuler(E.set(-q.zeh, 0, 0)); n[`hueft${i}`].quaternion.copy(ob.userData.ruhe).slerp(ob.quaternion, 0.5); n[`knie${i}`].quaternion.copy(EINS).slerp(un.quaternion, 0.5); }
  gesicht(f, H, fe, dt, ruhig, c);
  // ---- Gegenstände erscheinen erst, wenn eine Hand sie hat
  for (const [name, d] of Object.entries(f.dinge)) { const halter = [0, 1].filter(i => H.hand[i].an?.[0] === name), griff = halter.length ? max(...halter.map(i => f.arme[i].w)) : name === 'paket' ? 1 : 0; const da = d.soll && !H.leer[name] && (name === 'paket' || griff > 0.55) ? 1 : 0; d.w = sofort ? da : klemm(d.w + (da ? 1 : -1) * dt * 7, 0, 1); d.o.visible = d.w > 0.01; d.o.scale.setScalar(max(0.01, d.w)); if (!d.soll && !d.o.visible) d.z = null; if (name === 'buch') { const s = d.o.userData.seite; s.visible = H.seite > 0; const a2 = PI * (1 - H.seite); s.rotation.y = a2; s.scale.z = cos(a2) || 0.01; } }
  if (amrand ? sitz > 0.75 : f.nackt) f.barfuss(amrand);
  f.planscht = amrand && sitz > 1.2 ? H.planscht : 0; f.spuelt = !geht && H.spuelt; f.haucht = H.haucht; f.auf = [0, 1].map(i => geht ? (ph + (i ? 0.5 : 0)) % 1 : 1);
  f.giesst = H.giesst && f.dinge.kanne?.w > 0.9 ? 1 : 0; if (f.ruf.visible) f.ruf.position.y = (sitzt ? 1.85 : 2.12) + sin(t * 4) * 0.05 * (ruhig ? 0 : 1);
}
const RAND = V().set(0, 0.043, -0.04), qd = Q(), LIPPE = V().set(0, MUNDY + 0.001, 0.1);
/** Becher zum Mund: Der Rand liegt an der Lippe, die Neigung kommt vom Schluck. */
function tasseAnMund(z, a, kopf, senk, mehr) { const k = weich(a, 0, 0.92), neig = 0.72 * weich(a, 0.72, 1); vc.copy(LIPPE).add(kopfnull).applyQuaternion(kopf.q).add(kopf.p); z.q = Q().setFromEuler(E.set(-neig, 0, 0)); vd.copy(RAND).applyQuaternion(z.q); z.q.multiply(qd.setFromAxisAngle(va.set(0, 1, 0), z.r[1] + mehr * k)); vc.sub(vd); vc.z += 0.012 * (1 - weich(a, 0.7, 0.95)); z.p = [z.p[0] + (vc.x - z.p[0]) * k, z.p[1] + (vc.y - senk - z.p[1]) * k, z.p[2] + (vc.z - z.p[2]) * k + 0.03 * sin(PI * k)]; }

const zp = V(), zq = Q(), rp = V(), rq = Q(), sp = V();
/** Hände laufen aussen um den Körper herum statt hindurch: Winkel und Abstand statt gerader Linie. */
const rund = (v, s, aus) => { let w = atan2(s * v.x, v.z); if (w < -PI * 0.6) w += 2 * PI; aus.w = w; aus.r = hypot(v.x, v.z); return aus; }, R1 = {}, R2 = {};
function mischweg(v, a, b, k, s, vorn) { rund(a, s, R1); rund(b, s, R2); const w = R1.w + (R2.w - R1.w) * k, r = max(R1.r + (R2.r - R1.r) * k, (0.16 + 0.15 * abs(sin(w))) * weich(k * (1 - k), 0, 0.12)); return v.set(s * sin(w) * r, a.y + (b.y - a.y) * k, cos(w) * r + vorn * k * (1 - k) * weich(abs(b.y - a.y), 0.2, 0.6)); }
/** Dauer eines Griffs nach seinem Weg: weite Wege brauchen länger. */
const wegzeit = (a, b, s) => { rund(a, s, R1); rund(b, s, R2); return 0.32 + 0.5 * (abs(R1.w - R2.w) * 0.24 + abs(a.y - b.y) + abs(R1.r - R2.r)); };
function arm(f, i, H, W, kopf, senk, c, dt, sofort, fe, w) {
  const A = f.arme[i], h = H.hand[i], n = f.n, s = A.s, frei = !h.an && !h.am, name = h.an?.[0] || (h.am === 'kopf' ? 'kopf' : h.am), rahmen = name || '';
  // Ziel im eigenen Bezug: Körper, Kopf oder Gegenstand
  if (h.an) { const g = DINGE[name][h.an[1]]; zp.set(...g.p); va.set(...g.f); vb.set(...g.i); handdrehung(zq, va, vb, s); } else { zp.set(s * h.p[0], h.p[1] + (frei ? senk : 0), h.p[2]); va.set(s * h.f[0], h.f[1], h.f[2]); vb.set(s * h.i[0], h.i[1], h.i[2]); handdrehung(zq, va, vb, s); }
  const z = A.z, werte = [zp.x, zp.y, zp.z, zq.x, zq.y, zq.z, zq.w];
  if (A.neu || sofort) { werte.forEach((v, j) => { z[j * 2] = v; z[j * 2 + 1] = 0; }); A.w = 1; A.wv = 0; A.rahmen = rahmen; A.neu = 0; }
  else if (A.rahmen !== rahmen) { A.vp.copy(A.ziel); A.vq.copy(A.dreh); werte.forEach((v, j) => { z[j * 2] = v; z[j * 2 + 1] = 0; }); A.w = 0; A.zeit = 0; A.rahmen = rahmen; }
  else { if (z[6] * zq.x + z[8] * zq.y + z[10] * zq.z + z[12] * zq.w < 0) for (let j = 3; j < 7; j++) werte[j] = -werte[j]; if (frei && A.w > 0.99) { rp.set(z[0], z[2], z[4]); rund(rp, s, R1); rund(zp, s, R2); if (abs(R1.w - R2.w) > 1.1) { A.vp.copy(A.ziel); A.vq.copy(A.dreh); A.w = 0; A.zeit = 0; for (let j = 0; j < 7; j++) { z[j * 2] = werte[j]; z[j * 2 + 1] = 0; } } } const wi = h.w || w; werte.forEach((v, j) => feder(z, j * 2, v, wi, dt)); }
  zp.set(z[0], z[2], z[4]); zq.set(z[6], z[8], z[10], z[12]).normalize();
  if (!frei) { if (name === 'kopf') { rp.copy(kopf.p).add(va.copy(kopfnull).applyQuaternion(kopf.q)); rq.copy(kopf.q); } else { const o = f.dinge[name].o; rp.copy(o.position); rq.copy(o.quaternion); } zp.applyQuaternion(rq).add(rp); zq.premultiply(rq); }
  if (A.w < 1) { if (!A.zeit) A.zeit = wegzeit(A.vp, zp, s) / CHARAKTER[f.id].tempo ** 0.5; A.w = min(1, A.w + dt / A.zeit); const k = A.w * A.w * A.w * (A.w * (A.w * 6 - 15) + 10); va.copy(zp); mischweg(zp, A.vp, va, k, s, c.tischda ? 0 : 0.5); rund(A.vp, s, R1); rund(va, s, R2); if (abs(R1.w - R2.w) > 1.1) { handdrehung(qb, vb.set(s * 0.1, -1, 0.1), vc.set(-s, 0, -0.18), s); qa.copy(A.vq).slerp(qb, weich(k, 0, 0.45)).slerp(zq, weich(k, 0.5, 1)); } else qa.copy(A.vq).slerp(zq, k); zq.copy(qa); }
  // Nicht durch die eigene Schulter
  const so = lage(n[`oarm${i}`]).p; sp.copy(zp).sub(so); const nahe = sp.length(); if (nahe < 0.18 && nahe > 0 && !h.an) { sp.z += (0.18 - nahe) * 0.6; sp.x += s * (0.18 - nahe) * 0.4; zp.copy(so).add(sp.setLength(0.18)); }
  // Nie durch die Tischplatte und nie in den Bauch
  if (c.tischda) { const T0 = c.T + senk; if (zp.y < T0 + 0.024 && zp.z > 0.06) { const u = weich(zp.y, T0 - 0.02, T0 + 0.024), unten = weich(T0 - 0.09 - zp.y, 0, 0.05); zp.z = 0.06 + (zp.z - 0.06) * max(u, unten); } }
  const bx = 0.185, bz = 0.15, hu = lage(n.rumpf).p, u2 = hypot((zp.x - hu.x) / bx, (zp.z - hu.z) / bz); if (u2 < 1 && u2 > 1e-3 && zp.y < SCHULTERY + senk - 0.03 && zp.y > hu.y - 0.1 && !h.an) { const k = 1 / u2; zp.x = hu.x + (zp.x - hu.x) * k; zp.z = hu.z + (zp.z - hu.z) * k; }
  // Schulter hebt und dreht mit
  const schl = n[`schl${i}`], ob = n[`oarm${i}`], un = n[`uarm${i}`]; schl.quaternion.identity(); fuehre(schl); sp.copy(ob.position).applyQuaternion(lage(schl).q).add(lage(schl).p); const hoch = klemm((zp.y - sp.y) / 0.45, 0, 1) * 0.42 + fe(60 + i * 2, H.schulter[i], w), vor = klemm((zp.z - sp.z - 0.32) / 0.2, -0.2, 1) * 0.26 + klemm((s * -zp.x) / 0.15, 0, 1) * 0.2;
  schl.quaternion.setFromEuler(E.set(0, -s * vor, s * (hoch - 0.12 * (1 - klemm((zp.y - sp.y + 0.5) / 0.5, 0, 1))), 'YXZ')); fuehre(schl); fuehre(ob);
  // Beim Gehen pendelt die Hand um die eigene Schulter, so bleibt der Arm locker gestreckt
  if (h.um) { rp.copy(ob.userData.lage.p); rp.x += s * h.um[0]; rp.y += h.um[1]; rp.z += h.um[2]; zp.lerp(rp, h.umw); }
  // Reicht der Arm nicht hin, kommt der Gegenstand näher, nicht die Hand los
  sp.copy(zp).sub(ob.userData.lage.p); const L = OBERARM + UNTERARM - 0.004, lang = sp.length(); if (lang > L) { sp.multiplyScalar(L / lang - 1); zp.add(sp); if (h.an && A.w > 0.98) { const o = f.dinge[name].o; o.position.add(sp); } }
  const po = h.pol || [0.55, -1, -0.4]; [s * po[0], po[1], po[2]].forEach((v, j) => { if (sofort) { A.pz[j * 2] = v; A.pz[j * 2 + 1] = 0; } else feder(A.pz, j * 2, v, 9, dt); }); A.pol.set(A.pz[0], A.pz[2], A.pz[4]);
  A.ziel.copy(zp); glieder(ob, un, OBERARM, UNTERARM, zp, A.pol, -1, qa, qb); stelle(ob, qa); stelle(un, qb);
  // Ein Handgelenk knickt höchstens gut 60 Grad: Freie Hände geben nach, Griffe bleiben genau
  const los = h.an ? 1 - weich(A.w, 0.75, 1) : 1; if (los > 0.001) { va.set(0, -1, 0).applyQuaternion(qb); vb.set(0, -1, 0).applyQuaternion(zq); const wi = va.angleTo(vb); if (wi > 1.05) { vc.crossVectors(vb, va); if (vc.lengthSq() < 1e-6) vc.set(1, 0, 0); zq.premultiply(qc.setFromAxisAngle(vc.normalize(), (wi - 1.05) * los)); } }
  A.dreh.copy(zq); n[`ellb${i}`].quaternion.copy(EINS).slerp(un.quaternion, 0.5);
  // Unterarm dreht mit der Hand: Verdrehung um die eigene Achse, vorn am stärksten
  stelle(n[`hand${i}`], zq); const hq = n[`hand${i}`].quaternion, y = hq.y, wq = hq.w, le = hypot(y, wq) || 1; let dr = 2 * atan2(y / le, wq / le); if (dr > PI) dr -= 2 * PI; if (dr < -PI) dr += 2 * PI; A.twist = dr; n[`dreh${i}`].quaternion.setFromAxisAngle(va.set(0, 1, 0), dr * 0.72);
  // Finger
  const hf = h.an ? DINGE[name][h.an[1]].h : h.h, st = Array.isArray(hf) ? hf : STELLUNG[hf] || STELLUNG.locker, q = A.h, lebt = sofort ? 0 : 0.025; for (let j = 0; j < 8; j++) { const v = st[j] + (j < 4 && !h.an ? lebt * sin(c.t * 0.8 + j * 0.9 + i * 2) : 0); if (sofort) { q[j * 2] = v; q[j * 2 + 1] = 0; } else feder(q, j * 2, v, 14, dt); }
  finger(n, i, [0, 1, 2, 3, 4, 5, 6, 7].map(j => q[j * 2]));
}

/** Finger krümmen: q wie in STELLUNG. */
export function finger(n, i, q) {
  const s = i ? 1 : -1;
  for (let j = 0; j < 4; j++) { const c1 = q[j], mcp = 1.4 * c1 + q[7]; [mcp, 1.65 * c1, 1.0 * c1].forEach((v, k) => { const b = n[`f${i}${j}${k}`]; b.quaternion.copy(b.userData.ruhe).multiply(qc.setFromAxisAngle(va.set(0, 0, 1), -s * v)); }); }
  const b = n[`f${i}40`], ax = vb.copy(DAUMENACHSE); if (s > 0) ax.set(DAUMENACHSE.x, -DAUMENACHSE.y, -DAUMENACHSE.z); b.quaternion.setFromAxisAngle(va.set(0, 1, 0), -s * q[4] * 0.75).multiply(qc.setFromAxisAngle(va.set(1, 0, 0), q[5] * 0.8)).multiply(b.userData.ruhe).multiply(qc.setFromAxisAngle(ax, q[6] * 0.45)); for (const k of [1, 2]) { const d = n[`f${i}4${k}`]; d.quaternion.copy(d.userData.ruhe).multiply(qc.setFromAxisAngle(ax, q[6] * (k === 1 ? 0.8 : 1))); }
}

function gesicht(f, H, fe, dt, ruhig, c) {
  const n = f.n; if (!ruhig && f.zeit > (f.blinzelt ??= 1 + f.nr * 0.37 % 2)) { if (f.zeit > f.blinzelt + 0.17) f.blinzelt = f.zeit + (f.zufall() < 0.15 ? 0.25 : 2 + f.zufall() * 3.6); } const bl = !ruhig && f.zeit > f.blinzelt && f.zeit < f.blinzelt + 0.17 ? sin((f.zeit - f.blinzelt) / 0.17 * PI) : 0;
  // Augen springen kurz weiter, wie echte Blicke
  if (!ruhig && f.zeit > (f.sprung || 0)) { f.sprung = f.zeit + 0.6 + f.zufall() * 2.2; f.sx = (f.zufall() - 0.5) * 0.12; f.sy = (f.zufall() - 0.5) * 0.06; }
  const ax = fe(64, klemm(H.auge[0] + (f.sx || 0), -0.5, 0.5), 30), ay = fe(66, klemm(H.auge[1] + (f.sy || 0), -0.4, 0.4), 30), lid = klemm(fe(68, klemm(H.lid + (H.zwinker ? 0.3 : 0), -0.2, 1), 12), -0.2, 1), la = fe(70, klemm(H.lachen, -1, 1.4), 7), mu = fe(72, klemm(H.mund, 0, 1), 26), br = fe(74, klemm(H.braue, -0.8, 1.2), 9), zu = klemm(max(lid, bl), -0.1, 1);
  f.ges.a.set(max(0, zu), ax, ay, mu); f.ges.b.set(la, br);
  for (const i of [0, 1]) n[`auge${i}`].quaternion.setFromEuler(E.set(-ay, ax, 0, 'YXZ')); n.lidO.rotation.set(zu * (f.frau ? 0.72 : 0.65) - ay * 0.35 * (1 - zu), 0, 0); n.lidU.rotation.set(-0.1 * zu - max(0, la) * 0.13 - ay * 0.2, 0, 0); n.braue.position.copy(n.braue.userData.ort); n.braue.position.y += br * 0.0048; n.kiefer.rotation.set(mu * 0.2 - 0.03, 0, 0);
  for (const i of [0, 1]) { const m = n[`mund${i}`], s = i ? 1 : -1; m.position.copy(m.userData.ort); m.position.x += s * (max(0, la) * 0.0032 - mu * 0.001); m.position.y += la * 0.0034 - mu * 0.0012; m.position.z -= max(0, la) * 0.0014; }
}

/** Hauskatze: sitzt, schläft, läuft. */
export function baueKatze() {
  const g = new T.Group(), h = new Haut(), f = 0xd59a5c, c = 0xf6ead6, rumpf = h.glied(h.wurzel, 0, 0.25, 0, k => k.kapsel(0.085, 0.24, f, 0, 0, 0, { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.05] }).kapsel(0.06, 0.12, c, 0, -0.04, 0.05, { r: [Math.PI / 2, 0, 0] }));
  const kopf = h.glied(rumpf, 0, 0.1, 0.2, k => { k.kugel(0.082, f, 0, 0, 0, { s: [1.05, 0.95, 0.95] }).kugel(0.036, c, 0, -0.025, 0.062).kugel(0.01, 0xc77a6a, 0, -0.008, 0.097); for (const s of [-1, 1]) k.geo(new T.ConeGeometry(0.03, 0.06, 4), f, [s * 0.048, 0.082, -0.005], { r: [0, 0, s * -0.2] }).kugel(0.012, 0x2b241f, s * 0.034, 0.014, 0.07); });
  const beine = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => h.glied(rumpf, x * 0.05, -0.03, z * 0.13, k => k.kapsel(0.024, 0.15, f, 0, -0.1, 0).kugel(0.027, c, 0, -0.19, 0.012, { s: [1, 0.7, 1.2] }))), s1 = h.glied(rumpf, 0, 0.05, -0.2, k => k.kapsel(0.02, 0.15, f, 0, 0.08, 0)), s2 = h.glied(s1, 0, 0.17, 0, k => k.kapsel(0.018, 0.12, f, 0, 0.06, 0).kugel(0.02, c, 0, 0.13, 0));
  h.fertig(g); return { g, rumpf, kopf, beine, s1, s2, schritt: 0 };
}
export function poseKatze(f, geht, schlaeft, t, dt, ruhig) {
  const k = ruhig ? 1 : 1 - Math.exp(-7 * dt), w = ruhig ? 0 : 1, zu = (o, a, v) => { o[a] += (v - o[a]) * k; };
  zu(f.rumpf.position, 'y', geht ? 0.235 : schlaeft ? 0.09 : 0.21); zu(f.rumpf.rotation, 'x', geht || schlaeft ? 0 : -0.55);
  f.beine.forEach((b, i) => zu(b.rotation, 'x', geht ? Math.sin(f.schritt * 13 + (i % 3 ? 0 : Math.PI)) * 0.5 : schlaeft ? (i < 2 ? -1.5 : 1.5) : i < 2 ? 0.55 : -1.0));
  zu(f.kopf.rotation, 'x', schlaeft ? 0.5 : geht ? 0 : 0.5); zu(f.kopf.rotation, 'y', schlaeft || geht ? 0 : Math.sin(t * 0.5) * 0.6 * w); zu(f.s1.rotation, 'x', geht ? -0.5 : -1.5); zu(f.s2.rotation, 'x', geht ? -0.3 : 0.2); f.s2.rotation.z = Math.sin(t * 1.4) * 0.4 * w;
}
