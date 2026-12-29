// Was die Agenten mit ihrem Körper tun: Grundhaltung je Tätigkeit, dazu zufällige Gesten je Charakter. Reine Rechnung, ohne 3D.
// Masse in Metern, stehend gemessen: x nach links der Figur, y ab Boden, z nach vorn. Sitzende rechnen genauso, figuren.js senkt sie ab.
// Hände: 0 rechts, 1 links. Bei Händen zählt x nach aussen, darum gilt dieselbe Angabe für beide Seiten.
const { sin, cos, PI, max, min, abs } = Math, weich = (x, a, b) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, puls = (u, a, b, r = 0.08) => weich(u, a, a + r) * (1 - weich(u, b - r, b));

/** tempo der Bewegung, gross der Gesten, pause = Sekunden Ruhe zwischen Gesten, neig = Haltung des Rückens, lach = Grundlächeln, lieb = Lieblingsgesten, gang = [Schrittlänge, Armschwung, Hüfte, Tempo] */
export const CHARAKTER = {
  plan: { tempo: 1, gross: 1, pause: [4, 9], neig: -0.02, lach: 0.15, lieb: { nachdenken: 3, uhr: 2, zeigen: 2, haende_ruecken: 2 }, gang: [1.02, 1, 0.9, 1.03] },
  credits: { tempo: 0.72, gross: 0.65, pause: [7, 15], neig: 0.05, lach: 0.05, lieb: { brille: 4, pruefen: 3, uhr: 2, bart: 3 }, gang: [0.88, 0.6, 0.7, 0.85] },
  skript: { tempo: 0.8, gross: 0.85, pause: [6, 13], neig: 0.02, lach: 0.25, lieb: { traeumen: 4, nachdenken: 3, haar: 2, seufzen: 2 }, gang: [0.94, 0.8, 1.15, 0.9] },
  studio: { tempo: 0.95, gross: 1.1, pause: [4, 10], neig: 0, lach: 0.3, lieb: { abstand: 4, kopf_schief: 3, haar: 2 }, gang: [0.98, 1, 1.2, 0.97] },
  schnitt: { tempo: 1.1, gross: 0.9, pause: [4, 9], neig: 0.07, lach: 0.1, lieb: { mitwippen: 5, kopfhoerer: 4, nacken: 2 }, gang: [1, 1.1, 0.9, 1] },
  pruefung: { tempo: 0.95, gross: 0.8, pause: [4, 9], neig: -0.03, lach: 0.05, lieb: { brille: 4, naeher: 3, notieren: 2, verschraenkt: 2 }, gang: [0.98, 0.75, 0.85, 1.02] },
  upload: { tempo: 0.95, gross: 1.15, pause: [4, 10], neig: -0.04, lach: 0.3, lieb: { ansagen: 4, sakko: 3, zeigen: 2, haende_huefte: 2 }, gang: [1.06, 1.05, 0.85, 1.02] },
  shorts: { tempo: 1.35, gross: 1.3, pause: [1.5, 5], neig: -0.01, lach: 0.5, lieb: { tanzen: 4, jubeln: 3, selfie: 3, haar: 2, wippen: 3 }, gang: [1, 1.3, 1.3, 1.1] },
  analyse: { tempo: 0.85, gross: 0.9, pause: [5, 12], neig: 0.01, lach: 0.2, lieb: { staunen: 4, traeumen: 3, notieren: 2 }, gang: [0.96, 0.8, 1.05, 0.93] },
  community: { tempo: 1.05, gross: 1.2, pause: [3, 7], neig: 0.01, lach: 0.55, lieb: { lachen: 5, herz: 4, freuen: 3, winken: 2 }, gang: [1, 1.15, 1, 1.02] },
  ich: { tempo: 1, gross: 0.9, pause: [6, 12], neig: 0, lach: 0.2, lieb: { nachdenken: 2, uhr: 2, haende_huefte: 1 }, gang: [1, 0.95, 0.95, 1.02] },
  shop: { tempo: 1.15, gross: 1, pause: [3, 7], neig: 0, lach: 0.35, lieb: { schuerze: 4, haende_huefte: 3, zaehlen: 2 }, gang: [0.98, 1.1, 1.1, 1.07] },
};

// ---- Bausteine
const hand = (H, s, o) => { H.hand[s] = { am: null, an: null, pol: null, w: 0, h: 'locker', ...o }; }, beide = (H, o) => { hand(H, 0, o); hand(H, 1, o); };
const plus = (H, teil, x, y = 0, z = 0) => { const a = H[teil]; a[0] += x; a[1] += y; a[2] += z; }, blick = (H, hoch, seite) => { H.auge[0] += seite; H.auge[1] += hoch; };
const ding = (H, name, p, r = [0, 0, 0], am = null) => { H.ding[name] = { p, r, am }; }, haelt = (H, s, name, griff = s ? 'l' : 'r') => hand(H, s, { an: [name, griff], w: 9 });
const HAENGT = { pol: [0.2, -1, -1], p: [0.266, 0.874, 0.03], f: [0.06, -1, 0.14], i: [-1, 0, -0.18], h: 'locker' }, SCHOSS = { p: [0.115, 1.045, 0.27], f: [-0.35, -0.1, 1], i: [0, -1, 0.05], h: 'locker' };
const tischhand = (c, x = 0.2, z = 0.3, dr = -0.3) => ({ p: [x, c.T + 0.042, z], f: [dr, -0.05, 1], i: [0, -1, -0.05], h: 'flach', pol: [0.7, -0.7, -0.3] });
/** Hand am Kopf, gemessen ab der Augenmitte: so trifft sie das Gesicht auch bei geneigtem Kopf. */
const kopf = (p, f, i, h, pol = [0.8, -1, 0]) => ({ am: 'kopf', p, f, i, h, pol });
const KINN = kopf([0.045, -0.24, 0.1], [-0.3, 1, 0.12], [-0.35, 0.1, -1], 'kinn'), BRILLE = kopf([0.125, -0.12, 0.12], [-0.5, 0.85, -0.3], [-0.75, -0.3, -0.5], 'prise'), OHR = kopf([0.165, -0.13, -0.02], [-0.32, 0.95, 0.02], [-1, -0.3, 0], 'flach'), HAAR = kopf([0.165, -0.07, 0.03], [-0.42, 0.75, -0.55], [-0.9, -0.3, 0.2], 'locker'), NACKEN = kopf([0.15, -0.1, -0.1], [-0.88, -0.1, -0.42], [-0.3, 0.1, 1], 'flach', [1, 0.1, 0.1]), MUND = kopf([0.085, -0.15, 0.135], [-0.65, 0.75, -0.15], [-0.25, -0.05, -1], 'flach');
const HUEFTHAND = { p: [0.262, 1.045, 0.02], f: [-0.5, -0.42, 0.75], i: [-0.85, 0, -0.5], h: 'flach', pol: [1, 0, -0.45] };
const tief = (H, a) => { H.schulter[0] += a; H.schulter[1] += a; };

