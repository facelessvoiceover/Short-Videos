// Verbindet Daten (geplante Aufgaben, Meldungen), Bedienung und Szene. Fremde Werte nur mit textContent.
import { ROLLEN, NEUE, ableiten, sperre, leseZeitplan, baueZeitplan, klartext, naechste, istSerie, istAusfuehrer, istShop, laeuftAufgabe, tag, uhr } from './logik.js';
import { wende, produktion, auftragstext } from './plan.js';
import { erstellePublisher, WINDSOR } from './publisher.js';
import { erstelleKalender } from './kalender.js';
import { knopf as taste, reihe } from './dom.js';
import { erstellePakete } from './pakete.js';
import { erstelleSchneideraum } from './filmschnitt.js';
import { erstelleAblage } from './ablage.js';
import { erstelleStudio } from './studio.js';
import { erstelleAutor } from './autor.js';
import { erstelleBuchhalter } from './buchhalter.js';
import { erstellePruefer } from './pruefer.js';
import { erstelleArchiv, erstelleSalon } from './verlauf.js';
import { erstelleShop } from './shop.js';
import { erstelleAnalyst } from './analyst.js';
import { auftragStand } from './shortneu.js';
import { erstelleShorts, freierTag, laenge, pruefeAusschnitt } from './shorts.js';
import { erstelleCommunity, pruefeAntwort } from './community.js';
import { erstelleChat } from './chat.js';
import { erstelleSpielanzeige } from './spielanzeige.js';
import { suchePlan } from './wissen.js';
import { START, budgetGrund, kosten } from './konto.js';
import { bereit } from './hochladen.js';
import { licht } from './licht.js';
import { RAUM, RUNDGANG, FREI, OHNE_SCHILD } from './grundriss.js';
import { stimmung } from './wetter.js';
import { allein, liesFrisch } from './sperre.js';
import { erstelleChef, erstelleGalerie, haengt, uploadOffen, jung, verpasst, wartetAufMich, naechsterTermin } from './chef.js';
import { erstelleKlang } from './klang.js';
import { sammle, taetig, wasIst, gerade } from './auftraege.js';
import { erstelleLaufend } from './laufend.js';
import { tagNummer, tagesvers } from './heute.js';

const RAEUME = [{ id: 'chef', name: 'Chefzimmer', job: 'Dein Zimmer: alles, was auf dich wartet' }, { id: 'salon', name: 'Salon', job: 'Kamin, Bilder und Archiv aller Folgen. Hier ruht sich das Team aus.' }, { id: 'kueche', name: 'Küche', job: 'Hier trinkt das Team Kaffee.' }, { id: 'uhren', name: 'Uhrenzimmer', job: 'Alle geplanten Aufgaben: starten, pausieren, Zeiten ändern' }, { id: 'kapelle', name: 'Kapelle', job: 'Kerzen, Glocke und jeden Tag ein anderes Bibelwort' },
  ...FREI.map(id => ({ id, name: RAUM[id].name, job: 'Leer. Platz für einen späteren Agenten, noch ist nichts geplant.' }))];
const TEAM = [...ROLLEN, ...NEUE, ...RAEUME];
const S = 'Claude Code Remote', $ = id => document.getElementById(id), setz = (id, t) => { $(id).textContent = t; };
const neu = (n, t, k) => { const e = document.createElement(n); if (t != null) e.textContent = t; if (k) e.className = k; return e; };
const WORT = { pause: 'Hat Pause', arbeitet: 'Arbeitet', fertig: 'Fertig', problem: 'Meldet ein Problem', stumm: 'Keine Meldung mehr', bald: 'Kommt bald', wartet: 'Wartet auf dein OK', taetig: 'Arbeitet für dich' };
const z = { da: new Set(), termine: {}, enthalten: [], events: null, aufgaben: null, folgen: [], wahl: null, beispiel: null, mcp: null, werkzeuge: null, beschaeftigt: false, fehler: '', db: null, auftraege: [], ergebnisse: {}, rest: null, pakete: [], kaeufe: [], uploads: {}, weiter: {}, berichte: {}, kurven: null, claudetipps: null, analyse: null, ablage: {}, filme: {}, ideen: [], skripte: {}, tests: [], konto: null, sample: null, shoplog: [], shopauftraege: [], vorschlaege: [], laden: null, antworten: {}, shorts: [], shortauftraege: [], fortschritt: [] };
const tausend = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "'");
const wann = t => { const d = new Date(t); if (isNaN(d)) return ''; const heute = tag(new Date()), morgen = tag(Date.now() + 864e5), x = tag(d);
  return `${x === heute ? 'heute' : x === morgen ? 'morgen' : new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'numeric' }).format(d)} ${uhr(d)}`; };

// ---- Szene (fällt ohne 3D auf die Schilder als Liste zurück)
let szene = null;
/** Die Tippflächen sind grösser als die Schilder und überlappen: es gilt das Schild unter dem Finger. */
const getippt = (e, id) => e.detail && Object.keys(schilder).find(i => { const q = schilder[i].getBoundingClientRect(); return schilder[i].style.visibility !== 'hidden' && e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom; }) || id;
const schilder = Object.fromEntries(TEAM.map(r => { const b = neu('button', r.name); b.onclick = e => { const id = getippt(e, r.id); waehle(z.wahl === id ? null : id); }; b.hidden = OHNE_SCHILD.includes(r.id); $('schilder').append(b); return [r.id, b]; }));
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Ohne 3D stehen die Zimmer als Liste da. */
const liste = (an, grund = '') => { $('buehne').classList.toggle('liste', an); $('ohne').hidden = !grund; schilder.salon.hidden = !grund;   /* nur ohne 3D braucht das Archiv einen Knopf */ setz('ohne', grund); };
async function starteSzene() {
  try {
    szene = (await import('./szene.js')).erstelleSzene($('bild'), { beiWahl: (id, folge) => { if (folge?.startsWith('#')) salon.archiv(folge.slice(1)); else if (folge) salon.bild(folge); if (id === z.wahl && folge) salon.zeige(); else waehle(id); }, beiWisch: s => nebenan(s)(), ruhig, beiZuFuss: fuss, beiTat: tat, beiSpiel: o => { if (o) hinweis(''); $('buehne').toggleAttribute('data-ball', o?.art === 'ball'); spielanzeige.zeige(o); }, beiTon: (n, k) => klang.spiel(n, k), beiVerlust: weg => liste(weg, weg ? '3D wurde vom Gerät angehalten. Kommt es nicht zurück, die Seite neu laden.' : '') });
    szene.schilder(ordneSchilder); tageslicht(); if (bilder.length) szene.bilder(bilder); regal(); setzeUhr(); if (kerzen()) szene.kerzen(kerzen());
    szene.waehle(z.wahl); zeichne(); await szene.bereit; liste(false);
  } catch (e) {
    console.warn(e); $('bild').hidden = $('zurueck').hidden = true; szene = null; liste(true, '3D ist hier nicht verfügbar. Alle Zimmer öffnest du über die Namen.');
  }
}
// Schilder folgen der Kamera und weichen einander aus
const lage = Object.fromEntries(TEAM.map(r => [r.id, { x: 0, y: 0, da: false, dy: null, b: 0, h: 0 }])); let masse = '';
/** Von weitem nur, was auf den Besitzer wartet. Alles andere steht in der Zimmerliste. */
const ruft = id => { const b = schilder[id]; return ['problem', 'stumm', 'wartet'].includes(b.dataset.z) || +b.dataset.offen > 0; };
function ordneSchilder(id, x, y, da, dt, fern) {
  if (id) { Object.assign(lage[id], { x, y, da: da && (!fern || ruft(id)) && !OHNE_SCHILD.includes(id) }); return; }
  const W = $('bild').clientWidth, H = $('bild').clientHeight, m = W + Object.values(schilder).map(b => b.textContent).join(); if (m !== masse) { masse = m; for (const i in lage) { lage[i].b = schilder[i].offsetWidth; lage[i].h = schilder[i].offsetHeight; } }
  const fest = [];
  for (const [i, l] of Object.entries(lage).sort((a, b) => (b[0] === z.wahl) - (a[0] === z.wahl) || a[1].y - b[1].y)) {
    const s = schilder[i].style; if (!l.da || l.x < -20 || l.x > W + 20 || l.y < 0 || l.y > H) { s.visibility = 'hidden'; l.dy = null; continue; }
    const px = Math.max(l.b / 2 + 4, Math.min(W - l.b / 2 - 4, l.x)); let py = Math.min(H - 70, l.y); for (let n = 0; n < 14; n++) { const f = fest.find(q => Math.abs(q.x - px) < (q.b + l.b) / 2 + 4 && Math.abs(q.y - py) < (q.h + l.h) / 2 + 3); if (!f) break; const ab = (f.h + l.h) / 2 + 3.5; py = f.y + ab > H - l.h / 2 - 2 ? f.y - ab : f.y + ab; }
    fest.push({ x: px, y: py, b: l.b, h: l.h }); const dy = py - l.y; l.dy = l.dy === null || ruhig ? dy : l.dy + (dy - l.dy) * (1 - Math.exp(-8 * dt)); s.transform = `translate(${px}px,${l.y + l.dy}px) translate(-50%,-50%)`; s.visibility = '';
  }
}
// Zimmerliste: führt von überall in jedes Zimmer
const zettel = Object.fromEntries(TEAM.filter(r => !OHNE_SCHILD.includes(r.id)).map(r => { const b = neu('button', r.name); b.onclick = () => { zeigeZimmer(false); waehle(r.id, true); $('zimmer').focus({ preventScroll: true }); }; $('zimmerliste').append(b); return [r.id, b]; }));
function zeigeZimmer(an) { $('zimmerliste').hidden = !an; $('zimmer').setAttribute('aria-expanded', an); if (an) (zettel[z.wahl] || zettel[TEAM[0].id]).focus({ preventScroll: true }); }
$('zimmer').onclick = () => zeigeZimmer($('zimmerliste').hidden);
$('zimmerliste').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); zeigeZimmer(false); $('zimmer').focus(); } });
addEventListener('pointerdown', e => { if (!e.target.closest?.('#zimmerliste,#zimmer')) zeigeZimmer(false); });
$('zurueck').onclick = () => { if (szene?.zuFussAn()) szene.zuFuss(false); if (z.wahl) waehle(null); else szene?.zurueck(); };
function tageslicht() { const l = licht(new Date()); szene?.tageslicht(l); klang.wetter(stimmung(new Date()).wetter); $('buehne').style.setProperty('--raum', l.grund); $('buehne').style.setProperty('--aufraum', l.text); }
const klang = erstelleKlang(); let ton = false, letzte = '';
tageslicht(); setInterval(tageslicht, 60e3);
$('ton').onclick = () => { ton = !ton; ton ? klang.an() : klang.aus(); $('ton').setAttribute('aria-pressed', ton); setz('ton', ton ? 'Ton aus' : 'Ton an'); };

