// Baukasten für Shorts im Papier-Stil (Besitzer 2.1.2027, gewählt am Test «Jona»): flache 2D-Figuren mit Tuschekontur in einer gemalten 3D-Welt.
// Alles ist Code, 0 OpenArt-Credits. Anleitung mit Beispiel: README.md daneben. Eine Geschichte beschreibt ihre Szenen in szenen.js.
import * as T from 'three';
export { T };
const Q = new URLSearchParams(location.search);
export const W = +Q.get('w') || 1080, H = W * 16 / 9;
let seed = 7; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const mix = (a, b, k) => a + (b - a) * k, klemme = x => Math.min(1, Math.max(0, x)), ease = x => 1 - Math.pow(1 - klemme(x), 3), sm = x => { x = klemme(x); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- Zeichnen
function paint(base,o={}){const {n=900,len=60,dir=0,v=.10,planks=0,size=512}=o;const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');const b=new T.Color(base);g.fillStyle=base;g.fillRect(0,0,size,size);
 for(let i=0;i<n;i++){const k=b.clone().offsetHSL((R()-.5)*.03,(R()-.5)*.12,(R()-.5)*v*2);g.strokeStyle='#'+k.getHexString();g.globalAlpha=.5;g.lineWidth=3+R()*12;g.lineCap='round';const x=R()*size,y=R()*size,a=dir+(R()-.5)*.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*len*R(),y+Math.sin(a)*len*R());g.stroke()}
 g.globalAlpha=1;if(planks){g.strokeStyle='#2a1710';g.lineWidth=7;for(let i=0;i<=planks;i++){const y=i*size/planks;g.beginPath();g.moveTo(0,y+R()*4);g.lineTo(size,y+R()*4);g.stroke();const x=R()*size;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+size/planks);g.stroke()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const grad = new T.DataTexture(new Uint8Array([95, 95, 175, 255]), 4, 1, T.RedFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
/** Gemalte Oberfläche. o: {n, len, v, planks (Bretter oder Steinreihen), wieder: [x, y]} */
export const toon = (farbe, o = {}) => { const map = paint(farbe, o); if (o.wieder) map.repeat.set(...o.wieder); return new T.MeshToonMaterial({ map, gradientMap: grad, side: T.DoubleSide }); };
const inkM = w => { const m = new T.MeshBasicMaterial({ color: 0x120a12, side: T.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normalize(normal)*' + w.toFixed(4) + ';'); }; m.customProgramCacheKey = () => 'i' + w; return m; };
/** Körper mit Tuschekontur an p hängen (p: Gruppe oder Szene). ink 0 = ohne Kontur. */
export function add(p, geo, mat, x = 0, y = 0, z = 0, ink = .03) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (ink) m.add(new T.Mesh(geo, inkM(ink))); p?.add(m); return m; }
function card(w,h,draw,pw=w/100,ph=h/100){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.scale(2,2);g.lineJoin=g.lineCap='round';g.strokeStyle='#140c10';g.lineWidth=7;draw(g);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(pw,ph),new T.MeshBasicMaterial({map:t,alphaTest:.5,side:T.DoubleSide}));m.castShadow=true;return m}
/** Fläche füllen und mit Kontur umranden: P(g, farbe, g => g.ellipse(…)) */
export const P = (g, f, fn) => { g.fillStyle = f; g.beginPath(); fn(g); g.closePath(); g.fill(); g.stroke(); };
export { card as karte };
function sky(top,bot){const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');const l=g.createLinearGradient(0,0,0,512);l.addColorStop(0,top);l.addColorStop(1,bot);g.fillStyle=l;g.fillRect(0,0,256,512);for(let i=0;i<260;i++){g.globalAlpha=.10;g.fillStyle=i%2?'#fff':top;g.beginPath();g.ellipse(R()*256,R()*512,20+R()*40,3+R()*9,0,0,7);g.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

// ---------------------------------------------------------------- Kamera
export const cam = new T.PerspectiveCamera(40, 9 / 16, .1, 160);
/** Kamera von «von» (schaut auf «auf») nach «nach» (schaut auf «aufNach»), k 0 bis 1. wackel: 0 ruhig, .05 Sturm. */
export function kamera(von, auf, { nach = von, aufNach = auf, k = 1, fov = 40, wackel = 0, t = 0 } = {}) {
  cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(...von.map((v, i) => mix(v, nach[i], k))); cam.position.x += Math.sin(t * 41) * wackel; cam.position.y += Math.cos(t * 37) * wackel; cam.lookAt(...auf.map((v, i) => mix(v, aufNach[i], k)));
}
/** Nahaufnahme einer Figur: d = Abstand (5 Gesicht, 8 Oberkörper, 13 ganz), x/y = seitlich und Höhe der Kamera, blick = Höhe, auf die geschaut wird (Anteil der Figur, .75 Gesicht). */
export function nah(m, { d = 8, x = 0, y = 0, blick = .62, fov = 40 } = {}) { const p = m.G.position, s = Math.abs(m.G.scale.y); kamera([p.x + x, p.y + 4.2 * s * blick + y, p.z + d * s], [p.x, p.y + 4.2 * s * blick, p.z], { fov }); }

// ---------------------------------------------------------------- Welt
const PAPIER = [];                                          // alle Figuren, zum Ausblenden und Prüfen
export const figuren = PAPIER;
/** Leere Welt. himmel: [oben, unten], nebel: [farbe, nah, fern], licht: [farbe, stärke, x, y, z], umgebung: [himmel, boden, stärke], boden: Farbe oder null, wolken: [farbe, zahl] */
export function welt({ himmel = ['#3f8fd0', '#ffe2a8'], nebel = ['#f6dcae', 30, 85], licht = ['#ffe0a0', 3, 9, 14, 10], umgebung = ['#bfd8ff', '#8a6a9a', 1.5], boden = '#d6b070', wolken = ['#fff6e2', 7] } = {}) {
  const sc = new T.Scene(); sc.immer = []; sc.background = sky(...himmel); sc.fog = new T.Fog(new T.Color(nebel[0]), nebel[1], nebel[2]); sc.add(sc.umgebung = new T.HemisphereLight(...umgebung));
  const l = sc.sonne = new T.DirectionalLight(licht[0], licht[1]); l.position.set(licht[2], licht[3], licht[4]); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 90 }); l.shadow.bias = -.002; sc.add(l);
  if (boden) { const g = new T.Mesh(new T.PlaneGeometry(140, 110), toon(boden, { n: 1400, len: 60, v: .06, wieder: [8, 7] })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(sc.boden = g); }
  if (wolken) for (let i = 0; i < wolken[1]; i++) { const c = wolke(wolken[0]); c.position.set(-30 + i * 60 / wolken[1] + R() * 3, 13 + R() * 11, -34); sc.add(c); const x = c.position.x; sc.immer.push(t => { c.position.x = x + t * .12; }); }
  return sc;
}
export const wolke = (farbe = '#fff6e2', w = 9, h = 3.8) => { const c = card(260, 110, g => { g.lineWidth = .01; g.fillStyle = farbe; for (const [x, y, r] of [[70, 70, 34], [120, 50, 44], [175, 62, 38], [210, 76, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, w, h); c.castShadow = false; c.material.fog = false; return c; };
/** Fertige Stimmungen für welt(): welt({...STIMMUNG.nacht, boden: '#…'}) */
export const STIMMUNG = {
  tag: {}, morgen: { himmel: ['#7db4e0', '#ffd9a0'], nebel: ['#ffe0b0', 30, 90], licht: ['#ffd090', 3, -12, 9, 8] },
  abend: { himmel: ['#4a2f6e', '#f08a4a'], nebel: ['#c9745a', 24, 80], licht: ['#ffb070', 2.6, -12, 8, 9], umgebung: ['#b090e0', '#5a3050', 1.4], wolken: ['#8a4a70', 7] },
  bedrohlich: { himmel: ['#3a1030', '#d2502e'], nebel: ['#b0502e', 36, 110], licht: ['#ff9a60', 2.4, -12, 18, 16], umgebung: ['#ffa088', '#502040', 1.4], wolken: ['#5c2038', 8] },
  nacht: { himmel: ['#0b1030', '#34407a'], nebel: ['#27305c', 26, 85], licht: ['#a8c0ff', 1.7, -9, 16, 9], umgebung: ['#8090e0', '#20183a', 1.5], wolken: ['#2a3262', 5] },
  sturm: { himmel: ['#141433', '#5b5f8f'], nebel: ['#3c4170', 18, 55], licht: ['#ffd9a0', 2.2, 10, 13, 9], umgebung: ['#8fa0ff', '#30205a', 1.7], wolken: ['#2d2c5c', 12] },
  gnade: { himmel: ['#4f9fe0', '#ffe7a8'], nebel: ['#ffe0a8', 40, 130], licht: ['#ffe6a8', 3.1, -12, 18, 16], umgebung: ['#fff0d8', '#a08060', 1.9], wolken: ['#fff4dc', 7] },
};
function strahl(r0,r1,h,o=.3){const m=new T.Mesh(new T.CylinderGeometry(r0,r1,h,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{o:{value:o}},vertexShader:'varying vec2 u;varying vec3 n;void main(){u=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying vec2 u;varying vec3 n;void main(){float a=pow(abs(n.z),1.6)*o*smoothstep(0.,.25,u.y);gl_FragColor=vec4(1.,.83,.45,a);}'}));m.op=v=>m.material.uniforms.o.value=v;return m}
/** Gottes Licht: weicher Strahl von oben auf (x, z). Nie eine Gestalt. Stärke je Bild mit .op(0 bis .25). */
export function licht(sc, x = 0, z = 0, breit = 2.4, staerke = .12) { const m = strahl(breit * .45, breit, 30, staerke); m.position.set(x, 14.6, z); sc.add(m); return m; }
/** Sterne für die Nacht, funkeln von selbst. */
export function sterne(sc, n = 60) { for (let i = 0; i < n; i++) { const c = card(40, 40, g => { g.fillStyle = '#fff2c0'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 6 : 18; g.lineTo(20 + Math.cos(a) * r, 20 + Math.sin(a) * r); } g.fill(); }, .8, .8); c.castShadow = false; c.material.fog = false; c.position.set((R() - .5) * 60, 10 + R() * 32, -38); sc.add(c); const o = R() * 6; sc.immer.push(t => c.scale.setScalar(.6 + .4 * Math.sin(t * 3 + o))); } }

// ---------------------------------------------------------------- Dinge. Alle geben eine Gruppe zurück, Ort mit .position.set(x, y, z)
const G = (...k) => { const g = new T.Group(); k.forEach(x => g.add(x)); return g; };
const laub = (farbe, r) => toon(farbe, { n: 700, len: 40, v: .1 });
export function baum({ hoehe = 7, laubfarbe = '#4f8f45', stamm = '#6d4226', frucht } = {}) {
  const g = G(), s = add(g, new T.CylinderGeometry(.28, .5, hoehe * .62, 9), toon(stamm, { n: 400, len: 70, dir: 1.57 }), 0, hoehe * .3, 0, .06), m = laub(laubfarbe);
  for (const [x, y, z, r] of [[0, .82, 0, .26], [-.24, .68, .05, .2], [.25, .7, -.05, .21], [.05, .66, .2, .19], [0, 1, -.05, .18]]) { const b = add(g, new T.IcosahedronGeometry(hoehe * r, 2), m, x * hoehe, y * hoehe, z * hoehe, .08); b.scale.y = .82; }
  if (frucht) for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; add(g, new T.SphereGeometry(.2, 12, 10), toon(frucht, { n: 60 }), Math.sin(a) * hoehe * .3, hoehe * (.6 + .12 * (i % 3)), hoehe * (.3 + .03 * (i % 2)), .035); }
  return g;
}
export function palme(hoehe = 7) { const g = G(); add(g, new T.CylinderGeometry(.2, .36, hoehe, 8), toon('#8a5a30', { planks: 9 }), 0, hoehe / 2, 0, .05); const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(1.6, 1.1, 3.2, -.5); s.quadraticCurveTo(1.5, .3, 0, -.25); const m = toon('#4f9a48', { n: 200 }); for (let i = 0; i < 8; i++) add(g, new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false }), m, 0, hoehe, 0, .04).rotation.y = i / 8 * 6.28; return g; }
export function busch(r = 1, farbe = '#4f8a48', blueten) { const g = G(), m = laub(farbe); for (const [x, y, z, k] of [[0, .55, 0, .8], [-.75, .4, .1, .6], [.75, .42, .05, .62]]) add(g, new T.IcosahedronGeometry(r * k, 2), m, x * r, y * r, z * r, .06); if (blueten) for (let i = 0; i < 7; i++) add(g, new T.SphereGeometry(.12 * r, 8, 6), toon(blueten, { n: 30 }), (-.9 + i * .3) * r, (.55 + .3 * (i % 3)) * r, .72 * r, .025); return g; }
export const stein = (r = 1, farbe = '#a08a78') => { const g = G(), m = add(g, new T.DodecahedronGeometry(r, 0), toon(farbe, { n: 300 }), 0, r * .55, 0, .06); m.scale.set(1.2, .8, 1); return g; };
export function zelt({ farbe = '#c98a4a', streifen = '#8a3a2a', breite = 6, hoehe = 4 } = {}) { const g = G(), s = new T.Shape(); s.moveTo(-breite / 2, 0); s.lineTo(0, hoehe); s.lineTo(breite / 2, 0); s.closePath(); add(g, new T.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }), toon(farbe, { n: 600, len: 90, dir: 1.2 }), 0, 0, -5, .07); const o = new T.Shape(); o.moveTo(-breite * .17, 0); o.lineTo(0, hoehe * .68); o.lineTo(breite * .17, 0); o.closePath(); add(g, new T.ShapeGeometry(o), toon('#3a1c18', { n: 60 }), 0, 0, .04, 0); for (const q of [-1, 1]) { const b = add(g, new T.BoxGeometry(.28, Math.hypot(breite / 2, hoehe), .1), toon(streifen, { n: 80 }), q * breite / 4, hoehe / 2, .04, .03); b.rotation.z = q * Math.atan2(breite / 2, hoehe); } return g; }
export function haus({ b = 3, h = 3.5, t = 3, farbe = '#e8c48c', tuer = '#5a3420' } = {}) { const g = G(), m = toon(farbe, { n: 500 }); add(g, new T.BoxGeometry(b, h, t), m, 0, h / 2, 0, .07); add(g, new T.BoxGeometry(b + .3, .35, t + .3), m, 0, h, 0, .05); const d = toon(tuer, { n: 80, planks: 3 }); add(g, new T.BoxGeometry(.9, 1.7, .12), d, -b * .18, .85, t / 2 + .04, .04); add(g, new T.BoxGeometry(.5, .6, .12), toon('#4a2c4c', { n: 50 }), b * .25, h * .62, t / 2 + .04, .035); return g; }
/** Stadtmauer mit Tor, Türmen und Häusern dahinter, rund 30 breit. */
export function stadt({ stein: s1 = '#d09a5c', turm = '#b87b46', zier = '#2f6fa0' } = {}) {
  const g = G(), wand = toon(s1, { planks: 10, wieder: [2, 1] }), w2 = toon(turm, { planks: 8 }), dk = toon('#3a1c22', { n: 100 }), bl = toon(zier, { planks: 6 });
  for (const q of [-1, 1]) { const w = add(g, new T.BoxGeometry(17, 6, 2), wand, q * 11.3, 3, 0, .08); for (let i = 0; i < 9; i++) add(w, new T.BoxGeometry(1, .9, 2.1), w2, -7.9 + i * 1.95, 3.4, 0, .05); const t = add(g, new T.BoxGeometry(3.4, 10, 3.4), w2, q * 4.2, 5, .4, .09); add(t, new T.BoxGeometry(4, .8, 4), bl, 0, 4.6, 0, .06); for (const k of [-1.5, 0, 1.5]) add(t, new T.BoxGeometry(.8, 1, 3.9), w2, k, 5.5, 0, .05); add(t, new T.BoxGeometry(.7, 1.5, .2), dk, 0, 2, 1.75, .04); }
  add(g, new T.BoxGeometry(5.2, 2.6, 2), bl, 0, 7.2, 0, .08); add(g, new T.BoxGeometry(5, 6, .4), dk, 0, 3, -.8, 0);
  for (let i = 0; i < 13; i++) { const h = 5 + R() * 6, b = add(g, new T.BoxGeometry(3 + R() * 1.5, h, 3), i % 2 ? wand : w2, -22 + i * 3.6, h / 2, -5 - R() * 8, .07); for (const k of [-.7, .7]) add(b, new T.BoxGeometry(.5, .9, .15), dk, k, h * .22, 1.5, 0); } return g;
}
/** Stufenturm (Babel). stufen 3 bis 9, unfertig: oberste Stufe halb. */
export function turm({ stufen = 6, breite = 14, farbe = '#c98f55', unfertig = false } = {}) { const g = G(), a = toon(farbe, { planks: 7, wieder: [2, 1] }), b = toon('#a86f3e', { planks: 7, wieder: [2, 1] }); for (let i = 0; i < stufen; i++) { const r = breite * (1 - i / (stufen + 1.2)), halb = unfertig && i == stufen - 1, x = add(g, new T.BoxGeometry(halb ? r * .5 : r, 2.4, r * .7), i % 2 ? b : a, halb ? -r * .25 : 0, 1.2 + i * 2.4, 0, .1); for (let k = -2; k <= 2; k++) if (!halb) add(x, new T.BoxGeometry(.5, 1, .15), toon('#3a1c22', { n: 30 }), k * r / 5.6, 0, r * .35, 0); } return g; }
export function altar() { const g = G(); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) add(g, new T.DodecahedronGeometry(.55, 0), toon(['#a8927c', '#93806e', '#b8a48c'][(i + k) % 3], { n: 120 }), -1.2 + k * .8 + (i % 2) * .15, .35 + i * .6, (k % 2) * .25, .05); return g; }
/** Feuer, flackert von selbst. */
export function feuer(sc, x = 0, y = 0, z = 0, gr = 1) { const f = card(80, 120, g => { g.lineWidth = 5; P(g, '#ff9a2a', g => { g.moveTo(40, 6); g.quadraticCurveTo(76, 70, 58, 106); g.quadraticCurveTo(40, 120, 22, 106); g.quadraticCurveTo(6, 70, 40, 6); }); g.fillStyle = '#ffe27a'; g.beginPath(); g.ellipse(40, 86, 11, 20, 0, 0, 7); g.fill(); }, 1.1 * gr, 1.7 * gr); f.castShadow = false; f.position.set(x, y + .85 * gr, z); sc.add(f); const o = R() * 6; sc.immer.push(t => f.scale.set(1 + Math.sin(t * 23 + o) * .12, 1 + Math.sin(t * 17 + o) * .18, 1)); return f; }
/** Die Arche, rund 12 breit. */
export function arche() { const g = G(), m = toon('#9a5a2c', { planks: 7, wieder: [.15, .25] }), s = new T.Shape(); s.moveTo(-6, 3); s.quadraticCurveTo(-5.6, .2, -4, 0); s.lineTo(4, 0); s.quadraticCurveTo(5.6, .2, 6, 3); s.closePath(); add(g, new T.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelSize: .2, bevelThickness: .3, bevelSegments: 3 }), m, 0, 0, -4, .08); add(g, new T.BoxGeometry(8, 2.6, 3.2), toon('#b87a42', { planks: 6 }), 0, 4.3, -2, .07); const d = new T.Shape(); d.moveTo(-4.6, 0); d.lineTo(0, 1.9); d.lineTo(4.6, 0); d.closePath(); add(g, new T.ExtrudeGeometry(d, { depth: 3.8, bevelEnabled: false }), toon('#6d3c1e', { planks: 5 }), 0, 5.6, -3.9, .07); add(g, new T.BoxGeometry(1.7, 2, .15), toon('#3a1c18', { n: 60 }), 0, 1.6, .35, .05); for (const x of [-2.6, 0, 2.6]) add(g, new T.BoxGeometry(.8, .8, .12), toon('#3a1c18', { n: 40 }), x, 4.5, -.36, .04); return g; }
export function krug(farbe = '#c0693a') { const g = G(); add(g, new T.LatheGeometry([[0, 0], [.32, 0], [.55, .5], [.5, .9], [.24, 1.2], [.3, 1.4]].map(a => new T.Vector2(...a)), 18), toon(farbe, { n: 200 }), 0, 0, 0, .04); return g; }
export function korb(inhalt = '#d8a050', n = 6) { const g = G(); add(g, new T.CylinderGeometry(.75, .55, .7, 16), toon('#a8743a', { planks: 5 }), 0, .35, 0, .04); for (let i = 0; i < n; i++) { const b = add(g, new T.SphereGeometry(.26, 12, 9), toon(inhalt, { n: 60 }), Math.cos(i * 1.05) * .38, .78, Math.sin(i * 1.05) * .38, .03); b.scale.y = .75; } return g; }
export const kugel = (farbe, r = .25) => G(add(null, new T.SphereGeometry(r, 16, 12), toon(farbe, { n: 80 }), 0, 0, 0, .04));
/** Schrifttafel (kurz, GROSS): zum Beispiel Wegweiser. */
export function schild(text, farbe = '#e0b060') { const g = G(), b = Math.max(2, text.length * .42); add(g, new T.BoxGeometry(b, .9, .14), toon(farbe, { n: 200 }), 0, 0, 0, .045); const c = card(b * 100, 90, q => { q.fillStyle = '#1c0f0a'; q.font = '56px Cap'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, b * 50, 48); }); c.position.z = .1; c.castShadow = false; g.add(c); return g; }
/** Leeres Gewand, zum Beispiel an einer Stange: dieselben Angaben wie bei mensch(). Rund 2 hoch, hängt vom Ursprung nach unten. */
export function gewand(o) { const m = mensch({ ...o, leer: true }); figuren.pop(); for (const x of [m.L1, m.L2, m.kopf]) x.visible = false; m.arms(-.35, .35); m.G.children.forEach(c => { c.position.y -= 2.6; }); return G(m.G); }
function sea(base){const geo=new T.PlaneGeometry(90,90,110,110);geo.rotateX(-Math.PI/2);const mat=new T.MeshToonMaterial({map:paint(base,{n:1600,len:110,v:.09}),gradientMap:grad});mat.map.repeat.set(9,9);const m=new T.Mesh(geo,mat);m.receiveShadow=true;const p0=geo.attributes.position.array.slice();m.h=(x,z,t,a)=>a*(Math.sin(x*.42+t*1.9)+.7*Math.sin(z*.55-t*1.5+x*.2)+.35*Math.sin((x+z)*1.1+t*2.7));m.upd=(t,a)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.array[i*3+1]=m.h(p0[i*3],p0[i*3+2],t,a);p.needsUpdate=true;geo.computeVertexNormals()};return m}
function ship(){const S=new T.Group();const wood=toon('#9a5a2c',{planks:7});wood.map.repeat.set(.25,.25);
 const sh=new T.Shape();sh.moveTo(-3.4,1.9);sh.quadraticCurveTo(-3,-.2,-1.6,-.5);sh.lineTo(1.6,-.5);sh.quadraticCurveTo(3.1,-.1,3.8,2.3);sh.quadraticCurveTo(2.4,1.3,1.6,1.25);sh.lineTo(-2,1.25);sh.closePath();
 add(S,new T.ExtrudeGeometry(sh,{depth:2,bevelEnabled:true,bevelSize:.18,bevelThickness:.35,bevelSegments:3}),wood,0,0,-1,.06);
 add(S,new T.CylinderGeometry(.13,.17,6.4,8),toon('#6d3c1e'),0,3.6,0,.045);const y=add(S,new T.CylinderGeometry(.08,.08,4.6,8),toon('#6d3c1e'),0,6.1,.1,.04);y.rotation.z=Math.PI/2;
 const sg=new T.PlaneGeometry(4.2,3.7,14,10);const p=sg.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/2.1,v=p.getY(i)/1.85;p.setZ(i,-.9*(1-u*u)*(1-v*v*.8))}sg.computeVertexNormals();const st=paint('#efe0bd',{n:500,len:90,dir:1.5,v:.06});const g=st.image.getContext('2d');g.fillStyle='#b8402a';for(const x of[90,330]){g.globalAlpha=.9;g.fillRect(x,0,90,512)}
 const sail=new T.Mesh(sg,new T.MeshToonMaterial({map:st,gradientMap:grad,side:T.DoubleSide}));sail.position.set(0,4.2,.15);sail.castShadow=true;S.add(sail);
 const bk=new T.Mesh(sg,new T.MeshBasicMaterial({color:0x120a12,side:T.DoubleSide}));bk.scale.set(1.04,1.045,.97);bk.position.set(0,4.2,.08);S.add(bk);return S}
