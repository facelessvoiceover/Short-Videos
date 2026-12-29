// Baukasten: sammelt feste Teile und verschmilzt sie zu einem Objekt (wenige Zeichenaufrufe).
// Jede Ecke trägt Farbe, Werkstoff und örtliche Lage; daraus malt der Shader Maserung, Marmor, Gewebe und Messing ohne Bilddateien.
import * as T from './vendor/three.module.js';
import { spaeter } from './spaeter.js';
import { nassesGlas } from './wasser.js';

// An Kanten rechnet die Kantenglättung den Schattenort sonst ausserhalb der Fläche aus: dunkle Punkte, die beim Bewegen flimmern
for (const n of ['shadowmap_pars_vertex', 'shadowmap_pars_fragment', 'normal_pars_vertex', 'normal_pars_fragment', 'color_pars_vertex', 'color_pars_fragment']) if (!T.ShaderChunk[n].includes('centroid')) T.ShaderChunk[n] = T.ShaderChunk[n].replaceAll('varying vec', 'centroid varying vec');
export const FARBE = { eiche: 0x855530, eicheHell: 0x9c6a40, nuss: 0x4d2c1b, leinen: 0xe2d8c6, putz: 0xe3dacb, messing: 0xc29a55, stahl: 0x24211f, ofen: 0x7c3529, kalk: 0xeae1d1, ziegel: 0x5a4a43, laden: 0x2f463c, stein: 0xcfc4b1, ocker: 0xe0c998, hof: 0xe3d0ac, serena: 0xa4998a, terrakotta: 0xb4694a, salbei: 0x5d6f5d, creme: 0xf1e9da, tinte: 0x1f2d40, sand: 0xb3a084 };
export const ART = { matt: 0, holz: 1, stoff: 2, stein: 3, metall: 4, haar: 5, haut: 6, putz: 7, leder: 8, lack: 9, teppich: 10, fassade: 11, sandstein: 12, laub: 13, balken: 14 };
const VON = new Map([[FARBE.eiche, 1], [FARBE.eicheHell, 1], [FARBE.nuss, 1], [FARBE.stein, 3], [FARBE.messing, 4], [FARBE.kalk, 7], [FARBE.putz, 7], [FARBE.leinen, 2], [FARBE.ocker, 11], [FARBE.hof, 11], [FARBE.serena, 12]]);
// Zufallswerte in einem kleinen Würfel statt gerechnet: das Grafikprogramm bleibt kurz, sonst übersetzt es der Browser zwanzig Sekunden lang
const RAUSCHBILD = (() => { const n = 32, d = new Uint8Array(n * n * n); let s = 9176; for (let i = 0; i < d.length; i++) d[i] = (s = (s * 16807) % 2147483647) / 2147483647 * 255; const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
// Eine Lampe ohne Licht an dieser Stelle (aus oder zu weit weg) wird übersprungen: gleiches Bild, viel weniger Arbeit je Bildpunkt
{ const n = 'lights_fragment_begin', c = T.ShaderChunk[n], ruf = 'RE_Direct( directLight, geometryPosition'; if (!c.includes('if ( directLight.visible ) ' + ruf)) T.ShaderChunk[n] = c.replaceAll(ruf, 'if ( directLight.visible ) ' + ruf); }
const RAUSCH = `varying vec4 vK;varying vec3 vW;
uniform highp sampler3D uRausch;
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return texture(uRausch,(i+f+.5)/32.).r;}`;
const MALEN = `#include <color_fragment>
float kR=-1.,kM=-1.;{int a=int(vK.w+.5);vec3 p=vK.xyz;float nah=1.-smoothstep(.0015,.011,fwidth(p.x)+fwidth(p.y)+fwidth(p.z));
if(a==1){float g=n3(vec3(p.x*1.1,p.y*9.,p.z*9.)),j=sin((p.y+p.z)*62.+g*9.+p.x*.7);diffuseColor.rgb*=.86+.17*j*mix(.45,1.,nah)*.6+.24*g;diffuseColor.rgb*=1.-.2*nah*n3(vec3(p.x*7.,p.y*190.,p.z*190.));kR=.36+.12*g;}
else if(a==2){float w=sin(p.x*700.)*sin((p.y+p.z)*700.)*(1.-smoothstep(.0006,.003,fwidth(p.x)+fwidth(p.y)+fwidth(p.z)));diffuseColor.rgb*=(.95+.09*n3(p*9.))*(1.+.09*w);kR=.94;}
else if(a==3){float m=n3(p*2.3)+.5*n3(p*5.1),v=pow(1.-abs(sin(p.x*2.6+p.z*1.7+p.y*1.2+m*5.)),9.);diffuseColor.rgb*=.95+.09*n3(p*3.)-.2*v;kR=.32;}
else if(a==4){kM=.9;kR=.26;diffuseColor.rgb*=1.12;}
else if(a==5){float s=n3(vec3(p.x*7.,p.y*95.,p.z*95.));diffuseColor.rgb*=.68+.62*s;kR=.5;}
else if(a==6){diffuseColor.rgb*=.985+.03*n3(p*60.);kR=.56;}
else if(a==7){float m=n3(p*1.3),n=n3(p*4.7+3.),q=n3(vec3(p.x*9.,p.y*21.,p.z*9.));diffuseColor.rgb*=.9+.1*m+.07*n+.05*q+.03*nah*(n3(p*70.)-.5);kR=.88;}
else if(a==8){diffuseColor.rgb*=.9+.14*n3(p*7.)+.08*nah*n3(p*120.);kR=.42;}
else if(a==9)kR=.22;
else if(a==11){float gr=n3(vW*.42),mi=n3(vW*1.9+3.),fe=n3(vW*9.),l=n3(vec3((vW.x+vW.z)*2.7,vW.y*.16,7.))*n3(vec3((vW.x+vW.z)*.6,2.,vW.y*.3));diffuseColor.rgb*=.86+.2*gr+.1*mi+.05*(fe-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.07,1.02,.92),smoothstep(.5,.8,mi));diffuseColor.rgb*=1.-vec3(.2,.23,.28)*smoothstep(.2,.55,l);diffuseColor.rgb*=1.-vec3(.16,.17,.2)*smoothstep(1.25,.3,vW.y+mi*.7)*step(-.5,vW.y);diffuseColor.rgb*=1.+nah*.1*(n3(p*55.)-.5);kR=.94;}
else if(a==14){float g=n3(vec3(p.x*1.3,p.y*14.,p.z*14.)),t=n3(vec3(p.x*.7,p.y*3.,p.z*3.)),j=n3(vec3(p.x*3.,p.y*60.,p.z*60.)),riss=smoothstep(.74,.84,n3(vec3(p.x*.9+4.,p.y*32.,p.z*32.)));diffuseColor.rgb*=.62+.42*g+.3*t+.2*(j-.5)*mix(.4,1.,nah);diffuseColor.rgb*=1.-.55*riss;kR=.86;}
else if(a==13){float gr=n3(vW*4.),fe=n3(vW*19.),ff=n3(vW*47.);diffuseColor.rgb*=.35+.55*gr+2.6*mix(.18,smoothstep(.5,.85,fe),clamp(nah*2.,0.,1.))+.9*(ff-.4)*nah;kR=.95;}
else if(a==12){float gr=n3(p*2.1),fe=n3(p*17.),sch=n3(vec3(p.x*.8,p.y*7.,p.z*.8));diffuseColor.rgb*=.78+.24*gr+.12*sch+.1*(fe-.5);diffuseColor.rgb*=1.+nah*.16*(n3(p*70.)-.5);kR=.9;}
else if(a==10){vec2 q=p.xy*2.6,c=abs(fract(q)-.5);float d=c.x+c.y,e=abs(d-.36),z=length(fract(q)-.5);vec2 q2=abs(fract(q*3.)-.5);diffuseColor.rgb*=.9+.12*n3(p*14.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.40,.20),.5*(1.-smoothstep(.02,.045,e))+.45*(1.-smoothstep(.07,.1,z)));diffuseColor.rgb*=1.-.28*(1.-smoothstep(.1,.16,q2.x+q2.y))*step(.42,d);diffuseColor.rgb*=1.+.1*(1.-smoothstep(.0006,.003,fwidth(p.x)+fwidth(p.y)))*sin(p.x*800.)*sin(p.y*800.);kR=.96;}}`;
const male = m => { m.onBeforeCompile = s => {
  s.uniforms.uRausch = { value: RAUSCHBILD };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 koord;varying vec4 vK;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=koord*16.;vW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RAUSCH).replace('#include <color_fragment>', MALEN).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(kR>=0.)roughnessFactor=kR;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(kM>=0.)metalnessFactor=kM;');
}; m.customProgramCacheKey = () => 'nl-werkstoff'; return m; };
export const mattes = () => male(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
export const MATERIAL = {
  matt: mattes(),
  figur: mattes(),   // eigener Werkstoff für Figuren: teilen sie ihn mit festen Teilen, prüft three.js bei jedem Wechsel das Grafikprogramm neu
  glas: nassesGlas(new T.MeshStandardMaterial({ color: 0xdfeeee, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false })),
  // Fenster von aussen: dunkles, spiegelndes Glas, nachts warm erleuchtet. Von innen unsichtbar, weil nur die Vorderseite gezeichnet wird
  fenster: new T.MeshStandardMaterial({ color: 0x1d2a31, transparent: true, opacity: 0.58, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.6, emissive: 0xffa850, emissiveIntensity: 0, depthWrite: false }),
  lampe: new T.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc67a, emissiveIntensity: 0.5 }),
};
/** Zwilling eines Werkstoffs: teilt jede Eigenschaft mit dem Vorbild, bekommt aber sein eigenes Grafikprogramm.
 *  Zeichnet three.js mit einem Werkstoff abwechselnd ins Bild und in den Spiegel oder feste und bewegte Teile, prüft es sonst jedes Mal das Programm neu. */
