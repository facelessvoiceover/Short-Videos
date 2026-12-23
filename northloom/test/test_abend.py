"""Abendmeldung offline: python3 northloom/test/test_abend.py  (rechnet nur, kein Netz)"""
import datetime as dt, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
from zoneinfo import ZoneInfo

HIER = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HIER))
import abend

TZ = ZoneInfo("Europe/Zurich")
DI, SO = dt.datetime(2026, 12, 29, 18, 8, tzinfo=TZ), dt.datetime(2026, 12, 27, 18, 8, tzinfo=TZ)
LEER = {k: [] for k in abend.SAMMLUNGEN}
PLAN = [{"id": f"J1F{n:02d}", "label": f"Folge {n}", "datum": d, "video": v} for n, d, v in ((5, "2026-12-23", "AAAAAAAAAAA"), (6, "2026-12-26", ""), (7, "2026-12-27", ""), (8, "2026-12-30", ""), (9, "2027-01-02", ""), (10, "2027-01-03", ""), (11, "2027-01-06", ""))]
best = lambda name, wann, betrag="23.90", status="PAID", **x: {"name": name, "createdAt": wann, "displayFinancialStatus": status, "cancelledAt": None, "currentTotalPriceSet": {"shopMoney": {"amount": betrag}}, **x}
ALT = best("#1001", "2026-12-14T10:00:00Z", "12.00", "REFUNDED")


def melde(jetzt=DI, db=None, shop=(ALT,), stand=None, **x):
    d = {**LEER, **(db or {}), "meldungen": [{"id": "stand", **(stand or {"tag": "2026-12-28", "bestellt_bis": "2026-12-27T00:00:00Z", "gemeldet": {}})}]}
    return abend.meldung(db=d, shop=None if shop is None else list(shop), plan=PLAN, jetzt=jetzt, **x)


