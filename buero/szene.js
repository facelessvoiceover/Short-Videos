// 3D-Szene: kennt nur Rollen und ihre Zustände (pause, arbeitet, fertig, problem, stumm), keine Daten.
import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

// Tisch (x, z) und Pausenplatz (x, z, Blickrichtung) pro Rolle; Figuren sitzen hinter dem Tisch und schauen nach vorn.
const PLATZ = {
  plan: { x: -5.9, z: -2.7, farbe: 0xe4572e, haar: 0x3b2417, haut: 0xf1c7a5, pause: [-6.9, 3.5, 1.3] },
  credits: { x: -2.1, z: -2.7, farbe: 0x2e86ab, haar: 0xd9d9d9, haut: 0xe8b48e, pause: [-3.9, 0.4, -0.5] },
  skript: { x: 1.8, z: -2.7, farbe: 0x7b4b94, haar: 0x15110f, haut: 0x9a6240, pause: [-0.6, 0.1, 0.6] },
  studio: { x: 5.7, z: -2.7, farbe: 0xf28ab2, haar: 0x8c3b1b, haut: 0xf6d3b8, pause: [3.6, 0.2, -0.7] },
  schnitt: { x: 5.7, z: 3.0, farbe: 0x2f9e6e, haar: 0x2a1a12, haut: 0xc98d62, pause: [7.0, 0.3, -1.2] },
  pruefung: { x: 1.8, z: 3.0, farbe: 0xf6f3ea, haar: 0xc9922e, haut: 0xf1c7a5, pause: [-4.5, 4.2, -0.9] },
  upload: { x: -2.1, z: 3.0, farbe: 0xffb400, haar: 0x15110f, haut: 0x7a4a2e, pause: [-5.7, 2.5, 0.4] },
};
const FOLGE = Object.keys(PLATZ), GANG = 0.2;

