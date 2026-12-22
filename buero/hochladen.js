// Fertig geschnittene Folge auf YouTube laden: genau ein Aufruf pro Folge, danach Thumbnail, Playlist und Planeintrag.
import { neu, knopf, feld, eingabe, reihe } from './dom.js';
import { zuerich, pruefeTermin } from './termin.js';
import { zeitVon } from './plan.js';
import { tag, uhr } from './logik.js';

const W = 'Windsor.ai for Social Media', REPO = 'facelessvoiceover/Short-Videos', KONTO = '174106', PLAYLIST = 'PLRX3wy7r1Acc';
export const videoId = r => { const s = JSON.stringify(r ?? ''); return (s.match(/"video_?id"\s*:\s*"([\w-]{11})"/i) || s.match(/(?:watch\?v=|youtu\.be\/)([\w-]{11})/) || s.match(/"id"\s*:\s*"([\w-]{11})"/))?.[1] || ''; };

/** Tageslimit erreicht: Windsor hat sicher nichts hochgeladen. */
export const tageslimit = e => /daily youtube upload limit/i.test(String(e?.message || e));
/** YouTube-Uploads zählt Windsor von 9 bis 9 Uhr Zürich, einer pro Tag. */
export const fenster = t => tag(new Date(+new Date(t) - 9 * 36e5));
export const VOLL = 'Heute wurde schon ein Video hochgeladen, mehr erlaubt Windsor nicht. Morgen ab 9 Uhr geht es wieder.';
/** Ist der Upload von heute verbraucht? Private Videos tragen auf YouTube den Zeitpunkt des Uploads, so zählen auch Uploads ausserhalb des Büros. */
export function verbraucht(uploads, videos, jetzt = Date.now()) {
  const f = fenster(jetzt), da = t => !!t && fenster(t) === f;
  return Object.values(uploads).some(u => da(u.voll) || u.zustand !== 'frei' && da(u.zeit)) || (videos || []).some(v => v.privacy_status === 'private' && da(v.published_at));
}

