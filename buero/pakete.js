// Pakete der Folgen (Bilder, Ton, Untertitel, Texte): nl.py paket baut sie, hier werden sie geladen und behalten.
export function erstellePakete(geaendert) {
  let liste = []; const da = new Map(); let ton = null;
  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  async function hole(folge) {
    const e = liste.find(x => x.id === folge); if (!e) return null; const alt = da.get(folge); if (alt?.asset === e.asset) return alt.p;
    const p = (async () => {
      const a = await fetch(`/_blob/${encodeURIComponent(e.asset)}`); if (!a.ok) throw new Error(`Paket nicht lesbar (${a.status})`); const d = await a.json();
      if (d.folge !== folge) throw new Error('Paket gehört zu einer anderen Folge');
      for (const s of Object.values(d.szenen)) { s.bild = URL.createObjectURL(new Blob([bytes(s.jpg)], { type: 'image/jpeg' })); s.mp3 = bytes(s.mp3); delete s.jpg; }
      return d;
    })();
    da.set(folge, { asset: e.asset, p }); p.catch(() => da.delete(folge)); return p;
  }
  /** Ton einer Szene als Puffer; der AudioContext entsteht erst nach einem Klick. */
  const kontext = () => (ton ||= new AudioContext());
  const puffer = async s => (s.puffer ||= await kontext().decodeAudioData(s.mp3.slice().buffer));
  return { setze(l) { liste = l.filter(x => x.asset); geaendert(); }, liste: () => liste, stand: f => liste.find(x => x.id === f), hole, kontext, puffer };
}
