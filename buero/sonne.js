// Echter Stand der Sonne über Zürich. Reine Berechnung, getestet in natur.test.mjs.
const R = Math.PI / 180, BREITE = 47.37 * R, LAENGE = 8.54;
/** Höhe über dem Horizont und Himmelsrichtung ab Nord über Ost, beides in Grad. */
export function sonnenstand(d) {
  const n = (d - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.528 + 0.9856003 * n) * R, la = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.44 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(la), Math.cos(la)), de = Math.asin(Math.sin(e) * Math.sin(la)), H = ((18.697374558 + 24.06570982441908 * n) * 15 + LAENGE) * R - ra;
  return { hoehe: Math.asin(Math.sin(BREITE) * Math.sin(de) + Math.cos(BREITE) * Math.cos(de) * Math.cos(H)) / R, richtung: (Math.atan2(-Math.sin(H), Math.tan(de) * Math.cos(BREITE) - Math.sin(BREITE) * Math.cos(H)) / R + 360) % 360 };
}
const MOND = [-0.405, 0.714, 0.571], FLACH = 9;
/** Lichtrichtung in der Szene (Norden = −z, Osten = +x), Stärke und Wärme. Nachts scheint der Mond von schräg vorn. */
export function sonnenlicht(d, nacht) {
  if (nacht) return { zur: MOND, kraft: 1, warm: 0 };
  const { hoehe, richtung } = sonnenstand(d), h = Math.max(FLACH, hoehe) * R, a = richtung * R, k = v => Math.min(1, Math.max(0, v));
  return { zur: [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)], kraft: 0.3 + 0.7 * k((hoehe + 2) / 12), warm: 1 - k((hoehe - 3) / 27) };
}
