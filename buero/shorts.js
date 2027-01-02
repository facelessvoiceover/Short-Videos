// Arbeitsplatz Shorts: Vorschau, Ausschnitt satzgenau wählen, neu erstellen, an einem freien Tag hochladen. 0 Credits.
import { neu, knopf, feld, eingabe, reihe, extern } from './dom.js';
import { videoId, tageslimit, verbraucht, fenster, klaere, falscherLink, VOLL } from './hochladen.js';
import { reserviere, abschluss, antwortFehler } from './sperre.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
import { produktion, freierTag } from './plan.js';
export { freierTag };
import { tag } from './logik.js';
import { basis, zusatz, spracheVon, papier, shortName, stelleEn, erstelleNeu } from './shortneu.js';

const W = 'Windsor.ai for Social Media', REPO = 'facelessvoiceover/Short-Videos', KONTO = '174106', DAZU = 1.05, KURZ = 20, LANG = 59;   // wie northloom/short.py
export const laenge = (s, i, j) => (s[i] && s[j] ? s[j].b - s[i].a + DAZU : 0);
/** Warum jetzt kein Short hochgeladen werden darf, sonst ''. Folgen haben immer Vorrang. */
export function uploadSperre(plan, uploads, jetzt, videos, pakete = []) {
  const f = fenster(jetzt), x = plan.find(p => !p.gestrichen && produktion(p) === f); if (x) return `Heute gehört der einzige Upload ${x.label}. Morgen ab 9 Uhr geht es wieder.`;
  const w = pakete.find(p => p.stand === 'schnitt' && !uploads[p.id]?.video_id); if (w) return `Zuerst kommt ${plan.find(p => p.id === w.id)?.label || w.id}: Das fertige Video wartet beim Publisher.`;
  return verbraucht(uploads, videos, jetzt) ? VOLL : '';
}
export function pruefeAusschnitt(s, i, j, titel) {
  const f = [], d = laenge(s, i, j), t = titel.trim(); if (j < i) return ['Das Ende liegt vor dem Anfang.']; if (d < KURZ || d > LANG) f.push(`Der Ausschnitt dauert ${Math.round(d)} Sekunden, erlaubt sind ${KURZ} bis ${LANG}.`);
  if (t.length < 3 || t.length > 60) f.push('Der Titel braucht 3 bis 60 Zeichen.'); if (/[ß@<>]/.test(t)) f.push('Titel bitte ohne ß, @ und spitze Klammern.'); return f;
}

/** Titel auf YouTube. Neue Art (art «hook», northloom/hook.py): der erste Satz des Shorts ist der Titel. */
export const ytTitel = s => (s.art === 'hook' ? `${s.titel} #Shorts` : `${s.titel} | Bibel einfach erklärt #Shorts`);

/** Vorgabe für die Beschreibung, in der Sprache des Shorts. */
export function ytText(s, f, plan) {
  if (s.sprache !== 'en') return `${s.titel}\n\nDie ganze Erklärung hörst du in ${f?.label || basis(s.id)}: ${f?.titel || ''}${f?.stelle ? ` (${f.stelle})` : ''}. Du findest sie auf unserem Kanal in der Playlist «Die Geschichte von Jesus».\n\nBibeltext: ${/^J1(F0[1-8]|S01)$/.test(basis(s.id)) ? 'Lutherbibel 1912' : 'Menge-Bibel (1939)'}.\nnorthloom-ch.com`;
  const video = f?.video || plan?.video, en = f?.sprache === 'en';
  return `${s.titel}\n\n${f?.stelle ? `The story is told in ${stelleEn(f.stelle)}. ` : ''}The full episode is on our channel${en ? '' : ' (in German)'}${video ? `: https://youtu.be/${video}` : '.'}\n\nBible text: Berean Standard Bible (public domain).\nnorthloom-ch.com`;
}
export const ytTags = (s, f) => (s.sprache === 'en' ? ['Bible', 'Shorts', 'Bible stories', 'Christian', ...(f?.stelle ? [stelleEn(f.stelle)] : [])] : ['Bibel', 'Shorts', 'Bibel erklärt', 'christlich', ...(f ? [f.titel] : [])]);

