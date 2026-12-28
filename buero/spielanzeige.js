// Anzeige für Golf, Basketball und Boccia über dem Bild: Stand, Kraftbalken mit Marke, Karte und Knöpfe für den Daumen.
import { neu } from './dom.js';

const GRUEN = 0.05;
/** wurzel: leeres Element im Bild. spiel(): die Bedienung aus sport.js. grob: Touchgerät. */
export function erstelleSpielanzeige(wurzel, { spiel, grob = false }) {
  const kopf = neu('div', null, 'sp-kopf'), titel = neu('strong'), zahl = neu('span', '', 'sp-zahl'), text = neu('span', '', 'sp-text'), karte = neu('ol', null, 'sp-karte'), unten = neu('div', null, 'sp-unten'), balken = neu('div', null, 'sp-balken'), voll = neu('i'), marke = neu('b'), hilfe = neu('p', '', 'sp-hilfe'), leiste = neu('div', null, 'reihe');
  text.setAttribute('role', 'status'); balken.setAttribute('aria-hidden', 'true'); balken.append(voll, marke); kopf.append(titel, zahl, text, karte);
  const taste = (t, name) => { const b = neu('button', t); b.type = 'button'; if (name) b.setAttribute('aria-label', name); return b; };
  /** Knopf, der wirkt, solange man ihn hält. */
  const halte = (b, tu) => { const los = () => { if (b.dataset.an) { delete b.dataset.an; tu(false); } }; b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } b.dataset.an = 1; tu(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, los); b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
  const links = halte(taste('‹', 'Nach links zielen'), an => spiel()?.zielen(an ? -1 : 0)), rechts = halte(taste('›', 'Nach rechts zielen'), an => spiel()?.zielen(an ? 1 : 0)), wahl = taste(''), los = halte(taste('', ''), an => spiel()?.knopf(an)), schluss = taste('Aufhören');
  los.className = 'haupt sp-los'; wahl.onclick = () => spiel()?.schlaegerWechsel(1); schluss.onclick = () => spiel()?.ende(); leiste.append(links, rechts, wahl, los); schluss.classList.add('sp-schluss'); unten.append(balken, leiste, hilfe); wurzel.append(kopf, schluss, unten); wurzel.hidden = true;
  const setz = (e, t) => { if (e.textContent !== t) e.textContent = t; }; let kartenBild = '';
  return {
    /** o: Meldung aus sport.js oder null, wenn kein Spiel läuft. */
    zeige(o) {
      wurzel.hidden = !o; wurzel.parentElement?.classList.toggle('spielt', !!o); if (!o) return;
      wurzel.dataset.art = o.art; setz(titel, o.titel); setz(zahl, o.zahl); setz(text, o.text); setz(hilfe, o.tasten); hilfe.hidden = grob;
      balken.hidden = o.kraft == null; if (o.kraft != null) { voll.style.transform = `scaleX(${o.kraft})`; marke.hidden = o.marke == null; if (o.marke != null) { marke.style.left = `${o.marke * 100}%`; balken.dataset.gut = Math.abs(o.kraft - o.marke) < GRUEN; } else balken.dataset.gut = false; }
      links.hidden = rechts.hidden = !grob || o.art === 'ball'; wahl.hidden = !o.wahl; if (o.wahl) { setz(wahl, o.wahl); wahl.setAttribute('aria-label', `Schläger wechseln, jetzt ${o.wahl}`); } los.hidden = !o.knopf || (!grob && o.knopf !== 'Neue Runde'); if (o.knopf) setz(los, o.knopf);
      const k = JSON.stringify(o.karte || o.serie || 0); if (k !== kartenBild) { kartenBild = k; karte.replaceChildren(...(o.karte || []).map(x => { const li = neu('li'); li.append(neu('span', `Bahn ${x.nr}`), neu('span', `${x.n}`), neu('span', `Par ${x.par}`)); li.dataset.gut = x.n <= x.par; return li; }), ...(o.serie > 1 ? [neu('li', `${o.serie} Treffer in Folge`)] : [])); } karte.hidden = !karte.childElementCount;
    },
  };
}
