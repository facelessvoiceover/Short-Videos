// Von weitem steht alles still: Mauern und Einrichtung werden dann in einem Zug gezeichnet statt in über hundert einzelnen. Gleiche Punkte, gleiche Farben.
import * as T from './vendor/three.module.js';
import { MATERIAL } from './bauteile.js';

/** Netz aus festen Netzen in Weltlage. Als Schritte, damit das Bild dabei weiterläuft. */
export function* verbuendle(netze) {
  const n = netze.reduce((a, o) => a + o.geometry.attributes.position.count, 0), m = netze.reduce((a, o) => a + o.geometry.index.count, 0), g = new T.BufferGeometry(), F = {}, ix = new Uint32Array(m), v = new T.Vector3(), nm = new T.Matrix3(); let e = 0, q = 0;
  for (const [k, a] of Object.entries(netze[0].geometry.attributes)) F[k] = new T.BufferAttribute(new a.array.constructor(n * a.itemSize), a.itemSize, a.normalized);
  for (const o of netze) {
    const G = o.geometry, z = G.attributes.position.count, x = G.index.array; nm.getNormalMatrix(o.matrixWorld); for (const k in F) F[k].array.set(G.attributes[k].array, e * F[k].itemSize);
    for (let i = e; i < e + z; i++) { v.fromBufferAttribute(F.position, i).applyMatrix4(o.matrixWorld); F.position.setXYZ(i, v.x, v.y, v.z); const w = F.normal.array, j = i * 4; v.set(w[j], w[j + 1], w[j + 2]).applyMatrix3(nm); w[j] = Math.round(v.x); w[j + 1] = Math.round(v.y); w[j + 2] = Math.round(v.z); }
    for (let i = 0; i < x.length; i++) ix[q++] = x[i] + e; e += z; yield;
  }
  for (const k in F) g.setAttribute(k, F[k]); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
const M = new T.Vector3(), ort = o => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return M.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).x; };
/** In drei Teilen von West nach Ost, damit wegfällt, was nicht im Bild ist. gruppen: { name: () => Netze }. zeige(name, an) tauscht zwischen den einzelnen Netzen und dem Bündel. */
export function* baueBuendel(szene, gruppen) {
  const alle = {}; for (const [name, l] of Object.entries(gruppen)) {
    alle[name] = { an: false, netze: l, teile: [] }; for (const wirft of [true, false]) for (const [x0, x1] of [[-1e3, -8], [-8, 8], [8, 1e3]]) { const t = l.filter(o => { const x = ort(o); return o.castShadow === wirft && x >= x0 && x < x1; }); if (!t.length) continue; const o = new T.Mesh(yield* verbuendle(t), MATERIAL.matt); o.castShadow = wirft; o.receiveShadow = true; o.visible = false; o.userData.durch = 1; o.name = `buendel-${name}`; szene.add(o); alle[name].teile.push(o); yield; } }
  // Einzelne Netze verschwinden über die Ebene, nicht über visible: Das gehört der Szene und ihren Regeln
  return { alle, zeige(name, an) { const b = alle[name]; if (b.an === an) return false; b.an = an; for (const o of b.teile) o.visible = an; for (const o of b.netze) o.layers.set(an ? 1 : 0); return true; } };
}