// ---- Anzeige
function waehle(id, hin = false) { const war = z.wahl, zurueck = !id && war && document.activeElement?.closest('#karte,#arbeit,#chat'); z.wahl = id; szene?.waehle(id, hin); zeichne(); if (zurueck) for (const e of [schilder[war], $('zurueck'), $('ton')]) { e.focus({ preventScroll: true }); if (document.activeElement === e && e.checkVisibility({ visibilityProperty: true })) break; } }

// ---- Rundgang: zu Fuss durch die Villa. Die Bewegung steht in rundgang.js, hier nur Knöpfe und Hinweise
const grob = matchMedia('(pointer: coarse)').matches; let hilfeUhr = null;
const hinweis = (t, ms = 5000) => { clearTimeout(hilfeUhr); setz('gangtext', t); $('gangtext').hidden = !t; if (t) hilfeUhr = setTimeout(() => { $('gangtext').hidden = true; }, ms); };
const spielanzeige = erstelleSpielanzeige($('spiel'), { spiel: () => szene?.spiel, grob });
/** Gespräch im Rundgang: Der Chat und die laufenden Aufträge der Person kommen ins Bild, man bleibt stehen, wo man ist. */
const gespraech = {
  auf: id => { setz('gname', TEAM.find(r => r.id === id)?.name || ''); $('gplatz').append($('laufend'), $('chat')); $('gespraech').hidden = false; $('buehne').classList.add('redet'); if (!$('chat').childElementCount || $('chat').hidden) setz('gname', `${$('gname').textContent}: Schreiben geht, sobald Claude für diese Seite erlaubt ist`); if (!grob) (($('chat').hidden ? null : $('chat').querySelector('textarea')) || $('gweiter')).focus({ preventScroll: true }); },
  zu: () => { if ($('gespraech').hidden) return; $('ameldung').after($('laufend'), $('chat')); $('gespraech').hidden = true; $('buehne').classList.remove('redet'); $('bild').focus({ preventScroll: true }); },
};
$('gweiter').onclick = () => szene.redeEnde();
const fuss = {
  name: id => TEAM.find(r => r.id === id)?.name, schritt: (art, k) => klang.schritt(art, k),
  hinweis: h => { $('nutze').hidden = !h; if (h) setz('nutze', grob ? h.text : `${h.text} (E)`); },
  stab: (x, y, dx, dy) => { $('stab').hidden = x == null; if (x == null) return; $('stab').style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; $('stab').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; },
  ohneSperre: () => hinweis('Zum Umsehen die Maustaste gedrückt halten und ziehen. Klick oder E: benutzen.', 7000),
reden: gespraech.auf, weiter: () => szene.redeEnde(), redeSchluss: gespraech.zu,
  draussen: () => { if (z.wahl) { z.wahl = null; szene.waehle(null); zeichne(); } },
  an: an => {
    $('buehne').classList.toggle('zufuss', an); setz('gehen', an ? 'Rundgang beenden' : 'Rundgang'); $('gehen').setAttribute('aria-pressed', an); $('sicht').hidden = $('fadenkreuz').hidden = !an; if (!an) { $('nutze').hidden = true; clearTimeout(hilfeUhr); $('gangtext').hidden = true; z.wahl = szene.zuFussWahl(); zeichne(); return; }
    zeigeZimmer(false); $('bild').focus({ preventScroll: true }); hinweis(grob ? 'Linker Daumen: gehen. Rechter Daumen: umsehen. Antippen: benutzen.' : 'W A S D: gehen. Klick ins Bild: mit der Maus umsehen. E: benutzen. Umschalt: rennen. Leertaste: springen. V: Figur von hinten. Esc: Maus frei, nochmals Esc: beenden.', 11000);
  },
};
$('gehen').onclick = () => { szene?.zuFuss(!szene.zuFussAn()); if (szene?.zuFussAn()) $('buehne').scrollIntoView({ block: 'start' }); }; $('nutze').onclick = () => szene?.benutze(); $('sicht').onclick = () => { szene?.ansicht(); $('bild').focus({ preventScroll: true }); };
const KERZEN = 'northloom-kerzen', kerzen = () => { try { const k = JSON.parse(localStorage.getItem(KERZEN)); return k?.tag === tag(new Date()) ? Math.min(12, k.n | 0) : 0; } catch { return 0; } };
/** Etwas in der Villa benutzt: Ton, Hinweis und was davon bleibt. */
function tat(was, wert) {
  if (was === 'kerze') { try { localStorage.setItem(KERZEN, JSON.stringify({ tag: tag(new Date()), n: wert })); } catch { /* ohne Speicher brennen sie bis zum Neuladen */ } klang.streich(); if (z.wahl === 'kapelle') andacht.zeige(); if (szene.zuFussAn()) hinweis(wert ? `${wert} von 12 Kerzen brennen` : 'Die Kerzen sind gelöscht', 2500); }
  else if (was === 'glocke') klang.laeute(); else if (was === 'klavier') klang.klavier(); else if (was === 'katze') { klang.schnurr(); hinweis('Die Katze schnurrt', 2500); } else if (was === 'muenze') klang.platsch(); else if (was === 'kaffee') { klang.zisch(); hinweis('Frischer Kaffee', 2500); }
  else if (was === 'bibel') { hinweis(`${wert.stelle}: ${wert.text}`, 14000); if (!szene.zuFussAn()) andacht.zeige(); }
}
const andacht = { zeige() { const { stelle, text } = tagesvers(tagNummer()), n = kerzen(); $('andacht').replaceChildren(neu('h2', 'Wort des Tages'), neu('p', text, 'vers'), neu('p', `${stelle}, Lutherbibel 1912`, 'leise'), reihe(taste(n >= 12 ? 'Kerzen löschen' : 'Kerze anzünden', () => szene?.kapelle('kerzen')), taste('Glocke läuten', () => (szene ? szene.kapelle('glocke') : klang.laeute()))), neu('p', n ? `${n} von 12 Kerzen brennen heute` : 'Heute brennt noch keine Kerze', 'leise')); } };
addEventListener('keydown', e => { if (e.key !== 'Escape' || !szene?.zuFussAn() || document.querySelector('dialog[open]')) return; if (!$('gespraech').hidden) { e.stopImmediatePropagation(); szene.redeEnde(); } else if (szene.spiel.laeuft()) { e.stopImmediatePropagation(); szene.spiel.ende(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && szene?.zuFussAn() && !document.querySelector('dialog[open]') && !e.target.closest?.('input,textarea,select')) { e.stopImmediatePropagation(); szene.zuFuss(false); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && z.wahl && !document.querySelector('dialog[open]') && !e.target.closest?.('input,textarea,select')) waehle(null); });
/** Was in den neuen Zimmern offen ist: Bestellungen, Kommentare, fertige Shorts. */
const offen5 = () => ({ shop: z.laden?.offen || 0, community: z.kommentare?.offen || 0, shorts: z.shorts.filter(s => s.asset && !(z.uploads[`${s.id}-short`]?.zustand && z.uploads[`${s.id}-short`].zustand !== 'frei')).length });
function zeichne() {
  const stand = ableiten(z.beispiel || z.events || [], new Date());
  laufende = sammle({ ...z, chats: chat.log(), aufgaben: z.aufgaben || [], events: z.beispiel || z.events || [] }); const tut = z.beispiel ? {} : taetig(laufende); for (const [id, a] of Object.entries(tut)) if (!['arbeitet', 'problem', 'stumm', 'wartet'].includes(stand.rollen[id]?.zustand)) stand.rollen[id] = { zustand: 'taetig', text: gerade(a), zeit: a.schritte.findLast(x => x.zeit)?.zeit };
  szene?.setze(stand); klang.arbeit(stand.laeuft);
  const jetztig = stand.problem ? 'problem' : stand.ende ? 'ende' : 'offen'; if (letzte === 'offen' && jetztig !== 'offen' && (z.events || z.beispiel)) { klang.zeichen(jetztig); if (jetztig === 'ende' && stand.rollen.upload.zustand === 'fertig') klang.glocke(); } if (z.events || z.beispiel) letzte = jetztig;
  for (const r of NEUE) { const b = schilder[r.id], da = !!PLATZ[r.id], n = offen5()[r.id] || 0; b.dataset.z = tut[r.id] ? 'taetig' : da ? 'raum' : 'bald'; b.dataset.offen = n; b.textContent = n ? `${r.name} ${n}` : r.name; b.setAttribute('aria-pressed', z.wahl === r.id); b.setAttribute('aria-label', da ? `${r.name}${n ? `: ${n} offen` : ''}` : `${r.name}: kommt bald`); }
  szene?.offenes?.(offen5());
  for (const r of ROLLEN) { const b = schilder[r.id], x = stand.rollen[r.id].zustand; b.dataset.z = x; b.textContent = ['problem', 'stumm', 'wartet'].includes(x) ? `${r.name} !` : r.name; b.setAttribute('aria-pressed', z.wahl === r.id); b.setAttribute('aria-label', `${r.name}: ${WORT[x]}`); }
  const offenes = wartet(); for (const r of RAEUME) { const b = schilder[r.id]; b.dataset.z = r.id === 'chef' && offenes.length ? 'wartet' : 'raum'; b.setAttribute('aria-pressed', z.wahl === r.id); if (r.id === 'chef') { b.textContent = offenes.length ? `${r.name} ${offenes.length}` : r.name; b.setAttribute('aria-label', `${r.name}: ${offenes.length ? `${offenes.length} offen` : 'nichts offen'}`); } }
  for (const r of TEAM) { const b = zettel[r.id], q = schilder[r.id]; if (!b) continue; b.textContent = q.textContent; b.dataset.z = q.dataset.z; b.dataset.ruft = ruft(r.id); b.setAttribute('aria-label', q.getAttribute('aria-label')); b.setAttribute('aria-current', z.wahl === r.id); }
  const wer = ROLLEN.find(r => ['arbeitet', 'problem', 'stumm'].includes(stand.rollen[r.id].zustand)), titel = stand.titel ? `«${stand.titel}»` : stand.folge;
  const serie = z.aufgaben?.find(istSerie);
  if (wer && stand.laeuft) { setz('lage', `${wer.name} arbeitet`); setz('lage2', [titel, stand.rollen[wer.id].text].filter(Boolean).join(': ')); }
  else if (wer) { setz('lage', stand.problem ? `${wer.name} meldet ein Problem` : `Keine Meldung seit ${uhr(stand.zeit)}`); setz('lage2', [titel, stand.rollen[wer.id].text].filter(Boolean).join(': ')); }
  else if (ROLLEN.some(r => stand.rollen[r.id].zustand === 'wartet')) { setz('lage', `${ROLLEN.find(r => stand.rollen[r.id].zustand === 'wartet').name} wartet auf dein OK`); setz('lage2', titel); }
  else if (stand.ende && stand.rollen.upload.zustand === 'fertig') { setz('lage', 'Folge ist fertig'); setz('lage2', titel); }
  else if (Object.keys(tut).length) { const [id, a] = Object.entries(tut)[0]; setz('lage', `${TEAM.find(x => x.id === id).name} arbeitet für dich`); setz('lage2', `${a.titel}: ${gerade(a)}`); }
  else if (serie && laeuftAufgabe(serie)) { setz('lage', 'Die Serie läuft'); setz('lage2', 'Noch keine Meldung vom Team'); }
  else if (!z.events && z.fehler) { setz('lage', 'Stand unbekannt'); setz('lage2', z.fehler); }
  else if (!z.events && !z.beispiel) { setz('lage', 'Northloom Büro'); setz('lage2', 'Stand wird geladen …'); }
  else { setz('lage', 'Alle haben Pause'); setz('lage2', serie?.enabled && serie.next_run_at ? `Nächster Start der Serie ${wann(serie.next_run_at)}` : serie ? 'Die Serie ist pausiert' : ''); }
  const r = TEAM.find(x => x.id === z.wahl); $('karte').hidden = !r;
  if (r) { const zimmer = RAEUME.includes(r), los = stand.rollen[r.id], selbst = zimmer || !!PLATZ[r.id] && !['problem', 'stumm', 'wartet', 'arbeitet', 'taetig'].includes(los?.zustand), x = selbst ? { zustand: 'pause', text: '' } : los || { zustand: 'bald', text: 'Arbeitet noch nicht mit. Kommt in einer späteren Etappe.' }; setz('kname', r.name); setz('kjob', zimmer ? r.job : `${RAUM[r.id].name}. ${r.job}`); setz('kzustand', selbst ? '' : WORT[x.zustand] + (x.zeit ? `, letzte Meldung ${uhr(x.zeit)}` : '')); $('kzustand').className = ['problem', 'stumm'].includes(x.zustand) ? 'rot' : ''; setz('ktext', x.text); }
  zeichneAufgaben(); zeigeArbeit(); chat.waehle(z.wahl); laufend.zeige(z.wahl);
}
let laufende = [];
$('kzu').onclick = () => waehle(null);
const nebenan = s => () => { const i = RUNDGANG.indexOf(z.wahl); waehle(RUNDGANG[i < 0 ? (s > 0 ? 0 : RUNDGANG.length - 1) : (i + s + RUNDGANG.length) % RUNDGANG.length], true); };
const wartet = () => wartetAufMich({ plan: plan(), events: z.events || [], pakete: pakete.liste(), auftraege: z.auftraege, ergebnisse: z.ergebnisse, berichte: z.berichte, laden: z.laden, termine: z.termine, weiter: z.weiter, uploads: z.uploads, videos: publisher.videos(), laeuft: !z.events || !!(serie() && laeuftAufgabe(serie())), sicher: urteil() });
let bilder = []; const setzeUhr = () => szene?.naechsteFolge(naechsterTermin(plan()));
$('kvor').onclick = nebenan(1); $('kback').onclick = nebenan(-1);
const kann = w => !!z.mcp && (!z.werkzeuge || z.werkzeuge.has(w));
function knopf(text, warum, tat, haupt) { const b = neu('button', text, haupt && 'haupt'); b.disabled = !!warum || z.beschaeftigt; if (warum) b.title = warum; b.onclick = tat; return b; }
let bildAufgaben = '', bildFahrplan = '';
/** Die Abfahrtstafel im Uhrenzimmer zeigt dasselbe wie die Liste, dazu die beiden Aufgaben, die nur auf Klick laufen. */
function fahrplan() {
  const l = z.aufgaben.map(a => { const klick = istAusfuehrer(a) || istShop(a), st = a.last_run?.status || '', laeuft = laeuftAufgabe(a); return { name: a.name.replace(/^Northloom /, ''), rang: klick ? 1 : 0, wann: klick ? 'auf Klick' : !a.enabled ? 'pausiert' : a.next_run_at ? wann(a.next_run_at) : '–', stand: laeuft ? 'läuft gerade' : /FAILED|ERROR/.test(st) ? 'letzter Lauf: Fehler' : klick ? 'bereit' : a.enabled ? 'eingeschaltet' : 'aus', farbe: laeuft ? 'laeuft' : /FAILED|ERROR/.test(st) ? 'fehler' : klick ? 'klick' : a.enabled ? 'an' : 'aus' }; }).sort((a, b) => a.rang - b.rang);
  const bild = JSON.stringify(l) + !!szene; if (bild !== bildFahrplan) { bildFahrplan = bild; szene?.fahrplan(l); }
}
function zeichneAufgaben() {
  if (!z.aufgaben) return; fahrplan();
  const jetzt = new Date(), daten = z.aufgaben.filter(a => !istAusfuehrer(a) && !istShop(a)).map(a => ({ a, s: sperre(a, z.events, jetzt) }));
  // nur bei echter Änderung neu bauen, sonst verlieren Knöpfe den Fokus
  const bild = JSON.stringify([daten.map(({ a, s }) => [a.id, a.name, a.enabled, a.cron_expression, a.next_run_at, a.last_run?.status, a.last_run?.finished_at, s]), z.beschaeftigt, tag(jetzt), z.werkzeuge?.size]);
  if (bild === bildAufgaben) return; bildAufgaben = bild;
  $('aufgaben').replaceChildren(...daten.map(({ a, s }) => {
    const li = neu('li', null, 'aufgabe'), l = a.last_run, st = l?.status || '';
    const ergebnis = !l ? 'Noch nie gelaufen' : laeuftAufgabe(a) ? 'Läuft gerade' : `${/SUCCEEDED/.test(st) ? 'Erfolgreich' : /FAILED|ERROR/.test(st) ? 'Fehlgeschlagen' : 'Beendet'} ${wann(l.finished_at || l.fired_at)}`;
    li.append(neu('h3', a.name), neu('p', `${klartext(a.cron_expression)}. ${!a.enabled ? 'Pausiert' : a.next_run_at ? `Nächster Start ${wann(a.next_run_at)}` : ''}`), neu('p', `Letzter Lauf: ${ergebnis}`, /FAILED|ERROR/.test(st) ? 'rot' : 'leise'));
    const r = neu('div', null, 'reihe'), nz = 'Dein Konto erlaubt das hier nicht';
    r.append(knopf('Jetzt starten', kann('fire_trigger') ? s.grund : nz, () => starten(a.id), true), knopf(a.enabled ? 'Pausieren' : 'Einschalten', kann('update_trigger') ? '' : nz, () => schalten(a)));
    if (a.cron_expression) r.append(knopf('Zeitplan', !kann('update_trigger') ? nz : leseZeitplan(a.cron_expression) ? '' : 'Dieser Zeitplan lässt sich hier nur lesen', () => planen(a)));
    li.append(r); if (s.grund) li.append(neu('p', `Start: ${s.grund}`, 'leise')); return li;
  }));
}
// ---- Aktionen
function frage({ titel, text = '', warn = '', ja, plan }) {
  const d = $('dlg'); setz('dtitel', titel); setz('dtext', text); setz('dwarn', warn); setz('dja', ja); $('dja').disabled = false; $('dplan').hidden = !plan; plan?.();
  d.returnValue = ''; d.showModal(); return new Promise(ok => d.addEventListener('close', () => ok(d.returnValue === 'ja'), { once: true }));
}
const fehlertext = (e, S1 = S) => ({ server_not_connected: `«${S1}» ist nicht verbunden. Prüfe claude.ai, Einstellungen, Konnektoren.`, needs_reauth: `«${S1}» neu verbinden: claude.ai, Einstellungen, Konnektoren.`, consent_required: `Die Seite braucht deine Erlaubnis für «${S1}».`, approval_required: 'Diese Aktion wurde nicht erlaubt.', blocked_by_policy: 'Dein Konto erlaubt diese Aktion hier nicht.' })[e?.code] || `Fehler: ${String(e?.message || e).slice(0, 200)}`;
const melde = t => setz('ameldung', t);
function uebernimm(p) { if (!Array.isArray(p?.data)) throw new Error('Unerwartete Antwort der Aufgabenliste'); z.aufgaben = p.data.filter(a => !a.ended_reason); }
async function lies() {                                       // alle Seiten: auch bei vielen erledigten Aufgaben darf die Serie nie fehlen
  const alle = []; let cursor; for (let i = 0; i < 10; i++) { const p = (await z.mcp.callTool(S, 'list_triggers', { limit: 100, ...(cursor && { cursor }) }, { cache: false })).payload; if (!Array.isArray(p?.data)) { uebernimm(p); break; } alle.push(...p.data); cursor = p.next_cursor; if (!cursor) break; }
  uebernimm({ data: alle }); return z.aufgaben;
}
async function tu(arbeit) {
  if (z.beschaeftigt) return; z.beschaeftigt = true; zeichne();
  try { melde(await arbeit() || ''); } catch (e) { melde(fehlertext(e)); try { await lies(); } catch { /* alter Stand bleibt */ } } finally { z.beschaeftigt = false; zeichne(); if (document.activeElement === document.body) $('ameldung').focus({ preventScroll: true }); }
}
async function starten(id) {
  const a = z.aufgaben.find(x => x.id === id), s = sperre(a, z.events, new Date()); if (s.gesperrt) return;
  if (istSerie(a) && z.planFehler) return melde('Nicht gestartet: Der Folgenplan ist nicht lesbar, die Kosten sind unbekannt. Bitte die Seite neu laden.');
  let text = 'Die Aufgabe läuft sofort los, zusätzlich zum Zeitplan.';
  if (istSerie(a)) { const f = naechste(plan(), z.events, new Date(), 20).find(x => produktion(x) === tag(new Date()));
    text = f ? `Heute im Plan: ${f.label} «${f.titel}». Das kostet laut Plan rund ${tausend(f.credits)} ElevenLabs-Credits.` : 'Laut Plan wird heute keine Folge produziert. Der Lauf beendet sich dann von selbst.'; }
  if (!await frage({ titel: `«${a.name}» jetzt starten?`, text, ja: 'Jetzt starten' })) return;
  if (s.warnung && !await frage({ titel: 'Wirklich nochmals starten?', warn: s.warnung, ja: 'Trotzdem starten' })) return;
  tu(async () => { let fehler; const tat = async langsam => { try {
    // unmittelbar vor dem Start frisch lesen: vielleicht läuft inzwischen etwas
    const frisch = (await lies()).find(x => x.id === id), n = sperre(frisch, z.events, new Date());
    if (!frisch || n.gesperrt) return n.grund || 'Aufgabe nicht gefunden';
    if (n.warnung !== s.warnung) return 'Der Stand hat sich geändert. Bitte nochmals prüfen.';
    if (langsam()) return 'Die Verbindung ist zu langsam. Bitte nochmals versuchen.';
    try { await z.mcp.callTool(S, 'fire_trigger', { trigger_id: id }, { cache: false }); }
    catch (e) { throw e?.code === 'tool_error' ? e : new Error(`Unklar, ob gestartet wurde. Nicht nochmals starten, zuerst den letzten Lauf prüfen. (${e?.message || e})`); }
    await lies().catch(() => {}); return '';
  } catch (e) { fehler = e; return 'Fehler'; } };
    // nur die Serie braucht die Sperre im Speicher: ein doppelter Start kostet dort Credits
    const frei = istSerie(a) ? await allein(z.db, `start-${id}`, tat, { schluss: false }) : (g => ({ ok: !g, grund: g }))(await tat(() => false)); if (fehler) throw fehler; return frei.ok ? 'Gestartet' : `Nicht gestartet: ${frei.grund}`; });
}
async function schalten(a) {
  const an = !a.enabled;
  if (!an && !await frage({ titel: `«${a.name}» pausieren?`, text: istSerie(a) ? 'Bis du sie wieder einschaltest, erscheinen keine neuen Folgen. Verpasste Tage werden nicht nachgeholt.' : 'Sie läuft nicht mehr, bis du sie wieder einschaltest.', ja: 'Pausieren' })) return;
  tu(async () => { await z.mcp.callTool(S, 'update_trigger', { trigger_id: a.id, enabled: an }, { cache: false }); return (await lies()).find(x => x.id === a.id)?.enabled === an ? (an ? 'Eingeschaltet' : 'Pausiert') : 'Nicht gespeichert. Die Aufgabe ist unverändert.'; });
}
const lesePlan = () => { const [h, m] = $('dzeit').value.split(':').map(Number), tage = [...$('dtage').querySelectorAll('input:checked')].map(i => +i.value); return $('dzeit').value && tage.length ? { h, m, tage } : null; };
async function planen(a) {
  const alt = leseZeitplan(a.cron_expression);
  const pruefe = () => { const p = lesePlan(), w = []; $('dja').disabled = !p; setz('dklar', p ? klartext(baueZeitplan(p)) : 'Uhrzeit und mindestens einen Tag wählen');
    if (p && istSerie(a)) { if (p.h >= 14) w.push('Nach 14:00 reicht die Zeit bis zur Veröffentlichung um 16:00 vielleicht nicht.'); if (p.tage.length < 7) w.push('Spezialfolgen fallen auf beliebige Tage. Ohne tägliche Prüfung verpasst du sie.'); } setz('dwarn', w.join(' ')); };
  const ok = await frage({ titel: 'Zeitplan ändern', text: a.name, ja: 'Speichern', plan: () => {
    $('dzeit').value = `${alt.h}`.padStart(2, '0') + ':' + `${alt.m}`.padStart(2, '0');
    $('dtage').replaceChildren(neu('legend', 'Tage'), ...[1, 2, 3, 4, 5, 6, 0].map(i => { const l = neu('label', ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][i]), c = neu('input'); Object.assign(c, { type: 'checkbox', value: i, checked: alt.tage.includes(i) }); l.append(c); return l; }));
    $('dplan').oninput = pruefe; pruefe(); } });
  const p = lesePlan(); if (!ok || !p) return; const cron = baueZeitplan(p); if (cron === a.cron_expression) return;
  tu(async () => { await z.mcp.callTool(S, 'update_trigger', { trigger_id: a.id, cron_expression: cron }, { cache: false }); return (await lies()).find(x => x.id === a.id)?.cron_expression === cron ? `Gespeichert: ${klartext(cron)}` : 'Nicht gespeichert. Der Zeitplan ist unverändert.'; });
}