// ---- Allgemeine Gesten. c: u 0..1 Verlauf, t Sekunden, g Grösse, s zufällige Seite (0|1), v = ±1, z Zufallszahl 0..1, T Tischhöhe, sitzt
const seite = c => c.s ? 1 : -1;
const ALLGEMEIN = {
  umschauen: [3, 5, (H, c) => { const w = seite(c) * (c.u < 0.55 ? 0.62 : -0.35) * (0.7 + c.z * 0.5); plus(H, 'kopf', -0.02, w * 0.75); plus(H, 'brust', 0, w * 0.18); blick(H, 0.05, w * 0.4); }],
  nacken: [2.8, 4, (H, c) => { const a = c.u * PI * 2; plus(H, 'kopf', 0.1 + cos(a) * 0.14, 0, sin(a) * 0.3 * seite(c)); H.lid += 0.6 * puls(c.u, 0.1, 0.9); tief(H, -0.05); }],
  schultern: [2.2, 3.2, (H, c) => { const a = c.u * PI * 4; tief(H, 0.16 * max(0, sin(a))); plus(H, 'brust', -0.05 * sin(a)); }],
  kratzen: [2.2, 3.2, (H, c) => { hand(H, c.s, { ...HAAR, h: 'tippen', p: [0.16, -0.06 + sin(c.t * 16) * 0.006, 0.02 + sin(c.t * 16) * 0.008], w: 14 }); plus(H, 'kopf', 0.06, 0, seite(c) * -0.1); H.braue += 0.4; }],
  durchatmen: [3, 4.5, (H, c) => { const a = puls(c.u, 0, 0.6, 0.3); tief(H, a * 0.1); plus(H, 'brust', -0.09 * a); plus(H, 'kopf', -0.07 * a); H.lid += a * 0.7; H.mund += 0.25 * puls(c.u, 0.55, 0.95, 0.15); }],
};
const STEHEND = {
  gewicht: [3, 6, (H, c) => { H.stand = -H.stand; }],
  haende_huefte: [4, 7, (H, c) => { beide(H, HUEFTHAND); plus(H, 'brust', -0.05); }],
  verschraenkt: [5, 9, (H, c) => { hand(H, c.s, { p: [-0.062, 1.215, 0.205], f: [-1, 0.16, 0.0], i: [0, 0.05, -1], h: 'locker', pol: [0.9, -0.75, 0.1] }); hand(H, 1 - c.s, { p: [-0.03, 1.165, 0.165], f: [-1, 0.05, -0.12], i: [0.0, 0.1, -1], h: 'locker', pol: [0.9, -0.75, 0.1] }); }],
  haende_ruecken: [5, 9, (H, c) => { for (const s of [0, 1]) hand(H, s, { p: [0.075 - s * 0.03, 0.985 - s * 0.03, -0.225], f: [-0.75, -0.65, 0], i: [0, 0, -1], h: 'locker', pol: [0.9, 0, -1] }); plus(H, 'brust', -0.05); }],
  uhr: [2.6, 3.4, (H, c) => { hand(H, 1, { p: [0.03, 1.2, 0.3], f: [-1, 0.03, 0.12], i: [0.0, -1, 0.25], h: 'locker', pol: [1, -0.3, 0] }); hand(H, 0, { ...HAENGT }); plus(H, 'kopf', 0.36, 0.12); blick(H, -0.2, 0.05); }],
  aermel: [3, 4, (H, c) => { const s = c.s; hand(H, s, { p: [0.06, 1.12, 0.29], f: [-0.75, 0.05, 0.75], i: [0.1, -1, 0], h: 'locker' }); hand(H, 1 - s, { p: [-0.02 + 0.012 * sin(c.t * 5), 1.175, 0.24], f: [-0.75, -0.25, 0.55], i: [-0.1, -1, 0], h: 'prise' }); plus(H, 'kopf', 0.32, seite(c) * 0.15); }],
  wippen: [3, 5, (H, c) => { const a = sin(c.t * 5); H.becken[1] += abs(a) * 0.012; plus(H, 'rumpfr', 0, a * 0.05, a * 0.02); H.lachen += 0.3; }],
};
const hocke = { ...ALLGEMEIN }, stehend = { ...ALLGEMEIN, ...STEHEND };
const SITZEND = {
  strecken: [3.5, 5, (H, c) => { const a = puls(c.u, 0.05, 0.85, 0.2); if (a > 0.3) beide(H, { p: [0.12, 1.86, 0.02], f: [-0.75, 0.65, 0], i: [0, 1, 0.1], h: 'locker', pol: [1, 0.1, 0.2] }); plus(H, 'brust', -0.16 * a); plus(H, 'bauch', -0.08 * a); plus(H, 'kopf', -0.2 * a); H.lid += a * 0.8; }],
  gaehnen: [3, 4, (H, c) => { const a = puls(c.u, 0.1, 0.85, 0.2); if (a > 0.2) hand(H, c.s, MUND); H.mund += a; H.lid += a * 0.95; plus(H, 'kopf', -0.14 * a); plus(H, 'brust', -0.05 * a); }],
  zuruecklehnen: [4, 7, (H, c) => { plus(H, 'rumpfr', -0.16); plus(H, 'brust', -0.04); plus(H, 'kopf', 0.1); beide(H, SCHOSS); }],
};
const sitzend = { ...hocke, ...SITZEND };
const nachdenken = [4, 7, (H, c) => { const s = c.s; hand(H, s, KINN); plus(H, 'kopf', -0.04, seite(c) * 0.22, seite(c) * -0.1); blick(H, 0.28, seite(c) * 0.3); H.braue += 0.35; if (!c.sitzt) hand(H, 1 - s, { p: [-0.02, 1.15, 0.2], f: [-1, 0.1, 0.05], i: [0, 0.15, -1], h: 'locker', pol: [0.9, -0.6, 0] }); }];
const brille = [2, 3, (H, c) => { hand(H, c.s, { ...BRILLE, p: [0.125, -0.12 + 0.008 * puls(c.u, 0.35, 0.7), 0.12], w: 10 }); plus(H, 'kopf', 0.08); H.lid += 0.5 * puls(c.u, 0.3, 0.75); }];
const haar = [2.4, 3.6, (H, c) => { const a = weich(c.u, 0.25, 0.75); hand(H, c.s, { ...HAAR, p: [0.15 + 0.02 * a, -0.03 - 0.1 * a, 0.075 - 0.09 * a] }); plus(H, 'kopf', 0.03, 0, seite(c) * -0.12); H.lachen += 0.2; }];
const traeumen = [5, 8, (H, c) => { plus(H, 'kopf', -0.16, seite(c) * 0.42, seite(c) * 0.07); blick(H, 0.2, seite(c) * 0.25); H.lachen += 0.25; H.lid += 0.12; }];
const EIGEN = { brille: id => ['credits', 'pruefung'].includes(id), haar: id => ['skript', 'studio', 'pruefung', 'shorts', 'analyse', 'shop'].includes(id), kopfhoerer: id => ['schnitt', 'upload'].includes(id), sakko: id => ['plan', 'pruefung', 'upload'].includes(id), schuerze: id => ['studio', 'shop'].includes(id), bart: id => id === 'credits' };
const PERSON = {
  brille, haar, nachdenken, traeumen,
  kopfhoerer: [2.4, 3.6, (H, c) => { hand(H, c.s, { ...OHR, w: 10 }); plus(H, 'kopf', 0.05, 0, seite(c) * 0.13); H.lid += 0.25; }],
  sakko: [2.4, 3.2, (H, c) => { beide(H, { p: [0.105, 1.2 - 0.05 * weich(c.u, 0.3, 0.7), 0.2], f: [-0.62, 0.35, 0.35], i: [-0.3, 0, -1], h: 'prise', pol: [1, -0.5, 0] }); plus(H, 'brust', -0.05); plus(H, 'kopf', -0.05); }],
  schuerze: [2.4, 3.4, (H, c) => { const a = sin(c.t * 7) * 0.03; beide(H, { p: [0.12, (c.tischda ? c.T + 0.22 : 1.03) + a, 0.205], f: [-0.25, -0.95, 0.15], i: [-0.2, 0, -1], h: 'flach', pol: [1, -0.2, -0.3] }); plus(H, 'kopf', 0.3); }],
  bart: [2.6, 4, (H, c) => { hand(H, c.s, { ...KINN, p: [0.05, -0.215 - 0.025 * weich(sin(c.t * 2.2), -1, 1), 0.1], h: 'prise' }); plus(H, 'kopf', 0.04, seite(c) * 0.12); H.braue += 0.2; }],
};