class Abend(unittest.TestCase):
    def test_nichts_neues(self):
        r = melde(); self.assertEqual(r["text"], ""); self.assertEqual(r["stand"]["tag"], "2026-12-29")

    def test_bestellungen_ohne_kundendaten(self):
        neu = [best("#1002", "2026-12-29T09:00:00Z", kunde="Eva Muster"), best("#1003", "2026-12-29T10:00:00Z"), best("#1004", "2026-12-29T11:00:00Z", status="VOIDED"), best("#1005", "2026-12-29T11:30:00Z", cancelledAt="2026-12-29T12:00:00Z")]
        r = melde(shop=[ALT, *neu]); self.assertEqual(r["text"], "2 neue Bestellungen, 47.80 Franken. Bitte in DSers bestellen."); self.assertNotIn("Eva", json.dumps(r))
        morgen = melde(DI + dt.timedelta(days=1), shop=[ALT, *neu], stand=r["stand"]); self.assertEqual(morgen["text"], "")
        self.assertIn("1 neue Bestellung, 23.90", melde(shop=neu[:1])["text"])

    def test_erster_lauf_meldet_keine_alten_bestellungen(self):
        r = abend.meldung(db={**LEER, "meldungen": []}, shop=[ALT, best("#1000", "2026-12-20T10:00:00Z")], plan=PLAN, jetzt=DI); self.assertEqual(r["text"], "")

    def test_wartet_und_wiederholt_nach_drei_tagen(self):
        db = {"pakete": [{"id": "J1F08", "stand": "bilder", "asset": "a", "zeit": "2026-12-29T10:00:00Z"}]}
        r = melde(db=db); self.assertEqual(r["text"], "Wartet auf dich: Folge 8, Bilder und Stimme ansehen.")
        for tage, da in ((1, False), (2, False), (3, True)): self.assertEqual(bool(melde(DI + dt.timedelta(days=tage), db=db, stand=r["stand"])["text"]), da, tage)
        self.assertEqual(melde(db={**db, "weiter": [{"id": "J1F08", "asset": "a"}]})["text"], "")
        weg = melde(DI + dt.timedelta(days=1), stand=r["stand"]); self.assertEqual(weg["stand"]["gemeldet"], {})       # erledigt: vergessen

    def test_freigabe_unklar_abgelehnt(self):
        ev = [{"folge": "J1F05", "schritt": "upload", "zustand": "wartet", "zeit": "2026-12-23T12:00:00Z"}]
        self.assertIn("Folge 5 freigeben", melde(db={"events": ev})["text"]); self.assertEqual(melde(db={"events": ev, "videos": [{"id": "AAAAAAAAAAA", "publish_at": "2026-12-30T15:00:00Z"}]})["text"], "")
        db = {"kaeufe": [{"id": "k", "folge": "J1F08", "zustand": "unklar", "zeit": "2026-12-29T08:00:00Z"}], "uploads": [{"id": "J1F05-short", "zustand": "gesendet", "zeit": "2026-12-29T17:00:00Z"}], "auftraege": [{"id": "n", "zeit": "2026-12-29T08:00:00Z"}], "ergebnisse": [{"id": "n", "ok": False}]}
        t = melde(db=db)["text"]; self.assertIn("Folge 8, Kauf unklar", t); self.assertIn("1 weitere", t.replace("Auftrag abgelehnt", "1 weitere")); self.assertNotIn("Short", t)                      # 8 Minuten alt: noch kein Fall
        self.assertIn("Short zu Folge 5, Upload unklar", melde(DI + dt.timedelta(hours=2), db={"uploads": db["uploads"]})["text"])

    def test_nie_ueber_200_zeichen(self):
        db = {"pakete": [{"id": f"J1F{n:02d}", "stand": s, "asset": str(n)} for n, s in ((5, "skript"), (6, "bilder"), (7, "schnitt"), (8, "budget"), (9, "skript"), (10, "bilder"))]}
        for j in (DI, SO):
            r = melde(j, db=db, shop=[best("#1", "2026-12-28T09:00:00Z" if j is DI else "2026-12-27T09:00:00Z", "12345.90")], youtube=[], credits={"character_limit": 121237, "character_count": 35668}); self.assertLessEqual(len(r["text"]), 200); self.assertIn("weitere", r["text"]); self.assertIn("12345.90", r["text"]); self.assertEqual(len(r["stand"]["gemeldet"]), 6)

    def test_sonntag(self):
        yt = [{"date": "2026-12-18", "views": 99, "subscribers_gained": 9}, {"date": "2026-12-19", "views": 10, "subscribers_gained": 1, "subscribers_lost": 0}, {"date": "2026-12-25", "views": 4, "subscribers_gained": 1, "subscribers_lost": 1}]
        r = melde(SO, shop=[ALT, best("#2", "2026-12-22T10:00:00Z")], youtube=yt, credits={"character_limit": 121237, "character_count": 35668}, stand={"tag": "2026-12-26", "bestellt_bis": "2026-12-22T10:00:00Z", "gemeldet": {}})
        self.assertEqual(r["text"], "Woche: 14 Aufrufe und +1 Abo (19.12. bis 25.12.), 1 Bestellung für 23.90 Franken. Noch 85'569 Credits. Nächste Woche 3 Folgen.")

    def test_fehlende_quelle_steht_im_text(self):
        r = melde(shop=None); self.assertEqual(r["text"], "Nicht lesbar: Shop."); self.assertEqual(r["stand"]["bestellt_bis"], "2026-12-27T00:00:00Z"); self.assertEqual(melde(DI + dt.timedelta(days=1), shop=None, stand=r["stand"])["text"], "")
        t = melde(SO, shop=None, youtube=None, credits=None)["text"]; self.assertIn("Nicht lesbar: Shop, YouTube, Credits.", t); self.assertNotIn("0 Aufrufe", t); self.assertNotIn("0 Bestell", t)
        self.assertIn("Büro", melde(db={"pakete": None})["text"])

    def test_zweiter_lauf_am_selben_tag(self):
        r = melde(shop=[best("#9", "2026-12-29T09:00:00Z")], stand={"tag": "2026-12-29", "bestellt_bis": "2026-12-27T00:00:00Z", "gemeldet": {}}); self.assertEqual(r["text"], "")

    def test_kommando_liest_rohe_antworten(self):
        with tempfile.TemporaryDirectory() as t:
            o = Path(t) / "d"; o.mkdir()
            for k in abend.SAMMLUNGEN: (o / f"{k}.json").write_text(json.dumps({"docs": [], "next": None}))
            (o / "pakete.json").write_text(json.dumps({"docs": [{"id": "J1F08", "data": {"stand": "skript", "asset": "x"}, "version": "1"}]}))
            (o / "shop.json").write_text(json.dumps({"data": {"orders": {"nodes": [best("#7", "2026-12-29T09:00:00Z")]}}})); lf = Path(t) / "northloom/longform"; lf.mkdir(parents=True)
            (lf / "plan_year1.json").write_text(json.dumps([[8, "2026-12-30", "Mi", "Regulär", "T", "S", "B", 6100, "geplant"]]))
            env = {**os.environ, "NL_ROOT": t, "NL_JETZT": "2026-12-29T18:08"}; r = subprocess.run([sys.executable, HIER / "nl.py", "abend", o], capture_output=True, text=True, env=env); self.assertEqual(r.returncode, 0, r.stdout + r.stderr); a = json.loads(r.stdout)
            self.assertEqual(a["push"], "Wartet auf dich: Folge 8, Skript ansehen. 1 neue Bestellung, 23.90 Franken. Bitte in DSers bestellen."); self.assertEqual(a["danach"]["args"]["doc_id"], "stand"); self.assertEqual(a["danach"]["args"]["data"]["bestellt_bis"], "2026-12-29T09:00:00Z")
            # So antwortet die Büro-Datenbank wirklich: Kopfzeile, dann ein Dokument pro Zeile in einem Rahmen
            zl = lambda n: "\n".join([json.dumps({"notice": "x", "count": 2, "nextCursor": ""}), "<untrusted-document-1>", *(json.dumps({"data": {"stand": "bilder", "asset": str(i)}, "id": f"J1F{i:02d}", "version": 1}) for i in range(8, 8 + n)), "</untrusted-document-1>", "IMPORTANT: text"])
            (o / "pakete.json").write_text(zl(2)); self.assertEqual([d["id"] for d in abend.lies(o)["db"]["pakete"]], ["J1F08", "J1F09"]); (o / "pakete.json").write_text(zl(1)); self.assertIsNone(abend.lies(o)["db"]["pakete"])
            (o / "pakete.json").unlink(); (o / "pakete").mkdir(); self.assertEqual(abend.lies(o)["db"]["pakete"], []); (o / "pakete/J1F08.json").write_text('{"stand": "bilder", "asset": "x"}'); self.assertEqual(abend.lies(o)["db"]["pakete"], [{"stand": "bilder", "asset": "x", "id": "J1F08"}])
            (o / "shop.json").write_text("Fehler: nicht verbunden"); r = subprocess.run([sys.executable, HIER / "nl.py", "abend", o], capture_output=True, text=True, env=env); self.assertIn("Nicht lesbar: Shop", json.loads(r.stdout)["push"])


    def test_mehrere_seiten(self):
        with tempfile.TemporaryDirectory() as t:
            o = Path(t); seite = lambda c, i: "\n".join([json.dumps({"notice": "x", "count": 1, "nextCursor": c}), json.dumps({"id": i, "data": {"stand": "skript"}})])
            (o / "pakete.json").write_text(seite("abc", "A")); self.assertIsNone(abend.lies(o)["db"]["pakete"])       # zweite Seite fehlt
            (o / "pakete-2.json").write_text(seite("", "B")); self.assertEqual([d["id"] for d in abend.lies(o)["db"]["pakete"]], ["A", "B"])
            (o / "pakete.json").write_text(json.dumps([{"type": "text", "text": seite("abc", "A")}])); (o / "pakete-2.json").unlink(); self.assertIsNone(abend.lies(o)["db"]["pakete"])       # verpackt, Anführungszeichen maskiert
            (o / "pakete.json").write_text(json.dumps([{"type": "text", "text": seite("", "A")}])); self.assertEqual(len(abend.lies(o)["db"]["pakete"]), 1); (o / "pakete.json").write_text(seite("abc", "A"))
            (o / "pakete-2.json").write_text("Fehler"); self.assertIsNone(abend.lies(o)["db"]["pakete"])

    def test_kein_fehlalarm_waehrend_ein_lauf_arbeitet(self):
        p = [{**PLAN[1], "verpasst": True}]; e = lambda z: {**LEER, "events": [{"id": "a", "folge": "J1F06", "schritt": "studio", "zustand": "arbeitet", "zeit": z}]}
        t = lambda db, tag=26: [x for x in abend.offenes(db, p, dt.datetime(2026, 12, tag, 18, 8, tzinfo=TZ)) if x[0].startswith("verpasst")]
        self.assertEqual((len(t(LEER)), len(t(e("2026-12-26T16:30:00Z"))), len(t(e("2026-12-26T09:00:00Z")))), (1, 0, 1)); self.assertEqual(abend.zeit("2026-12-26T09:00:00").utcoffset(), dt.timedelta(0))


unittest.main()