// ---- Arbeitsplätze: Publisher ändert YouTube direkt, der Planer schickt Aufträge an den Ausführer
const gilt = () => z.auftraege.filter(a => z.ergebnisse[a.id]?.ok === true);
const plan = () => {
  const neu = gilt().filter(a => !z.enthalten.includes(a.id)), l = wende(z.folgen, neu.flatMap(a => a.inhalt?.aenderungen || [])), v = Object.fromEntries(neu.flatMap(a => (a.inhalt?.hochgeladen ? [[a.inhalt.hochgeladen.folge, a.inhalt.hochgeladen.video_id]] : [])));
  return l.map(f => (v[f.id] && !f.video ? { ...f, video: v[f.id] } : f));   // im Büro eingetragen, folgen.json weiss es noch nicht
};
const freigabe = () => gilt().findLast(a => a.inhalt?.freigabe)?.inhalt.freigabe || 'auto';
const grenze = () => gilt().findLast(a => a.inhalt?.budget)?.inhalt.budget || START;
const offen = () => z.auftraege.find(a => !z.ergebnisse[a.id] && Date.now() - Date.parse(a.zeit) < 30 * 6e4);
const ausfuehrer = () => z.aufgaben?.find(istAusfuehrer);
const warum = () => !z.db ? 'Der Speicher des Büros ist hier nicht verfügbar.' : !kann('fire_trigger') ? 'Dein Konto erlaubt das hier nicht.' : !ausfuehrer() ? 'Senden ist noch gesperrt: Der Büro-Ausführer ist noch nicht eingerichtet.' : offen() ? 'Ein Auftrag läuft noch. Bitte auf die Rückmeldung warten.' : '';
/** bestaetigt: Die Karte im Chat hat Alt und Neu schon gezeigt, der Klick darauf ist die Zusage. */
const sendeAuftrag = async (...a) => { const r = await sendeGenau(...a); return r.zustand === 'da' && r.nr; };
/** Ergebnis {zustand: 'da', nr}, 'nicht' (sicher nichts gestartet) oder 'unklar'. */
async function sendeGenau(inhalt, titel, text, bestaetigt = false) {
  const nicht = grund => ({ zustand: 'nicht', grund }); if (warum() || !bestaetigt && !await frage({ titel, text, ja: 'Übernehmen' }) || warum()) return nicht(warum());
  const vorher = async () => { const l = (await liesFrisch(z.db.collection('auftraege').orderBy('zeit', 'desc').limit(1))).docs[0]; if (!l || Date.now() - Date.parse(l.data().zeit) > 30 * 6e4) return ''; return (await z.db.doc(`ergebnisse/${l.id}`).get()).exists ? '' : 'Ein Auftrag läuft noch.'; };
  const jetzt = new Date(), nr = `${jetzt.toISOString().slice(0, 16).replace(/\D/g, '')}-${crypto.randomUUID().slice(0, 6)}`, a = await auftragstext(nr, inhalt);
  const frei = await allein(z.db, 'auftrag', async () => { const g = await vorher(); if (!g) await z.db.doc(`auftraege/${nr}`).set({ inhalt, sha: a.sha, zeit: jetzt.toISOString() }); return g; }, { zurueck: () => z.db.doc(`auftraege/${nr}`).delete() }); if (!frei.ok) { melde(`Nicht gesendet: ${frei.grund}`); return nicht(frei.grund); }
  setTimeout(arbeitNeu, 30 * 6e4 + 1000);
  try { await z.mcp.callTool(S, 'fire_trigger', { trigger_id: ausfuehrer().id, text: a.text }, { cache: false }); return { zustand: 'da', nr }; }
  catch (e) { if (!KEINSTART.includes(e?.code)) return { zustand: 'unklar', nr, grund: 'Der Start ist nicht bestätigt. Sieh im Chefzimmer nach, ob der Auftrag läuft.' }; z.db.doc(`ergebnisse/${nr}`).set({ ok: false, grund: `Start nicht möglich. ${fehlertext(e)}`, zeit: new Date().toISOString() }).catch(() => {}); return nicht(fehlertext(e)); }
}
function schalter() {
  const box = neu('div', null, 'kasten'), warten = freigabe() === 'warten', w = warum();
  box.append(neu('h3', 'Vor der Veröffentlichung'), neu('p', warten ? 'Neue Folgen warten auf dein OK. Sie liegen bis dahin privat auf YouTube.' : 'Neue Folgen erscheinen automatisch zum geplanten Termin.'),
    reihe(taste(warten ? 'Auf automatisch stellen' : 'Auf mein OK warten', () => sendeAuftrag({ freigabe: warten ? 'auto' : 'warten' }, warten ? 'Folgen automatisch veröffentlichen?' : 'Auf dein OK warten?', warten ? 'Gilt ab der nächsten Produktion. Bereits wartende Folgen gibst du weiter selbst frei.' : 'Gilt ab der nächsten Produktion. Ohne dein OK erscheint die Folge nicht, auch wenn der Termin verstreicht.'), { warum: w })), ...(w ? [neu('p', w, 'leise')] : []));
  return box;
}
const idWartet = label => { const f = plan().find(x => x.label === label); return !!f && !!z.events?.some(e => e.folge === f.id && e.zustand === 'wartet' && e.schritt === 'upload'); };

