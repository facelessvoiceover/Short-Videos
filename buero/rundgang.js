// Rundgang: in der Ich-Perspektive durch Villa und Garten gehen, umsehen, Dinge benutzen. Tastatur und Maus oder zwei Daumen.
// Kennt nur Kamera, Hindernisse und Ziele. Was ein Ziel bewirkt, sagt szene.js.
import * as T from './vendor/three.module.js';
import { Raster, schritt, fuss, wo, inPool, GROSS } from './begehen.js';
import { OG, AX, HX, HZ, HOF, VZ } from './grundriss.js';
import { FELD } from './schnee.js';
import { GOLF } from './platz.js';

export const AUGE = 1.62, KOERPER = 0.21, SPRUNG = 4.5; const GEHEN = 2.4, RENNEN = 5, REICH = 2.5, FALL = 9.8, TASTE = { KeyW: 'v', ArrowUp: 'v', KeyS: 'z', ArrowDown: 'z', KeyA: 'l', KeyD: 'r', ArrowLeft: 'dl', ArrowRight: 'dr', ShiftLeft: 'rennen', ShiftRight: 'rennen' };
/** Beim Schreiben, in Dialogen und mit Strg, Alt oder Cmd gehören die Tasten nicht der Villa. */
export const tippt = e => e.ctrlKey || e.metaKey || e.altKey || !!e.target?.closest?.('input,textarea,select,[contenteditable],dialog') || !!document.querySelector('dialog[open]');
const klemm = T.MathUtils.clamp;

/** Hitboxen aus den echten Netzen lesen, damit Raster und Bild immer zusammenpassen. weg: Objekte, durch die man geht. Als Schritte, damit das Bild dabei weiterläuft. */
export function* liesSchritte(netze, weg, boden, dazu = () => {}) {
  const x0 = FELD.x - FELD.b / 2, z1 = FELD.z + FELD.t / 2, z0 = boden ? FELD.z - FELD.t / 2 : GOLF.z1, r = new Raster(x0, z0, FELD.b, z1 - z0, 0.1, boden), u = boden + 0.07, o = boden + 3.2, v = new T.Vector3(), p = new Array(9), liste = []; let n0 = 0;
  const besuche = n => { if (weg.has(n) || n.userData.ziel || n.userData.durch || n.isInstancedMesh || n.isPoints || n.isLine) return; if (n.isMesh && n.geometry.attributes.position) liste.push(n); for (const c of n.children) besuche(c); };
  for (const n of netze) { n.updateWorldMatrix(true, true); besuche(n); }
  for (const n of liste) {
    if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); const b = n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld); if (b.max.y < u || b.min.y > o) continue;
    const a = n.geometry.attributes.position, ix = n.geometry.index, m = ix ? ix.count : a.count; for (let i = 0; i < m; i += 3) { for (let k = 0; k < 3; k++) { v.fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(n.matrixWorld); p[k * 3] = v.x; p[k * 3 + 1] = v.y; p[k * 3 + 2] = v.z; } r.dreieck(p); if (!(++n0 % 4000)) yield; }
  }
  dazu(r); yield; return r.verbreitere(KOERPER);
}
export function lies(...a) { const l = liesSchritte(...a); let s; do s = l.next(); while (!s.done); return s.value; }

