// 3D-Szene der Villa: kennt nur Rollen und ihre Zustände, keine Daten. Haus: villa.js, Figuren: figuren.js, Ablauf: leben.js.
import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { Kit, FARBE as F, MATERIAL } from './bauteile.js';
import { baueFigur, pose, baueKatze, poseKatze } from './figuren.js';
import { RAUM, AGENTEN, ORT, OG, TIEF, welt, wegAb, raumBei, hoehe } from './grundriss.js';
import { erstelleLeben, partner } from './leben.js';
import { fahrt as plane } from './kamera.js';
import { baueVilla } from './villa.js';
import { richteEin } from './zimmer.js';
import { baueGarten } from './garten.js';
import { stimmung } from './wetter.js';

const TEMPO = 1.75, MITTE = new T.Vector3(0, 1.4, -1);
export function erstelleSzene(canvas, { beiWahl, beiWisch, ruhig = false, datum = () => new Date() }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true;
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(28, 1, 0.5, 220);
  const pm = new T.PMREMGenerator(renderer), raum = new RoomEnvironment(); szene.environment = pm.fromScene(raum, 0.04).texture; raum.dispose(); pm.dispose();
  const steuer = new OrbitControls(kamera, canvas); Object.assign(steuer, { enableDamping: !ruhig, minPolarAngle: 0.25, maxPolarAngle: 1.36, zoomSpeed: 0.7, rotateSpeed: 0.75 });
  const himmel = new T.HemisphereLight(0xffffff, 0xb08a60, 1), sonne = new T.DirectionalLight(0xffffff, 1), klein = Math.min(innerWidth, 1200) < 700;
  sonne.position.set(-17, 30, 24); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(klein ? 2048 : 4096); sonne.shadow.bias = -0.0005; sonne.shadow.normalBias = 0.04; Object.assign(sonne.shadow.camera, { left: -28, right: 28, top: 22, bottom: -22, near: 2, far: 80 });
  const lampe = new T.PointLight(0xffc27a, 0, 7, 1.5), warm = [[-8.4, 2.6, -7.4], [0, 2.6, -7.6], [8.4, 2.6, -7.4], [-8.6, 2.6, 0.8], [8.8, 2.6, 0.8], [-5.5, OG + 2.5, -7.4], [5.5, OG + 2.5, -7.4], [0, 3.2, 1]].map(p => { const l = new T.PointLight(0xffb868, 0, 11, 1.5); l.position.set(...p); return l; });
  szene.add(himmel, sonne, lampe, ...warm);

  const st = stimmung(datum()), haus = baueVilla(szene, st), innen = richteEin(haus, st), garten = baueGarten(szene, st); haus.k.an(haus.eg); haus.o.an(haus.og);
  const leben = erstelleLeben(), treffer = [], figuren = {}, unsichtbar = new T.MeshBasicMaterial();
  const vonPlatz = n => new T.Vector3(...ORT[n]);
  AGENTEN.forEach((id, nr) => {
    const f = baueFigur(id); f.nr = nr; szene.add(f.g); const feld = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2, 8), unsichtbar); feld.position.y = 1; feld.visible = false; feld.userData.id = id; f.g.add(feld); treffer.push(feld);
    const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.025, 8, 48), new T.MeshBasicMaterial({ color: F.messing })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; ring.visible = false; f.g.add(ring);
    figuren[id] = Object.assign(f, { ring, letzter: null, naechster: null, weg: [], ziel: null, art: 'da', gruss: 0 });
  });
  for (const id of Object.keys(RAUM)) { const r = RAUM[id], o = new T.Mesh(new T.BoxGeometry(r.w - 0.2, 2.4, TIEF - 0.2), unsichtbar); o.position.set(r.x, hoehe(r.e) + 1.2, r.z); o.rotation.y = r.d; o.visible = false; o.userData.id = id; szene.add(o); treffer.push(o); }
  const katze = baueKatze(); szene.add(katze.g); Object.assign(katze, { letzter: 'z:kissen', weg: [], ziel: 'z:kissen' }); katze.g.position.copy(vonPlatz('z:kissen'));
  // Schatten der Galerie hängen an den Figuren im Obergeschoss, darum gehören sie beim Ausblenden dazu
  const mappe = new T.Group(); szene.add(mappe); mappe.visible = false; new Kit().box(0.34, 0.03, 0.25, F.ofen, 0, 0, 0, { k: 0.008 }).box(0.32, 0.022, 0.235, F.creme, 0, 0.01, 0.002, { k: 0.004 }).box(0.345, 0.008, 0.25, F.ofen, 0, 0.025, 0, { k: 0.003 }).box(0.1, 0.004, 0.06, F.creme, 0, 0.031, 0.02).an(mappe);
  let wahl = null, stand = null, licht = null, dreckig = true, schilderRuf = null, ogDa = true, letzteFolge = null, flug = null, mappeBei = null, schlecht = false, zuletzt = 0, naechste = null;

  // ---- Wer geht wohin
  function schicke(f, ziel, sofort) {
    if (f.ziel === ziel && !sofort) return; f.ziel = ziel;
    if (sofort || !f.letzter) { f.letzter = ziel; f.naechster = null; f.weg = []; f.g.position.copy(vonPlatz(ziel)); return; }
    f.weg = wegAb(f.g.position.toArray(), f.letzter, f.naechster, ziel); f.naechster = f.weg[0] || null;
  }
  const mappenort = id => { const r = RAUM[id]; return new T.Vector3(...welt(id, r.m[0], r.m[2], r.m[1])); };
  function denke(sofort) {
    if (!stand) return; const jetzt = Date.now(), p = leben.schritt(jetzt, stand.rollen, { wahl, schlechtesWetter: schlecht || st.jahreszeit === 'winter', ruhig }), besetzt = AGENTEN.map(id => p.ziele[id].ort).filter(o => o[0] === 'p').map(o => o.slice(2));
    for (const id of AGENTEN) { const z = p.ziele[id], f = figuren[id]; f.art = z.art; f.platz = z.platz || null; f.freund = z.platz ? partner(z.ort.slice(2), besetzt) : null; schicke(f, z.ort, sofort || ruhig); f.ruf.visible = stand.rollen[id]?.zustand === 'problem'; }
    schicke(katze, p.katze, sofort || ruhig);
    const m = p.mappe; if (m.traeger) mappe.visible = false; else if (m.bei && RAUM[m.bei].m) { const o = mappenort(m.bei); if (mappeBei !== m.bei || !mappe.visible) { mappe.rotation.y = RAUM[m.bei].d; if (!flug) mappe.position.copy(o); } mappe.visible = true; } else mappe.visible = false; mappeBei = m.bei; return p;
  }
  function wenden() {
    if (!stand) return; const p = denke(false);
    for (const id of AGENTEN) { const z = stand.rollen[id]?.zustand, an = z === 'arbeitet' || z === 'problem'; innen.lampen[id].emissiveIntensity = an ? 3 : licht?.nacht ? 1.3 : 0.12; for (const [m, s] of innen.extra[id] || []) m.emissiveIntensity = an ? s : m.emissiveMap ? s * 0.35 : 0.12; }
    innen.lampen.chef.emissiveIntensity = licht?.nacht ? 1.3 : 0.12; lampe.intensity = p.aktiv ? (licht?.nacht ? 14 : 6) : 0; if (p.aktiv) { const [x, y, z] = ORT[`a:${p.aktiv}`]; lampe.position.set(x, y + 2.1, z + 0.3); }
    dreckig = true;
  }
  function tageslicht(l) {
    const s = stimmung(datum()); schlecht = s.wetter !== 'klar'; const trueb = schlecht ? (s.wetter === 'sturm' ? 0.45 : 0.65) : 1; garten.stelle(s.wetter); if (haus.uhr(datum(), naechste)) dreckig = true;
    if (licht === l && tageslicht.t === trueb) return s; licht = l; tageslicht.t = trueb;
    himmel.color.set(l.hemi); himmel.intensity = l.hell * (0.7 + 0.3 * trueb); sonne.color.set(l.sonne); sonne.intensity = l.kraft * trueb; szene.environmentIntensity = l.umgebung; MATERIAL.lampe.emissiveIntensity = l.lampe; for (const w of warm) w.intensity = l.nacht ? 15 : l.lampe > 1 ? 8 : 0; haus.tafel.material.emissiveIntensity = l.nacht ? 0.75 : 0.12; wenden(); schattenNeu = true; dreckig = true; return s;
  }

  // ---- Kamera
  const HALB = T.MathUtils.degToRad(14); let hoch = false, fahrt = null, schattenNeu = true, og = 1;
  function blick(mitte, richtung, breite, hoeheB) { const tb = Math.tan(HALB) * kamera.aspect, d = Math.max(breite / 2 / tb, hoeheB / 2 / Math.tan(HALB)); return { mitte, ort: richtung.normalize().multiplyScalar(d).add(mitte), d }; }
  const ueberblick = () => blick(new T.Vector3(0, hoch ? 1.0 : 1.6, hoch ? 1 : 0.2), new T.Vector3(0.12, hoch ? 0.72 : 0.6, 1), hoch ? 25.5 : 33, hoch ? 20 : 22);
  const zimmer = id => { const r = RAUM[id], v = new T.Vector3(id === 'salon' ? 0 : 0.32, 0.62, 1).applyAxisAngle(new T.Vector3(0, 1, 0), r.d); return blick(new T.Vector3(r.x, hoehe(r.e) + 0.95, r.z).add(new T.Vector3(0, 0, -0.2).applyAxisAngle(new T.Vector3(0, 1, 0), r.d)), v, Math.min(r.w + 0.5, hoch ? 5.2 : 9), 4.5); };
  function fahre(z) {
    steuer.minDistance = 4; steuer.maxDistance = Math.max(85, z.d * 1.15); steuer.enabled = true;
    if (ruhig) { kamera.position.copy(z.ort); steuer.target.copy(z.mitte); steuer.update(); fahrt = null; } else fahrt = { f: plane({ ort: kamera.position.toArray(), mitte: steuer.target.toArray() }, { ort: z.ort.toArray(), mitte: z.mitte.toArray() }), t: 0 };
    dreckig = true;
  }
  let schonGross = '', guete = 0;
  function groesse() {
    const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, [b < 700 ? 1.75 : 2, 1.25, 1, 0.8][guete])); renderer.setSize(b, h, false); kamera.aspect = b / h; hoch = kamera.aspect < 0.95; gesten();
    kamera.setViewOffset(b, h, 0, -h * 0.045, b, h); dreckig = true;
    if (schonGross === `${b}x${h}`) return; const z = wahl ? zimmer(wahl) : ueberblick();
    if (!schonGross) { kamera.position.copy(z.ort); steuer.target.copy(z.mitte); steuer.maxDistance = 120; steuer.minDistance = 4; steuer.update(); } else fahre(z); schonGross = `${b}x${h}`;
  }
  const kl = new T.Vector3();
  const halt = () => { fahrt = null; }; steuer.addEventListener('start', halt);
  steuer.addEventListener('change', () => { if (fahrt) return; const m = steuer.target; kl.copy(m); m.set(T.MathUtils.clamp(m.x, -18, 18), T.MathUtils.clamp(m.y, 0.4, 6), T.MathUtils.clamp(m.z, -11, 16)); kamera.position.add(m).sub(kl); dreckig = true; });
  new ResizeObserver(groesse).observe(canvas);

  // Antippen, nicht nach dem Drehen
  let ab = null, finger = 0, abZeit = 0; const strahl = new T.Raycaster();
  canvas.addEventListener('pointerdown', e => { finger++; abZeit = e.timeStamp; ab = finger === 1 ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointercancel', () => { finger = 0; ab = null; });
  addEventListener('pointerup', e => {
    finger = Math.max(0, finger - 1); if (e.target !== canvas || !ab) return; const dx = e.clientX - ab[0], dy = e.clientY - ab[1]; ab = null;
    if (hoch && wahl && Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy) && e.timeStamp - abZeit < 700) return beiWisch?.(dx < 0 ? 1 : -1);
    if (Math.hypot(dx, dy) > 8) return;
    const r = canvas.getBoundingClientRect(); strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kamera);
    const da = o => ogDa || (o.userData.e ?? RAUM[o.userData.id]?.e) !== 1, bild = strahl.intersectObjects(innen.galerie.filter(o => o.parent.visible), false)[0], alle = strahl.intersectObjects(treffer, false).filter(t => figurDa(t.object));
    const akte = !bild && strahl.intersectObjects(innen.akten.filter(o => o.parent.visible), false)[0];
    const t = alle.find(x => x.object.parent !== szene) || alle.find(x => da(x.object)); if (bild && (!t || wahl === 'salon')) beiWahl('salon', bild.object.userData.folge); else if (akte && (!t || wahl === 'salon')) beiWahl('salon', `#${akte.object.userData.ids?.[akte.instanceId] || ''}`); else if (t) beiWahl(t.object.userData.id);
  });
  const figurDa = o => o.parent === szene || o.parent.visible;
  const gesten = () => { steuer.touches.ONE = hoch && wahl ? null : T.TOUCH.ROTATE; steuer.touches.TWO = T.TOUCH.DOLLY_PAN; };   // im Zimmer wischt ein Finger ins nächste
  function waehle(id) {
    const alt = wahl; wahl = id; gesten(); for (const k of AGENTEN) figuren[k].ring.visible = k === id;
    if (id && id !== alt) { if (figuren[id]) figuren[id].gruss = 2.6; fahre(zimmer(id)); } else if (!id && alt) fahre(ueberblick()); wenden(); schattenNeu = true;
  }

  const dreh = (g, ziel, k) => { const d = Math.atan2(Math.sin(ziel - g.rotation.y), Math.cos(ziel - g.rotation.y)); g.rotation.y += d * k; };
  const d = new T.Vector3(), v = new T.Vector3();
  function laufe(f, tempo, dt) {
    let rest = tempo * dt; if (!f.weg.length) return false; const g = f.g;
    while (f.weg.length && rest > 0) { const z = ORT[f.weg[0]], l = d.set(...z).sub(g.position).length(); if (l <= rest) { g.position.set(...z); f.letzter = f.weg.shift(); f.naechster = f.weg[0] || null; rest -= l; f.schritt += l; } else { g.position.addScaledVector(d, rest / l); f.schritt += rest; dreh(g, Math.atan2(d.x, d.z), 1 - Math.exp(-9 * dt)); rest = 0; } }
    return true;
  }
  /** Wer dir im Chat antwortet, dreht den Kopf zu dir. */
  const zuDir = f => { if (!f.redet) return undefined; const w = Math.atan2(kamera.position.x - f.g.position.x, kamera.position.z - f.g.position.z) - f.g.rotation.y; return T.MathUtils.clamp(Math.atan2(Math.sin(w), Math.cos(w)), -1.1, 1.1); };
  function bewege(f, id, dt, t) {
    const g = f.g, geht = laufe(f, f.art === 'bringt' ? TEMPO * 1.15 : TEMPO, dt), r = RAUM[id], weich = ruhig ? 1 : 1 - Math.exp(-6 * dt);
    if (geht) { pose(f, { geht: 1, art: f.art === 'bringt' ? 'bringt' : 'geht' }, t, dt, ruhig); return; }
    if (f.art === 'bringt') { const nach = f.ziel.slice(2), rz = RAUM[nach]; dreh(g, rz.d + Math.PI, weich); pose(f, { art: 'bringt' }, t, dt, ruhig); f.gibt = (f.gibt || 0) + dt; if (f.gibt > 0.7) { f.gibt = 0; f.g.updateMatrixWorld(true); flug = { von: f.rumpf.localToWorld(new T.Vector3(0, 0.2, 0.36)), nach: mappenort(nach), t: 0 }; mappe.position.copy(flug.von); leben.abgegeben(); wenden(); } return; }
    const platz = f.platz; if (platz) { dreh(g, platz.b, weich); pose(f, { art: platz.art, allein: platz.art === 'reden' && !f.freund, sitzt: platz.sitzt, blick: f.redet ? zuDir(f) : f.freund && platz.sitzt ? (platz.p[0] + platz.p[2] * 1.3 < ORT[`p:${f.freund}`][0] + ORT[`p:${f.freund}`][2] * 1.3 ? 0.6 : -0.6) * (Math.abs(Math.sin(platz.b)) > 0.7 ? -1 : 1) : undefined }, t, dt, ruhig); return; }
    dreh(g, r.d + r.a[2], weich); const winkt = f.gruss > 0 && f.art !== 'arbeit'; if (f.gruss > 0) f.gruss -= dt; pose(f, { art: f.art, sitzt: r.a[3] && f.art !== 'ruft', winkt, blick: zuDir(f) }, t, dt, ruhig);
  }

  // ---- Mauern im Weg ausblenden, beim Blick in ein unteres Zimmer das ganze Obergeschoss
  function sicht(dt) {
    const nah = wahl ? RAUM[wahl] : null, zeigOg = !nah || !!nah.e, k = ruhig ? 1 : 1 - Math.exp(-8 * dt); let bewegt = false;
    if (zeigOg !== ogDa) { ogDa = zeigOg; haus.og.visible = haus.treppe.visible = ogDa; schattenNeu = bewegt = true; }
    for (const m of haus.mauern) {
      v.copy(kamera.position).sub(m.mitte); const [nx, nz] = m.dr ? [1, 0] : [0, 1], quer = (v.x * nx + v.z * nz) / Math.hypot(v.x, v.y * 0.4, v.z), s = Math.sign(quer);
      let weg = false; if (Math.abs(quer) > 0.2) for (const u of m.arkade ? [] : [-0.35, 0, 0.35]) { const a = m.dr ? 0 : u * m.lang, b = m.dr ? u * m.lang : 0; if (raumBei(m.mitte.x + a - nx * s * 0.7, m.mitte.z + b - nz * s * 0.7, m.e)) weg = true; }
      if (m.arkade && nah && !nah.e) { const t = m.dr ? [nah.x - m.mitte.x, v.x] : [nah.z - m.mitte.z, v.z]; weg = t[0] * t[1] < 0; }
      if (nah && !weg && !m.arkade) { const t = m.dr ? [nah.x - m.mitte.x, v.x] : [nah.z - m.mitte.z, v.z]; weg = t[0] * t[1] < 0 && Math.abs(m.dr ? nah.z - m.mitte.z : nah.x - m.mitte.x) < m.lang / 2 + 2.6; }
      const ziel = weg ? 0 : 1; if (m.ziel !== ziel) { m.ziel = ziel; } if (Math.abs(m.sicht - ziel) > 0.004) { m.sicht += (ziel - m.sicht) * k; if (Math.abs(m.sicht - ziel) <= 0.01) m.sicht = ziel; const da = m.sicht > 0.01; if (m.o.visible !== da || m.sicht === 1) schattenNeu = true; m.o.visible = da; m.mat.transparent = m.sicht < 1; m.mat.opacity = m.sicht; m.mat.depthWrite = m.sicht > 0.6; m.o.castShadow = m.sicht > 0.5; bewegt = true; }
    }
    for (const m of innen.waende) { const da = v.copy(kamera.position).sub(m.p).dot(m.n) / Math.hypot(v.x, v.y * 0.4, v.z) > -0.2; if (m.o.visible !== da) { m.o.visible = da; schattenNeu = bewegt = true; } }
    const kap = !(wahl && kamera.position.x > 11); if (garten.kapelle.visible !== kap) { garten.kapelle.visible = kap; schattenNeu = bewegt = true; }
    haus.giebel.visible = haus.tafel.visible = kamera.position.z > -10.4;
    return bewegt;
  }
  const oben = p => p.y > OG * 0.55;

  // ---- Bildschleife: jeder Bildschirmtakt ein Bild. Schwache Geräte zeigen weniger Details, nicht weniger Bilder
  let vor = 0, nr = 0, langsam = 0, gemessen = 0;
  function messe(dt) {
    if (ruhig || guete >= 3 || dt > 0.25) { langsam = gemessen = 0; return; } gemessen += dt; langsam++; if (gemessen < 2) return; const bps = langsam / gemessen; langsam = gemessen = 0;
    if (bps < 45) { guete++; if (guete === 2) { sonne.shadow.mapSize.setScalar(1024); sonne.shadow.map?.dispose(); sonne.shadow.map = null; schattenNeu = true; } if (guete === 3) garten.sparen(); groesse(); }
  }
  renderer.setAnimationLoop(ms => {
    if (document.hidden) return; const roh = (ms - vor) / 1000, dt = Math.min(0.1, roh), t = ms / 1000; vor = ms; nr++; messe(roh);
    const lange = Date.now() - zuletzt > 5000 && zuletzt; if (lange) denke(true); else if (nr % 30 === 0) denke(false); zuletzt = Date.now();   // nach langer Pause stehen alle sofort richtig
    if (fahrt) { fahrt.t = Math.min(1, fahrt.t + dt / 1.6); const p = fahrt.f(fahrt.t); kamera.position.set(...p.ort); steuer.target.set(...p.mitte); if (fahrt.t === 1) fahrt = null; dreckig = true; }
    steuer.dampingFactor = 1 - Math.exp(-7 * dt); steuer.update(); const mauer = sicht(dt); if (ruhig && !dreckig && !mauer && !schattenNeu) return; dreckig = false;
    for (const id of AGENTEN) { const f = figuren[id]; bewege(f, id, dt, t); f.g.visible = ogDa || !oben(f.g.position); }
    const kg = laufe(katze, 1.1, dt); poseKatze(katze, kg, !kg && katze.ziel !== 'z:brunnen', t, dt, ruhig); katze.g.visible = ogDa || !oben(katze.g.position);
    if (flug) { flug.t = Math.min(1, flug.t + dt * 2.2); mappe.position.lerpVectors(flug.von, flug.nach, flug.t); mappe.position.y += Math.sin(flug.t * Math.PI) * 0.12; if (flug.t === 1) flug = null; } const mz = mappe.visible && mappe.position.y > OG; if (mz && !ogDa) mappe.visible = false; else if (!mappe.visible && mappeBei && ogDa) mappe.visible = true;
    if (!ruhig) { haus.brunnen(t); innen.feuer(t); const blitz = garten.bewege(t, dt); if (licht) himmel.intensity = licht.hell * (0.7 + 0.3 * tageslicht.t) + blitz; }
    if (schattenNeu || !(nr % [2, 3, 6, 12][guete])) { renderer.shadowMap.needsUpdate = true; schattenNeu = false; } renderer.render(szene, kamera);
    if (schilderRuf) for (const id of Object.keys(RAUM)) { const r = RAUM[id]; v.set(r.x, hoehe(r.e) + (id === wahl ? 2.65 : 2.05), r.z).project(kamera); schilderRuf(id, (v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight, v.z < 1 && (ogDa || !r.e)); }
    if (schilderRuf) schilderRuf(null, 0, 0, false, dt);
  });
  groesse();
  return {
    setze(s) { const neu = !stand; stand = s; if (neu) denke(true); wenden(); const f = s.rollen.upload?.zustand === 'fertig' ? s.lauf : null; if (f && letzteFolge === '' && !ruhig) garten.laeute(); letzteFolge = f || ''; },
    waehle, redet: id => { for (const k of AGENTEN) figuren[k].redet = k === id; dreckig = true; }, zurueck: () => fahre(ueberblick()), tageslicht, schilder: cb => { schilderRuf = cb; dreckig = true; }, zahlen: () => renderer.info.render, offenes: n => { innen.offenes(n); dreckig = true; }, bilder: l => { innen.bilder(l); dreckig = true; }, archiv: l => { innen.archiv(l); dreckig = true; }, naechsteFolge: t => { naechste = t; if (haus.uhr(datum(), naechste)) dreckig = true; },
    pruefe: { figuren, kamera, haus, steuer, guete: () => guete, denke, katze },
  };
}