// ---- Anhalten und weitermachen, Pakete, Käufe, Uploads
const STOPP = { skript: ['Nach dem Skript', 'Das Skript wartet auf dich, bevor Bilder und Stimme Credits kosten.'], bilder: ['Nach Bildern und Stimme', 'Bilder und Stimme warten auf dich, bevor das Video entsteht.'], schnitt: ['Nach dem Schnitt', 'Das fertige Video wartet hier. Hochgeladen wird erst nach deinem Klick beim Publisher.'] };
const gestoppt = () => gilt().findLast(a => Array.isArray(a.inhalt?.stopp))?.inhalt.stopp || [];
function stopp(s) {
  const an = gestoppt().includes(s), w = warum(), box = neu('div', null, 'kasten');
  box.append(neu('h3', STOPP[s][0]), neu('p', an ? STOPP[s][1] : 'Es geht automatisch weiter.'), reihe(taste(an ? 'Auf automatisch stellen' : 'Auf mich warten', () => sendeAuftrag({ stopp: an ? gestoppt().filter(x => x !== s) : [...gestoppt(), s] }, an ? 'Automatisch weitermachen?' : 'Auf dich warten?', an ? 'Gilt ab der nächsten Produktion.' : `${STOPP[s][1]} Ohne deinen Klick erscheint die Folge nicht, auch wenn der Termin verstreicht.`), { warum: w })), ...(w ? [neu('p', w, 'leise')] : []));
  return box;
}
const ergebnis = nr => z.ergebnisse[nr] ? (z.ergebnisse[nr].ok ? 'ok' : 'nein') : z.auftraege.some(a => a.id === nr && Date.now() - Date.parse(a.zeit) < 30 * 6e4) ? 'offen' : 'nein';
const uploads = () => Object.fromEntries(Object.entries(z.uploads).filter(([, u]) => u.zustand !== 'frei').map(([f, u]) => [f, { ...u, eingetragen: gilt().some(a => a.inhalt?.hochgeladen?.folge === f) }]));
const pakete = erstellePakete(() => {});
/** Eine Folge, die schon weiterläuft oder auf YouTube ist, liegt auf keinem Arbeitsplatz mehr. */
/** «Weiter» geklickt, aber der Lauf kam nie an oder brach ab: Die Folge darf nochmals gestartet werden. */
const still = p => !!z.events && !(serie() && laeuftAufgabe(serie())) && haengt(p, z.weiter[p.id], z.events);
const setzePakete = () => pakete.setze(z.pakete.map(p => ({ ...p, stand: z.weiter[p.id]?.asset === p.asset && !still(p) ? 'unterwegs' : uploads()[p.id]?.eingetragen ? 'fertig' : p.stand })));
const serie = () => z.aufgaben?.find(istSerie);
const weiterWarum = () => !z.db ? 'Der Speicher des Büros ist hier nicht verfügbar.' : !kann('fire_trigger') || !serie() ? 'Die Serie lässt sich hier nicht starten.' : !JSON.stringify(serie()).includes('WEITER <J>') ? 'Noch gesperrt: Die Serie ist noch nicht auf «Weiter» eingestellt.' : laeuftAufgabe(serie()) ? 'Die Serie läuft gerade.' : shortLaeuft() ? 'Ein Short entsteht gerade.' : offen() ? 'Ein Auftrag läuft noch.' : '';
async function weitermachen(folge, inhalt, titel, text) {
  const p = z.pakete.find(x => x.id === folge), alt = z.weiter[folge]; if (!p || weiterWarum() || !await frage({ titel, text, ja: inhalt.neu ? 'Neu schreiben' : 'Weitermachen' }) || weiterWarum()) return;
  const doc = z.db.doc(`weiter/${folge}`), frei = await allein(z.db, `weiter-${folge}`, async () => { const s = await liesFrisch(doc), d = s.exists ? s.data() : null; if (d?.asset === p.asset && !(d.zeit === alt?.zeit && still(p))) return `${folge} läuft schon weiter.`; await doc.set({ asset: p.asset, zeit: new Date().toISOString() }); return ''; }, { zurueck: () => doc.set(alt ? { asset: alt.asset || '', zeit: alt.zeit } : { asset: '', zeit: new Date().toISOString() }) });
  if (!frei.ok) return melde(`Nicht gestartet: ${frei.grund}`);
  try { await z.mcp.callTool(S, 'fire_trigger', { trigger_id: serie().id, text: `WEITER ${folge}\n${JSON.stringify(inhalt)}` }, { cache: false }); melde(`${folge} läuft weiter.`); }
  catch (e) { if (KEINSTART.includes(e?.code)) { doc.set({ asset: '', zeit: new Date().toISOString() }).catch(() => {}); melde(`Nicht gestartet. ${fehlertext(e)}`); } else melde('Unklar, ob gestartet wurde. Nicht nochmals starten, zuerst den letzten Lauf der Serie prüfen.'); }
}
/** Zeichentrick-Short bestellen: Die Serie arbeitet ihn in der Cloud ab. Vorher merken, dann genau einmal starten. */
const shortLaeuft = () => z.shortauftraege.find(a => auftragStand(a, !!serie() && laeuftAufgabe(serie())) === 'laeuft');
const shortWarum = () => !z.db ? 'Der Speicher des Büros ist hier nicht verfügbar.' : !z.da.has('shortauftraege') || !z.da.has('shorts') ? 'Der Stand der Shorts ist noch nicht gelesen.' : !kann('fire_trigger') || !serie() ? 'Die Serie lässt sich hier nicht starten.' : !JSON.stringify(serie()).includes('SHORT <J>') ? 'Noch gesperrt: Die Serie ist noch nicht auf bestellte Shorts eingestellt.' : laeuftAufgabe(serie()) ? 'Die Serie läuft gerade.' : shortLaeuft() ? 'Ein Short entsteht gerade.' : Object.values(z.weiter).some(w => w.asset && Date.now() - Date.parse(w.zeit) < 5 * 6e4) ? 'Die Serie startet gerade.' : offen() ? 'Ein Auftrag läuft noch.' : '';
async function sendeShort(id, inhalt, dialog) {
  const w = shortWarum(); if (w) return { ok: false, grund: w }; if (!await frage(dialog)) return null; await lies(); const w2 = shortWarum(); if (w2) return { ok: false, grund: w2 };
  const doc = z.db.doc(`shortauftraege/${id}`), zeit = new Date().toISOString(), nr = `short-${id}-${Date.now()}`; let alt = null;
  const zurueck = () => doc.set(alt || { zustand: 'frei', zeit }), frei = await allein(z.db, 'shortauftraege', async () => {
    const l = (await liesFrisch(z.db.collection('shortauftraege'))).docs.map(d => ({ id: d.id, ...d.data() })), an = l.find(a => auftragStand(a, laeuftAufgabe(serie())) === 'laeuft'); if (an) return 'Ein Short entsteht gerade.'; if ((await liesFrisch(z.db.doc(`shorts/${id}`))).exists) return 'Dieser Short ist schon fertig.';
    const { id: _, ...d } = l.find(a => a.id === id) || {}; alt = d.zeit ? d : null; await doc.set({ frage: inhalt.frage, zeit, nr, zustand: 'gesendet' }); return ''; }, { zurueck });
  if (!frei.ok) return { ok: false, grund: `Nicht gestartet: ${frei.grund}` };
  try { await z.mcp.callTool(S, 'fire_trigger', { trigger_id: serie().id, text: `SHORT ${id}\n${JSON.stringify({ frage: inhalt.frage, nr })}` }, { cache: false }); setTimeout(lies, 4000); return { ok: true }; }
  catch (e) { if (KEINSTART.includes(e?.code)) { zurueck().catch(() => {}); return { ok: false, grund: `Nicht gestartet. ${fehlertext(e)}` }; } return { ok: false, grund: 'Unklar, ob gestartet wurde. Nicht nochmals starten, zuerst den letzten Lauf der Serie prüfen.' }; }
}
function weiter(folge, schritt) {
  if (pakete.stand(folge)?.stand !== schritt) return null; const w = weiterWarum(), f = plan().find(x => x.id === folge), box = neu('div', null, 'kasten'), steht = still(z.pakete.find(x => x.id === folge));
  if (steht) box.append(neu('p', `Seit deinem letzten Klick kam keine Meldung. Sieh zuerst bei claude.ai im letzten Lauf der Serie nach, was passiert ist.`, 'rot'));
  box.append(neu('h3', steht ? 'Geprüft, nochmals starten?' : schritt === 'budget' ? 'Trotzdem produzieren?' : 'Alles gut?'), reihe(taste(schritt === 'budget' ? 'Diese Folge erlauben' : 'Weiter produzieren', () => weitermachen(folge, {}, 'Weiter produzieren?', schritt !== 'bilder' ? `Jetzt entstehen Bilder und Stimme. Das kostet laut Plan rund ${tausend(f?.credits || 7000)} ElevenLabs-Credits${z.rest == null ? '' : `, übrig sind ${tausend(z.rest)}`}.` : 'Jetzt entsteht das Video. Das kostet keine weiteren Credits.'), { haupt: true, warum: w })), ...(w ? [neu('p', w, 'leise')] : [])); return box;
}
const NICHTS = ['server_not_connected', 'needs_reauth', 'consent_required', 'approval_required', 'blocked_by_policy'], KEINSTART = [...NICHTS, 'tool_error'];
const gemeinsam = { gelesen: n => z.da.has(n), mcp: () => z.mcp, db: () => z.db, pakete, plan, frage, fehlertext, sende: sendeAuftrag, sendeGenau, warum, stopp, weiter, weiterWarum, rest: () => z.rest, ergebnis, sicherNichts: e => NICHTS.includes(e?.code) };
const budget = (folge, preis) => { const f = kosten(plan(), z.berichte, z.kaeufe, nr => ergebnis(nr) === 'ok').find(x => x.id === folge); return budgetGrund({ gesamt: (f?.summe || 0) + preis, offen: preis, rest: z.rest }, grenze()); };
const ablage = erstelleAblage(() => z.ablage);
const schneide = q => { waehle('schnitt'); cutter.oeffne(q); $('arbeit').scrollIntoView({ block: 'start', behavior: ruhig ? 'auto' : 'smooth' }); };
Object.assign(gemeinsam, { ablage, filme: () => z.filme, shorts: () => z.shorts, schneide, gehe: id => { waehle(id); $('arbeit').scrollIntoView({ block: 'start', behavior: ruhig ? 'auto' : 'smooth' }); } });
const cutter = erstelleSchneideraum($('cutter'), { ...gemeinsam, shortVideo: id => shorts.video(id) });
const studio = erstelleStudio($('studio'), { ...gemeinsam, kaeufe: () => z.kaeufe, budget });
const buchhalter = erstelleBuchhalter($('buchhalter'), { ...gemeinsam, konto: () => z.konto, berichte: () => z.berichte, kaeufe: () => z.kaeufe, grenze });
const autor = erstelleAutor($('autor'), { ...gemeinsam, ideen: () => z.ideen, texte: () => z.skripte, neuSchreiben: (folge, x) => weitermachen(folge, { neu: true, ...x }, 'Skript neu schreiben lassen?', `${x.szene ? `Nur Szene ${+x.szene}` : 'Ganzes Skript'}: ${x.wunsch}`) });
const pruefer = erstellePruefer($('pruefer'), { plan, berichte: () => z.berichte });
const hochladen = () => bereit({ ...gemeinsam, offen: () => (!urteil() ? [] : plan().filter(f => jung(f) && uploadOffen(f, { ...z, videos: publisher.videos() }))), berichte: () => z.berichte, uploads, alleUploads: () => z.uploads, videos: () => publisher.videos(), trage: (folge, u) => sendeAuftrag({ hochgeladen: { folge, video_id: u.video_id } }, 'In den Plan eintragen?', `${folge} gilt danach als erledigt und wird nicht nochmals produziert.`), meldung: melde, neu: () => arbeitNeu() });
const publisher = erstellePublisher($('publisher'), { ...gemeinsam, bereit: hochladen, wartet: idWartet, schalter, uploads: () => z.uploads, videos: () => publisher.videos(), zumShort: id => { shorts.waehle(id); gemeinsam.gehe('shorts'); }, thumbs: () => gilt().filter(a => a.inhalt?.thumb).map(a => ({ ...a.inhalt.thumb, nr: a.id, sha: z.ergebnisse[a.id].sha })), geaendert: () => zeichne() });
const erledigt = id => (plan().find(f => f.id === id)?.datum || '9') < tag(new Date()) || !!z.events?.some(e => e.folge === id);
/** Nur urteilen, wenn alles gelesen ist, was eine Spur der Folge zeigen könnte, und gerade kein Lauf arbeitet. */
const urteil = () => !!z.events && ['uploads', 'pakete', 'videos', 'berichte'].every(n => z.da.has(n)) && !(serie() && laeuftAufgabe(serie())) && (z.youtubeDa || !plan().some(f => { const x = { ...z, videos: null }; return verpasst(f, x) || uploadOffen(f, x); }) || (frageYoutube(), false));
/** Fehlt eine Folge, zuerst die Liste von YouTube lesen: Vielleicht ist das Video längst da. Ist sie nicht lesbar, gilt der Stand des Büros. */
function frageYoutube() {
  if (z.youtubeLauf || (!z.mcp && !z.mcpFehlt)) return;
  z.youtubeLauf = Promise.race([Promise.resolve().then(() => z.mcp && publisher.hole()), new Promise(r => setTimeout(r, 60e3))]).catch(() => {}).finally(() => { z.youtubeDa = true; zeichne(); arbeitNeu(); });   // hole() zeichnet sofort neu, darum erst nach dem Merken aufrufen
}
const istVerpasst = f => !!f && urteil() && verpasst(f, { ...z, videos: publisher.videos() });
const kalender = erstelleKalender($('kalender'), { plan, erledigt, verpasst: istVerpasst, rest: () => z.rest, warum, sende: sendeAuftrag });
const daten = () => ({ berichte: z.berichte, events: z.events || [], auftraege: z.auftraege, ergebnisse: z.ergebnisse, kaeufe: z.kaeufe, uploads: z.uploads });
const salon = erstelleSalon($('galerie'), e => erstelleGalerie(e, { folgen: () => bilder }), e => erstelleArchiv(e, { ...gemeinsam, daten, bilder: () => bilder, gehe: (id, folge) => { if (folge) pruefer.waehle(folge); waehle(id); } }));
const regal = () => szene?.archiv(salon.ordner().map(o => [o.id, o.zustand]));
const chef = erstelleChef($('chef'), { liste: wartet, gehe: (id, folge) => { if (id === 'pruefung' && folge) pruefer.waehle(folge); waehle(id); }, name: id => TEAM.find(r => r.id === id).name });
const shopAufgabe = () => z.aufgaben?.find(istShop);
const shop = erstelleShop($('shop'), { ...gemeinsam, log: () => z.shoplog, shopauftraege: () => z.shopauftraege, vorschlaege: () => z.vorschlaege, aufgabe: () => (kann('fire_trigger') ? shopAufgabe() : null), sample: () => z.sample, setzeStand: (p, offen) => { const n = { offen, punkte: p.map(([titel, text]) => ({ titel, text })), zeit: new Date().toISOString() }; if (offen !== z.laden?.offen || JSON.stringify(n.punkte) !== JSON.stringify(z.laden?.punkte)) z.db?.doc('laden/stand').set(n).catch(() => {}); z.laden = n; zeichne(); } });
const analyst = erstelleAnalyst($('analyst'), { ...gemeinsam, berichte: () => z.berichte, analyse: () => z.analyse, setzeAnalyse: w => { z.analyse = w; }, kurven: () => z.kurven, claudetipps: () => z.claudetipps, setzeTipps: w => { z.claudetipps = w; }, tests: () => z.tests, skripte: () => Object.values(z.skripte), sample: () => z.sample, uploads: () => z.uploads });
const community = erstelleCommunity($('community'), { ...gemeinsam, antworten: () => z.antworten, sample: () => z.sample, setzeOffen: n => { if (n === z.kommentare?.offen) return; z.kommentare = { offen: n }; z.db?.doc('laden/kommentare').set({ offen: n, zeit: new Date().toISOString() }).catch(() => {}); zeichne(); } });
const shorts = erstelleShorts($('shorts'), { ...gemeinsam, shorts: () => z.shorts, uploads: () => z.uploads, videos: () => publisher.videos(), skripte: () => z.skripte, sample: () => z.sample, auftraege: () => z.shortauftraege, fortschritt: () => z.fortschritt, serie: () => ({ laeuft: !!serie() && laeuftAufgabe(serie()), naechster: serie()?.enabled ? serie().next_run_at : '' }), startWarum: shortWarum, papierFrei: () => JSON.stringify(serie() || '').includes('-papier'), reserve: () => grenze().reserve || 0, sendeShort });
const PLATZ = { shorts: ['shorts', shorts], shop: ['shop', shop], analyse: ['analyst', analyst], community: ['community', community], chef: ['chef', chef], salon: ['galerie', salon], upload: ['publisher', publisher], plan: ['kalender', kalender], schnitt: ['cutter', cutter], studio: ['studio', studio], skript: ['autor', autor], credits: ['buchhalter', buchhalter], pruefung: ['pruefer', pruefer], uhren: ['uhrwerk', { zeige() { } }], kapelle: ['andacht', andacht] };