/** ctx: kamera, canvas, netze(e), weg(), ziele(), koerper (Figur), pose(f, stand, t, dt), koerper2(): bewegliche Hitboxen, spiel (sport.js), ruhig, winter, beiHinweis({text}|null), beiSchritt(boden), beiEnde(), beiAnsicht() */
export function erstelleRundgang(ctx) {
  const { kamera, canvas } = ctx, tasten = new Set(), raster = [null, null], v = new T.Vector3(), r = new T.Vector3(), tempo = new T.Vector2();
  let an = false, p = { x: 0, z: 0, y: 0, e: 0, treppe: false }, y = 0, fall = 0, luft = 0, landet = 0, pause = false, werk = [null, null], drueckt = false, w = 0, n = 0, wSoll = 0, nSoll = 0, wipp = 0, weite = 0, dritte = false, ab3 = 0, ziel = null, blickort = null, blickziel = null, zeiger = false, stab = null, blick = null;
  const auf = e => [ctx.netze(e), ctx.weg(), e ? OG : 0, e ? undefined : ctx.dazu];
  const hol = e => { if (!raster[e]) { const w = werk[e] ||= liesSchritte(...auf(e)); let s; do s = w.next(); while (!s.done); raster[e] = s.value; } return raster[e]; };
  /** In kleinen Stücken vorbereiten, damit der Einstieg nicht stockt. Gibt true, sobald beide Ebenen da sind. */
  const vorbereite = (ms = 5) => { const bis = performance.now() + ms; for (const e of [0, 1]) while (!raster[e]) { werk[e] ||= liesSchritte(...auf(e)); const s = werk[e].next(); if (s.done) raster[e] = s.value; else if (performance.now() > bis) return false; } return true; };
  const schaue = (dx, dy, k) => { wSoll -= dx * k; nSoll = klemm(nSoll - dy * k, -1.35, 1.35); };
  // ---- Eingaben
  const taste = e => { if (!an || pause || tippt(e)) return; if (ctx.spiel?.taste(e, true)) { e.preventDefault(); return; } if (TASTE[e.code]) { tasten.add(TASTE[e.code]); e.preventDefault(); } else if (e.repeat) return; else if (e.code === 'KeyE' || e.code === 'Enter' && e.target === document.body) { e.preventDefault(); benutze(); } else if (e.code === 'Space') { e.preventDefault(); springe(); } else if (e.code === 'KeyV') ansicht(); };
  addEventListener('keydown', taste); addEventListener('keyup', e => { tasten.delete(TASTE[e.code]); if (an) ctx.spiel?.taste(e, false); }); addEventListener('blur', () => tasten.clear());
  document.addEventListener('pointerlockchange', () => { zeiger = document.pointerLockElement === canvas; });
  document.addEventListener('mousemove', e => { if (an && zeiger && !pause) schaue(klemm(e.movementX, -160, 160), klemm(e.movementY, -160, 160), 0.0023); });
  canvas.addEventListener('pointerdown', e => {
    if (!an) return; if (pause) return ctx.beiWeiter?.(); canvas.focus({ preventScroll: true }); if (zeiger) { if (ctx.spiel?.druck(true)) { drueckt = true; return; } return benutze(); } canvas.setPointerCapture?.(e.pointerId); const b = canvas.getBoundingClientRect();
    if (e.pointerType !== 'mouse' && e.clientX - b.left < b.width * 0.42 && !stab) { stab = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, weit: 0 }; ctx.beiStab?.(stab.x - b.left, stab.y - b.top, 0, 0); } else blick = { id: e.pointerId, x: e.clientX, y: e.clientY, weit: 0, maus: e.pointerType === 'mouse', k: e.pointerType === 'mouse' ? 0.0042 : 0.0058 };
  });
  canvas.addEventListener('pointermove', e => {
    if (!an) return; const b = canvas.getBoundingClientRect(); if (stab?.id === e.pointerId) { const dx = e.clientX - stab.x, dy = e.clientY - stab.y, l = Math.hypot(dx, dy), k = Math.min(1, 52 / (l || 1)); stab.dx = dx * k / 52; stab.dy = dy * k / 52; stab.weit = Math.max(stab.weit, l); ctx.beiStab?.(stab.x - b.left, stab.y - b.top, dx * k, dy * k); }
    if (blick?.id === e.pointerId) { const dx = e.clientX - blick.x, dy = e.clientY - blick.y; blick.weit += Math.hypot(dx, dy); schaue(dx, dy, blick.k); blick.x = e.clientX; blick.y = e.clientY; }
  });
  const los = e => { if (drueckt) { drueckt = false; ctx.spiel?.druck(false); return; } if (stab?.id === e.pointerId) { if (stab.weit < 8) benutze(); stab = null; ctx.beiStab?.(null); } if (blick?.id === e.pointerId) { const tipp = blick.weit < 8, maus = blick.maus; blick = null; if (!an || !tipp || e.type !== 'pointerup') return; if (maus && !ohneSperre) { try { canvas.requestPointerLock()?.catch?.(verweigert); } catch { verweigert(); } } else benutze(); } };
  addEventListener('pointerup', los); addEventListener('pointercancel', los);
  // Manche Seiten verbieten die Zeigersperre. Dann schaut man mit gedrückter Maustaste um, und ein Klick benutzt
  let ohneSperre = !canvas.requestPointerLock; const verweigert = () => { if (ohneSperre) return; ohneSperre = true; if (an) ctx.beiOhneSperre?.(); }; document.addEventListener('pointerlockerror', verweigert);
  const springe = () => { if (an && !pause && !luft && !ctx.spiel?.fest()) { fall = SPRUNG * (y < -0.4 ? 0.8 : 1); luft = 1e-3; } };
  const ansicht = () => { dritte = !dritte; ctx.beiAnsicht?.(dritte); };
  function benutze() { if (ziel) { const z = ziel; if (z.reden) loslassen(); z.tu(); } }
  const loslassen = () => { tasten.clear(); if (zeiger) document.exitPointerLock?.(); };

  /** Das nächste Ding, auf das man schaut. */
  function suche() {
    kamera.getWorldDirection(r); let best = null, punkt = 0; for (const z of ctx.ziele()) { if (Math.abs(z.p.y - (y + 1.1)) > 2.2) continue; v.set(z.p.x - p.x, z.p.y - (y + AUGE), z.p.z - p.z); const l = v.length(); if (l > (z.weit || REICH)) continue; const c = v.normalize().dot(r); if (c < (z.eng || 0.86)) continue; const w1 = c * 2 - l * 0.22; if (!best || w1 > punkt) { best = z; punkt = w1; } }
    if (best?.id !== ziel?.id || best?.text !== ziel?.text) ctx.beiHinweis(best ? { text: best.text } : null); ziel = best;
  }
  function stelle(q, richtung, neigung = 0) { p = { x: q.x, z: q.z, y: q.e ? OG : 0, e: q.e || 0, treppe: !!q.treppe }; hol(0); hol(p.e); if (!p.treppe) { const [x, z] = raster[p.e].nahe(p.x, p.z); p.x = x; p.z = z; } y = p.y = fuss(p, raster, ctx.winter); w = wSoll = richtung; n = nSoll = neigung; tempo.set(0, 0); fall = luft = landet = 0; }
  return {
    an: () => an, ort: () => p, hoehe: () => y, richtung: () => w, raum: () => wo(p), vorbereite, springe, steht: () => p.steht || 0, luft: () => luft, pause: a => { pause = a; tasten.clear(); if (a) { loslassen(); stab = blick = null; ctx.beiStab?.(null); ctx.beiHinweis(null); ziel = null; } }, inPause: () => pause, schauZu(q, k = 1) { wSoll = Math.atan2(-(q.x - p.x), -(q.z - p.z)); wSoll = w + Math.atan2(Math.sin(wSoll - w), Math.cos(wSoll - w)) * k; nSoll = klemm(Math.atan2(q.y - (y + AUGE), Math.hypot(q.x - p.x, q.z - p.z)), -1, 1); }, dritte: () => dritte, ansicht, benutze, loslassen, raster: hol,
    /** Bei (x, z) auf Ebene e starten, richtung im Bogenmass: 0 schaut nach hinten (−z). */
    start(q, richtung = 0, neigung = 0) { hol(0); stelle(q, richtung, neigung); an = true; ab3 = 0; ziel = null; ctx.koerper.schritt = 0; },
    stelle, ende() { an = false; loslassen(); stab = blick = null; ziel = null; ctx.beiHinweis(null); ctx.beiStab?.(null); ctx.koerper.g.visible = false; },
    bild(dt, t) {
      if (!raster[1]) vorbereite(4); const fest = ctx.spiel?.fest() || null, still = pause || !!fest, h = k => (!still && tasten.has(k) ? 1 : 0), dreh = (h('dl') - h('dr')) * 1.9 * dt; wSoll += dreh; if (fest) wSoll = w + Math.atan2(Math.sin(fest.w - w), Math.cos(fest.w - w)); const g = ctx.ruhig ? 1 : 1 - Math.exp(-(pause ? 6 : zeiger ? 38 : 24) * dt); w += (wSoll - w) * g; n += (nSoll - n) * g;
      let vor = h('v') - h('z') - (still ? 0 : stab?.dy || 0), seit = h('r') - h('l') + (still ? 0 : stab?.dx || 0); const l = Math.hypot(vor, seit); if (l > 1) { vor /= l; seit /= l; } const nass = y < -0.4 && inPool(p.x, p.z), schnell = (h('rennen') || Math.hypot(stab?.dx || 0, stab?.dy || 0) > 0.97 && stab?.weit > 85 ? RENNEN : GEHEN) * (nass ? 0.5 : 1) * (p.treppe ? 0.8 : 1);
      // Tempo wächst und fällt weich, damit Anfahren und Halten nicht rucken. In der Luft bleibt der Schwung
      const s = Math.sin(w), c = Math.cos(w), zx = (-s * vor + c * seit) * schnell, zz = (-c * vor - s * seit) * schnell, a = 1 - Math.exp(-(luft ? 3 : 11) * dt); tempo.x += (zx - tempo.x) * a; tempo.y += (zz - tempo.y) * a; if (tempo.length() < 0.02 && !l) tempo.set(0, 0);
      // Erst hoch oder hinunter, dann vorwärts: so kommt man über die Kante
      p.y = y; if (luft) { fall -= FALL * dt; y += fall * dt; const hut = decke(); if (fall > 0 && y + GROSS + 0.08 > hut) { y = Math.max(p.y, hut - GROSS - 0.08); fall = 0; } p.y = y; }
      const x0 = p.x, z0 = p.z; if (tempo.lengthSq()) { if (p.treppe || p.e || p.y > 1) hol(1); p = schritt(p, tempo.x * dt, tempo.y * dt, raster, ctx.koerper2?.()); } const weg = Math.hypot(p.x - x0, p.z - z0), v0 = weg / Math.max(dt, 1e-3); if (fest) { p.x = fest.x; p.z = fest.z; }
      const b = fuss(p, raster, ctx.winter); if (luft) { luft += dt; if (y <= b && fall <= 0) { y = b; landet = klemm(-fall / 6, 0.25, 1); if (fall < -2) ctx.beiSchritt(art(), 1); fall = luft = 0; } else if (y < b - 0.02) y += (b - y) * (1 - Math.exp(-18 * dt)); } else if (y > b + 0.42) { luft = 1e-3; fall = 0; } else y += (b - y) * (1 - Math.exp(-15 * dt)); p.y = y; landet = Math.max(0, landet - dt * 3.2);
      weite += luft ? 0 : weg; wipp += ((luft ? 0 : Math.min(1, v0 / GEHEN)) - wipp) * (1 - Math.exp(-8 * dt)); if (Math.floor(weite / 0.72) !== Math.floor((weite - weg) / 0.72) && !luft) ctx.beiSchritt(art(), v0 > 3 ? 1 : 0.6);
      const auf = ctx.ruhig ? 0 : Math.abs(Math.sin(weite / 0.72 * Math.PI)) * 0.026 * wipp - Math.sin(Math.min(1, landet) * Math.PI) * 0.09, quer = ctx.ruhig ? 0 : Math.sin(weite / 0.72 * Math.PI) * 0.012 * wipp, drei = dritte || !!fest?.kamera;
      ab3 += ((drei ? 1 : 0) - ab3) * (ctx.ruhig ? 1 : 1 - Math.exp(-7 * dt)); const f = ctx.koerper; f.schritt += luft ? 0 : weg; f.g.position.set(p.x, y, p.z); { const soll = fest ? fest.blick ?? w + Math.PI : v0 > 0.4 ? Math.atan2(p.x - x0, p.z - z0) : w + Math.PI, dw = Math.atan2(Math.sin(soll - f.g.rotation.y), Math.cos(soll - f.g.rotation.y)); f.g.rotation.y += dw * (1 - Math.exp(-10 * dt)); } f.tempo = v0; ctx.pose(f, { geht: v0 > 0.25 && !luft, tempo: v0, luft, fall, landet, fest, nass }, t, dt); f.g.visible = ab3 > 0.35;
      if (fest?.kamera) { const q = fest.kamera, k = ctx.ruhig ? 1 : 1 - Math.exp(-(q.k || 5) * dt); v.set(...q.ort); if (!blickort) { blickort = kamera.position.clone(); blickziel = kamera.position.clone().add(kamera.getWorldDirection(r).clone().multiplyScalar(4)); } blickort.lerp(v, k); blickziel.lerp(v.set(...q.ziel), k); kamera.position.copy(blickort); kamera.lookAt(blickziel); kamera.updateMatrixWorld(); ziel = null; return; }
      blickort = null; kamera.rotation.set(n, w, 0, 'YXZ'); v.set(p.x + c * quer, y + AUGE + auf, p.z - s * quer);
      if (ab3 > 0.01) { kamera.getWorldDirection(r); const max = 2.9 * ab3, q = raster[p.e]; let d = 0; for (; d < max; d += 0.08) { const x = v.x - r.x * d, z = v.z - r.z * d, yy = v.y - r.y * d + 0.25 * d / 2.7; if (yy < y + 0.25 || (!p.treppe && !q.luftig(x, z, yy)) || (wo(p) && yy > (p.e ? OG : 0) + 2.7)) break; } d = Math.max(0, d - 0.18); v.addScaledVector(r, -d); v.y += 0.25 * d / 2.7; if (d < 0.7) f.g.visible = false; }
      kamera.position.copy(v); kamera.updateMatrixWorld(); if (!pause) suche();
    },
  };
  /** Decke über dem Kopf: Zimmerdecke, Galerie oder freier Himmel. */
  function decke() { const x = Math.abs(p.x); if (wo(p) === 'kapelle') return 3.6; if (p.e) return OG + 3.0; return x < AX && p.z > HZ && p.z < VZ && !(x < HX && p.z > HOF) ? OG - 0.4 : 99; }
  function art() { const x = p.x, z = p.z; return y < -0.2 ? 'wasser' : p.e || wo(p) && wo(p) !== 'kapelle' ? 'holz' : Math.abs(x) < AX && z > HZ && z < VZ || p.treppe || wo(p) ? 'stein' : z < GOLF.z2 ? 'gras' : ctx.winter ? 'schnee' : 'kies'; }
}
