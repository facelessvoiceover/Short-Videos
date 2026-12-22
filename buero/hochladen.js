// Fertig geschnittene Folge auf YouTube laden: genau ein Aufruf pro Folge, danach Thumbnail, Playlist und Planeintrag.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
import { zeitVon, freierTag } from './plan.js';
import { reserviere, abschluss, liesFrisch, antwortFehler, ausLink } from './sperre.js';
import { urteil } from './pruefer.js';
import { tag, uhr } from './logik.js';

const W = 'Windsor.ai for Social Media', REPO = 'facelessvoiceover/Short-Videos', KONTO = '174106', PLAYLIST = 'PLRX3wy7r1Acc';
export const videoId = r => { const s = (typeof r === 'string' ? r : JSON.stringify(r ?? '')).replace(/\\"/g, '"'); return (s.match(/"(?:youtube_)?video_?id"\s*:\s*"([\w-]{11})"/i) || s.match(/(?:watch\?v=|youtu\.be\/|\/shorts\/)([\w-]{11})(?![\w-])/) || s.match(/"id"\s*:\s*"(?!job|task|run)([\w-]{11})"/i))?.[1] || ''; };

/** Tageslimit erreicht: Windsor hat sicher nichts hochgeladen. */
export const tageslimit = e => /daily youtube upload limit/i.test(String(e?.message || e));
/** YouTube-Uploads zählt Windsor von 9 bis 9 Uhr Zürich, einer pro Tag. */
export const fenster = t => { const d = new Date(t); return uhr(d) < '09:00' ? tag(new Date(+d - 12 * 36e5)) : tag(d); };
export const VOLL = 'Heute wurde schon ein Video hochgeladen, mehr erlaubt Windsor nicht. Morgen ab 9 Uhr geht es wieder.';
/** Ist der Upload von heute verbraucht? Private Videos tragen auf YouTube den Zeitpunkt des Uploads, so zählen auch Uploads ausserhalb des Büros. */
export function verbraucht(uploads, videos, jetzt = Date.now()) {
  const f = fenster(jetzt), da = t => !!t && fenster(t) === f;
  return Object.values(uploads).some(u => da(u.voll) || u.zustand !== 'frei' && da(u.zeit)) || (videos || []).some(v => v.privacy_status === 'private' && da(v.published_at));
}

/** Gehört das Video schon zu einer anderen Folge oder einem anderen Upload? Dann ist der Link falsch. */
export const fremd = (ctx, id, v) => ctx.plan().find(f => f.id !== id && f.video === v)?.label || Object.entries((ctx.alleUploads || ctx.uploads)()).find(([k, u]) => k !== id && u.video_id === v)?.[0] || '';
/** Von Hand eingetragener Link war falsch: zurück auf «unklar», nie direkt auf «frei». */
export const falscherLink = (ctx, id, u) => (u.vonhand && !u.eingetragen ? [knopf('Link war falsch', async () => {
  try {
    const doc = ctx.db().doc(`uploads/${id}`), s = await liesFrisch(doc), j = s.exists ? s.data() : {}; if (j.video_id !== u.video_id) return;
    const { video_id: v, vonhand, ...w } = j, t = ctx.db().doc(`videos/${v}`), k = await liesFrisch(t); await doc.set({ ...w, zustand: 'unklar' });
    if (k.exists && k.data().folge === id) { const { folge, ...r } = k.data(); await t.set(r); }
  } catch { ctx.meldung?.('Nicht gespeichert. Bitte nochmals.'); }
})] : []);
/** Sperre nach unklarer Antwort lösen: das Video ist da (Link oder gefundener Titel) oder es fehlt wirklich. was: «Das Video» oder «Der Short». */
export function klaere(ctx, id, u, was) {
  const rest = min => min * 6e4 - (Date.now() - Date.parse(u.zeit)), nach = (min, text, tat) => { const r = rest(min), b = knopf(text, tat, { warum: r > 0 ? `Zuerst ${min} Minuten warten` : '' }); if (r > 0) setTimeout(() => { b.disabled = false; b.title = ''; }, Math.min(r, 36e5) + 500); return b; }, st = neu('a', 'YouTube Studio öffnen', 'knopf'), m = neu('p', '', 'rot'); let gewarnt = ''; st.href = 'https://studio.youtube.com'; st.target = '_blank'; st.rel = 'noopener'; m.setAttribute('role', 'status');
  const da = u.titel && ctx.videos()?.find(v => v.video_title?.trim() === u.titel), link = eingabe('text', da ? `https://youtu.be/${da.video}` : '', { placeholder: 'https://youtu.be/…' });
  const setze = async d => {                                // der Dialog kann lange offen gewesen sein: nur schreiben, wenn der Eintrag noch derselbe ist
    try { const doc = ctx.db().doc(`uploads/${id}`), s = await liesFrisch(doc), j = s.exists ? s.data() : {}; if (j.zustand !== u.zustand || j.zeit !== u.zeit) { m.textContent = 'Der Stand hat sich inzwischen geändert. Bitte die Seite neu laden.'; return false; } await doc.set(d); return true; }
    catch { m.textContent = 'Nicht gespeichert. Bitte nochmals.'; return false; }
  };
  return [neu('p', u.zustand === 'gesendet' ? 'Wird hochgeladen, oder die Antwort fehlt. Es wird nicht nochmals gesendet.' : `Unklar, ob ${was[0].toLowerCase()}${was.slice(1)} hochgeladen ist. Zuerst in YouTube Studio nachsehen.`, 'rot'), ...(da ? [neu('p', 'Auf YouTube gibt es ein Video mit genau diesem Titel. Der Link steht schon da.')] : []), reihe(st), feld('Link des Videos', link), m, reihe(
    nach(10, `${was} ist da`, async () => { const v = ausLink(link.value); if (!v) { m.textContent = 'Bitte den Link aus YouTube einfügen.'; return; } const x = fremd(ctx, id, v); if (x) { m.textContent = `Dieses Video gehört schon zu ${x}. Bitte den richtigen Link einfügen.`; return; } const { grund, ...w } = u; if (await setze({ ...w, zustand: 'da', video_id: v, vonhand: true }) && u.publish_at) ctx.db().doc(`videos/${v}`).set({ publish_at: u.publish_at, folge: id, gesetzt: new Date().toISOString() }).catch(() => {}); }),
    nach(30, 'Fehlt, Sperre aufheben', async () => {
      try { const k = (await liesFrisch(ctx.db().collection('videos'))).docs.find(d => d.data().folge === id)?.id; if (k && gewarnt !== k) { gewarnt = k; link.value = `https://youtu.be/${k}`; m.textContent = `Das Büro kennt dafür schon ein Video: https://youtu.be/${k}. Bitte zuerst ansehen. Ist es da, klicke auf «${was} ist da».`; return; } }
      catch { m.textContent = 'Stand nicht lesbar. Bitte nochmals.'; return; }
      if (await ctx.frage({ titel: 'Sperre aufheben?', text: `Nur wenn ${was[0].toLowerCase()}${was.slice(1)} in YouTube Studio wirklich fehlt. Sonst gibt es zwei.`, ja: 'Aufheben' })) await setze({ zustand: 'frei' }); }))];
}
/** Ein Lauf endete beim Hochladen ohne Bestätigung: Der Besitzer sieht nach, ob das Video da ist. Erst danach darf die Folge neu geplant werden. */
function klaereFolge(ctx, f) {
  const box = neu('div', null, 'kasten'), m = neu('p', '', 'rot'), st = neu('a', 'YouTube Studio öffnen', 'knopf'), v = ctx.videos()?.find(x => (x.video_title || '').trim().endsWith(`, ${f.label}`)), link = eingabe('text', v ? `https://youtu.be/${v.video}` : '', { placeholder: 'https://youtu.be/…' }), w = ctx.warum(); st.href = 'https://studio.youtube.com'; st.target = '_blank'; st.rel = 'noopener'; m.setAttribute('role', 'status');
  box.append(neu('h3', `Ist ${f.label} auf YouTube?`), neu('p', v ? 'Auf YouTube gibt es ein Video mit dieser Folgennummer, im Plan fehlt es noch.' : 'Der Lauf endete vor oder beim Hochladen ohne Bestätigung. Bitte in YouTube Studio nachsehen.', 'rot'), reihe(st), feld('Link des Videos', link), m, reihe(
    knopf('Ist da, in den Plan', () => { const id = ausLink(link.value); if (!id) { m.textContent = 'Bitte den Link aus YouTube einfügen.'; return; } const x = fremd(ctx, f.id, id); if (x) { m.textContent = `Dieses Video gehört schon zu ${x}. Bitte den richtigen Link einfügen.`; return; } ctx.trage(f.id, { video_id: id }); }, { warum: w, haupt: true }),
    knopf('Fehlt wirklich', async () => {
      if (!await ctx.frage({ titel: `${f.label} fehlt auf YouTube?`, text: 'Danach kannst du ihr beim Planer einen neuen Tag geben, und sie wird nochmals hochgeladen. Ist sie doch da, gibt es sie zweimal.', ja: 'Fehlt wirklich' })) return;
      try { const doc = ctx.db().doc(`uploads/${f.id}`), s = await liesFrisch(doc); if (s.exists && s.data().video_id) { m.textContent = 'Sie ist inzwischen eingetragen. Bitte die Seite neu laden.'; return; } await doc.set({ zustand: 'frei', geprueft: new Date().toISOString() }); } catch { m.textContent = 'Nicht gespeichert. Bitte nochmals.'; }
    }, { warum: ctx.db() ? '' : 'Hier nicht verfügbar' })), ...(w ? [neu('p', w, 'leise')] : [])); return box;
}
const entwurf = {};                                          // gewähltes Datum pro Folge, überlebt jedes Neuzeichnen
/** ctx: gelesen(name), berichte(), mcp(), db(), pakete, plan(), uploads() (ohne freie), alleUploads(), videos(), frage(), sendeStill(inhalt), warum(), fehlertext(), neu() */
export function bereit(ctx) {
  return [...(ctx.offen?.() || []).map(f => klaereFolge(ctx, f)), ...ctx.pakete.liste().filter(p => p.stand === 'schnitt').map(p => {
    const box = neu('div', null, 'kasten'), u = ctx.uploads()[p.id], f = ctx.plan().find(x => x.id === p.id), m = neu('p', '', 'rot'); m.setAttribute('role', 'status'); box.append(neu('h3', `${f?.label || p.id} ist bereit zum Hochladen`));
    if (u) {
      if (u.video_id && !u.eingetragen) { const w = ctx.warum(); box.append(neu('p', 'Ist auf YouTube. Der Folgenplan muss es noch erfahren.'), reihe(knopf('In den Plan eintragen', () => ctx.trage(p.id, u), { haupt: true, warum: w }), ...falscherLink(ctx, p.id, u)), ...(w ? [neu('p', w, 'leise')] : [])); return box; }
      if (u.video_id) return null;
      box.append(...klaere(ctx, p.id, u, 'Das Video')); return box;
    }
    const da = f && zuerich(f.datum, zeitVon(f)), gut = da && pruefeTermin(da, { privacy_status: 'private' }).ok, e = (entwurf[p.id] ||= {}), andere = ctx.plan().filter(x => x.id !== p.id), datum = eingabe('date', e.datum ?? (gut ? f.datum : freierTag(andere, tag(Date.now() + 864e5)))), zeit = eingabe('time', e.zeit ?? (gut ? zeitVon(f) : '16:00')), gh = neu('a', 'Fertiges Video ansehen'); gh.href = `https://github.com/${REPO}/blob/${encodeURIComponent(p.sha)}/northloom/longform/${p.id}/${p.id}.mp4`; gh.target = '_blank'; gh.rel = 'noopener';
    datum.oninput = () => { e.datum = datum.value; }; zeit.oninput = () => { e.zeit = zeit.value; };
    const b = ctx.berichte()[p.id], sperre = !ctx.mcp() || !ctx.db() ? 'Hier nicht verfügbar' : !ctx.gelesen('uploads') ? 'Der Stand der Uploads ist noch nicht gelesen.' : b && urteil(b).zustand === 'fehler' ? 'Der Prüfer hat Fehler gefunden. Bitte zuerst beheben.' : b?.alt ? 'Das neue Video ist noch nicht geprüft.' : verbraucht(ctx.alleUploads(), ctx.videos()) ? VOLL : '';
    const los = knopf('Hochladen und planen', async () => {
      const iso = zuerich(datum.value, zeit.value), t = pruefeTermin(iso, { privacy_status: 'private' }); if (!t.ok) { m.textContent = t.grund; return; } const x = andere.find(q => !q.gestrichen && q.datum === datum.value); if (x) { m.textContent = `An diesem Tag erscheint ${x.label}. Bitte einen freien Tag wählen.`; return; } if (!/^[0-9a-f]{40}$/.test(p.sha || '')) { m.textContent = 'Das fertige Video ist nicht eindeutig benannt. Bitte beim Cutter neu erstellen.'; return; }
      los.disabled = true; let d; try { d = await ctx.pakete.hole(p.id); } catch { d = null; } if (!d?.youtube) { m.textContent = 'Titel und Beschreibung fehlen im Paket.'; los.disabled = false; return; }
      const y = d.youtube, falsch = pruefeTexte({ titel: y.title || '', beschreibung: y.description || '', tags: y.tags || [] }); if (falsch.length) { m.textContent = falsch.join(' '); los.disabled = false; return; }
      if (!await ctx.frage({ titel: 'Auf YouTube hochladen?', text: `«${d.youtube.title}»\nErscheint am ${datum.value.split('-').reverse().join('.')} um ${zeit.value}. Bis dahin bleibt es privat.`, ja: 'Hochladen' })) { los.disabled = false; return; }
      const nochmals = pruefeTermin(iso, { privacy_status: 'private' }); if (!nochmals.ok || verbraucht(ctx.alleUploads(), ctx.videos())) { m.textContent = nochmals.grund || VOLL; los.disabled = false; return; }   // der Dialog kann lange offen gewesen sein
      const stand = { zustand: 'gesendet', titel: y.title.trim(), sha: p.sha, publish_at: iso, zeit: new Date().toISOString() }, basis = `https://raw.githubusercontent.com/${REPO}/${p.sha}/northloom/longform/${p.id}/`;
      const r = await reserviere(ctx.db(), `uploads/${p.id}`, stand); if (!r.ok) { m.textContent = `Nicht gesendet: ${r.grund}`; los.disabled = false; return; }
      const fest = d => abschluss(ctx.db(), `uploads/${p.id}`, r.nr, d), ruf = async (n, a) => { const r = (await ctx.mcp().callTool(W, n, { account: KONTO, ...a }, { cache: false })).payload; const f1 = antwortFehler(r); if (f1) throw new Error(f1); return r; };
      let id = ''; try { id = videoId(await ruf('youtube_upload_video', { video_url: `${basis}${p.id}.mp4`, ...d.youtube, category_id: '27', made_for_kids: false, privacy_status: 'private', publish_at: iso })); if (!id) throw new Error('Antwort ohne Video-Kennung'); }
      catch (e) { const voll = tageslimit(e), klar = voll || ctx.sicherNichts(e); await fest(klar ? { zustand: 'frei', ...(voll && { voll: stand.zeit }) } : { ...stand, zustand: 'unklar', grund: String(e?.message || e).slice(0, 200) }); if (klar) ctx.meldung(`Nicht hochgeladen. ${voll ? VOLL : ctx.fehlertext(e, W)}`); return ctx.neu(); }
      const fehlt = []; let da = await fest({ ...stand, zustand: 'da', video_id: id }); ctx.db().doc(`videos/${id}`).set({ publish_at: iso, folge: p.id, gesetzt: new Date().toISOString() }).catch(() => {});
      try { await ruf('youtube_update_video_thumbnail', { video_id: id, image_url: `${basis}thumb.jpg` }); } catch { fehlt.push('Thumbnail'); } try { await ruf('youtube_add_video_to_playlist', { playlist_id: PLAYLIST, video_id: id }); } catch { fehlt.push('Playlist'); }
      if (fehlt.length || !da) da = await fest({ ...stand, zustand: 'da', video_id: id, ...(fehlt.length && { fehlt }) }) || da; ctx.meldung(!da ? `Hochgeladen, aber das Büro konnte es sich nicht merken. Nicht nochmals senden. Trage später diesen Link ein: https://youtu.be/${id}` : fehlt.length ? `Hochgeladen. Nicht bestätigt: ${fehlt.join(' und ')}. Bitte in YouTube Studio prüfen.` : 'Hochgeladen und geplant.'); ctx.neu();
    }, { haupt: true, warum: sperre });
    box.append(gh, reihe(feld('Datum', datum), feld('Uhrzeit (Zürich)', zeit)), m, reihe(los), ...(sperre ? [neu('p', sperre, 'leise')] : [])); return box;
  }).filter(Boolean)];
}