// ---- Chat: Stand der Zimmer einsammeln, Karten ausführen
const gelesen = new Set(), WARTET = { studio: ['bilder', 'schnitt'], schnitt: ['schnitt', 'bilder'] };
const HOLE = { upload: () => publisher.hole(), community: () => community.hole(), analyse: () => analyst.hole(), shop: () => shop.chat.hole() };
async function welt(agent) {
  await HOLE[agent]?.(); const jetzt = new Date(), p = plan(), pk = [];
  for (const x of pakete.liste().filter(y => WARTET[agent]?.includes(y.stand))) { const d = await pakete.hole(x.id); pk.push({ id: x.id, label: d.label, titel: d.titel, stand: x.stand, szenen: Object.keys(d.szenen).sort(), kapitel: d.kapitel || {} }); }
  return { plan: p, heute: tag(jetzt), jetzt, tag: t => tag(new Date(t)), uhr: t => uhr(new Date(t)), planFehler: !!z.planFehler, verpasst: istVerpasst, erledigt: id => erledigt(id) && !istVerpasst(p.find(f => f.id === id)), grenze: grenze(), rest: z.rest, konto: z.konto, berichte: z.berichte, wartet: wartet(), kosten: kosten(p, z.berichte, z.kaeufe, nr => ergebnis(nr) === 'ok'),
    videos: publisher.daten(), gelesen, shorts: shorts.daten(), frei: freierTag(p, tag(Date.now() + 864e5)), laenge, pruefeAusschnitt, kommentare: community.daten(), pruefeAntwort, analyse: z.analyse, pakete: pk, ...shop.chat.daten(), produkttexte: shop.chat.texte };
}
async function lies1(agent, name, a) {
  if (name === 'folgen_suchen') return z.planFehler ? 'Der Folgenplan ist gerade nicht lesbar.' : suchePlan(plan(), a.suche);
  if (name === 'produkt_lesen') return shop.chat.liesText(String(a.produkt || ''));
  if (name === 'saetze_lesen') { const d = await shorts.saetze(String(a.folge || '')); return d && d.saetze.map((s, i) => `${i}: ${s.t}`).join('\n'); }
  if (name === 'video_lesen') { const v = publisher.daten()?.find(x => x.id === a.video); if (v) gelesen.add(v.id); return v && { titel: v.titel, beschreibung: v.beschreibung }; }
}
const RAUMTAT = { skript: autor, upload: publisher, community, shorts, studio, schnitt: cutter };
const chat = erstelleChat($('chat'), { sample: () => z.sample, db: () => z.db, team: id => TEAM.find(r => r.id === id), welt, lies: lies1, redet: id => szene?.redet(id), verlauf: () => zeichne(),
  frisch: async (agent, name, a) => { if (agent === 'shop') { await shop.chat.hole(); await shop.chat.frisch(name, String(a.produkt || '')); } if (name === 'ausschnitt_aendern') await shorts.saetze(a.folge); },
  warum: k => (k.agent === 'shop' ? shop.chat.warum(k.name) : k.direkt ? warum() : !z.db || !z.mcp ? 'Hier nicht verfügbar' : RAUMTAT[k.agent].frei?.() || ''),
  tue: async (k, tat) => { if (k.agent === 'shop') return shop.chat.tue(tat); return sendeGenau(tat, '', '', true); },
  oeffne: async (agent, tat) => { waehle(agent); await RAUMTAT[agent].vorbereiten(tat); $('arbeit').scrollIntoView({ block: 'start', behavior: ruhig ? 'auto' : 'smooth' }); },
  lage: nr => ({ art: ergebnis(nr), grund: z.ergebnisse[nr]?.grund }) });