// ---- Tätigkeiten: haltung = Grundhaltung, gesten = eigene Gesten. Name: [mind. Sekunden, höchst. Sekunden, Bewegung]
const schreibt = (H, c, name, x, z, breit = 0.12) => { const zeile = (c.t * 0.055) % (breit + 0.02), lauf = min(zeile, breit), hebt = zeile > breit ? 0.03 : 0; ding(H, name, [x + breit / 2 - lauf + sin(c.t * 11) * 0.003, c.T + 0.012 + hebt + max(0, sin(c.t * 13)) * 0.003, z + sin(c.t * 14.3) * 0.0045], [-0.55, 0, 0.42]); haelt(H, 0, name); };
const lehnt = (H, a, k) => { plus(H, 'rumpfr', a * 0.45); plus(H, 'bauch', a * 0.3); plus(H, 'brust', a * 0.25); plus(H, 'kopf', k); };
const FACH = {
  feder: {
    haltung(H, c) { lehnt(H, 0.24, 0.26); hand(H, 1, tischhand(c, 0.13, 0.36, -0.55)); schreibt(H, c, 'feder', -0.1, 0.4); blick(H, -0.3, -0.1); },
    gesten: {
      eintauchen: [2.6, 3.4, (H, c) => { const a = puls(c.u, 0.18, 0.7, 0.18), tau = puls(c.u, 0.38, 0.62, 0.1); ding(H, 'feder', [-0.1 - 0.17 * a, c.T + 0.03 + 0.09 * a - 0.07 * tau, 0.4 + 0.05 * a], [-0.45, 0, 0.3]); haelt(H, 0, 'feder'); plus(H, 'kopf', 0, -0.2 * a); }],
      ueberlegen: [4, 7, (H, c) => { ding(H, 'feder', [-0.1, 1.45, 0.31], [-1.1, 0, -0.3]); haelt(H, 0, 'feder'); plus(H, 'rumpfr', -0.07); plus(H, 'kopf', -0.36, 0.2, 0.08); blick(H, 0.55, 0.3); H.braue += 0.4; }],
      durchlesen: [4, 6, (H, c) => { ding(H, 'feder', [-0.17, c.T + 0.05, 0.34], [-0.8, 0, 0.55]); haelt(H, 0, 'feder'); plus(H, 'kopf', 0.05, sin(c.t * 1.6) * 0.1); blick(H, -0.1, sin(c.t * 1.6) * 0.25); H.lachen += 0.3 * weich(c.u, 0.5, 0.8); }],
      blatt_ruecken: [2.4, 3.4, (H, c) => { const a = puls(c.u, 0.2, 0.75, 0.2); hand(H, 1, { ...tischhand(c, 0.13 + 0.05 * a, 0.36 + 0.03 * a, -0.55) }); ding(H, 'feder', [-0.15, c.T + 0.07, 0.36], [-0.6, 0, 0.5]); haelt(H, 0, 'feder'); }],
      seufzen: [3, 4, (H, c) => { const a = puls(c.u, 0.05, 0.6, 0.25); tief(H, 0.12 * a - 0.06 * weich(c.u, 0.6, 0.8)); plus(H, 'kopf', -0.2 * a); H.mund += 0.3 * puls(c.u, 0.5, 0.9, 0.15); H.lid += 0.5 * a; }],
      streichen: [2, 3, (H, c) => { ding(H, 'feder', [-0.05 - 0.1 * (0.5 + 0.5 * sin(c.t * 9)), c.T + 0.012, 0.42], [-0.55, 0, 0.42]); haelt(H, 0, 'feder'); plus(H, 'kopf', 0.05, 0, 0.08); H.braue -= 0.5; }],
      traeumen,
    },
  },
  pinsel: {
    haltung(H, c) { const x = -0.06 + sin(c.t * 0.42) * 0.13, y = 1.42 + sin(c.t * 0.61) * 0.1; ding(H, 'pinsel', [x + sin(c.t * 5.5) * 0.02, y + cos(c.t * 5.5) * 0.012, 0.545], [-1.25, 0.12, 0.0]); haelt(H, 0, 'pinsel'); ding(H, 'palette', [0.17, 1.17, 0.31], [0.12, 0, -0.08]); haelt(H, 1, 'palette'); plus(H, 'brust', 0.03, 0.06); blick(H, 0, -x); },
    gesten: {
      farbe_holen: [2.6, 3.6, (H, c) => { const a = puls(c.u, 0.15, 0.8, 0.18); if (a > 0.4) { ding(H, 'pinsel', [0.14 + sin(c.t * 8) * 0.025, 1.195, 0.33 + cos(c.t * 8) * 0.015], [-0.35, 0, 0.6]); haelt(H, 0, 'pinsel'); } plus(H, 'kopf', 0.36 * a, 0.22 * a); }],
      abstand: [4, 6, (H, c) => { const a = puls(c.u, 0.1, 0.9, 0.18); H.becken[2] -= 0.05 * a; plus(H, 'brust', -0.1 * a); plus(H, 'kopf', -0.02, 0, 0.2 * a * seite(c)); ding(H, 'pinsel', [-0.2, 1.24, 0.33], [-0.5, 0.2, 0.1]); haelt(H, 0, 'pinsel'); H.braue += 0.25; }],
      mass_nehmen: [3, 4.4, (H, c) => { ding(H, 'pinsel', [-0.05, 1.56, 0.52], [0, 0, 0.05]); haelt(H, 0, 'pinsel'); H.zwinker = c.s ? 1 : 2; plus(H, 'kopf', 0, 0, 0.09); }],
      feine_striche: [4, 6, (H, c) => { H.becken[2] += 0.03; lehnt(H, 0.12, -0.06); ding(H, 'pinsel', [0.02 + (c.u - 0.5) * 0.08, 1.36 + sin(c.t * 7) * 0.008, 0.545], [-1.25, 0, 0]); haelt(H, 0, 'pinsel'); H.lid += 0.2; }],
      grosser_bogen: [3, 4, (H, c) => { const a = c.u * PI * 1.6 - 0.6; ding(H, 'pinsel', [-0.02 + cos(a) * 0.2, 1.42 + sin(a) * 0.15, 0.54], [-1.2, 0, 0]); haelt(H, 0, 'pinsel'); plus(H, 'rumpfr', 0, cos(a) * 0.12, 0); H.lachen += 0.25; }],
      kopf_schief: [2.6, 4, (H, c) => { plus(H, 'kopf', 0, 0, seite(c) * 0.24); H.braue += 0.3; }],
    },
  },
  regler: {
    haltung(H, c) { lehnt(H, 0.17, 0.08); for (const s of [0, 1]) hand(H, s, { ...tischhand(c, 0.12, 0.36 + sin(c.t * 0.9 + s * 1.7) * 0.035, -0.12), p: [0.12 + sin(c.t * 0.5 + s) * 0.03, c.T + 0.055, 0.35 + sin(c.t * 0.9 + s * 1.7) * 0.035], h: 'tippen' }); blick(H, 0.05, 0); },
    gesten: {
      mitwippen: [4, 7, (H, c) => { const a = sin(c.t * 7.2); plus(H, 'kopf', 0.07 * max(0, a) + 0.02, 0, 0.05 * sin(c.t * 3.6)); plus(H, 'brust', 0.015 * a); hand(H, c.s, { ...tischhand(c, 0.2, 0.32), p: [0.2, c.T + 0.05 + 0.012 * max(0, a), 0.32], h: 'tippen', w: 16 }); H.lachen += 0.25; }],
      schneiden: [2.4, 3.6, (H, c) => { const a = max(0, sin(c.t * 8)); hand(H, 0, { ...tischhand(c, 0.06, 0.38, -0.2), p: [0.06, c.T + 0.05 + a * 0.03, 0.38], h: 'zeigen', w: 18 }); plus(H, 'kopf', 0.12); }],
      zurueckspulen: [3, 4.6, (H, c) => { hand(H, 1, { ...tischhand(c, 0.1, 0.37, -0.2), p: [0.1 + cos(c.t * 6) * 0.03, c.T + 0.055, 0.36 + sin(c.t * 6) * 0.03], h: 'prise', w: 14 }); plus(H, 'kopf', 0.04, 0.1); }],
      rahmen: [3, 4.5, (H, c) => { for (const s of [0, 1]) hand(H, s, { p: [0.135, 1.5 + (s ? 0.02 : -0.02), 0.4], f: [s ? -0.15 : -0.05, 1, 0.05], i: [-1, 0, 0.1], h: [0.02, 0.95, 1, 1, -0.4, -0.75, -0.1, 0] }); H.zwinker = 1; H.lachen += 0.3; }],
      genau_hinsehen: [3, 5, (H, c) => { lehnt(H, 0.14, -0.14); H.braue -= 0.35; H.lid += 0.25; }],
      daumen_hoch: [2.2, 3, (H, c) => { hand(H, c.s, { p: [0.2, 1.3, 0.36], f: [-0.5, 0, 0.9], i: [-0.9, 0, -0.5], h: 'daumen' }); H.lachen += 0.7; plus(H, 'kopf', 0.05 * sin(c.t * 5)); }],
    },
  },
  muenzen: {
    haltung(H, c) { const u = (c.t * 0.42 * c.te) % 1, a = weich(u, 0.12, 0.5) - weich(u, 0.62, 0.98), hoch = sin(PI * weich(u, 0.1, 0.55)) + sin(PI * weich(u, 0.6, 1)); lehnt(H, 0.18, 0.3); ding(H, 'muenze', [-0.2 + a * 0.2, c.T + 0.024 + hoch * 0.075, 0.38], [0, 0, 0]); haelt(H, 0, 'muenze'); hand(H, 1, tischhand(c, 0.17, 0.33, -0.55)); blick(H, -0.3, -0.1 + a * 0.2); if (u > 0.6) H.leer.muenze = 1; },
    gesten: {
      pruefen: [3.4, 5, (H, c) => { ding(H, 'muenze', [-0.05, 1.47, 0.29], [-1.35, sin(c.t * 2) * 0.4, 0]); haelt(H, 0, 'muenze'); H.leer.muenze = 0; plus(H, 'kopf', -0.24, -0.06); blick(H, 0.2, 0); H.lid += 0.25; H.braue += 0.4; }],
      nachrechnen: [3.4, 5, (H, c) => { const n = c.t * 2.2 | 0; hand(H, 0, { p: [0.14, 1.32, 0.33], f: [-0.2, 0.95, 0.1], i: [-0.4, 0, -1], h: [n % 4 > 0 ? 0.05 : 1, n % 4 > 1 ? 0.05 : 1, n % 4 > 2 ? 0.05 : 1, 1, 0.6, 0, 0.4, 0] }); plus(H, 'kopf', -0.22, 0.12); blick(H, 0.4, 0.2); H.mund += 0.18 * max(0, sin(c.t * 9)); }],
      stapel_richten: [3, 4, (H, c) => { for (const s of [0, 1]) hand(H, s, { p: [0.075 + 0.02 * max(0, sin(c.t * 5)), c.T + 0.05, 0.31], f: [-0.25, -0.12, 1], i: [-0.9, -0.35, 0], h: 'locker' }); plus(H, 'kopf', 0.06); }],
      eintragen: [4, 6, (H, c) => { schreibt(H, c, 'stift', -0.08, 0.36, 0.09); }],
      zufrieden: [2.6, 3.6, (H, c) => { plus(H, 'kopf', -0.1 + 0.09 * sin(c.t * 5) * puls(c.u, 0.1, 0.8)); beide(H, tischhand(c, 0.1, 0.32, -0.85)); H.lachen += 0.6; }],
    },
  },
  lupe: {
    haltung(H, c) { const x = -0.03 + sin(c.t * 0.55) * 0.12, z = 0.33 + sin(c.t * 0.37) * 0.05; lehnt(H, 0.34, 0.32); ding(H, 'lupe', [x, c.T + 0.145, z], [1.05, 0.25, 0.15]); haelt(H, 0, 'lupe'); hand(H, 1, tischhand(c, 0.22, 0.38, -0.3)); blick(H, -0.35, x * 1.5); },
    gesten: {
      naeher: [3, 5, (H, c) => { lehnt(H, 0.16, 0.04); H.ding.lupe.p[1] -= 0.035; H.braue -= 0.4; H.lid += 0.25; }],
      gegenlicht: [3.4, 5, (H, c) => { ding(H, 'lupe', [-0.06, 1.6, 0.34], [-0.25, 0.1, 0.05]); haelt(H, 0, 'lupe'); plus(H, 'rumpfr', -0.14); plus(H, 'kopf', -0.5); blick(H, 0.35, 0); H.zwinker = 2; }],
      notieren: [4, 6, (H, c) => { delete H.ding.lupe; schreibt(H, c, 'stift', -0.1, 0.34, 0.1); }],
      zeile_folgen: [4, 6, (H, c) => { hand(H, 1, { ...tischhand(c, 0.1, 0.3), p: [0.13 - 0.12 * ((c.t * 0.35) % 1), c.T + 0.05, 0.28], h: 'zeigen' }); }],
      kopfschuetteln: [2.2, 3, (H, c) => { plus(H, 'kopf', -0.12, sin(c.t * 6) * 0.2 * puls(c.u, 0.05, 0.9)); H.braue -= 0.6; H.lachen -= 0.4; }],
      nicken: [2, 3, (H, c) => { plus(H, 'kopf', -0.12 + 0.1 * sin(c.t * 6)); H.lachen += 0.5; }],
    },
  },
  karten: {
    haltung(H, c) { const u = (c.t * 0.28 * c.te) % 1, a = weich(u, 0.1, 0.45) - weich(u, 0.65, 0.95), tief2 = puls(u, 0.42, 0.62, 0.08); lehnt(H, 0.3, 0.26); ding(H, 'karte', [-0.15 + a * 0.24, c.T + 0.085 - 0.07 * tief2 + 0.05 * sin(PI * a), 0.45], [1.3 + 0.25 * tief2, 0, 0.05]); haelt(H, 0, 'karte'); hand(H, 1, tischhand(c, 0.26, 0.42, -0.2)); blick(H, -0.3, -0.15 + a * 0.3); if (u > 0.62) H.leer.karte = 1; },
    gesten: {
      zeigen: [3, 4.6, (H, c) => { H.leer.karte = 1; delete H.ding.karte; hand(H, 0, { p: [0.05 - 0.13 * weich(c.u, 0.2, 0.7), c.T + 0.09, 0.45], f: [-0.2, -0.5, 1], i: [-0.35, -0.85, -0.35], h: 'zeigen' }); }],
      weg_abfahren: [4, 6, (H, c) => { delete H.ding.karte; hand(H, 0, { p: [0.12 - 0.22 * c.u, c.T + 0.085, 0.43 + 0.03 * sin(c.u * 9)], f: [-0.2, -0.5, 1], i: [-0.35, -0.85, -0.35], h: 'zeigen' }); }],
      aufgestuetzt: [4, 7, (H, c) => { delete H.ding.karte; beide(H, { ...tischhand(c, 0.29, 0.42, -0.05), h: 'gespreizt' }); lehnt(H, 0.1, -0.05); tief(H, 0.1); plus(H, 'kopf', 0, sin(c.t * 0.9) * 0.25); }],
      wand_ansehen: [4, 6, (H, c) => { delete H.ding.karte; beide(H, STEHEND.haende_huefte ? HUEFTHAND : HAENGT); plus(H, 'rumpfr', -0.14, 0.12); plus(H, 'kopf', -0.38, 0.32); blick(H, 0.15, 0.1); }],
      abwaegen: [3.4, 5, (H, c) => { delete H.ding.karte; const a = sin(c.t * 2.6) * 0.05; for (const s of [0, 1]) hand(H, s, { p: [0.2, 1.17 + (s ? a : -a), 0.3], f: [-0.1, 0.05, 1], i: [0, 1, 0], h: 'offen' }); plus(H, 'kopf', -0.18, 0, a * 2); H.braue += 0.3; }],
      nachdenken: [4, 7, (H, c) => { delete H.ding.karte; nachdenken[2](H, c); plus(H, 'rumpfr', -0.08); }],
    },
  },
  handy: {
    haltung(H, c) { const a = sin(c.t * 2.1), b = sin(c.t * 1.3); hand(H, 0, { p: [0.21 + 0.05 * a, 1.2 + 0.05 * b, 0.27], f: [-0.1, 0.45, 0.85], i: [-0.7, 0.55, -0.2], h: 'offen' }); hand(H, 1, { p: [0.21 - 0.04 * b, 1.18 + 0.05 * a, 0.27], f: [-0.1, 0.4, 0.85], i: [-0.75, 0.5, -0.2], h: 'offen' }); plus(H, 'rumpfr', 0, a * 0.04, b * 0.02); H.mund += 0.3 * max(0, sin(c.t * 10)) * weich(sin(c.t * 1.1), -0.6, 0); H.lachen += 0.4; plus(H, 'kopf', 0.02 * sin(c.t * 3), 0.06 * b, 0.05 * a); },
    gesten: {
      tanzen: [4, 7, (H, c) => { const a = sin(c.t * 6.3), b = cos(c.t * 6.3); H.becken[0] += a * 0.05; H.becken[1] -= 0.025 + 0.02 * abs(b); plus(H, 'rumpfr', 0, a * 0.12, -a * 0.09); plus(H, 'brust', 0, -a * 0.18, a * 0.08); for (const s of [0, 1]) { const q = s ? a : -a; hand(H, s, { p: [0.25, 1.28 + q * 0.12, 0.2], f: [-0.25, 0.85, 0.35], i: [-0.6, 0, -0.8], h: 'faust', w: 14 }); } H.lachen += 0.6; }],
      jubeln: [2.4, 3.4, (H, c) => { const a = abs(sin(c.t * 7)); beide(H, { p: [0.27, 1.82 + a * 0.05, 0.08], f: [0.1, 1, 0], i: [0, 0, 1], h: 'offen', w: 13 }); H.becken[1] += a * 0.03; H.mund += 0.5; H.lachen += 0.9; plus(H, 'kopf', -0.12); }],
      selfie: [3.4, 5, (H, c) => { ding(H, 'handy', [-0.2, 1.68, 0.5], [0.1, -0.35, 0.06]); haelt(H, 0, 'handy'); hand(H, 1, { p: [0.2, 1.4, 0.18], f: [-0.1, 1, 0.1], i: [0.1, 0, 1], h: [0.02, 0.02, 1, 1, 0.9, 0.2, 0.8, 0] }); plus(H, 'kopf', -0.06, -0.28, 0.13); blick(H, 0.05, -0.15); H.lachen += 0.8; }],
      zur_kamera_zeigen: [2, 3, (H, c) => { hand(H, c.s, { p: [0.16, 1.32, 0.42], f: [-0.12, 0.08, 1], i: [-1, -0.1, 0], h: 'zeigen', w: 13 }); plus(H, 'brust', 0.05, seite(c) * -0.15); H.lachen += 0.5; H.mund += 0.25; }],
      herz: [2.6, 3.6, (H, c) => { beide(H, { p: [0.085, 1.27, 0.3], f: [-0.38, 0.92, 0.05], i: [-0.9, -0.35, 0.0], h: [0.45, 0.5, 0.52, 0.55, -0.2, -0.7, 0.05, 0.1] }); plus(H, 'kopf', 0, 0, 0.12); H.lachen += 0.9; }],
      vorfuehren: [3, 4.4, (H, c) => { hand(H, c.s, { p: [0.36, 1.3 + sin(c.t * 2) * 0.03, 0.2], f: [0.55, 0.3, 0.6], i: [-0.35, 0.95, 0], h: 'offen' }); plus(H, 'kopf', 0, seite(c) * 0.35); plus(H, 'brust', 0, seite(c) * 0.12); H.lachen += 0.4; }],
      nachsehen: [3, 5, (H, c) => { ding(H, 'handy', [-0.03, 1.3, 0.3], [0.5, 0, 0]); haelt(H, 0, 'handy'); hand(H, 1, { p: [0.09, 1.24 + 0.012 * sin(c.t * 5), 0.235], f: [-0.6, 0.45, 0.45], i: [-0.4, -0.2, 1], h: 'zeigen' }); plus(H, 'kopf', 0.32); }],
    },
  },
  mikrofon: {
    haltung(H, c) { const a = sin(c.t * 1.5), b = sin(c.t * 0.95 + 1); lehnt(H, 0.1, 0); hand(H, 0, { p: [0.19 + 0.04 * a, c.T + 0.12 + 0.05 * max(0, b), 0.31], f: [-0.2, 0.2, 1], i: [-0.75, 0.5, -0.1], h: 'offen' }); hand(H, 1, tischhand(c, 0.17, 0.32, -0.55)); H.mund += 0.32 * max(0, sin(c.t * 9.5)) * weich(sin(c.t * 0.9), -0.7, -0.2); plus(H, 'kopf', 0.03 * sin(c.t * 2.7), 0.07 * b); },
    gesten: {
      ansagen: [3, 5, (H, c) => { const a = sin(c.t * 2.4) * 0.04; beide(H, { p: [0.23 + a, 1.32 + a, 0.32], f: [0.1, 0.35, 0.9], i: [-0.55, 0.8, 0], h: 'offen' }); plus(H, 'kopf', -0.04); H.braue += 0.4; H.lachen += 0.3; }],
      countdown: [3, 3.6, (H, c) => { const n = 3 - min(2, c.u * 3 | 0); hand(H, 0, { p: [0.17, 1.42, 0.32], f: [-0.05, 1, 0.05], i: [0, 0, 1], h: [0.03, n > 1 ? 0.03 : 1, n > 2 ? 0.05 : 1, 1, 0.9, 0.1, 0.8, 0], w: 13 }); H.mund *= 0.3; }],
      ohr_halten: [3, 5, (H, c) => { hand(H, c.s, OHR); plus(H, 'kopf', 0.08, 0, seite(c) * 0.12); H.mund *= 0.2; H.lid += 0.3; }],
      regler_schieben: [3, 4.6, (H, c) => { hand(H, 1, { ...tischhand(c, 0.14, 0.33 + 0.07 * c.u, -0.1), p: [0.14, c.T + 0.065, 0.33 + 0.07 * c.u], h: 'prise' }); plus(H, 'kopf', 0.24, 0.16); H.mund *= 0.2; }],
      zeigen: [2, 2.8, (H, c) => { hand(H, 0, { p: [0.17, 1.33, 0.4], f: [-0.05, 0.12, 1], i: [-1, 0, 0], h: 'zeigen', w: 12 }); H.lachen += 0.4; }],
      notizen: [3, 5, (H, c) => { plus(H, 'kopf', 0.3, 0.05); blick(H, -0.25, 0); hand(H, 0, { ...tischhand(c, 0.1, 0.34), p: [0.1, c.T + 0.065, 0.33 + 0.05 * c.u], h: 'zeigen' }); H.mund *= 0.3; }],
    },
  },
  fernrohr: {
    haltung(H, c) { H.becken[2] += 0.0; lehnt(H, 0.2, -0.12); hand(H, 0, { p: [0.05, 1.4 + 0.008 * sin(c.t * 0.7), 0.31], f: [-0.45, 0.25, 0.85], i: [-0.7, 0.35, -0.5], h: 'umfassen' }); hand(H, 1, { p: [0.07, 1.33, 0.36], f: [-0.3, 0.2, 1], i: [-0.15, 1, 0], h: 'umfassen' }); H.zwinker = 1; },
    gesten: {
      schaerfe: [3, 5, (H, c) => { hand(H, 0, { p: [0.06 + 0.01 * sin(c.t * 3), 1.42, 0.29], f: [-0.5, 0.35 + 0.2 * sin(c.t * 3), 0.8], i: [-0.75, 0.2, -0.6], h: 'prise' }); }],
      staunen: [3, 4.4, (H, c) => { plus(H, 'rumpfr', -0.12); plus(H, 'kopf', -0.26); blick(H, 0.4, 0.1); H.zwinker = 0; H.braue += 0.9; H.mund += 0.3; hand(H, 0, { p: [0.05, 1.25, 0.19], f: [-0.75, 0.55, 0], i: [0, 0, -1], h: 'flach' }); H.lachen += 0.4; }],
      notieren: [4, 6, (H, c) => { H.zwinker = 0; plus(H, 'rumpfr', -0.06); hand(H, 1, { p: [0.07, 1.16, 0.27], f: [-0.5, 0.1, 0.8], i: [0, 1, 0], h: 'platte' }); ding(H, 'stift', [-0.03 + 0.03 * sin(c.t * 4), 1.2, 0.32], [-0.6, 0, 0.45]); haelt(H, 0, 'stift'); plus(H, 'kopf', 0.42); }],
      sterne_zeigen: [3, 4.4, (H, c) => { H.zwinker = 0; hand(H, 0, { p: [0.2, 1.72, 0.33], f: [-0.1, 0.65, 0.75], i: [-1, 0, 0], h: 'zeigen' }); plus(H, 'rumpfr', -0.1); plus(H, 'kopf', -0.3, -0.12); blick(H, 0.3, -0.1); }],
      schwenken: [4, 6, (H, c) => { const a = sin(c.u * PI * 2) * 0.16; plus(H, 'rumpfr', 0, a); H.becken[0] -= a * 0.15; }],
      auge_reiben: [2.4, 3.2, (H, c) => { H.zwinker = 0; plus(H, 'rumpfr', -0.1); hand(H, 0, kopf([0.085, -0.13, 0.13 + 0.004 * sin(c.t * 12)], [-0.4, 0.95, -0.2], [-0.5, 0, -1], 'faust')); H.lid += 1; }],
    },
  },
  briefe: {
    haltung(H, c) { lehnt(H, 0.12, 0.24); ding(H, 'brief', [0, c.T + 0.2 + 0.01 * sin(c.t * 0.8), 0.32], [0.5, 0, 0]); haelt(H, 0, 'brief'); haelt(H, 1, 'brief'); blick(H, -0.22, sin(c.t * 1.7) * 0.18); },
    gesten: {
      lachen: [2.6, 3.8, (H, c) => { const a = sin(c.t * 13) * puls(c.u, 0.1, 0.85); H.lachen += 1; H.mund += 0.45; plus(H, 'kopf', -0.24, 0, 0.05); plus(H, 'brust', 0.025 * a); tief(H, 0.03 * a); H.lid += 0.3; }],
      ans_herz: [3, 4.4, (H, c) => { ding(H, 'brief', [-0.02, 1.27, 0.2], [0.05, 0, 0.12]); haelt(H, 0, 'brief'); hand(H, 1, { p: [0.03, 1.2, 0.225], f: [-0.8, 0.55, -0.05], i: [0, 0, -1], h: 'flach' }); plus(H, 'kopf', -0.12, 0, 0.16); H.lachen += 0.8; H.lid += 0.5; }],
      stempeln: [2.4, 3.4, (H, c) => { ding(H, 'brief', [0.04, c.T + 0.012, 0.36], [1.5, 0, 0]); hand(H, 1, tischhand(c, 0.15, 0.3, -0.35)); const a = max(0, sin(c.t * 6)); hand(H, 0, { p: [0.03, c.T + 0.085 + a * 0.12, 0.28], f: [-0.2, -0.12, 1], i: [-0.5, -1, 0], h: 'faust', w: 16 }); }],
      antworten: [4, 6, (H, c) => { delete H.ding.brief; hand(H, 1, tischhand(c, 0.14, 0.34, -0.5)); schreibt(H, c, 'stift', -0.08, 0.38, 0.12); }],
      drehen: [2.6, 3.6, (H, c) => { H.ding.brief.r = [0.5, sin(c.u * PI * 2) * 0.6, 0]; H.braue += 0.4; }],
      wedeln: [2, 3, (H, c) => { ding(H, 'brief', [-0.1, 1.38, 0.3], [0.2, 0.2, 0.35 * sin(c.t * 9)]); haelt(H, 0, 'brief'); hand(H, 1, tischhand(c, 0.18, 0.32)); plus(H, 'kopf', -0.2); H.lachen += 0.7; }],
    },
  },
  pakete: {
    haltung(H, c) { const a = sin(c.t * 1.1); lehnt(H, 0.2, 0.26); ding(H, 'paket', [0, c.T + 0.088, 0.36], [0, 0.05 * a, 0]); for (const s of [0, 1]) haelt(H, s, 'paket'); blick(H, -0.25, 0); },
    gesten: {
      zukleben: [3, 4.4, (H, c) => { const a = (c.t * 0.5) % 1; hand(H, 1, { p: [0.16, c.T + 0.07, 0.275], f: [-0.1, -0.12, 1], i: [-1, 0.05, 0], h: 'flach' }); ding(H, 'roller', [-0.12 + 0.22 * weich(a, 0.05, 0.8), c.T + 0.185, 0.36], [0, 0.9, 0]); haelt(H, 0, 'roller'); H.ding.paket.r = [0, 0, 0]; }],
      hochheben: [3, 4.4, (H, c) => { const a = puls(c.u, 0.12, 0.88, 0.25); H.ding.paket.p = [0, c.T + 0.088 + 0.17 * a, 0.36 - 0.03 * a]; H.ding.paket.r = [0, 0.35 * sin(c.t * 1.8) * a, 0]; plus(H, 'rumpfr', -0.1 * a); plus(H, 'kopf', -0.12 * a); }],
      schuetteln: [2, 2.8, (H, c) => { const a = puls(c.u, 0.15, 0.85, 0.15); H.ding.paket.p = [sin(c.t * 15) * 0.012 * a, c.T + 0.088 + 0.27 * a, 0.34]; plus(H, 'rumpfr', -0.12 * a); plus(H, 'kopf', -0.2, 0.18, 0.12); H.braue += 0.5; }],
      zaehlen: [3, 4.4, (H, c) => { const n = c.t * 2 | 0; delete H.ding.paket; H.ding.paket = { p: [0, c.T + 0.088, 0.36], r: [0, 0, 0], am: null }; hand(H, 1, { p: [0.2, c.T + 0.2, 0.3], f: [-0.2, 0.3, 1], i: [-1, 0, 0], h: 'locker' }); hand(H, 0, { p: [0.21, 1.36, 0.36], f: [-0.05 + (n % 3) * 0.12, 0.25, 1], i: [-1, 0, 0], h: 'zeigen', w: 13 }); plus(H, 'kopf', -0.24, -0.15 + (n % 3) * 0.12); H.mund += 0.15 * max(0, sin(c.t * 12)); }],
      adresse: [4, 6, (H, c) => { delete H.ding.paket; H.ding.paket = { p: [0, c.T + 0.088, 0.38], r: [0, 0, 0], am: null }; hand(H, 1, { p: [0.17, c.T + 0.07, 0.29], f: [-0.1, -0.1, 1], i: [-1, 0, 0], h: 'flach' }); const z = c.t * 0.05 % 0.09; ding(H, 'stift', [-0.02 - 0.045 + z, c.T + 0.185 + 0.003 * max(0, sin(c.t * 13)), 0.36 + 0.004 * sin(c.t * 14)], [-0.55, 0, 0.42]); haelt(H, 0, 'stift'); }],
      schuerze: [2.4, 3.4, (H, c) => { delete H.ding.paket; H.ding.paket = { p: [0, c.T + 0.088, 0.38], r: [0, 0, 0], am: null }; plus(H, 'rumpfr', -0.1); PERSON.schuerze[2](H, c); }],
    },
  },
};
/** Gespräch: Wer spricht, gestikuliert; wer zuhört, nickt, lacht oder staunt. */
const spricht = {
  erklaeren: [2.6, 4.4, (H, c) => { const a = sin(c.t * 2.6), b = sin(c.t * 1.9 + 1); beide(H, { p: [0.18 + 0.04 * a, 1.17 + 0.05 * b, 0.28], f: [-0.05, 0.3, 1], i: [-0.65, 0.75, 0], h: 'offen' }); }],
  aufzaehlen: [3, 4.4, (H, c) => { const n = min(3, 1 + (c.u * 3.6 | 0)); hand(H, 1 - c.s, { p: [0.09, 1.22, 0.28], f: [-0.25, 0.75, 0.6], i: [-0.5, 0, -1], h: [0.05, n > 1 ? 0.05 : 1, n > 2 ? 0.05 : 1, 1, 0.4, 0, 0.3, 0] }); hand(H, c.s, { p: [0.0, 1.25, 0.24], f: [-0.75, 0.35, 0.45], i: [-0.3, -0.4, 1], h: 'zeigen' }); plus(H, 'kopf', 0.12); }],
  einladen: [2.4, 3.6, (H, c) => { hand(H, c.s, { p: [0.31, 1.18 + 0.03 * sin(c.t * 2), 0.27], f: [0.35, 0.15, 0.9], i: [-0.2, 1, 0], h: 'offen' }); H.lachen += 0.3; }],
  betonen: [2, 3, (H, c) => { const a = max(0, sin(c.t * 6)); hand(H, c.s, { p: [0.16, 1.24 - a * 0.05, 0.31], f: [-0.2, 0.45, 0.85], i: [-0.8, -0.35, 0], h: 'prise', w: 14 }); plus(H, 'kopf', 0.05 * a); H.braue += 0.3; }],
  gross_zeigen: [2.4, 3.4, (H, c) => { const a = weich(c.u, 0.1, 0.6); beide(H, { p: [0.12 + 0.16 * a, 1.24, 0.3], f: [-0.05, 0.25, 1], i: [-1, 0.1, 0], h: 'flach' }); H.braue += 0.6; H.mund += 0.1; }],
  achselzucken: [2, 2.8, (H, c) => { const a = puls(c.u, 0.1, 0.75, 0.2); tief(H, 0.24 * a); if (a > 0.2) beide(H, { p: [0.29, 1.16, 0.2], f: [0.45, 0.2, 0.75], i: [-0.1, 1, 0.15], h: 'offen' }); plus(H, 'kopf', 0, 0, 0.13 * seite(c) * a); H.braue += 0.7 * a; }],
}, hoert = {
  nicken: [1.8, 3, (H, c) => { plus(H, 'kopf', 0.075 * sin(c.t * 5.5) + 0.03); H.lachen += 0.25; }],
  lachen: [2.4, 3.4, (H, c) => { const a = puls(c.u, 0.05, 0.85); H.lachen += 1.1 * a; H.mund += 0.45 * a; plus(H, 'kopf', -0.15 * a); plus(H, 'brust', 0.02 * sin(c.t * 13) * a); tief(H, 0.025 * sin(c.t * 13) * a); H.lid += 0.25 * a; }],
  aufmerksam: [3, 5, (H, c) => { plus(H, 'kopf', 0.02, 0, seite(c) * 0.15); plus(H, 'rumpfr', 0.05); H.braue += 0.25; }],
  am_kinn: [3.4, 5.5, (H, c) => { hand(H, c.s, KINN); plus(H, 'kopf', 0.04, 0, seite(c) * -0.08); if (!c.sitzt) hand(H, 1 - c.s, { p: [-0.02, 1.15, 0.2], f: [-1, 0.1, 0.05], i: [0, 0.15, -1], h: 'locker', pol: [0.9, -0.6, 0] }); }],
  staunen: [2, 3, (H, c) => { H.braue += 0.9; H.mund += 0.35; plus(H, 'kopf', -0.08); }],
  haende_falten: [4, 6, (H, c) => { beide(H, c.sitzt ? { p: [0.075, 1.1, 0.3], f: [-0.62, 0.1, 0.75], i: [-0.75, 0, -0.6], h: 'locker' } : { p: [0.075, 1.06, 0.235], f: [-0.7, -0.3, 0.45], i: [-0.4, 0, -1], h: 'locker' }); }],
};
const trinken = [3.4, 4.6, (H, c) => { const a = puls(c.u, 0.12, 0.82, 0.24); H.trinkt = a; plus(H, 'kopf', -0.12 * a); H.lid += 0.45 * a; H.hand[0].pol = [1, -0.55, 0.15]; if (c.z > 0.55 && a > 0.1) { haelt(H, 1, 'tasse'); H.hand[1].pol = [1, -0.4, 0.3]; } }];
const PAUSE = {
  kaffee: {
    haltung(H, c) { ding(H, 'tasse', [-0.075, 1.235 + 0.006 * sin(c.t * 0.9), 0.275], [0, 0.8, 0]); haelt(H, 0, 'tasse'); if (c.sitzt) hand(H, 1, c.tischda ? tischhand(c, 0.17, 0.26, -0.6) : SCHOSS); },
    gesten: {
      trinken, trinken_lang: trinken,
      pusten: [2.8, 3.8, (H, c) => { const a = puls(c.u, 0.1, 0.9, 0.2); ding(H, 'tasse', [-0.04, 1.235 + 0.15 * a, 0.26], [0, 0.8, 0]); haelt(H, 0, 'tasse'); if (a > 0.3) haelt(H, 1, 'tasse'); plus(H, 'kopf', 0.26 * a); H.mund += 0.16 * a; H.lachen -= 0.4 * a; }],
      waermen: [5, 8, (H, c) => { ding(H, 'tasse', [-0.01, 1.215, 0.24], [0, 0.8, 0]); haelt(H, 0, 'tasse'); haelt(H, 1, 'tasse'); tief(H, 0.05); H.lachen += 0.25; }],
      riechen: [2.8, 4, (H, c) => { const a = puls(c.u, 0.1, 0.9, 0.2); ding(H, 'tasse', [-0.04, 1.235 + 0.18 * a, 0.255 - 0.02 * a], [0, 0.8, 0]); haelt(H, 0, 'tasse'); H.lid += a; H.lachen += 0.6 * a; plus(H, 'kopf', 0.12 * a); }],
      schwenken: [2.6, 3.6, (H, c) => { ding(H, 'tasse', [-0.075 + 0.01 * cos(c.t * 6), 1.235, 0.275 + 0.01 * sin(c.t * 6)], [0.05 * cos(c.t * 6), 0.8, 0.05 * sin(c.t * 6)]); haelt(H, 0, 'tasse'); plus(H, 'kopf', 0.28); }],
      umsehen: [3, 5, (H, c) => ALLGEMEIN.umschauen[2](H, c)],
    },
  },
  reden: { haltung(H, c) { if (c.sitzt) beide(H, SCHOSS); if (c.rede === 'spricht') { H.mund += 0.34 * max(0, sin(c.t * 9.3)) * (0.6 + 0.4 * sin(c.t * 3.1)); plus(H, 'kopf', 0.025 * sin(c.t * 2.9), 0.05 * sin(c.t * 1.3)); } }, gesten: c => c.rede === 'spricht' ? spricht : c.rede === 'hoert' ? hoert : { ...(c.sitzt ? sitzend : stehend), traeumen, haende_falten: hoert.haende_falten } },
  lesen: {
    haltung(H, c) { const y = c.sitzt ? 1.21 : 1.27, z = c.sitzt ? 0.31 : 0.31; ding(H, 'buch', [0, y + 0.004 * sin(c.t * 0.8), z], [0.78, 0, 0]); haelt(H, 0, 'buch'); haelt(H, 1, 'buch'); plus(H, 'kopf', 0.3); plus(H, 'brust', 0.03); const v = (c.t * 0.42) % 1; blick(H, -0.32, (v < 0.85 ? 0.16 - v * 0.38 : -0.16 + (v - 0.85) * 2.1) * -1); },
    gesten: {
      umblaettern: [2.6, 3.4, (H, c) => { const a = weich(c.u, 0.3, 0.72); H.seite = c.u > 0.28 && c.u < 0.75 ? a : 0; const w = PI * a; hand(H, 0, { am: 'buch', p: [0.05 + 0.11 * cos(w), -0.085, -0.055 - 0.09 * sin(w)], f: [-0.45, 0.75, 0.25], i: [-0.3, -0.25, 1], h: 'prise', w: 13 }); if (c.u < 0.12 || c.u > 0.88) haelt(H, 0, 'buch'); }],
      einhaendig: [6, 10, (H, c) => { ding(H, 'buch', [-0.03, c.sitzt ? 1.22 : 1.27, 0.31], [0.75, 0.05, 0]); haelt(H, 0, 'buch', 'eine'); hand(H, 1, c.sitzt ? SCHOSS : HAENGT); }],
      finger_folgt: [4, 6, (H, c) => { const v = (c.t * 0.4) % 1; hand(H, 1, { am: 'buch', p: [0.13 - 0.1 * v, -0.09, -0.075], f: [-0.35, 0.85, 0.4], i: [-0.2, -0.4, 1], h: 'zeigen' }); }],
      gebannt: [4, 6, (H, c) => { H.ding.buch.p[1] += 0.045; H.ding.buch.p[2] -= 0.03; H.braue += 0.55; H.mund += 0.14; plus(H, 'kopf', -0.06); }],
      schmunzeln: [3, 4.6, (H, c) => { H.lachen += 0.9; plus(H, 'kopf', -0.02, 0, 0.1 * seite(c)); }],
      aufblicken: [3.4, 5, (H, c) => { H.ding.buch.p[1] -= 0.06; H.ding.buch.r = [1.0, 0, 0]; plus(H, 'kopf', -0.42, seite(c) * 0.3); blick(H, 0.42, seite(c) * 0.2); }],
      zuklappen_denken: [4, 6, (H, c) => { ding(H, 'buch', [-0.03, c.sitzt ? 1.17 : 1.2, 0.29], [1.0, 0, 0]); haelt(H, 0, 'buch', 'eine'); hand(H, 1, KINN); plus(H, 'kopf', -0.3, 0.2); blick(H, 0.35, 0.2); }],
    },
  },
  giessen: {
    haltung(H, c) { ding(H, 'kanne', [-0.13, 1.03 + 0.012 * sin(c.t * 0.9), 0.36], [0.42 + 0.08 * sin(c.t * 0.8), 0.1 * sin(c.t * 0.5), 0]); haelt(H, 0, 'kanne'); H.giesst = 1; plus(H, 'rumpfr', 0.1); plus(H, 'kopf', 0.3); hand(H, 1, HAENGT); },
    gesten: {
      nachschauen: [3, 4.4, (H, c) => { ding(H, 'kanne', [-0.31, 0.735, 0.07], [0.05, 0, 0]); haelt(H, 0, 'kanne', 'trag'); H.giesst = 0; lehnt(H, 0.2, 0); hand(H, 1, { p: [0.05, 1.02, 0.44], f: [-0.2, -0.2, 1], i: [-0.4, 0.9, 0], h: 'offen' }); }],
      schwenken: [4, 6, (H, c) => { const a = sin(c.t * 1.6) * 0.09; ding(H, 'kanne', [-0.11 + a, 1.05, 0.37], [0.5, a * 1.6, 0]); haelt(H, 0, 'kanne'); H.giesst = 1; plus(H, 'rumpfr', 0, a * 0.8); }],
      beide_haende: [4, 6, (H, c) => { ding(H, 'kanne', [-0.06, 1.05, 0.37], [0.5, 0, 0]); haelt(H, 0, 'kanne'); hand(H, 1, { am: 'kanne', p: [0.105, -0.075, -0.075], f: [-0.45, 0, 1], i: [-0.55, 0.85, 0], h: 'platte', w: 9 }); H.giesst = 1; }],
      kanne_heben: [2.6, 3.6, (H, c) => { ding(H, 'kanne', [-0.14, 1.2, 0.33], [0.05, 0, 0.06 * sin(c.t * 7)]); haelt(H, 0, 'kanne'); H.giesst = 0; plus(H, 'kopf', -0.15); H.braue += 0.4; }],
      zufrieden: [3, 4.4, (H, c) => { ding(H, 'kanne', [-0.31, 0.735, 0.05], [0, 0, 0]); haelt(H, 0, 'kanne', 'trag'); H.giesst = 0; hand(H, 1, HUEFTHAND); plus(H, 'rumpfr', -0.1); plus(H, 'kopf', -0.16, 0, 0.1); H.lachen += 0.7; }],
    },
  },
  // Am Poolrand: Füsse im Wasser, Hände stützen sich auf den Rand
  planschen: {
    haltung(H, c) { beide(H, { p: [0.27, 0.815, -0.07], f: [0.35, -0.1, 0.9], i: [0, -1, 0], h: 'flach', pol: [0.8, 0.2, -0.8] }); plus(H, 'rumpfr', 0.03); plus(H, 'kopf', 0.12, 0.1 * sin(c.t * 0.3)); H.planscht = 0.55 + 0.25 * sin(c.t * 0.4); H.lachen += 0.35; },
    gesten: {
      strampeln: [3, 5, (H, c) => { H.planscht = 1.5 * puls(c.u, 0.05, 0.95); H.lachen += 0.5; plus(H, 'kopf', 0.12); }],
      geniessen: [5, 8, (H, c) => { H.planscht = 0.25; plus(H, 'rumpfr', -0.14); plus(H, 'kopf', -0.3); H.lid += 0.95; H.lachen += 0.4; }],
      wasser_fuehlen: [4, 6, (H, c) => { const s = c.s; H.planscht = 0.3; plus(H, 'rumpfr', 0.3); plus(H, 'kopf', 0.15, seite(c) * 0.2); hand(H, s, { p: [0.2 + 0.05 * cos(c.t * 2.4), 0.66, 0.33 + 0.06 * sin(c.t * 2.4)], f: [0, -0.75, 0.65], i: [-0.3, -0.5, -0.6], h: 'offen' }); }],
      umsehen: [3, 5, (H, c) => ALLGEMEIN.umschauen[2](H, c)],
      haar_richten: [3, 4, (H, c) => { hand(H, c.s, HAAR); plus(H, 'kopf', 0, 0, seite(c) * -0.12); H.lachen += 0.3; }],
      winken: [2.6, 3.6, (H, c) => { hand(H, c.s, { p: [0.25 + 0.04 * sin(c.t * 7), 1.7, 0.14], f: [0.14 * sin(c.t * 7), 1, 0.05], i: [-0.1, 0, 1], h: 'offen', w: 13 }); H.lachen += 0.5; H.braue += 0.4; }],
    },
  },
  // Am Spülbecken: Tasse unter dem Wasserstrahl
  spuelen: {
    haltung(H, c) { H.spuelt = 1; lehnt(H, 0.17, 0.2); ding(H, 'tasse', [-0.02 + 0.012 * sin(c.t * 1.7), 1.12, 0.47], [0.35 + 0.2 * sin(c.t * 1.1), 0.8, 0.25 * sin(c.t * 1.3)]); haelt(H, 0, 'tasse'); hand(H, 1, { p: [0.05 + 0.02 * cos(c.t * 5.5), 1.15 + 0.016 * sin(c.t * 5.5), 0.45], f: [-0.8, 0.0, 0.6], i: [-0.5, -0.5, -0.6], h: 'locker', w: 13 }); blick(H, -0.25, 0); },
    gesten: {
      kreisen: [3, 4.6, (H, c) => { ding(H, 'tasse', [-0.02 + 0.02 * cos(c.t * 5), 1.12, 0.47 + 0.015 * sin(c.t * 5)], [0.5, 0.8 + 0.3 * sin(c.t * 5), 0.25 * cos(c.t * 5)]); haelt(H, 0, 'tasse'); }],
      ausleeren: [2.6, 3.6, (H, c) => { const a = puls(c.u, 0.2, 0.8, 0.15); ding(H, 'tasse', [-0.05, 1.14, 0.45], [0.2 + 1.5 * a, 0.8, 0]); haelt(H, 0, 'tasse'); }],
      pruefen: [3, 4.4, (H, c) => { const a = puls(c.u, 0.12, 0.88, 0.18); ding(H, 'tasse', [-0.05, 1.12 + 0.24 * a, 0.46 - 0.13 * a], [0.35 * (1 - a) - 0.5 * a, 0.8 + 1.2 * sin(c.t * 1.4) * a, 0]); haelt(H, 0, 'tasse'); hand(H, 1, { p: [0.17, 1.1, 0.4], f: [-0.4, -0.4, 0.8], i: [-0.4, -0.6, -0.4], h: 'locker' }); plus(H, 'kopf', -0.12 * a); H.braue += 0.4 * a; }],
      abschuetteln: [2, 3, (H, c) => { hand(H, 1, { p: [0.17, 1.13 + 0.03 * sin(c.t * 17), 0.4], f: [-0.2, -0.75, 0.6], i: [-0.4, -0.5, -0.6], h: 'locker', w: 20 }); }],
      summen: [4, 6, (H, c) => { plus(H, 'kopf', 0, 0, 0.09 * sin(c.t * 3)); plus(H, 'rumpfr', 0, 0, 0.03 * sin(c.t * 3)); H.lachen += 0.4; H.mund += 0.08 * max(0, sin(c.t * 6)); }],
      umsehen: [3, 4, (H, c) => { plus(H, 'kopf', -0.15, seite(c) * 0.5); plus(H, 'brust', 0, seite(c) * 0.08); }],
    },
  },
  // Im Schnee: Hände warm halten, staunen
  schnee: {
    haltung(H, c) { beide(H, { p: [0.05, 1.16, 0.24], f: [-0.55, 0.45, 0.5], i: [-0.8, 0, -0.5], h: 'locker' }); tief(H, 0.09); plus(H, 'kopf', 0.03, 0.12 * sin(c.t * 0.35)); H.lachen += 0.25; },
    gesten: {
      haende_reiben: [3, 4.6, (H, c) => { const a = sin(c.t * 11) * 0.02; for (const s of [0, 1]) hand(H, s, { p: [0.028, 1.2 + (s ? a : -a), 0.27], f: [-0.25, 0.75, 0.6], i: [-1, 0, 0], h: 'flach', w: 18 }); tief(H, 0.06); }],
      hauchen: [3.4, 4.6, (H, c) => { const a = puls(c.u, 0.12, 0.85, 0.15); beide(H, { p: [0.045, 1.18 + 0.25 * a, 0.25 - 0.03 * a], f: [-0.35, 0.8, 0.1], i: [-0.4, 0.1, -0.9], h: 'locker' }); plus(H, 'kopf', 0.14 * a); H.mund += 0.3 * a; H.haucht = a; }],
      himmel: [4, 6, (H, c) => { const a = puls(c.u, 0.05, 0.9, 0.2); plus(H, 'kopf', -0.36 * a, 0.1 * seite(c)); blick(H, 0.4, 0); H.lachen += 0.5; hand(H, c.s, { p: [0.23, 1.3, 0.32], f: [0.05, 0.2, 1], i: [0, 1, 0], h: 'offen' }); }],
      arme_reiben: [3, 4.4, (H, c) => { const a = sin(c.t * 7) * 0.035; for (const s of [0, 1]) hand(H, s, { p: [-0.115, 1.27 + (s ? a : -a), 0.17 + s * 0.03], f: [-0.9, 0.35, -0.1], i: [-0.1, 0, -1], h: 'flach', w: 15, pol: [0.9, -0.6, 0.2] }); tief(H, 0.12); }],
      wippen: [3, 5, (H, c) => { H.becken[1] += abs(sin(c.t * 5)) * 0.014; plus(H, 'rumpfr', 0, 0.05 * sin(c.t * 5)); H.lachen += 0.3; }],
      freuen: [2.4, 3.6, (H, c) => { H.lachen += 0.9; H.braue += 0.4; beide(H, { p: [0.21, 1.28 + 0.02 * sin(c.t * 5), 0.27], f: [0.1, 0.6, 0.7], i: [-0.5, 0.7, 0], h: 'offen' }); }],
    },
  },
  ausruhen: {
    haltung(H, c) { beide(H, { p: [0.07, 1.13, 0.2], f: [-0.75, 0.1, 0.45], i: [-0.15, -0.6, -0.7], h: 'locker' }); plus(H, 'kopf', 0.22); H.lid += 0.55 + 0.45 * weich(sin(c.t * 0.23), -0.2, 0.3); H.lachen += 0.2; },
    gesten: {
      kopf_ablegen: [6, 10, (H, c) => { plus(H, 'kopf', 0, 0.1 * seite(c), 0.22 * seite(c)); H.lid += 1; }],
      hinterm_kopf: [6, 10, (H, c) => { beide(H, NACKEN); plus(H, 'kopf', -0.08); H.lachen += 0.3; }],
      recken: SITZEND.strecken, gaehnen: SITZEND.gaehnen,
      sonne: [4, 7, (H, c) => { hand(H, c.s, kopf([0.115, 0.045, 0.13], [-0.9, 0.28, -0.05], [0, -0.9, -0.4], 'flach')); plus(H, 'kopf', -0.15); H.lid -= 0.3; }],
      wolken: [5, 8, (H, c) => { plus(H, 'kopf', -0.2, seite(c) * 0.25); H.lid -= 0.6; blick(H, 0.25, 0.1); }],
      fuss_wippen: [4, 7, (H, c) => { H.fusswippt = sin(c.t * 4) * 0.25; }],
    },
  },
  schauen: {
    haltung(H, c) { STEHEND.haende_ruecken[2](H, c); plus(H, 'kopf', -0.06, 0.14 * sin(c.t * 0.35)); },
    gesten: { ...stehend, traeumen, nachdenken, zeigen: [2.6, 3.6, (H, c) => { hand(H, c.s, { p: [0.24, 1.4, 0.38], f: [0.05, 0.15, 1], i: [-1, 0, 0], h: 'zeigen' }); plus(H, 'kopf', -0.05); }], vorbeugen: [3, 5, (H, c) => { lehnt(H, 0.3, -0.12); H.braue += 0.3; }], staunen: [3, 4, (H, c) => { H.braue += 0.8; H.mund += 0.25; plus(H, 'kopf', -0.14, 0, 0.08); }] },
  },
  da: {
    haltung(H, c) { if (c.sitzt) { beide(H, tischhand(c, 0.13, 0.3, -0.75)); lehnt(H, 0.05, 0); } },
    gesten: c => c.sitzt ? { ...sitzend, nachdenken, freuen: PAUSEDA.freuen, trommeln: [2.4, 3.6, (H, c) => { hand(H, c.s, { ...tischhand(c, 0.15, 0.31, -0.35), p: [0.15, c.T + 0.052, 0.31], h: [0.2 + 0.12 * sin(c.t * 14), 0.2 + 0.12 * sin(c.t * 14 - 1), 0.2 + 0.12 * sin(c.t * 14 - 2), 0.25 + 0.12 * sin(c.t * 14 - 3), 0.1, 0, 0.1, 0.05], w: 14 }); }] } : { ...stehend, nachdenken, freuen: PAUSEDA.freuen },
  },
  ruft: {
    haltung(H, c) { if (c.sitzt) hand(H, 1, tischhand(c, 0.18, 0.3)); hand(H, 0, { p: [0.23 + 0.045 * sin(c.t * 7), 1.76, 0.12], f: [0.14 * sin(c.t * 7), 1, 0.05], i: [-0.1, 0, 1], h: 'offen', w: 13 }); H.braue += 0.4; H.lachen += 0.1; },
    gesten: {
      her_winken: [2.4, 3.4, (H, c) => { const a = sin(c.t * 7); hand(H, 0, { p: [0.2, 1.44, 0.3], f: [-0.1, 0.8 + 0.3 * a, 0.45 - 0.5 * a], i: [-0.1, 0.4, -1], h: [0.2 + 0.2 * a, 0.2 + 0.2 * a, 0.2 + 0.2 * a, 0.2 + 0.2 * a, 0, 0, 0.1, 0.1], w: 14 }); }],
      beide_arme: [2.4, 3.4, (H, c) => { for (const s of [0, 1]) hand(H, s, { p: [0.28 + 0.07 * sin(c.t * 6), 1.82, 0.08], f: [0.2 * sin(c.t * 6), 1, 0], i: [0, 0, 1], h: 'offen', w: 13 }); H.mund += 0.3; }],
      hand_am_mund: [2.2, 3, (H, c) => { hand(H, 0, kopf([0.095, -0.13, 0.13], [-0.25, 0.9, 0.35], [-0.9, 0, 0.2], 'flach')); H.mund += 0.5; plus(H, 'kopf', -0.05); }],
      zeigefinger: [2.2, 3, (H, c) => { hand(H, 0, { p: [0.19, 1.62, 0.18], f: [0, 1, 0.1], i: [-0.3, 0, 1], h: 'zeigen' }); H.braue += 0.4; }],
      auf_uhr: STEHEND.uhr,
    },
  },
  traurig: {
    haltung(H, c) { plus(H, 'rumpfr', 0.1); plus(H, 'brust', 0.14); plus(H, 'kopf', 0.24); tief(H, -0.06); blick(H, -0.2, 0); H.lachen -= 0.9; H.braue += 0.35; H.lid += 0.25; if (c.sitzt) beide(H, tischhand(c, 0.1, 0.28, -0.85)); },
    gesten: {
      kopf_stuetzen: [5, 8, (H, c) => { if (c.sitzt) { hand(H, c.s, KINN); lehnt(H, 0.12, 0); } plus(H, 'kopf', 0.02, 0, -0.14 * seite(c)); }],
      seufzen: FACHSEUFZ(), kopfschuetteln: [2.6, 3.6, (H, c) => { plus(H, 'kopf', 0, 0.16 * sin(c.t * 4.5)); }],
      stirn: [3, 4.4, (H, c) => { hand(H, c.s, kopf([0.1, -0.1, 0.13], [-0.55, 0.85, -0.1], [-0.2, -0.2, -1], 'flach')); H.lid += 0.7; plus(H, 'kopf', 0.1); }],
      aufschauen: [3, 4.6, (H, c) => { plus(H, 'kopf', -0.3, seite(c) * 0.2); blick(H, 0.3, 0); }],
    },
  },
};
function FACHSEUFZ() { return FACH.feder.gesten.seufzen; }
const PAUSEDA = { freuen: [2.4, 3.4, (H, c) => { H.lachen += 0.9; plus(H, 'kopf', -0.04, 0, 0.1 * seite(c)); H.becken[1] += c.sitzt ? 0 : 0.012 * abs(sin(c.t * 6)); }] };
const NEBENBEI = { gewicht: 1.4, umschauen: 1.2, durchatmen: 0.8, nacken: 0.6, schultern: 0.5, kratzen: 0.5, brille: 0.8, haar: 0.7, kopfhoerer: 0.8, sakko: 0.6, schuerze: 0.6, bart: 0.8 };

