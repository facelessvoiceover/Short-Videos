// 3D-Szene der Villa: kennt nur Rollen und ihre Zustände, keine Daten. Haus: villa.js, Figuren: figuren.js, Ablauf: leben.js.
import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { Kit, FARBE as F, MATERIAL } from './bauteile.js';
import { baueFigur, pose, baueKatze, poseKatze } from './figuren.js';
import { baueHimmel } from './laub.js';
import { RAUM, KAPELLE, AGENTEN, FREI, ORT, OG, TIEF, BZ, mass, welt, wegAb, raumBei, hoehe } from './grundriss.js';
import { erstelleLeben, partner } from './leben.js';
import { fahrt as plane } from './kamera.js';
import { baueVilla, lichte } from './villa.js';
import { richteEin } from './zimmer.js';
import { baueGarten } from './garten.js';
import { stimmung } from './wetter.js';
import { stufe } from './stufen.js';
import { sonnenlicht } from './sonne.js';
import { WASSER, ring as wellenring } from './wasser.js';
import { spiegelbild, spiegelglas } from './spiegel.js';
import { spaeter, arbeite, treibe, wartet, WARTE } from './spaeter.js';
import { stelleStufe, stufeFuer } from './koerper.js';
import { baueBuendel } from './buendel.js';
import { baueTeilchen } from './teilchen.js';
import { erstelleRundgang, tippt } from './rundgang.js';
import { inKapelle, wo as woZuFuss } from './begehen.js';
import { baueSport } from './sport.js';
import { FZ } from './dach.js';
import { imHaus as unterDach, FELD, RONDELL } from './schnee.js';
import { GOLF } from './platz.js';
import { tagNummer, tagesbilder, tagesvers } from './heute.js';