const laufend = erstelleLaufend($('laufend'), { liste: () => laufende, name: id => TEAM.find(r => r.id === id)?.name || id, gehe: id => waehle(id) });
let arbeitWahl = '';
function zeigeArbeit() {
  const w = PLATZ[z.wahl] ? z.wahl : ''; if (w === arbeitWahl) return; if (arbeitWahl === 'schnitt') cutter.halte(); if (arbeitWahl === 'studio') studio.halte(); for (const v of $('arbeit').querySelectorAll('video')) v.pause(); arbeitWahl = w;
  $('arbeit').hidden = !w; for (const [id, [el, p]] of Object.entries(PLATZ)) { $(el).hidden = id !== w; if (id === w) p.zeige(); }
  if (w === 'shorts' && z.mcp && !publisher.videos()) publisher.hole().then(() => { if (arbeitWahl === 'shorts') arbeitNeu(); });   // Uploads ausserhalb des Büros zählen beim Tageslimit mit
}
function arbeitNeu() { setzePakete(); regal(); setzeUhr(); const p = PLATZ[arbeitWahl]?.[1]; if (p && (!p.ruhig || p.ruhig())) p.zeige(); }

// ---- Beispiel
let takt = null;
function beispiel(an) {
  clearInterval(takt); z.beispiel = an ? [] : null; $('beispielband').hidden = !an; $('beispiel').disabled = an; if (!an) return zeichne();
  const texte = ['Folge 5 ist fällig', 'Genug Credits für die Folge', 'Schreibt den Hook', '14 Bilder und Stimmen in Arbeit', 'Rendert die Folge', 'Prüft den Kontrollbogen', 'Lädt auf YouTube']; let i = 0;
  const weiter = () => { const ende = i >= 7, r = ROLLEN[Math.min(i, 6)]; z.beispiel = [...z.beispiel, { lauf: 'beispiel', folge: 'J1F05', titel: 'Adam und Eva', schritt: r.id, zustand: ende ? 'ende' : 'arbeitet', text: ende ? 'Folge ist geplant für 16:00' : texte[i], zeit: new Date().toISOString() }]; if (i++ >= 7) clearInterval(takt); zeichne(); };
  weiter(); takt = setInterval(weiter, 6000);
}
$('beispiel').onclick = () => { beispiel(true); $('buehne').scrollIntoView({ block: 'start' }); }; $('beispielstop').onclick = () => beispiel(false);

