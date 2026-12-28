// Wer macht wann was: Arbeit, Mappe weitergeben, Pausen. Reine Logik, ohne 3D.
import { AGENTEN, PAUSE, RAUM, KATZE } from './grundriss.js';
const MIN = 60e3, KETTE = ['plan', 'credits', 'skript', 'studio', 'schnitt', 'pruefung', 'upload'];
const AKTIV = ['arbeitet', 'problem', 'stumm', 'wartet'];
export const HAT_MAPPE = id => !!RAUM[id]?.u;

export function erstelleLeben({ zufall = Math.random } = {}) {
  const wer = Object.fromEntries(AGENTEN.map(id => [id, { pause: null, bis: 0 }]));
  const katze = { ort: KATZE[0], bis: 0 };
  let mappe = { bei: null, traeger: null }, vorher = null, wetter = false, winter = false;
  /** Draussen nur bei klarem Wetter, im Winter nur dort, wo Schnee liegt, und nur kurz. */
  const geht = p => !p.draussen || (!wetter && (!winter || !!p.winter));
  const belegt = ausser => new Set(AGENTEN.filter(i => i !== ausser).map(i => wer[i].pause).filter(Boolean));
  function neuerPlatz(id, jetzt) {
    const zu = belegt(id), frei = Object.keys(PAUSE).filter(n => n !== wer[id].pause && !zu.has(n) && geht(PAUSE[n]));
    // Gespräche suchen Gesellschaft: ein Platz neben jemandem zählt doppelt
    const nah = frei.filter(n => PAUSE[n].art === 'reden' && [...zu].some(z => z !== n && z[0] === n[0] && PAUSE[z].art === 'reden')), l = [...frei, ...nah, ...nah];
    const n = l[Math.floor(zufall() * l.length)] ?? wer[id].pause; Object.assign(wer[id], { pause: n, bis: jetzt + (winter && PAUSE[n]?.draussen ? 1.2 + zufall() * 0.8 : 2 + zufall() * 3) * MIN });
  }
  /** Ziele aller Figuren. taetig = erledigt einen Auftrag, gehört aber nicht zur Kette der Serie. an: Rollenzustände, wahl: angetippter Agent. */
  function schritt(jetzt, rollen, { wahl = null, schlechtesWetter = false, winter: kalt = false, ruhig = false } = {}) {
    wetter = schlechtesWetter; winter = kalt;
    const aktiv = KETTE.findLast(id => AKTIV.includes(rollen[id]?.zustand)) || null;
    if (aktiv !== vorher) {
      const folgt = vorher && aktiv && KETTE.indexOf(aktiv) === KETTE.indexOf(vorher) + 1;   // sonst liegt die Mappe sofort richtig
      mappe = !aktiv ? { bei: null, traeger: null } : folgt && !ruhig && !mappe.traeger ? { bei: vorher, traeger: vorher, ziel: aktiv } : { bei: aktiv, traeger: null };
      vorher = aktiv;
    }
    const ziele = {};
    for (const id of AGENTEN) {
      const z = rollen[id]?.zustand || 'pause', w = wer[id];
      if (mappe.traeger === id) { ziele[id] = { ort: `u:${mappe.ziel}`, art: 'bringt' }; w.pause = null; continue; }
      if (AKTIV.includes(z) || z === 'taetig' || wahl === id) { ziele[id] = { ort: `a:${id}`, art: z === 'arbeitet' || z === 'taetig' ? 'arbeit' : z === 'stumm' ? 'traurig' : z === 'problem' || z === 'wartet' ? 'ruft' : 'da' }; w.pause = null; continue; }
      if (!w.pause || jetzt >= w.bis || !geht(PAUSE[w.pause])) neuerPlatz(id, jetzt);
      ziele[id] = { ort: `p:${w.pause}`, art: (winter && PAUSE[w.pause].winter) || PAUSE[w.pause].art, platz: PAUSE[w.pause] };
    }
    if (jetzt >= katze.bis) { const l = KATZE.filter(k => k !== katze.ort && !((wetter || winter) && k === 'z:brunnen')); katze.ort = l[Math.floor(zufall() * l.length)]; katze.bis = jetzt + (3 + zufall() * 4) * MIN; }
    return { ziele, mappe, aktiv, katze: katze.ort };
  }
  return { schritt, abgegeben() { if (mappe.traeger) mappe = { bei: mappe.ziel, traeger: null }; } };
}
/** Ist jemand am Nachbarplatz da, wird geredet, sonst nur geschaut. */
export const partner = (n, besetzt) => besetzt.find(b => b !== n && b[0] === n[0] && PAUSE[b].art === 'reden' && PAUSE[n].art === 'reden') || null;