const TEMPO = 1.22;
/** Höhe der Arbeitsfläche, auf der die Hände liegen. */
const TISCH = { plan: 0.98, pruefung: 0.98, shop: 0.98, skript: 0.8, credits: 0.8, upload: 0.8, community: 0.8, schnitt: 0.86, studio: 0, shorts: 0, analyse: 0 };
/** Blick beim Eintreten: Kamera [x, y, z] und Blickpunkt [x, y, z], örtlich im Zimmer. */
const BLICK = {
  skript: [1.9, 1.75, 2.2, -0.5, 1.1, -0.5], studio: [1.0, 1.7, 2.3, -0.35, 1.2, -0.7], schnitt: [0.6, 1.75, 2.3, -0.5, 1.2, -0.7], pruefung: [-1.7, 1.8, 2.2, 0.3, 1.15, -0.6], credits: [-1.3, 1.75, 2.2, 0.25, 1.1, -0.6],
  shop: [1.2, 1.75, 2.3, -0.05, 1.2, -0.6], shorts: [-0.6, 1.7, 2.1, 0.4, 1.2, -0.6], plan: [1.7, 1.8, 2.2, -0.3, 1.15, -0.6], chef: [1.6, 1.8, 2.3, -0.1, 1.0, -0.6], analyse: [-2.3, 1.65, 0.7, 0.1, 1.2, -0.6],
  upload: [-1.5, 1.8, 2.2, 0.45, 1.1, -0.6], community: [1.2, 1.75, 2.2, -0.05, 1.1, -0.7], salon: [-1.7, 1.8, 2.4, 0.75, 1.05, -1.0], kueche: [-1.5, 1.8, 2.3, 0.25, 1.05, -0.5],
  kapelle: [0, 1.7, 3.0, 0, 1.55, -1.2], uhren: [-1.3, 1.75, 2.3, 0.25, 1.35, -1.0], ...Object.fromEntries(FREI.map(id => [id, [1.2, 1.75, 2.3, -0.15, 1.0, -1.0]])),
};
export function erstelleSzene(canvas, { beiWahl, beiWisch, beiVerlust = () => {}, beiZuFuss = {}, beiTat = () => {}, beiSpiel = () => {}, beiTon = () => {}, ruhig = false, datum = () => new Date() }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true;
  renderer.debug.checkShaderErrors = false;      // sonst wartet das erste Bild auf jedes Grafikprogramm einzeln
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(28, 1, 0.5, 260);
  const umgebung = () => { const pm = new T.PMREMGenerator(renderer), raum = new RoomEnvironment(); szene.environment = pm.fromScene(raum, 0.04).texture; raum.dispose(); pm.dispose(); }; umgebung();
  // Das Mausrad fährt weich statt in Stufen: Es setzt nur ein Ziel, die Bildschleife holt es ein. Darum vor OrbitControls angemeldet
  let zoomRest = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); e.stopImmediatePropagation(); if (gang?.an() || !steuer.enabled) return; fahrt = null; zoomRest = T.MathUtils.clamp(zoomRest + T.MathUtils.clamp(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160) * (e.ctrlKey ? 0.006 : 0.0016), -1.6, 1.6); }, { capture: true, passive: false });
  let gang = null; const steuer = new OrbitControls(kamera, canvas); Object.assign(steuer, { enableDamping: !ruhig, minPolarAngle: 0.25, maxPolarAngle: 1.36, zoomSpeed: 0.7, rotateSpeed: 0.75 }); canvas.tabIndex = -1; canvas.style.outline = 'none';
  const himmel = new T.HemisphereLight(0xffffff, 0xb08a60, 1), sonne = new T.DirectionalLight(0xffffff, 1), klein = Math.min(innerWidth, 1200) < 700;
  szene.add(sonne.target); const ZUR_SONNE = new T.Vector3(-17, 30, 24), HOCHX = new T.Vector3(0, 1, 0), lichtblick = new T.Matrix4(), lq = new T.Quaternion(); let feldlage = null, sonneFern = 42; sonne.castShadow = true; sonne.shadow.mapSize.setScalar(klein ? 2048 : 4096); sonne.shadow.bias = -0.0005; sonne.shadow.normalBias = 0.04; sonneAuf(0, 0, 0, 46, 36);
  /** Das Feld rückt nur in ganzen Schattenpunkten weiter, sonst flimmern die Ränder.
   *  Schattenfeld: über die ganze Villa oder eng um ein Zimmer, dann wird der Schatten schärfer. */
  function sonneAuf(x, y, z, b, h) { sonne.target.position.set(x, y, z); feldlage = [x, y, z, b, h]; const w = 1 + b * 1.35; sonneFern = Math.max(42, w); lichtblick.lookAt(ZUR_SONNE, sonne.target.position.set(0, 0, 0), HOCHX); lq.setFromRotationMatrix(lichtblick); const p = sonne.target.position.set(x, y, z).applyQuaternion(lq.invert()), n = sonne.shadow.mapSize.x; p.x = Math.round(p.x * n / (2 * b)) * 2 * b / n; p.y = Math.round(p.y * n / (2 * h)) * 2 * h / n; p.applyQuaternion(lq.invert());
    sonne.position.copy(ZUR_SONNE).setLength(sonneFern).add(p); Object.assign(sonne.shadow.camera, { left: -b, right: b, top: h, bottom: -h, near: 2, far: sonneFern * 2 }); sonne.shadow.camera.updateProjectionMatrix(); }
  const LICHT = [[-12.9, 2.8, -11.8], [0, 2.8, -11.8], [12.9, 2.8, -11.8], [-13.8, 2.7, 2], [13.8, 2.7, 2], [-7, OG + 2.7, -11.8], [7, OG + 2.7, -11.8], [0, 3.6, BZ]];
  const lampe = new T.PointLight(0xffc27a, 0, 7, 1.5), warm = LICHT.map(p => { const l = new T.PointLight(0xffcf98, 0, 13, 1.5); l.position.set(...p); return l; });
  // Der Leuchter wirft im geschlossenen Zimmer echte Schatten nach unten
  const leuchter = new T.SpotLight(0xffd9ab, 0, 9, 1.22, 0.55, 1.4); leuchter.castShadow = true; leuchter.shadow.mapSize.setScalar(klein ? 512 : 1024); leuchter.shadow.bias = -0.0012; leuchter.shadow.normalBias = 0.02; leuchter.shadow.camera.near = 0.15; leuchter.shadow.radius = 3; leuchter.shadow.autoUpdate = false; leuchter.shadow.needsUpdate = true;
  szene.matrixWorldAutoUpdate = false;           // einmal je Bild genügt, nicht noch einmal für jedes Spiegelbild
  szene.add(himmel, sonne, lampe, ...warm, leuchter, leuchter.target);

  const st = stimmung(datum()), haus = baueVilla(szene, st), innen = richteEin(haus, st), garten = baueGarten(szene, st); haus.k.an(haus.eg); haus.o.an(haus.og);
  for (const m of haus.mauern) m.o.material = MATERIAL.matt;      // den eigenen Werkstoff braucht eine Mauer nur, solange sie verblasst
  const firmament = baueHimmel(szene, st.jahreszeit === 'winter', st.jahreszeit === 'herbst');
  // ---- Natur: Spiegelbilder, Tropfen, Dampf, Spuren im Schnee
  const winter = st.jahreszeit === 'winter', teile = baueTeilchen(szene), bildWasser = spiegelbild(renderer), bildWand = spiegelbild(renderer), sport = baueSport(szene, { winter, herbst: st.jahreszeit === 'herbst', beiSpiel, beiTon, teile }), wandglas = spiegelglas(bildWand); WASSER.bild.value = bildWasser.bild; WASSER.M.value = bildWasser.M;
  const spiegel = innen.spiegelorte.map(s => { const o = new T.Mesh(new T.CircleGeometry(s.r, 48), wandglas); o.position.copy(s.p); o.lookAt(s.p.clone().add(s.n)); o.visible = false; szene.add(o); o.updateMatrixWorld(); return { ...s, o, kugel: new T.Sphere(s.p, s.r), ecken: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => o.localToWorld(new T.Vector3(x * s.r, y * s.r, 0))) }; });
  if (garten.schnee) for (const [ax, az, bx, bz] of [[-8.8, 13.6, -8.8, 15], [-8.8, 15, -8.4, 17.6], [6.4, 15.8, 8.6, 15.9], [8.6, 15.9, 8.8, 18.6]]) for (const h of [0, 1]) { const w = Math.atan2(bx - ax, bz - az) + h * Math.PI, l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 0.61); for (let i = 0; i < n; i++) { const u = (i + 0.4 + h * 0.3) / n, s = i % 2 ? 1 : -1, q = s * 0.075 + (h ? 0.16 : -0.14); garten.schnee.spur(ax + (bx - ax) * u + Math.cos(w) * q, az + (bz - az) * u - Math.sin(w) * q, w + s * 0.12, i % 2); } }
  const leben = erstelleLeben(), treffer = [], figuren = {}, unsichtbar = new T.MeshBasicMaterial();
  const vonPlatz = n => new T.Vector3(...ORT[n]);
  AGENTEN.forEach((id, nr) => {
    const f = baueFigur(id, spaeter); f.nr = nr; szene.add(f.g); const feld = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2, 8), unsichtbar); feld.position.y = 1; feld.visible = false; feld.userData.id = id; f.g.add(feld); treffer.push(feld);
    const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.025, 8, 48), new T.MeshBasicMaterial({ color: F.messing })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; ring.visible = false; f.g.add(ring);
    figuren[id] = Object.assign(f, { ring, letzter: null, naechster: null, weg: [], ziel: null, art: 'da', gruss: 0 });
  });
  for (const id of Object.keys(RAUM)) { const r = RAUM[id], o = new T.Mesh(new T.BoxGeometry(r.w - 0.2, 2.4, TIEF - 0.2), unsichtbar); o.position.set(r.x, hoehe(r.e) + 1.2, r.z); o.rotation.y = r.d; o.visible = false; o.userData.id = id; szene.add(o); treffer.push(o); }
  const katze = baueKatze(); szene.add(katze.g); Object.assign(katze, { letzter: 'z:kissen', weg: [], ziel: 'z:kissen' }); katze.g.position.copy(vonPlatz('z:kissen'));
  // Schatten der Galerie hängen an den Figuren im Obergeschoss, darum gehören sie beim Ausblenden dazu
  const mappe = new T.Group(); szene.add(mappe); mappe.visible = false; new Kit().box(0.34, 0.03, 0.25, F.ofen, 0, 0, 0, { k: 0.008 }).box(0.32, 0.022, 0.235, F.creme, 0, 0.01, 0.002, { k: 0.004 }).box(0.345, 0.008, 0.25, F.ofen, 0, 0.025, 0, { k: 0.003 }).box(0.1, 0.004, 0.06, F.creme, 0, 0.031, 0.02).an(mappe);
  let wahl = null, stand = null, licht = null, dreckig = true, schilderRuf = null, ogDa = true, letzteFolge = null, nahe = null, flug = null, mappeBei = null, schlecht = false, zuletzt = 0, naechste = null;

  // ---- Wer geht wohin
  function schicke(f, ziel, sofort) {
    if (f.ziel === ziel && !sofort) return; f.ziel = ziel;
    if (sofort || !f.letzter) { f.letzter = ziel; f.naechster = null; f.weg = []; f.g.position.copy(vonPlatz(ziel)); return; }
    f.weg = wegAb(f.g.position.toArray(), f.letzter, f.naechster, ziel); f.naechster = f.weg[0] || null;
  }
  const mappenort = id => { const r = RAUM[id]; return new T.Vector3(...welt(id, r.m[0], r.m[2], r.m[1])); };
  function denke(sofort) {
    if (!stand) return; const jetzt = Date.now(), p = leben.schritt(jetzt, stand.rollen, { wahl, schlechtesWetter: schlecht, winter, ruhig }), besetzt = AGENTEN.map(id => p.ziele[id].ort).filter(o => o[0] === 'p').map(o => o.slice(2));
    for (const id of AGENTEN) { const z = p.ziele[id], f = figuren[id]; f.art = z.art; f.platz = z.platz || null; f.freund = z.platz ? partner(z.ort.slice(2), besetzt) : null; schicke(f, z.ort, sofort || ruhig); f.ruf.visible = stand.rollen[id]?.zustand === 'problem'; }
    schicke(katze, p.katze, sofort || ruhig);
    const m = p.mappe; if (m.traeger) mappe.visible = false; else if (m.bei && RAUM[m.bei].m) { const o = mappenort(m.bei); if (mappeBei !== m.bei || !mappe.visible) { mappe.rotation.y = RAUM[m.bei].d; if (!flug) mappe.position.copy(o); } mappe.visible = true; } else mappe.visible = false; mappeBei = m.bei; return p;
  }
  function wenden() {
    if (!stand) return; const p = denke(false);
    for (const id of AGENTEN) { const z = stand.rollen[id]?.zustand, an = z === 'arbeitet' || z === 'taetig' || z === 'problem'; innen.lampen[id].emissiveIntensity = an ? 3 : licht?.nacht ? 1.3 : 0.12; for (const [m, s] of innen.extra[id] || []) m.emissiveIntensity = an ? s : m.emissiveMap ? s * 0.35 : 0.12; }
    innen.lampen.chef.emissiveIntensity = licht?.nacht ? 1.3 : 0.12; lampe.intensity = p.aktiv ? (licht?.nacht ? 14 : 6) : 0; if (p.aktiv) { const [x, y, z] = ORT[`a:${p.aktiv}`]; lampe.position.set(x, y + 2.1, z + 0.3); }
    dreckig = true;
  }
  /** Im geschlossenen Zimmer kommt das Licht vom Kronleuchter und durch die Fenster, draussen vom Himmel. */
  let innenK = 0, lichtRaum = null, lampenK = 1; const himmelshell = () => licht.hell * (0.7 + 0.3 * tageslicht.t) * (1 - 0.5 * innenK);
  function leuchte() {
    if (!licht) return; himmel.intensity = himmelshell(); szene.environmentIntensity = licht.umgebung * (1 - 0.25 * innenK); MATERIAL.lampe.emissiveIntensity = lichtRaum || gang?.an() ? Math.max(1.6, licht.lampe) : licht.lampe;
    warm.forEach((w, i) => { w.position.set(...LICHT[i]); w.intensity = licht.nacht ? 15 : licht.lampe > 1 ? 8 : 0; });
    if (lichtRaum) { const drin = lichtRaum, r = mass(drin), h = drin === 'kapelle' ? 3.6 : lichte(drin); [[0, h - 0.95, 0, 9], [-r.w * 0.33, 1.9, 1.7, 3.2], [r.w * 0.33, 1.9, -1.6, 3.2], [r.w * 0.33, 1.9, 1.7, 3.2]].forEach(([x, y, z, s], i) => { warm[i].position.set(...welt(drin, x, z, y)); warm[i].intensity = s * (licht.nacht ? 1.25 : 1); }); for (const i of [4, 5, 6]) warm[i].intensity = 0; warm[0].intensity *= 0.45; const [lx, ly, lz] = welt(drin, 0, 0, h - 1.3); leuchter.position.set(lx, ly, lz); leuchter.target.position.set(lx, ly - 3, lz); }
    leuchter.intensity = lichtRaum && lichtRaum !== 'kapelle' ? 19 * (licht.nacht ? 1.2 : 1) : 0; if (lichtRaum === 'kapelle') for (const i of [0, 1, 2, 3]) warm[i].intensity *= 0.55 + 0.05 * garten.kap.brennt(); if (lampenK < 1) { leuchter.intensity *= lampenK; for (const w of warm) w.intensity *= lampenK; }
  }
  /** Die Sonne steht, wo sie über Zürich wirklich steht: morgens rechts, mittags vorn, abends links. */
  let sonnenkraft = 1; function sonneNach(l) {
    const s = sonnenlicht(datum(), !!l.nacht); v.set(...s.zur).multiplyScalar(42); if (v.angleTo(ZUR_SONNE) > 0.004 || licht !== l) { ZUR_SONNE.copy(v); sonneAuf(...feldlage); schattenNeu = dreckig = true; }
    sonnenkraft = s.kraft; if (!l.nacht) sonne.color.set(0xfff2dc).lerp(kalt.set(0xff9a55), s.warm); sonne.intensity = l.kraft * (tageslicht.t || 1) * s.kraft;
    garten.kap.licht(!!l.nacht, l.nacht ? 0 : s.kraft * (tageslicht.t || 1), s.zur); WASSER.oben.value.set(l.himmel[0]); WASSER.unten.value.set(l.himmel[2]); teile.licht(kalt.setScalar(l.nacht ? 0.34 : l.lampe > 1 ? 0.72 : 1), canvas.height || 800); haus.brunnen.licht(kalt);
  }
  const kalt = new T.Color();
  function tageslicht(l) {
    const s = stimmung(datum()); schlecht = s.wetter !== 'klar'; neuerTag(); const trueb = schlecht ? (s.wetter === 'sturm' ? 0.45 : 0.65) : 1; garten.stelle(s.wetter); garten.nass(!!s.nass); sonneNach(l); if (haus.uhr(datum(), naechste)) dreckig = true;
    if (licht === l && tageslicht.t === trueb) return s; licht = l; tageslicht.t = trueb;
    himmel.color.set(l.hemi); if (l.nacht) sonne.color.set(l.sonne); sonne.intensity = l.kraft * trueb * sonnenkraft; leuchte(); haus.dach.himmel(l); garten.schein.visible = l.lampe > 1; garten.schein.material?.color.set(0xff9d45).multiplyScalar(l.nacht ? 1 : 0.45); MATERIAL.fenster.emissiveIntensity = l.nacht ? 0.85 : l.lampe > 1 ? 0.35 : 0; MATERIAL.fenster.opacity = l.nacht ? 0.7 : 0.58; firmament.stelle(l, s.wetter, ZUR_SONNE.toArray()); haus.tafel.material.emissiveIntensity = l.nacht ? 0.75 : 0.12; wenden(); schattenNeu = true; dreckig = true; return s;
  }

  // ---- Kamera
  const HALB = T.MathUtils.degToRad(14); let hoch = false, fahrt = null, schattenNeu = true, drin = null, soll = 4, zuvor = 4;
  function blick(mitte, richtung, breite, hoeheB) { const tb = Math.tan(HALB) * kamera.aspect, d = Math.max(breite / 2 / tb, hoeheB / 2 / Math.tan(HALB)); return { mitte, ort: richtung.normalize().multiplyScalar(d).add(mitte), d }; }
  const ueberblick = () => blick(new T.Vector3(hoch ? 0.6 : -1.2, 1.4, hoch ? 2 : 1), new T.Vector3(0.12, hoch ? 0.72 : 0.6, 1), hoch ? 46 : 64, hoch ? 34 : 38);
  /** Beim Antippen der geschlossenen Villa: so nah heran, dass sie sich öffnet. */
  const naeher = p => { const u = ueberblick(), m = new T.Vector3(T.MathUtils.clamp(p.x, -14, 14), 1.4, T.MathUtils.clamp(p.z, -11, 7)), r = new T.Vector3(kamera.position.x - steuer.target.x, 0, kamera.position.z - steuer.target.z).normalize().setY(1.05); return { mitte: m, ort: r.normalize().multiplyScalar(u.d * 0.44).add(m), d: u.d * 0.44 }; };
  const zimmer = id => { const [x, y, z, a, b, c] = BLICK[id], ort = new T.Vector3(...welt(id, x, z, y)), mitte = new T.Vector3(...welt(id, a, c, b)); return { ort, mitte, d: ort.distanceTo(mitte), fov: hoch ? 72 : 52 }; };
  const linse = f => { if (Math.abs(kamera.fov - f) > 0.01) { kamera.fov = f; kamera.updateProjectionMatrix(); } };
  /** Ist die Kamera im gewählten Zimmer? Dann ist es rundum geschlossen: Wände, Decke, nur die Türe steht offen. */
  const imZimmer = () => { if (gang.an()) return gang.raum(); if (!wahl) return null; const r = mass(wahl), p = kamera.position, y = p.y - hoehe(r.e); if (wahl === 'kapelle') return y < 5 && inKapelle(p.x, p.z) ? wahl : null; return y > 0 && y < lichte(wahl) && raumBei(p.x, p.z, r.e) === wahl ? wahl : null; };
  const lokal = new T.Vector3(), HOCH = new T.Vector3(0, 1, 0);
  /** Kamera bleibt im Zimmer: der gewünschte Abstand gilt, bis eine Wand kommt. Vor der Wand wird sie sanft herangezogen. */
  function halteDrin() {
    const r = mass(wahl), t = r.tief || TIEF, m = steuer.target, bx = r.w / 2 - (r.tief ? 0.4 : 0.62), bz = [-t / 2 + 0.75, t / 2 - 0.35], y0 = hoehe(r.e) + (r.y || 0); lokal.set(m.x - r.x, 0, m.z - r.z).applyAxisAngle(HOCH, -r.d); lokal.x = T.MathUtils.clamp(lokal.x, -bx + 0.4, bx - 0.4); lokal.z = T.MathUtils.clamp(lokal.z, bz[0] + 0.3, bz[1] - 0.6); lokal.applyAxisAngle(HOCH, r.d); m.set(r.x + lokal.x, T.MathUtils.clamp(m.y, y0 + 0.5, y0 + 2.1), r.z + lokal.z);
    const ist = kamera.position.distanceTo(m); if (Math.abs(ist / zuvor - 1) > 1e-4) soll = ist;
    v.copy(kamera.position).sub(m).normalize(); const q = d.copy(v).applyAxisAngle(HOCH, -r.d), o = lokal.set(m.x - r.x, m.y - y0, m.z - r.z).applyAxisAngle(HOCH, -r.d); let s = soll; const an = (p, a, u, w) => { if (a > 1e-5) s = Math.min(s, (w - p) / a); else if (a < -1e-5) s = Math.min(s, (u - p) / a); };
    an(o.x, q.x, -bx, bx); an(o.z, q.z, bz[0], bz[1]); an(o.y, q.y, 0.35, (r.hoch || lichte(wahl)) - 0.4); s = Math.max(0.5, s); if (Math.abs(s - ist) > 1e-3) dreckig = true; zuvor = s; kamera.position.copy(m).addScaledVector(v, s); kamera.lookAt(m);
  }
  /** In der Übersicht folgt das Schattenfeld dem Blick in grossen Schritten. */
  let feldort = null; function feldNach() { const m = steuer.target, x = Math.round(T.MathUtils.clamp(m.x, -10, 10) / 10) * 10, z = Math.round(T.MathUtils.clamp(m.z, GOLF.z1 + 20, 5) / 16) * 16; if (feldort && feldort[0] === x && feldort[1] === z) return; feldort = [x, z]; sonneAuf(x, 0, z, 46, 36); schattenNeu = true; }
  function wechsel(neu) {
    drin = neu; dreckig = true; if (gang.an()) return;                       // zu Fuss blendet umZuFuss() alles weich über
    dachAn(0); for (const [id, g] of Object.entries(haus.decken)) g.visible = id === drin; if (drin) { const r = mass(drin); sonneAuf(r.x, hoehe(r.e) + 1.5, r.z, 9, 8); } else { feldort = null; feldNach(); }
    lichtRaum = drin; innenK = drin ? 1 : 0; lampenK = 1; for (const [id, g] of Object.entries(innen.raeume)) g.visible = !drin || id === drin; naheBei(true); leuchte(); schattenNeu = true;
  }
  /** Je weiter weg das Ziel, desto weiter weg beginnt das Bild: so reicht die Tiefe auch von weitem, um dünne Lagen zu trennen. */
  function naheBei(sofort) { const n = drin ? 0.08 : gang?.an() ? 0.1 : T.MathUtils.clamp(kamera.position.distanceTo(steuer.target) * 0.07, 0.4, 7); if (sofort || Math.abs(n / kamera.near - 1) > 0.12) { kamera.near = n; kamera.updateProjectionMatrix(); } }
  function dachAn(a) { const zu = a > 0.5; if (zu !== haus.dach.sicht > 0.5 || !a || a === 1) schattenNeu = true; haus.dach.zeige(a); garten.dach(zu); }
  function fahre(z) {
    const fov = z.fov || 28; steuer.minDistance = z.fov ? 0.9 : 4; steuer.maxDistance = z.fov ? 9 : Math.max(120, z.d * 1.15); steuer.maxPolarAngle = z.fov ? 1.95 : 1.36; steuer.enabled = true; soll = zuvor = z.d;
    if (ruhig) { linse(fov); kamera.position.copy(z.ort); steuer.target.copy(z.mitte); steuer.update(); fahrt = null; } else fahrt = { f: plane({ ort: kamera.position.toArray(), mitte: steuer.target.toArray() }, { ort: z.ort.toArray(), mitte: z.mitte.toArray() }), t: 0, von: kamera.fov, nach: fov };
    dreckig = true;
  }
  let schonGross = '', guete = 0, fein = 1, weitest = 50;
  function groesse() {
    const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return;
    renderer.setPixelRatio(guete ? Math.min(devicePixelRatio, [0, 1.25, 1, 0.8][guete]) : Math.max(1.5, Math.min(devicePixelRatio, b < 700 ? 1.75 : 2)) * fein); renderer.setSize(b, h, false); teile.hoehe(canvas.height); bildWand.groesse(canvas.width * 0.75, canvas.height * 0.75); bildWasser.groesse(canvas.width * (guete ? 0.35 : 0.5), canvas.height * (guete ? 0.35 : 0.5)); WASSER.da.value = 0; kamera.aspect = b / h; hoch = kamera.aspect < 0.95; gesten();
    kamera.setViewOffset(b, h, 0, gang?.an() ? 0 : -h * 0.045, b, h); dreckig = true; if (gang?.an()) { linse(hoch ? 78 : 68); schonGross = `${b}x${h}`; return; }
    weitest = ueberblick().d; if (schonGross === `${b}x${h}`) return; const z = wahl ? zimmer(wahl) : ueberblick();
    if (!schonGross) { kamera.position.copy(z.ort); steuer.target.copy(z.mitte); steuer.maxDistance = 140; steuer.minDistance = z.fov ? 0.9 : 4; linse(z.fov || 28); steuer.update(); } else fahre(z); schonGross = `${b}x${h}`;
  }
  const kl = new T.Vector3();
  const halt = () => { fahrt = null; }; steuer.addEventListener('start', halt);
  steuer.addEventListener('change', () => { if (fahrt || drin) { dreckig = true; return; } const m = steuer.target; kl.copy(m); m.set(T.MathUtils.clamp(m.x, -32, 32), T.MathUtils.clamp(m.y, 0.4, 6), T.MathUtils.clamp(m.z, GOLF.z1 + 6, 28)); kamera.position.add(m).sub(kl); dreckig = true; });
  new ResizeObserver(groesse).observe(canvas);

  // Antippen, nicht nach dem Drehen
  let ab = null, finger = 0, abZeit = 0; const strahl = new T.Raycaster();
  canvas.addEventListener('pointerdown', e => { if (gang.an()) return; finger++; abZeit = e.timeStamp; ab = finger === 1 ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointercancel', () => { finger = 0; ab = null; });
  addEventListener('pointerup', e => {
    finger = Math.max(0, finger - 1); if (gang.an() || e.target !== canvas || !ab) return; const dx = e.clientX - ab[0], dy = e.clientY - ab[1]; ab = null;
    if (hoch && wahl && Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy) && e.timeStamp - abZeit < 700) return beiWisch?.(dx < 0 ? 1 : -1);
    if (Math.hypot(dx, dy) > 8) return;
    const r = canvas.getBoundingClientRect(); strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kamera);
    const da = o => !drin && (ogDa || (o.userData.e ?? RAUM[o.userData.id]?.e) !== 1), bild = strahl.intersectObjects(innen.galerie.filter(o => o.parent.visible), false)[0], alle = strahl.intersectObjects(treffer, false).filter(t => figurDa(t.object));
    const akte = !bild && strahl.intersectObjects(innen.akten.filter(o => o.parent.visible), false)[0];
    // Kapelle: von aussen hineingehen, innen Kerzen, Bibel und Glocke antippen
    if (drin === 'kapelle') { const z = strahl.intersectObjects(garten.kap.griffe.map(o => { o.visible = true; return o; }), false)[0]; garten.kap.griffe.forEach(o => { o.visible = false; }); if (z) kapelleTut(z.object.userData.ziel); return; }
    if (!drin && !alle.length && strahl.ray.intersectBox(kapellenbox, v)) return beiWahl('kapelle');
    if (drin === 'uhren' && strahl.intersectObject(innen.tafelbrett, false)[0]) return beiWahl('uhren');
    if (nahe === 0 && !wahl) { const draussen = alle.find(x => x.object.parent !== szene && !imHaus(x.object.parent.position)), h = alle.find(x => x.object.parent === szene); if (draussen) beiWahl(draussen.object.userData.id); else if (h) fahre(naeher(h.point)); return; }
    const t = alle.find(x => x.object.parent !== szene && (!drin || figuren[x.object.userData.id].wo === drin)) || alle.find(x => da(x.object)); if (bild && (!t || wahl === 'salon')) beiWahl('salon', bild.object.userData.folge); else if (akte && (!t || wahl === 'salon')) beiWahl('salon', `#${akte.object.userData.ids?.[akte.instanceId] || ''}`); else if (t) beiWahl(t.object.userData.id);
  });
  const kapellenmitte = new T.Vector3(KAPELLE.x, 1, KAPELLE.z), kapellenbox = new T.Box3(new T.Vector3(KAPELLE.x - 2.5, 0, KAPELLE.z - 4), new T.Vector3(KAPELLE.x + 2.5, 5.4, KAPELLE.z + 4));
  function kapelleTut(was) {
    if (was === 'glocke') { garten.kap.laeute(); beiTat('glocke'); } else if (was === 'bibel') beiTat('bibel', tagesvers(tagNummer(datum())));
    else { const n = garten.kap.kerzen(garten.kap.brennt() >= 12 ? 0 : garten.kap.brennt() + 1); leuchte(); beiTat('kerze', n); } dreckig = true;
  }
  const imHaus = p => unterDach(p.x, p.z);
  const figurDa = o => o.parent === szene || o.parent.visible;
  const gesten = () => { steuer.touches.ONE = hoch && wahl ? null : T.TOUCH.ROTATE; steuer.touches.TWO = hoch && wahl ? T.TOUCH.DOLLY_ROTATE : T.TOUCH.DOLLY_PAN; };   // im Zimmer wischt ein Finger ins nächste, zwei Finger schauen sich um
  /** hin: im Rundgang gleich in dieses Zimmer gehen. Sonst bleibt man stehen, wo man ist. */
  function waehle(id, hin = false) {
    const alt = wahl; wahl = id; gesten(); for (const k of AGENTEN) figuren[k].ring.visible = k === id;
    if (gang.an()) { if (id && figuren[id]) figuren[id].gruss = 2.6; if (hin && id && id !== gang.raum()) gehNach(id); }
    else if (id && id !== alt) { if (figuren[id]) figuren[id].gruss = 2.6; fahre(zimmer(id)); } else if (!id && alt) fahre(ueberblick()); wenden(); schattenNeu = true;
  }

  const dreh = (g, ziel, k) => { const d = Math.atan2(Math.sin(ziel - g.rotation.y), Math.cos(ziel - g.rotation.y)); g.rotation.y += d * k; };
  const d = new T.Vector3(), v = new T.Vector3();
  function laufe(f, tempo, dt) {
    if (!f.weg.length) return false; const g = f.g;
    // Erst drehen, dann gehen: Wer noch quer steht, macht kleine Schritte statt seitwärts zu rutschen
    d.set(...ORT[f.weg[0]]).sub(g.position); let rest = tempo * dt * (Math.hypot(d.x, d.z) < 0.05 ? 1 : Math.max(0.12, Math.cos(Math.atan2(d.x, d.z) - g.rotation.y)));
    while (f.weg.length && rest > 0) { const z = ORT[f.weg[0]], l = d.set(...z).sub(g.position).length(); if (l <= rest) { g.position.set(...z); f.letzter = f.weg.shift(); f.naechster = f.weg[0] || null; rest -= l; f.schritt += l; } else { g.position.addScaledVector(d, rest / l); f.schritt += rest; dreh(g, Math.atan2(d.x, d.z), 1 - Math.exp(-9 * dt)); rest = 0; } }
    return true;
  }
  /** Gespräch im Rundgang: Beide bleiben stehen, wo sie sind, und schauen einander an. */
  let imGespraech = null; const gesicht = new T.Vector3();
  function rede(id) { if (!gang.an() || !figuren[id]) return; imGespraech = id; gang.pause(true); beiZuFuss.reden?.(id); }
  function redeEnde() { if (!imGespraech) return; imGespraech = null; gang.pause(false); zuletztRaum = undefined; beiZuFuss.redeSchluss?.(); }
  /** Wer dir im Chat antwortet, dreht den Kopf zu dir. */
  const zuDir = f => { if (!f.redet && imGespraech !== f.id) return undefined; const w = Math.atan2(kamera.position.x - f.g.position.x, kamera.position.z - f.g.position.z) - f.g.rotation.y; return T.MathUtils.clamp(Math.atan2(Math.sin(w), Math.cos(w)), -1.1, 1.1); };
  /** Nummer der Person am Platz gegenüber, sobald sie dort angekommen ist. */
  const paar = ort => { const id = AGENTEN.find(a => figuren[a].ziel === `p:${ort}` && !figuren[a].weg.length); return id ? figuren[id].nr : undefined; };
  function bewege(f, id, dt, t) {
    const g = f.g, wartet = imGespraech === id, geht = !wartet && laufe(f, f.art === 'bringt' ? TEMPO * 1.15 : TEMPO, dt), r = RAUM[id], weich = ruhig ? 1 : 1 - Math.exp(-6 * dt);
    if (geht) { pose(f, { geht: 1, art: f.art === 'bringt' ? 'bringt' : 'geht' }, t, dt, ruhig); return; }
    if (wartet && (f.weg.length || !(f.platz?.sitzt || r.a[3] && f.art !== 'ruft'))) { dreh(g, Math.atan2(gang.ort().x - g.position.x, gang.ort().z - g.position.z), weich); pose(f, { art: f.art === 'bringt' ? 'bringt' : 'da', winkt: f.gruss > 0 && f.art !== 'bringt', spricht: f.redet }, t, dt, ruhig); if (f.gruss > 0) f.gruss -= dt; return; }
    if (f.art === 'bringt') { const nach = f.ziel.slice(2), rz = RAUM[nach]; dreh(g, rz.d + Math.PI, weich); pose(f, { art: 'bringt' }, t, dt, ruhig); f.gibt = (f.gibt || 0) + dt; if (f.gibt > 0.7) { f.gibt = 0; f.g.updateMatrixWorld(true); flug = { von: f.g.localToWorld(new T.Vector3(0, 1.13, 0.36)), nach: mappenort(nach), t: 0 }; mappe.position.copy(flug.von); leben.abgegeben(); wenden(); } return; }
    const platz = f.platz; if (platz) { dreh(g, platz.b, weich); pose(f, { art: platz.art, allein: platz.art === 'reden' && !f.freund, mit: f.freund ? paar(f.freund) : undefined, tisch: platz.raum === 'kueche' && platz.sitzt ? 0.76 : 0, sitzt: platz.sitzt, spricht: f.redet, blick: f.redet ? zuDir(f) : f.freund && platz.sitzt ? (platz.p[0] + platz.p[2] * 1.3 < ORT[`p:${f.freund}`][0] + ORT[`p:${f.freund}`][2] * 1.3 ? 0.6 : -0.6) * (Math.abs(Math.sin(platz.b)) > 0.7 ? -1 : 1) : undefined }, t, dt, ruhig); return; }
    dreh(g, r.d + r.a[2], weich); const winkt = f.gruss > 0 && f.art !== 'arbeit'; if (f.gruss > 0) f.gruss -= dt; pose(f, { art: wartet && f.art === 'arbeit' && f.redet ? 'da' : f.art, tisch: TISCH[id], sitzt: r.a[3] && f.art !== 'ruft', winkt, blick: zuDir(f), spricht: f.redet }, t, dt, ruhig);
  }

  const torAuf = dt => haus.dach.tor([...AGENTEN.map(id => figuren[id].g.position), ...(gang.an() ? [gang.ort()] : [])].some(p => Math.abs(p.x) < 1.6 && Math.abs(p.z - FZ) < 2.6 && !(p.y > 2)), ruhig ? 0 : dt);
  /** Zu Fuss ist das Haus ganz da. Eingerichtet sind nur die Zimmer in der Nähe, das Licht geht mit und wechselt weich. */
  let schattenOrt = null; const NAH = 11;
  function umZuFuss(dt) {
    garten.kap.drin.visible = kamera.position.distanceTo(kapellenmitte) < 22; const p = gang.ort(), y = gang.hoehe(), k = ruhig ? 1 : 1 - Math.exp(-5 * dt); let neu = false; if (haus.dach.sicht < 1) dachAn(1); nahe = 2; haus.og.visible = haus.treppe.visible = ogDa = true; haus.giebel.visible = haus.tafel.visible = false; garten.kapelle.visible = true; torAuf(dt);
    for (const m of haus.mauern) if (m.sicht < 1 || !m.o.visible) { m.ziel = m.sicht = 1; m.o.visible = m.o.castShadow = true; m.mat.transparent = false; m.mat.opacity = 1; m.mat.depthWrite = true; m.o.material = MATERIAL.matt; neu = true; } for (const m of innen.waende) if (!m.o.visible) { m.o.visible = true; neu = true; }
    for (const id of Object.keys(RAUM)) { const r = RAUM[id], t = ORT[`d:${id}`], da = id === drin || (r.e === p.e || p.treppe) && drin !== 'kapelle' && Math.min(Math.hypot(t[0] - p.x, t[2] - p.z), Math.hypot(r.x - p.x, r.z - p.z)) < NAH; if (innen.raeume[id].visible !== da) { innen.raeume[id].visible = da; neu = true; } haus.decken[id].visible = true; }
    if (lichtRaum !== drin) { lampenK -= dt * 7; if (lampenK <= 0 || ruhig) { lichtRaum = drin; lampenK = ruhig ? 1 : 0; } } else if (lampenK < 1) lampenK = Math.min(1, lampenK + dt * 4); const ik = (drin ? 1 : 0) - innenK; if (Math.abs(ik) > 0.002) innenK += ik * k; if (lampenK < 1 || Math.abs(ik) > 0.002 || !schattenOrt) leuchte();
    if (!schattenOrt || Math.hypot(schattenOrt[0] - p.x, schattenOrt[1] - y, schattenOrt[2] - p.z) > 3) { schattenOrt = [Math.round(p.x), y, Math.round(p.z)]; sonneAuf(schattenOrt[0], y + 1, schattenOrt[2], 17, 14); neu = true; } if (neu) schattenNeu = true; return true;
  }
  /** Was man zu Fuss benutzen kann. Personen und Katze bewegen sich, darum jedes Mal frisch. */
  const DINGE = () => { const w = (id, x, y, z) => { const [a, b, c] = welt(id, x, z, y); return new T.Vector3(a, b, c); }, l = [{ id: 'klavier', raum: 'salon', p: w('salon', 3.2, 0.9, 1.55), text: 'Klavier spielen', tu: () => beiTat('klavier') }, { id: 'fahrplan', raum: 'uhren', p: w('uhren', 0, 1.8, -3.4), weit: 3.6, text: 'Geplante Aufgaben öffnen', tu: () => beiWahl('uhren'), reden: 1 }, { id: 'archiv', raum: 'salon', p: w('salon', 3.1, 0.5, -3.2), text: 'Archiv öffnen', tu: () => beiWahl('salon', '#'), reden: 1 }, { id: 'pult', raum: 'chef', p: w('chef', 0, 0.9, -0.2), text: 'Nachsehen, was auf dich wartet', tu: () => beiWahl('chef'), reden: 1 }, { id: 'kaffee', raum: 'kueche', p: w('kueche', -1.45, 1.1, -3.1), text: 'Kaffee machen', tu: () => beiTat('kaffee') }, { id: 'brunnen', p: new T.Vector3(0, 0.9, BZ), weit: 3.9, eng: 0.8, text: 'Münze in den Brunnen werfen', tu: () => { const o = gang.ort(), a = Math.atan2(o.x, o.z - BZ), R = 1.85; wellenring(Math.sin(a) * R, BZ + Math.cos(a) * R, 1); for (let i = 0; i < 14; i++) teile.tropfen(Math.sin(a) * R + wirr(0.1), 0.48, BZ + Math.cos(a) * R + wirr(0.1), wirr(0.9), 1.2 + zufall() * 1.4, wirr(0.9), 0.46, { gr: 0.012 }); beiTat('muenze'); } }]; for (const o of garten.kap.griffe) l.push({ id: o.userData.ziel, p: o.position.clone(), kap: o.userData.ziel, text: '', tu: () => kapelleTut(o.userData.ziel) }); return l; };
  let dinge = null; const kopf = new T.Vector3();
  function ziele() {
    dinge ||= DINGE(); const l = [], hier = gang.raum(), y = gang.hoehe(); for (const z of dinge) { if (z.raum && z.raum !== hier) continue; if (z.kap) { if (hier !== 'kapelle') continue; z.text = z.kap === 'glocke' ? 'Glocke läuten' : z.kap === 'bibel' ? 'Wort des Tages lesen' : garten.kap.brennt() >= 12 ? 'Kerzen löschen' : 'Kerze anzünden'; } l.push(z); }
    if (hier === 'salon') for (const o of innen.galerie) if (o.geometry.type === 'PlaneGeometry') l.push({ id: `bild-${o.userData.folge}`, p: o.getWorldPosition(new T.Vector3()), weit: 3.4, text: 'Bild ansehen', tu: () => beiWahl('salon', o.userData.folge), reden: 1 });
    for (const id of AGENTEN) { const g = figuren[id].g; if (g.visible && Math.abs(g.position.y - y) < 1 && (figuren[id].wo || null) === (hier || null)) l.push({ id, p: kopf.copy(g.position).setY(g.position.y + 1.35).clone(), weit: 3, eng: 0.82, text: `Mit ${beiZuFuss.name?.(id) || id} reden`, reden: 1, tu: () => { figuren[id].gruss = 2.6; beiWahl(id); rede(id); } }); }
    if (katze.g.visible && Math.abs(katze.g.position.y - y) < 1) l.push({ id: 'katze', p: katze.g.position.clone().setY(katze.g.position.y + 0.3), weit: 2.2, eng: 0.7, text: 'Katze streicheln', tu: () => { katze.weg = []; beiTat('katze'); } }); if (!hier && y < 2) l.push(...sport.ziele()); return l;
  }
  const ich = baueFigur('ich', spaeter); ich.nr = 11; ich.g.visible = false; szene.add(ich.g);
  gang = erstelleRundgang({ kamera, canvas, ruhig, winter, koerper: ich, ziele, netze: e => (e ? [haus.og] : [haus.eg, haus.dach.front.o, garten.g, sport.g]), weg: () => new Set([haus.og, garten.schnee?.decke, garten.schnee?.spuren, garten.becken.wasser, ...haus.dach.front.fluegel].filter(o => o && o !== haus.og)), pose: (f, h, t, dt) => pose(f, { geht: h.geht ? 1 : 0, art: h.geht ? 'geht' : 'da', tempo: h.tempo, luft: h.luft, fall: h.fall, landet: h.landet, sport: h.fest?.art ? h.fest : sport.haltung() }, t, dt, ruhig),
    dazu: r => sport.hitbox(r), spiel: { fest: () => sport.fest(), taste: (e, an) => sport.taste(e, an), druck: an => sport.druck(an) }, beiWeiter: () => beiZuFuss.weiter?.(),
    koerper2: () => { const l = []; for (const id of AGENTEN) { const f = figuren[id], q = f.g.position, sitzt = !f.weg.length && (f.platz ? f.platz.sitzt : RAUM[id].a[3]); l.push({ x: q.x, y: q.y, z: q.z, r: 0.44, h: sitzt ? 1.3 : 1.75 }); } const q = katze.g.position; l.push({ x: q.x, y: q.y, z: q.z, r: 0.3, h: 0.34 }); return l; },
    beiHinweis: h => beiZuFuss.hinweis?.(h), beiSchritt: (a, k) => beiZuFuss.schritt?.(a, k), beiOhneSperre: () => beiZuFuss.ohneSperre?.(), beiStab: (...a) => beiZuFuss.stab?.(...a) });
  /** Zu Fuss gehen. Ohne Angabe geht es vor der Haustüre los, aus einem Zimmer heraus genau dort, wo die Kamera steht. */
  function zuFuss(an) {
    if (an === gang.an()) return; if (!an) { sport.ende(); redeEnde(); } fahrt = null; zoomRest = 0; lauf.set(0, 0, 0);
    if (an) { kamera.getWorldDirection(v); const r = drin ? mass(drin) : null, blickw = Math.atan2(-v.x, -v.z), von = drin ? { x: kamera.position.x, z: kamera.position.z, e: r.e } : { x: 0, z: 13.4, e: 0 }; steuer.enabled = false; gang.start(von, drin ? blickw : 0, drin ? Math.asin(v.y) * 0.5 : 0.02); naheBei(true); kamera.clearViewOffset(); schattenOrt = null; linse(hoch ? 78 : 68); groesse(); }
    else { gang.ende(); rauscht = -1; beiTon('brunnen', 0); const hier = woZuFuss(gang.ort()); drin = null; nahe = null; haus.decken && Object.values(haus.decken).forEach(g => { g.visible = false; }); wechsel(null); groesse(); wahl = hier; for (const k of AGENTEN) figuren[k].ring.visible = k === hier; gesten(); fahre(hier ? zimmer(hier) : ueberblick()); }
    zuletztRaum = undefined; beiZuFuss.an?.(an); schattenNeu = dreckig = true;
  }
  /** Zimmerliste während des Rundgangs: gleich dort eintreten. */
  function gehNach(id) { const r = mass(id), [x, , z] = welt(id, r.tx, (r.tief || TIEF) / 2 - 0.7); gang.stelle({ x, z, e: r.e }, r.d, 0); schattenOrt = null; }
  /** Der Brunnen ist im Hof laut und wird mit dem Abstand leiser. */
  let rauscht = -1, rauschtZeit = 0; function rausche(t) { if (t - rauschtZeit < 0.25) return; rauschtZeit = t; const o = gang.ort(), k = gang.raum() ? 0.05 : Math.max(0, 1 - Math.hypot(o.x, o.z - BZ) / 17) ** 2; if (Math.abs(k - rauscht) > 0.02) beiTon('brunnen', rauscht = k); }
  let zuletztRaum; function meldeRaum() { const hier = gang.raum(); if (hier === zuletztRaum) return; zuletztRaum = hier; if (hier) beiWahl(hier); else beiZuFuss.draussen?.(); }

  // ---- W A S D in der Übersicht: schiebt den Blick weich über das Gelände, Q und E drehen. Im Zimmer geht es zu Fuss weiter
  const druck = new Set(), lauf = new T.Vector3(), KEY = { KeyW: 'v', ArrowUp: 'v', KeyS: 'z', ArrowDown: 'z', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'q', KeyE: 'e' };
  addEventListener('keydown', e => { if (gang.an() || tippt(e) || !KEY[e.code] || (e.code.startsWith('Arrow') && document.activeElement !== canvas && document.activeElement !== document.body)) return; const w = document.activeElement; if (w && w !== document.body && w !== canvas && !w.closest('#buehne')) return; e.preventDefault(); if (drin && 'vzlr'.includes(KEY[e.code])) return zuFuss(true); druck.add(KEY[e.code]); });
  addEventListener('keyup', e => druck.delete(KEY[e.code])); addEventListener('blur', () => druck.clear());
  function schiebe(dt) {
    const h = k => (druck.has(k) ? 1 : 0), a = ruhig ? 1 : 1 - Math.exp(-9 * dt); lauf.x += (h('r') - h('l') - lauf.x) * a; lauf.z += (h('v') - h('z') - lauf.z) * a; lauf.y += (h('q') - h('e') - lauf.y) * a;
    if (Math.abs(zoomRest) > 1e-4) { const k = ruhig ? zoomRest : zoomRest * (1 - Math.exp(-11 * dt)); zoomRest -= k; const l = v.copy(kamera.position).sub(steuer.target), s = T.MathUtils.clamp(l.length() * Math.exp(k), steuer.minDistance, steuer.maxDistance); kamera.position.copy(steuer.target).add(l.setLength(s)); if (drin) soll = zuvor = s; dreckig = true; }
    if (lauf.lengthSq() < 1e-5) return lauf.set(0, 0, 0); if (fahrt) fahrt = null; const m = steuer.target, weit = kamera.position.distanceTo(m), t = weit * 0.62 * dt; v.copy(kamera.position).sub(m); const w = Math.atan2(v.x, v.z); d.set(-Math.sin(w) * lauf.z + Math.cos(w) * lauf.x, 0, -Math.cos(w) * lauf.z - Math.sin(w) * lauf.x).multiplyScalar(t);
    if (!drin) { d.x = T.MathUtils.clamp(m.x + d.x, -32, 32) - m.x; d.z = T.MathUtils.clamp(m.z + d.z, GOLF.z1 + 6, 28) - m.z; m.add(d); kamera.position.add(d); } if (lauf.y) { v.copy(kamera.position).sub(m).applyAxisAngle(HOCH, -lauf.y * 1.3 * dt); kamera.position.copy(m).add(v); } dreckig = true;
  }

  // ---- Jeden Tag andere Gemälde und ein anderes Bibelwort
  let folgen = [], heuteNr = null; function neuerTag(sofort) { const nr = tagNummer(datum()); if (nr === heuteNr && !sofort) return; if (nr !== heuteNr) garten.kap.vers(tagesvers(nr)); heuteNr = nr; innen.bilder(tagesbilder(folgen, nr), () => { dreckig = schattenNeu = true; }); }
  document.fonts?.ready.then(() => { garten.kap.vers(tagesvers(tagNummer(datum()))); dreckig = true; });

  // ---- Mauern im Weg ausblenden, beim Blick in ein unteres Zimmer das ganze Obergeschoss
  function sicht(dt) {
    const neu = imZimmer(); if (neu !== drin) wechsel(neu); const nah = wahl ? mass(wahl) : null, zeigOg = !nah || !!nah.e || !!drin, k = ruhig ? 1 : 1 - Math.exp(-8 * dt); let bewegt = false;
    if (gang.an()) return umZuFuss(dt) || bewegt;
    // Drei Stufen: weit weg ist alles zu, näher verschwindet das Dach, noch näher weichen die Wände im Blickweg
    nahe = wahl ? 2 : stufe(nahe, kamera.position.distanceTo(steuer.target) / weitest); const dz = nahe ? 0 : 1, da0 = haus.dach.sicht; if (da0 !== dz) { const a = da0 + (dz - da0) * k; dachAn(Math.abs(a - dz) < 0.01 ? dz : a); bewegt = true; }
    if (torAuf(dt)) bewegt = true;
    if (zeigOg !== ogDa) { ogDa = zeigOg; haus.og.visible = haus.treppe.visible = ogDa; schattenNeu = bewegt = true; }
    for (const m of haus.mauern) {
      v.copy(kamera.position).sub(m.mitte); const [nx, nz] = m.dr ? [1, 0] : [0, 1], quer = (v.x * nx + v.z * nz) / Math.hypot(v.x, v.y * 0.4, v.z), s = Math.sign(quer);
      let weg = false; if (Math.abs(quer) > 0.2) for (const u of m.arkade ? [] : [-0.35, 0, 0.35]) { const a = m.dr ? 0 : u * m.lang, b = m.dr ? u * m.lang : 0; if (raumBei(m.mitte.x + a - nx * s * 0.7, m.mitte.z + b - nz * s * 0.7, m.e)) weg = true; }
      if (m.arkade && nah && !nah.e) { const t = m.dr ? [nah.x - m.mitte.x, v.x] : [nah.z - m.mitte.z, v.z]; weg = t[0] * t[1] < 0; }
      if (nah && !weg && !m.arkade) { const t = m.dr ? [nah.x - m.mitte.x, v.x] : [nah.z - m.mitte.z, v.z]; weg = t[0] * t[1] < 0 && Math.abs(m.dr ? nah.z - m.mitte.z : nah.x - m.mitte.x) < m.lang / 2 + 2.6; }
      if (m.front) weg = v.z > 0;
      if (drin || nahe < 2) weg = false; const ziel = weg ? 0 : 1; if (m.ziel !== ziel) { m.ziel = ziel; } if (Math.abs(m.sicht - ziel) > 0.004) { m.sicht += (ziel - m.sicht) * k; if (Math.abs(m.sicht - ziel) <= 0.01) m.sicht = ziel; const da = m.sicht > 0.01; if (m.o.visible !== da || m.sicht === 1) schattenNeu = true; m.o.visible = da; m.mat.transparent = m.sicht < 1; m.mat.opacity = m.sicht; m.mat.depthWrite = m.sicht > 0.6; m.o.material = m.sicht < 1 ? m.mat : MATERIAL.matt; m.o.castShadow = m.sicht > 0.5; bewegt = true; }
    }
    for (const m of innen.waende) { const da = drin || nahe < 2 || v.copy(kamera.position).sub(m.p).dot(m.n) / Math.hypot(v.x, v.y * 0.4, v.z) > -0.2; if (m.o.visible !== !!da) { m.o.visible = !!da; schattenNeu = bewegt = true; } }
    const kap = drin || wahl === 'kapelle' || !(wahl && kamera.position.x > 18); garten.kap.drin.visible = drin === 'kapelle' || !drin && kamera.position.distanceTo(kapellenmitte) < 45; if (garten.kapelle.visible !== !!kap) { garten.kapelle.visible = !!kap; schattenNeu = bewegt = true; }
    haus.giebel.visible = haus.tafel.visible = kamera.position.z > -15.4 && !drin && haus.dach.sicht < 0.5;
    // Schwache Geräte zeichnen die Einrichtung nicht, solange das Haus zu ist
    if (!drin) { const voll = nahe > 0 || haus.dach.sicht < 1 || guete < 1; for (const g of Object.values(innen.raeume)) if (g.visible !== voll) { g.visible = voll; bewegt = true; } }
    return bewegt;
  }
  // ---- Spiegelbilder: im Zimmer der grösste sichtbare Wandspiegel, draussen Pool und Pfützen. Nie mehr als eines je Bild
  const kegel = new T.Frustum(), k4 = new T.Matrix4(), OBEN = new T.Vector3(0, 1, 0), WAGE = new T.Vector3(), poolkugel = new T.Sphere(new T.Vector3(garten.POOL.x, 0, garten.POOL.z), 6), pfuetzkugel = new T.Sphere(new T.Vector3(0, 0, RONDELL), 15), zuletztVon = new T.Matrix4(); let spiegelNr = 0;
  const viereck = b => [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z]].map(([x, z]) => new T.Vector3(x, (b.min.y + b.max.y) / 2, z)), poolecken = viereck(new T.Box3().setFromObject(garten.becken.wasser)), pfuetzecken = viereck(new T.Box3().setFromObject(garten.pfuetzen));
  // Spiegelbilder brauchen eigene Fassungen aller Werkstoffe. Die entstehen erst nach dem Start im Hintergrund, damit das Büro sofort da ist
  /** Warten, bis alle Grafikprogramme gebaut sind, und jedes einzeln übernehmen: So hält das erste Bild damit nichts mehr auf. */
  function* programme() { for (const p of [...renderer.info.programs]) { while (!p.isReady()) yield WARTE; p.getUniforms(); yield; } }
  let bereit = 0; function vorbereiten() { if (bereit || guete >= 2) return; bereit = 1; spaeter((function* () { yield* bildWasser.bereite(szene, kamera); yield* programme(); bereit = 2; dreckig = true; })()); }
  // Start: Zuerst entstehen alle Grafikprogramme gleichzeitig, derweil werden Figuren geformt und Bilder hochgeladen. Erst wenn alles da ist, kommt das erste Bild
  let angelaufen = 0, starter; const da = new Promise(r => { starter = r; });
  function anlaufen() {
    angelaufen = 1; sicht(0); szene.updateMatrixWorld(true); renderer.compile(szene, kamera); let gebaut = false; const p = programme();
    spaeter((function* () { const l = new Set(); szene.traverse(o => { for (const m of [o.material].flat()) for (const k in m || {}) if (m[k]?.isTexture && !m[k].isRenderTargetTexture) l.add(m[k]); }); for (const t of l) if (t.image?.width) { renderer.initTexture(t); yield; } })());
    treibe(() => gebaut ||= p.next().done).then(() => { angelaufen = 2; dreckig = schattenNeu = true;
      spaeter(baueBuendel(szene, { haus: [haus.eg, haus.og, haus.treppe].flatMap(matte), zimmer: [...Object.values(innen.raeume), ...innen.waende.map(w => w.o)].flatMap(matte) })).then(b => { buendel = b; dreckig = true; }); });
  }
  if (ruhig) setTimeout(vorbereiten, 2500);      // sonst meldet messe(), dass das Gerät flüssig läuft
  function spiegeln() {
    for (const s of spiegel) s.o.visible = false; const geht = guete < 2 && bereit === 2; spiegelNr++; kamera.updateMatrixWorld(); kegel.setFromProjectionMatrix(k4.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    if (!geht) { WASSER.da.value = 0; return; }
    if (drin) {
      WASSER.da.value = 0; const s = spiegel.filter(q => q.id === drin && kegel.intersectsSphere(q.kugel)).sort((a, b) => a.p.distanceTo(kamera.position) - b.p.distanceTo(kamera.position))[0]; if (!s) return;
       s.o.visible = bildWand.male(szene, kamera, s.p, s.n, s.ecken); return;
    }
    const nass = garten.pfuetzen.visible && kegel.intersectsSphere(pfuetzkugel), pool = kegel.intersectsSphere(poolkugel); if (!nass && !pool) return;
    // Bewegt sich der Blick, gibt es in jedem Bild ein frisches Spiegelbild: eines aus dem vorigen Bild zittert
    const bewegt = !zuletztVon.equals(kamera.matrixWorld); if (WASSER.da.value && !bewegt && spiegelNr % (3 + guete * 3)) return; zuletztVon.copy(kamera.matrixWorld);
    // Im Spiegelbild fehlen das Wasser selbst, der Niederschlag und die Einrichtung im geschlossenen Haus
    const weg = [garten.becken.wasser, garten.pfuetzen, ...(nahe === 0 ? [...Object.values(innen.raeume), ...(buendel?.alle.zimmer.teile || [])] : []), ...(buendel?.alle.haus.teile.filter(o => !o.castShadow) || []), garten.schnee?.decke].filter(o => o?.visible); for (const o of weg) o.visible = false;
    WAGE.set(garten.POOL.x, nass && !(pool && kamera.position.distanceTo(poolkugel.center) < 16) ? 0.004 : -0.12, garten.POOL.z); WASSER.da.value = 0; WASSER.bild.value = null; const ja = bildWasser.male(szene, kamera, WAGE, OBEN, [...(pool ? poolecken : []), ...(nass ? pfuetzecken : [])]); WASSER.bild.value = bildWasser.bild; WASSER.da.value = ja ? 1 : 0; for (const o of weg) o.visible = true;
  }

  // ---- Was tropft, spritzt und dampft
  const hahnstrahl = new T.Mesh(new T.CylinderGeometry(0.0075, 0.005, 1, 10), new T.MeshStandardMaterial({ color: 0xcfe6ea, transparent: true, opacity: 0.5, roughness: 0.05, depthWrite: false })); hahnstrahl.visible = false; szene.add(hahnstrahl);
  const w3 = new T.Vector3(), w4 = new T.Vector3(), zufall = Math.random, wirr = a => (zufall() - 0.5) * a;
  function natur(dt, t) {
    WASSER.zeit.value = t % 3600; if (dt <= 0 || guete >= 3) { if (guete >= 3) teile.leer(); teile.bewege(dt); return; }
    const kp = kamera.position, fern = drin ? 0 : kp.distanceTo(steuer.target);
    for (const id of AGENTEN) {
      const f = figuren[id], g = f.g; if (!g.visible) continue; const nah = kp.distanceTo(g.position) < 16;
      if (nah && f.giesst) { const o = f.dinge.kanne.o; w3.set(0, 0.112, 0.302); o.localToWorld(w3); w4.set(0, 0.56, 0.83).transformDirection(o.matrixWorld); const boden = g.position.y + 0.42; for (let i = teile.strom(`k${id}`, 150, dt); i > 0; i--) { const u = zufall() * dt; teile.tropfen(w3.x + wirr(0.03) + w4.x * 0.9 * u, w3.y + wirr(0.012) - 4.9 * u * u, w3.z + wirr(0.03) + w4.z * 0.9 * u, w4.x * 0.9 + wirr(0.16), w4.y * 0.3 - 9.8 * u, w4.z * 0.9 + wirr(0.16), boden, { gr: 0.009 + zufall() * 0.005, enkel: zufall() < 0.25 }); } }
      const tasse = f.dinge.tasse; if (nah && tasse?.w > 0.9 && f.art === 'kaffee') { tasse.o.getWorldPosition(w3); for (let i = teile.strom(`t${id}`, 7, dt); i > 0; i--) teile.dampf(w3.x, w3.y + 0.04, w3.z, { gr: 0.11, hoch: 0.13, dauer: 1.7, dicht: 0.55, weit: 0.035 }); }
      if (f.planscht) for (const i of [0, 1]) { const q = f.fuss[i], z = f[`pl${i}`] ||= {}; w3.set(q.x, -0.12, q.z + 0.05); g.localToWorld(w3); const v2 = (q.z - (z.z ?? q.z)) / dt; if (v2 * (z.v || 0) < 0) { wellenring(w3.x, w3.z, 0.35 + 0.45 * Math.min(1, f.planscht)); if (nah && f.planscht > 0.9) for (let j = 0; j < 9; j++) teile.tropfen(w3.x + wirr(0.12), -0.1, w3.z + wirr(0.12), wirr(1.1) - 0.5, 1.1 + zufall() * 1.6, wirr(1.1), -0.12, { gr: 0.011 + zufall() * 0.01, auf: 'wasser' }); } z.z = q.z; z.v = v2; }
      if (garten.schnee && f.weg.length && !oben(g.position)) f.auf.forEach((a, i) => { const z = `tr${i}`; if (a >= 0.12 && (f[z] ?? 1) < 0.12) { f.n[`fuss${i}`].getWorldPosition(w3); garten.schnee.spur(w3.x + Math.sin(g.rotation.y) * 0.03, w3.z + Math.cos(g.rotation.y) * 0.03, g.rotation.y + (i ? 0.1 : -0.1), i); } f[z] = a; });
      // Im Kalten sieht man den Atem
      if (winter && nah && !imHaus(g.position)) { const a = (t * 0.27 + f.nr * 0.31) % 1, los = f.haucht > 0.5 ? 26 : a < 0.16 ? 16 : 0; if (los) { w3.set(0, 1.545, 0.13); g.localToWorld(w3); w4.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)); for (let i = teile.strom(`a${id}`, los, dt); i > 0; i--) { const u = zufall() * 0.12; teile.dampf(w3.x + w4.x * u, w3.y - u * 0.2, w3.z + w4.z * u, { gr: 0.2, hoch: 0.07, dauer: 1.3, dicht: 0.32, weit: 0.03 }); } } }
    }
    const spuelt = AGENTEN.some(id => figuren[id].spuelt && !figuren[id].weg.length && figuren[id].platz?.art === 'spuelen'), hahn = innen.tassen.hahn; hahnstrahl.visible = spuelt; if (spuelt) { hahnstrahl.scale.set(1 + 0.12 * Math.sin(t * 31), 0.1, 1 + 0.12 * Math.sin(t * 27)); hahnstrahl.position.set(hahn.x, hahn.y - 0.05, hahn.z); } if (spuelt && kp.distanceTo(hahn) < 14) for (let i = teile.strom('hahn', 190, dt); i > 0; i--) { const u = zufall() * dt; teile.tropfen(hahn.x + wirr(0.008), hahn.y - 0.8 * u, hahn.z + wirr(0.008), wirr(0.05), -0.8, wirr(0.05), zufall() < 0.45 ? 1.15 : 0.965, { gr: 0.011, enkel: zufall() < 0.3 }); }
    if (drin) for (const [i, s] of innen.tassen.entries()) if (s.id === drin) for (let j = teile.strom(`s${i}`, 5, dt); j > 0; j--) teile.dampf(s.p.x, s.p.y, s.p.z, { gr: 0.1, hoch: 0.12, dauer: 1.8, dicht: 0.5, weit: 0.03 });
    if (!drin || drin === null) { garten.becken.leben(teile, dt, kp.distanceTo(poolkugel.center) < 34 && guete < 2);
      if (nahe && fern < 40) for (let i = teile.strom('brunnen', 5, dt); i > 0; i--) { const a = zufall() * 6.283, r = 1.3 + zufall() * 0.6; wellenring(Math.cos(a) * r, BZ + Math.sin(a) * r, 0.25 + zufall() * 0.3); }
      if (WASSER.regen.value && fern < 45) for (let i = teile.strom('regen', 170 * WASSER.regen.value, dt); i > 0; i--) { const x = steuer.target.x + wirr(26), z = steuer.target.z + wirr(22); if (imHaus({ x, z }) || Math.abs(x) > FELD.b / 2 || z > FELD.z + FELD.t / 2 || z < FELD.z - FELD.t / 2) continue; const pool = Math.abs(x - garten.POOL.x) < 3 && Math.abs(z - garten.POOL.z) < 5, y = pool ? -0.12 : 0; for (let j = 0; j < 2; j++) teile.tropfen(x, y + 0.01, z, wirr(0.7), 0.7 + zufall() * 0.8, wirr(0.7), y, { gr: 0.013 }); } }
    teile.bewege(dt, schlecht ? 0.05 : 0);
  }
  // Alle Mauern da und niemand drin: Mauern und Zimmer als Bündel zeichnen
  let buendel = null; const matte = o => o.children.filter(k => k.material === MATERIAL.matt && k.name === 'matt' && k !== haus.giebel);
  function buendle() {
    if (!buendel) return; const zu = !drin && !gang.an() && ogDa && haus.og.visible && haus.mauern.every(m => m.sicht === 1 && m.o.visible) && innen.waende.every(w => w.o.visible);
    const a = buendel.zeige('haus', zu), b = buendel.zeige('zimmer', zu && Object.values(innen.raeume).every(g => g.visible)); if (a || b) schattenNeu = true;
  }
  /** Ferne Figuren brauchen weniger Dreiecke. Der Unterschied bleibt unter einem Bildpunkt. */
  const FIG = [...AGENTEN.map(id => figuren[id]), ich]; function feinheit() {
    const k = canvas.height / (2 * Math.tan(T.MathUtils.degToRad(kamera.fov / 2))); for (const f of FIG) { if (!f.g.visible) continue; const p = k / Math.max(0.3, kamera.position.distanceTo(f.g.position) - 1); if (f.stufe !== undefined && Math.abs(p / f.punkte - 1) < 0.08 && f.netz.geometry === f.geformt) continue; f.punkte = p; f.stufe = stufeFuer(p); f.geformt = f.netz.geometry; stelleStufe(f.geformt, f.stufe); }
  }
  const oben = p => p.y > OG * 0.55;
  /** Wer in einem anderen Zimmer ist, braucht nicht gezeichnet zu werden, solange man drin ist. */
  const zuSehen = f => { const p = f.g.position, o = oben(p); f.wo = raumBei(p.x, p.z, o ? 1 : 0); if (gang.an()) return (!f.wo || innen.raeume[f.wo].visible) && p.distanceTo(kamera.position) < 34; return (ogDa || !o) && (!drin || !f.wo || f.wo === drin); };

  // ---- Bildschleife: jeder Bildschirmtakt ein Bild. Schwache Geräte zeigen weniger Details, nicht weniger Bilder
  let seit = 0, vor = 0, erstes = true, nr = 0, langsam = 0, gemessen = 0, vorher = 0, fest = false, imBild = true, weg = false;
  function messe(dt) {
    if (ruhig || fest || guete >= 3 || dt > 1 || wartet() || (seit += dt) < 1.5) { langsam = gemessen = 0; return; } gemessen += dt; langsam++; if (gemessen < 1.2) return; const bps = langsam / gemessen; langsam = gemessen = 0;
    if (guete === 1 && fein === 1 && bps >= 26 && bps < vorher * 1.1) { guete = 0; fest = true; vorbereiten(); return groesse(); }      // Stromsparmodus: das Gerät begrenzt auf 30 Bilder, weniger Schärfe hilft nicht
    if (bps >= 50) vorbereiten(); else if (!guete && fein === 1 && bps > 35) { fein = 0.8; groesse(); } else { vorher = bps; fein = 1; guete++; if (guete === 2) { sonne.shadow.mapSize.setScalar(1024); sonne.shadow.map?.dispose(); sonne.shadow.map = null; schattenNeu = true; } if (guete === 3) garten.sparen(); groesse(); }
  }
  new IntersectionObserver(l => { imBild = l.at(-1).isIntersecting; dreckig = true; }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => { weg = true; beiVerlust(true); });
  canvas.addEventListener('webglcontextrestored', () => { weg = false; umgebung(); dreckig = schattenNeu = true; beiVerlust(false); });
  renderer.setAnimationLoop(ms => {
    if (document.hidden || !imBild || weg) return; if (angelaufen < 2) { vor = ms; if (!angelaufen && licht && canvas.clientWidth) anlaufen(); return; } const roh = (ms - vor) / 1000; if (wartet()) { arbeite(Math.min(40, Math.max(4, roh * 250))); dreckig = true; } const dt = Math.min(0.1, roh), t = ms / 1000; vor = ms; nr++; messe(roh);
    const lange = Date.now() - zuletzt > 5000 && zuletzt; if (lange) denke(true); else if (nr % 30 === 0) denke(false); zuletzt = Date.now();   // nach langer Pause stehen alle sofort richtig
    if (fahrt) { fahrt.t = Math.min(1, fahrt.t + dt / 1.6); const p = fahrt.f(fahrt.t); kamera.position.set(...p.ort); steuer.target.set(...p.mitte); linse(fahrt.von + (fahrt.nach - fahrt.von) * fahrt.t); if (fahrt.t === 1) { fahrt = null; soll = zuvor = kamera.position.distanceTo(steuer.target); } dreckig = true; }
    if (gang.an()) { if (imGespraech) { const k = figuren[imGespraech].kopf; k.getWorldPosition(gesicht); gesicht.y -= 0.3 * Math.min(1.6, Math.hypot(gesicht.x - gang.ort().x, gesicht.z - gang.ort().z)); gang.schauZu(gesicht); } const go = gang.ort(); sport.traegt({ x: go.x, y: gang.hoehe(), z: go.z, w: gang.richtung(), tempo: ich.tempo || 0 }); if (sport.laeuft() === 'golf' || sport.laeuft() === 'boccia' || sport.laeuft() === 'ball' || !ruhig) sport.bild(dt, t, true); gang.bild(dt, t); steuer.target.copy(kamera.position).add(kamera.getWorldDirection(v).multiplyScalar(4)); meldeRaum(); rausche(t); dreckig = true; } else { if (!ruhig && sport.bild(dt, t, nahe === null || kamera.position.z < 30 || nr % 2 === 0)) dreckig = true; schiebe(dt); steuer.dampingFactor = 1 - Math.exp(-7 * dt); steuer.update(); if (wahl && drin && !fahrt) halteDrin(); if (!drin) feldNach(); } naheBei(); const mauer = sicht(dt); if (ruhig && !dreckig && !mauer && !schattenNeu) return; dreckig = false;
    for (const id of AGENTEN) { const f = figuren[id]; bewege(f, id, dt, t); f.g.visible = zuSehen(f); }
    const kg = laufe(katze, 1.1, dt); poseKatze(katze, kg, !kg && katze.ziel !== 'z:brunnen', t, dt, ruhig); katze.g.visible = zuSehen(katze);
    if (flug) { flug.t = Math.min(1, flug.t + dt * 2.2); mappe.position.lerpVectors(flug.von, flug.nach, flug.t); mappe.position.y += Math.sin(flug.t * Math.PI) * 0.12; if (flug.t === 1) flug = null; } const mz = mappe.visible && mappe.position.y > OG; if (mz && !ogDa) mappe.visible = false; else if (!mappe.visible && mappeBei && ogDa) mappe.visible = true;
    if (!ruhig) { haus.brunnen.bewege(t); innen.feuer(t); if (drin === 'uhren') innen.uhrwerk(t, datum()); const blitz = garten.bewege(t, dt); if (licht) himmel.intensity = himmelshell() + blitz; natur(dt, t); }
    // Der Schatten kommt immer im gleichen Takt dran. Wechselt der Takt mit der Bewegung, sieht das wie Flackern aus
    if (schattenNeu || !(nr % [2, 2, 4, 10][guete])) { renderer.shadowMap.needsUpdate = true; leuchter.shadow.needsUpdate = !!drin && guete < 2; schattenNeu = false; } const selbst = gang.an() && !ich.g.visible && drin; if (selbst) ich.g.visible = true; feinheit(); buendle(); szene.updateMatrixWorld(); spiegeln(); if (selbst) ich.g.visible = false; renderer.render(szene, kamera); if (erstes) { erstes = false; starter(); }
    if (schilderRuf && gang.an()) for (const id of [...Object.keys(RAUM), 'kapelle']) { const f = figuren[id], da = f?.g.visible && f.g.position.distanceTo(kamera.position) < 7 && (f.wo || null) === (drin || null); if (da) v.copy(f.g.position).setY(f.g.position.y + ((f.platz ? f.platz.sitzt : RAUM[id].a[3] && !f.weg.length) ? 1.8 : 2.2)).project(kamera); schilderRuf(id, (v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight, !!da && v.z < 1, 0, false); }
    else if (schilderRuf && !(v.set(KAPELLE.x, 6.6, KAPELLE.z).project(kamera), schilderRuf('kapelle', (v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight, v.z < 1 && !drin && wahl !== 'kapelle', 0, nahe === 0), 0)) for (const id of Object.keys(RAUM)) { const r = RAUM[id]; if (drin === id && r.a) v.set(...welt(id, r.a[0], r.a[1], r.a[3] ? 1.75 : 2.1)); else v.set(r.x, hoehe(r.e) + (id === wahl ? 2.65 : 2.05), r.z); v.project(kamera); schilderRuf(id, (v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight, v.z < 1 && (drin ? id === drin : ogDa || !r.e), 0, nahe === 0); }
    if (schilderRuf) schilderRuf(null, 0, 0, false, dt);
  });
  groesse();
  return { bereit: da,
    setze(s) { const neu = !stand; stand = s; if (neu) denke(true); wenden(); const f = s.rollen.upload?.zustand === 'fertig' ? s.lauf : null; if (f && letzteFolge === '' && !ruhig) garten.laeute(); letzteFolge = f || ''; },
    waehle, redet: id => { for (const k of AGENTEN) figuren[k].redet = k === id; dreckig = true; }, zurueck: () => fahre(ueberblick()), tageslicht, schilder: cb => { schilderRuf = cb; dreckig = true; }, zahlen: () => renderer.info.render, offenes: n => { innen.offenes(n); dreckig = true; }, bilder: l => { folgen = l; neuerTag(true); dreckig = true; }, zuFuss, redeEnde, spiel: sport, zuFussAn: () => gang.an(), zuFussWahl: () => wahl, kapelle: was => kapelleTut(was), ansicht: () => gang.ansicht(), benutze: () => gang.benutze(), loslassen: () => gang.loslassen(), kerzen: n => { garten.kap.kerzen(n); leuchte(); dreckig = true; }, fahrplan: l => { innen.fahrplan(l); dreckig = true; }, archiv: l => { innen.archiv(l); dreckig = true; }, naechsteFolge: t => { naechste = t; if (haus.uhr(datum(), naechste)) dreckig = true; },
    pruefe: { gang, sport, rede, ziele, innen, bereit: () => bereit, teile, garten, spiegel, wasser: WASSER, sonne, renderer, leben, figuren, kamera, haus, steuer, guete: () => guete, haltGuete: () => { fest = true; vorbereiten(); }, denke, katze, drin: () => drin, stufe: () => nahe },
  };
}
