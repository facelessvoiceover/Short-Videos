// Reine Logik des Büros: kein DOM, kein Netz. Getestet in logik.test.mjs.
export const ROLLEN = [
  { id: 'plan', name: 'Planer', job: 'Prüft, welche Folge heute fällig ist' },
  { id: 'credits', name: 'Buchhalter', job: 'Behält die ElevenLabs-Credits im Blick' },
  { id: 'skript', name: 'Autor', job: 'Schreibt das Skript zur Bibelstelle' },
  { id: 'studio', name: 'Studio', job: 'Erzeugt Bilder und Stimme' },
  { id: 'schnitt', name: 'Cutter', job: 'Schneidet und rendert die Folge' },
  { id: 'pruefung', name: 'Prüfer', job: 'Kontrolliert Bild und Botschaft' },
  { id: 'upload', name: 'Publisher', job: 'Lädt die Folge auf YouTube' },
];
/** Neue Agenten: arbeiten auf Klick und melden sich nicht aus der Serie. */
export const NEUE = [
  { id: 'shorts', name: 'Shorts-Macher', job: 'Macht aus fertigen Folgen kurze Hochformat-Clips' },
  { id: 'analyse', name: 'Analyst', job: 'Zeigt, wie der Kanal läuft und wo Zuschauer aussteigen' },
  { id: 'community', name: 'Community', job: 'Liest YouTube-Kommentare und beantwortet sie mit dir' },
  { id: 'shop', name: 'Shop-Betreuer', job: 'Führt den Shop: Bestellungen, Preise, Produkte, Aufträge' },
];
const MIN = 60e3, STUMM = 45 * MIN, SPERRE = 60 * MIN, TZ = 'Europe/Zurich';
// Einmal anlegen: Ein neuer Formatierer kostet auf dem Handy fast eine Millisekunde
const TAGFORM = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, dateStyle: 'short' }); const UHRFORM = new Intl.DateTimeFormat('de-CH', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export const tag = t => TAGFORM.format(t);
/** Windsor (Gratis-Konto) liefert nur die letzten 30 Tage und lehnt ältere Startdaten ganz ab. */
export const datenAb = (jetzt = Date.now(), beginn = '') => { const d = tag(+new Date(jetzt) - 29 * 864e5); return d > beginn ? d : beginn; };
export const uhr = t => UHRFORM.format(t);
export const istAusfuehrer = a => /büro-ausführer/i.test(a?.name || '');
export const istShop = a => /northloom shop-auftrag/i.test(a?.name || '');
export const istSerie = a => /northloom serie/i.test(a?.name || '');

/** Meldungen des neusten Laufs, zeitlich sortiert. Ungültige und künftige Zeiten zählen nicht. */
function neusterLauf(events, jetzt) {
  const ok = events.map(e => ({ ...e, t: Date.parse(e.zeit) }))
    .filter(e => e.lauf && ROLLEN.some(r => r.id === e.schritt) && e.t <= +jetzt + 5 * MIN)
    .sort((a, b) => a.t - b.t);
  const lauf = ok.at(-1)?.lauf;
  return ok.filter(e => e.lauf === lauf);
}

export function ableiten(events, jetzt = new Date()) {
  const rollen = Object.fromEntries(ROLLEN.map(r => [r.id, { zustand: 'pause', text: '', zeit: null }]));
  const l = neusterLauf(events || [], jetzt), z = l.at(-1);
  const leer = { rollen, laeuft: false, problem: false, stumm: false, folge: '', titel: '', zeit: null, lauf: '' };
  if (!z) return leer;
  const problem = z.zustand === 'problem', wartet = z.zustand === 'wartet', ende = z.zustand === 'ende' || wartet;
  const heute = tag(z.t) === tag(jetzt), stumm = !problem && !ende && jetzt - z.t > STUMM;
  const s = {
    ...leer, lauf: z.lauf, laeuft: !problem && !ende && !stumm, problem: problem && heute, stumm: stumm && heute,
    folge: l.findLast(e => e.folge)?.folge || '', titel: l.findLast(e => e.titel)?.titel || '', zeit: z.t, ende,
  };
  if (!heute && !s.laeuft) return s;                       // gestern fertig: alle haben Pause
  const bis = ROLLEN.findIndex(r => r.id === z.schritt);
  ROLLEN.forEach((r, i) => {
    const e = l.findLast(x => x.schritt === r.id);
    const zustand = i < bis || (i === bis && ende && !wartet) ? 'fertig'  : i > bis ? 'pause' : wartet ? 'wartet' : problem ? 'problem' : stumm ? 'stumm' : 'arbeitet';
    rollen[r.id] = { zustand, text: String(e?.text || ''), zeit: e?.t || null };
  });
  return s;
}

export function laeuftAufgabe(a) {
  const r = a?.last_run;
  return !!r && !r.finished_at && !/SUCCEEDED|FAILED|CANCEL|ERROR|TIMED?_?OUT|SKIPPED/.test(r.status || '');
}

/** Schutz vor doppelter Folge: der Plan steht bis zum Laufende auf «geplant». events === null: nicht lesbar. */
export function sperre(aufgabe, events, jetzt = new Date()) {
  const zu = grund => ({ gesperrt: true, grund, warnung: '' });
  if (!istSerie(aufgabe)) return laeuftAufgabe(aufgabe) ? zu('Läuft gerade') : { gesperrt: false, grund: '', warnung: '' };
  if (!events) return zu('Laufstand nicht lesbar');
  const s = ableiten(events, jetzt);
  if (s.laeuft || laeuftAufgabe(aufgabe)) return zu('Läuft gerade');
  const start = Date.parse(aufgabe.last_fired_at || aufgabe.last_run?.fired_at || '');
  if (jetzt - start < SPERRE) return zu(`Gesperrt bis ${uhr(start + SPERRE)}`);
  const naechster = Date.parse(aufgabe.next_run_at || '');
  if (aufgabe.enabled && naechster > +jetzt && naechster - jetzt < SPERRE) return zu(`Startet um ${uhr(naechster)} von selbst`);
  const warnung = s.problem ? 'Der heutige Lauf endete mit einem Problem.' : s.stumm ? 'Der heutige Lauf hat sich nie fertig gemeldet.' : '';
  return { gesperrt: false, grund: '', warnung: warnung && `${warnung} Ein neuer Start kann die Folge doppelt produzieren und nochmals Credits kosten. Prüfe zuerst YouTube und ElevenLabs.` };
}

/** Nur «Uhrzeit an Wochentagen» in Zürcher Zeit. Alles andere: null (nur lesbar). */
export function leseZeitplan(cron) {
  const m = /^CRON_TZ=Europe\/Zurich (\d{1,2}) (\d{1,2}) \* \* (\S+)$/.exec((cron || '').trim());
  if (!m || m[1] > 59 || m[2] > 23) return null;
  const tage = new Set();
  for (const teil of m[3] === '*' ? ['0-6'] : m[3].split(',')) {
    const b = /^([0-7])(?:-([0-7]))?$/.exec(teil);
    if (!b || +(b[2] ?? b[1]) < +b[1]) return null;
    for (let i = +b[1]; i <= +(b[2] ?? b[1]); i++) tage.add(i % 7);
  }
  return { h: +m[2], m: +m[1], tage: [...tage].sort() };
}
export function baueZeitplan({ h, m, tage }) {
  if (!tage.length) throw new Error('Mindestens ein Tag');
  return `CRON_TZ=Europe/Zurich ${m} ${h} * * ${tage.length === 7 ? '*' : [...tage].sort().join(',')}`;
}
export function klartext(cron) {
  const z = leseZeitplan(cron);
  if (!z) return cron ? `Eigener Zeitplan (${cron})` : 'Ohne Zeitplan';
  const t = `${z.h}`.padStart(2, '0') + ':' + `${z.m}`.padStart(2, '0');
  const s = [...z.tage].sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(i => TAGE[i]).join(', ');
  return `${z.tage.length === 7 ? 'Täglich' : s === 'Mo, Di, Mi, Do, Fr' ? 'Montag bis Freitag' : s} um ${t}`;
}

export function naechste(folgen, events, jetzt = new Date(), n = 5) {
  const fertig = new Set((events || []).filter(e => ['ende', 'wartet'].includes(e.zustand)).map(e => e.folge));
  return folgen.filter(f => !f.gestrichen && f.datum >= tag(jetzt) && !fertig.has(f.id)).sort((a, b) => a.datum < b.datum ? -1 : 1).slice(0, n);
}
