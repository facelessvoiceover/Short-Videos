// Baukasten: sammelt feste Teile und verschmilzt sie zu einem Objekt (wenige Zeichenaufrufe).
// Jede Ecke trägt Farbe, Werkstoff und örtliche Lage; daraus malt der Shader Maserung, Marmor, Gewebe und Messing ohne Bilddateien.
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { nassesGlas } from './wasser.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

// An Kanten rechnet die Kantenglättung den Schattenort sonst ausserhalb der Fläche aus: dunkle Punkte, die beim Bewegen flimmern
for (const n of ['shadowmap_pars_vertex', 'shadowmap_pars_fragment', 'normal_pars_vertex', 'normal_pars_fragment', 'color_pars_vertex', 'color_pars_fragment']) if (!T.ShaderChunk[n].includes('centroid')) T.ShaderChunk[n] = T.ShaderChunk[n].replaceAll('varying vec', 'centroid varying vec');
export const FARBE = { eiche: 0x855530, eicheHell: 0x9c6a40, nuss: 0x4d2c1b, leinen: 0xe2d8c6, putz: 0xe3dacb, messing: 0xc29a55, stahl: 0x24211f, ofen: 0x7c3529, kalk: 0xeae1d1, ziegel: 0x5a4a43, laden: 0x2f463c, stein: 0xcfc4b1, salbei: 0x5d6f5d, creme: 0xf1e9da, tinte: 0x1f2d40, sand: 0xb3a084 };
export const ART = { matt: 0, holz: 1, stoff: 2, stein: 3, metall: 4, haar: 5, haut: 6, putz: 7, leder: 8, lack: 9, teppich: 10 };
const VON = new Map([[FARBE.eiche, 1], [FARBE.eicheHell, 1], [FARBE.nuss, 1], [FARBE.stein, 3], [FARBE.messing, 4], [FARBE.kalk, 7], [FARBE.putz, 7], [FARBE.leinen, 2]]);
const RAUSCH = `varying vec4 vK;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const MALEN = `#include <color_fragment>
float kR=-1.,kM=-1.;{int a=int(vK.w+.5);vec3 p=vK.xyz;float nah=1.-smoothstep(.0015,.011,fwidth(p.x)+fwidth(p.y)+fwidth(p.z));
if(a==1){float g=n3(vec3(p.x*1.1,p.y*9.,p.z*9.)),j=sin((p.y+p.z)*62.+g*9.+p.x*.7);diffuseColor.rgb*=.86+.17*j*mix(.45,1.,nah)*.6+.24*g;diffuseColor.rgb*=1.-.2*nah*n3(vec3(p.x*7.,p.y*190.,p.z*190.));kR=.36+.12*g;}
else if(a==2){float w=sin(p.x*700.)*sin((p.y+p.z)*700.)*(1.-smoothstep(.0006,.003,fwidth(p.x)+fwidth(p.y)+fwidth(p.z)));diffuseColor.rgb*=(.95+.09*n3(p*9.))*(1.+.09*w);kR=.94;}
else if(a==3){float m=n3(p*2.3)+.5*n3(p*5.1),v=pow(1.-abs(sin(p.x*2.6+p.z*1.7+p.y*1.2+m*5.)),9.);diffuseColor.rgb*=.95+.09*n3(p*3.)-.2*v;kR=.32;}
else if(a==4){kM=.9;kR=.26;diffuseColor.rgb*=1.12;}
else if(a==5){float s=n3(vec3(p.x*7.,p.y*95.,p.z*95.));diffuseColor.rgb*=.68+.62*s;kR=.5;}
else if(a==6){diffuseColor.rgb*=.985+.03*n3(p*60.);kR=.56;}
else if(a==7){diffuseColor.rgb*=.965+.05*n3(p*3.)+.02*nah*n3(p*70.);kR=.88;}
else if(a==8){diffuseColor.rgb*=.9+.14*n3(p*7.)+.08*nah*n3(p*120.);kR=.42;}
else if(a==9)kR=.22;
else if(a==10){vec2 q=p.xy*2.6,c=abs(fract(q)-.5);float d=c.x+c.y,e=abs(d-.36),z=length(fract(q)-.5);vec2 q2=abs(fract(q*3.)-.5);diffuseColor.rgb*=.9+.12*n3(p*14.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.40,.20),.5*(1.-smoothstep(.02,.045,e))+.45*(1.-smoothstep(.07,.1,z)));diffuseColor.rgb*=1.-.28*(1.-smoothstep(.1,.16,q2.x+q2.y))*step(.42,d);diffuseColor.rgb*=1.+.1*(1.-smoothstep(.0006,.003,fwidth(p.x)+fwidth(p.y)))*sin(p.x*800.)*sin(p.y*800.);kR=.96;}}`;
const male = m => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 koord;varying vec4 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=koord*16.;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RAUSCH).replace('#include <color_fragment>', MALEN).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(kR>=0.)roughnessFactor=kR;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(kM>=0.)metalnessFactor=kM;');
}; m.customProgramCacheKey = () => 'nl-werkstoff'; return m; };
export const mattes = () => male(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
export const MATERIAL = {
  matt: mattes(),
  glas: nassesGlas(new T.MeshStandardMaterial({ color: 0xdfeeee, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false })),
  lampe: new T.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc67a, emissiveIntensity: 0.5 }),
};
const rund = r => r < 0.025 ? 6 : r < 0.06 ? 10 : r < 0.25 ? 16 : 24;   // kleine Teile brauchen wenige Ecken
const V = new T.Vector3(), C = new T.Color(); let stueck = 0;
const kurz = v => Math.round(T.MathUtils.clamp(v / 16, -1, 1) * 32767);
/** Fläche aus Ringen: f(u, v) → [x, y, z], u läuft rundum (0..1), v vom ersten zum letzten Ring. Enden schliessen mit einem Ring vom Radius 0. */
export function flaeche(nu, nv, f, masse = 0.5) {
  nu = Math.max(5, Math.round(nu * grob));
  const p = [], k = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { p.push(...f(i / nu, j / nv)); const a = i / nu * Math.PI * 2; k.push(j / nv * masse, Math.cos(a) * 0.1, Math.sin(a) * 0.1); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; ix.push(a, a + nu, b, b, a + nu, b + nu); }
  let vol = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map(n => p.slice(ix[i + n] * 3, ix[i + n] * 3 + 3)); vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  if (vol < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('koord', new T.Float32BufferAttribute(k, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** Offener Flicken: f(u, v) → [x, y, z], beide 0..1; Vorderseite dort, wo z wächst. */
export function flicken(nu, nv, f) {
  const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getZ(0) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); } return g;
}
/** Unter 1 baut alles gröber, für Figuren aus der Ferne. */
let grob = 1; export const groeber = (w, baue) => { const alt = grob; grob = w; try { return baue(); } finally { grob = alt; } };
export class Kit {
  constructor() { this.teile = {}; this.lage = null; }
  /** farbe: Zahl oder Funktion(Vektor) → Farbe. a: Werkstoff aus ART, sonst nach Farbe. */
  geo(g, farbe, p, { r = [0, 0, 0], s = [1, 1, 1], m = 'matt', a } = {}) {
    if (m === 'metall') { m = 'matt'; a ??= ART.metall; }
    const w = a ?? VON.get(farbe) ?? 0; if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, pos = g.attributes.position, mitK = g.attributes.koord;
    if (m === 'matt') {
      const fa = new Uint16Array(n * 4), ko = new Int16Array(n * 4), nr = stueck++; let ax = [0, 1, 2], mi = [0, 0, 0];
      if (!mitK && w) { g.computeBoundingBox(); const b = g.boundingBox, l = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v, i) => v * s[i]); ax.sort((i, j) => l[j] - l[i]); mi = [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2]; }
      const vx = (nr * 0.37) % 3 - 1.5, vy = (nr * 0.73) % 3 - 1.5; if (typeof farbe !== 'function') C.set(farbe);
      for (let i = 0; i < n; i++) {
        V.fromBufferAttribute(pos, i); if (typeof farbe === 'function') C.set(farbe(V)); fa[i * 4] = Math.min(1, C.r) * 65535; fa[i * 4 + 1] = Math.min(1, C.g) * 65535; fa[i * 4 + 2] = Math.min(1, C.b) * 65535; fa[i * 4 + 3] = 65535;
        if (mitK) { ko[i * 4] = kurz(mitK.getX(i) + vx); ko[i * 4 + 1] = kurz(mitK.getY(i)); ko[i * 4 + 2] = kurz(mitK.getZ(i)); } else if (w) { const q = [V.x, V.y, V.z]; ko[i * 4] = kurz((q[ax[0]] - mi[ax[0]]) * s[ax[0]] + vx); ko[i * 4 + 1] = kurz((q[ax[1]] - mi[ax[1]]) * s[ax[1]] + vy); ko[i * 4 + 2] = kurz((q[ax[2]] - mi[ax[2]]) * s[ax[2]]); }
        ko[i * 4 + 3] = kurz(w);
      }
      g.deleteAttribute('koord'); g.setAttribute('color', new T.BufferAttribute(fa, 4, true)); g.setAttribute('koord', new T.BufferAttribute(ko, 4, true));
    }
    for (const x of Object.keys(g.attributes)) if (!(m === 'matt' ? ['position', 'normal', 'color', 'koord'] : ['position', 'normal']).includes(x)) g.deleteAttribute(x);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s))); if (this.lage) g.applyMatrix4(this.lage);
    const no = g.attributes.normal, nk = new Int8Array(n * 4); for (let i = 0; i < n; i++) { nk[i * 4] = Math.round(no.getX(i) * 127); nk[i * 4 + 1] = Math.round(no.getY(i) * 127); nk[i * 4 + 2] = Math.round(no.getZ(i) * 127); } g.setAttribute('normal', new T.BufferAttribute(nk, 4, true));
    g.morphAttributes = {}; g.clearGroups(); (this.teile[m] ||= []).push(g); return this;
  }
  box(b, h, t, f, x, y, z, o = {}) { return this.geo(Math.min(b, h, t) < 0.045 || (o.k ?? 1) < 0.012 ? new T.BoxGeometry(b, h, t) : new RoundedBoxGeometry(b, h, t, 1, Math.min(o.k ?? 0.025, b / 2.1, h / 2.1, t / 2.1)), f, [x, y, z], o); }
  rohr(o1, u, h, f, x, y, z, o = {}) { return this.geo(new T.CylinderGeometry(o1, u, h, o.n || rund(Math.max(o1, u)), 1, !!o.offen), f, [x, y, z], o); }
  kugel(r, f, x, y, z, o = {}) { return this.geo(r > 0.3 ? new T.IcosahedronGeometry(r, 2) : new T.SphereGeometry(r, r < 0.035 ? 6 : rund(r * 1.4), r < 0.035 ? 4 : Math.ceil(rund(r * 1.4) * 0.6)), f, [x, y, z], o); }
  kapsel(r, h, f, x, y, z, o = {}) { return this.geo(new T.CapsuleGeometry(r, h, grob < 1 ? 1 : r < 0.03 ? 2 : 4, grob < 1 ? 5 : rund(r)), f, [x, y, z], o); }
  ring(r, d, f, x, y, z, o = {}) { return this.geo(new T.TorusGeometry(r, d, d < 0.013 ? 4 : d < 0.03 ? 5 : 7, Math.max(6, Math.round((r < 0.06 ? 9 : r < 0.15 ? 13 : 24) * (o.bogen ? 0.35 + 0.6 * o.bogen / (Math.PI * 2) : 1) * grob)), o.bogen || Math.PI * 2), f, [x, y, z], o); }
  /** ganz: ein einziges Objekt, z. B. für Mauern, die als Ganzes verschwinden. */
  an(eltern, schatten = true, ganz = false) {
    const netz = (m, g, wirft) => { const o = new T.Mesh(mergeGeometries(g), MATERIAL[m]); o.castShadow = wirft && schatten && m !== 'glas' && m !== 'lampe'; o.receiveShadow = m !== 'glas'; o.name = m; eltern.add(o); return o; };
    const klein = g => { g.computeBoundingSphere(); return g.boundingSphere.radius < 0.3; };   // Kleinkram grosser Baugruppen wirft keinen Schatten, das spart viele Dreiecke
    const l = Object.entries(this.teile).flatMap(([m, g]) => { if (ganz || m !== 'matt' || g.reduce((a, x) => a + x.attributes.position.count, 0) < 24e3) return [netz(m, g, true)]; const k = g.filter(klein), r = g.filter(x => !k.includes(x)); return [...(r.length ? [netz(m, r, true)] : []), ...(k.length ? [netz(m, k, false)] : [])]; });
    this.teile = {}; return l;
  }
}
export function textur(b, h, zeichne) { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'); zeichne(x, b, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { x }; return t; }
export function bild(eltern, b, h, t, x, y, z, leuchten = 0) { const m = new T.MeshStandardMaterial({ map: t, roughness: 0.8, ...(leuchten && { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: leuchten }) }), o = new T.Mesh(new T.PlaneGeometry(b, h), m); o.position.set(x, y, z); o.receiveShadow = !leuchten; eltern.add(o); return o; }

/** Flacher Stoff aus Rahmen, die sich nicht überdecken: ringe = [[Breite, Farbe], …], der letzte mit Breite 0 füllt die Mitte. y = Boden darunter. */
export function streifen(kit, x, z, b, t, y, ringe, h = 0.022, mitte = ART.stoff) {
  let a = b / 2, c = t / 2; const S = { k: 0.004, a: ART.stoff }, Y = y + h / 2 + 0.002; ringe.forEach(([w, f], i) => { if (!w) return kit.box(2 * a, h, 2 * c, f, x, Y, z, { k: 0.004, a: mitte }); for (const s of [-1, 1]) kit.box(2 * a, h, w, f, x, Y, z + s * (c - w / 2), S).box(w, h, 2 * (c - w), f, x + s * (a - w / 2), Y, z, S); a -= w; c -= w; }); return kit;
}
