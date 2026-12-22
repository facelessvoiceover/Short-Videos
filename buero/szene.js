// 3D-Szene: kennt nur Rollen und ihre Zustände (pause, arbeitet, fertig, problem, stumm), keine Daten.
import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { Kit, FARBE as F, MATERIAL } from './bauteile.js';
import { baueFigur, pose } from './figuren.js';
import { baueLoft, PLATZ, FOLGE } from './loft.js';
import { weg, sitzplatz, pausenplatz } from './wege.js';

const AKTIV = ['arbeitet', 'problem', 'stumm'], TEMPO = 2.9;

export function erstelleSzene(canvas, { beiWahl, ruhig = false }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(28, 1, 1, 160);
  const pm = new T.PMREMGenerator(renderer), raum = new RoomEnvironment(); szene.environment = pm.fromScene(raum, 0.04).texture; raum.dispose(); pm.dispose();
  const steuer = new OrbitControls(kamera, canvas);
  Object.assign(steuer, { enableDamping: !ruhig, minPolarAngle: 0.35, maxPolarAngle: 1.42, minAzimuthAngle: -0.7, maxAzimuthAngle: 0.9, zoomSpeed: 0.7 });
  const himmel = new T.HemisphereLight(0xffffff, 0xb08a60, 1), sonne = new T.DirectionalLight(0xffffff, 1);
  sonne.position.set(-13, 21, 17); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(Math.min(innerWidth, 1200) < 700 ? 2048 : 4096); sonne.shadow.bias = -0.0005; sonne.shadow.normalBias = 0.035;
  Object.assign(sonne.shadow.camera, { left: -19, right: 19, top: 15, bottom: -14, near: 2, far: 60 });
  const lampe = new T.PointLight(0xffc27a, 0, 7, 1.5), warm = [[-7.5, 3, 7], [9, 3.2, 6], [-8, 2.1, 1.5], [0, 2.1, 1.5], [9, 2.1, 1.5], [-8, 5.6, -5.5], [5, 5.6, -5.5]].map(p => { const l = new T.PointLight(0xffb868, 0, 13, 1.4); l.position.set(...p); return l; });
  szene.add(himmel, sonne, lampe, ...warm);
  const loft = baueLoft(szene), treffer = [], figuren = {};
  const unsichtbar = new T.MeshBasicMaterial();
  FOLGE.forEach((id, nr) => {
    const f = baueFigur(id), p = PLATZ[id]; szene.add(f.g); f.g.position.set(...pausenplatz(p)); f.g.rotation.y = p.pause.blick;
    f.g.traverse(o => { if (o.isMesh) { o.userData.id = id; treffer.push(o); } });
    const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.025, 8, 48), new T.MeshBasicMaterial({ color: F.messing })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.09; ring.visible = false; f.g.add(ring);
    const feld = new T.Mesh(new T.BoxGeometry(2.4, 1.3, 2.2), unsichtbar); feld.position.set(p.x, p.y + 0.65, p.z - 0.3); feld.visible = false; feld.userData.id = id; szene.add(feld); treffer.push(feld);
    figuren[id] = { ...f, ring, nr, zustand: 'pause', ort: 'pause', ziel: 'pause', wunsch: 'pause', weg: [], gruss: 0 };
  });
  szene.updateMatrixWorld(true);

  // Paket wandert mit der Arbeit
  const paket = new T.Group(); szene.add(paket); paket.visible = false;
  new Kit().box(0.32, 0.2, 0.25, F.eicheHell, 0, 0, 0).box(0.33, 0.205, 0.05, F.ofen, 0, 0, 0).an(paket);
  const ablage = id => new T.Vector3(PLATZ[id].x - 0.5, PLATZ[id].y + 0.92, PLATZ[id].z + 0.28);
  let flug = null, aktiv = null, wahl = null, stand = null, licht = null, dreckig = true, schilderRuf = null;

  function losgehen(f, id) {
    if (f.weg.length || f.ziel === f.wunsch) return;             // begonnene Wege zuerst zu Ende gehen
    f.ziel = f.wunsch; const p = PLATZ[id];
    if (ruhig) { f.g.position.set(...(f.ziel === 'tisch' ? sitzplatz(p) : pausenplatz(p))); f.g.rotation.y = f.ziel === 'tisch' ? 0 : p.pause.blick; f.ort = f.ziel; return; }
    f.ort = 'weg'; f.weg = weg(p, f.ziel).map(q => new T.Vector3(...q));
  }
  function wenden() {
    if (!stand) return; let neu = null;
    for (const id of FOLGE) {
      const z = stand.rollen[id]?.zustand || 'pause', f = figuren[id], an = z === 'arbeitet' || z === 'problem'; f.zustand = z;
      f.wunsch = z !== 'pause' || wahl === id ? 'tisch' : 'pause'; losgehen(f, id);
      f.ruf.visible = z === 'problem'; loft.lampen[id].emissiveIntensity = an ? 3 : licht?.nacht ? 1.1 : 0.12;
      for (const [m, s] of loft.extra[id] || []) m.emissiveIntensity = an ? s : m.emissiveMap ? s * 0.35 : 0.12;
      if (AKTIV.includes(z)) neu = id;
    }
    lampe.intensity = neu ? (licht?.nacht ? 16 : 7) : 0; if (neu) lampe.position.set(PLATZ[neu].x - 0.5, PLATZ[neu].y + 1.7, PLATZ[neu].z + 0.2);
    if (neu !== aktiv) {
      if (neu && aktiv && !ruhig) flug = { von: paket.position.clone(), nach: ablage(neu), t: 0 }; else if (neu) { flug = null; paket.position.copy(ablage(neu)); }
      paket.visible = !!neu; const vorher = aktiv; aktiv = neu; if (hoch && neu && !wahl && vorher !== neu) fahre(ueberblick());
    }
    dreckig = true;
  }
  function tageslicht(l) {
    if (licht === l) return; licht = l;
    himmel.color.set(l.hemi); himmel.intensity = l.hell; sonne.color.set(l.sonne); sonne.intensity = l.kraft; szene.environmentIntensity = l.umgebung;
    MATERIAL.lampe.emissiveIntensity = l.lampe; for (const w of warm) w.intensity = l.nacht ? 13 : l.lampe > 1 ? 6 : 0; loft.aussicht(l); wenden(); dreckig = true;
  }

  // ---- Kamera: Überblick oder Raum
  const HALB = T.MathUtils.degToRad(14); let hoch = false, fahrt = null;
  function blick(mitte, richtung, breite, hoehe) { const tb = Math.tan(HALB) * kamera.aspect, d = Math.max(breite / 2 / tb, hoehe / 2 / Math.tan(HALB)); return { mitte, ort: richtung.normalize().multiplyScalar(d).add(mitte), d }; }
  function ueberblick() {
    if (!hoch) return blick(new T.Vector3(-0.3, 2.0, -0.6), new T.Vector3(0.1, 0.5, 1), 36.5, 17);
    const p = aktiv ? PLATZ[aktiv] : null;                         // Handy: Ausschnitt beim aktiven Raum, wischen für den Rest
    return blick(new T.Vector3(p ? T.MathUtils.clamp(p.x, -9.5, 9.5) : -6, 2.4, -0.5), new T.Vector3(0.12, 0.5, 1), 11.5, 13);
  }
  const zimmer = id => { const p = PLATZ[id]; return blick(new T.Vector3(p.x + 0.1, p.y + 1.15, p.z - 0.6), new T.Vector3(0.24, p.oben ? 0.26 : 0.36, 1), 4.9, 3.5); };
  function fahre(z) {
    steuer.minDistance = 5; steuer.maxDistance = Math.max(70, z.d * 1.1);
    if (ruhig) { kamera.position.copy(z.ort); steuer.target.copy(z.mitte); steuer.update(); fahrt = null; } else fahrt = { von: kamera.position.clone(), vonM: steuer.target.clone(), ...z, t: 0 };
    dreckig = true;
  }
  let schonGross = '';
  function groesse() {
    const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, b < 700 ? 1.75 : 2)); renderer.setSize(b, h, false); kamera.aspect = b / h; hoch = kamera.aspect < 0.95;
    steuer.touches.ONE = hoch ? T.TOUCH.PAN : T.TOUCH.ROTATE; steuer.touches.TWO = hoch ? T.TOUCH.DOLLY_ROTATE : T.TOUCH.DOLLY_PAN;
    kamera.setViewOffset(b, h, 0, -h * 0.05, b, h); dreckig = true;
    if (schonGross === `${b}x${h}`) return; const z = wahl ? zimmer(wahl) : ueberblick();
    if (!schonGross) { kamera.position.copy(z.ort); steuer.target.copy(z.mitte); steuer.maxDistance = 90; steuer.minDistance = 5; steuer.update(); } else fahre(z); schonGross = `${b}x${h}`;
  }
  const kl = new T.Vector3();
  steuer.addEventListener('start', () => { fahrt = null; });
  steuer.addEventListener('change', () => {
    const m = steuer.target; kl.copy(m); m.set(T.MathUtils.clamp(m.x, -13, 13), T.MathUtils.clamp(m.y, 0.6, 4.6), T.MathUtils.clamp(m.z, -7, 6)); kamera.position.add(m).sub(kl); dreckig = true;
  });
  new ResizeObserver(groesse).observe(canvas);

  // Antippen, aber nicht nach dem Drehen
  let ab = null; const strahl = new T.Raycaster();
  canvas.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 8) return;
    const r = canvas.getBoundingClientRect(); strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kamera);
    const t = strahl.intersectObjects(treffer, false)[0]; if (t) beiWahl(t.object.userData.id);
  });
  function waehle(id) {
    const alt = wahl; wahl = id; for (const k of FOLGE) figuren[k].ring.visible = k === id;
    if (id && id !== alt) { figuren[id].gruss = 2.6; fahre(zimmer(id)); } else if (!id && alt) fahre(ueberblick()); wenden(); dreckig = true;
  }

  const dreh = (g, ziel, k) => { const d = Math.atan2(Math.sin(ziel - g.rotation.y), Math.cos(ziel - g.rotation.y)); g.rotation.y += d * Math.min(1, k); };
  const d = new T.Vector3();
  function bewege(f, id, dt, t) {
    const g = f.g, p = PLATZ[id]; let strecke = TEMPO * dt; const geht = f.weg.length > 0;
    while (f.weg.length && strecke > 0) {
      const z = f.weg[0], l = d.copy(z).sub(g.position).length();
      if (l <= strecke) { g.position.copy(z); f.weg.shift(); strecke -= l; if (!f.weg.length) f.ort = f.ziel; } else { g.position.addScaledVector(d, strecke / l); dreh(g, Math.atan2(d.x, d.z), dt * 10); strecke = 0; }
    }
    if (!geht) { losgehen(f, id); dreh(g, f.ort === 'tisch' ? 0 : p.pause.blick, dt * 6); }
    const tisch = f.ort === 'tisch', winkt = tisch && (['problem', 'wartet'].includes(f.zustand) || (f.gruss > 0 && f.zustand !== 'arbeitet')); if (winkt) f.gruss -= dt;
    pose(f, geht ? { geht: 1 } : tisch ? { sitzt: !['problem', 'wartet'].includes(f.zustand), amTisch: 1, tippt: f.zustand === 'arbeitet', winkt, traurig: f.zustand === 'stumm' } : { sitzt: p.pause.sitzt, tasse: 1 }, t, dt, ruhig);
  }

  const v = new T.Vector3(), weich = x => x * x * (3 - 2 * x); let vor = 0;
  renderer.setAnimationLoop(ms => {
    if (document.hidden || ms - vor < 30) return;                 // ca. 30 Bilder pro Sekunde schonen den Akku
    const dt = Math.min(0.1, (ms - vor) / 1000); vor = ms;
    if (fahrt) { fahrt.t = Math.min(1, fahrt.t + dt / 1.3); const k = weich(fahrt.t); kamera.position.lerpVectors(fahrt.von, fahrt.ort, k); steuer.target.lerpVectors(fahrt.vonM, fahrt.mitte, k); if (fahrt.t === 1) fahrt = null; }
    steuer.update(); if (ruhig && !dreckig) return; dreckig = false;
    for (const id of FOLGE) bewege(figuren[id], id, dt, ms / 1000);
    if (flug) { flug.t = Math.min(1, flug.t + dt * 0.7); paket.position.lerpVectors(flug.von, flug.nach, weich(flug.t)); paket.position.y += Math.sin(flug.t * Math.PI) * 1.8; if (flug.t === 1) flug = null; }
    renderer.render(szene, kamera);
    if (schilderRuf) for (const id of FOLGE) { const p = PLATZ[id]; v.set(p.x, p.y + (p.oben ? 0.3 : 0.35), p.z + 0.75).project(kamera); schilderRuf(id, (v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight, v.z < 1); }
  });
  groesse();
  return { setze: s => { stand = s; wenden(); }, waehle, zurueck: () => fahre(ueberblick()), tageslicht, schilder: cb => { schilderRuf = cb; dreckig = true; }, zahlen: () => renderer.info.render };
}
