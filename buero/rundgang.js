// Rundgang: in der Ich-Perspektive durch Villa und Garten gehen, umsehen, Dinge benutzen. Tastatur und Maus oder zwei Daumen.
// Kennt nur Kamera, Hindernisse und Ziele. Was ein Ziel bewirkt, sagt szene.js.
import * as T from './vendor/three.module.js';
import { Raster, schritt, fuss, wo } from './begehen.js';
import { OG } from './grundriss.js';

export const AUGE = 1.62, KOERPER = 0.21; const GEHEN = 2.3, RENNEN = 4.6, REICH = 2.5, TASTE = { KeyW: 'v', ArrowUp: 'v', KeyS: 'z', ArrowDown: 'z', KeyA: 'l', KeyD: 'r', ArrowLeft: 'dl', ArrowRight: 'dr', ShiftLeft: 'rennen', ShiftRight: 'rennen' };
/** Beim Schreiben, in Dialogen und mit Strg, Alt oder Cmd gehören die Tasten nicht der Villa. */
export const tippt = e => e.ctrlKey || e.metaKey || e.altKey || !!e.target?.closest?.('input,textarea,select,[contenteditable],dialog') || !!document.querySelector('dialog[open]');
const klemm = T.MathUtils.clamp;

/** Hindernisse aus den echten Netzen lesen, damit Raster und Bild immer zusammenpassen. weg: Objekte, durch die man geht. */
export function lies(netze, weg, boden) {
  const r = new Raster(-30, -19, 60, 44.5), u = boden + 0.36, o = boden + 1.5, v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], p = new Array(9);
  const besuche = n => { if (weg.has(n) || n.userData.ziel || n.isInstancedMesh || n.isPoints || n.isLine) return; if (n.isMesh && n.geometry.attributes.position) {
    if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); const b = n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld);
    if (b.max.y > u && b.min.y < o) { const a = n.geometry.attributes.position, ix = n.geometry.index, m = ix ? ix.count : a.count; for (let i = 0; i < m; i += 3) { for (let k = 0; k < 3; k++) { const q = v[k].fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(n.matrixWorld); p[k * 3] = q.x; p[k * 3 + 1] = q.y; p[k * 3 + 2] = q.z; } if ((p[1] < u && p[4] < u && p[7] < u) || (p[1] > o && p[4] > o && p[7] > o)) continue; r.dreieck(p, u, o); } } }
    for (const c of n.children) besuche(c); };
  for (const n of netze) { n.updateWorldMatrix(true, true); besuche(n); } return r.verbreitere(KOERPER);
}

