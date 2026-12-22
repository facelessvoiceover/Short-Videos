// Arbeitsplatz Prüfer: Checkliste pro Folge aus «nl.py bericht». Nur lesen: kein Durchwinken von Hand.
import { neu, feld } from './dom.js';
import { uhr } from './logik.js';

const WORT = { fehler: ['✕', 'Fehler'], warnung: ['!', 'Warnung'], ok: ['✓', 'Bestanden'], offen: ['–', 'Nicht aufgezeichnet'] }, RANG = Object.keys(WORT);
/** Alle Punkte als [Gruppe, Punkt, Zustand, Text]. Ein unbekannter Zustand gilt nie als bestanden. */
export const punkte = b => [...(b?.punkte || []), ...(b?.punkte?.length ? (b.sicht?.length ? b.sicht.map(([n, ...x]) => ['Sichtprüfung', n, ...x]) : [['Sichtprüfung', 'Zweite Kontrolle am Bild', 'offen', '']]) : [])].map(([g, n, z, t]) => [String(g), String(n), WORT[z] ? z : 'offen', String(t || '')]);
/** Gesamturteil in einem Satz. Reine Berechnung. */
export function urteil(b) {
  const l = punkte(b), n = z => l.filter(x => x[2] === z).length, f = n('fehler'), w = n('warnung'), o = n('offen');
  if (!l.length) return { zustand: 'offen', text: 'noch nicht geprüft' };
  if (b.alt) return { zustand: 'offen', text: 'neu erstellt, noch nicht wieder geprüft' };
  if (f) return { zustand: 'fehler', text: `${f} Fehler${w ? `, ${w} ${w === 1 ? 'Warnung' : 'Warnungen'}` : ''}` };
  const t = w ? `${w} ${w === 1 ? 'Warnung' : 'Warnungen'}, keine Fehler` : o ? `${n('ok')} Punkte bestanden, keine Fehler` : 'alles bestanden';
  return { zustand: w ? 'warnung' : o ? 'offen' : 'ok', text: o ? `${t}, ${o} nicht aufgezeichnet` : t };
}
/** Fehler, die noch offen sind: neuster Bericht der Folge, höchstens zwei Wochen alt. */
export const offeneFehler = (berichte, jetzt = new Date()) => Object.values(berichte).filter(b => !b.nachtraeglich && urteil(b).zustand === 'fehler' && jetzt - Date.parse(b.zeit) < 14 * 864e5);

/** ctx: plan(), berichte() */
export function erstellePruefer(wurzel, ctx) {
  const z = { id: '' };
  function zeichne() {
    const b = ctx.berichte(), l = ctx.plan().filter(f => b[f.id]).sort((a, c) => (a.datum < c.datum ? 1 : -1)), f = l.find(x => x.id === z.id) || l[0];
    if (!f) return wurzel.replaceChildren(neu('h2', 'Prüfliste'), neu('p', 'Noch keine Folge geprüft. Nach der nächsten Produktion steht hier das Ergebnis.'));
    const d = b[f.id], u = urteil(d), alle = punkte(d), s = neu('select'); for (const x of l) s.append(Object.assign(neu('option', `${x.label}, ${{ ok: 'bestanden', warnung: 'Warnung', fehler: 'Fehler', offen: 'unvollständig' }[urteil(b[x.id]).zustand]}`), { value: x.id })); s.value = f.id; s.onchange = () => { z.id = s.value; zeichne(); };
    const teile = [neu('h2', `${f.label}: ${u.text}`, u.zustand === 'fehler' ? 'rot' : ''), neu('p', `«${f.titel}», Stand ${new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'numeric' }).format(new Date(d.zeit))} ${uhr(new Date(d.zeit))}${d.minuten ? `, ${String(d.minuten).replace('.', ',')} Minuten` : ''}`, 'leise')];
    if (d.nachtraeglich) teile.push(neu('p', 'Diese Folge entstand vor dem Büro. Video und Texte sind nachträglich gemessen, der Rest wurde damals nicht aufgezeichnet.', 'leise'));
    if (d.alt) teile.push(neu('p', 'Das Video wurde nach dieser Prüfung neu erstellt. Die Liste zeigt noch das alte.', 'rot')); else if (d.sicht_alt) teile.push(neu('p', 'Die Sichtprüfung gilt noch dem Video vor dem letzten Schnitt.', 'rot'));
    for (const g of new Set(alle.map(x => x[0]))) {
      const ul = neu('ul', null, 'pruefliste'); for (const [, n, zu, t] of alle.filter(x => x[0] === g).sort((a, c) => RANG.indexOf(a[2]) - RANG.indexOf(c[2]))) {
        const li = neu('li'), m = neu('span', WORT[zu][0], 'marke'), r = neu('div'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', WORT[zu][1]); li.dataset.z = zu; r.append(neu('span', n)); if (t || zu !== 'ok') r.append(neu('span', zu === 'ok' ? t : zu === 'offen' ? WORT.offen[1] : `${WORT[zu][1]}: ${t}`, zu === 'fehler' ? 'rot' : 'leise')); li.append(m, r); ul.append(li); }
      teile.push(neu('h3', g), ul);
    }
    if (l.length > 1) teile.splice(1, 0, feld('Folge', s)); teile.push(neu('p', 'Bei einem Fehler wird nie hochgeladen. Warnungen halten die Folge nicht auf.', 'leise')); wurzel.replaceChildren(...teile);
  }
  return { zeige: zeichne, waehle(id) { z.id = id; }, ruhig: () => document.activeElement?.tagName !== 'SELECT' || !wurzel.contains(document.activeElement) };
}