/** ctx: mcp(), db(), pakete, plan(), uploads() (ohne freie), alleUploads(), videos(), frage(), sendeStill(inhalt), warum(), fehlertext(), neu() */
export function bereit(ctx) {
  return ctx.pakete.liste().filter(p => p.stand === 'schnitt').map(p => {
    const box = neu('div', null, 'kasten'), u = ctx.uploads()[p.id], f = ctx.plan().find(x => x.id === p.id), m = neu('p', '', 'rot'); m.setAttribute('role', 'status'); box.append(neu('h3', `${f?.label || p.id} ist bereit zum Hochladen`));
    if (u) {
      if (u.video_id && !u.eingetragen) { const w = ctx.warum(); box.append(neu('p', 'Ist auf YouTube. Der Folgenplan muss es noch erfahren.'), reihe(knopf('In den Plan eintragen', () => ctx.trage(p.id, u), { haupt: true, warum: w })), ...(w ? [neu('p', w, 'leise')] : [])); return box; }
      if (u.video_id) return null;
      const st = neu('a', 'YouTube Studio öffnen'); st.href = 'https://studio.youtube.com'; st.target = '_blank'; st.rel = 'noopener'; box.append(neu('p', u.zustand === 'gesendet' ? 'Wird hochgeladen, oder die Antwort fehlt. Es wird nicht nochmals gesendet.' : 'Unklar, ob das Video hochgeladen ist. Zuerst in YouTube Studio nachsehen.', 'rot'), st,
        reihe(knopf('Dort ist kein Video, Sperre aufheben', async () => { if (await ctx.frage({ titel: 'Sperre aufheben?', text: 'Nur wenn das Video in YouTube Studio wirklich fehlt. Sonst gibt es zwei.', ja: 'Aufheben' })) ctx.db().doc(`uploads/${p.id}`).set({ zustand: 'frei' }); }, { warum: Date.now() - Date.parse(u.zeit) < 6e5 ? 'Zuerst zehn Minuten warten' : '' }))); return box;
    }
    const da = f && zuerich(f.datum, zeitVon(f)), gut = da && pruefeTermin(da, { privacy_status: 'private' }).ok, datum = eingabe('date', gut ? f.datum : tag(Date.now() + 864e5)), zeit = eingabe('time', gut ? zeitVon(f) : '16:00'), gh = neu('a', 'Fertiges Video ansehen'); gh.href = `https://github.com/${REPO}/blob/${encodeURIComponent(p.sha)}/northloom/longform/${p.id}/${p.id}.mp4`; gh.target = '_blank'; gh.rel = 'noopener';
    const sperre = !ctx.mcp() || !ctx.db() ? 'Hier nicht verfügbar' : verbraucht(ctx.alleUploads(), ctx.videos()) ? VOLL : '';
    const los = knopf('Hochladen und planen', async () => {
      const iso = zuerich(datum.value, zeit.value), t = pruefeTermin(iso, { privacy_status: 'private' }); if (!t.ok) { m.textContent = t.grund; return; } if (!/^[0-9a-f]{40}$/.test(p.sha || '')) { m.textContent = 'Das fertige Video ist nicht eindeutig benannt. Bitte beim Cutter neu erstellen.'; return; }
      los.disabled = true; let d; try { d = await ctx.pakete.hole(p.id); } catch { d = null; } if (!d?.youtube) { m.textContent = 'Titel und Beschreibung fehlen im Paket.'; los.disabled = false; return; }
      if (!await ctx.frage({ titel: 'Auf YouTube hochladen?', text: `«${d.youtube.title}»\nErscheint am ${datum.value.split('-').reverse().join('.')} um ${zeit.value}. Bis dahin bleibt es privat.`, ja: 'Hochladen' })) { los.disabled = false; return; }
      const doc = ctx.db().doc(`uploads/${p.id}`), stand = { zustand: 'gesendet', sha: p.sha, publish_at: iso, zeit: new Date().toISOString() }, basis = `https://raw.githubusercontent.com/${REPO}/${p.sha}/northloom/longform/${p.id}/`;
      try { await doc.set(stand); } catch { m.textContent = 'Nicht gesendet: Das Büro konnte den Upload nicht vormerken.'; los.disabled = false; return; }
      const ruf = async (n, a) => { const r = (await ctx.mcp().callTool(W, n, { account: KONTO, ...a }, { cache: false })).payload; if (r?.error || r?.success === false) throw new Error(String(r.error || r.message)); return r; };
      let id = ''; try { id = videoId(await ruf('youtube_upload_video', { video_url: `${basis}${p.id}.mp4`, ...d.youtube, category_id: '27', made_for_kids: false, privacy_status: 'private', publish_at: iso })); if (!id) throw new Error('Antwort ohne Video-Kennung'); }
      catch (e) { const voll = tageslimit(e), klar = voll || ctx.sicherNichts(e); await doc.set(klar ? { zustand: 'frei', ...(voll && { voll: stand.zeit }) } : { ...stand, zustand: 'unklar', grund: String(e?.message || e).slice(0, 200) }).catch(() => {}); if (klar) ctx.meldung(`Nicht hochgeladen. ${voll ? VOLL : ctx.fehlertext(e, W)}`); return ctx.neu(); }
      const fehlt = []; await doc.set({ ...stand, zustand: 'da', video_id: id }).catch(() => {}); ctx.db().doc(`videos/${id}`).set({ publish_at: iso, gesetzt: new Date().toISOString() }).catch(() => {});
      try { await ruf('youtube_update_video_thumbnail', { video_id: id, image_url: `${basis}thumb.jpg` }); } catch { fehlt.push('Thumbnail'); } try { await ruf('youtube_add_video_to_playlist', { playlist_id: PLAYLIST, video_id: id }); } catch { fehlt.push('Playlist'); }
      await doc.set({ ...stand, zustand: 'da', video_id: id, ...(fehlt.length && { fehlt }) }).catch(() => {}); ctx.meldung(fehlt.length ? `Hochgeladen. Nicht bestätigt: ${fehlt.join(' und ')}. Bitte in YouTube Studio prüfen.` : 'Hochgeladen und geplant.'); ctx.neu();
    }, { haupt: true, warum: sperre });
    box.append(gh, reihe(feld('Datum', datum), feld('Uhrzeit (Zürich)', zeit)), m, reihe(los), ...(sperre ? [neu('p', sperre, 'leise')] : [])); return box;
  }).filter(Boolean);
}
