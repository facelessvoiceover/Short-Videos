// Publisher: nächste Veröffentlichung, und geänderte Videos aus dem Cutter als neues Video hochladen. YouTube kann ein Video nicht austauschen.
import { neu, knopf, feld, eingabe, reihe, extern } from './dom.js';
import { videoId, tageslimit, fenster, verbraucht, klaere, VOLL } from './hochladen.js';
import { uploadSperre, ytTitel } from './shorts.js';
import { reserviere, abschluss, antwortFehler } from './sperre.js';
import { zuerich, pruefeTermin, pruefeTexte } from './termin.js';
import { produktion, zeitVon, plus } from './plan.js';
import { tag } from './logik.js';

const W = 'Windsor.ai for Social Media', REPO = 'facelessvoiceover/Short-Videos', KONTO = '174106', PLAYLIST = 'PLRX3wy7r1Acc';
const am = iso => new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
export const folgeAus = q => q.replace(/-short$/, '');
/** Kennung des Uploads: jede geänderte Fassung hat ihre eigene, das Original bleibt unter seiner. */
export const uploadId = (q, f) => `${q}-neu-${String(f.sha).slice(0, 8)}`;
/** Geänderte Videos, die noch nicht auf YouTube sind. Ein geänderter Short, dessen Original nie hochgeladen wurde, gehört zum Shorts-Macher. */
export const wartende = (filme, uploads) => Object.entries(filme).filter(([q, f]) => /^[0-9a-f]{40}$/.test(f.sha || '') && !Object.values(uploads).some(u => u.sha === f.sha && u.zustand !== 'frei' && u.video_id));
/** Wann ist der nächste Upload frei? { wann: Datum oder 'jetzt', fuer: Folge, der dieser Upload gehört } */
export function naechsterUpload(plan, uploads, videos, jetzt = Date.now()) {
  let d = fenster(jetzt), frei = !verbraucht(uploads, videos, jetzt) && !plan.some(p => !p.gestrichen && produktion(p) === d), erst = null; for (let i = 0; i < 60; i++, d = plus(d, 1), frei = true) { const x = plan.find(p => !p.gestrichen && !p.video && produktion(p) === d); if (x && !erst) erst = { label: x.label, tag: d }; if (frei && !x) return { wann: i ? d : 'jetzt', folge: erst }; } return { wann: '', folge: erst };
}
/** termine: [{ iso, name }] schon geplanter Videos */
export function naechste(ctx, termine) {
  const box = neu('div', null, 'kasten'), jetzt = Date.now(), plan = ctx.plan(), t = termine.filter(x => Date.parse(x.iso) > jetzt).sort((a, b) => Date.parse(a.iso) - Date.parse(b.iso))[0], f = plan.find(p => !p.gestrichen && !p.video && Date.parse(zuerich(p.datum, zeitVon(p)) || 0) > jetzt), u = naechsterUpload(plan, ctx.uploads(), ctx.videos(), jetzt), ul = neu('ul', null, 'zahlen'), sperre = u.wann === 'jetzt' && uploadSperre(plan, ctx.uploads(), jetzt, ctx.videos(), ctx.pakete.liste());
  const zeile = (a, b, c) => { const li = neu('li'); li.append(neu('strong', a), neu('span', b), ...(c ? [neu('span', c, 'leise')] : [])); ul.append(li); };
  zeile('Nächste Veröffentlichung', t ? `${am(t.iso)}: ${t.name}` : f ? `${am(zuerich(f.datum, zeitVon(f)))}: ${f.label}, ${f.titel}` : 'Keine geplant', t ? 'Liegt fertig auf YouTube.' : f ? 'Laut Plan, das Video entsteht noch.' : '');
  zeile('Nächster Upload möglich', sperre ? sperre : u.wann === 'jetzt' ? 'Jetzt' : u.wann ? `${am(zuerich(u.wann, '09:00'))}` : 'Kein freier Tag', `Erlaubt ist ein Upload pro Tag.${u.folge ? ` Der Upload am ${u.folge.tag.split('-').reverse().slice(0, 2).map(Number).join('.')}. gehört ${u.folge.label}.` : ''}`);
  box.append(neu('h3', 'Als Nächstes'), ul); return box;
}
const entwurf = {};
/** ctx: gemeinsam plus uploads() (alle), videos(), filme(), shorts(), ablage, meldung(t), neuZeichnen() */
export function geaenderte(ctx) {
  return wartende(ctx.filme(), ctx.uploads()).filter(([q]) => !q.endsWith('-short') || ctx.uploads()[q]?.video_id).map(([q, f]) => {
    const box = neu('div', null, 'kasten'), id = uploadId(q, f), u = ctx.uploads()[id], fo = ctx.plan().find(x => x.id === folgeAus(q)), kurz = q.endsWith('-short'), m = neu('p', '', 'rot'), altId = kurz ? ctx.uploads()[q]?.video_id : fo?.video || ctx.uploads()[q]?.video_id, alt = ctx.videos()?.find(v => v.video === altId) || (!kurz && fo && ctx.videos()?.find(v => (v.video_title || '').trim().endsWith(`, ${fo.label}`))); m.setAttribute('role', 'status');
    box.append(neu('h3', `Geändert im Cutter: ${kurz ? 'Short, ' : ''}${fo ? `${fo.label}: ${fo.titel}` : q}`));
    if (u && u.zustand !== 'frei') { box.append(...klaere(ctx, id, u, 'Das Video')); return box; }
    const v = neu('video', null, kurz ? 'hoch' : 'cbild'); Object.assign(v, { controls: true, playsInline: true, preload: 'none' }); v.setAttribute('aria-label', 'Vorschau'); ctx.ablage.datei(f.asset).then(x => { v.src = x; }).catch(() => v.replaceWith(neu('p', 'Vorschau nicht lesbar.', 'rot')));
    const e = (entwurf[id] ||= {}), basis = `https://raw.githubusercontent.com/${REPO}/${f.sha}/northloom/longform/${folgeAus(q)}/`; if (ctx.videos()) { e.titel ??= alt ? (alt.video_title.includes(', Folge') ? `${alt.video_title}, neue Fassung` : alt.video_title).slice(0, 100) : fo ? kurz ? ytTitel({ titel: fo.titel }) : fo.titel : ''; e.text ??= alt?.video_description || (ctx.videos() ? 'northloom-ch.com' : undefined); e.tags ??= alt?.video_tags; }
    const morgen = tag(jetztPlus(864e5)); e.datum ??= frei(ctx, morgen); e.zeit ??= kurz ? '18:00' : '16:00';
    const ti = eingabe('text', e.titel || '', { maxLength: 100 }), te = eingabe('textarea', e.text || '', { rows: 6 }), d = eingabe('date', e.datum), h = eingabe('time', e.zeit); for (const [k, x] of [['titel', ti], ['text', te], ['datum', d], ['zeit', h]]) x.oninput = () => { e[k] = x.value; };
    const w = !ctx.mcp() || !ctx.db() ? 'Hier nicht verfügbar' : !ctx.gelesen('uploads') ? 'Der Stand der Uploads ist noch nicht gelesen.' : !ctx.videos() ? 'Die Videos auf YouTube sind noch nicht gelesen.' : e.sendet ? 'Wird gesendet …' : uploadSperre(ctx.plan(), ctx.uploads(), Date.now(), ctx.videos(), ctx.pakete.liste());
    const los = knopf('Hochladen und planen', async () => {
      const iso = zuerich(d.value, h.value), tags = String(e.tags || 'Bibel,Bibel erklärt,christlich').split(',').map(x => x.trim()).filter(Boolean), pr = () => { const p = pruefeTermin(iso, { privacy_status: 'private' }); return p.ok ? '' : p.grund; }, fehler = pruefeTexte({ titel: ti.value, beschreibung: te.value, tags }); if (pr()) fehler.push(pr()); const x = ctx.plan().find(p => !p.gestrichen && p.datum === d.value); if (x) fehler.push(`An diesem Tag erscheint ${x.label}. Bitte einen freien Tag wählen.`); if (fehler.length) { m.textContent = fehler.join(' '); return; }
      if (!await ctx.frage({ titel: 'Als neues Video hochladen?', text: `«${ti.value.trim()}»\nErscheint am ${d.value.split('-').reverse().join('.')} um ${h.value}. Es bekommt einen eigenen Link und beginnt bei 0 Aufrufen. Das alte Video bleibt, bis du es auf privat stellst.`, ja: 'Hochladen' }) || e.sendet) return;
      const sperre = pr() || uploadSperre(ctx.plan(), ctx.uploads(), Date.now(), ctx.videos(), ctx.pakete.liste()); if (sperre) { m.textContent = sperre; return; } e.sendet = true; los.disabled = true;
      const stand = { zustand: 'gesendet', titel: ti.value.trim(), sha: f.sha, publish_at: iso, zeit: new Date().toISOString() }, r = await reserviere(ctx.db(), `uploads/${id}`, stand); if (!r.ok) { e.sendet = false; m.textContent = `Nicht gesendet: ${r.grund}`; return; }
      const fest = x2 => abschluss(ctx.db(), `uploads/${id}`, r.nr, x2), ruf = async (n, a) => { const y = (await ctx.mcp().callTool(W, n, { account: KONTO, ...a }, { cache: false })).payload, f1 = antwortFehler(y); if (f1) throw new Error(f1); return y; }, offen = [];
      try {
        const v2 = videoId(await ruf('youtube_upload_video', { video_url: `${basis}${f.datei}`, title: ti.value.trim(), description: te.value.trim(), tags, category_id: '27', made_for_kids: false, privacy_status: 'private', publish_at: iso })); if (!v2) throw new Error('Antwort ohne Video-Kennung');
        const ok = await fest({ ...stand, zustand: 'da', video_id: v2 }); ctx.db().doc(`videos/${v2}`).set({ publish_at: iso, folge: id, gesetzt: new Date().toISOString() }).catch(() => {});
        if (!kurz) { try { await ruf('youtube_update_video_thumbnail', { video_id: v2, image_url: `${basis}thumb.jpg` }); } catch { offen.push('Thumbnail'); } try { await ruf('youtube_add_video_to_playlist', { playlist_id: PLAYLIST, video_id: v2 }); } catch { offen.push('Playlist'); } }
        ctx.meldung(ok ? `Neue Fassung hochgeladen und geplant.${offen.length ? ` Nicht bestätigt: ${offen.join(' und ')}. Bitte in YouTube Studio prüfen.` : ''}` : `Hochgeladen, aber das Büro konnte es sich nicht merken. Nicht nochmals senden: https://youtu.be/${v2}`);
      } catch (x3) { const voll = tageslimit(x3), klar = voll || ctx.sicherNichts(x3); await fest(klar ? { zustand: 'frei', ...(voll && { voll: stand.zeit }) } : { ...stand, zustand: 'unklar', grund: String(x3?.message || x3).slice(0, 200) }); ctx.meldung(klar ? `Nicht hochgeladen. ${voll ? VOLL : ctx.fehlertext(x3, W)}` : 'Unklar, ob das Video angekommen ist.'); } finally { e.sendet = false; ctx.neuZeichnen(); }
    }, { haupt: true, warum: w });
    box.append(v, feld('Titel', ti), feld('Beschreibung', te), reihe(feld('Datum', d), feld('Uhrzeit (Zürich)', h)), m, reihe(los, extern('Herunterladen', `https://github.com/${REPO}/raw/${f.sha}/northloom/longform/${folgeAus(q)}/${encodeURIComponent(f.datei)}`), knopf('Weiter schneiden', () => ctx.schneide(q))), ...(w ? [neu('p', w, 'leise')] : [])); return box;
  });
}
const jetztPlus = ms => new Date(Date.now() + ms);
/** Erster Tag ohne Folge und ohne anderes schon geplantes Video. */
function frei(ctx, ab) { const belegt = new Set([...ctx.plan().filter(p => !p.gestrichen).map(p => p.datum), ...Object.values(ctx.uploads()).filter(u => u.publish_at && u.zustand !== 'frei').map(u => tag(new Date(u.publish_at)))]); let d = ab; while (belegt.has(d)) d = plus(d, 1); return d; }
