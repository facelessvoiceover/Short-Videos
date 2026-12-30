// Ablage: alles, was zu einer Folge erzeugt wurde (Bilder, Clips, Stimmen, kleine Fassung des Videos). nl.py ablage baut sie, hier wird sie geladen und behalten.
const KORB = 'northloom-korb', bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
/** Kennung «J1F08/b03» in Folge und Teil. */
export const zerlege = q => { const i = String(q).indexOf('/'); return [q.slice(0, i), q.slice(i + 1)]; };

/** docs(): { J1F08: { stoff, clips?, film?, dauer? } }, die Werte sind Asset-Kennungen */
export function erstelleAblage(docs) {
  const da = new Map(); let korb = [];
  try { const k = JSON.parse(localStorage.getItem(KORB)); if (Array.isArray(k)) korb = k.filter(q => typeof q === 'string' && q.includes('/')).slice(0, 40); } catch { /* ohne Speicher bleibt die Auswahl bis zum Neuladen */ }
  const merke = () => { try { localStorage.setItem(KORB, JSON.stringify(korb)); } catch { /* siehe oben */ } };
  /** Jede Datei einmal laden. Scheitert es, darf man es nochmals versuchen. */
  function einmal(asset, tu) { let p = da.get(asset); if (!p) { p = (async () => { const a = await fetch(`/_blob/${encodeURIComponent(asset)}`); if (!a.ok) throw new Error(`Datei nicht lesbar (${a.status})`); return tu(a); })(); da.set(asset, p); p.catch(() => da.delete(asset)); } return p; }
  const url = async a => URL.createObjectURL(await a.blob());
  const hole = (folge, was) => { const x = docs()[folge]?.[was]; return x ? einmal(x, url) : Promise.reject(new Error('Dieses Video liegt nicht in der Ablage.')); };
  const fertig = {};                                         // geladener Stoff pro Folge, für Vorschau und Prüfung ohne Warten
  async function stoff(folge) {
    const e = docs()[folge]; if (!e?.stoff) throw new Error(`${folge} liegt nicht in der Ablage.`);
    return einmal(e.stoff, async a => {
      const d = await a.json(); if (d.folge !== folge || !Array.isArray(d.teile)) throw new Error('Ablage gehört zu einer anderen Folge');
      for (const t of d.teile) { t.q = `${folge}/${t.id}`; if (t.jpg) { t.bild = URL.createObjectURL(new Blob([bytes(t.jpg)], { type: 'image/jpeg' })); delete t.jpg; } if (t.mp3) t.mp3 = bytes(t.mp3); }
      return (fertig[folge] = d);
    });
  }
  const finde = q => { const [f, id] = zerlege(q); return fertig[f]?.teile.find(t => t.id === id) || null; };
  return {
    folgen: () => Object.keys(docs()).filter(f => docs()[f].stoff).sort(), doc: f => docs()[f], stoff, finde, film: f => hole(f, 'film'), clips: f => hole(f, 'clips'), datei: asset => einmal(asset, url),
    /** Alles laden, was eine Liste braucht. */
    async fuer(liste) { await Promise.all([...new Set([...liste.teile, ...liste.ueber].filter(x => x.q).map(x => zerlege(x.q)[0]))].map(f => stoff(f).catch(() => null))); },
    index: () => Object.fromEntries(Object.values(fertig).flatMap(d => d.teile.map(t => [t.q, [t.art, t.sek ?? null]]))),
    korb: () => korb, lege(q) { if (!korb.includes(q)) { korb = [...korb, q].slice(-40); merke(); } }, nimm(q) { korb = korb.filter(x => x !== q); merke(); },
  };
}
