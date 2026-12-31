// Arbeitsplatz Publisher: Termin, Texte und Freigabe hochgeladener Videos. Ändert YouTube direkt über Windsor, nie von selbst.
import { shortName } from './shortneu.js';
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
import { zeitVon } from './plan.js';
import { tag, uhr, datenAb } from './logik.js';
import { antwortFehler } from './sperre.js';
import { naechste, geaenderte } from './neufassung.js';

export const WINDSOR = 'Windsor.ai for Social Media';
const REPO = 'facelessvoiceover/Short-Videos', THUMB_AB = '2026-12-24';          // ab hier speichert nl.py die Szenenbilder
const KONTO = '174106', LINK = /^Nächste Folge:.*$/m;
const lang = t => new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
export const videoVon = (f, videos) => f && (videos?.find(v => f.video && v.video === f.video) || videos?.find(v => (v.video_title || '').trim().endsWith(`, ${f.label}`)));

/** ctx: mcp(), db(), plan(), wartet(label), frage(), fehlertext(), schalter: Element für die Freigabe-Einstellung */
export function erstellePublisher(wurzel, ctx) {
  const z = { vor: null, videos: null, termine: {}, offen: null, laedt: false, sendet: false, meldung: '', gelesen: null };
  const sende = async (args) => {
    const r = (await ctx.mcp().callTool(WINDSOR, 'youtube_update_video_details', { account: KONTO, ...args }, { cache: false })).payload;
    const f = antwortFehler(r); if (f) throw new Error(f);
  };
  let lauf = null; const lade = () => (lauf ||= ladeJetzt().finally(() => { lauf = null; }));   // wer mitten im Laden fragt, wartet auf dasselbe Ergebnis
  async function ladeJetzt() {
    if (z.laedt || !ctx.mcp()) return; z.laedt = true; zeichne();
    try { z.videos = await hole(); z.gelesen = new Date(); z.meldung = ''; } catch (e) { z.meldung = ctx.fehlertext(e, WINDSOR); } finally { z.laedt = false; zeichne(); }
  }
  async function hole() {
      const von = datenAb(), args = { connector: 'youtube', fields: ['video', 'video_title', 'privacy_status', 'published_at', 'video_tags', 'video_description'], date_from: von, date_to: tag(new Date()) };
      let r; for (let i = 0; i < 6; i++) { r = (await ctx.mcp().callTool(WINDSOR, 'get_data', args, { cache: false })).payload; if (r?.status !== 'pending') break; }
      if (!Array.isArray(r?.data)) throw new Error(r?.status === 'pending' ? 'Windsor braucht länger. Später nochmals laden.' : 'Unerwartete Antwort von Windsor');
      return r.data.filter(v => v.video && v.video_title).sort((a, b) => (a.published_at < b.published_at ? 1 : -1));
  }
  /** Auch mit geändertem Titel: Das Büro merkt sich, welche Folge es war. */
  const folgeVon = v => ctx.plan().find(x => z.termine[v.video]?.folge === x.id) || ctx.plan().find(x => videoVon(x, [v]));
  /** Bekannter Termin: zuerst was hier gesetzt wurde, sonst laut Plan. */
  function termin(v) {
    if (z.termine[v.video]?.ohne) return { iso: null };         // auf privat gestellt: erscheint nicht von selbst
    const hier = z.termine[v.video]?.publish_at; if (hier) return { iso: hier, quelle: 'im Büro gesetzt' };
    const f = folgeVon(v); if (!f || ctx.wartet(f.label)) return { iso: null };
    const iso = zuerich(f.datum, zeitVon(f)); return iso && Date.parse(iso) > Date.now() ? { iso, quelle: 'laut Plan' } : { iso: null };
  }
  const wartet = v => v.privacy_status === 'private' && !z.termine[v.video]?.publish_at && ctx.wartet(folgeVon(v)?.label);
  const lage = v => { if (v.privacy_status !== 'private') return v.privacy_status === 'public' ? 'Öffentlich' : 'Nicht gelistet'; if (wartet(v)) return 'Wartet auf dein OK'; const t = termin(v); return t.iso ? (Date.parse(t.iso) < Date.now() ? `War geplant für ${lang(t.iso)}. Stand neu laden.` : `Geplant: ${lang(t.iso)} (${t.quelle})`) : z.termine[v.video]?.ohne ? 'Privat, ohne Termin' : 'Privat. Termin hier nicht bekannt, in YouTube Studio prüfen.'; };

  function liste(l) {
    const ul = neu('ul', null, 'videos');
    for (const v of l) { const li = neu('li'), b = knopf('', () => { z.offen = v.video; z.meldung = ''; zeichne(); }); b.append(neu('strong', v.video_title.split(' | ')[0]), neu('span', lage(v), wartet(v) ? 'rot' : 'leise')); li.append(b); ul.append(li); }
    return ul;
  }
  /** Was noch niemand sieht: private Videos auf YouTube und Shorts, die noch nicht hochgeladen sind. */
  function unveroeffentlicht() {
    const l = z.videos.filter(v => v.privacy_status === 'private'), s = ctx.shorts().filter(x => x.asset && !(ctx.uploads()[`${x.id}-short`]?.zustand && ctx.uploads()[`${x.id}-short`].zustand !== 'frei')), t = [neu('h3', 'Noch nicht veröffentlicht')];
    if (l.length) t.push(liste(l)); if (s.length) { const ul = neu('ul', null, 'videos'); for (const x of [...s].sort((a, b) => (a.id < b.id ? 1 : -1))) { const li = neu('li'), b = knopf('', () => ctx.zumShort(x.id)); b.append(neu('strong', `Short, ${shortName(x.id, ctx.plan())}`), neu('span', 'Fertig, noch nicht auf YouTube. Hochladen beim Shorts-Macher.', 'leise')); li.append(b); ul.append(li); } t.push(ul); }
    if (!l.length && !s.length) t.push(neu('p', 'Nichts. Alles, was fertig ist, ist veröffentlicht.', 'leise')); return t;
  }
  /** Sofort öffentlich oder wieder privat. Vorher frisch lesen, danach merken. */
  async function sichtbar(v, neuerStand) {
    const an = neuerStand === 'public', f = folgeVon(v), p = ctx.plan(), i = p.findIndex(x => x.id === f?.id), vorher = an && i > 0 ? videoVon(p[i - 1], z.videos) : null, link = vorher && vorher.video !== v.video && LINK.test(vorher.video_description || '');
    if (z.sendet || !await ctx.frage(an ? { titel: 'Jetzt veröffentlichen?', text: `«${v.video_title}»\nAlle können es sofort sehen. Der bisherige Termin entfällt.${link ? `\nDazu kommt der Link in «${vorher.video_title.split(' | ')[0]}».` : ''}`, ja: 'Jetzt veröffentlichen' } : { titel: 'Auf privat stellen?', text: `«${v.video_title}»\nNiemand ausser dir sieht es danach noch. Aufrufe und Kommentare bleiben gespeichert.`, ja: 'Auf privat stellen' }) || z.sendet) return;
    z.sendet = true; z.meldung = '';
    try {
      const jetzt = (await hole()).find(x => x.video === v.video); if (!jetzt) throw Object.assign(new Error('Das Video ist auf YouTube nicht zu finden.'), { klar: true }); v.privacy_status = jetzt.privacy_status;
      if (jetzt.privacy_status === neuerStand) z.meldung = an ? 'Ist schon öffentlich.' : 'Ist schon privat.';
      else {
        await sende({ video_id: v.video, privacy_status: neuerStand }); v.privacy_status = neuerStand; z.meldung = an ? 'Ist veröffentlicht.' : 'Ist jetzt privat.'; const d = { ...z.termine[v.video], ...(f && { folge: f.id }), gesetzt: new Date().toISOString() }; delete d.id; delete d.ohne; if (an) d.publish_at = new Date().toISOString(); else { delete d.publish_at; d.ohne = true; } z.termine[v.video] = d; ctx.db()?.doc(`videos/${v.video}`).set(d).catch(() => {});
        if (link) { const t = vorher.video_description.replace(LINK, `Nächste Folge: https://www.youtube.com/watch?v=${v.video}`); if (t !== vorher.video_description) try { await sende({ video_id: vorher.video, description: t }); vorher.video_description = t; } catch { z.meldung += ' Der Link in der vorherigen Folge fehlt noch.'; } }
      }
    } catch (x) { z.meldung = x?.klar ? x.message : x?.code ? `Nicht geändert. ${ctx.fehlertext(x, WINDSOR)}` : `Nicht bestätigt. Bitte in YouTube Studio nachsehen. (${String(x?.message || x).slice(0, 160)})`; }
    z.sendet = false; z.offen = z.vor = null; zeichne(); ctx.geaendert?.();
  }
  function formular(v) {
    const t = termin(v), privat = v.privacy_status === 'private', alt = { titel: v.video_title, beschreibung: v.video_description || '', tags: (v.video_tags || '').split(',').map(x => x.trim()).filter(Boolean) };
    const vor = z.vor?.video === v.video ? z.vor : {}, datum = eingabe('date', vor.datum || (t.iso ? tag(new Date(t.iso)) : '')), zeit = eingabe('time', vor.zeit || (t.iso ? uhr(new Date(t.iso)) : '16:00')), titel = eingabe('text', vor.titel || alt.titel), text = eingabe('textarea', vor.beschreibung || alt.beschreibung, { rows: 9 }), tags = eingabe('textarea', alt.tags.join(', '), { rows: 2 });
    const zt = neu('small', '', 'leise'), zb = neu('small', '', 'leise'), fehler = neu('p', '', 'rot'); fehler.setAttribute('role', 'status'); datum.disabled = zeit.disabled = !privat;
    const lies = () => ({ titel: titel.value.trim(), beschreibung: text.value, tags: tags.value.split(',').map(x => x.trim()).filter(Boolean) });
    const f = neu('form'), ja = neu('button', wartet(v) ? 'Freigeben' : 'Änderungen speichern', 'haupt'); ja.type = 'submit';
    const terminNeu = () => privat && datum.value && (!t.iso || datum.value !== tag(new Date(t.iso)) || zeit.value !== uhr(new Date(t.iso)));
    const pruefe = () => { const n = lies(), schon = pruefeTexte(alt), l = pruefeTexte(n).filter(x => !schon.includes(x));   // Altlasten blockieren den Termin nicht
      zt.textContent = `${n.titel.length} von 100 Zeichen`; zb.textContent = `${new TextEncoder().encode(n.beschreibung).length} von 5000`;
      if (terminNeu()) { const p = pruefeTermin(zuerich(datum.value, zeit.value), v); if (!p.ok) l.unshift(p.grund); } fehler.textContent = l.join(' '); ja.disabled = !!l.length || z.sendet; return l; };
    f.oninput = pruefe;
    f.onsubmit = async e => {
      e.preventDefault(); if (z.sendet || pruefe().length) return;
      const n = lies(), args = {}, was = [], iso = terminNeu() ? zuerich(datum.value, zeit.value) : null;
      if (iso) { args.publish_at = iso; was.push(`Termin: ${t.iso ? lang(t.iso) : 'keiner bekannt'} → ${lang(iso)}`); }
      if (n.titel !== alt.titel) { args.title = n.titel; was.push(`Titel: «${alt.titel}» → «${n.titel}»`); }
      if (n.beschreibung !== alt.beschreibung) { args.description = n.beschreibung; was.push('Beschreibung geändert'); }
      if (n.tags.join() !== alt.tags.join()) { args.tags = n.tags; was.push(`Schlagwörter: ${n.tags.join(', ')}`); }
      if (!was.length) { fehler.textContent = wartet(v) ? 'Zum Freigeben Datum und Uhrzeit wählen.' : 'Nichts geändert.'; return; }
      const frei = wartet(v) && iso, p = ctx.plan(), fv = folgeVon(v), i = p.findIndex(x => x.id === fv?.id), vorher = frei && i > 0 ? videoVon(p[i - 1], z.videos) : null;
      if (vorher && LINK.test(vorher.video_description || '')) was.push(`Dazu kommt der Link in «${vorher.video_title.split(' | ')[0]}»`);
      if (!await ctx.frage({ titel: frei ? 'Folge freigeben?' : 'Auf YouTube ändern?', text: was.join('\n'), ja: frei ? 'Freigeben' : 'Ändern' })) return;
      z.sendet = true; ja.disabled = true; ja.textContent = 'Wird gesendet …'; fehler.textContent = '';
      if (iso) {                                               // Liste kann alt sein: Ist das Video inzwischen öffentlich?
        let jetzt; try { jetzt = (await hole()).find(x => x.video === v.video); } catch { jetzt = null; }
        const p1 = jetzt ? pruefeTermin(iso, jetzt) : { ok: false, grund: 'Der Stand auf YouTube ist gerade nicht lesbar.' }; if (jetzt) v.privacy_status = jetzt.privacy_status;
        if (!p1.ok) { z.sendet = false; ja.textContent = 'Nochmals versuchen'; ja.disabled = false; fehler.textContent = `Nicht gespeichert. ${p1.grund}`; return; }
      }
      try {
        const merke = !iso && args.title && !wartet(v) && folgeVon(v); await sende({ video_id: v.video, ...args });
        if (merke && ctx.db()) { const d = { ...z.termine[v.video], folge: merke.id, gesetzt: new Date().toISOString(), ...(t.iso && { publish_at: t.iso }) }; delete d.id; z.termine[v.video] = d; ctx.db().doc(`videos/${v.video}`).set(d).catch(() => {}); }
        Object.assign(v, { video_title: n.titel, video_description: n.beschreibung, video_tags: n.tags.join(',') }); z.meldung = 'Auf YouTube gespeichert.';
        if (iso) { z.termine[v.video] = { publish_at: iso }; try { await ctx.db()?.doc(`videos/${v.video}`).set({ publish_at: iso, ...(p[i] && { folge: p[i].id }), gesetzt: new Date().toISOString() }); } catch { z.meldung += ' Der Termin gilt auf YouTube, das Büro konnte ihn sich aber nicht merken.'; } }
        if (vorher && LINK.test(vorher.video_description || '')) { const d = vorher.video_description.replace(LINK, `Nächste Folge: https://www.youtube.com/watch?v=${v.video}`); try { await sende({ video_id: vorher.video, description: d }); vorher.video_description = d; } catch { z.meldung += ' Der Link in der vorherigen Folge fehlt noch.'; } }
        z.offen = z.vor = null; z.sendet = false; zeichne(); ctx.geaendert?.();
      } catch (x) {
        z.sendet = false; ja.textContent = 'Nochmals versuchen'; ja.disabled = false;
        fehler.textContent = x?.code === 'tool_error' || ['server_not_connected', 'needs_reauth', 'consent_required', 'approval_required', 'blocked_by_policy'].includes(x?.code) ? `Nicht gespeichert. ${ctx.fehlertext(x, WINDSOR)}` : `Unklar, ob es gespeichert wurde. Zuerst in YouTube Studio nachsehen. (${String(x?.message || x).slice(0, 160)})`;
      }
    };
    const an = neu('a', 'Auf YouTube ansehen'); an.href = `https://www.youtube.com/watch?v=${encodeURIComponent(v.video)}`; an.target = '_blank'; an.rel = 'noopener';
    const st = neu('a', 'YouTube Studio'); st.href = `https://studio.youtube.com/video/${encodeURIComponent(v.video)}/edit`; st.target = '_blank'; st.rel = 'noopener';
    const fo = folgeVon(v);
    f.append(neu('p', lage(v), 'leise'), reihe(feld('Datum', datum), feld('Uhrzeit (Zürich)', zeit)), feld('Titel', titel, zt), feld('Beschreibung', text, zb), feld('Schlagwörter, mit Komma getrennt', tags), fehler, reihe(ja, ...(privat ? [knopf('Jetzt veröffentlichen', () => sichtbar(v, 'public'))] : v.privacy_status === 'public' ? [knopf('Auf privat stellen', () => sichtbar(v, 'private'))] : []), knopf('Zurück zur Liste', () => { z.offen = z.vor = null; zeichne(); })), reihe(an, st));
    pruefe(); return [f, ...(fo && fo.datum >= THUMB_AB ? [thumbnail(v, fo)] : [])];
  }
  /** Thumbnail in zwei Schritten: der Ausführer baut es aus einer gespeicherten Szene, der zweite Klick setzt es auf YouTube ein. */
  function thumbnail(v, fo) {
    const box = neu('div', null, 'kasten'), ordner = `northloom/longform/${fo.id}`, szene = eingabe('number', 3, { min: 1, max: 30 }), text = eingabe('text', fo.titel, { maxLength: 80 }), sp = eingabe('checkbox', ''), m = neu('p', '', 'leise'), w = ctx.warum(), fertig = ctx.thumbs().findLast(t => t.folge === fo.id);
    const bilder = neu('a', 'Szenenbilder ansehen'); bilder.href = `https://github.com/${REPO}/tree/main/${ordner}/szenen`; bilder.target = '_blank'; bilder.rel = 'noopener'; const l = neu('label', ' Bild spiegeln'); l.prepend(sp);
    box.append(neu('h3', 'Thumbnail'), bilder, reihe(feld('Szene Nr.', szene), feld('Text', text)), l, reihe(knopf('Thumbnail bauen', async () => { const n = +szene.value; if (!(Number.isInteger(n) && n >= 1 && n <= 30) || !text.value.trim()) { m.textContent = 'Szene und Text prüfen.'; return; } if (await ctx.sende({ thumb: { folge: fo.id, szene: String(n).padStart(2, '0'), titel: text.value.trim(), spiegeln: sp.checked } }, 'Thumbnail bauen?', `Szene ${n}, Text «${text.value.trim()}». Auf YouTube ändert sich erst etwas, wenn du es danach einsetzt.`)) m.textContent = 'Wird gebaut. Öffne das Video in ein paar Minuten nochmals.'; }, { warum: w })), ...(w ? [neu('p', w, 'leise')] : []), m);
    if (/^[0-9a-f]{40}$/.test(fertig?.sha || '')) { const u = `https://raw.githubusercontent.com/${REPO}/${fertig.sha}/${ordner}/thumb.jpg`, a = neu('a', `Fertiges Thumbnail ansehen («${fertig.titel}»)`); a.href = u; a.target = '_blank'; a.rel = 'noopener';
      const b = knopf('Auf YouTube einsetzen', async () => { if (z.sendet || !await ctx.frage({ titel: 'Thumbnail ersetzen?', text: 'Das bisherige Thumbnail wird auf YouTube ersetzt.', ja: 'Ersetzen' })) return; z.sendet = true; b.disabled = true; try { const r = (await ctx.mcp().callTool(WINDSOR, 'youtube_update_video_thumbnail', { account: KONTO, video_id: v.video, image_url: u }, { cache: false })).payload; const f1 = antwortFehler(r); if (f1) throw new Error(f1); m.textContent = 'Thumbnail ist eingesetzt.'; } catch (x) { m.textContent = `Nicht bestätigt. In YouTube Studio nachsehen. ${ctx.fehlertext(x, WINDSOR)}`; } finally { z.sendet = false; b.disabled = false; } }, { haupt: true }); box.append(a, reihe(b)); }
    return box;
  }
  function zeichne() {
    if (z.sendet) return; const v = z.videos?.find(x => x.video === z.offen), m = neu('p', z.meldung, 'leise'); m.setAttribute('role', 'status');
    wurzel.replaceChildren(neu('h2', v ? v.video_title.split(' | ')[0] : 'Videos auf YouTube'), ...(z.meldung ? [m] : []), ...(v ? [] : [naechste(ctx, [...(z.videos || []).filter(x => x.privacy_status === 'private').map(x => ({ iso: termin(x).iso, name: x.video_title.split(' | ')[0] })), ...Object.entries(z.termine).filter(([k]) => z.videos && !z.videos.some(x => x.video === k)).map(([k, x]) => ({ iso: x.publish_at, name: (Object.values(ctx.uploads()).find(u => u.video_id === k)?.titel || 'Neues Video').split(' | ')[0] }))].filter(x => x.iso)), ...ctx.bereit(), ...geaenderte({ ...ctx, videos: () => z.videos, meldung: t => { z.meldung = t; }, neuZeichnen: () => { zeichne(); ctx.geaendert?.(); } })]),
      ...(v ? formular(v) : z.videos ? [...unveroeffentlicht(), neu('h3', 'Veröffentlicht'), z.videos.some(x => x.privacy_status !== 'private') ? liste(z.videos.filter(x => x.privacy_status !== 'private')) : neu('p', 'Keine Videos gefunden'), reihe(knopf(z.laedt ? 'Lädt …' : 'Neu laden', lade, { warum: z.laedt ? 'Lädt gerade' : '' })), neu('p', `Stand ${uhr(z.gelesen)}`, 'leise'), ctx.schalter()]
        : [neu('p', z.laedt ? 'Videos werden geladen …' : ctx.mcp() ? 'Noch nicht geladen' : 'Hier nicht verfügbar', 'leise'), ...(z.laedt || !ctx.mcp() ? [] : [reihe(knopf('Videos laden', lade))])]));
  }
  return { ruhig: () => !(document.activeElement?.matches('input,textarea,select') && wurzel.contains(document.activeElement)), zeige() { if (!z.videos && !z.meldung) lade(); if (!z.offen) zeichne(); }, termine(t) { z.termine = t; if (!z.offen) zeichne(); }, videos: () => z.videos, hole: async () => { if (!z.videos) await lade(); }, frei: () => (z.sendet ? 'Der Publisher sendet gerade.' : ''),
    /** Für den Chat: Videos mit Lage und Termin. */
    daten: () => z.videos?.map(v => ({ id: v.video, titel: v.video_title, beschreibung: v.video_description || '', tags: (v.video_tags || '').split(',').map(x => x.trim()).filter(Boolean), lage: v.privacy_status, iso: termin(v).iso })) || null,
    /** Öffnet das Formular ausgefüllt. Gesendet wird erst mit dem Knopf dort. */
    vorbereiten(t) { z.vor = t; z.offen = t.video; z.meldung = ''; zeichne(); }, wartet: () => z.videos?.some(wartet) };
}