/** ctx: kamera, canvas, netze(e), weg(), ziele(), koerper (Figur), pose(f, geht, tempo, t, dt), ruhig, winter, beiHinweis({text}|null), beiSchritt(boden), beiEnde(), beiAnsicht() */
export function erstelleRundgang(ctx) {
  const { kamera, canvas } = ctx, tasten = new Set(), raster = [null, null], v = new T.Vector3(), r = new T.Vector3(), tempo = new T.Vector2();
  let an = false, p = { x: 0, z: 0, e: 0, treppe: false }, y = 0, fall = 0, w = 0, n = 0, wSoll = 0, nSoll = 0, wipp = 0, weite = 0, dritte = false, ab3 = 0, ziel = null, zeiger = false, stab = null, blick = null;
  const hol = e => raster[e] ||= lies(ctx.netze(e), ctx.weg(), e ? OG : 0);
  const schaue = (dx, dy, k) => { wSoll -= dx * k; nSoll = klemm(nSoll - dy * k, -1.35, 1.35); };
  // ---- Eingaben
  const taste = e => { if (!an || tippt(e)) return; if (TASTE[e.code]) { tasten.add(TASTE[e.code]); e.preventDefault(); } else if (e.repeat) return; else if (e.code === 'KeyE' || e.code === 'Enter' && e.target === document.body) { e.preventDefault(); benutze(); } else if (e.code === 'Space') { e.preventDefault(); if (!fall && Math.abs(y - fuss(p, ctx.winter)) < 0.05) fall = 3.1; } else if (e.code === 'KeyV') ansicht(); };
  addEventListener('keydown', taste); addEventListener('keyup', e => tasten.delete(TASTE[e.code])); addEventListener('blur', () => tasten.clear());
  document.addEventListener('pointerlockchange', () => { zeiger = document.pointerLockElement === canvas; });
  document.addEventListener('mousemove', e => { if (an && zeiger) schaue(klemm(e.movementX, -160, 160), klemm(e.movementY, -160, 160), 0.0023); });
  canvas.addEventListener('pointerdown', e => {
    if (!an) return; canvas.focus({ preventScroll: true }); if (zeiger) return benutze(); canvas.setPointerCapture?.(e.pointerId); const b = canvas.getBoundingClientRect();
    if (e.pointerType !== 'mouse' && e.clientX - b.left < b.width * 0.42 && !stab) { stab = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, weit: 0 }; ctx.beiStab?.(stab.x - b.left, stab.y - b.top, 0, 0); } else blick = { id: e.pointerId, x: e.clientX, y: e.clientY, weit: 0, maus: e.pointerType === 'mouse', k: e.pointerType === 'mouse' ? 0.0042 : 0.0058 };
  });
  canvas.addEventListener('pointermove', e => {
    if (!an) return; const b = canvas.getBoundingClientRect(); if (stab?.id === e.pointerId) { const dx = e.clientX - stab.x, dy = e.clientY - stab.y, l = Math.hypot(dx, dy), k = Math.min(1, 52 / (l || 1)); stab.dx = dx * k / 52; stab.dy = dy * k / 52; stab.weit = Math.max(stab.weit, l); ctx.beiStab?.(stab.x - b.left, stab.y - b.top, dx * k, dy * k); }
    if (blick?.id === e.pointerId) { const dx = e.clientX - blick.x, dy = e.clientY - blick.y; blick.weit += Math.hypot(dx, dy); schaue(dx, dy, blick.k); blick.x = e.clientX; blick.y = e.clientY; }
  });
  const los = e => { if (stab?.id === e.pointerId) { if (stab.weit < 8) benutze(); stab = null; ctx.beiStab?.(null); } if (blick?.id === e.pointerId) { const tipp = blick.weit < 8, maus = blick.maus; blick = null; if (!an || !tipp || e.type !== 'pointerup') return; if (maus && !ohneSperre) { try { canvas.requestPointerLock()?.catch?.(verweigert); } catch { verweigert(); } } else benutze(); } };
  addEventListener('pointerup', los); addEventListener('pointercancel', los);
  // Manche Seiten verbieten die Zeigersperre. Dann schaut man mit gedrückter Maustaste um, und ein Klick benutzt
  let ohneSperre = !canvas.requestPointerLock; const verweigert = () => { if (ohneSperre) return; ohneSperre = true; if (an) ctx.beiOhneSperre?.(); }; document.addEventListener('pointerlockerror', verweigert);
  const ansicht = () => { dritte = !dritte; ctx.beiAnsicht?.(dritte); };
  function benutze() { if (ziel) { const z = ziel; if (z.reden) loslassen(); z.tu(); } }
  const loslassen = () => { tasten.clear(); if (zeiger) document.exitPointerLock?.(); };

  /** Das nächste Ding, auf das man schaut. */
  function suche() {
    kamera.getWorldDirection(r); let best = null, punkt = 0; for (const z of ctx.ziele()) { if (Math.abs(z.p.y - (y + 1.1)) > 2) continue; v.set(z.p.x - p.x, z.p.y - (y + AUGE), z.p.z - p.z); const l = v.length(); if (l > (z.weit || REICH)) continue; const c = v.normalize().dot(r); if (c < (z.eng || 0.86)) continue; const w1 = c * 2 - l * 0.22; if (!best || w1 > punkt) { best = z; punkt = w1; } }
    if (best?.id !== ziel?.id || best?.text !== ziel?.text) ctx.beiHinweis(best ? { text: best.text } : null); ziel = best;
  }
  function stelle(q, richtung, neigung = 0) { p = { x: q.x, z: q.z, e: q.e || 0, treppe: !!q.treppe }; if (!p.treppe) { const [x, z] = hol(p.e).nahe(p.x, p.z); p.x = x; p.z = z; } y = fuss(p, ctx.winter); w = wSoll = richtung; n = nSoll = neigung; tempo.set(0, 0); fall = 0; }
  return {
    an: () => an, ort: () => p, hoehe: () => y, richtung: () => w, raum: () => wo(p), dritte: () => dritte, ansicht, benutze, loslassen, raster: hol,
    /** Bei (x, z) auf Ebene e starten, richtung im Bogenmass: 0 schaut nach hinten (−z). */
    start(q, richtung = 0, neigung = 0) { hol(0); stelle(q, richtung, neigung); an = true; ab3 = 0; ziel = null; ctx.koerper.schritt = 0; if (!raster[1]) setTimeout(() => hol(1), 400); },
    stelle, ende() { an = false; loslassen(); stab = blick = null; ziel = null; ctx.beiHinweis(null); ctx.beiStab?.(null); ctx.koerper.g.visible = false; },
    bild(dt, t) {
      const h = k => tasten.has(k) ? 1 : 0, dreh = (h('dl') - h('dr')) * 1.9 * dt; wSoll += dreh; const g = ctx.ruhig ? 1 : 1 - Math.exp(-(zeiger ? 38 : 24) * dt); w += (wSoll - w) * g; n += (nSoll - n) * g;
      let vor = h('v') - h('z') - (stab?.dy || 0), seit = h('r') - h('l') + (stab?.dx || 0); const l = Math.hypot(vor, seit); if (l > 1) { vor /= l; seit /= l; } const nass = y < -0.4, schnell = (h('rennen') || Math.hypot(stab?.dx || 0, stab?.dy || 0) > 0.97 && stab?.weit > 85 ? RENNEN : GEHEN) * (nass ? 0.5 : 1) * (p.treppe ? 0.8 : 1);
      // Tempo wächst und fällt weich, damit Anfahren und Halten nicht rucken
      const s = Math.sin(w), c = Math.cos(w), zx = (-s * vor + c * seit) * schnell, zz = (-c * vor - s * seit) * schnell, a = 1 - Math.exp(-11 * dt); tempo.x += (zx - tempo.x) * a; tempo.y += (zz - tempo.y) * a; if (tempo.length() < 0.02 && !l) tempo.set(0, 0);
      const x0 = p.x, z0 = p.z; if (tempo.lengthSq()) { if (p.treppe || p.e || Math.abs(Math.abs(p.x) - 5.7) < 1.2) hol(1); p = schritt(p, tempo.x * dt, tempo.y * dt, raster); } const weg = Math.hypot(p.x - x0, p.z - z0), v0 = weg / Math.max(dt, 1e-3);
      const b = fuss(p, ctx.winter); if (fall || y > b + 0.5) { fall -= 9.8 * dt; y += fall * dt; if (y <= b) { y = b; if (fall < -2) ctx.beiSchritt(art(), 1); fall = 0; } } else y += (b - y) * (1 - Math.exp(-15 * dt));
      weite += weg; wipp += (Math.min(1, v0 / GEHEN) - wipp) * (1 - Math.exp(-8 * dt)); if (Math.floor(weite / 0.72) !== Math.floor((weite - weg) / 0.72) && !fall) ctx.beiSchritt(art(), v0 > 3 ? 1 : 0.6);
      const auf = ctx.ruhig ? 0 : Math.abs(Math.sin(weite / 0.72 * Math.PI)) * 0.026 * wipp, quer = ctx.ruhig ? 0 : Math.sin(weite / 0.72 * Math.PI) * 0.012 * wipp;
      ab3 += ((dritte ? 1 : 0) - ab3) * (ctx.ruhig ? 1 : 1 - Math.exp(-7 * dt)); const f = ctx.koerper; f.schritt += weg; f.g.position.set(p.x, y, p.z); { const soll = v0 > 0.4 ? Math.atan2(p.x - x0, p.z - z0) : w + Math.PI, dw = Math.atan2(Math.sin(soll - f.g.rotation.y), Math.cos(soll - f.g.rotation.y)); f.g.rotation.y += dw * (1 - Math.exp(-10 * dt)); } ctx.pose(f, v0 > 0.25, t, dt); f.g.visible = ab3 > 0.35;
      kamera.rotation.set(n, w, 0, 'YXZ'); v.set(p.x + c * quer, y + AUGE + auf, p.z - s * quer);
      if (ab3 > 0.01) { kamera.getWorldDirection(r); const max = 2.7 * ab3, q = hol(p.e); let d = 0; for (; d < max; d += 0.08) { const x = v.x - r.x * d, z = v.z - r.z * d, yy = v.y - r.y * d + 0.25 * d / 2.7; if (yy < y + 0.25 || (!p.treppe && !q.luftig(x, z)) || (wo(p) && yy > y + 2.6)) break; } d = Math.max(0, d - 0.18); v.addScaledVector(r, -d); v.y += 0.25 * d / 2.7; if (d < 0.7) f.g.visible = false; }
      kamera.position.copy(v); kamera.updateMatrixWorld(); suche();
    },
  };
  function art() { const x = p.x, z = p.z; return y < -0.2 ? 'wasser' : p.e || wo(p) && wo(p) !== 'kapelle' ? 'holz' : Math.abs(x) < 14 && z > -13 && z < 8 || p.treppe || wo(p) ? 'stein' : ctx.winter ? 'schnee' : 'kies'; }
}