// ---- Start
window.bueroDa = true; zeichne(); starteSzene();
fetch('galerie.json').then(r => r.ok ? r.json() : []).then(l => Array.isArray(l) ? l.filter(b => b && ['folge', 'label', 'titel', 'bild'].every(k => typeof b[k] === 'string') && /^https:\/\//.test(b.url)) : []).then(l => { bilder = l; szene?.bilder(l); if (arbeitWahl === 'salon') salon.zeige(); }).catch(() => {});
const planDa = fetch('folgen.json', { signal: AbortSignal.timeout(12e3) }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(f => { if (!Array.isArray(f.folgen) || !Array.isArray(f.enthalten) || !f.folgen.every(x => x && ['id', 'label', 'titel', 'datum'].every(k => typeof x[k] === 'string') && /^\d{4}-\d\d-\d\d$/.test(x.datum) && !isNaN(Date.parse(x.datum)))) throw 0; z.folgen = f.folgen; z.enthalten = f.enthalten; zeichne(); arbeitNeu(); }).catch(() => { z.planFehler = true; melde('Folgenplan nicht lesbar. Bitte die Seite neu laden.'); zeichne(); });
const nimm = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
nimm('db').then(db => {
  if (!db) { z.fehler = 'Die Meldungen des Teams sind hier nicht verfügbar'; return zeichne(); }
  z.db = db;
  const hoer = (n, tu) => db.collection(n).onSnapshot(s => { if (!s.metadata?.fromCache) z.da.add(n); tu(s.docs.map(d => ({ id: d.id, ...d.data() }))); arbeitNeu(); }, () => { z.da.delete(n); arbeitNeu(); });
  hoer('videos', l => { z.termine = Object.fromEntries(l.map(d => [d.id, d])); publisher.termine(z.termine); }); hoer('auftraege', l => { z.auftraege = l.sort((a, b) => (a.zeit < b.zeit ? -1 : 1)); zeichne(); }); hoer('pakete', l => { z.pakete = l; }); hoer('kaeufe', l => { z.kaeufe = l.sort((a, b) => (a.zeit < b.zeit ? -1 : 1)); }); hoer('uploads', l => { z.uploads = Object.fromEntries(l.map(d => [d.id, d])); }); hoer('weiter', l => { z.weiter = Object.fromEntries(l.map(d => [d.id, d])); });
  hoer('ergebnisse', l => { z.ergebnisse = Object.fromEntries(l.map(d => [d.id, d])); chat.setze(); zeichne(); }); hoer('chats', l => chat.setze(l));
  hoer('berichte', l => { z.berichte = Object.fromEntries(l.map(d => [d.id, d])); }); hoer('zahlen', l => { z.kurven = l.find(d => d.id === 'kurven') || z.kurven; z.claudetipps = l.find(d => d.id === 'tipps') || z.claudetipps; z.analyse = l.find(d => d.id === 'analyse') || z.analyse; });
  for (const n of ['ablage', 'filme', 'skripte']) hoer(n, l => { z[n] = Object.fromEntries(l.map(d => [d.id, d])); }); hoer('ideen', l => { z.ideen = l; }); hoer('tests', l => { z.tests = l; });
  hoer('fortschritt', l => { z.fortschritt = l; zeichne(); }); hoer('shopauftraege', l => { z.shopauftraege = l.sort((a, b) => (a.zeit < b.zeit ? -1 : 1)); zeichne(); }); hoer('shorts', l => { z.shorts = l; zeichne(); }); hoer('shortauftraege', l => { z.shortauftraege = l; zeichne(); }); hoer('vorschlaege', l => { z.vorschlaege = l; }); hoer('antworten', l => { z.antworten = Object.fromEntries(l.map(d => [d.id, d])); }); hoer('laden', l => { z.laden = l.find(d => d.punkte) || z.laden; z.kommentare = l.find(d => d.id === 'kommentare') || z.kommentare; zeichne(); });
  db.collection('shoplog').orderBy('zeit', 'desc').limit(300).onSnapshot(s => { z.shoplog = s.docs.map(d => ({ ...d.data(), id: d.id })); if (arbeitWahl === 'shop') arbeitNeu(); }, () => {});
  const warte = setTimeout(() => { z.fehler = 'Die Meldungen des Teams laden noch'; zeichne(); }, 10e3);
  db.collection('events').orderBy('zeit', 'desc').limit(300).onSnapshot(s => { if (s.metadata?.fromCache && !z.events) return; clearTimeout(warte); z.fehler = ''; z.events = s.docs.map(d => d.data()); zeichne(); regal(); },
    () => { clearTimeout(warte); z.events = null; z.fehler = 'Keine Verbindung zu den Meldungen. Seite neu laden.'; zeichne(); });
});
nimm('sample').then(s => { z.sample = s; if (s) { arbeitNeu(); chat.zeige(); } });
nimm('mcp').then(async mcp => {
  await planDa;
  if (!mcp) { z.mcpFehlt = true; zeichne(); arbeitNeu(); return melde('Aufgaben sind hier nicht verfügbar. Öffne die Seite auf claude.ai mit deinem Konto.'); }
  z.mcp = mcp; arbeitNeu();
  mcp.watchTool('ElevenLabs', 'account_get_usage', {}, ev => {
    if (ev.type === 'error') return;                         // der Buchhalter sagt selbst, wenn der Stand fehlt
    const c = ev.result?.payload, rest = c?.character_limit - c?.character_count; if (!Number.isFinite(rest)) return;
    z.konto = { rest, limit: c.character_limit, reset: (c.next_character_count_reset_unix || 0) * 1000 }; const erst = z.rest !== rest; z.rest = rest; if (erst && arbeitWahl === 'credits') arbeitNeu();
  }, { refetchInterval: 600e3 });
  mcp.watchTool(S, 'list_triggers', { limit: 100 }, ev => {
    if (z.beschaeftigt) return;
    if (ev.type === 'error') { if (!ev.error?.retryable) { z.aufgaben = null; $('aufgaben').replaceChildren(neu('li', 'Gerade nicht lesbar.', 'leise')); bildAufgaben = ''; } melde(fehlertext(ev.error)); return zeichne(); }
    try { const vorher = !!ausfuehrer(); if (ev.result.payload?.next_cursor) { lies().then(zeichne).catch(e => melde(fehlertext(e))); return; } uebernimm(ev.result.payload); if (vorher !== !!ausfuehrer()) arbeitNeu(); if (/Wird geladen|Fehler|Unerwartet/.test($('ameldung').textContent)) melde(z.aufgaben.length ? '' : 'Keine geplanten Aufgaben'); mcp.listTools(S).then(r => { const t = r.servers.flatMap(s => s.tools.map(x => x.name)); if (t.length) { z.werkzeuge = new Set(t); zeichne(); } }).catch(() => {}); } catch (e) { melde(fehlertext(e)); }
    zeichne();
  }, { refetchInterval: 60e3 });
});
setInterval(() => { zeichne(); setzeUhr(); if (arbeitWahl === 'chef') chef.zeige(); }, 30e3);