export { sea as meer, ship as schiff, fisch };
function fisch(){const F=new T.Group();const jaw=new T.Group();{const sk=toon('#3f7fc0',{n:1200,len:80}),bel=toon('#bfe0ea',{n:900,len:80}),red=new T.MeshBasicMaterial({color:0xa02a44,side:T.DoubleSide}),dark=new T.MeshBasicMaterial({color:0x3a0a18,side:T.DoubleSide}),th=toon('#fff3d6',{n:80});const R0=3.9;
 const low=add(F,new T.SphereGeometry(R0,40,20,0,6.2832,Math.PI/2,Math.PI/2),bel,0,0,0,.1);low.scale.y=1.5;const d1=add(F,new T.CircleGeometry(R0-.05,40),red,0,0,0,0);d1.rotation.x=-Math.PI/2;const d2=add(F,new T.CircleGeometry(R0*.72,40),dark,0,.03,-.3,0);d2.rotation.x=-Math.PI/2;
 const body=add(F,new T.SphereGeometry(4.3,32,24),sk,0,-5.2,-4.2,.1);body.scale.set(1,1,1.5);
 jaw.position.set(0,0,-R0);F.add(jaw);add(jaw,new T.SphereGeometry(R0,40,20,0,6.2832,0,Math.PI/2),sk,0,0,R0,.1).scale.y=.8;const u1=add(jaw,new T.CircleGeometry(R0-.05,40),red,0,0,R0,0);u1.rotation.x=Math.PI/2;const u2=add(jaw,new T.CircleGeometry(R0*.7,40),dark,0,-.03,R0-.3,0);u2.rotation.x=Math.PI/2;
 for(let i=0;i<13;i++){const a=(i/12)*Math.PI;const x=Math.cos(a)*(R0-.35),z=Math.sin(a)*(R0-.35);const k=add(F,new T.ConeGeometry(.3,.95,7),th,x,.45,z,.05);const k2=add(jaw,new T.ConeGeometry(.3,.95,7),th,x*.94,-.45,z*.94+R0,.05);k2.rotation.x=Math.PI}
 for(const q of[-1,1]){const e=add(jaw,new T.SphereGeometry(.95,20,16),new T.MeshBasicMaterial({color:0xfff8e0}),q*1.75,2.85,R0+1.3,.08);add(e,new T.SphereGeometry(.45,14,10),new T.MeshBasicMaterial({color:0x140c10}),-q*.15,.1,.68,0);
  const fs=new T.Shape();fs.moveTo(0,.8);fs.quadraticCurveTo(q*2.2,1.3,q*2.7,2.6);fs.quadraticCurveTo(q*2.6,-.4,0,-.9);const fin=add(F,new T.ExtrudeGeometry(fs,{depth:.3,bevelEnabled:false}),sk,q*3.2,-1.4,-.5,.08);fin.name='fin'+q}}return {F,jaw}}