/** ctx: gemeinsam plus (für shortneu.js) skripte(), sample(), auftraege(), fortschritt(), serie(), startWarum(), reserve(), sendeShort(); dazu gelesen(name), shorts(), uploads() (alle, auch frei), videos() (YouTube-Liste des Publishers oder null) */
export function erstelleShorts(wurzel, ctx) {
  const z = { folge: '', entwurf: {}, m: '', sendet: false };
  const zeit = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function hoch(s, f, geaendert) {
    const box = neu('div', null, 'kasten'), id = `${s.id}-short`, u = ctx.uploads()[id], m = neu('p', '', 'rot'); m.setAttribute('role', 'status'); box.append(neu('h3', 'Auf YouTube'));
    if (u && u.zustand !== 'frei') {
      if (u.video_id) { box.append(neu('p', `Hochgeladen. ${Date.parse(u.publish_at) > Date.now() ? 'Erscheint' : 'Erschienen'} am ${tag(new Date(u.publish_at)).split('-').reverse().join('.')}.`), ...falscherLink(ctx, id, u)); return box; }
      box.append(...klaere(ctx, id, u, 'Der Short')); return box;
    }
    const e = z.entwurf[s.id], plan = ctx.plan(), sperre = z.sendet ? 'Wird gesendet …' : !ctx.mcp() || !ctx.db() ? 'Hier nicht verfügbar' : geaendert ? 'Zuerst den geänderten Short neu erstellen.' : !/^[0-9a-f]{40}$/.test(s.sha || '') ? 'Das fertige Video ist nicht eindeutig benannt. Bitte neu erstellen.' : !ctx.gelesen('uploads') ? 'Der Stand der Uploads ist noch nicht gelesen.' : uploadSperre(plan, ctx.uploads(), Date.now(), ctx.videos(), ctx.pakete.liste());
    e.yt ??= ytTitel(s); e.text ??= ytText(s, f, ctx.uploads()[basis(s.id)]?.video_id ? { video: ctx.uploads()[basis(s.id)].video_id } : null); e.datum ??= freierTag(plan, tag(Date.now() + 864e5)); e.zeit ??= '18:00';
    const t = eingabe('text', e.yt, { maxLength: 100 }), b = eingabe('textarea', e.text, { rows: 6 }), d = eingabe('date', e.datum), h = eingabe('time', e.zeit); for (const [k, x] of [['yt', t], ['text', b], ['datum', d], ['zeit', h]]) x.oninput = () => { e[k] = x.value; };
    const los = knopf('Hochladen und planen', async () => {
      const iso = zuerich(d.value, h.value), p = pruefeTermin(iso, { privacy_status: 'private' }), tags = ytTags(s, f), fehler = pruefeTexte({ titel: t.value, beschreibung: b.value, tags }); if (!p.ok) fehler.push(p.grund); const x = plan.find(q => !q.gestrichen && q.datum === d.value); if (x) fehler.push(`An diesem Tag erscheint ${x.label}. Bitte einen freien Tag wählen.`);
      if (fehler.length) { m.textContent = fehler.join(' '); return; } if (!await ctx.frage({ titel: 'Short hochladen?', text: `«${t.value.trim()}»\nErscheint am ${d.value.split('-').reverse().join('.')} um ${h.value}. Bis dahin bleibt er privat.`, ja: 'Hochladen' }) || z.sendet) return;
      const jetzt = pruefeTermin(iso, { privacy_status: 'private' }).grund || uploadSperre(ctx.plan(), ctx.uploads(), Date.now(), ctx.videos(), ctx.pakete.liste()); if (jetzt) { z.m = `Nicht gesendet. ${jetzt}`; return zeichne(); }
      z.sendet = true; zeichne(); const stand = { zustand: 'gesendet', titel: t.value.trim(), sha: s.sha, publish_at: iso, zeit: new Date().toISOString() };
      const res = await reserviere(ctx.db(), `uploads/${id}`, stand); if (!res.ok) { z.sendet = false; z.m = `Nicht gesendet: ${res.grund}`; return zeichne(); } const fest = d => abschluss(ctx.db(), `uploads/${id}`, res.nr, d);
      try {
        const r = (await ctx.mcp().callTool(W, 'youtube_upload_video', { account: KONTO, video_url: `https://raw.githubusercontent.com/${REPO}/${s.sha}/northloom/longform/${basis(s.id)}/${zusatz(s.id) ? `${zusatz(s.id)}/` : ''}${s.datei || 'short.mp4'}`, title: t.value.trim(), description: b.value.trim(), tags, category_id: '27', made_for_kids: false, privacy_status: 'private', publish_at: iso }, { cache: false })).payload; const f1 = antwortFehler(r); if (f1) throw new Error(f1);
        const v = videoId(r); if (!v) throw new Error('Antwort ohne Video-Kennung'); ctx.db().doc(`videos/${v}`).set({ publish_at: iso, folge: id, gesetzt: new Date().toISOString() }).catch(() => {}); z.m = await fest({ ...stand, zustand: 'da', video_id: v }) ? 'Short hochgeladen und geplant.' : `Hochgeladen, aber das Büro konnte es sich nicht merken. Nicht nochmals senden: https://youtu.be/${v}`;
      } catch (x2) { const voll = tageslimit(x2), klar = voll || ctx.sicherNichts(x2); await fest(klar ? { zustand: 'frei', ...(voll && { voll: stand.zeit }) } : { ...stand, zustand: 'unklar', grund: String(x2?.message || x2).slice(0, 200) }); z.m = klar ? `Nicht hochgeladen. ${voll ? VOLL : ctx.fehlertext(x2, W)}` : 'Unklar, ob der Short angekommen ist.'; } finally { z.sendet = false; zeichne(); }
    }, { haupt: true, warum: sperre });
    box.append(feld('Titel auf YouTube', t), feld('Beschreibung', b), reihe(feld('Datum', d), feld('Uhrzeit (Zürich)', h)), m, reihe(los), ...(sperre ? [neu('p', sperre, 'leise')] : [])); return box;
  }
  const bestellen = erstelleNeu(ctx, () => zeichne());
  const da = new Map();                                     // Paket pro Asset: Sätze und Video in einer Datei
  function hole(e) {
    let p = da.get(e.asset); if (p) return p; p = {}; da.set(e.asset, p);
    p.da = (async () => { try { const a = await fetch(`/_blob/${encodeURIComponent(e.asset)}`); if (!a.ok) throw new Error(a.status); const d = await a.json(); if (d.folge !== e.id || !d.saetze?.length) throw new Error('Paket gehört nicht zu dieser Folge'); const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(d.mp4), c => c.charCodeAt(0))], { type: 'video/mp4' })); delete d.mp4; Object.assign(p, { d, url }); } catch (x) { p.fehler = `Der Short lässt sich nicht laden (${x.message}).`; } zeichne(); })(); return p;
  }
  /** Speichern über den Dialog der Seite; ohne ihn als gewöhnlicher Link. */
  async function lade(url, name) {
    try { const d = await window.claude?.use?.('downloads').catch(() => null); if (d) await d.save({ filename: name, data: await (await fetch(url)).blob() }); else { const a = neu('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); } z.m = ''; }
    catch (x) { z.m = /declin|cancel|abgelehnt/i.test(`${x?.code} ${x?.message}`) ? '' : 'Der Download hat nicht geklappt. Bitte nochmals versuchen.'; } zeichne();
  }
  function zeichne() {
    const rang = f => ctx.plan().findIndex(x => x.id === basis(f)), l = [...ctx.shorts()].filter(s => s.asset).sort((a, b) => rang(b.id) - rang(a.id)), t = [neu('h2', 'Shorts'), ...bestellen.teile()]; if (z.m) { const m = neu('p', z.m); m.setAttribute('role', 'status'); t.push(m); }
    if (bestellen.offen()) { wurzel.replaceChildren(...t); return; }
    if (!l.length) { wurzel.replaceChildren(...t, neu('p', ctx.db() ? 'Noch kein Short bereit.' : 'Hier nicht verfügbar.', 'leise')); return; }
    const g = l.find(x => x.id === z.folge) || l[0], f = ctx.plan().find(x => x.id === basis(g.id)), w = neu('select'); for (const x of l) { const o = neu('option', shortName(x.id, ctx.plan())); o.value = x.id; w.append(o); } w.value = g.id; w.onchange = () => { z.folge = w.value; z.m = ''; zeichne(); };
    const pk = hole(g); if (!pk.d) { wurzel.replaceChildren(...t, feld('Folge', w), neu('p', pk.fehler || 'Wird geladen …', pk.fehler ? 'rot' : 'leise'), ...(pk.fehler ? [reihe(knopf('Nochmals laden', () => { da.delete(g.asset); zeichne(); }))] : [])); return; }
    const fn = ctx.filme()[`${g.id}-short`], oben = ctx.uploads()[`${g.id}-short`], schon = oben && oben.zustand !== 'frei', neuer = fn?.asset && (!g.zeit || fn.zeit > g.zeit) && (!schon || oben.sha === fn.sha) ? fn : null, nimmt = neuer && z.original !== g.id, s = { ...pk.d, ...g, ...(nimmt && { sha: neuer.sha, datei: neuer.datei }) }, e = (z.entwurf[s.id] ||= {}); if (e.asset !== s.asset) z.entwurf[s.id] = Object.assign(e, { asset: s.asset, von: s.von, bis: s.bis, titel: s.titel, yt: undefined, text: undefined });
    const alt = wurzel.querySelector('video'), src = nimmt ? z.url?.[neuer.asset] || '' : pk.url; if (nimmt && !src) ctx.ablage.datei(neuer.asset).then(u => { (z.url ||= {})[neuer.asset] = u; zeichne(); }).catch(() => { z.original = g.id; z.m = 'Deine geänderte Fassung lässt sich gerade nicht laden.'; zeichne(); }); let v = alt?.getAttribute('src') === src ? alt : null; if (!v) { v = neu('video', null, 'hoch'); Object.assign(v, { controls: true, playsInline: true, preload: 'metadata' }); v.setAttribute('src', src); v.setAttribute('aria-label', `Vorschau: ${s.titel}`); }
    const box = neu('div', null, 'kasten'), satz = (k, n) => { const x = neu('select'); s.saetze.forEach((q, i) => { const o = neu('option', `${zeit(q.a)}  ${q.t}`); o.value = i; x.append(o); }); x.value = e[k]; x.onchange = () => { e[k] = +x.value; zeichne(); }; return feld(n, x); }, ti = eingabe('text', e.titel, { maxLength: 60 }), neuDa = () => e.von !== s.von || e.bis !== s.bis || e.titel.trim() !== s.titel, d = s.art === 'hook' ? s.dauer : laenge(s.saetze, e.von, e.bis), sp = ctx.warum();
    ti.onchange = () => { e.titel = ti.value; zeichne(); }; ti.oninput = () => { e.titel = ti.value; }; const text = neu('p', s.saetze.slice(e.von, e.bis + 1).map(q => q.t).join(' '), 'entwurf'), info = neu('p', `${Math.round(d)} Sekunden`, d < KURZ || d > LANG ? 'rot' : ''), m = neu('p', '', 'rot'); m.setAttribute('role', 'status');
    if (s.art === 'hook') box.append(neu('h3', 'Gesprochener Text'), info, text, neu('p', `${papier(s.id) ? 'Flache Figuren' : 'Zeichentrick'}: Die Frage steht am Anfang, die Antwort kommt im letzten Satz. Einen Ausschnitt gibt es nicht.${zusatz(s.id) ? '' : ' Ändern kannst du ihn beim Cutter.'}`, 'leise'));
    else box.append(neu('h3', 'Ausschnitt und Titel im Bild'), satz('von', 'Beginnt mit'), satz('bis', 'Endet mit'), info, text, feld('Titel im Bild', ti), m, reihe(knopf('Neu erstellen', () => { const x = pruefeAusschnitt(s.saetze, e.von, e.bis, e.titel); if (x.length) { m.textContent = x.join(' '); return; } if (!neuDa()) { m.textContent = 'Nichts geändert.'; return; } ctx.sende({ short: { folge: s.id, von: e.von, bis: e.bis, titel: e.titel.trim() } }, 'Short neu erstellen?', `«${e.titel.trim()}», ${Math.round(d)} Sekunden. Dauert ein paar Minuten und kostet keine Credits.`); }, { warum: sp }), ...(neuDa() ? [knopf('Verwerfen', () => { Object.assign(e, { von: s.von, bis: s.bis, titel: s.titel }); zeichne(); })] : [])), ...(sp ? [neu('p', `${/Ausführer/.test(sp) ? 'Ausschnitt ändern geht erst, wenn der Büro-Ausführer eingerichtet ist. Hochladen geht schon jetzt.' : sp}`, 'leise')] : []));
    const tun = neu('div', null, 'kasten'); tun.append(reihe(...(zusatz(s.id) ? [] : [knopf('An den Cutter senden', () => ctx.schneide(`${s.id}-short`))]), nimmt ? extern('Herunterladen', `https://github.com/${REPO}/raw/${neuer.sha}/northloom/longform/${s.id}/${encodeURIComponent(neuer.datei)}`) : knopf('Herunterladen', () => lade(pk.url, `${s.id}-short.mp4`))), ...(neuer && !schon ? [reihe(...[['', 'Geänderte Fassung'], [g.id, 'Original']].map(([k, n]) => { const b = knopf(n, () => { z.original = k; zeichne(); }); b.setAttribute('aria-pressed', (z.original === g.id ? g.id : '') === k); return b; }))] : []), ...(fn && schon && oben.sha !== fn.sha ? [neu('p', 'Deine geänderte Fassung liegt beim Publisher. Dort lädst du sie als neues Video hoch.', 'leise')] : []));
    const teile = [...t, feld('Folge', w), v, tun, hoch(s, f, neuDa()), box]; if (alt === v) { while (wurzel.firstChild && wurzel.firstChild !== v) wurzel.firstChild.remove(); while (v.nextSibling) v.nextSibling.remove(); const i = teile.indexOf(v); v.before(...teile.slice(0, i)); v.after(...teile.slice(i + 1)); } else wurzel.replaceChildren(...teile);
  }
  return { waehle(id) { bestellen.schliesse(); z.folge = id; z.m = ''; }, video: async id => { const e = ctx.shorts().find(s => s.id === id && s.asset); if (!e) return null; const p = hole(e); await p.da; if (p.fehler) { da.delete(e.asset); throw new Error(p.fehler); } return { url: p.url }; }, saetze: async id => { const e = ctx.shorts().find(s => s.id === id && s.asset); if (!e) return null; const p = hole(e); await p.da; if (p.fehler) da.delete(e.asset); return p.d || null; }, daten: () => ctx.shorts().filter(s => s.asset).map(s => { const d = da.get(s.asset)?.d, u = ctx.uploads()[`${s.id}-short`]; return { id: s.id, label: `${ctx.plan().find(f => f.id === basis(s.id))?.label || basis(s.id)}${zusatz(s.id) ? ` (Short ${spracheVon(s.id) === 'en' ? 'Englisch' : 'Deutsch'}${papier(s.id) ? ', flache Figuren' : ''})` : ''}`, oben: !!u && u.zustand !== 'frei', ...(d && { titel: d.titel, von: d.von, bis: d.bis, art: d.art || '', saetze: d.saetze, dauer: d.art === 'hook' ? d.dauer : laenge(d.saetze, d.von, d.bis) }) }; }),
    vorbereiten(t) { bestellen.schliesse(); z.folge = t.folge; z.m = ''; Object.assign((z.entwurf[t.folge] ||= {}), { datum: t.datum, zeit: t.zeit }); zeichne(); }, zeige: zeichne, ruhig: () => !z.sendet && !wurzel.contains(document.activeElement?.closest?.('input,textarea,select')) };
}
