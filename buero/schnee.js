// Schneedecke im Garten: uneben, an geräumten Wegen angehäuft. Wer hindurchgeht, hinterlässt Spuren.
import * as T from './vendor/three.module.js';

export const FELD = { x: 0, z: 3, b: 62, t: 46 };
/** Geräumt oder überdacht: Haus, Wege, Vorplatz, Poolterrasse, Lounge, Kapelle. */
const FREI = [[-14.7, -13.8, 14.7, 8.8], [-2.7, 7.9, 2.7, 25.4], [-16.4, 9.3, 0, 11.1], [0, 11.8, 23.4, 13.4], [21.5, 4.6, 23.5, 13.2], [-16.4, 7.8, -14.4, 11], [-28.8, -5.8, -14.1, 8.8], [-25.6, -9.5, -16.8, -5.6], [20.5, -0.7, 24.5, 4.7]];
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, w = t => t * t * (3 - 2 * t);
const rausch = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = w(x - i), b = w(y - j); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
/** Abstand zur nächsten geräumten Stelle, darin negativ. */
const rand = (x, z) => { let d = Math.hypot(x, z - 14) < 2.14 ? 2.14 - Math.hypot(x, z - 14) : Math.hypot(x, z - 14) - 4.9; for (const [a, b, c, e] of FREI) { const dx = Math.max(a - x, x - c), dz = Math.max(b - z, z - e); d = Math.min(d, dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)); } return d; };
/** Höhe der Schneedecke in Metern, 0 = kein Schnee. */
export function schneehoehe(x, z) {
  const d = rand(x, z); if (d <= 0) return 0; const u = w(Math.min(1, d / 0.45));
  return u * (0.04 + 0.13 * rausch(x * 0.32 + 7, z * 0.32) + 0.06 * rausch(x * 1.1, z * 1.1 + 3) + 0.018 * rausch(x * 3.1, z * 3.1)) + 0.05 * Math.exp(-(((d - 0.5) / 0.28) ** 2)) * (0.4 + rausch(x * 1.7, z * 1.7));
}
const WEISS = `float s1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}float s2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(s1(i),s1(i+vec2(1,0)),f.x),mix(s1(i+vec2(0,1)),s1(i+vec2(1,1)),f.x),f.y);}varying vec3 wP;`;
const PLATZ = 700, MASCHE = 0.25;
export function baueSchnee(g) {
  const nx = Math.round(FELD.b / MASCHE), nz = Math.round(FELD.t / MASCHE), x0 = FELD.x - FELD.b / 2, z0 = FELD.z - FELD.t / 2, H = new Float32Array((nx + 1) * (nz + 1)), p = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * MASCHE, z = z0 + j * MASCHE, h = H[j * (nx + 1) + i] = schneehoehe(x, z); p.push(x, h > 0 ? h : -0.045, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (H[a] + H[a + 1] + H[b] + H[b + 1] > 0) ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals();
  const stoff = new T.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.82 }); stoff.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WEISS)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat nah=1.-smoothstep(9.,34.,length(vViewPosition));{vec2 q=wP.xz;float e=.03,a=s2(q*7.)+.4*s2(q*23.);vec2 k=vec2(s2((q+vec2(e,0.))*7.)+.4*s2((q+vec2(e,0.))*23.)-a,s2((q+vec2(0.,e))*7.)+.4*s2((q+vec2(0.,e))*23.)-a);normal=normalize(normal-(viewMatrix*vec4(k.x,0.,k.y,0.)).xyz*1.1*nah);}')
    .replace('#include <opaque_fragment>', 'vec3 bl=normalize(vViewPosition);float fk=s1(floor(wP.xz*160.)+floor(bl.xy*14.));outgoingLight*=1.+step(.9965,fk)*nah*1.6;\n#include <opaque_fragment>'); }; stoff.customProgramCacheKey = () => 'nl-schnee';
  const decke = new T.Mesh(geo, stoff); decke.receiveShadow = true; g.add(decke);
  /** Höhe des Netzes, damit Spuren genau aufliegen. */
  const hoehe = (x, z) => { const u = (x - x0) / MASCHE, v = (z - z0) / MASCHE, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx || j >= nz) return 0; const a = u - i, b = v - j, q = (m, n) => H[(j + n) * (nx + 1) + i + m]; return a + b < 1 ? q(0, 0) + (q(1, 0) - q(0, 0)) * a + (q(0, 1) - q(0, 0)) * b : q(1, 1) + (q(0, 1) - q(1, 1)) * (1 - a) + (q(1, 0) - q(1, 1)) * (1 - b); };

  // ---- Spuren: jeder Abdruck ist ein flaches Stück mit eingedrückter Sohle
  const abdruck = new T.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.85, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); abdruck.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 u;varying vec3 tX,tZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nu=position.xz*vec2(1.,1.);tX=normalize(mat3(viewMatrix)*mat3(modelMatrix)*instanceMatrix[0].xyz);tZ=normalize(mat3(viewMatrix)*mat3(modelMatrix)*instanceMatrix[2].xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 u;varying vec3 tX,tZ;
float ei(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
float sohle(vec2 p){float a=ei(p-vec2(.004,.062),vec2(.05,.085)),b=ei(p-vec2(0.,-.082),vec2(.037,.05)),h=clamp(.5+.5*(b-a)/.05,0.,1.);return mix(b,a,h)-.05*h*(1.-h);}
float tiefe(vec2 p){float d=sohle(p);float r=smoothstep(.004,-.014,d);return -r*(1.+.10*sin(p.y*190.)*step(d,-.012))+.38*exp(-pow((d-.014)/.012,2.));}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat ti=tiefe(u);{float e=.004;vec2 k=vec2(tiefe(u+vec2(e,0.))-ti,tiefe(u+vec2(0.,e))-ti)/e*.03;normal=normalize(normal-tX*k.x-tZ*k.y);}diffuseColor.rgb*=mix(1.,.46,clamp(-ti,0.,1.));diffuseColor.a*=smoothstep(.05,.022,sohle(u));'); }; abdruck.customProgramCacheKey = () => 'nl-spur';
  const spuren = new T.InstancedMesh(new T.PlaneGeometry(0.24, 0.42).rotateX(-Math.PI / 2), abdruck, PLATZ); spuren.count = 0; spuren.receiveShadow = true; spuren.frustumCulled = false; g.add(spuren);
  let nr = 0; const m = new T.Matrix4(), hoch = new T.Vector3(), vor = new T.Vector3(), quer = new T.Vector3();
  return {
    decke, spuren, hoehe,
    /** Abdruck an dieser Stelle, dreh = Laufrichtung, links spiegelt die Sohle. Gibt false ohne Schnee. */
    spur(x, z, dreh, links) {
      const y = hoehe(x, z); if (y < 0.02) return false; const e = 0.12; hoch.set(hoehe(x - e, z) - hoehe(x + e, z), 2 * e, hoehe(x, z - e) - hoehe(x, z + e)).normalize(); vor.set(Math.sin(dreh), 0, Math.cos(dreh)); quer.crossVectors(hoch, vor).normalize(); vor.crossVectors(quer, hoch);
      m.makeBasis(quer, hoch, vor).setPosition(x, y + 0.004, z); if (links) m.scale(new T.Vector3(-1, 1, 1)); spuren.setMatrixAt(nr % PLATZ, m); nr++; spuren.count = Math.min(PLATZ, nr); spuren.instanceMatrix.needsUpdate = true; return true;
    },
    anzahl: () => spuren.count,
  };
}
