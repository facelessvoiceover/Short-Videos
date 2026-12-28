// Der Brunnen im Hof: Mittelstrahl, zwölf Bogenstrahlen, Wasserschleier über den Schalen, Spritzer und Schaum. Die Bahnen der Tropfen rechnet die Grafikkarte nach dem Wurfgesetz.
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { FARBE as F } from './bauteile.js';
import { BZ } from './grundriss.js';
import { WASSER, wasserflaeche } from './wasser.js';

const P2 = Math.PI / 2, G = 9.81;
/** Radien und Höhen: Becken, untere und obere Schale, Düse. r Rand, y Wasserspiegel. */
export const BECKEN = { r: 2.35, y: 0.46 }, SCHALE = [{ r: 1.15, y: 1.32, fuss: 1.0 }, { r: 0.58, y: 2.12, fuss: 1.86 }], DUESE = 2.5;
/** Wurf von r0/y0 nach r1/y1 mit Scheitel h über dem Start: [Tempo waagrecht, Tempo hoch, Flugzeit]. */
export function wurf(r0, y0, r1, y1, h) { const vy = Math.sqrt(2 * G * h), t = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * G * (y1 - y0)))) / G; return [(r1 - r0) / t, vy, t]; }

const zufall = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function baueBrunnen(k, eltern) {
  const lathe = (l, f, y, n = 56) => k.geo(new T.LatheGeometry(l.map(p => new T.Vector2(...p)), n), f, [0, y, BZ]), R = BECKEN.r;
  // ---- Stein: Becken mit Profil, Fuss, zwei Schalen mit gewelltem Rand, Knauf mit Düse
  lathe([[0, 0], [R + 0.02, 0], [R + 0.02, 0.07], [R - 0.06, 0.12], [R - 0.1, 0.4], [R + 0.02, 0.47], [R + 0.06, 0.56], [R, 0.61], [R - 0.24, 0.61], [R - 0.27, 0.56], [R - 0.27, 0.06], [0, 0.06]], F.stein, 0.015, 64); k.ring(R + 0.22, 0.05, F.stein, 0, 0.03, BZ, { r: [P2, 0, 0] });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; k.box(0.12, 0.3, 0.05, 0xdcd2c0, Math.sin(a) * (R - 0.07), 0.27, BZ + Math.cos(a) * (R - 0.07), { r: [0, a, 0], k: 0.02 }); }
  lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0.3, 0.16], [0.17, 0.4], [0.2, 0.55], [0.14, 0.62], [0.2, 0.92], [0.1, 1.0]], F.stein, 0.06, 28); lathe([[0, 0], [0.16, 0], [0.09, 0.08], [0.075, 0.26], [0.12, 0.34], [0.07, 0.42], [0.12, 0.58], [0, 0.6]], F.stein, 1.26, 22);
  for (const s of SCHALE) { lathe([[0.05, 0], [s.r * 0.45, 0.05], [s.r * 0.86, 0.2], [s.r * 0.99, 0.33], [s.r, 0.36], [s.r * 0.95, 0.365], [s.r * 0.88, 0.3], [s.r * 0.5, 0.15], [0.05, 0.12]], F.stein, s.fuss, 44); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; k.kugel(s.r * 0.055, 0xdcd2c0, Math.sin(a) * s.r * 0.93, s.fuss + 0.25, BZ + Math.cos(a) * s.r * 0.93, { s: [1, 1.5, 1] }); } }
  lathe([[0, 0], [0.08, 0], [0.05, 0.05], [0.075, 0.16], [0.05, 0.24], [0.02, 0.3], [0, 0.3]], F.messing, 2.06, 18); k.rohr(0.022, 0.03, 0.18, F.messing, 0, DUESE - 0.08, BZ);
  const N = 12, RD = R - 0.42; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; k.rohr(0.018, 0.026, 0.12, F.messing, Math.sin(a) * RD, BECKEN.y + 0.02, BZ + Math.cos(a) * RD, { r: [-Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], n: 10 }); }

  const g = new T.Group(); g.position.set(0, 0, BZ); g.userData.durch = 1; eltern.add(g);
  const spiegel = new T.Mesh(mergeGeometries([new T.CircleGeometry(R - 0.26, 48).rotateX(-P2).translate(0, BECKEN.y, 0), ...SCHALE.map(s => new T.CircleGeometry(s.r * 0.92, 36).rotateX(-P2).translate(0, s.y, 0))]), wasserflaeche({ farbe: 0x4f929b, unruhe: 1.5, klar: 0.5, eigen: 0 })); g.add(spiegel);

  // ---- Tropfen: jeder kennt Start, Tempo, Flugzeit und Versatz. Gezeichnet als kleine Striche in Flugrichtung
  const z = zufall(77), start = [], tempo = [], wert = [], dazu = (p, v, dauer, gr, hell = 1) => { start.push(...p, dauer); tempo.push(...v, z()); wert.push(gr, hell); }, w = v => (z() - 0.5) * v;
  for (let i = 0; i < 420; i++) { const a = z() * 6.283, vy = 4.35 * (0.93 + z() * 0.09), v = 0.06 + z() * 0.24, t = (vy + Math.sqrt(vy * vy + 2 * G * (DUESE - SCHALE[1].y))) / G; dazu([w(0.02), DUESE, w(0.02)], [Math.sin(a) * v, vy, Math.cos(a) * v], t, 0.02 + z() * 0.016); }   // Mittelstrahl
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), [vr, vy, t] = wurf(RD, BECKEN.y + 0.08, SCHALE[0].r * 0.8, SCHALE[0].y, 1.5); for (let j = 0; j < 62; j++) { const f = 1 + w(0.022), q = w(0.03); dazu([s * RD, BECKEN.y + 0.08, c * RD], [s * vr * f + c * q, vy * (1 + w(0.014)), c * vr * f - s * q], t, 0.015 + z() * 0.013); } }   // Bogen vom Beckenrand in die untere Schale
  for (const [r0, r1, y, n, v] of [[0, 0.4, SCHALE[1].y, 90, 1.1], [0.62, 1.0, SCHALE[0].y, 230, 1.25], [1.18, 1.5, BECKEN.y, 330, 1.5]]) for (let i = 0; i < n; i++) { const a = z() * 6.283, r = r0 + (r1 - r0) * z(), vy = v * (0.5 + z() * 0.9), q = w(1.1), u = w(1.1); dazu([Math.sin(a) * r, y, Math.cos(a) * r], [q, vy, u], 2 * vy / G, 0.007 + z() * 0.009, 0.8); }   // Spritzer beim Aufschlag
  const geo = new T.InstancedBufferGeometry(), ecke = new T.PlaneGeometry(1, 1); geo.index = ecke.index; geo.setAttribute('position', ecke.attributes.position); geo.instanceCount = wert.length / 2;
  geo.setAttribute('start', new T.InstancedBufferAttribute(new Float32Array(start), 4)); geo.setAttribute('tempo', new T.InstancedBufferAttribute(new Float32Array(tempo), 4)); geo.setAttribute('wert', new T.InstancedBufferAttribute(new Float32Array(wert), 2));
  const hell = { value: new T.Color(1, 1, 1) }, uhr = { value: 0 }, ENDE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const tropfen = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uhr, hell }, vertexShader: `attribute vec4 start,tempo;attribute vec2 wert;uniform float uhr;varying vec2 u;varying float a;
void main(){float t=fract(uhr/start.w+tempo.w)*start.w;vec3 p=start.xyz+tempo.xyz*t;p.y-=4.905*t*t;vec3 v=tempo.xyz;v.y-=9.81*t;vec4 m=modelViewMatrix*vec4(p,1.);vec3 d=mat3(modelViewMatrix)*v;vec2 r=length(d.xy)>1e-4?normalize(d.xy):vec2(0.,1.);
float px=max(wert.x*1.35,-m.z*.0013),lang=px+length(d.xy)*.02;u=position.xy*2.;m.xy+=r*position.y*lang+vec2(-r.y,r.x)*position.x*px;a=wert.y*min(1.,wert.x/px)*smoothstep(0.,.04,t)*smoothstep(start.w,start.w*.93,t);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform vec3 hell;varying vec2 u;varying float a;void main(){float r=dot(u,u);if(r>1.)discard;float l=smoothstep(.55,.0,length(u-vec2(-.3,.35)));gl_FragColor=vec4(hell*mix(vec3(.93,.98,1.)+l*.5,vec3(.36,.56,.66),smoothstep(.25,.95,r)),a*(1.-r*r)*.92);` + ENDE })); tropfen.frustumCulled = false; tropfen.renderOrder = 3; g.add(tropfen);

  // ---- Schleier: Wasser läuft über den Rand der Schalen und reisst im Fallen in Fäden auf
  const schleier = (r, y0, y1, n) => { const [v, , t] = [0.42, 0, Math.sqrt(2 * (y0 - y1) / G)], p = [], uv = [], ix = [], H = 14; for (let j = 0; j <= H; j++) for (let i = 0; i <= n; i++) { const q = j / H, zt = t * Math.sqrt(q), a = i / n * Math.PI * 2, rr = r + v * zt; p.push(Math.sin(a) * rr, y0 - (y0 - y1) * q, Math.cos(a) * rr); uv.push(i / n, zt); } for (let j = 0; j < H; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setAttribute('teil', new T.Float32BufferAttribute(new Array(p.length / 3).fill(0).flatMap(() => [r * 24, t]), 2)); o.setIndex(ix); return o; };
  const vorhang = new T.Mesh(mergeGeometries([schleier(SCHALE[1].r * 0.99, SCHALE[1].fuss + 0.37, SCHALE[0].y, 48), schleier(SCHALE[0].r * 0.99, SCHALE[0].fuss + 0.37, BECKEN.y, 72)]), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uhr, hell }, vertexShader: 'attribute vec2 teil;varying vec2 u,q;varying float w;void main(){u=uv;q=teil;vec4 m=modelViewMatrix*vec4(position,1.);w=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 hell;uniform float uhr;varying vec2 u,q;varying float w;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}float n(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,m),b=mod(i.x+1.,m);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
void main(){float t=mod(uhr,512.)-u.y,m=floor(q.x),f=u.y/q.y,a=n(vec2(u.x*m,t*5.),m),b=n(vec2(u.x*m*3.,t*13.),m*3.),nah=1.-smoothstep(7.,22.,w),s=mix(.55,a*.62+b*.38,mix(.45,1.,nah));float d=smoothstep(f*.62,f*.62+.3,s);gl_FragColor=vec4(hell*mix(vec3(.42,.6,.69),vec3(.95,1.,1.02),smoothstep(.35,.8,b*.6+a*.4)),d*(.3+.5*s)*(1.-.2*f));` + ENDE })); vorhang.renderOrder = 2; vorhang.frustumCulled = false; g.add(vorhang);
  // ---- Schaum, wo das Wasser auftrifft
  const saum = (r0, r1, y) => { const o = new T.RingGeometry(r0, r1, 64, 1).rotateX(-P2).translate(0, y, 0), u = o.attributes.uv, p = o.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, Math.hypot(p.getX(i), p.getZ(i)) < (r0 + r1) / 2 ? -1 : 1, 0); return o; };
  const schaum = new T.Mesh(mergeGeometries([saum(1.12, 1.56, BECKEN.y + 0.012), saum(0.56, 1.0, SCHALE[0].y + 0.01), saum(0.06, 0.4, SCHALE[1].y + 0.01)]), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uhr, hell }, vertexShader: 'varying vec3 p;varying float s,w;void main(){p=position;s=uv.x;vec4 m=modelViewMatrix*vec4(position,1.);w=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 hell;uniform float uhr;varying vec3 p;varying float s,w;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float t=mod(uhr,512.),r=length(p.xz),nah=1.-smoothstep(8.,24.,w);vec2 q=p.xz-normalize(p.xz)*t*.12;float a=n(q*13.+vec2(t*.7,0.))*.55+n(q*31.-vec2(0.,t*1.3))*.45,d=mix(.4,smoothstep(.36,.78,a),nah)*(1.-s*s);gl_FragColor=vec4(hell*vec3(.93,.97,.98),d*.75);` + ENDE })); schaum.renderOrder = 1; g.add(schaum);
  const bewege = t => { uhr.value = t % 4096; }; bewege(0.3);
  return { bewege, licht: f => hell.value.copy(f), g };
}