/** Regen, fällt von selbst. r.visible = false stellt ihn ab. */
export function regen(sc) { const o = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xc6d4ff, transparent: true, opacity: .55 })), rp = []; for (let i = 0; i < 700; i++) rp.push([(R() - .5) * 26, R() * 22, (R() - .5) * 22]); o.frustumCulled = false; sc.add(o); o.upd = t => { const a = []; for (const [x, y, z] of rp) { const yy = ((y - t * 26) % 22 + 22) % 22 - 1; a.push(x - yy * .18, yy, z, x - yy * .18 - .14, yy + .8, z); } o.geometry.setAttribute('position', new T.Float32BufferAttribute(a, 3)); }; sc.immer.push(o.upd); return o; }
/** Tropfen, Staub oder Laub, das von einem Punkt wegspritzt: s.los(sekunden seit dem Start, x, y, z, grösse). */
export function spritzer(sc, farben = ['#d9f1ff', '#8fc7e8'], n = 40) { const l = []; for (let i = 0; i < n; i++) { const d = card(60, 60, g => { g.lineWidth = 3; P(g, farben[i % farben.length], g => g.ellipse(30, 30, 11, 24, 0, 0, 7)); }, .3 + R() * .35, .3 + R() * .35); d.castShadow = false; d.visible = false; sc.add(d); l.push([d, R() * 6.28, 2.2 + R() * 2.5, 6 + R() * 8]); } return { los(f, x = 0, y = 0, z = 0, k = 1) { for (const [d, an, ra, vy] of l) { d.visible = f > 0 && f < 1.6; if (d.visible) { const r = (ra * .5 + f * 3) * k; d.position.set(x + Math.cos(an) * r, y + (vy * f - 9 * f * f) * k, z + Math.sin(an) * r); d.quaternion.copy(cam.quaternion); } } } }; }
/** Blätter oder Flocken, die durchs Bild wehen. */
export function wehen(sc, farbe = '#6a8a3a', n = 26, tempo = 1) { for (let i = 0; i < n; i++) { const d = card(50, 30, g => { g.lineWidth = 4; P(g, farbe, g => { g.moveTo(4, 15); g.quadraticCurveTo(25, -4, 46, 15); g.quadraticCurveTo(25, 34, 4, 15); }); }, .42, .25), a = R() * 30, y = R() * 9, z = i % 6 ? -5 + R() * 4.4 : 3 + R() * 2, o = R() * 6; d.castShadow = false; sc.add(d); sc.immer.push(t => { d.position.set((a + t * 6 * tempo) % 30 - 15, y + Math.sin(t * 2 + o) * .8, z); d.rotation.set(0, 0, t * 4 + o); }); } }

