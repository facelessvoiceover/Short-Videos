// Kamerafahrten im Bogen um die Villa. Reine Berechnung: Punkte als [x, y, z].
const weich = t => t * t * t * (t * (6 * t - 15) + 10);
const pol = p => ({ w: Math.atan2(p[0], p[2]), r: Math.hypot(p[0], p[2]), y: p[1] });
export function fahrt(von, nach) {
  const a = pol(von.ort), b = pol(nach.ort), dw = Math.atan2(Math.sin(b.w - a.w), Math.cos(b.w - a.w));
  const weit = Math.min(1, Math.hypot(...von.mitte.map((v, i) => v - nach.mitte[i])) / 12), bauch = Math.max(a.r, b.r) < 20 ? 3 + Math.abs(dw) * 4 + weit * 5 : Math.abs(dw) * 2;
  return t => {
    const k = weich(Math.min(1, Math.max(0, t))), h = Math.sin(Math.PI * k), w = a.w + dw * k, r = a.r + (b.r - a.r) * k + bauch * h * (weit > 0.02 ? 1 : 0);
    return { ort: [Math.sin(w) * r, a.y + (b.y - a.y) * k + bauch * 0.55 * h * (weit > 0.02 ? 1 : 0), Math.cos(w) * r], mitte: von.mitte.map((v, i) => v + (nach.mitte[i] - v) * k) };
  };
}
