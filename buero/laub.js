// Laub, Rasen und Himmel nach Fotos echter Villen (Villa Gamberaia bei Florenz, Landhaus in Texas): Blätter als gemalte Karten auf einem dunklen Kern,
// Halme und Kiesel als feine Struktur im Boden, ein Himmel mit Wolken, Hügeln und Feldern bis zum Horizont. Alles gerechnet, keine Bilddateien.
import * as T from './vendor/three.module.js';
import { ART, MATERIAL, textur } from './bauteile.js';
import { WASSER } from './wasser.js';

const saat = s => () => (s = (s * 16807) % 2147483647) / 2147483647, P2 = Math.PI / 2, SCHNEE = new T.Color(0xeef2f5);
/** Vier Blattarten in einem Bild: 0 Laubbaum, 1 Buchs und Hecke, 2 Zypresse, 3 Olive und Lavendel. */
export const BLATT = { baum: 0, buchs: 1, zypresse: 2, olive: 3 };
function blattbild() {
  return textur(1024, 1024, (c, b) => {
    const z = saat(77), H = b / 2; c.clearRect(0, 0, b, b);
    // Hintergrund ganz durchsichtig, aber hell: sonst säumen dunkle Ränder die Blätter, sobald das Bild verkleinert wird
    const blatt = (x, y, l, w, r, v) => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = `rgb(${v} ${v} ${Math.round(v * 0.94)})`; c.beginPath(); c.moveTo(0, -l / 2); c.bezierCurveTo(w * 0.62, -l * 0.25, w * 0.55, l * 0.25, 0, l / 2); c.bezierCurveTo(-w * 0.55, l * 0.25, -w * 0.62, -l * 0.25, 0, -l / 2); c.fill(); c.fillStyle = 'rgb(0 0 0 / .13)'; c.beginPath(); c.moveTo(0, -l / 2); c.bezierCurveTo(w * 0.62, -l * 0.25, w * 0.55, l * 0.25, 0, l / 2); c.fill(); c.restore(); };
    const strauss = (art, n, l, w, R) => { const mx = (art % 2 + 0.5) * H, my = ((art >> 1) + 0.5) * H; for (let i = 0; i < n; i++) { const a = z() * 6.283, r = Math.sqrt(z()) * R * H, t = i / n; blatt(mx + Math.cos(a) * r, my + Math.sin(a) * r, l * (0.75 + z() * 0.5), w * (0.75 + z() * 0.5), z() * 6.283, Math.round(105 + t * 95 + z() * 55)); } };
    strauss(0, 210, 62, 34, 0.45); for (let i = 0; i < 300; i++) blatt(H * (1.05 + z() * 0.9), H * (0.05 + z() * 0.9), 44 * (0.7 + z() * 0.6), 24, z() * 6.283, Math.round(70 + i * 0.36 + z() * 70));
    // Zypresse: aufrechte, gefiederte Triebe
    for (let i = 0; i < 130; i++) { const x = H * (0.1 + z() * 0.8), y = H + H * (0.3 + z() * 0.66), l = H * (0.14 + z() * 0.13), r = (z() - 0.5) * 0.9, v = 78 + i * 0.95 + z() * 34; for (let j = 0; j < 11; j++) { const u = j / 11; for (const s of [-1, 1]) blatt(x + Math.sin(r) * l * u + s * (1 - u) * 8, y - Math.cos(r) * l * u, 19 * (1 - u * 0.4), 7, r + s * 0.5, Math.round(v + u * 30)); } }
    for (let i = 0; i < 190; i++) { const a = z() * 6.283, r = Math.sqrt(z()) * 0.42 * H; blatt(H * 1.5 + Math.cos(a) * r, H * 1.5 + Math.sin(a) * r, 74 * (0.7 + z() * 0.5), 15, z() * 6.283, Math.round(110 + i * 0.5 + z() * 50)); }
  });
}
const SPARSAM = typeof innerWidth === 'number' && Math.min(innerWidth, 1200) < 700;   // Handy: weniger, dafür grössere Blattkarten
function laubstoff() {
  if (MATERIAL.laub) return; const map = blattbild(), m = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.78, side: T.DoubleSide, alphaTest: 0.42, alphaToCoverage: true, envMapIntensity: 0.5 });
  // In der Ferne (fl) werden Blätter zu ruhigen Flächen: weniger Kontrast und Löcher, sonst flimmert das Laub bei jeder Kamerabewegung
  // Die Lichtrichtung kommt von der Kronenform, nicht von der einzelnen Karte. Sonnenlicht scheint etwas durch
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;')).replace('#include <map_fragment>', `vec4 sampledDiffuseColor=texture2D(map,vMapUv);float fl=smoothstep(1.6,8.,max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*1024.);diffuseColor.a=min(1.,diffuseColor.a*sampledDiffuseColor.a*(1.+.95*fl));diffuseColor.rgb*=mix(.34+1.25*sampledDiffuseColor.rgb/max(sampledDiffuseColor.a,.55),vec3(.98),.85*fl);`); };
  m.customProgramCacheKey = () => 'nl-laub'; MATERIAL.laub = m;
}
let z = saat(4711); const N = new T.Vector3(), P = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), F = new T.Color(), Q = new T.Color(), M3 = new T.Matrix3();
/** Karten auf eine Oberfläche streuen. punkt() liefert [Ort, Richtung nach aussen]. */
function karten(kit, n, art, gross, farbe, punkt, { winter = false, ab = 0.45, hoch = false } = {}) {
  if (typeof document === 'undefined') return; laubstoff(); if (SPARSAM) { n = Math.ceil(n * 0.6); gross *= 1.22; }
  const p = new Float32Array(n * 12), no = new Int8Array(n * 16), co = new Uint8Array(n * 16), uv = new Float32Array(n * 8), ix = new Uint32Array(n * 6), u0 = (art % 2) * 0.5, v0 = art > 1 ? 0 : 0.5; F.set(farbe); if (kit.lage) M3.getNormalMatrix(kit.lage);
  for (let i = 0; i < n; i++) {
    const [ort, aus] = punkt(i); P.set(...ort); N.set(...aus).normalize(); A.set(z() - 0.5, z() - 0.5, z() - 0.5).cross(N).normalize(); if (hoch) A.set(0, 1, 0).cross(N).normalize().applyAxisAngle(N, (z() - 0.5) * 0.7); B.copy(N).cross(A).normalize();
    const kipp = (z() - 0.5) * 1.5; A.applyAxisAngle(B, kipp); if (!hoch) B.applyAxisAngle(A, (z() - 0.5) * 1.5); const g = gross * (0.72 + z() * 0.56) / 2, weiss = winter && N.y > ab + (z() - 0.5) * 0.1; Q.copy(weiss ? SCHNEE : F); if (!weiss) Q.multiplyScalar(0.92 + z() * 0.13 + 0.14 * N.y).offsetHSL((z() - 0.5) * 0.03, 0, 0); if (kit.lage) { P.applyMatrix4(kit.lage); A.applyMatrix3(M3); B.applyMatrix3(M3); N.applyMatrix3(M3).normalize(); }
    for (let e = 0; e < 4; e++) { const a = e === 0 || e === 3 ? -1 : 1, b = e < 2 ? -1 : 1, j = i * 4 + e; p[j * 3] = P.x + (A.x * a + B.x * b) * g; p[j * 3 + 1] = P.y + (A.y * a + B.y * b) * g; p[j * 3 + 2] = P.z + (A.z * a + B.z * b) * g; no[j * 4] = N.x * 127; no[j * 4 + 1] = N.y * 127; no[j * 4 + 2] = N.z * 127; co[j * 4] = Math.min(1, Q.r) * 255; co[j * 4 + 1] = Math.min(1, Q.g) * 255; co[j * 4 + 2] = Math.min(1, Q.b) * 255; co[j * 4 + 3] = 255; uv[j * 2] = u0 + (a > 0 ? 0.49 : 0.01); uv[j * 2 + 1] = v0 + (b > 0 ? 0.49 : 0.01); }
    ix.set([0, 1, 2, 0, 2, 3].map(e => e + i * 4), i * 6);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 4, true)); g.setAttribute('color', new T.BufferAttribute(co, 4, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); (kit.teile.laub ||= []).push(g);
}
const kern = new T.Color(), K = new T.Color();
/** Runde Krone: dunkler Kern, der den Schatten wirft, darauf Blätter. dicht = Karten je Quadratmeter. */
export function krone(kit, f, x, y, zz, s, { art = BLATT.buchs, gross = 0.2, dicht = 34, winter = false, ab = 0.45, fein = 2 } = {}) {
  const o = new T.IcosahedronGeometry(1, s[0] < 0.3 ? 1 : fein), p = o.attributes.position; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const w = 0.86 + 0.07 * Math.sin(P.x * 9 + x) * Math.sin(P.y * 8 + y); p.setXYZ(i, P.x * w, P.y * w, P.z * w); }
  kern.set(f).multiplyScalar(0.62); kit.geo(o, v => winter && v.y > ab + 0.15 ? SCHNEE : K.copy(kern).multiplyScalar(0.9 + 0.3 * v.y), [x, y, zz], { s, a: ART.laub });
  const flaeche = 4.19 * (s[0] * s[2] + s[0] * s[1] + s[1] * s[2]); karten(kit, Math.max(8, Math.round(flaeche * dicht)), art, gross, f, () => { const h = z() * 2 - 1, a = z() * 6.283, r = Math.sqrt(1 - h * h), w = 0.93 + z() * 0.12; return [[x + Math.cos(a) * r * s[0] * w, y + h * s[1] * w, zz + Math.sin(a) * r * s[2] * w], [Math.cos(a) * r / s[0], h / s[1], Math.sin(a) * r / s[2]]]; }, { winter, ab });
}
/** Baumkrone aus vielen ungleichen Ballen, oben dichter, unten offen. */
export function laubdach(kit, farben, s, saat0, winter, dicht = 17) {
  const w = (i, a) => { const x = Math.sin((saat0 + 3.1) * 12.9 + i * 78.2 + a * 37.7) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < 15; i++) { const a = i * 2.4 + w(i, 1), r = Math.sqrt(i / 15) * 1.25 * s, h = (3.35 - 0.62 * (i / 15) ** 1.6 + (w(i, 2) - 0.5) * 0.7) * s, d = (0.42 + w(i, 3) * 0.3) * s; krone(kit, farben[i % farben.length], Math.cos(a) * r, h, Math.sin(a) * r, [d, d * (0.66 + w(i, 4) * 0.2), d], { art: BLATT.baum, gross: 0.4, dicht, winter }); }
}
/** Geschnittene Hecke: Quader mit Blättern auf allen Seiten ausser unten. */
export function hecke(kit, b, h, t, f, x, y, zz, { winter = false, dicht = 30, gross = 0.19, r = 0 } = {}) {
  const alt = kit.lage; if (r) { kit.lage = new T.Matrix4().makeRotationY(r).setPosition(x, 0, zz); if (alt) kit.lage.premultiply(alt); x = zz = 0; }
  kern.set(f).multiplyScalar(0.62); kit.box(b - 0.08, h - 0.05, t - 0.08, kern.getHex(), x, y - 0.02, zz, { k: 0.06, a: ART.laub }); const seiten = [[b * t, 1], [b * h, 2], [b * h, 3], [t * h, 4], [t * h, 5]], ganz = seiten.reduce((a, q) => a + q[0], 0);
  karten(kit, Math.round(ganz * dicht), BLATT.buchs, gross, f, () => { let q = z() * ganz, s = 1; for (const [w, i] of seiten) { s = i; if ((q -= w) <= 0) break; } const u = z() - 0.5, v = z() - 0.5; return s === 1 ? [[x + u * b, y + h / 2, zz + v * t], [u * 0.5, 1, v * 0.8]] : s < 4 ? [[x + u * b, y + v * h, zz + (s === 2 ? 1 : -1) * t / 2], [0, 0.25 + v * 0.6, s === 2 ? 1 : -1]] : [[x + (s === 4 ? 1 : -1) * b / 2, y + v * h, zz + u * t], [s === 4 ? 1 : -1, 0.25 + v * 0.6, 0]]; }, { winter, ab: 0.72 }); kit.lage = alt;
}
/** Drehkörper aus Laub: Zypresse, Kegel und Kuppel aus Eibe. profil(u) → Radius, u von unten 0 bis oben 1. */
export function saeule(kit, f, x, y, zz, h, profil, { art = BLATT.zypresse, gross = 0.36, dicht = 40, winter = false } = {}) {
  const p = []; for (let i = 0; i <= 12; i++) p.push(new T.Vector2(Math.max(0.001, profil(i / 12) * 0.84), i / 12 * h * 0.97)); const o = new T.LatheGeometry(p, 12); kern.set(f).multiplyScalar(0.4); const top = winter ? 0.86 : 9; kit.geo(o, v => v.y > h * top ? SCHNEE : kern, [x, y, zz], { a: ART.laub });
  let ganz = 0; const teil = []; for (let i = 0; i < 24; i++) { ganz += profil((i + 0.5) / 24); teil.push(ganz); } const n = Math.round(ganz / 24 * 6.283 * h * dicht);
  karten(kit, n, art, gross, f, () => { const q = z() * ganz, i = teil.findIndex(w => w >= q), u = (i + z()) / 24, a = z() * 6.283, r = profil(u) * (0.92 + z() * 0.14 + 0.07 * Math.sin(a * 3 + u * 11 + x)), steil = (profil(Math.max(0, u - 0.04)) - profil(Math.min(1, u + 0.04))) / (0.08 * h); return [[x + Math.cos(a) * r, y + u * h, zz + Math.sin(a) * r], [Math.cos(a), Math.min(1.5, steil + 0.12), Math.sin(a)]]; }, { winter, ab: 0.62, hoch: art === BLATT.zypresse });
}
/** Kletterpflanze an einer Wand: Blätter in einem Fleck, richtung = nach aussen [x, z], blueten = Farbe oder null. */
export function ranke(kit, x, zz, b, h, richtung, f, { winter = false, blueten = null } = {}) {
  const [nx, nz] = richtung, kontur = u => h * (0.45 + 0.55 * Math.abs(Math.sin(u * 5.1 + x)) * (0.6 + 0.4 * Math.sin(u * 13 + zz))); const ort = w => { const u = z() - 0.5, y = Math.pow(z(), 0.8) * kontur(u); return [[x + nz * u * b * (1 - 0.35 * y / h) + nx * w, y + 0.05, zz + nx * u * b * (1 - 0.35 * y / h) + nz * w], [nx, 0.35, nz]]; };
  karten(kit, Math.round(b * h * 46), BLATT.baum, 0.27, f, () => ort(0.05 + z() * 0.12), { winter, ab: 9 }); if (blueten && !winter) karten(kit, Math.round(b * h * 16), BLATT.buchs, 0.17, blueten, () => ort(0.15 + z() * 0.08));
}
/** Rosen und andere Blüten: kleines Büschel aus Blütenblättern. */
export function bluete(kit, x, y, zz, r, f) { karten(kit, 9, BLATT.baum, r * 1.5, f, i => { const a = i * 2.4, h = 1 - i / 6, q = Math.sqrt(Math.max(0, 1 - h * h)); return [[x + Math.cos(a) * q * r * 0.7, y + h * r * 0.5, zz + Math.sin(a) * q * r * 0.7], [Math.cos(a) * q, h + 0.4, Math.sin(a) * q]]; }, { ab: 9 }); }
/** Lavendel: Büschel mit grauen Blättern und blauen Rispen. */
export function lavendelbusch(kit, x, y, zz, winter) {
  karten(kit, 26, BLATT.olive, 0.26, winter ? 0x8b9382 : 0x84936a, i => { const a = i * 2.4, r = 0.15 * Math.sqrt(i / 26); return [[x + Math.cos(a) * r, y + 0.1 + z() * 0.1, zz + Math.sin(a) * r], [Math.cos(a), 1.2, Math.sin(a)]]; }, { hoch: true, winter, ab: 9 });
  karten(kit, 16, BLATT.zypresse, 0.24, winter ? 0x9a938e : [0x7d6bb0, 0x8f7fc4, 0x6d5ca0][Math.floor(z() * 3)], i => { const a = i * 2.4, r = 0.17 * Math.sqrt(i / 16); return [[x + Math.cos(a) * r, y + 0.27 + z() * 0.06, zz + Math.sin(a) * r], [Math.cos(a), 0.15, Math.sin(a)]]; }, { hoch: true });
}
export const zypressenform = r => u => r * Math.min(1, 0.55 + u * 3.2) * Math.pow(Math.max(0, 1 - u), 0.55) * (1 + 0.05 * Math.sin(u * 17)) * 1.12;
export const kegelform = r => u => r * Math.pow(Math.max(0, 1 - u * u * u), 0.5) * (1 - 0.32 * u);