// ---------------------------------------------------------------- Tiere (flach, schauen nach rechts; .scale.x = -1 dreht sie um)
const tierkarte = (w, h, pw, fn) => { const c = card(w, h, fn, pw, pw * h / w), g = new T.Group(); c.position.y = pw * h / w / 2; g.add(c); return g; };
const auge = (g, x, y, r = 9) => { g.lineWidth = 4; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#140c10'; g.beginPath(); g.arc(x + 2.5, y, r * .45, 0, 7); g.fill(); g.lineWidth = 7; };
const beine = (g, f, xs, y, h, b = 16) => xs.forEach(x => P(g, f, g => g.roundRect(x, y, b, h, 6)));
export const schaf = (fell = '#f6efe0', gr = 2.2) => tierkarte(260, 200, gr, g => { beine(g, '#4a3a34', [70, 100, 150, 178], 130, 62); P(g, fell, g => { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; g.arc(125 + Math.cos(a) * 70, 95 + Math.sin(a) * 42, 24, a - 1.4, a + 1.4); } }); P(g, '#4a3a34', g => g.ellipse(212, 82, 28, 34, .35, 0, 7)); P(g, '#4a3a34', g => g.ellipse(186, 66, 17, 8, -.5, 0, 7)); auge(g, 216, 74); });
export const schlange = (farbe = '#5f9a3a', gr = 3.4) => tierkarte(300, 190, gr, g => { const weg = () => { g.beginPath(); g.moveTo(20, 165); g.bezierCurveTo(70, 190, 95, 110, 130, 140); g.bezierCurveTo(165, 175, 205, 165, 190, 110); g.bezierCurveTo(182, 75, 190, 55, 225, 50); g.stroke(); }; g.lineWidth = 40; weg(); g.strokeStyle = farbe; g.lineWidth = 27; weg(); g.strokeStyle = '#140c10'; g.lineWidth = 7; P(g, farbe, g => g.ellipse(238, 48, 34, 23, .1, 0, 7)); auge(g, 244, 40, 8); g.strokeStyle = '#c8302a'; g.lineWidth = 5; g.beginPath(); g.moveTo(270, 54); g.lineTo(290, 56); g.moveTo(282, 55); g.lineTo(294, 48); g.stroke(); });
export const taube = (gr = 1.6, farbe = '#ffffff') => tierkarte(240, 170, gr, g => { P(g, farbe, g => { g.moveTo(20, 110); g.lineTo(70, 88); g.quadraticCurveTo(120, 60, 180, 78); g.quadraticCurveTo(205, 130, 140, 138); g.quadraticCurveTo(80, 140, 20, 110); }); P(g, farbe, g => g.arc(186, 72, 24, 0, 7)); P(g, '#f0a030', g => { g.moveTo(208, 68); g.lineTo(230, 76); g.lineTo(206, 82); }); P(g, '#e4ecf6', g => { g.moveTo(90, 90); g.quadraticCurveTo(70, 20, 20, 8); g.quadraticCurveTo(110, 0, 150, 92); }); auge(g, 190, 68, 7); });
export const loewe = (gr = 3) => tierkarte(300, 220, gr, g => { beine(g, '#d8a048', [60, 92, 170, 200], 130, 80, 24); P(g, '#e0aa50', g => g.ellipse(130, 120, 88, 42, 0, 0, 7)); P(g, '#8a4a20', g => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.arc(215 + Math.cos(a) * 46, 84 + Math.sin(a) * 46, 20, a - 1.3, a + 1.3); } }); P(g, '#e8b860', g => g.ellipse(222, 88, 38, 36, 0, 0, 7)); auge(g, 212, 78); auge(g, 238, 78); P(g, '#5a2a18', g => g.ellipse(230, 96, 8, 6, 0, 0, 7)); });
export const esel = (gr = 3, farbe = '#9a8a80') => tierkarte(300, 260, gr, g => { beine(g, farbe, [60, 88, 168, 196], 160, 90, 18); P(g, farbe, g => g.ellipse(130, 140, 86, 42, 0, 0, 7)); P(g, farbe, g => { g.moveTo(176, 130); g.lineTo(206, 60); g.lineTo(244, 74); g.lineTo(214, 150); }); P(g, farbe, g => g.ellipse(244, 78, 40, 24, .5, 0, 7)); for (const x of [204, 222]) P(g, farbe, g => g.ellipse(x, 36, 9, 30, .15, 0, 7)); auge(g, 236, 66); });