/** Gesten für jetzt: eigene der Tätigkeit, dazu seltener allgemeine und persönliche. */
export function auswahl(id, c) {
  const art = c.art === 'arbeit' ? FACH[c.werk] : PAUSE[c.art]; if (!art) return {}; const g = typeof art.gesten === 'function' ? art.gesten(c) : art.gesten, l = {};
  for (const [n, d] of Object.entries(g)) l[n] = { d, w: (CHARAKTER[id].lieb[n] || 1) * (NEBENBEI[n] || 1.6) };
  const extra = c.art === 'arbeit' ? { schultern: ALLGEMEIN.schultern, durchatmen: ALLGEMEIN.durchatmen, umschauen: ALLGEMEIN.umschauen } : c.art === 'kaffee' || c.art === 'reden' ? ALLGEMEIN : {};
  for (const [n, d] of Object.entries(extra)) l[n] ||= { d, w: 0.5 * (CHARAKTER[id].lieb[n] || 1), leicht: 1 };
  if (['da', 'schauen', 'arbeit', 'reden'].includes(c.art)) for (const n of Object.keys(EIGEN)) if (EIGEN[n](id) && !l[n] && !(c.art === 'arbeit' && ['pinsel', 'pakete', 'briefe'].includes(c.werk))) l[n] = { d: PERSON[n], w: 0.45 * (CHARAKTER[id].lieb[n] || 1) };
  if (['da', 'schauen'].includes(c.art)) for (const n of Object.keys(CHARAKTER[id].lieb)) { const d = PERSON[n] || FACH.handy.gesten[n] || (n === 'mitwippen' && !c.sitzt ? STEHEND.wippen : null) || (n === 'lachen' ? hoert.lachen : null); if (d && !l[n] && !(EIGEN[n] && !EIGEN[n](id)) && !(c.sitzt && FACH.handy.gesten[n])) l[n] = { d, w: CHARAKTER[id].lieb[n] * 0.5 }; }
  if (c.tischda && !c.sitzt) for (const n of ['haende_ruecken', 'haende_huefte', 'wippen', 'tanzen', 'verschraenkt']) if (c.art !== 'arbeit') delete l[n];
  if (['pinsel', 'pakete'].includes(c.werk) && c.art === 'arbeit') delete l.kratzen; return l;
}
/** Nächste Geste zufällig nach Gewicht, nie dieselbe zweimal hintereinander. */
export function waehleGeste(id, c, letzte, zufall = Math.random) { const l = Object.entries(auswahl(id, c)).filter(([n]) => n !== letzte), summe = l.reduce((s, [, g]) => s + g.w, 0); if (!l.length) return null; let r = zufall() * summe; for (const [n, g] of l) if ((r -= g.w) <= 0) return { n, d: g.d }; return { n: l.at(-1)[0], d: l.at(-1)[1].d }; }

