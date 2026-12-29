// Spiegelbild einer ebenen Fläche: die Szene wird von der anderen Seite noch einmal gezeichnet. Für Wandspiegel, Pool und Pfützen.
import * as T from './vendor/three.module.js';
import { zwilling } from './bauteile.js';
import { WASSER } from './wasser.js';

export function spiegelbild(renderer) {
  const netze = [], echt = [];
  /** Zwillinge einsetzen. Was im Spiegelbild kleiner als zwei Bildpunkte wäre, entfällt. */
  const mitte = new T.Vector3(), weg = []; const tausche = (szene, kam, k) => { szene.traverse(o => { if (o.material && !Array.isArray(o.material)) {
    const s = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.layers.mask === 1 && o.geometry.boundingSphere; if (s && s.radius * o.matrixWorld.getMaxScaleOnAxis() * k < mitte.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(kam.position)) { o.layers.mask = 0; weg.push(o); return; }
    netze.push(o); echt.push(o.material); o.material = zwilling(o.material); } }); }, zurueck = () => { netze.forEach((o, i) => { o.material = echt[i]; }); for (const o of weg) o.layers.mask = 1; weg.length = netze.length = echt.length = 0; };
  const ecke = new T.Vector4(), schnitt = new T.Matrix4(), RAND = 0.12;   // so weit verzerren die Wellen das Bild
  /** Welcher Teil des Bildes zeigt die Fläche, gesehen vom Auge hinter dem Spiegel? Nur der wird gezeichnet. null = nicht sicher, dann alles. */
  const feld = (kamera, ecken) => { let a = 1, b = 1, c = -1, d = -1; for (const p of ecken) { ecke.set(p.x, p.y, p.z, 1).applyMatrix4(kamera.matrixWorldInverse).applyMatrix4(kamera.projectionMatrix); if (ecke.w < 0.05) return null; const x = ecke.x / ecke.w, y = ecke.y / ecke.w; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
    const B = ziel.width, H = ziel.height, x0 = Math.max(0, Math.floor(((a + 1) / 2 - RAND) * B)), y0 = Math.max(0, Math.floor(((b + 1) / 2 - RAND) * H)), x1 = Math.min(B, Math.ceil(((c + 1) / 2 + RAND) * B)), y1 = Math.min(H, Math.ceil(((d + 1) / 2 + RAND) * H)); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : [0, 0, 0, 0]; };
  const ziel = new T.WebGLRenderTarget(256, 256, { samples: 4, type: T.HalfFloatType }), kam = new T.PerspectiveCamera(), M = new T.Matrix4(), ebene = new T.Plane(), e4 = new T.Vector4(), q = new T.Vector4(), auge = new T.Vector3(), an = new T.Vector3(), a = new T.Vector3(), dreh = new T.Matrix4();
  return {
    ziel, bild: ziel.texture, M,
    /** Grafikprogramme für das Spiegelbild in kleinen Schritten anlegen. */
    *bereite(szene, kamera) { const da = new Set(), l = []; szene.traverse(o => { const m = o.material; if (m && !Array.isArray(m)) { const k = `${m.id}${o.isSkinnedMesh}${o.isInstancedMesh}${!!o.instanceColor}`; if (!da.has(k)) { da.add(k); l.push(o); } } });
      for (const o of l) { const m = o.material, alt = renderer.getRenderTarget(), kinder = o.children; o.material = zwilling(m); o.children = []; renderer.setRenderTarget(ziel); renderer.compile(o, kamera, szene); renderer.setRenderTarget(alt); o.material = m; o.children = kinder; yield; } },
    groesse(b, h) { ziel.setSize(Math.max(64, b | 0), Math.max(64, h | 0)); },
    /** p Punkt auf der Fläche, n Richtung nach vorn. Gibt false, wenn man die Rückseite sieht. */
    male(szene, kamera, p, n, ecken) {
      auge.setFromMatrixPosition(kamera.matrixWorld); a.copy(p).sub(auge); if (a.dot(n) > -0.02) return false;
      kam.position.copy(a).reflect(n).negate().add(p); dreh.extractRotation(kamera.matrixWorld); an.set(0, 0, -1).applyMatrix4(dreh).add(auge); a.copy(p).sub(an).reflect(n).negate().add(p); kam.up.set(0, 1, 0).applyMatrix4(dreh).reflect(n); kam.lookAt(a); kam.far = kamera.far; kam.updateMatrixWorld(); kam.projectionMatrix.copy(kamera.projectionMatrix);
      M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(kam.projectionMatrix).multiply(kam.matrixWorldInverse);
      // Alles hinter der Fläche wird abgeschnitten (schräge Nahebene)
      ebene.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(kam.matrixWorldInverse); e4.set(ebene.normal.x, ebene.normal.y, ebene.normal.z, ebene.constant); const z = kam.projectionMatrix.elements;
      q.set((Math.sign(e4.x) + z[8]) / z[0], (Math.sign(e4.y) + z[9]) / z[5], -1, (1 + z[10]) / z[14]); e4.multiplyScalar(2 / e4.dot(q)); z[2] = e4.x; z[6] = e4.y; z[10] = e4.z + 1 - 0.002; z[14] = e4.w; kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
      const alt = renderer.getRenderTarget(); const f = ecken && feld(kam, ecken); if (f && !f[2]) return false;
      ziel.scissorTest = false; ziel.viewport.set(0, 0, ziel.width, ziel.height); if (f) { const [x, y, b, h] = f, B = ziel.width, H = ziel.height, sx = B / b, sy = H / h; schnitt.set(sx, 0, 0, sx - 1 - 2 * x / b, 0, sy, 0, sy - 1 - 2 * y / h, 0, 0, 1, 0, 0, 0, 0, 1); kam.projectionMatrix.premultiply(schnitt); kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); }
      renderer.setRenderTarget(ziel); renderer.clear(); if (f) { ziel.viewport.set(...f); ziel.scissor.set(...f); ziel.scissorTest = true; renderer.setRenderTarget(ziel); }
      tausche(szene, kam, ziel.height * kamera.projectionMatrix.elements[5] / 2); renderer.render(szene, kam); zurueck(); renderer.setRenderTarget(alt); return true;
    },
  };
}
/** Glas eines Wandspiegels, rund mit geschliffenem Rand. */
export const spiegelglas = s => new T.ShaderMaterial({
  uniforms: { bild: { value: s.bild }, M: { value: s.M }, oben: WASSER.oben },
  vertexShader: 'uniform mat4 M;varying vec4 q;varying vec2 u;void main(){u=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);q=M*w;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform sampler2D bild;uniform vec3 oben;varying vec4 q;varying vec2 u;void main(){float r=length(u),k=smoothstep(.9,.93,r);vec4 b=texture2D(bild,q.xy/q.w+u*k*.012);gl_FragColor=vec4((b.rgb+oben*(1.-b.a))*vec3(.94,.96,.95)*(1.+.22*k)+.02,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
