// Zoomstufen der Villa. Reine Berechnung, getestet in villa.test.mjs.
/** Grenzen als Anteil am Abstand der Gesamtansicht: darüber ist das Dach zu, darunter fehlt es, noch näher weichen die Wände. */
export const GRENZE = [0.8, 0.52], SPIEL = 0.05;
/** 0 = alles zu, 1 = Dach offen, 2 = Wände im Blickweg weg. weit = Abstand / Abstand der Gesamtansicht. Der Spielraum verhindert Flackern an der Grenze. */
export function stufe(alt, weit) {
  if (alt === null) return weit > GRENZE[0] ? 0 : weit > GRENZE[1] ? 1 : 2;
  let s = alt; while (s < 2 && weit < GRENZE[s]) s++; while (s > 0 && weit > GRENZE[s - 1] + SPIEL) s--; return s;
}