// ---------------------------------------------------------------- Menschen
const faces = {};
function gesicht(o, eye, mouth, red, hinten) {
  const key = [o.hair, o.beard, o.skin, eye, mouth, red, o.cloth, o.frau, o.alt, hinten].join(); if (faces[key]) return faces[key];
  const c = document.createElement('canvas'); c.width = 400; c.height = 520; const g = c.getContext('2d'); g.scale(2, 2); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#140c10'; g.lineWidth = 7; const sk = red ? '#e0533a' : o.skin, aussen = o.cloth || o.hair;
  if (o.frau) P(g, aussen, g => { g.moveTo(28, 90); g.quadraticCurveTo(26, 14, 96, 14); g.quadraticCurveTo(168, 14, 168, 92); g.quadraticCurveTo(178, 170, 168, 226); g.quadraticCurveTo(98, 250, 24, 226); g.quadraticCurveTo(14, 170, 28, 90); }); else P(g, aussen, g => g.ellipse(95, 92, 70, 78, 0, 0, 7));
  if (!hinten) {
    if (o.cloth) P(g, o.hair, g => g.ellipse(104, 80, 54, 46, 0, 0, 7)); P(g, sk, g => g.ellipse(106, o.frau ? 108 : 104, o.frau ? 50 : 54, o.frau ? 60 : 62, 0, 0, 7));
    if (o.frau && !o.cloth) { g.fillStyle = o.hair; g.beginPath(); g.moveTo(50, 118); g.quadraticCurveTo(46, 44, 106, 40); g.quadraticCurveTo(166, 44, 162, 118); g.quadraticCurveTo(158, 78, 106, 58); g.quadraticCurveTo(58, 78, 50, 118); g.fill(); }
    if (!o.frau && !o.cloth) { g.fillStyle = o.hair; g.lineWidth = 5; g.beginPath(); g.moveTo(44, 84); g.quadraticCurveTo(52, 26, 110, 30); g.quadraticCurveTo(158, 34, 162, 82); g.quadraticCurveTo(150, 56, 132, 52); g.quadraticCurveTo(128, 46, 120, 54); g.quadraticCurveTo(108, 42, 96, 54); g.quadraticCurveTo(84, 46, 76, 58); g.quadraticCurveTo(58, 62, 52, 96); g.fill(); g.stroke(); g.lineWidth = 7; }
    if (o.beard) P(g, o.beard, g => { g.moveTo(56, 118); g.quadraticCurveTo(70, 142, 106, 136); g.quadraticCurveTo(146, 140, 158, 112); const l = o.alt ? 30 : 0; g.quadraticCurveTo(162, 196 + l, 112, 206 + l); g.quadraticCurveTo(62, 200 + l, 56, 118); });
    P(g, sk, g => g.ellipse(126, 112, o.frau ? 8 : 11, o.frau ? 10 : 14, 0, 0, 7)); g.lineWidth = 5;
    for (const x of [88, 136]) { if (eye == 4) { g.lineWidth = 6; g.beginPath(); g.arc(x, 86, 14, .3, 2.84); g.stroke(); g.lineWidth = 5; continue; } const big = eye == 1; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 90, big ? 19 : 15, big ? 22 : 17, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#140c10'; g.beginPath(); g.arc(x + (big ? 2 : eye == 3 ? 3 : eye == 5 ? 0 : eye == 6 ? -6 : 6), eye == 3 ? 82 : eye == 5 ? 98 : 90, big ? 5 : 7, 0, 7); g.fill(); if (o.frau) { g.beginPath(); const q = x < 110 ? -1 : 1; g.moveTo(x + 14 * q, 82); g.lineTo(x + 21 * q, 76); g.stroke(); } }
    if (o.alt) { g.strokeStyle = '#8a8078'; } g.lineWidth = o.frau ? 5 : 8; g.beginPath(); const bh = o.frau ? 7 : 3; if ([1, 3, 4, 5, 6].includes(eye)) { const i = o.frau ? 74 : 70, a = o.frau ? 149 : 156, h = eye == 1 ? 0 : bh; g.moveTo(i, 66 + h); g.lineTo(98, 56 + h); g.moveTo(128, 56 + h); g.lineTo(a, 66 + h); } else if (eye == 2) { g.moveTo(70, 56); g.lineTo(104, 74); g.moveTo(124, 74); g.lineTo(158, 56); } else { g.moveTo(72, 62); g.lineTo(102, 66); g.moveTo(126, 66); g.lineTo(154, 60); } g.stroke(); g.strokeStyle = '#140c10';
    const my = o.frau ? 146 : 160; if (mouth == 0) { g.lineWidth = 6; g.beginPath(); g.moveTo(94, my); g.quadraticCurveTo(112, my - (eye == 2 || eye == 5 ? 12 : 4), 132, my); g.stroke(); } else if (mouth == 4) { g.lineWidth = 6; g.beginPath(); g.moveTo(92, my - 6); g.quadraticCurveTo(112, my + 12, 134, my - 6); g.stroke(); } else { g.lineWidth = 5; const r = [0, 6, 13, 21][mouth] * (o.frau ? .8 : 1); P(g, '#5a1420', g => g.ellipse(112, my, mouth == 3 ? 18 : 15, r, 0, 0, 7)); if (mouth > 1) { g.fillStyle = '#fff3e0'; g.fillRect(103, my - r + 4, 18, 5); } }
    if (o.traene) { g.lineWidth = 4; P(g, '#8fd0f4', g => { g.moveTo(84, 112); g.quadraticCurveTo(98, 134, 84, 138); g.quadraticCurveTo(70, 134, 84, 112); }); }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return faces[key] = t;
}
/** Mensch aus Papier, rund 4,2 hoch, schaut leicht nach rechts (flip -1: nach links).
 *  o: {robe, skin, hair, beard|null, cloth (Kopftuch)|null, sash (Gurt), frau, kind, alt, fell (Gewand aus Fell), blatt (Gewand aus Blättern), barfuss}
 *  Augen: 0 normal, 1 erschrocken, 2 wütend, 3 schaut hoch, 4 zu, 5 traurig nach unten, 6 schaut zurück. Mund: 0 zu, 1 bis 3 offen, 4 lächelt. */
export function mensch(o) {
  o = { skin: '#e5a878', hair: '#3a2218', sash: '#c8502e', ...o }; const G = new T.Group(), r = o.robe, k0 = o.kind ? .62 : 1, dk = '#' + new T.Color(r).offsetHSL(0, 0, -.09).getHexString();
  const leg = () => { const p = new T.Group(), m = card(60, 100, g => { P(g, o.skin, g => g.roundRect(20, 0, 20, 78, 8)); P(g, o.barfuss ? o.skin : '#6b4226', g => g.roundRect(16, 74, 38, 18, 8)); }); m.position.y = -.42; p.add(m); return p; };
  const L1 = leg(), L2 = leg(); L1.position.set(-.13, .9, -.02); L2.position.set(.15, .9, -.04); G.add(L1, L2);
  const body = card(170, 210, g => {
    const f = g => { g.moveTo(55, 12); g.quadraticCurveTo(85, 2, 115, 12); g.quadraticCurveTo(140, 110, 150, 190); g.quadraticCurveTo(85, 210, 20, 190); g.quadraticCurveTo(28, 110, 55, 12); }; P(g, r, f); g.save(); g.beginPath(); f(g); g.clip(); g.fillStyle = dk; g.beginPath(); g.moveTo(108, 8); g.quadraticCurveTo(126, 100, 116, 210); g.lineTo(170, 210); g.lineTo(160, 8); g.fill();
    if (o.blatt || o.fell) { g.lineWidth = 3; g.strokeStyle = o.blatt ? '#1c3a14' : '#7a5230'; for (let y = 26, i = 0; y < 205; y += o.blatt ? 24 : 15, i++) for (let x = 14 + (i % 2) * 12; x < 160; x += o.blatt ? 25 : 18) { g.beginPath(); if (o.blatt) { g.fillStyle = i % 2 ? r : dk; g.moveTo(x, y - 14); g.quadraticCurveTo(x + 17, y, x, y + 17); g.quadraticCurveTo(x - 17, y, x, y - 14); g.fill(); } else { g.moveTo(x, y); g.lineTo(x + 3, y + 8); } g.stroke(); } g.strokeStyle = '#140c10'; }
    g.restore(); g.lineWidth = 7; g.beginPath(); f(g); g.stroke(); P(g, o.sash, g => g.roundRect(34, 98, 104, 18, 6)); g.lineWidth = 4; g.beginPath(); g.moveTo(70, 124); g.lineTo(62, 190); g.stroke();
  }); body.position.set(0, 1.62, 0); G.add(body);
  const head = new T.Mesh(new T.PlaneGeometry(2, 2.6), new T.MeshBasicMaterial({ map: gesicht(o, 0, 0), alphaTest: .5, side: T.DoubleSide })); head.castShadow = true; const kopf = new T.Group(); head.position.y = -.2; kopf.add(head); kopf.position.set(.03, 3.15, .03); G.add(kopf); if (o.kind) kopf.scale.setScalar(1.3);
  const arm = () => { const p = new T.Group(), m = card(60, 120, g => { P(g, r, g => g.roundRect(14, 4, 32, 66, 12)); if (!o.leer) P(g, o.skin, g => g.roundRect(19, 66, 22, 42, 10)); }); m.position.y = -.5; p.add(m); return p; };
  const A1 = arm(), A2 = arm(); A1.position.set(-.42, 2.45, .05); A2.position.set(.42, 2.45, -.05); G.add(A1, A2);
  const M = { G, L1, L2, A1, A2, kopf, body, o,
    /** Gesicht: Augen, Mund (0 bis 4), rot = Zornesröte */
    face(e, m = 0, rot = 0) { head.material.map = gesicht(o, e, m, rot); return M; },
    /** Von hinten (so erscheint Jesus immer). */
    hinten() { head.material.map = gesicht(o, 0, 0, 0, 1); A1.position.z = A2.position.z = -.03; return M; },
    traene(an = true) { o.traene = an; for (const q of Object.keys(faces)) if (q.startsWith([o.hair, o.beard, o.skin].join())) delete faces[q]; return M; },
    /** Arme: Winkel, 0 hängt, links negativ / rechts positiv nach aussen (±1.57 waagrecht, ±2.6 hoch); umgekehrtes Zeichen quer vor den Körper. */
    arms(a, b) { A1.rotation.z = a; A2.rotation.z = b; A2.position.z = b < -.3 ? .07 : -.05; return M; },
    beten() { A1.rotation.z = 1.7; A2.rotation.z = 1.95; A2.position.z = .08; kopf.rotation.z = -.08; return M; },
    at(x, y, z, s = 1, flip = 1) { s *= k0; G.visible = true; G.position.set(x, y, z); G.scale.set(s * flip, s, s); G.rotation.set(0, 0, 0); kopf.rotation.z = 0; kopf.position.y = 3.15; L1.rotation.z = L2.rotation.z = A1.rotation.z = A2.rotation.z = 0; A1.position.z = .05; A2.position.z = -.05; return M; },
    /** Rennen oder gehen: ph = t * 17 (rennen) oder t * 8 (gehen), k = Weite (1 rennt, .5 geht). */
    run(ph, k = 1) { L1.rotation.z = Math.sin(ph) * k; L2.rotation.z = -Math.sin(ph) * k; A1.rotation.z = -Math.sin(ph) * 1.2 * k; A2.rotation.z = Math.sin(ph) * 1.2 * k; G.position.y += Math.abs(Math.sin(ph)) * .2 * k; G.rotation.z = -.13 * k * Math.sign(G.scale.x); return M; },
    /** Um die Körpermitte drehen (Sturz, Flug). */
    dreh(a) { const h = 2.1 * G.scale.y; G.rotation.z = a; G.position.x += Math.sin(a) * h; G.position.y += h * (1 - Math.cos(a)); return M; },
    /** Liegt auf dem Rücken, Kopf links. */
    liegt() { G.rotation.z = Math.PI / 2; G.position.y += .9 * Math.abs(G.scale.y); return M; },
    knie(k = 1) { L1.rotation.z = L2.rotation.z = -1.45 * k; G.position.y -= .72 * k * Math.abs(G.scale.y); return M; },
    /** Sitzt auf etwas von rund .8 Höhe. */
    sitzt() { L1.rotation.z = L2.rotation.z = .9; G.position.y += .05; return M; },
    /** Ding in die Hand geben: halte('A2', K.kugel('#d8a')) */
    halte(welcher, ding) { ding.position.set(0, -1.12, .12); M[welcher].add(ding); return M; },
    /** Lebendig stehen: atmet und wiegt sich leicht. */
    atme(t, k = 1) { kopf.position.y = 3.15 + Math.sin(t * 2.4) * .02 * k; kopf.rotation.z += Math.sin(t * 1.7) * .02 * k; return M; } };
  PAPIER.push(M); return M;
}
