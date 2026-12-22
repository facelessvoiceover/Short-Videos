// Laufwege im Loft: immer über Gang und Treppe, nie durch Möbel oder Glas. Reine Berechnung, ohne 3D.
export const GALERIE = 2.4, TREPPE = -13.6;
const EBENE = { 0: 4.3, [GALERIE]: -3.5 };                       // z des Gangs pro Ebene
export const sitzplatz = p => [p.x, p.y, p.z - 0.95];
export const pausenplatz = p => [p.pause.x, p.pause.y, p.pause.z];
const amTisch = p => [[p.x - 1.5, p.y, EBENE[p.y]], [p.x - 1.5, p.y, p.z - 0.95], sitzplatz(p)];
const zurPause = p => { const q = p.pause, zu = q.zu ? q.zu.map(([x, z]) => [x, q.y, z]) : [[q.x, q.y, EBENE[q.y]]]; return [...zu, pausenplatz(p)]; };
const TREPPAB = [[TREPPE, GALERIE, -3.5], [TREPPE, GALERIE, -2.4], [TREPPE, 0, 2.3], [TREPPE, 0, 4.3]];
/** Punkte vom jetzigen Ort zum Ziel, ort: 'tisch' oder 'pause'. */
export function weg(p, ziel) {
  const hin = ziel === 'tisch', start = (hin ? zurPause(p) : amTisch(p)).reverse().slice(1), ende = hin ? amTisch(p) : zurPause(p);
  const von = hin ? p.pause.y : p.y, nach = hin ? p.y : p.pause.y;
  return [...start, ...(von > nach ? TREPPAB : von < nach ? [...TREPPAB].reverse() : []), ...ende];
}
