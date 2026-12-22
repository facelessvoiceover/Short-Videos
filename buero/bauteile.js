// Baukasten: sammelt feste Teile und verschmilzt sie pro Material zu einem Objekt (wenige Zeichenaufrufe).
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export const FARBE = { eiche: 0xb98a58, eicheHell: 0xd0a878, nuss: 0x6d472e, leinen: 0xe9dfcf, putz: 0xe6dccb, messing: 0xc79a4b, stahl: 0x2c2a28, ofen: 0xa5553a, kalk: 0xf1e4cd, ziegel: 0xb9613f, laden: 0x5f7f78, stein: 0xcbbda4, salbei: 0x7d8a6a, creme: 0xf6f0e4, tinte: 0x2b3440, sand: 0xcdb898 };
export const MATERIAL = {
  matt: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  metall: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.9 }),
  glas: new T.MeshStandardMaterial({ color: 0xdfeeee, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }),
  lampe: new T.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc67a, emissiveIntensity: 0.5 }),
};
const rund = r => r < 0.025 ? 6 : r < 0.06 ? 10 : r < 0.25 ? 14 : 20;   // kleine Teile brauchen wenige Ecken
export class Kit {
  constructor() { this.teile = {}; this.lage = null; }
  geo(g, farbe, p, { r = [0, 0, 0], s = [1, 1, 1], m = 'matt' } = {}) {
    if (g.index) g = g.toNonIndexed();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal'].includes(n)) g.deleteAttribute(n);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)));
    if (this.lage) g.applyMatrix4(this.lage);
    const c = new T.Color(farbe), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.morphAttributes = {}; g.clearGroups(); (this.teile[m] ||= []).push(g); return this;
  }
  box(b, h, t, f, x, y, z, o = {}) { return this.geo(Math.min(b, h, t) < 0.045 || (o.k ?? 1) < 0.012 ? new T.BoxGeometry(b, h, t) : new RoundedBoxGeometry(b, h, t, 1, Math.min(o.k ?? 0.025, b / 2.1, h / 2.1, t / 2.1)), f, [x, y, z], o); }
  rohr(o1, u, h, f, x, y, z, o = {}) { return this.geo(new T.CylinderGeometry(o1, u, h, o.n || rund(Math.max(o1, u)), 1, !!o.offen), f, [x, y, z], o); }
  kugel(r, f, x, y, z, o = {}) { return this.geo(r > 0.3 ? new T.IcosahedronGeometry(r, 2) : new T.SphereGeometry(r, rund(r * 1.4), Math.ceil(rund(r * 1.4) * 0.6)), f, [x, y, z], o); }
  kapsel(r, h, f, x, y, z, o = {}) { return this.geo(new T.CapsuleGeometry(r, h, r < 0.03 ? 2 : 4, rund(r)), f, [x, y, z], o); }
  ring(r, d, f, x, y, z, o = {}) { return this.geo(new T.TorusGeometry(r, d, d < 0.02 ? 5 : 7, r < 0.1 ? 14 : 24, o.bogen || Math.PI * 2), f, [x, y, z], o); }
  an(eltern, schatten = true) {
    const netz = (m, g, wirft) => { const o = new T.Mesh(mergeGeometries(g), MATERIAL[m]); o.castShadow = wirft && schatten && m !== 'glas' && m !== 'lampe'; o.receiveShadow = m !== 'glas'; o.name = m; eltern.add(o); return o; };
    const klein = g => { g.computeBoundingSphere(); return g.boundingSphere.radius < 0.3; };   // Kleinkram grosser Baugruppen wirft keinen Schatten, das spart viele Dreiecke
    const l = Object.entries(this.teile).flatMap(([m, g]) => { if (m !== 'matt' || g.reduce((a, x) => a + x.attributes.position.count, 0) < 24e3) return [netz(m, g, true)]; const k = g.filter(klein), r = g.filter(x => !k.includes(x)); return [...(r.length ? [netz(m, r, true)] : []), ...(k.length ? [netz(m, k, false)] : [])]; });
    this.teile = {}; return l;
  }
}
export function textur(b, h, zeichne) { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'); zeichne(x, b, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { x }; return t; }
export function bild(eltern, b, h, t, x, y, z, leuchten = 0) { const m = new T.MeshStandardMaterial({ map: t, roughness: 0.8, ...(leuchten && { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: leuchten }) }), o = new T.Mesh(new T.PlaneGeometry(b, h), m); o.position.set(x, y, z); o.receiveShadow = !leuchten; eltern.add(o); return o; }