const paare = new WeakMap(); export const zwilling = m => { let z = paare.get(m); if (!z) paare.set(m, z = Object.create(m)); return z; };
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
// ---- Ecken nur einmal: gemeinsame Punkte teilen sich die Dreiecke, das spart der Grafikkarte zwei Drittel der Arbeit und halbiert die Bauzeit
/** Quader mit gerundeten Kanten, eine Stufe. Gleiche Punkte wie RoundedBoxGeometry, aus einer Vorlage gerechnet. */
const RUND = (() => { const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = p.count, z = new Float32Array(n * 3), no = new Float32Array(n * 3), N = new T.Vector3(); for (let i = 0; i < n; i++) { N.fromBufferAttribute(p, i); for (let j = 0; j < 3; j++) { const v = p.array[i * 3 + j]; z[i * 3 + j] = Math.sign(v); N.setComponent(j, v - Math.sign(v) / 6); } N.normalize().toArray(no, i * 3); } return { n, z, no, ix: g.index.array }; })();
export function rundquader(b, h, t, r) {
  r = Math.min(b / 2, h / 2, t / 2, r); const l = [b / 2 - r, h / 2 - r, t / 2 - r], p = new Float32Array(RUND.n * 3); for (let i = 0; i < p.length; i++) p[i] = l[i % 3] * RUND.z[i] + RUND.no[i] * r;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(RUND.no.slice(), 3)); g.setIndex(new T.BufferAttribute(RUND.ix, 1)); return g;
}
/** Form ohne Verzeichnis: gleiche Punkte zusammenlegen (Ort und Richtung auf das Bit gleich). */
function teileEcken(g) {
  const A = ['position', 'normal', 'koord'].map(k => g.attributes[k]).filter(Boolean), n = A[0].count, nr = new Map(), ix = new Uint32Array(n), alt = []; for (let i = 0; i < n; i++) { let k = ''; for (const a of A) for (let j = 0; j < a.itemSize; j++) k += a.array[i * a.itemSize + j] + ','; let q = nr.get(k); if (q === undefined) { nr.set(k, q = alt.length); alt.push(i); } ix[i] = q; }
  const o = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { if (!A.includes(a)) continue; const w = new a.array.constructor(alt.length * a.itemSize); alt.forEach((i, q) => { for (let j = 0; j < a.itemSize; j++) w[q * a.itemSize + j] = a.array[i * a.itemSize + j]; }); o.setAttribute(k, new T.BufferAttribute(w, a.itemSize, a.normalized)); } o.setIndex(new T.BufferAttribute(ix, 1)); return o;
}
/** Eigene Kopie, denn geo() verschiebt und färbt die Punkte und die Vorlage darf mehrmals dienen. */
function eigene(g) { const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'koord']) { const a = g.attributes[k]; if (a) o.setAttribute(k, new T.BufferAttribute(a.array.slice(), a.itemSize, a.normalized)); } o.setIndex(g.index); return o; }
/** Fertige Teile zu einem Netz verbinden. Alle haben dieselben Felder und ein Verzeichnis. */
export function verbinde(l) {
  const n = l.reduce((a, g) => a + g.attributes.position.count, 0), m = l.reduce((a, g) => a + g.index.count, 0), o = new T.BufferGeometry(), ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  for (const [k, a] of Object.entries(l[0].attributes)) { const w = new a.array.constructor(n * a.itemSize); let q = 0; for (const g of l) { w.set(g.attributes[k].array, q); q += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(w, a.itemSize, a.normalized)); }
  let e = 0, q = 0; for (const g of l) { const x = g.index.array; for (let i = 0; i < x.length; i++) ix[q++] = x[i] + e; e += g.attributes.position.count; } o.setIndex(new T.BufferAttribute(ix, 1)); return o;
}
/** Unter 1 baut alles gröber, für Figuren aus der Ferne. */
let grob = 1; export const groeber = (w, baue) => { const alt = grob; grob = w; try { return baue(); } finally { grob = alt; } };
export class Kit {
  constructor() { this.teile = {}; this.lage = null; }
  /** farbe: Zahl oder Funktion(Vektor) → Farbe. a: Werkstoff aus ART, sonst nach Farbe. */
  geo(g, farbe, p, { r = [0, 0, 0], s = [1, 1, 1], m = 'matt', a } = {}) {
    if (m === 'metall') { m = 'matt'; a ??= ART.metall; }
    const w = a ?? VON.get(farbe) ?? 0; g = g.index ? eigene(g) : teileEcken(g); const n = g.attributes.position.count, pos = g.attributes.position, mitK = g.attributes.koord;
    if (m === 'matt') {
      const fa = new Uint16Array(n * 4), ko = new Int16Array(n * 4), nr = stueck++; let ax = [0, 1, 2], mi = [0, 0, 0];
      if (!mitK && w) { g.computeBoundingBox(); const b = g.boundingBox, l = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v, i) => v * s[i]); ax.sort((i, j) => l[j] - l[i]); mi = [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2]; }
      const vx = (nr * 0.37) % 3 - 1.5, vy = (nr * 0.73) % 3 - 1.5; if (typeof farbe !== 'function') C.set(farbe);
      for (let i = 0; i < n; i++) {
        V.fromBufferAttribute(pos, i); if (typeof farbe === 'function') C.set(farbe(V)); fa[i * 4] = Math.min(1, C.r) * 65535; fa[i * 4 + 1] = Math.min(1, C.g) * 65535; fa[i * 4 + 2] = Math.min(1, C.b) * 65535; fa[i * 4 + 3] = 65535;
        if (mitK) { ko[i * 4] = kurz(mitK.getX(i) + vx); ko[i * 4 + 1] = kurz(mitK.getY(i)); ko[i * 4 + 2] = kurz(mitK.getZ(i)); } else if (w) { const q = [V.x, V.y, V.z]; ko[i * 4] = kurz((q[ax[0]] - mi[ax[0]]) * s[ax[0]] + vx); ko[i * 4 + 1] = kurz((q[ax[1]] - mi[ax[1]]) * s[ax[1]] + vy); ko[i * 4 + 2] = kurz((q[ax[2]] - mi[ax[2]]) * s[ax[2]]); }
        ko[i * 4 + 3] = kurz(typeof w === 'function' ? w(V) : w);
      }
      g.deleteAttribute('koord'); g.setAttribute('color', new T.BufferAttribute(fa, 4, true)); g.setAttribute('koord', new T.BufferAttribute(ko, 4, true));
    }
    for (const x of Object.keys(g.attributes)) if (!(m === 'matt' ? ['position', 'normal', 'color', 'koord'] : ['position', 'normal']).includes(x)) g.deleteAttribute(x);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s))); if (this.lage) g.applyMatrix4(this.lage);
    const no = g.attributes.normal, nk = new Int8Array(n * 4); for (let i = 0; i < n; i++) { nk[i * 4] = Math.round(no.getX(i) * 127); nk[i * 4 + 1] = Math.round(no.getY(i) * 127); nk[i * 4 + 2] = Math.round(no.getZ(i) * 127); } g.setAttribute('normal', new T.BufferAttribute(nk, 4, true));
    g.morphAttributes = {}; g.clearGroups(); (this.teile[m] ||= []).push(g); return this;
  }
  box(b, h, t, f, x, y, z, o = {}) { return this.geo(Math.min(b, h, t) < 0.045 || (o.k ?? 1) < 0.012 ? new T.BoxGeometry(b, h, t) : rundquader(b, h, t, Math.min(o.k ?? 0.025, b / 2.1, h / 2.1, t / 2.1)), f, [x, y, z], o); }
  rohr(o1, u, h, f, x, y, z, o = {}) { return this.geo(new T.CylinderGeometry(o1, u, h, o.n || rund(Math.max(o1, u)), 1, !!o.offen), f, [x, y, z], o); }
  kugel(r, f, x, y, z, o = {}) { return this.geo(r > 0.3 ? new T.IcosahedronGeometry(r, 2) : new T.SphereGeometry(r, r < 0.035 ? 6 : rund(r * 1.4), r < 0.035 ? 4 : Math.ceil(rund(r * 1.4) * 0.6)), f, [x, y, z], o); }
  kapsel(r, h, f, x, y, z, o = {}) { return this.geo(new T.CapsuleGeometry(r, h, grob < 1 ? 1 : r < 0.03 ? 2 : 4, grob < 1 ? 5 : rund(r)), f, [x, y, z], o); }
  ring(r, d, f, x, y, z, o = {}) { return this.geo(new T.TorusGeometry(r, d, d < 0.013 ? 4 : d < 0.03 ? 5 : 7, Math.max(6, Math.round((r < 0.06 ? 9 : r < 0.15 ? 13 : 24) * (o.bogen ? 0.35 + 0.6 * o.bogen / (Math.PI * 2) : 1) * grob)), o.bogen || Math.PI * 2), f, [x, y, z], o); }
  /** ganz: ein einziges Objekt, z. B. für Mauern, die als Ganzes verschwinden. */
  an(eltern, schatten = true, ganz = false) {
    const netz = (m, g, wirft) => { const o = new T.Mesh(verbinde(g), MATERIAL[m]); o.castShadow = wirft && schatten && m !== 'glas' && m !== 'fenster' && m !== 'lampe' && m !== 'laub'; if (m === 'laub') o.userData.durch = 1; o.receiveShadow = m !== 'glas' && m !== 'fenster'; if (m === 'fenster') o.userData.durch = 1; o.name = m; eltern.add(o); return o; };
    const klein = g => { g.computeBoundingSphere(); return g.boundingSphere.radius < 0.3; };   // Kleinkram grosser Baugruppen wirft keinen Schatten, das spart viele Dreiecke
    const l = Object.entries(this.teile).flatMap(([m, g]) => { if (ganz || m !== 'matt' || g.reduce((a, x) => a + x.index.count, 0) < 24e3) return [netz(m, g, true)]; const k = g.filter(klein), r = g.filter(x => !k.includes(x)); return [...(r.length ? [netz(m, r, true)] : []), ...(k.length ? [netz(m, k, false)] : [])]; });
    this.teile = {}; return l;
  }
}
export function textur(b, h, zeichne) { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'); zeichne(x, b, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { x }; return t; }
/** Wie textur(), aber gemalt wird erst, wenn Zeit dafür ist. */
export function spaeterbild(b, h, zeichne) { const t = textur(b, h, () => {}), x = t.userData.x; spaeter((function* () { zeichne(x, b, h); t.needsUpdate = true; })()); return t; }
export function bild(eltern, b, h, t, x, y, z, leuchten = 0) { const m = new T.MeshStandardMaterial({ map: t, roughness: 0.8, ...(leuchten && { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: leuchten }) }), o = new T.Mesh(new T.PlaneGeometry(b, h), m); o.position.set(x, y, z); o.receiveShadow = !leuchten; eltern.add(o); return o; }

/** Flacher Stoff aus Rahmen, die sich nicht überdecken: ringe = [[Breite, Farbe], …], der letzte mit Breite 0 füllt die Mitte. y = Boden darunter. */
export function streifen(kit, x, z, b, t, y, ringe, h = 0.022, mitte = ART.stoff) {
  let a = b / 2, c = t / 2; const S = { k: 0.004, a: ART.stoff }, Y = y + h / 2 + 0.002; ringe.forEach(([w, f], i) => { if (!w) return kit.box(2 * a, h, 2 * c, f, x, Y, z, { k: 0.004, a: mitte }); for (const s of [-1, 1]) kit.box(2 * a, h, w, f, x, Y, z + s * (c - w / 2), S).box(w, h, 2 * (c - w), f, x + s * (a - w / 2), Y, z, S); a -= w; c -= w; }); return kit;
}