export function erstelleSzene(canvas, { beiWahl, ruhig = false }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(28, 1, 1, 120);
  const steuer = new OrbitControls(kamera, canvas);
  Object.assign(steuer, { enablePan: false, enableDamping: !ruhig, minPolarAngle: 0.4, maxPolarAngle: 1.2, minAzimuthAngle: -0.75, maxAzimuthAngle: 0.95 });
  const himmel = new T.HemisphereLight(0xffffff, 0xd9a066, 1.7), sonne = new T.DirectionalLight(0xfff1d6, 3);
  sonne.position.set(9, 15, 10); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.03;
  Object.assign(sonne.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 40 });
  szene.add(himmel, sonne);

  // ---- Bausteine
  const mats = new Map();
  const mat = (c, x = {}) => { const k = c + JSON.stringify(x); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: 0.75, ...x })); return mats.get(k); };
  const mesh = (geo, m, x, y, z, eltern) => { const o = new T.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; eltern.add(o); return o; };
  const box = (b, h, t, m, x, y, z, e = szene, r = 0.05) => mesh(new RoundedBoxGeometry(b, h, t, 2, Math.min(r, b / 2.1, h / 2.1, t / 2.1)), m, x, y, z, e);
  const rohr = (o, u, h, m, x, y, z, e = szene, n = 20) => mesh(new T.CylinderGeometry(o, u, h, n), m, x, y, z, e);
  const kugel = (r, m, x, y, z, e = szene) => mesh(new T.SphereGeometry(r, 20, 14), m, x, y, z, e);
  const HOLZ = 0xc98a4b, WEISS = 0xf7f4ec, DUNKEL = 0x20343c, PETROL = 0x17616b, KORALLE = 0xe4572e;

  // ---- Raum
  box(17.4, 0.5, 12, 0x0f4750, 0, -0.27, 0, szene, 0.2);
  for (let i = 0; i < 12; i++) box(1.4, 0.06, 11.6, i % 2 ? 0xdba466 : 0xd39a5b, -7.7 + i * 1.4, 0.0, 0, szene, 0.01);
  box(17.4, 4.2, 0.3, PETROL, 0, 2, -5.85); box(0.3, 4.2, 12, 0x1d717c, -8.55, 2, 0);
  box(17.1, 0.25, 0.08, WEISS, 0, 0.15, -5.66); box(0.08, 0.25, 11.6, WEISS, -8.36, 0.15, 0);
  const glas = new T.MeshStandardMaterial({ color: 0xbfe9ff, emissive: 0x9fdcff, emissiveIntensity: 0.6 });
  for (const z of [-3, 0.4, 3.8]) { box(0.12, 2.3, 2.5, WEISS, -8.36, 2.35, z); box(0.14, 2.05, 2.25, glas, -8.33, 2.35, z); box(0.16, 2.05, 0.08, WEISS, -8.3, 2.35, z); }
  // Teppich im Gang und Pausenecke mit Sofa, Tisch, Kaffee
  box(11.5, 0.05, 1.5, 0x0f4750, 1.4, 0.05, GANG, szene, 0.02);
  rohr(2.15, 2.15, 0.06, 0xffc94d, -5.8, 0.05, 3.5, szene, 48);
  box(0.95, 0.42, 2.7, KORALLE, -7.6, 0.3, 3.6, szene, 0.15); box(0.35, 0.95, 2.7, KORALLE, -8.0, 0.65, 3.6, szene, 0.15);
  for (const z of [2.2, 5.0]) box(0.95, 0.65, 0.3, KORALLE, -7.6, 0.42, z, szene, 0.12);
  rohr(0.55, 0.55, 0.08, WEISS, -5.7, 0.5, 3.8); rohr(0.07, 0.2, 0.46, DUNKEL, -5.7, 0.25, 3.8);
  for (const [x, z] of [[-5.9, 3.7], [-5.5, 4.0]]) rohr(0.08, 0.06, 0.13, KORALLE, x, 0.6, z);
  box(0.7, 1.0, 1.3, WEISS, -7.9, 0.5, 0.9); box(0.45, 0.6, 0.5, DUNKEL, -7.9, 1.3, 0.7); rohr(0.08, 0.06, 0.13, WEISS, -7.85, 1.07, 1.2);
  const pflanze = (x, z, s = 1) => { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); szene.add(g); rohr(0.3, 0.22, 0.5, WEISS, 0, 0.27, 0, g);
    for (let i = 0; i < 8; i++) { const b = mesh(new T.SphereGeometry(0.3, 10, 8), i % 2 ? 0x2f8f5b : 0x47ab6c, Math.cos(i * 2.4) * 0.26, 0.8 + i * 0.09, Math.sin(i * 2.4) * 0.26, g); b.scale.set(0.55, 1.25, 0.4); b.rotation.set(Math.sin(i) * 0.5, i * 2.4, Math.cos(i) * 0.5); } };
  pflanze(-7.8, -5.1, 1.25); pflanze(7.9, -5.0, 1.35); pflanze(8.0, 5.1, 1); pflanze(3.75, -5.2, 0.9);

  // ---- Arbeitsplätze
  const schirmTextur = zeichne => { const c = document.createElement('canvas'); c.width = 256; c.height = 192; zeichne(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const plaetze = {};
  for (const id of FOLGE) {
    const p = PLATZ[id], g = new T.Group(); g.position.set(p.x, 0, p.z); szene.add(g);
    box(2.3, 0.12, 1.05, HOLZ, 0, 0.92, 0, g); for (const x of [-1, 1]) box(0.1, 0.88, 0.9, WEISS, x, 0.45, 0, g);
    box(2.0, 0.42, 0.05, p.farbe, 0, 0.66, 0.42, g);
    rohr(0.3, 0.3, 0.1, DUNKEL, 0, 0.55, -0.95, g); rohr(0.05, 0.22, 0.5, DUNKEL, 0, 0.27, -0.95, g);
    // Bildschirm schaut zur Figur, Laptop damit das Gesicht frei bleibt
    box(0.62, 0.035, 0.42, 0xb9c4c8, 0.05, 1.0, -0.12, g, 0.015);
    const deckel = box(0.62, 0.4, 0.03, 0xb9c4c8, 0.05, 1.19, 0.12, g, 0.015); deckel.rotation.x = 0.2;
    const licht = new T.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffc94d, emissiveIntensity: 0 });
    rohr(0.02, 0.02, 0.55, DUNKEL, -0.92, 1.25, -0.2, g); mesh(new T.ConeGeometry(0.17, 0.2, 20, 1, true), DUNKEL, -0.92, 1.56, -0.2, g).material.side = T.DoubleSide; kugel(0.085, licht, -0.92, 1.48, -0.2, g);
    const lampe = new T.PointLight(0xffc46b, 0, 4.5, 1.6); lampe.position.set(-0.6, 1.8, -0.3); g.add(lampe);
    const paket = new T.Vector3(p.x + 0.72, 1.12, p.z + 0.05);
    plaetze[id] = { ...p, g, licht, lampe, paket, extra: [] };
  }
  const glueh = (id, farbe, an = 1.6) => { const m = new T.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.1 }); plaetze[id].extra.push([m, an]); return m; };
  { // Planer: Wandkalender
    const t = schirmTextur(c => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#e4572e'; c.fillRect(0, 0, 256, 42);
      for (let r = 0; r < 4; r++) for (let s = 0; s < 7; s++) { c.fillStyle = [2, 5, 6].includes(s) ? '#ffb400' : '#d7dfe0'; c.fillRect(12 + s * 34, 54 + r * 33, 27, 25); } });
    box(2.5, 1.9, 0.1, WEISS, -5.9, 2.65, -5.63); const k = mesh(new T.PlaneGeometry(2.3, 1.7), new T.MeshStandardMaterial({ map: t }), -5.9, 2.65, -5.57, szene); k.castShadow = false;
  }
  { // Buchhalter: Tresor, Münzen, Anzeige
    const g = new T.Group(); g.position.set(-2.1, 0, -5.1); szene.add(g);
    box(1.4, 1.5, 0.95, 0x476a78, 0, 0.78, 0, g, 0.1); box(1.12, 1.2, 0.08, 0x5f8a9a, 0, 0.78, 0.48, g); rohr(0.2, 0.2, 0.1, WEISS, 0.2, 0.8, 0.55, g).rotation.x = Math.PI / 2;
    box(1.5, 0.75, 0.1, DUNKEL, 0, 2.7, -0.52, g); [0.2, 0.32, 0.26, 0.45].forEach((h, i) => box(0.2, h, 0.04, glueh('credits', 0x66d9a0), -0.48 + i * 0.32, 2.42 + h / 2, -0.45, g));
    for (let i = 0; i < 5; i++) rohr(0.1, 0.1, 0.045, 0xffc94d, -1.4, 1.0 + i * 0.05, -2.7 + 0.15); for (let i = 0; i < 3; i++) rohr(0.1, 0.1, 0.045, 0xffc94d, -1.65, 1.0 + i * 0.05, -2.45);
  }
  { // Autor: Bücherregal und Bücherstapel
    box(2.6, 2.5, 0.12, HOLZ, 1.6, 1.3, -5.6); for (const y of [0.1, 0.9, 1.7, 2.5]) box(2.6, 0.08, 0.5, HOLZ, 1.6, y, -5.4);
    const f = [KORALLE, 0xffb400, 0x7b4b94, WEISS, 0x2e86ab, 0x2f9e6e]; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) if ((i * 7 + r * 3) % 8) box(0.17, 0.42 + (i * 5 + r) % 4 * 0.06, 0.34, f[(i + r * 2) % 6], 0.5 + i * 0.265, 0.38 + r * 0.8 + (i * 5 + r) % 4 * 0.03, -5.4, szene, 0.02);
    [0x7b4b94, 0xffb400, KORALLE].forEach((c, i) => { box(0.5, 0.09, 0.36, c, 2.45 - i * 0.03, 1.03 + i * 0.1, -2.6, szene, 0.02).rotation.y = i * 0.25; });
  }
  { // Studio: Staffelei und Mikrofon
    const g = new T.Group(); g.position.set(6.3, 0, -4.95); szene.add(g);
    for (const x of [-0.5, 0.5]) { const b = box(0.07, 2.3, 0.07, HOLZ, x, 1.1, 0, g); b.rotation.z = -x * 0.25; }
    const t = schirmTextur(c => { const v = c.createLinearGradient(0, 0, 0, 192); v.addColorStop(0, '#2e4a7d'); v.addColorStop(0.55, '#f28a5c'); v.addColorStop(1, '#ffd27a'); c.fillStyle = v; c.fillRect(0, 0, 256, 192); c.fillStyle = '#fff3c9'; c.beginPath(); c.arc(128, 108, 26, 0, 7); c.fill(); c.fillStyle = '#4c3a5e'; c.beginPath(); c.moveTo(0, 192); c.lineTo(0, 130); c.lineTo(70, 104); c.lineTo(140, 146); c.lineTo(200, 112); c.lineTo(256, 140); c.lineTo(256, 192); c.fill(); });
    box(1.75, 1.35, 0.08, WEISS, 0, 1.65, 0.1, g); mesh(new T.PlaneGeometry(1.6, 1.2), new T.MeshStandardMaterial({ map: t }), 0, 1.65, 0.15, g).castShadow = false;
    rohr(0.02, 0.02, 0.5, DUNKEL, 6.45, 1.2, -2.6); const m = mesh(new T.CapsuleGeometry(0.09, 0.14, 6, 14), 0x2b2b2b, 6.45, 1.53, -2.6, szene); m.rotation.z = 0.35; kugel(0.035, glueh('studio', 0xff3b30, 3), 6.45, 1.25, -2.52);
  }
  { // Cutter: grosser Schnittmonitor mit Zeitleiste
    box(1.0, 0.66, 0.07, DUNKEL, 6.4, 1.4, 3.05).rotation.y = -0.35; const g = new T.Group(); g.position.set(6.4, 1.4, 3.05); g.rotation.y = -0.35; szene.add(g);
    [[0.7, 0.12, KORALLE], [0.5, -0.02, 0xffb400], [0.8, -0.16, 0x66d9a0]].forEach(([b, y, c]) => box(b, 0.09, 0.03, glueh('schnitt', c), -0.4 + b / 2, y, 0.05, g, 0.01)); rohr(0.05, 0.16, 0.12, DUNKEL, 6.4, 1.03, 3.05);
  }
  { // Prüfer: Leuchttisch und Lupe
    box(0.85, 0.07, 0.6, glueh('pruefung', 0xeaffff, 1.3), 2.45, 1.02, 3.0); for (let i = 0; i < 3; i++) box(0.2, 0.02, 0.4, [KORALLE, 0xffb400, 0x2e86ab][i], 2.2 + i * 0.25, 1.07, 3.0, szene, 0.005);
    mesh(new T.TorusGeometry(0.14, 0.025, 8, 24), DUNKEL, 1.25, 1.02, 3.2, szene).rotation.x = Math.PI / 2; box(0.05, 0.04, 0.26, DUNKEL, 1.25, 1.0, 3.45);
  }
  { // Publisher: Sendepult mit Antenne und Startknopf
    rohr(0.03, 0.05, 1.0, WEISS, -1.35, 1.45, 3.1); kugel(0.09, glueh('upload', 0xff3b30, 3), -1.35, 1.98, 3.1);
    for (const r of [0.2, 0.34]) { const o = mesh(new T.TorusGeometry(r, 0.022, 8, 24, Math.PI / 1.6), glueh('upload', 0xffb400), -1.35, 1.98, 3.1, szene); o.rotation.z = -Math.PI / 3.2; }
    rohr(0.13, 0.15, 0.08, KORALLE, -1.75, 1.02, 3.2);
  }

  // ---- Figuren
  const figuren = {}, treffer = [];
  FOLGE.forEach((id, nr) => {
    const p = PLATZ[id], g = new T.Group(); szene.add(g);
    const koerper = new T.Group(); g.add(koerper);
    const hemd = mat(p.farbe), haut = mat(p.haut), hose = mat(id === 'plan' ? 0x2b4a63 : DUNKEL);
    const beine = [-0.13, 0.13].map(x => { const b = new T.Group(); b.position.set(x, 0.62, 0); koerper.add(b); mesh(new T.CapsuleGeometry(0.105, 0.32, 5, 12), hose, 0, -0.26, 0, b); box(0.2, 0.13, 0.32, WEISS, 0, -0.53, 0.05, b); return b; });
    mesh(new T.CapsuleGeometry(0.27, 0.34, 8, 18), hemd, 0, 0.94, 0, koerper);
    const kopf = new T.Group(); kopf.position.y = 1.55; koerper.add(kopf);
    kugel(0.31, haut, 0, 0, 0, kopf); const auge = 0x1a1a1a; for (const x of [-0.11, 0.11]) kugel(0.034, auge, x, 0.02, 0.288, kopf);
    const mund = mesh(new T.TorusGeometry(0.065, 0.014, 6, 14, Math.PI), 0x8a3b2e, 0, -0.08, 0.285, kopf); mund.rotation.z = Math.PI; mund.castShadow = false;
    // Halbkugel als Haar, leicht nach hinten gekippt; Rollenmerkmal obendrauf
    const haar = mesh(new T.SphereGeometry(0.335, 22, 12, 0, 6.3, 0, 1.45), p.haar, 0, 0.02, -0.02, kopf); haar.rotation.x = -0.3;
    if (id === 'skript') { kugel(0.16, p.haar, 0, 0.36, -0.12, kopf); }
    if (id === 'credits' || id === 'pruefung') for (const x of [-0.11, 0.11]) mesh(new T.TorusGeometry(0.082, 0.013, 6, 18), DUNKEL, x, 0.02, 0.31, kopf);
    if (id === 'studio') { const b = mesh(new T.CylinderGeometry(0.34, 0.27, 0.12, 22), 0x2b2b2b, 0.05, 0.27, -0.03, kopf); b.rotation.z = -0.2; kugel(0.04, 0x2b2b2b, 0.08, 0.36, -0.03, kopf); }
    if (id === 'schnitt' || id === 'upload') { const b = mesh(new T.TorusGeometry(0.34, 0.03, 8, 24, Math.PI), DUNKEL, 0, 0.02, 0, kopf); b.castShadow = false; for (const x of [-0.33, 0.33]) rohr(0.11, 0.11, 0.09, id === 'upload' ? KORALLE : DUNKEL, x, 0, 0, kopf).rotation.z = Math.PI / 2; }
    if (id === 'plan') { rohr(0.33, 0.34, 0.14, KORALLE, 0, 0.2, -0.02, kopf); box(0.42, 0.04, 0.26, KORALLE, 0, 0.15, 0.34, kopf); }
    const arme = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * 0.32, 1.16, 0); koerper.add(a); mesh(new T.CapsuleGeometry(0.075, 0.3, 5, 12), hemd, 0, -0.2, 0, a); kugel(0.085, haut, 0, -0.43, 0, a); return a; });
    const tasse = rohr(0.07, 0.055, 0.12, WEISS, 0, -0.47, 0.1, arme[1]);
    const ruf = new T.Group(); ruf.position.y = 2.45; g.add(ruf); const rot = new T.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 0.7 }); rohr(0.1, 0.05, 0.36, rot, 0, 0.12, 0, ruf); kugel(0.07, rot, 0, -0.16, 0, ruf); ruf.visible = false;
    const ring = mesh(new T.TorusGeometry(0.5, 0.045, 8, 40), new T.MeshBasicMaterial({ color: 0xffffff }), 0, 0.1, 0, g); ring.rotation.x = Math.PI / 2; ring.castShadow = false; ring.visible = false;
    const [x, z, blick] = p.pause; g.position.set(x, 0.04, z); g.rotation.y = blick;
    g.traverse(o => { if (o.isMesh) { o.userData.id = id; treffer.push(o); } });
    figuren[id] = { g, koerper, beine, kopf, arme, tasse, ruf, ring, nr, zustand: 'pause', ziel: 'pause', ort: 'pause', weg: [], sitzt: 0 };
  });
  for (const id of FOLGE) plaetze[id].g.traverse(o => { if (o.isMesh) { o.userData.id = id; treffer.push(o); } });

  // Paket wandert mit der Arbeit
  const paket = new T.Group(); szene.add(paket); box(0.4, 0.26, 0.32, 0xffb400, 0, 0, 0, paket, 0.04); box(0.42, 0.27, 0.07, KORALLE, 0, 0, 0, paket, 0.02); paket.visible = false;
  let flug = null;

  function ortVon(id, ort) { const p = PLATZ[id]; return ort === 'tisch' ? new T.Vector3(p.x, 0.04, p.z - 0.95) : new T.Vector3(p.pause[0], 0.04, p.pause[1]); }
  function schicke(id, ort) {
    const f = figuren[id]; if (f.ziel === ort) return; f.ziel = ort;
    const p = PLATZ[id], seite = p.x - 1.5, y = 0.04, v = (x, z) => new T.Vector3(x, y, z), ziel = ortVon(id, ort);
    // immer über den Gang, nie durch Möbel
    const weg = ort === 'tisch' ? [v(f.g.position.x, GANG), v(seite, GANG), v(seite, p.z - 0.95), ziel] : [v(seite, p.z - 0.95), v(seite, GANG), v(ziel.x, GANG), ziel];
    if (ruhig) { f.g.position.copy(ziel); f.ort = ort; f.weg = []; f.g.rotation.y = ort === 'tisch' ? 0 : p.pause[2]; } else { f.ort = 'weg'; f.weg = weg; }
  }
  let dunkel = false, aktiv = null;
  function setze(stand) {
    let neu = null;
    for (const id of FOLGE) {
      const z = stand.rollen[id].zustand, f = figuren[id]; f.zustand = z;
      schicke(id, z === 'pause' ? 'pause' : 'tisch');
      f.ruf.visible = z === 'problem'; const an = z === 'arbeitet' || z === 'problem';
      plaetze[id].licht.emissiveIntensity = an ? 2.5 : 0; plaetze[id].lampe.intensity = an ? (dunkel ? 14 : 5) : 0;
      for (const [m, s] of plaetze[id].extra) m.emissiveIntensity = an ? s : dunkel ? 0.25 : 0.1;
      if (['arbeitet', 'problem', 'stumm'].includes(z)) neu = id;
    }
    if (neu !== aktiv) {
      if (neu && aktiv && !ruhig) flug = { von: plaetze[aktiv].paket.clone(), nach: plaetze[neu].paket, t: 0 };
      else if (neu) paket.position.copy(plaetze[neu].paket);
      paket.visible = !!neu; aktiv = neu;
    }
    dreckig = true;
  }
  let letzterStand = null;
  function thema(nacht) {
    dunkel = nacht; himmel.intensity = nacht ? 0.65 : 1.7; himmel.color.set(nacht ? 0x9db8ff : 0xffffff); sonne.intensity = nacht ? 0.9 : 3; sonne.color.set(nacht ? 0xa9c1ff : 0xfff1d6);
    glas.emissive.set(nacht ? 0x1c3a66 : 0x9fdcff); glas.color.set(nacht ? 0x27466e : 0xbfe9ff); if (letzterStand) setze(letzterStand); dreckig = true;
  }

  // ---- Kamera
  const mitte = new T.Vector3(-0.2, 0.7, 0), start = new T.Vector3();
  function groesse() {
    const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, b < 700 ? 1.75 : 2)); renderer.setSize(b, h, false);
    kamera.aspect = b / h; const halb = T.MathUtils.degToRad(14), breite = Math.atan(Math.tan(halb) * kamera.aspect);
    const hoch = kamera.aspect < 1.05, d = Math.max((hoch ? 9.4 : 10.4) / Math.tan(breite), 7.4 / Math.tan(halb)) + 1.5;
    start.set(hoch ? 0.3 : 0.36, hoch ? 1.35 : 0.82, 1).normalize().multiplyScalar(d).add(mitte); steuer.minDistance = d * 0.42; steuer.maxDistance = d * 1.15; kamera.setViewOffset(b, h, 0, -h * (hoch ? 0.06 : 0.055), b, h); zurueck();
  }
  function zurueck() { kamera.position.copy(start); steuer.target.copy(mitte); steuer.update(); dreckig = true; }
  let dreckig = true, schilderRuf = null;
  steuer.addEventListener('change', () => { dreckig = true; });
  new ResizeObserver(groesse).observe(canvas);

  // Antippen, aber nicht nach dem Drehen
  let ab = null; const strahl = new T.Raycaster();
  canvas.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 8) return;
    const r = canvas.getBoundingClientRect(); strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kamera);
    const t = strahl.intersectObjects(treffer, false)[0]; if (t) beiWahl(t.object.userData.id);
  });
  function waehle(id) { for (const k of FOLGE) figuren[k].ring.visible = k === id; dreckig = true; }

  function bewege(f, id, dt, t) {
    const g = f.g; let geht = false;
    if (f.weg.length) {
      geht = true; const z = f.weg[0], d = z.clone().sub(g.position), l = d.length(), s = 2.6 * dt;
      if (l <= s) { g.position.copy(z); f.weg.shift(); if (!f.weg.length) f.ort = f.ziel; } else { g.position.addScaledVector(d, s / l); dreh(g, Math.atan2(d.x, d.z), dt * 10); }
    } else dreh(g, f.ort === 'tisch' ? 0 : PLATZ[id].pause[2], dt * 6);
    const amTisch = f.ort === 'tisch', sitzt = amTisch && f.zustand !== 'problem', k = ruhig ? 1 : Math.min(1, dt * 8), ph = t + f.nr * 1.7;
    const lerp = (o, a, z) => { o[a] += (z - o[a]) * k; };
    lerp(f, 'sitzt', sitzt ? 1 : 0); f.koerper.position.y = f.sitzt * 0.08 + (geht ? Math.abs(Math.sin(t * 9)) * 0.05 : ruhig ? 0 : Math.sin(ph * 1.8) * 0.012);
    f.beine.forEach((b, i) => lerp(b.rotation, 'x', geht ? Math.sin(t * 9 + i * Math.PI) * 0.7 : f.sitzt * -1.35));
    const w = ruhig ? 0 : 1, tippt = amTisch && f.zustand === 'arbeitet';
    const ziel = geht ? [Math.sin(t * 9 + Math.PI) * 0.6, Math.sin(t * 9) * 0.6] : f.zustand === 'problem' && amTisch ? [-0.2, -2.9 + Math.sin(t * 6) * 0.2 * w]
      : tippt ? [-1.05 + Math.sin(t * 13) * 0.13 * w, -1.05 + Math.cos(t * 12) * 0.13 * w] : amTisch ? [-0.75, -0.75] : [0.05, -1.45 + Math.max(0, Math.sin(ph * 0.7)) * -0.55 * w];
    f.arme.forEach((a, i) => { lerp(a.rotation, 'x', ziel[i]); lerp(a.rotation, 'z', (i ? 1 : -1) * (tippt ? -0.22 : 0.12)); });
    f.tasse.visible = f.ort === 'pause'; lerp(f.kopf.rotation, 'x', tippt ? 0.2 : f.zustand === 'stumm' && amTisch ? 0.45 : 0); lerp(f.kopf.rotation, 'y', geht || tippt ? 0 : Math.sin(ph * 0.5) * 0.4 * w);
    if (f.ruf.visible && w) f.ruf.position.y = 2.45 + Math.sin(t * 5) * 0.08;
  }
  function dreh(g, ziel, k) { const d = Math.atan2(Math.sin(ziel - g.rotation.y), Math.cos(ziel - g.rotation.y)); g.rotation.y += d * Math.min(1, k); }

  const v = new T.Vector3(); let vor = 0;
  renderer.setAnimationLoop(ms => {
    if (document.hidden || ms - vor < 30) return;                 // ca. 30 Bilder pro Sekunde schonen den Akku
    const dt = Math.min(0.1, (ms - vor) / 1000); vor = ms; steuer.update();
    if (ruhig && !dreckig) return; dreckig = false;
    for (const id of FOLGE) bewege(figuren[id], id, dt, ms / 1000);
    if (flug) { flug.t = Math.min(1, flug.t + dt * 0.8); paket.position.lerpVectors(flug.von, flug.nach, flug.t); paket.position.y += Math.sin(flug.t * Math.PI) * 1.5; if (flug.t === 1) flug = null; }
    renderer.render(szene, kamera);
    if (schilderRuf) for (const id of FOLGE) { const p = PLATZ[id]; v.set(p.x, 0.62, p.z + 0.5).project(kamera); schilderRuf(id, (v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight); }
  });
  groesse();
  return { setze: s => { letzterStand = s; setze(s); }, waehle, zurueck, thema, schilder: cb => { schilderRuf = cb; dreckig = true; } };
}