/** Leere Haltung: aufrecht, Arme hängen oder liegen im Schoss. */
export function haltung(id, c) {
  const ch = CHARAKTER[id], w = c.ruhig ? 0 : 1, H = { becken: [0, 0, 0], rumpfr: [0, 0, 0], bauch: [ch.neig * 0.4, 0, 0], brust: [ch.neig, 0, 0], hals: [0.06, 0, 0], kopf: [-0.05 - ch.neig * 0.7, 0, 0], schulter: [0, 0], auge: [0, 0], lid: 0, braue: 0, lachen: ch.lach, mund: 0, hand: [], ding: {}, leer: {}, stand: c.stand || 1, zwinker: 0, seite: 0, trinkt: 0, giesst: 0, planscht: 0, spuelt: 0, haucht: 0, fusswippt: 0 };
  for (const s of [0, 1]) hand(H, s, c.sitzt ? SCHOSS : HAENGT);
  // Ein lebender Körper steht nie ganz still
  const t = c.t * w; plus(H, 'rumpfr', 0.006 * sin(t * 0.7), 0.014 * sin(t * 0.31), 0.007 * sin(t * 0.43)); plus(H, 'kopf', 0.018 * sin(t * 0.53), 0.045 * sin(t * 0.37), 0.014 * sin(t * 0.29)); if (!c.sitzt) { H.becken[0] += 0.006 * sin(t * 0.36); }
  return H;
}
/** Wer am Tisch steht, legt freie Hände darauf statt sie hängen zu lassen. */
const am_tisch = (H, c) => { for (const s of [0, 1]) if (H.hand[s].p === HAENGT.p) hand(H, s, tischhand(c, 0.25, 0.32, -0.2)); };
/** Haltung für diesen Augenblick. geste: { n, d: [min, max, f], u } oder null */
export function jetzt(id, c, geste) {
  const H = haltung(id, c), art = c.art === 'arbeit' ? FACH[c.werk] : PAUSE[c.art]; art?.haltung(H, c);
  if (c.tischda && !c.sitzt) am_tisch(H, c);
  if (geste) { const vorher = { r: [...H.rumpfr], b: [...H.brust], k: [...H.kopf] }; geste.d[2](H, { ...c, ...geste.c, u: geste.u }); const g = CHARAKTER[id].gross; if (g !== 1) for (const [n, v] of [['rumpfr', vorher.r], ['brust', vorher.b], ['kopf', vorher.k]]) H[n] = H[n].map((x, i) => v[i] + (x - v[i]) * (0.6 + 0.4 * g)); }
  if (c.tischda && !c.sitzt) am_tisch(H, c); return H;
}
export const TAETIGKEITEN = { FACH: Object.keys(FACH), PAUSE: Object.keys(PAUSE) };
/** Winken zur Begrüssung, passend zur Person. */
export const gruss = (H, t, id) => { const g = CHARAKTER[id].gross; hand(H, 0, { p: [0.27 + 0.03 * g * sin(t * 7), 1.42 + 0.14 * g, 0.17], f: [0.22 * sin(t * 7), 1, 0.08], i: [-0.12, 0, 1], h: 'offen', w: 13 }); H.lachen += 0.7; H.braue += 0.3; H.ding = {}; if (H.hand[1].an) hand(H, 1, { p: [0.2, 1.08, 0.2], f: [-0.3, -0.2, 1], i: [-0.6, -0.8, 0], h: 'locker' }); };
export const bringt = H => { ding(H, 'mappe', [0, 1.13, 0.3], [0.72, 0, 0]); haelt(H, 0, 'mappe'); haelt(H, 1, 'mappe'); };