// ---- Boden: Halme und Kiesel als feine Struktur über der gemalten Karte
let grund = null; const rund = (c, b, x, y, m, tu) => { for (const dx of [-b, 0, b]) for (const dy of [-b, 0, b]) if (x + dx > -m && x + dx < b + m && y + dy > -m && y + dy < b + m) tu(x + dx, y + dy); };
function bodenbilder() {
  const wieder = t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = 8; return { value: t }; };
  return grund ||= {
    gras: wieder(textur(1024, 1024, (c, b) => { const q = saat(5); c.fillStyle = '#5c5c5c'; c.fillRect(0, 0, b, b); c.lineCap = 'round'; for (let i = 0; i < 15000; i++) { const x = q() * b, y = q() * b, l = 14 + q() * 30, a = q() * 6.283, v = Math.round(48 + i / 15000 * 95 + q() * 70), k = (q() - 0.5) * 16; c.strokeStyle = `rgb(${v} ${v} ${v})`; c.lineWidth = 1.5 + q() * 2.4; rund(c, b, x, y, 50, (X, Y) => { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * l / 2 + k, Y + Math.sin(a) * l / 2 - k, X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); }); } })),
    kies: wieder(textur(1024, 1024, (c, b) => { const q = saat(9); c.fillStyle = '#6a6a6a'; c.fillRect(0, 0, b, b); for (let i = 0; i < 9000; i++) { const x = q() * b, y = q() * b, r = 4 + q() * q() * 13, s = 0.6 + q() * 0.4, a = q() * 3.14, v = Math.round(96 + q() * 95); rund(c, b, x, y, 24, (X, Y) => { c.fillStyle = 'rgb(40 40 40 / .5)'; c.beginPath(); c.ellipse(X + 1.6, Y + 2.2, r, r * s, a, 0, 7); c.fill(); c.fillStyle = `rgb(${v} ${v} ${v})`; c.beginPath(); c.ellipse(X, Y, r, r * s, a, 0, 7); c.fill(); c.fillStyle = 'rgb(255 255 255 / .16)'; c.beginPath(); c.ellipse(X - r * 0.2, Y - r * 0.25, r * 0.5, r * s * 0.45, a, 0, 7); c.fill(); }); } })),
  };
}
/** Struktur für Rasen und Wege: Gras erkennt der Shader an der Farbe der Karte. */
export function bodenstoff(m, winter = false) {
  if (typeof document === 'undefined') return m; const b = bodenbilder();
  m.onBeforeCompile = s => { s.uniforms.halme = b.gras; s.uniforms.kiesel = b.kies; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vB;uniform sampler2D halme,kiesel;').replace('#include <map_fragment>', `#include <map_fragment>
{float gr=${winter ? '0.' : '1.-smoothstep(.42,.6,diffuseColor.b/max(diffuseColor.g,.01))'};vec2 q=mat2(.82,.57,-.57,.82)*vB;float h=texture2D(halme,vB*.83).r*.5+texture2D(halme,q*.31).r*.5,gross=texture2D(halme,q*.043).r+texture2D(halme,vB*.017).r;float k=texture2D(kiesel,vB*.62).r*.65+texture2D(kiesel,q*.21).r*.35;
vec3 wiese=diffuseColor.rgb*(.25+1.75*h)*(.46+.4*gross);wiese=mix(wiese,wiese*vec3(1.16,1.04,.72),clamp((gross-.8)*2.,0.,.7));vec3 weg=diffuseColor.rgb*(.42+1.12*k)*(.8+.24*gross);diffuseColor.rgb=mix(weg,wiese,gr);}`); };
  m.customProgramCacheKey = () => 'nl-boden' + winter; return m;
}

// ---- Himmel: Kugel um die Kamera, unten eine Landschaft mit Feldern und Hügeln bis in den Dunst
export function baueHimmel(szene, winter, herbst) {
  const u = { oben: { value: new T.Color() }, mitte: { value: new T.Color() }, dunst: { value: new T.Color() }, licht: { value: new T.Color(0xffffff) }, wolken: { value: 0.5 }, nacht: { value: 0 }, sonne: { value: new T.Vector3(0, 1, 0) }, zeit: WASSER.zeit, feld: { value: new T.Color(winter ? 0xdfe5ea : herbst ? 0x8c8450 : 0x70843f) }, wald: { value: new T.Color(winter ? 0x8f9a94 : herbst ? 0x6e6238 : 0x3f5530) }, acker: { value: new T.Color(winter ? 0xd2d9df : 0xa99a62) } };
  const o = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.);gl_Position=vec4(p.xy,p.w*.9999,p.w);}',
    fragmentShader: `varying vec3 d;uniform vec3 oben,mitte,dunst,licht,feld,wald,acker,sonne;uniform float wolken,nacht,zeit;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float r1(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*r1(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float huegel(float w,float f,float s){return fb(vec2(cos(w)*f+s,sin(w)*f-s));}
void main(){vec3 r=normalize(d);float w=atan(r.z,r.x),y=r.y;vec3 c;
if(y>0.){c=mix(dunst,mitte,smoothstep(0.,.14,y));c=mix(c,oben*vec3(.72,.86,1.02),smoothstep(.06,.55,y));
 float s=max(dot(r,normalize(sonne)),0.);c+=licht*(pow(s,420.)*2.2+pow(s,14.)*.13)*(1.-nacht);
 vec2 q=r.xz/(y+.16)*1.15+vec2(zeit*.0035,zeit*.0012);float wi=fb(q*1.7+4.)*.55,n=fb(q+wi),k=smoothstep(.62-wolken*.36,.76-wolken*.3,n);float n2=fb(q+normalize(sonne).xz*.16+wi);
 vec3 wo=licht*mix(1.06,.72,clamp((n2-n)*2.6+.35+wolken*.25,0.,1.));c=mix(c,mix(wo,dunst,.25),k*smoothstep(.015,.14,y)*mix(.92,.3,nacht));
 if(nacht>.5){vec2 g=vec2(w*150.,y*190.);float t=h1(floor(g));c+=vec3(.8,.85,1.)*step(.985,t)*mix(.25,1.,fract(t*917.))*(1.-smoothstep(.03,.24,length(fract(g)-.5)))*(1.-k);}
}else c=dunst;
// Drei Hügelketten
float a=.012+.115*huegel(w,2.3,1.7),b=-.004+.085*huegel(w,4.1,6.2),e=-.014+.05*huegel(w,7.,3.3);float kr=.0022*r1(vec2(w*120.,1.))+.0014*r1(vec2(w*330.,5.));
vec3 fern=mix(dunst,mitte,.75)*.7;if(y<a)c=mix(fern,dunst,smoothstep(a,-.01,y)*.5);if(y<b)c=mix(mix(wald,dunst,.4),dunst,smoothstep(b,-.02,y)*.3)*(.95+.08*fb(vec2(w*26.,y*70.)));
if(y<e+kr){float t=1./max(-y+.03,.001);vec2 p=y<-.002?cameraPosition.xz+r.xz*((cameraPosition.y+2.)/-y):r.xz*900.;p=mix(r.xz*900.,p,step(length(p),900.));float l=length(p-cameraPosition.xz);
 vec2 z=p*.017+fb(p*.012)*.9,i=floor(z),f=fract(z);float v=h1(i);vec3 g=mix(feld,acker,smoothstep(.35,.8,v)*.75);g*=.82+.3*fb(p*.09);float um=smoothstep(66.,92.,length((p-vec2(0.,-28.))*vec2(1.35,.92))),rei=sin((mix(p.x,p.y,step(.5,fract(v*7.))))*2.4),da=fract(v*13.);vec2 ob=fract(p*.19)-.5;float bm=smoothstep(.3,.17,length(ob+.12*(r1(p*.9)-.5)));g*=1.-.1*smoothstep(-.2,.7,rei)*step(.5,da)*smoothstep(240.,60.,l);g=mix(g,wald*(.9+.5*r1(p*2.)),bm*step(da,.45)*smoothstep(330.,130.,l)*um);g*=.93+.14*r1(p*1.7);
 float rand=min(min(f.x,1.-f.x),min(f.y,1.-f.y));g=mix(g,wald*.75,um*smoothstep(.07,.02,rand+.03*r1(p*.35)));g=mix(g,wald*(.95+.5*r1(p*.8)),.55*smoothstep(.6,.66,fb(p*.017+9.)+.05*r1(p*.5))*um*smoothstep(95.,130.,l));
 g*=mix(vec3(1.),licht,.8);c=mix(g,mix(fern,dunst,.4),smoothstep(60.,620.,l)*.86);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  o.frustumCulled = false; o.renderOrder = 100;   // zuletzt und ganz hinten: gerechnet wird nur, was frei bleibt
  o.name = 'himmel'; o.userData.durch = 1; szene.add(o);
  return { o, stelle(l, wetter, zur) { u.oben.value.set(l.himmel[0]); u.mitte.value.set(l.himmel[1]); u.dunst.value.set(l.himmel[2]); u.nacht.value = l.nacht ? 1 : 0; const t = wetter === 'klar' ? 0.42 : wetter === 'sturm' ? 1.1 : 0.9; u.wolken.value = t; u.licht.value.set(l.sonne).lerp(new T.Color(0xffffff), 0.45).multiplyScalar(l.nacht ? 0.16 : l.lampe > 1 ? 0.8 : wetter === 'klar' ? 1 : 0.72); if (wetter !== 'klar') { const grau = new T.Color(l.nacht ? 0x1a2130 : 0x9aa4ac); for (const k of ['oben', 'mitte', 'dunst']) u[k].value.lerp(grau, 0.55); } u.sonne.value.set(...zur); } };
}
