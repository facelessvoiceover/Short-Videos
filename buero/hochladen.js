// Fertig geschnittene Folge auf YouTube laden: genau ein Aufruf pro Folge, danach Thumbnail, Playlist und Planeintrag.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
import { zeitVon, freierTag } from './plan.js';
import { reserviere, antwortFehler, ausLink } from './sperre.js';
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

/** Sperre nach unklarer Antwort lösen: das Video ist da (Link oder gefundener Titel) oder es fehlt wirklich. was: «Das Video» oder «Der Short». */
export function klaere(ctx, id, u, was) {
  const alt = Date.now() - Date.parse(u.zeit) < 6e5 ? 'Zuerst zehn Minuten warten' : '', st = neu('a', 'YouTube Studio öffnen', 'knopf'), m = neu('p', '', 'rot'); st.href = 'https://studio.youtube.com'; st.target = '_blank'; st.rel = 'noopener'; m.setAttribute('role', 'status');
  const da = u.titel && ctx.videos()?.find(v => v.video_title?.trim() === u.titel), link = eingabe('text', da ? `https://youtu.be/${da.video}` : '', { placeholder: 'https://youtu.be/…' });
  const setze = d => ctx.db().doc(`uploads/${id}`).set(d).catch(() => { m.textContent = 'Nicht gespeichert. Bitte nochmals.'; });
  return [neu('p', u.zustand === 'gesendet' ? 'Wird hochgeladen, oder die Antwort fehlt. Es wird nicht nochmals gesendet.' : `Unklar, ob ${was[0].toLowerCase()}${was.slice(1)} hochgeladen ist. Zuerst in YouTube Studio nachsehen.`, 'rot'), ...(da ? [neu('p', 'Auf YouTube gibt es ein Video mit genau diesem Titel. Der Link steht schon da.')] : []), reihe(st), feld('Link des Videos', link), m, reihe(
    knopf(`${was} ist da`, async () => { const v = ausLink(link.value); if (!v) { m.textContent = 'Bitte den Link aus YouTube einfügen.'; return; } const { grund, ...w } = u; await setze({ ...w, zustand: 'da', video_id: v }); if (u.publish_at) ctx.db().doc(`videos/${v}`).set({ publish_at: u.publish_at, folge: id, gesetzt: new Date().toISOString() }).catch(() => {}); }, { warum: alt }),
    knopf('Fehlt, Sperre aufheben', async () => { if (await ctx.frage({ titel: 'Sperre aufheben?', text: `Nur wenn ${was[0].toLowerCase()}${was.slice(1)} in YouTube Studio wirklich fehlt. Sonst gibt es zwei.`, ja: 'Aufheben' })) setze({ zustand: 'frei' }); }, { warum: alt }))];
}
const entwurf = {};                                          // gewähltes Datum pro Folge, überlebt jedes Neuzeichnen
/** ctx: gelesen(name), berichte(), mcp(), db(), pakete, plan(), uploads() (ohne freie), alleUploads(), videos(), frage(), sendeStill(inhalt), warum(), fehlertext(), neu() */
export function bereit(ctx) {
  return ctx.pakete.liste().filter(p => p.stand === 'schnitt').map(p => {
    const box = neu('div', null, 'kasten'), u = ctx.uploads()[p.id], f = ctx.plan().find(x => x.id === p.id), m = neu('p', '', 'rot'); m.setAttribute('role', 'status'); box.append(neu('h3', `${f?.label || p.id} ist bereit zum Hochladen`));
    if (u) {
      if (u.video_id && !u.eingetragen) { const w = ctx.warum(); box.append(neu('p', 'Ist auf YouTube. Der Folgenplan muss es noch erfahren.'), reihe(knopf('In den Plan eintragen', () => ctx.trage(p.id, u), { haupt: true, warum: w })), ...(w ? [neu('p', w, 'leise')] : [])); return box; }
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
      const doc = ctx.db().doc(`uploads/${p.id}`), stand = { zustand: 'gesendet', titel: y.title.trim(), sha: p.sha, publish_at: iso, zeit: new Date().toISOString() }, basis = `https://raw.githubusercontent.com/${REPO}/${p.sha}/northloom/longform/${p.id}/`;
      const r = await reserviere(ctx.db(), `uploads/${p.id}`, stand); if (!r.ok) { m.textContent = `Nicht gesendet: ${r.grund}`; los.disabled = false; return; }
      const ruf = async (n, a) => { const r = (await ctx.mcp().callTool(W, n, { account: KONTO, ...a }, { cache: false })).payload; const f1 = antwortFehler(r); if (f1) throw new Error(f1); return r; };
      let id = ''; try { id = videoId(await ruf('youtube_upload_video', { video_url: `${basis}${p.id}.mp4`, ...d.youtube, category_id: '27', made_for_kids: false, privacy_status: 'private', publish_at: iso })); if (!id) throw new Error('Antwort ohne Video-Kennung'); }
      catch (e) { const voll = tageslimit(e), klar = voll || ctx.sicherNichts(e); await doc.set(klar ? { zustand: 'frei', ...(voll && { voll: stand.zeit }) } : { ...stand, zustand: 'unklar', grund: String(e?.message || e).slice(0, 200) }).catch(() => {}); if (klar) ctx.meldung(`Nicht hochgeladen. ${voll ? VOLL : ctx.fehlertext(e, W)}`); return ctx.neu(); }
      const fehlt = []; await doc.set({ ...stand, zustand: 'da', video_id: id }).catch(() => {}); ctx.db().doc(`videos/${id}`).set({ publish_at: iso, folge: p.id, gesetzt: new Date().toISOString() }).catch(() => {});
      try { await ruf('youtube_update_video_thumbnail', { video_id: id, image_url: `${basis}thumb.jpg` }); } catch { fehlt.push('Thumbnail'); } try { await ruf('youtube_add_video_to_playlist', { playlist_id: PLAYLIST, video_id: id }); } catch { fehlt.push('Playlist'); }
      await doc.set({ ...stand, zustand: 'da', video_id: id, ...(fehlt.length && { fehlt }) }).catch(() => {}); ctx.meldung(fehlt.length ? `Hochgeladen. Nicht bestätigt: ${fehlt.join(' und ')}. Bitte in YouTube Studio prüfen.` : 'Hochgeladen und geplant.'); ctx.neu();
    }, { haupt: true, warum: sperre });
    box.append(gh, reihe(feld('Datum', datum), feld('Uhrzeit (Zürich)', zeit)), m, reihe(los), ...(sperre ? [neu('p', sperre, 'leise')] : [])); return box;
  }).filter(Boolean);
}
