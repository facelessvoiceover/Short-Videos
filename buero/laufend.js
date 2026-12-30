// Zeigt nur, was gerade läuft oder auf den Besitzer wartet: beim gewählten Agenten seine Aufträge, im Chefzimmer alle. Erledigtes erscheint nicht (Besitzer 30.12.2026).
import { neu, extern } from './dom.js';
import { fuer, gerade, gedanke, dauer } from './auftraege.js';
import { uhr } from './logik.js';

const WORT = { laeuft: 'Läuft', wartet: 'Wartet auf dich', fertig: 'Fertig', fehler: 'Nicht erledigt', still: 'Keine Rückmeldung' }, ZEICHEN = { fertig: '✓', laeuft: '', offen: '', fehler: '!', still: '?', wartet: '…' };
/** ctx: liste(), name(id), gehe(id) */
export function erstelleLaufend(wurzel, ctx) {
  const auf = new Map(); let bild = '', uhren = [];
  function schritt(s) { const li = neu('li'), d = neu('div'), m = neu('span', ZEICHEN[s.zustand], 'punkt'); li.dataset.z = s.zustand; m.setAttribute('aria-hidden', 'true'); d.append(neu('span', s.name)); if (s.text) d.append(neu('span', s.text, 'leise')); if (s.warum) d.append(neu('span', s.warum, 'warum')); for (const n of [...(s.notizen || [])].reverse()) d.append(neu('span', [n.zeit ? uhr(n.zeit) : '', n.text].filter(Boolean).join(' '), 'notiz'), ...(n.warum ? [neu('span', n.warum, 'warum')] : [])); li.append(m, d, neu('time', s.zeit ? uhr(s.zeit) : '')); if (s.zustand === 'laeuft') li.setAttribute('aria-current', 'step'); return li; }
  function karte(a, offen, wer) {
    const d = neu('details', null, 'auftrag'), kopf = neu('summary'), k = neu('div'), zeit = neu('span', '', 'leise'); d.dataset.z = a.zustand; d.open = auf.get(a.id) ?? offen; d.ontoggle = () => auf.set(a.id, d.open);
    const setz = () => { zeit.textContent = a.bis ? `${uhr(a.seit)}, nach ${dauer(a.bis - a.seit)}` : a.zustand === 'laeuft' ? `seit ${dauer(Date.now() - a.seit)}` : uhr(a.seit); }; setz(); if (a.zustand === 'laeuft') uhren.push(setz);
    k.append(neu('strong', a.titel), neu('span', [wer ? ctx.name(a.agent) : '', a.zustand === 'laeuft' ? gerade(a) : WORT[a.zustand]].filter(Boolean).join(': '), a.zustand === 'fehler' || a.zustand === 'still' ? 'rot' : ''), zeit); kopf.append(k); d.append(kopf);
    const in_ = neu('div'), ol = neu('ol', null, 'schritte'), g = gedanke(a); if (g?.jetzt) { const dl = neu('dl', null, 'denkt'); for (const [w, t] of [['Jetzt', g.jetzt], ['Weil', g.warum], ['Als Nächstes', g.dann]]) if (t) { const z = neu('div'); z.append(neu('dt', w), neu('dd', t)); dl.append(z); } in_.append(dl); } ol.append(...a.schritte.map(schritt)); in_.append(ol); if (a.antwort) in_.append(neu('p', a.antwort, a.zustand === 'fertig' ? '' : 'rot')); if (a.link) in_.append(extern('Ansehen', a.link)); in_.append(neu('p', a.wie, 'leise'));
    if (wer) { const b = neu('button', `Zu ${ctx.name(a.agent)}`); b.type = 'button'; b.onclick = () => ctx.gehe(a.agent); in_.append(b); } d.append(in_); return d;
  }
  setInterval(() => uhren.forEach(f => f()), 1000);
  return { zeige(wahl) {
    const alle = ctx.liste(), l = (wahl ? fuer(alle, wahl) : alle).filter(a => a.zustand === 'laeuft' || wahl && a.zustand === 'wartet'), neuBild = JSON.stringify([wahl, l]); if (neuBild === bild) return; bild = neuBild; uhren = [];
    const da = wurzel.contains(document.activeElement); wurzel.hidden = !l.length; const laufen = l.filter(a => a.zustand === 'laeuft').length;
    wurzel.replaceChildren(neu('h2', laufen ? (laufen === 1 ? 'Läuft gerade' : `Es laufen ${laufen} Aufträge`) : 'Wartet auf dich'), ...l.map((a, i) => karte(a, a.zustand === 'laeuft' && (!!wahl || i === 0), !wahl || wahl === 'chef'))); if (da) wurzel.querySelector('summary')?.focus({ preventScroll: true });
  } };
}
