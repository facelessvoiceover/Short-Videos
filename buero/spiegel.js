// Spiegelbild einer ebenen Fläche: die Szene wird von der anderen Seite noch einmal gezeichnet. Für Wandspiegel, Pool und Pfützen.
import * as T from './vendor/three.module.js';
import { WASSER } from './wasser.js';

export function spiegelbild(renderer) {
  const ziel = new T.WebGLRenderTarget(256, 256, { samples: 4, type: T.HalfFloatType }), kam = new T.PerspectiveCamera(), M = new T.Matrix4(), ebene = new T.Plane(), e4 = new T.Vector4(), q = new T.Vector4(), auge = new T.Vector3(), an = new T.Vector3(), a = new T.Vector3(), dreh = new T.Matrix4();
  return {
    ziel, bild: ziel.texture, M,
    groesse(b, h) { ziel.setSize(Math.max(64, b | 0), Math.max(64, h | 0)); },
    /** p Punkt auf der Fläche, n Richtung nach vorn. Gibt false, wenn man die Rückseite sieht. */
    male(szene, kamera, p, n) {
      auge.setFromMatrixPosition(kamera.matrixWorld); a.copy(p).sub(auge); if (a.dot(n) > -0.02) return false;
      kam.position.copy(a).reflect(n).negate().add(p); dreh.extractRotation(kamera.matrixWorld); an.set(0, 0, -1).applyMatrix4(dreh).add(auge); a.copy(p).sub(an).reflect(n).negate().add(p); kam.up.set(0, 1, 0).applyMatrix4(dreh).reflect(n); kam.lookAt(a); kam.far = kamera.far; kam.updateMatrixWorld(); kam.projectionMatrix.copy(kamera.projectionMatrix);
      M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(kam.projectionMatrix).multiply(kam.matrixWorldInverse);
      // Alles hinter der Fläche wird abgeschnitten (schräge Nahebene)
      ebene.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(kam.matrixWorldInverse); e4.set(ebene.normal.x, ebene.normal.y, ebene.normal.z, ebene.constant); const z = kam.projectionMatrix.elements;
      q.set((Math.sign(e4.x) + z[8]) / z[0], (Math.sign(e4.y) + z[9]) / z[5], -1, (1 + z[10]) / z[14]); e4.multiplyScalar(2 / e4.dot(q)); z[2] = e4.x; z[6] = e4.y; z[10] = e4.z + 1 - 0.002; z[14] = e4.w; kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
      const alt = renderer.getRenderTarget(); renderer.setRenderTarget(ziel); renderer.clear(); renderer.render(szene, kam); renderer.setRenderTarget(alt); return true;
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
