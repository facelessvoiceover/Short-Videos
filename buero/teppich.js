// Orientteppich als gemalte Fläche: Medaillon, Eckstücke, Ranken und drei Borten. Ein Viertel wird gezeichnet und gespiegelt, danach folgen Knoten und Farbstreifen.
import * as T from './vendor/three.module.js';
import { textur } from './bauteile.js';

const hsl = (h, s, l, a = 1) => `hsl(${h} ${s}% ${l}% / ${a})`;
/** f: Grundfarbe des Zimmers, verh: Breite zu Tiefe, hell: heller Teppich mit leisen Farben. */
export function teppichbild(f, verh, hell = false, wie = textur) {
  const B = 1024, H = Math.round(B / verh / 2) * 2, q = {}; new T.Color(f).getHSL(q); const h = Math.round(q.h * 360), w = (h + 200) % 360, s = Math.min(44, q.s * 100 * 0.85), m = Math.min(20, q.s * 100 * 0.5);
  const grund = hell ? hsl(h, m, 70) : hsl(h, s, 24), tief = hell ? hsl(h, m, 54) : hsl(w, 26, 17), creme = hell ? hsl(38, 30, 84) : hsl(38, 34, 72), gold = hell ? hsl(34, 30, 62) : hsl(34, 40, 48), rost = hell ? hsl(h, m * 1.2, 60) : hsl(12, 44, 34), blau = hell ? hsl(w, 14, 62) : hsl(206, 22, 42), gruen = hell ? hsl(90, 12, 60) : hsl(82, 18, 34);
  return wie(B, H, c => {
    let z = 4242 + f % 977; const zu = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const bluete = (x, y, r, a, b, n = 6) => { for (const [R, F2, m] of [[r, a, n], [r * 0.62, b, n], [r * 0.26, gold, 0]]) { c.fillStyle = F2; c.beginPath(); if (!m) c.arc(x, y, R, 0, 7); else for (let i = 0; i <= 40; i++) { const t = i / 40 * 6.2832, k = R * (0.72 + 0.28 * Math.abs(Math.cos(t * m / 2))); c.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); } c.fill(); } };
    const blatt = (x, y, r, l, F2) => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = F2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); c.fill(); c.restore(); };
    const borte = (a, d, F2, muster) => { c.fillStyle = F2; c.fillRect(a, a, B - 2 * a, H - 2 * a); const m = a + d / 2; for (const [l, sx] of [[B - 2 * m, 1], [H - 2 * m, 0]]) { const n = Math.round(l / (d * muster[1]) / 2) * 2; for (let i = 0; i <= n; i++) for (const g of [0, 1]) { const u = m + i * l / n; muster[0](sx ? u : g ? B - m : m, sx ? (g ? H - m : m) : u, i, sx); } } };
    const strich = (a, d, F2) => { c.fillStyle = F2; c.fillRect(a, a, B - 2 * a, H - 2 * a); return a + d; };
    let a = strich(0, 12, tief); a = strich(a, 5, gold);
    borte(a, 26, rost, [(x, y, i) => { c.fillStyle = i % 2 ? creme : blau; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 8, y); c.lineTo(x, y + 8); c.lineTo(x - 8, y); c.fill(); }, 0.95]); a += 26; a = strich(a, 5, creme);
    borte(a, 74, tief, [(x, y, i, sx) => { if (i % 2) bluete(x, y, 27, rost, creme, 8); else { bluete(x, y, 17, blau, creme, 5); } for (const v of [-1, 1]) { const dx = sx ? v * 26 : v * 14, dy = sx ? v * 14 : v * 26; blatt(x + dx * 0.7, y + dy * 0.7, Math.atan2(dy, dx) + 0.5, 21, gruen); blatt(x + dx * 0.7, y - dy * 0.7, Math.atan2(-dy, dx) - 0.5, 18, gold); } }, 0.82]); a += 74; a = strich(a, 5, creme);
    borte(a, 22, rost, [(x, y, i) => { c.fillStyle = i % 2 ? gold : creme; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); }, 0.9]); a += 22; a = strich(a, 4, gold); c.fillStyle = grund; c.fillRect(a, a, B - 2 * a, H - 2 * a);
    // Feld: ein Viertel, viermal gespiegelt
    c.save(); c.beginPath(); c.rect(a, a, B - 2 * a, H - 2 * a); c.clip(); const X = B / 2 - a, Y = H / 2 - a, saat = z;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { z = saat; c.save(); c.translate(B / 2, H / 2); c.scale(sx, sy);
      for (let i = 0; i < 9; i++) { let x = zu() * X, y = zu() * Y, r = zu() * 6.28; c.strokeStyle = gruen; c.lineWidth = 2.2; for (let j = 0; j < 26; j++) { const nx = x + Math.cos(r) * 9, ny = y + Math.sin(r) * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; r += 0.16 * (i % 2 ? 1 : -1) + (zu() - 0.5) * 0.16; if (j % 5 === 2) blatt(x, y, r + (j % 2 ? 1 : -1), 17, j % 3 ? gruen : gold); if (j % 11 === 7) bluete(x, y, 9 + zu() * 6, [creme, blau, rost][(i + j) % 3], [rost, creme, gold][(i + j) % 3], 5); } }
      const stern = (cx, cy, rx, ry, n, F2) => { c.fillStyle = F2; c.beginPath(); for (let i = 0; i <= 96; i++) { const t = i / 96 * 6.2832, k = 0.84 + 0.16 * Math.abs(Math.cos(t * n / 2)); c.lineTo(cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k); } c.fill(); };
      const e = Math.min(X, Y); stern(X, Y, e * 0.86, e * 0.72, 16, creme); stern(X, Y, e * 0.82, e * 0.68, 16, rost); stern(X, Y, e * 0.5, e * 0.42, 12, tief); for (let i = 0; i < 5; i++) { const t = Math.PI + 0.16 + i * 0.31; bluete(X + Math.cos(t) * e * 0.64, Y + Math.sin(t) * e * 0.54, 13, creme, blau, 6); blatt(X + Math.cos(t + 0.15) * e * 0.62, Y + Math.sin(t + 0.15) * e * 0.52, t, 18, gruen); }
      if (sx > 0 && sy > 0) { const E2 = e * 0.78; for (const v of [-1, 1]) { stern(v * E2 * 1.32, 0, E2 * 0.2, E2 * 0.15, 6, creme); stern(v * E2 * 1.32, 0, E2 * 0.16, E2 * 0.115, 6, tief); } stern(0, 0, E2 * 1.16, E2 * 0.86, 16, creme); stern(0, 0, E2 * 1.12, E2 * 0.82, 16, tief); stern(0, 0, E2 * 0.8, E2 * 0.6, 12, rost); stern(0, 0, E2 * 0.44, E2 * 0.34, 10, creme); stern(0, 0, E2 * 0.4, E2 * 0.3, 10, grund); bluete(0, 0, E2 * 0.2, creme, rost, 8); for (let i = 0; i < 16; i++) { const t = i / 16 * 6.2832; bluete(Math.cos(t) * E2 * 0.94, Math.sin(t) * E2 * 0.69, 12, i % 2 ? creme : blau, rost, 6); } for (let i = 0; i < 12; i++) { const t = i / 12 * 6.2832 + 0.26; bluete(Math.cos(t) * E2 * 0.6, Math.sin(t) * E2 * 0.45, 11, i % 2 ? gold : creme, tief, 5); blatt(Math.cos(t + 0.26) * E2 * 0.5, Math.sin(t + 0.26) * E2 * 0.38, t + 0.26, 26, gruen); } }
      c.restore(); }
    c.restore();
    // Handarbeit: Streifen aus leicht anderer Wolle, dazu Knoten, abgetretene Stellen
    for (let y = 0; y < H;) { const d = 3 + zu() * 26; c.fillStyle = zu() < 0.5 ? `rgb(255 235 205 / ${zu() * 0.07})` : `rgb(10 5 0 / ${zu() * 0.11})`; c.fillRect(0, y, B, d); y += d; }
    for (let i = 0; i < 26000; i++) { c.fillStyle = zu() < 0.55 ? 'rgb(0 0 0 / .10)' : 'rgb(255 240 215 / .08)'; c.fillRect(zu() * B, zu() * H, 1.4, 3); }
    for (let i = 0; i < 5; i++) { const x = zu() * B, y = zu() * H, r = 90 + zu() * 160, v = c.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, 'rgb(225 205 175 / .10)'); v.addColorStop(1, 'rgb(225 205 175 / 0)'); c.fillStyle = v; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
}
