"""Ganzer Folgenlauf offline: python3 northloom/test/test_nl.py  (0 Credits; bible/episode2/make_thumb/gh sind Attrappen)"""
import json, os, shutil, stat, subprocess, sys, tempfile, unittest
from pathlib import Path

NL = Path(__file__).resolve().parent.parent / "nl.py"
VERSE = ["Und Gott der HERR sprach: Es ist nicht gut, daß der Mensch allein sei; ich will ihm eine Gehilfin machen, die um ihn sei.",
         "Und Gott der HERR baute ein Weib aus der Rippe, die er von dem Menschen nahm, und brachte sie zu ihm."]
FF = "ffmpeg -y -v error "


def sh(c, cwd=None):
    subprocess.run(c, shell=True, check=True, cwd=cwd, capture_output=True)


class Lauf(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        t = Path(self.tmp.name)
        self.r, self.o = t / "repo", t / "repo/northloom/longform/J1F05"
        self.o.mkdir(parents=True)
        (self.o / "a").mkdir(); (self.o / "i").mkdir()
        lf = self.r / "northloom/longform"
        (lf / "J1F04").mkdir()
        (lf / "J1F04/youtube.txt").write_text("TITEL:\nAlt\n\nBESCHREIBUNG:\nText\nNächste Folge: Adam und Eva (1. Mose 2,18–25).\n\nShop\n")
        (self.r / "northloom/bible").mkdir()
        (self.r / "northloom/bible/bible.py").write_text("print(" + repr("\n".join(f"1 Mose 2,{18+i}  {v}" for i, v in enumerate(VERSE))) + ")")
        (lf / "episode2.py").write_text(f'''import sys,os,json
e=json.load(open(sys.argv[1]))
if len(sys.argv)>2:
    for n in sys.argv[2].split(","): os.system("{FF}-f lavfi -i color=red:s=1920x1080 -frames:v 1 prev_"+n+".jpg")
else:
    os.system("{FF}-f lavfi -i color=blue:s=1920x1080:r=5 -f lavfi -i sine=300 -af volume=0.5 -t "+os.environ["DAUER"]+" -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac "+e["out"])
''')
        (lf / "make_thumb.py").write_text(f'import os,sys\nos.system("{FF}-i "+sys.argv[1]+" -frames:v 1 "+sys.argv[2])')
        z = lambda n, d, s, typ="Regulär", c=5700: [n, d, "Mi", typ, "Adam und Eva" if n == 5 else f"T{n}", "1. Mose 2,18–25", "B", c, s]
        self.plan = lf / "plan_year1.json"
        self.plan.write_text(json.dumps([z(4, "2026-12-22", "veröffentlicht 2026-12-22 https://www.youtube.com/watch?v=AAAAAAAAAAA"),
            z(5, "2026-12-23", "geplant"), z(1, "2026-12-24", "geplant", "Spezial", 6100), z(6, "2027-01-20", "geplant")]))
        self.env = {**os.environ, "NL_ROOT": str(self.r), "NL_JETZT": "2026-12-23T10:47", "DAUER": "461", "PATH": f"{t}/bin:{os.environ['PATH']}"}
        (t / "bin").mkdir(); gh = t / "bin/gh"; gh.write_text("#!/bin/sh\necho kein echtes GitHub im Test >&2; exit 1"); gh.chmod(0o755)
        self.skript()

    def tearDown(self):
        self.tmp.cleanup()

    def skript(self, vers=VERSE[0], extra=""):
        s = {}
        for i in range(1, 9):
            v = vers if i == 1 else VERSE[1]
            s[f"{i:02d}"] = {"img": "A garden", "parts": [{"voice": "vers", "vo": f"[slowly, reverent] «{v.replace('ß', 'ss')}»"},
                             {"voice": "narr", "vo": "[gently, personal] " + "Wir sehen hier etwas Schönes heute. " * 14 + extra + (" Gebet. Amen." if i == 8 else "")}]}
        (self.o / "new_scenes.json").write_text(json.dumps(s, ensure_ascii=False))
        self.s = s

    def nl(self, *a, code=0, **env):
        r = subprocess.run([sys.executable, NL, *a], env={**self.env, **env}, capture_output=True, text=True)
        self.assertEqual(r.returncode, code, r.stdout + r.stderr)
        return r.stdout

    def test_englische_folge(self):
        m = {"sprache": "en", "titel_en": "Adam and Eve", "naechste_en": "The Fall", "stimmen": {"narr": "N1", "vers": "V1"}, "kurztext": "k", "kapitel": {"01": "a", "02": "b", "03": "c"}, "thumb_szene": "01"}
        (self.o / "meta.json").write_text(json.dumps(m))
        code = "import sys,json; sys.path.insert(0, sys.argv[1]); import nl; z=nl.zeile('J1F05'); sz=nl.szenen(nl.LONG/'J1F05'); m=nl.meta_von('J1F05'); print(json.dumps([nl.karten(z), nl.yt_text(z, m, sz, [9.0*i for i in range(1, 9)]), nl.thumb_args(z, 'X', True), [j[2] for j in nl.alle_jobs(sz, 'J1F05')][:2], nl.karten(nl.zeile('J1F06'))[0]['l1']]))"
        r = subprocess.run([sys.executable, "-c", code, str(NL.parent)], env=self.env, capture_output=True, text=True); self.assertEqual(r.returncode, 0, r.stderr)
        k, y, t, j, de = json.loads(r.stdout)
        self.assertEqual(k[0]["l3"], "Episode 5  ·  Genesis 2:18–25"); self.assertEqual(k[1]["l2"], "The Fall"); self.assertEqual(de, "Die Geschichte von Jesus")
        self.assertIn("Adam and Eve – Genesis 2:18–25 explained | The Story of Jesus, Episode 5", y); self.assertIn("Next episode: The Fall", y); self.assertIn("(in German): https", y); self.assertIn("Berean", y)
        self.assertEqual(t, ["Episode 5", "X", "Genesis 2:18–25 – simply explained", "mirror", "--serie=THE STORY OF JESUS"])
        self.assertEqual([x["voice_id"] for x in j], ["V1", "N1"]); self.assertIn("“", j[0]["prompt"]); self.assertNotIn("«", j[0]["prompt"])

    def test_plan_und_credits(self):
        h = json.loads(self.nl("heute"))
        self.assertEqual((h["folge"], h["mindest_credits"], h["naechste"][0], h["vorher"][0]), ("J1F05", 7000, "T1", "Folge 4"))
        self.assertEqual(json.loads(self.nl("heute", NL_JETZT="2026-12-24T10:47"))["folge"], "J1S01")
        self.assertIn("KEINE FOLGE", self.nl("heute", code=3, NL_JETZT="2026-12-25T10:47"))
        c = self.nl("credits", "121237", "35605", "1799910000")
        self.assertIn("85'632 Credits übrig = 8 Folgen", c); self.assertIn("2 Folgen (11'800 Credits)", c); self.assertIn("73'832", c)
        self.assertIn("Es fehlen 1'800 Credits (≈ 1 Folgen", self.nl("credits", "10000", "0", "1799910000"))

    def test_skript_sperrt_fehler(self):
        self.assertTrue(json.loads(self.nl("skript", "J1F05", "--rest", "85632"))["ok"])
        self.assertIn("zu wenig Credits", self.nl("skript", "J1F05", "--rest", "5000", code=1))
        self.skript(vers=VERSE[0].replace("Gehilfin", "Helferin"))
        self.assertIn("nicht wortgleich", self.nl("skript", "J1F05", "--rest", "85632", code=1))
        self.nl("auftrag", "J1F05", "--flow", "f", code=1)          # geändertes Skript darf nichts kosten
        self.skript(extra="Schau @shop. " + "Wort " * 200)
        out = self.nl("skript", "J1F05", "--rest", "85632", code=1)
        self.assertIn("@-Handle", out); self.assertIn("erlaubt sind 12", out)

    def test_kein_doppelkauf(self):
        k = lambda: json.loads(self.nl("skript", "J1F05", "--rest", "85632"))["credits_geschaetzt"]
        vorher = k()
        self.s["02"]["qualitaet"] = "high"
        (self.o / "new_scenes.json").write_text(json.dumps(self.s, ensure_ascii=False))
        self.assertEqual(k() - vorher, 127)
        z = self.nl("auftrag", "J1F05", "--flow", "f").splitlines(); self.assertIn("nl repo", z.pop()); z = [json.loads(l) for l in z]
        self.assertEqual(len(z), 24); self.assertTrue(all(x["args"]["generations_count"] == 1 for x in z))
        zwei = self.nl("auftrag", "J1F05", "--flow", "f")
        self.assertTrue(zwei.startswith("UNKLAR")); self.assertNotIn('"tool"', zwei)
        self.assertIn("24/24", self.nl("session", "J1F05", *[f"{x['id']}=s_{x['id']}" for x in z]))
        self.assertIn("ALLE AUFTRÄGE", self.nl("auftrag", "J1F05", "--flow", "f"))
        self.assertEqual([len(json.loads(l)["ids"]) for l in self.nl("status", "J1F05").splitlines()], [16, 8])
        q = {x["id"]: x["args"]["model_parameters"]["quality"] for x in z if x["id"].endswith("_bild")}
        self.assertEqual((q.pop("02_bild"), set(q.values())), ("high", {"medium"}))
        neu = json.loads(self.nl("auftrag", "J1F05", "--flow", "f", "--bild-neu", "03").splitlines()[0])
        self.assertEqual((neu["id"], neu["args"]["model_parameters"]["quality"]), ("03_bild", "high"))
        self.nl("session", "J1F05", "03_bild=neu")
        self.nl("auftrag", "J1F05", "--flow", "f", "--bild-neu", "03", code=1)
        # Stimme nur einmal neu und nur, wenn sie fehlt; neuer Container kauft nichts doppelt
        s = lambda k, **x: self.nl("auftrag", "J1F05", "--flow", "f", "--stimme-neu", k, **x)
        self.assertEqual(json.loads(s("02_2").splitlines()[0])["id"], "02_2"); s("02_2", code=1); s("02_bild", code=1); s("99_1", code=1)
        self.nl("session", "J1F05", "02_2=n2"); s("02_2", code=1)
        g = json.loads((self.o / "gen.json").read_text()); g["jobs"]["01_1"]["da"] = True; (self.o / "gen.json").write_text(json.dumps(g)); s("01_1", code=1)
        self.assertIn("weiter mit Schritt 5", json.loads(self.nl("heute"))["angefangen"])

    def test_bauen_bis_upload(self):
        o = self.o
        for k, s in self.s.items():
            sh(f"{FF}-f lavfi -i sine=300 -t 52 {o}/a/{k}.mp3"); sh(f"{FF}-f lavfi -i color=green:s=1280x720 -frames:v 1 {o}/i/{k}.png")
            t = " ".join(p["vo"].split("] ", 1)[1] for p in s["parts"])
            (o / f"a/{k}.subs.json").write_text(json.dumps([{"text": t, "start": 0, "end": 5}]))
        (o / "meta.json").write_text(json.dumps({"kurztext": "Kurz.", "kapitel": {"01": "Hook", "02": "Zwei"}, "thumb_szene": "03"}))
        (o / "gen.json").write_text(json.dumps({"flow": "f", "jobs": {"01_1": {"session": "s", "da": True, "credits": 125.5}}}))
        self.nl("bauen", "J1F05")
        if os.environ.get("BOGEN"): __import__("shutil").copy(o / "kontrollbogen.jpg", os.environ["BOGEN"])
        self.assertIn("Kapitel:\n0:00 Hook\n1:04 Zwei", (o / "youtube.txt").read_text())
        p = json.loads(self.nl("pruefen", "J1F05")); self.assertEqual((p["ok"], p["warnungen"]), (True, []))
        g = (o / "gen.json").read_text(); (o / "gen.json").write_text(g.replace('"da": true', '"da": false')); self.assertIn("zuerst «nl laden»", self.nl("bauen", "J1F05", code=1)); (o / "gen.json").write_text(g)
        # Repo: echtes git, gh als Attrappe, die den PR lokal merged
        t = Path(self.tmp.name)
        sh(f"git init -q --bare -b main {t}/o.git; git init -q -b main; git config user.email t@t; git config user.name t; "
           f"git add northloom/bible northloom/longform/*.py northloom/longform/*.json; git commit -qm a; git remote add origin {t}/o.git; git push -q origin main", self.r)
        gh = t / "bin/gh"
        gh.write_text(f'''#!/bin/sh
case "$*" in *merge*) cd {t} && rm -rf w && git clone -q o.git w && cd w && git config user.email t@t && git config user.name t && git merge -q --no-ff -m m $(git branch -r | grep claude/nl- | tail -1) && git push -q origin main && echo "{{\\"merged\\":true,\\"sha\\":\\"$(git rev-parse HEAD)\\"}}";; *) echo '{{"number":7}}';; esac''')
        gh.chmod(gh.stat().st_mode | stat.S_IEXEC)
        pfad = f"{t}/bin:{os.environ['PATH']}"
        # GitHub fällt aus: nichts verloren, zweiter Versuch geht
        gut = gh.read_text(); gh.write_text('#!/bin/sh\necho "<html>"'); self.env["NL_PAUSE"] = "0"; self.assertIn("Nichts verloren", self.nl("repo", "J1F05: Test", "--folge", "J1F05", PATH=pfad, code=1)); sh(f"git -C {t}/o.git branch | grep nl- | xargs git -C {t}/o.git branch -D")
        gh.write_text('#!/bin/sh\ncase "$*" in *merge*) echo weg >&2; exit 1;; *) echo \'{"number":7}\';; esac'); self.env["NL_PAUSE"] = "0"
        self.assertIn("Nichts verloren", self.nl("repo", "J1F05: Test", "--folge", "J1F05", PATH=pfad, code=1)); self.assertTrue((o / "J1F05.mp4").exists())
        self.assertEqual(subprocess.run("git branch --show-current; git diff --cached --name-only", shell=True, cwd=self.r, capture_output=True, text=True).stdout, "main\n"); sh(f"git -C {t}/o.git branch | grep nl- | xargs git -C {t}/o.git branch -D"); gh.write_text(gut); __import__("time").sleep(1.1)
        gh.write_text(gut.replace("*merge*)", f'*merge*) [ -e {t}/x ] || {{ touch {t}/x; exit 1; }};'))                        # einmal hängen, dann gut
        sha = json.loads(self.nl("repo", "J1F05: Test", "--folge", "J1F05", "--zusatz", "Co-Authored-By: X", PATH=pfad))["sha"]
        self.assertTrue((o / "J1F05.mp4").exists())
        # Upload: erst mit Sichtprüfung, nur einmal, nur vor 16:00
        self.nl("upload", "J1F05", "--sha", sha, code=1)
        self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", code=1, NL_JETZT="2026-12-23T15:55")
        self.assertIn("um 09:00", self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", code=1, NL_JETZT="2026-12-23T08:40"))     # Limit von gestern
        gh.write_text("#!/bin/sh\nexit 1"); self.assertIn("nicht im Repo vormerken", self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", PATH=pfad, code=1)); self.assertFalse((o / "upload.json").exists()); gh.write_text(gut)
        sh(f"git -C {t}/o.git branch | grep nl- | xargs -r git -C {t}/o.git branch -D")
        u = json.loads(self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", PATH=pfad))["args"]
        self.assertEqual((u["publish_at"], u["privacy_status"], u["tags"][5]), ("2026-12-23T16:00:00+01:00", "private", "1. Mose"))
        self.assertIn("NICHT wiederholen", self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", code=1))
        # Vor dem Aufruf im Repo gemerkt: ein neuer Container lädt nichts doppelt hoch, auch nach «Weiter»
        self.assertIn(sha, subprocess.run(f"git -C {t}/o.git show main:northloom/longform/J1F05/upload.json", shell=True, capture_output=True, text=True).stdout)
        self.assertIn("erst 43 Minuten", self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", "--fehlt", PATH=pfad, code=1, NL_JETZT="2026-12-23T11:30"))
        h = json.loads(self.nl("heute")); self.assertNotIn("angefangen", h); self.assertIn("Zuerst mit get_data", h["upload_lief_schon"]); self.assertEqual(json.loads(self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", "--fehlt", PATH=pfad, NL_JETZT="2026-12-23T11:50"))["tool"], "youtube_upload_video")
        # Der Pull danach fällt aus: Der Aufruf kommt trotzdem genau einmal
        (t / "bin/git").write_text(f'#!/bin/sh\ncase "$*" in *pull*) [ -e {t}/ohne ] && exit 1;; esac\nexec {shutil.which("git")} "$@"'); (t / "bin/git").chmod(0o755); (t / "ohne").touch()
        self.assertIn("youtube_upload_video", self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", "--fehlt", PATH=pfad, NL_JETZT="2026-12-23T12:55")); (t / "ohne").unlink()
        self.assertIn("NICHT wiederholen", self.nl("upload", "J1F05", "--sha", sha, "--sicht-ok", PATH=pfad, code=1, NL_JETZT="2026-12-23T12:56"))
        w = json.loads(self.nl("repo", "J1F05: Test", "--folge", "J1F05", PATH=pfad)); self.assertEqual((w["hinweis"], len(w["sha"])), ("war schon gespeichert", 40))
        n = self.nl("nachher", "J1F05", "--video-id", "BBBBBBBBBBB", "--credits", "5800")
        self.assertIn("nl link J1F04 https://www.youtube.com/watch?v=BBBBBBBBBBB --text", n)
        d = t / "d.json"; d.write_text(json.dumps([{"type": "text", "text": json.dumps({"data": [{"video": "AAAAAAAAAAA", "video_description": "Vom Besitzer.\nNächste Folge: alt\n\nShop"}]})}]))
        ziel = "https://www.youtube.com/watch?v=BBBBBBBBBBB"; self.assertIn("Vom Besitzer.\\nNächste Folge: " + ziel + "\\n\\nShop", self.nl("link", "J1F04", ziel, "--text", str(d)))
        d.write_text("{}"); self.nl("link", "J1F04", ziel, "--text", str(d), code=1); self.nl("link", "J1F04", "https://böse.ch", "--text", str(d), code=1)
        z = json.loads(self.plan.read_text())[1]
        self.assertEqual((z[7], z[8]), (5800, "veröffentlicht 23.12.2026 https://www.youtube.com/watch?v=BBBBBBBBBBB"))
        self.nl("repo", "Plan: J1F05", "northloom/longform/plan_year1.json", PATH=pfad)

    def auftrag(self, code=0, sha=None, **inhalt):
        import hashlib
        t = json.dumps({"nr": inhalt.pop("nr", "test-0001"), **inhalt}, ensure_ascii=False)
        d = Path(self.tmp.name) / "auftrag.json"; d.write_text(t + "\n")
        return self.nl("plan", str(d), "--sha256", sha or hashlib.sha256(t.encode()).hexdigest(), code=code)

    def test_plan_beispiele_wie_im_buero(self):
        b = json.loads((NL.parent.parent / "buero/plan_beispiele.json").read_text()); self.env["NL_JETZT"] = b["heute"] + "T12:00"
        einst = self.plan.parent / "einstellungen.json"
        for f in b["faelle"]:
            with self.subTest(f["name"]):
                einst.unlink(missing_ok=True)
                vorher = json.dumps([[("Spezial " if "S" in x["id"] else "Folge ") + str(int(x["id"][3:])), x["datum"], "", "Spezial" if "S" in x["id"] else "Bibel", x["titel"], x["stelle"], "",
                                      x["credits"], "veröffentlicht https://y" if x.get("video") else "geplant"] for x in b["folgen"]])
                self.plan.write_text(vorher)
                self.auftrag(code=0 if f["ok"] else 1, aenderungen=f["aenderungen"])
                if not f["ok"]:
                    self.assertEqual((self.plan.read_text(), einst.exists()), (vorher, False)); continue
                e = json.loads(einst.read_text())["folgen"]
                for k, (datum, zeit, prod) in f["plan"].items():
                    z = next(z for z in json.loads(self.plan.read_text()) if z[0].split()[-1] == str(int(k[3:])) and z[0][0] == k[2])
                    self.assertEqual((z[1], e.get(k, {}).get("uhrzeit", "16:00")), (datum, zeit))
                    self.assertEqual(json.loads(self.nl("heute", NL_JETZT=prod + "T10:47"))["folge"], k)

    def test_auftrag_schutz(self):
        self.auftrag(code=1, sha="0" * 64, freigabe="warten"); self.auftrag(freigabe="warten")
        self.assertIn("schon ausgeführt", self.auftrag(code=1, freigabe="auto")); self.auftrag(code=1, nr="test-0002", befehl="x")
        self.assertEqual(json.loads(self.nl("heute"))["freigabe"], "warten")
        self.auftrag(nr="test-0003", aenderungen=[{"id": "J1S01", "gestrichen": True}])
        self.auftrag(code=1, nr="test-0004", aenderungen=[{"id": "J1F06", "titel": "Strasse ß"}]); self.auftrag(code=1, nr="test-0004", aenderungen=[{"id": "J1F06", "stelle": "frei"}])
        self.auftrag(code=1, nr="test-0004", freigabe="auto", hochgeladen={"folge": "J1F05", "video_id": "B" * 11}); self.auftrag(code=1, nr="test-0004", schnitt="x"); self.auftrag(code=1, nr="test-0004", ersatz=[1])
        self.auftrag(code=1, nr="test-0004", aenderungen=[{"id": "J1F05", "gestrichen": True}]); (self.o / "stand.json").write_text('{"wartet":"skript"}'); self.auftrag(nr="test-0004", aenderungen=[{"id": "J1F05", "gestrichen": True}, {"neu": {"id": "J1S02", "datum": "2026-12-28", "titel": "Neu", "stelle": "", "uhrzeit": "18:00", "wunsch": {"ton": "froh"}}}])
        self.assertEqual(json.loads((self.plan.parent / "einstellungen.json").read_text())["folgen"]["J1S02"], {"uhrzeit": "18:00", "wunsch": {"ton": "froh"}}); self.auftrag(nr="test-0005", aenderungen=[{"id": "J1F05", "gestrichen": False, "datum": "2026-12-29"}]); p = json.loads(self.plan.read_text()); self.plan.write_text(json.dumps([z if z[0] != 5 else [5, "2026-12-23", *z[2:]] for z in p])); (self.o / "stand.json").unlink()
        self.assertIn("KEINE FOLGE", self.nl("heute", code=3, NL_JETZT="2026-12-24T10:47")); self.assertEqual(json.loads(self.nl("heute"))["naechste"][0], "Neu")

    def test_freigabe_und_uhrzeit(self):
        self.test_bauen_bis_upload(); o = self.o
        self.assertEqual(len(list((o / "szenen").glob("*.jpg"))), 8)
        d = json.loads(self.plan.read_text()); d[1][8] = "geplant"; self.plan.write_text(json.dumps(d)); e = self.plan.parent / "einstellungen.json"
        up = lambda **k: (((o / "upload.json").unlink(missing_ok=True)), (self.r / ".git/nl-upload-J1F05").unlink(missing_ok=True), json.loads(self.nl("upload", "J1F05", "--sha", "a" * 40, "--sicht-ok", **k)))[2]
        e.write_text(json.dumps({"folgen": {"J1F05": {"uhrzeit": "18:30", "vorlauf": 1}}}))
        self.assertEqual(up(NL_JETZT="2026-12-22T12:00")["args"]["publish_at"], "2026-12-23T18:30:00+01:00")
        self.assertIn("Link noch nicht", self.nl("nachher", "J1F05", "--video-id", "BBBBBBBBBBB", NL_JETZT="2026-12-22T12:00"))
        self.plan.write_text(json.dumps(d)); e.write_text('{"freigabe":"warten"}')
        a = up(); self.assertNotIn("publish_at", a["args"]); self.assertEqual(a["args"]["privacy_status"], "private")
        self.nl("nachher", "J1F05", "--video-id", "BBBBBBBBBBB"); self.assertIn("wartet auf Freigabe", json.loads(self.plan.read_text())[1][8])
        self.auftrag(thumb={"folge": "J1F05", "szene": "02", "titel": "Neu"}); self.auftrag(code=1, nr="test-0009", thumb={"folge": "J1F05", "szene": "99", "titel": "Neu"})

    def test_buero_halt_schnitt_ersatz_upload(self):
        import base64
        o, e = self.o, self.plan.parent / "einstellungen.json"
        for k, s in self.s.items():
            sh(f"{FF}-f lavfi -i sine=300 -t 52 {o}/a/{k}.mp3"); sh(f"{FF}-f lavfi -i color=green:s=640x360 -frames:v 1 {o}/i/{k}.png")
            t = " ".join(p["vo"].split("] ", 1)[1] for p in s["parts"]); (o / f"a/{k}.subs.json").write_text(json.dumps([[0.2, 25, t], [25.5, 51.8, "Amen"]]))
        (o / "meta.json").write_text(json.dumps({"kurztext": "Kurz.", "kapitel": {"01": "Hook", "02": "Zwei"}, "thumb_szene": "03"}))
        jobs = {f"{k}_{x}": {"session": f"s_{k}_{x}", "da": True, "credits": 100} for k in self.s for x in ("1", "2", "bild")}
        (o / "gen.json").write_text(json.dumps({"flow": "f", "jobs": jobs}))
        self.assertEqual(self.nl("halt", "J1F05", "bilder").strip(), "WEITER"); self.assertFalse((o / "stand.json").exists())
        e.write_text('{"stopp":["bilder"]}')
        self.assertIn('"halt":"bilder"', self.nl("halt", "J1F05", "bilder"))
        self.assertIn("KEINE FOLGE", self.nl("heute", code=3))                                     # nie doppelt produzieren
        d = json.loads((o / "paket.json").read_text())
        self.assertEqual((len(d["szenen"]), d["szenen"]["01"]["vers"], base64.b64decode(d["szenen"]["01"]["jpg"])[:2]), (8, True, b"\xff\xd8"))
        __import__("shutil").rmtree(o / "a"); __import__("shutil").rmtree(o / "i")                    # neuer Container: nur das Repo ist da
        c = lambda k, a, b, **x: {"szene": k, "von": a, "bis": b, "zoom": "aus", "uebergang": "wischen", **x}
        self.auftrag(code=1, schnitt={"folge": "J1F05", "liste": {"clips": [c("99", 0, 9)]}}); self.assertFalse((o / "schnitt.json").exists())
        self.auftrag(code=1, schnitt={"folge": "J1F06", "liste": {"clips": [c("01", 0, 9)]}})
        out = json.loads(self.auftrag(schnitt={"folge": "J1F05", "liste": {"clips": [c("02", 0, 52, zoom="rein"), c("01", 0, 25.47), c("03", 0, 52, texte={"1": "Neu"})]}}))
        self.assertTrue(out["danach"][0].startswith("nl bauen J1F05"))
        self.nl("bauen", "J1F05"); ep = json.loads((o / "episode.json").read_text())
        self.assertEqual([s["audio"] for s in ep["scenes"]], ["material/02.mp3", "material/01.mp3", "material/03.mp3"]); self.assertEqual(ep["scenes"][2]["cues"][1][2], "Neu")
        self.assertIn("Kapitel:\n0:00 Zwei\n1:04 Hook", (o / "youtube.txt").read_text())
        # Ersatz: ganze Szene, keine fremde Session, alte Kosten bleiben gezählt
        self.auftrag(code=1, nr="test-0002", ersatz={"folge": "J1F05", "sessions": {"02_1": "neu_1"}})
        q = json.loads(self.auftrag(nr="test-0003", ersatz={"folge": "J1F05", "sessions": {"03_bild": "neu_b"}, "bilder": {"03": "Ein Garten am Morgen"}}).splitlines()[0])
        self.assertEqual(q["args"], {"flow_id": "f", "session_ids": ["neu_b"]})
        sh(f"{FF}-f lavfi -i color=yellow:s=640x360 -frames:v 1 {self.tmp.name}/neu_b.png"); sh(f"mkdir -p {self.tmp.name}/neu_b && mv {self.tmp.name}/neu_b.png {self.tmp.name}/neu_b/x.png")
        (o / "status1.json").write_text(json.dumps({"generations": [{"id": "g", "price": {"credits": 63}}], "generation_links": [{"generation_id": "g", "download_url": f"file://{self.tmp.name}/neu_b/x.png"}]}))
        alt = (o / "material/03.jpg").read_bytes(); self.nl("laden", "J1F05", str(o / "status1.json")); self.nl("material", "J1F05")
        self.assertNotEqual(alt, (o / "material/03.jpg").read_bytes()); j = json.loads((o / "gen.json").read_text())["jobs"]["03_bild"]; self.assertEqual((j["credits"], j["vorher"]), (63, 100))
        self.assertEqual(json.loads((o / "new_scenes.json").read_text())["03"]["img"], "Ein Garten am Morgen")
        self.assertEqual(json.loads((o / "stand.json").read_text())["wartet"], "bilder")
        # Neue Stimme: nur diese Szene läuft wieder ganz
        (o / "a").mkdir(exist_ok=True); sh(f"{FF}-f lavfi -i sine=300 -t 40 {o}/a/01.mp3"); (o / "a/01.subs.json").write_text("[[0,39,\"x\"]]"); self.nl("material", "J1F05"); c = json.loads((o / "schnitt.json").read_text())["clips"]
        self.assertEqual([(x["szene"], x["von"]) for x in c], [("02", 0), ("01", 0), ("03", 0)]); self.assertAlmostEqual(c[1]["bis"], 40, 1); self.assertEqual(c[2]["texte"], {"1": "Neu"})
        # Hochgeladen aus dem Büro: Plan abgeschlossen, zweites Mal gesperrt
        self.auftrag(nr="test-0004", hochgeladen={"folge": "J1F05", "video_id": "BBBBBBBBBBB"})
        z = json.loads(self.plan.read_text())[1]; self.assertIn("hochgeladen aus dem Büro", z[8]); self.assertEqual(z[7], 2463)
        self.auftrag(nr="test-0006", hochgeladen={"folge": "J1F05", "video_id": "BBBBBBBBBBB"}); self.auftrag(code=1, nr="test-0005", hochgeladen={"folge": "J1F05", "video_id": "CCCCCCCCCCC"}); self.assertIn("KEINE FOLGE", self.nl("heute", code=3))

    def test_short_saetze_der_echten_folgen(self):
        """Folge 1 bis 4: Kapitel ab 0:00 dürfen die Satzzeiten der gespeicherten Shorts nicht verschieben."""
        import sys; sys.path.insert(0, str(NL.parent)); import nl
        for f in ("J1F01", "J1F02", "J1F03", "J1F04"):
            alt = json.loads((nl.LONG / f / "short.json").read_text(encoding="utf-8"))["saetze"]
            self.assertEqual([[x["szene"], x["a"], x["b"], x["text"]] for x in nl.short_saetze(f)[0]], alt, f)

    def test_fertiges_video_nie_nochmals_hochladen(self):
        self.assertNotIn("video_liegt_schon_im_repo", self.nl("heute")); (self.o / "J1F05.mp4").write_bytes(b"x")
        self.assertIn("Ja: nichts hochladen", json.loads(self.nl("heute"))["video_liegt_schon_im_repo"])
        # Der Lauf starb nach dem Hochladen: Der Besitzer trägt es im Büro ein, nie mit dem Video einer anderen Folge
        self.assertIn("gehört schon zu Folge 4", self.auftrag(code=1, hochgeladen={"folge": "J1F05", "video_id": "A" * 11}))
        self.auftrag(hochgeladen={"folge": "J1F05", "video_id": "B" * 11}); self.assertIn("BBBBBBBBBBB", json.loads(self.plan.read_text())[1][8])

    def test_abbruch_vor_dem_ersten_kauf(self):
        (self.o / "meta.json").write_text('{"kapitel":{"01":"Hook","02":"Zwei","03":"Drei"}}'); self.nl("skript", "J1F05", "--rest", "85632")
        self.nl("auftrag", "J1F05", "--flow", "f"); self.assertIn("UNKLAR", self.nl("auftrag", "J1F05", "--flow", "f"))
        a = self.nl("auftrag", "J1F05", "--flow", "f", "--fehlt", "01_1", "01_bild"); self.assertEqual([json.loads(z)["id"] for z in a.splitlines() if z.startswith("{")], ["01_1", "01_bild"])
        self.nl("auftrag", "J1F05", "--flow", "f", "--fehlt", "01_1", code=1); self.nl("session", "J1F05", "02_1=s"); self.nl("auftrag", "J1F05", "--flow", "f", "--fehlt", "02_1", code=1)

    def test_buero_skript_weiter_und_wunsch(self):
        o, e = self.o, self.plan.parent / "einstellungen.json"; (o / "meta.json").write_text('{"kapitel":{"01":"Hook"}}')
        self.auftrag(stopp=["skript"]); self.auftrag(code=1, nr="test-0002", stopp=["alles"])
        self.assertIn('"halt":"skript"', self.nl("halt", "J1F05", "skript"))
        self.assertEqual(json.loads(self.nl("heute", "--weiter", "J1F05", "--neu"))["weiter_ab"], "skript neu")
        self.nl("heute", "--weiter", "J1F05", code=1); self.nl("heute", "--weiter", "J1F05", code=1, NL_JETZT="2026-12-23T12:30")
        self.assertEqual(json.loads(self.nl("heute", "--weiter", "J1F05", NL_JETZT="2026-12-23T12:40"))["weiter_ab"], "skript neu"); self.nl("heute", "--weiter", "J1F05", code=1, NL_JETZT="2026-12-23T12:41")
        self.assertIn('"halt":"skript"', self.nl("halt", "J1F05", "skript"))                         # nach «neu» wartet es wieder
        self.assertEqual(json.loads(self.nl("heute", "--weiter", "J1F05", NL_JETZT="2026-12-24T18:00"))["folge"], "J1F05")
        self.assertEqual(self.nl("halt", "J1F05", "skript").strip(), "WEITER")
        self.auftrag(nr="test-0006", aenderungen=[{"id": "J1F06", "titel": "Neues Thema", "stelle": "1. Mose 3,1–7", "wunsch": {"ton": "tröstlich", "gedanke": "Vergebung"}}])
        h = json.loads(self.nl("heute", NL_JETZT="2027-01-20T10:47")); self.assertEqual((h["titel"], h["wunsch"]["ton"]), ("Neues Thema", "tröstlich"))
        self.auftrag(code=1, nr="test-0007", aenderungen=[{"id": "J1F06", "wunsch": {"befehl": "x"}}])
        self.auftrag(nr="test-0008", aenderungen=[{"id": "J1F06", "wunsch": {"ton": "tröstlich", "test": "Beginnt mit einer Frage.", "test_short": "Höchstens 35 Sekunden."}}]); self.assertEqual(json.loads(self.nl("heute", NL_JETZT="2027-01-20T10:47"))["wunsch"]["test"], "Beginnt mit einer Frage.")
        self.auftrag(nr="test-0009", aenderungen=[{"id": "J1F06", "wunsch": {"test": "\n".join(["x" * 380] * 7)}}])
        self.auftrag(code=1, nr="test-0010", aenderungen=[{"id": "J1F06", "wunsch": {"test": "x" * 3001}}]); self.auftrag(code=1, nr="test-0011", aenderungen=[{"id": "J1F06", "wunsch": {"ton": "x" * 401}}])

    def test_buero_short(self):
        o = self.plan.parent / "J1F04"; (o / "material").mkdir(); (o / "new_scenes.json").write_text(json.dumps({"01": {"img": "x", "parts": [{"voice": "narr", "vo": "Was ist Odem? Odem ist Atem."}]}}))
        sh(f"{FF}-f lavfi -i sine=300 -t 40 {o}/material/01.mp3"); (o / "material/01.subs.json").write_text(json.dumps([[0.2, 12, "Was ist Odem?"], [12.5, 38, "Odem ist Atem."]]))
        sh(f"{FF}-f lavfi -i color=blue:s=1920x1080:r=5 -f lavfi -i sine=300 -t 60 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac {o}/J1F04.mp4")
        for x in ({"folge": "J1F05", "von": 0, "bis": 1, "titel": "abc"}, {"folge": "J1F04", "von": 0, "bis": 0, "titel": "abc"}, {"folge": "J1F04", "von": 0, "bis": 1, "titel": "Strasse ß"}, "x"):
            self.auftrag(code=1, short=x)
        d = json.loads(self.auftrag(short={"folge": "J1F04", "von": 0, "bis": 1, "titel": "Was ist Odem?"}))["danach"]
        self.assertEqual(d[0], "nl short J1F04"); self.assertIn("einstellungen.json northloom/longform/J1F04/short.mp4", self.nl("short", "J1F04")); p = json.loads((o / "shortpaket.json").read_text())
        self.assertEqual((p["von"], p["bis"], p["titel"], p["genau"], len(p["saetze"])), (0, 1, "Was ist Odem?", True, 2)); self.assertAlmostEqual(p["dauer"], 38.85, 1)

    def test_film_beispiele_wie_im_buero(self):
        import sys; sys.path.insert(0, str(NL.parent)); import film
        d = json.loads((NL.parent.parent / "buero/film_beispiele.json").read_text())
        for b in d["beispiele"]:
            with self.subTest(b["name"]): self.assertEqual(len(film.pruefe(b["liste"], d["sek"], d["stoff"])), b["fehler"])

    def test_speicher(self):
        ids = [f"J1F{i:02d}" for i in range(1, 10)]; p = json.loads(self.plan.read_text()); muster = next(z for z in p if isinstance(z, list) and "http" in str(z[-1]))
        self.plan.write_text(json.dumps([[f"Folge {i}", f"2026-11-{i:02d}", *muster[2:]] for i in range(1, 10)]))
        assets, d = [], {n: {} for n in ("ablage", "shorts", "pakete", "filme", "weiter", "uploads", "entwuerfe")}; Z = "2026-11-01T00:00:00Z"
        def neu(k, mb): assets.append({"opaque_id": k, "size_bytes": mb * 10**6, "created_at": "2026-11-01T00:00:00Z"}); return k
        for J in ids:
            d["ablage"][J] = {"stoff": neu(J + "s", 10), "film": neu(J + "f", 25), "clips": neu(J + "c", 15), "zeit": Z}; d["shorts"][J] = {"asset": neu(J + "k", 30), "zeit": Z}
        d["uploads"]["J1F02-short"] = {"zustand": "da"}; neu("waise", 20); f = self.plan.parent / "sp.json"
        def ruf(code=0, **k): f.write_text(json.dumps({"assets": assets, "usage": {"files": len(assets), "bytes": sum(x["size_bytes"] for x in assets)}, "anzahl": {n: len(x) for n, x in d.items()}, **d, **k})); a = self.nl("speicher", str(f), code=code); return a if code else json.loads(a.splitlines()[-1])
        a = ruf(); weg = [x.split(": ")[1] for x in a["danach"] if x.startswith("Asset")]
        self.assertEqual(weg, ["waise", "J1F01f", "J1F01c", "J1F02f", "J1F02c", "J1F02k", "J1F03f"]); self.assertEqual((a["belegt_mb"], a["nachher_mb"]), (740, 585))
        self.assertEqual(a["danach"][0], 'ArtifactData update collection "ablage" doc_id "J1F01": {"film": null, "clips": null}'); self.assertNotIn("warnung", a)
        neu("gross", 150); d["pakete"]["J1F09"] = {"asset": "gross"}; a = ruf(); t = " ".join(a["danach"])
        self.assertIn("J1F02k", t); self.assertNotIn("J1F01k", t); self.assertNotIn(": gross", t); self.assertTrue(all(J not in t for J in ids[5:])); self.assertNotIn("warnung", a)     # neuste 4 bleiben, nicht hochgeladene Shorts bis 900 MB
        d["entwuerfe"]["film-J1F09"] = {"liste": {"ueber": [{"q": "J1F03/b01"}]}}; assets[-1]["size_bytes"] = 400 * 10**6; t = " ".join(ruf()["danach"]); self.assertIn("J1F01k", t); self.assertIn("J1F04s", t); self.assertNotIn("J1F03s", t); self.assertTrue(all(J not in t for J in ids[5:])); self.assertIn("warnung", ruf())     # Notstufe, Entwurf geschützt
        o9 = d["ablage"].pop("J1F09"); self.assertNotIn("J1F09", " ".join(ruf()["danach"])); self.assertIn("J1F09", ruf()["ohne_verweis"]); self.assertIn("unvollständig", ruf(1, anzahl={"ablage": 9})); d["ablage"]["J1F09"] = o9
        assets[34]["created_at"] = "2026-11-09T00:00:00Z"; self.assertIn("jünger", ruf(1)); assets[34]["created_at"] = Z; self.assertIn("zwei Orten", ruf(1, shorts={**d["shorts"], "J1F01": {"asset": "J1F09f", "zeit": Z}}))
        self.assertIn("ohne Datei", ruf(1, anzahl={**{n: len(x) for n, x in d.items()}, "weiter": 1}, weiter={"J1F09": {"asset": "vertippt"}})); self.assertIn("unvollständig", ruf(1, usage={"files": 3, "bytes": 800 * 10**6})); self.assertIn("Sammlung fehlt", ruf(1, filme=None))
        neu("engl", 10); d["shorts"]["J1F01-en"] = {"asset": "engl", "zeit": Z}; d["uploads"]["J1F01-en-short"] = {"zustand": "da"}
        self.assertIn('collection "shorts" doc_id "J1F01-en"', " ".join(ruf()["danach"]))
        self.assertFalse(ruf(usage={"bytes": 10**8})["aufraeumen"])

    def test_buero_film_und_ablage(self):
        o = self.plan.parent / "J1F04"; (o / "a").mkdir(); (o / "material").mkdir()
        (o / "new_scenes.json").write_text(json.dumps({"01": {"img": "x", "parts": [{"voice": "narr", "vo": "[warm] Was ist Odem? Odem ist Atem."}, {"voice": "vers", "vo": "«Es werde Licht.»"}]}}))
        sh(f"{FF}-f lavfi -i sine=300 -t 8 {o}/material/01.mp3"); sh(f"{FF}-f lavfi -i color=red:s=640x360 -frames:v 1 {o}/material/01.jpg")
        sh(f"{FF}-f lavfi -i color=blue:s=1280x720:r=24 -f lavfi -i sine=300:r=44100 -t 12 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac {o}/J1F04.mp4")
        a = self.nl("ablage", "J1F04"); self.assertIn("1 Bilder, 0 Clips, 1 Stimmen", a); self.assertIn('collection \\"ablage\\"', a)
        d = json.loads((o / "ablage_stoff.json").read_text()); self.assertEqual({t["id"][0]: t["art"] for t in d["teile"]}, {"b": "bild", "s": "stimme"}); bild, ton = (f"J1F04/{t['id']}" for t in d["teile"])
        t = json.loads(self.nl("skripttext", "J1F04"))["args"]["data"]; self.assertEqual(json.loads(t["szenen"]), [["01", "", [["narr", "Was ist Odem? Odem ist Atem."], ["vers", "«Es werde Licht.»"]]]])
        li = {"quelle": "J1F04", "teile": [{"art": "film", "von": 0, "bis": 3}, {"art": "bild", "q": bild, "dauer": 2}, {"art": "film", "von": 6, "bis": 9}], "ueber": [{"art": "stimme", "q": ton, "ab": 1, "von": 0, "dauer": 2, "leiser": 0.2}, {"art": "text", "text": "Hallo", "ab": 0, "dauer": 2, "lage": "unten"}]}
        for x in ({**li, "quelle": "../x"}, {**li, "quelle": "J1F06"}, {**li, "teile": []}, {**li, "teile": 7}, {**li, "ueber": [{"art": "bild", "q": "J1F04/b99", "ab": 0, "dauer": 1}]}, "x"): self.auftrag(code=1, film=x)
        self.auftrag(code=1, film=li, freigabe="auto")
        self.assertTrue(json.loads(self.auftrag(film=li))["danach"][0].startswith("nl film J1F04"))
        vorher = (o / "J1F04.mp4").read_bytes(); self.assertIn("collection", self.nl("film", "J1F04")); self.assertEqual((o / "J1F04.mp4").read_bytes(), vorher)
        lang = float(subprocess.run(f"ffprobe -v error -show_entries format=duration -of csv=p=0 {o}/neu.mp4", shell=True, capture_output=True, text=True).stdout); self.assertAlmostEqual(lang, 8, delta=0.2)
        laut = lambda f: float(__import__("re").search(r"mean_volume: (-?[\d.]+)", subprocess.run(f"ffmpeg -hide_banner -t 0.9 -i {f} -vn -af volumedetect -f null -", shell=True, capture_output=True, text=True).stderr)[1])
        self.assertAlmostEqual(laut(o / "J1F04.mp4"), laut(o / "neu.mp4"), delta=0.5)      # Mono bleibt gleich laut
        # Clips fallen nicht aus der Ablage, wenn OpenArt gerade nicht antwortet
        q = o / "ablage/stoff.json"; q.write_text(json.dumps({**json.loads(q.read_text()), "v01": ["clip", 10.0, "Szene 1", False, 0.0]})); (o / "clips.json").write_text('{"01":{"bewegung":"x"}}')
        (o / "clips_stand.json").write_text('{"01":{"url":"http://127.0.0.1:9/x.mp4","aufloesung":"720p"}}'); vorher = q.read_text()
        self.nl("ablage", "J1F04", code=1); self.assertEqual(q.read_text(), vorher)
        self.assertIn("1 Clips", self.nl("ablage", "J1F04", "--nur-stoff")); self.assertEqual(json.loads(q.read_text())["v01"], ["clip", 10.0, "Szene 1", False, 0.0])
        # Kommt ein Clip dazu, wird alles neu gebaut; ist ein alter dabei nicht ladbar, bleibt die Ablage
        st = json.loads((o / "clips_stand.json").read_text()); st["02"] = st["01"]; (o / "clips_stand.json").write_text(json.dumps(st)); (o / "clips.json").write_text('{"01":{"bewegung":"x"},"02":{"bewegung":"x"}}')
        vorher = q.read_text(); self.nl("ablage", "J1F04", "--nur-stoff", code=1); self.assertEqual(q.read_text(), vorher)

    def test_pruefen_findet_fehler(self):
        self.test_bauen_bis_upload()
        o = self.o
        sh(f"{FF}-f lavfi -i anullsrc -t 50 {o}/a/02.mp3")
        (o / "a/03.subs.json").write_text('[{"text":"[pause] falsch"}]')
        (o / "youtube.txt").write_text("TITEL:\n" + "x" * 101 + "\n\nBESCHREIBUNG:\n@shop northloom-ch.com")
        out = self.nl("pruefen", "J1F05", code=1)
        for t in ("02: Stille", "03: Regie-Tag", "03: Untertitel weichen", "101 Zeichen", "@-Handle"):
            self.assertIn(t, out)

    def test_budgetgrenze(self):
        sys.path.insert(0, str(NL.parent)); import nl
        for f in json.loads((NL.parent.parent / "buero/budget_beispiele.json").read_text()):
            with self.subTest(f["name"]):
                g = nl.budget_grund(f["gesamt"], f["offen"], f["rest"], f["grenze"]); self.assertEqual(bool(g), bool(f["stopp"])); self.assertIn(f["stopp"], g)
        o = self.o; (o / "meta.json").write_text('{"kapitel":{"01":"Hook"}}'); self.assertIn("mindestens 3 Kapitel", self.nl("skript", "J1F05", "--rest", "85632", code=1)); (o / "meta.json").write_text('{"kapitel":{"01":"Hook","02":"Zwei","03":"Drei"}}')
        k = json.loads(self.nl("skript", "J1F05", "--rest", "85632"))["credits_geschaetzt"]; (o / "gen.json").unlink()
        self.assertEqual(json.loads(self.nl("skript", "J1F05", "--rest", str(k + 10000)))["ok"], True); (o / "gen.json").unlink()
        for falsch in ({"folge": 9000}, {"folge": True, "reserve": 0}, {"folge": -1, "reserve": 0}, {"folge": "x", "reserve": 0}):
            self.auftrag(code=1, budget=falsch)
        self.nl("halt", "J1F05", "budget", code=1)
        self.auftrag(budget={"folge": 1000, "reserve": 0})
        out = json.loads(self.nl("skript", "J1F05", "--rest", "85632", code=1)); self.assertIn("deine Grenze pro Folge ist 1'000", out["budget"])
        self.nl("auftrag", "J1F05", "--flow", "f", code=1)                                          # gestoppt heisst: nichts wird ausgegeben
        h = json.loads(self.nl("halt", "J1F05", "budget").splitlines()[-1]); self.assertTrue(any('"stand":"budget","grund":"Die Folge kostet' in x for x in h["danach"]))
        self.assertIn("KEINE FOLGE", self.nl("heute", code=3))
        self.assertEqual(json.loads(self.nl("heute", "--weiter", "J1F05"))["weiter_ab"], "budget")
        self.assertTrue(json.loads(self.nl("skript", "J1F05", "--rest", "85632"))["ok"])             # einmalig erlaubt
        self.assertEqual(len(self.nl("auftrag", "J1F05", "--flow", "f").splitlines()), 25)
        self.assertEqual(json.loads((o / "gen.json").read_text())["plan"], 5700)

    def test_bericht_und_sicht(self):
        self.test_bauen_bis_upload(); o = self.o
        b = lambda *x: json.loads(self.nl("bericht", "J1F05", *x))["args"]["data"]
        d = b(); self.assertEqual((d["gemessen"], d["szenen"], d["fehlt"], d["alt"], d["sicht"]), (126, [["01", 0, 126]], 0, False, []))
        self.assertIn("openart", d); self.assertEqual({x[2] for x in d["punkte"]}, {"ok"}); self.assertEqual(len(d["punkte"]), 16); self.assertLess(len(json.dumps(d)), 4000)
        alle = "titel gesichter schrift kleidung jesus gewalt botschaft konfession hook segen".split()
        self.nl("sicht", "J1F05", "titel=ok", code=1); self.nl("sicht", "J1F05", *[f"{k}=ok" for k in alle[:-1]], "segen=fehler", code=1)
        self.nl("sicht", "J1F05", *[f"{k}=ok" for k in alle[:-1]], "segen=fehler:Amen fehlt", code=1); self.assertEqual(b()["sicht"][-1], ["Gebet und Segen", "fehler", "Amen fehlt"])
        (o / "upload.json").unlink(); p = json.loads(self.plan.read_text()); p[1][8] = "geplant"; self.plan.write_text(json.dumps(p))
        self.assertIn("Sichtprüfung dieses Videos", self.nl("upload", "J1F05", "--sha", "a" * 40, "--sicht-ok", code=1))
        with open(o / "J1F05.mp4", "ab") as f: f.write(b"x")
        self.assertEqual((b()["alt"], b()["sicht_alt"]), (True, True))
        # Alte Folge: Szenendateien fehlen, zählt nie als bestanden
        __import__("shutil").rmtree(o / "a"); self.nl("pruefen", "J1F05", "--nachtraeglich"); d = b()
        self.assertEqual((d["nachtraeglich"], sum(x[2] == "offen" for x in d["punkte"])), (True, 8)); self.nl("upload", "J1F05", "--sha", "a" * 40, "--sicht-ok", code=1)
        (o / "youtube.txt").write_text("TITEL:\n" + "x" * 101 + "\n\nBESCHREIBUNG:\n@shop northloom-ch.com"); self.nl("pruefen", "J1F05", "--nachtraeglich", code=1)
        self.assertEqual([x[1] for x in b()["punkte"] if x[2] == "fehler"], ["Titel höchstens 100 Zeichen", "Kein ß, kein @"])

    def test_viele_gemaelde(self):
        """Ab Folge 10: mehrere bewegte Gemälde pro Szene, harte Schnitte, Untertitel enden am Bildwechsel."""
        import sys; sys.path[:0] = [str(NL.parent), str(NL.parent / "longform")]; import nl, vers
        o = self.o; satz = "Wir sehen hier etwas Schönes heute. "; bild = "{ADAM} walks slowly through the green garden"; los = "He walks to the left. Slight camera push-in."
        for k, s in self.s.items():
            s["parts"][1]["vo"] = f"[gently, personal] {satz * 4}Dann kommt das zweite Bild dazu. {satz * 2}Und jetzt das dritte Bild hier. {satz * 2}" + ("Gebet. Amen." if k == "08" else "")
            s.update(img=bild, bilder=[{"ab": "Dann kommt das", "img": bild, "bewegung": los}, {"ab": "Und jetzt das dritte", "img": bild, "bewegung": los}])
        meta = {"kurztext": "Kurz.", "kapitel": {"01": "Hook", "02": "b", "03": "c"}, "thumb_szene": "03", "figuren": {"ADAM": "a young man in a green robe"}}
        sk = lambda code=0: (o / "new_scenes.json").write_text(json.dumps(self.s, ensure_ascii=False)) and json.loads(self.nl("skript", "J1F05", "--rest", "85632", code=code))
        (o / "meta.json").write_text(json.dumps({**meta, "figuren": {}})); self.assertIn("figuren", str(sk(1)["fehler"]))
        (o / "meta.json").write_text(json.dumps(meta)); self.s["02"]["bilder"][0]["ab"] = "steht nirgends"; self.assertIn("02b", str(sk(1)["fehler"])); self.s["02"]["bilder"][0]["ab"] = "Dann kommt das"
        r = sk(); self.assertEqual(r["gemaelde"], 24); self.assertTrue(0 < r["openart_geschaetzt"] <= 1350)
        z = [json.loads(l) for l in self.nl("auftrag", "J1F05", "--flow", "f").splitlines() if l[0] == "{"]; self.assertEqual(len(z), 40)
        self.assertIn("a young man in a green robe walks", next(x for x in z if x["id"] == "03c_bild")["args"]["prompt"])
        w = lambda t, ab: [[x, round(ab + i * .4, 2), round(ab + i * .4 + .3, 2)] for i, x in enumerate(t.split())]; jobs = {}
        for k, s in self.s.items():
            sh(f"{FF}-f lavfi -i sine=300 -t 52 {o}/a/{k}.mp3"); t = [nl.ohne_tags(p["vo"]) for p in s["parts"]]
            x = w(t[0], .1); y = w(t[1], x[-1][2] + .35); (o / f"a/{k}.woerter.json").write_text(json.dumps([x, y])); (o / f"a/{k}.subs.json").write_text(json.dumps([[y[0][1], y[-1][2], " ".join(t[1].split())]]))
            for q in "", "b", "c": sh(f"{FF}-f lavfi -i color=green:s=320x180 -frames:v 1 {o}/i/{k}{q}.png"); jobs[f"{k}{q}_bild"] = {"session": f"s{k}{q}", "da": True}
        (o / "gen.json").write_text(json.dumps({"flow": "f", "jobs": jobs}))
        z = [json.loads(x) for x in self.nl("clips", "J1F05", "--rest", "3000").splitlines() if x[0] == "{"]; self.assertEqual([x["id"] for x in z[:3]], ["01b", "01c", "02b"])
        v = z[0]["video"]; self.assertEqual((z[0]["credits"], v["params"]["resolution"]), (v["params"]["duration"] * 5, "720p")); self.assertIn("Immediate motion", v["params"]["prompt"])
        self.nl("clips", "J1F05", "--ids", "01b=abcdefgh12"); sh(f"{FF}-f lavfi -i testsrc=s=320x180:r=24 -t 7 {o}/clip/01b.mp4"); self.nl("clips", "J1F05", "--laden", "01b=https://cdn.openart.ai/a/b.mp4")
        self.assertIn("Animiert: 1 von 16", self.nl("bauen", "J1F05")); e = json.loads((o / "episode.json").read_text()); b = e["scenes"][0]["bilder"]
        self.assertEqual((e["fps"], [x.get("clip") for x in b], b[0]["gemalt"]), (24, [None, "clip/01b.mp4", None], True)); self.assertTrue((o / "material/01b.jpg").exists() and (o / "kontrollbogen_bilder_1.jpg").exists())
        cu = e["scenes"][0]["cues"]; self.assertEqual(len(cu), 3); self.assertTrue(cu[1][2].startswith("Dann kommt")); self.assertAlmostEqual(cu[1][0], b[1]["t"] - .6, 1)
        # Schnittplatz: Ausschnitt mitten im zweiten Bild
        li = nl.schuesse(o, "01", self.s["01"]); aus = nl.bilder_fuer(o, "01", li, {}, li[1][1] - .7 + 2, 50, 0); self.assertEqual((aus[0]["t"], aus[0]["schon"], len(aus)), (0.0, 2.0, 2)); self.assertAlmostEqual(aus[1]["t"], li[2][1] - li[1][1] - 2, 2)
        self.s["01"]["bilder"][0]["bewegung"] = "{NIEMAND} stands still, only his robe moves."; (o / "new_scenes.json").write_text(json.dumps(self.s, ensure_ascii=False)); self.assertIn("FIGUR", self.nl("clips", "J1F05", "--neu", "01b", "--rest", "3000", code=1))
        h = nl.skript_abdruck(o); self.s["01"]["bilder"][0]["bewegung"] = "He stands still, only his robe moves."; (o / "new_scenes.json").write_text(json.dumps(self.s, ensure_ascii=False)); self.assertEqual(nl.skript_abdruck(o), h)
        self.s["01"]["bilder"][0]["img"] = "Something else entirely here"; (o / "new_scenes.json").write_text(json.dumps(self.s, ensure_ascii=False)); self.assertNotEqual(nl.skript_abdruck(o), h)
        # ab Folge 10 Pflicht
        p = json.loads(self.plan.read_text()); p[1][1] = "2027-01-06"; self.plan.write_text(json.dumps(p)); self.skript(); self.assertIn("ab Folge 10", self.nl("skript", "J1F05", "--rest", "85632", code=1))

    def test_verse_zum_mitlesen_und_clips(self):
        import sys; sys.path[:0] = [str(NL.parent), str(NL.parent / "longform")]; import nl, vers
        o = self.o; w = lambda t, ab: [[x, ab + i * .4, ab + i * .4 + .3] for i, x in enumerate(t.split())]
        jobs = {}
        for k, s in self.s.items():
            sh(f"{FF}-f lavfi -i sine=300 -t 52 {o}/a/{k}.mp3"); sh(f"{FF}-f lavfi -i color=green:s=640x360 -frames:v 1 {o}/i/{k}.png")
            t = [nl.ohne_tags(p["vo"]) for p in s["parts"]]; (o / f"a/{k}.subs.json").write_text(json.dumps([[0.2, 51, " ".join(t)]]))
            (o / f"a/{k}.woerter.json").write_text(json.dumps([w(t[0], .1), w(t[1], 12)])); jobs[f"{k}_bild"] = {"session": f"s{k}", "da": True}
        (o / "gen.json").write_text(json.dumps({"flow": "f", "jobs": jobs})); (o / "meta.json").write_text(json.dumps({"kurztext": "Kurz.", "kapitel": {"01": "Hook"}, "thumb_szene": "03"}))
        c = lambda *x, code=0: self.nl("clips", "J1F05", *x, code=code)
        gut = {"bewegung": "The leaves move gently in the wind."}
        (o / "clips.json").write_text(json.dumps({"99": gut})); c("--rest", "3000", code=1)
        (o / "clips.json").write_text(json.dumps({"01": gut, "02": {**gut, "aufloesung": "1080p"}, "03": gut})); c(code=1)
        z = [json.loads(x) for x in c("--rest", "160").splitlines() if x.startswith("{")]
        self.assertEqual([(x["id"], x["credits"], x["video"]["params"]["resolution"]) for x in z], [("01", 50, "720p"), ("02", 100, "1080p")])      # für den dritten reicht es nicht
        x = c("--rest", "0"); self.assertNotIn("{", x); self.assertIn("UNKLAR", x)                                                             # nie doppelt
        c("--ids", "01=abcdefgh12"); c("--ids", "07=abcdefgh12", code=1); c("--laden", "01=https://boese.ch/x.mp4", code=1)
        (o / "clip/01.mp4").write_bytes(b""); sh(f"{FF}-f lavfi -i testsrc=s=640x360:r=24 -t 10 {o}/clip/01.mp4"); c("--laden", "01=https://cdn.openart.ai/a/b.mp4"); self.assertTrue((o / "clips_kontrolle_1.jpg").exists())
        z = json.loads(c("--neu", "01", "--rest", "500").splitlines()[0]); self.assertEqual(z["id"], "01"); c("--ids", "01=abcdefgh13"); self.assertFalse((o / "clip/01.mp4").exists())
        sh(f"{FF}-f lavfi -i testsrc=s=640x360:r=24 -t 10 {o}/clip/01.mp4"); c("--laden", "01=https://cdn.openart.ai/a/c.mp4"); c("--neu", "01", "--rest", "500", code=1)      # höchstens einmal
        (self.plan.parent / "schaerfe.py").write_text("import shutil,sys; shutil.copy(sys.argv[2], sys.argv[3])")
        self.assertIn("Animiert: 01", self.nl("bauen", "J1F05")); e = json.loads((o / "episode.json").read_text())["scenes"]
        self.assertEqual((e[0]["clip"], e[0]["verse"][0]["stelle"], "clip" in e[1]), ("clip/01.mkv", "1. Mose 2,18", False)); self.assertTrue((o / "kontrollbogen_verse.jpg").exists())
        jobs["01_bild"]["session"] = "neu"; (o / "gen.json").write_text(json.dumps({"flow": "f", "jobs": jobs})); self.assertIn("Animiert: keine", self.nl("bauen", "J1F05"))      # Bild ersetzt: alter Clip gilt nicht
        # Stammbaum: gleicher Satz gehört zum nächsten Vers; Schnitt mitten im Vers
        alt = nl.bibel; nl.bibel = lambda s, kenn=None: "1 Mose 5,4  und zeugte Söhne\n1 Mose 5,5  und starb.\n1 Mose 5,7  und zeugte Söhne\n1 Mose 5,8  und starb."
        a, n = nl.versstelle(["x"], ["und", "starb"]); b, n = nl.versstelle(["x"], ["und", "zeugte", "söhne", "und", "starb"], n); nl.bibel = alt
        self.assertEqual((a, b), ("1. Mose 5,5", "1. Mose 5,7–8"))
        v = nl.verse_im([{"a": 1, "b": 5, "stelle": "", "bild": "", "woerter": [["a", 1, 2], ["b", 4, 5]]}], 3, 20); self.assertEqual((v[0]["a"], v[0]["mitten"], len(v[0]["woerter"])), (1, True, 1))
        lang = w("Und Gott sprach, es werde Licht; " * 20, 0); s = vers.seiten(lang); self.assertGreater(len(s), 1); self.assertEqual([x for y in s for x in y[0]], lang)
        self.assertTrue(all(len(y[2]) <= 6 for y in s))
        f = vers.fenster([{"a": 0, "b": 5}, {"a": 20, "b": 30}], .7, 40, 43.4); self.assertAlmostEqual(vers.uhr(f, 43.4), 43.4 - 5.85 - 10.6, 2)


unittest.main()
