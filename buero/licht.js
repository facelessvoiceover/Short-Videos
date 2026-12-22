// Licht nach echter Zürcher Uhrzeit. Reine Berechnung, getestet in logik.test.mjs.
const PHASE = {
  nacht: { himmel: ['#0d1626', '#1d2c44', '#3a4560'], berge: ['#1b2638', '#141d2b', '#0e1520'], sonne: 0x9fb4e0, kraft: 0.55, hemi: 0x8c98b8, hell: 0.5, umgebung: 0.16, grund: '#2a2320', text: '#f6ecdb', lampe: 2.6, nacht: true },
  daemmerung: { himmel: ['#5d6d92', '#d99a7a', '#f6cf9b'], berge: ['#8a7488', '#665a6e', '#483f4c'], sonne: 0xffb27a, kraft: 2.3, hemi: 0xf0cdb4, hell: 0.95, umgebung: 0.3, grund: '#8f5a45', text: '#fff3e2', lampe: 1.7 },
  tag: { himmel: ['#8db9d6', '#c3dbe6', '#f0efe4'], berge: ['#a9bcc6', '#7f98a0', '#617a68'], sonne: 0xfff0d6, kraft: 3.1, hemi: 0xffffff, hell: 1.35, umgebung: 0.45, grund: '#ddd2c0', text: '#2b211a', lampe: 0.6 },
};
/** Sonnenauf- und -untergang für die Schweiz, grob über das Jahr (Ortszeit in Stunden). */
export function sonnenzeiten(datum) {
  const t = Math.floor((datum - Date.UTC(datum.getUTCFullYear(), 0, 0)) / 864e5), c = Math.cos((t + 10) / 365 * 2 * Math.PI);
  return { auf: 6.8 + 1.3 * c, unter: 19.05 - 2.35 * c };
}
export function phase(datum) {
  const [h, m] = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(datum).split(':').map(Number), s = h + m / 60, { auf, unter } = sonnenzeiten(datum);
  return s < auf - 0.6 || s > unter + 0.7 ? 'nacht' : s < auf + 0.8 || s > unter - 0.8 ? 'daemmerung' : 'tag';
}
export const licht = datum => PHASE[phase(datum)];
