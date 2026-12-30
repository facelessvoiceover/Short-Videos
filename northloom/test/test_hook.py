"""Neue Shorts offline: python3 northloom/test/test_hook.py  (0 Credits; ohne ElevenLabs und OpenArt)"""
import copy, json, os, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
import cv2, numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import hook as hk
import nl

NL, ECHT = Path(nl.__file__), nl.LONG / "J1F07"
D = json.loads((ECHT / "hook.json").read_text())
BILDER = {f"{i:02d}": "x" for i in range(1, 15)}


class Rahmen(unittest.TestCase):
    def test_motiv_immer_ganz_und_frei_von_text(self):
        """Besitzer 30.12.2026: in jedem Bild muss man das Motiv erkennen."""
        n = 0
        for x in range(0, 1900, 170):
            for y in range(0, 1060, 130):
                for b, t in ((140, 160), (310, 135), (300, 420), (480, 200)):
                    box = [x, y, x + b, y + t]
                    for z in (1, 2, 3):
                        try:
                            a, e, oben = hk.rahmen(box, z)
                        except ValueError:
                            continue
                        n += 1
                        for q in np.linspace(0, 1, 9):
                            m = [u + (v - u) * q for u, v in zip(a, e)]
                            r = hk.lage(box, *m)
                            self.assertTrue(hk.drin(r, hk.frei(z, oben)), (box, z, q, r))
                            self.assertGreaterEqual(m[2], hk.ZOOM - .5)
                        self.assertGreaterEqual(max(b, t) * hk.H / e[2], hk.MOTIV - 1)
        self.assertGreater(n, 300)

    def test_stock_im_gras(self):
        a, e, oben = hk.rahmen([285, 615, 610, 750], 1)
        self.assertFalse(oben)
        r = hk.lage([285, 615, 610, 750], *e)
        self.assertGreater(r[2] - r[0], 700)

    def test_abgelehnt(self):
        for box in ([100, 100, 160, 160], [0, 100, 1200, 400], [500, 40, 700, 1000], [300, 300, 200, 400], [1800, 0, 2000, 300]):
            with self.assertRaises(ValueError):
                hk.rahmen(box, 2)


class Text(unittest.TestCase):
    def test_bloecke_lueckenlos(self):
        for t in ("Kain weicht aus. Er muss fort, heimatlos, und hat Angst: Wer mich findet, schlägt mich tot.", "Und der HERR machte ein Zeichen an Kain, dass ihn niemand erschlüge, wer ihn fände.", "Ja – nein."):
            ws = hk.woerter(t)
            b = hk.bloecke(ws, hk.NORM, 2)
            self.assertEqual([i for x, y in b for i in range(x, y)], list(range(len(ws))))
            self.assertTrue(all(len(hk.umbruch(ws[x:y], hk.NORM)) <= 2 for x, y in b))

    def test_zeiten_auch_wenn_die_zahl_der_woerter_abweicht(self):
        g = [("Im", 0, .2), ("Jahr", .3, .6), ("zwei", .7, .9), ("tausend", .9, 1.4), ("kam", 1.6, 2)]
        z = hk.zeiten(["Im", "Jahr", "zweitausend", "kam"], g)
        self.assertEqual(len(z), 4)
        self.assertTrue(all(a < b for a, b in z) and all(x[1] <= y[0] + .02 for x, y in zip(z, z[1:])))
        self.assertAlmostEqual(z[3][0], 1.6, 1)


class Pruefung(unittest.TestCase):
    def test_echter_short(self):
        self.assertEqual(hk.pruefe(D, BILDER)[0], [])

    def test_fehler(self):
        def f(tu):
            d = copy.deepcopy(D)
            tu(d)
            return " ".join(hk.pruefe(d, BILDER)[0])
        s = lambda d, i, j: d["teile"][i]["stuecke"][j]
        self.assertIn("Hook", f(lambda d: d.update(titel="Ein ganz anderer Satz.")))
        self.assertIn("zeigt", f(lambda d: s(d, 0, 1).pop("zeigt")))
        self.assertIn("zeigt", f(lambda d: s(d, 0, 1).pop("box")))
        self.assertIn("Motiv", f(lambda d: s(d, 1, 0).update(box=[200, 600, 1300, 1010])))
        self.assertIn("gibt es nicht", f(lambda d: s(d, 1, 0).update(bild="77")))
        self.assertIn("ohne ß", f(lambda d: s(d, 2, 0).update(text="Kain heißt er.")))
        self.assertIn("beginnt und endet", f(lambda d: d["teile"].pop(0)))

    def test_zeitplan(self):
        w = [[(x, i * .4, i * .4 + .3) for i, x in enumerate(hk.woerter(" ".join(s["text"] for s in p["stuecke"])))] for p in D["teile"]]
        p = hk.zeitplan(D, w)
        s = p["shots"]
        self.assertEqual((s[0]["t"], s[-1]["bis"], p["texte"][0]["a"], p["texte"][-1]["b"]), (0, p["lang"], 0, p["lang"]))
        self.assertTrue(all(a["bis"] == b["t"] > a["t"] for a, b in zip(s, s[1:])))
        self.assertTrue(all(a["b"] <= b["a"] for a, b in zip(p["texte"], p["texte"][1:])))
        c = [x for x in s if "clip" in x]
        self.assertAlmostEqual(c[1]["clip"], c[0]["bis"])


class Ablauf(unittest.TestCase):
    """nl.py hook: jeder Auftrag genau einmal, Reserve, Laden, Bauen."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.r = Path(self.tmp.name)
        self.o = self.r / "northloom/longform/J1F07"
        (self.o / "material").mkdir(parents=True)
        (self.r / "northloom/bible").symlink_to(NL.parent / "bible")
        for n in ("new_scenes.json", "episode.json", "hook.json"):
            shutil.copy(ECHT / n, self.o / n)
        for p in (ECHT / "material").glob("*.jpg"):
            (self.o / "material" / p.name).symlink_to(p)
        (self.o / "J1F07.mp4").write_bytes(b"x")
        nl.schreib(self.o / "gen.json", {"flow": "flow1", "jobs": {}})

    def tearDown(self):
        self.tmp.cleanup()

    def nl(self, *a, code=0):
        r = subprocess.run([sys.executable, NL, "hook", "J1F07", *a], env={**os.environ, "NL_ROOT": str(self.r)}, capture_output=True, text=True)
        self.assertEqual(r.returncode, code, r.stdout + r.stderr)
        return r.stdout

    def gen(self):
        return json.loads((self.o / "hook_gen.json").read_text())

    def test_nie_doppelt(self):
        self.assertIn('"ok":true', self.nl())
        self.assertTrue((self.o / "hook_kontrolle.jpg").exists())
        self.assertFalse((self.o / "hook_gen.json").exists())
        self.nl("--kaufen", code=1)
        self.assertIn("Reserve", self.nl("--kaufen", "--rest", "10100", code=1))
        self.assertFalse((self.o / "hook_gen.json").exists())
        z = [json.loads(x) for x in self.nl("--kaufen", "--rest", "50000").splitlines() if x.startswith("{")]
        self.assertEqual([x["id"] for x in z], ["1", "2", "3", "4", "5", "bild"])
        self.assertEqual({x["args"]["generations_count"] for x in z} | {x["args"]["flow_id"] for x in z}, {1, "flow1"})
        self.assertEqual((z[1]["args"]["voice_id"], z[5]["args"]["model_parameters"]["aspect_ratio"]), (nl.STIMMEN["vers"], "9:16"))
        self.assertNotIn("16:9", z[5]["args"]["prompt"])
        x = self.nl("--kaufen", "--rest", "50000")
        self.assertNotIn("{", x)
        self.assertIn("UNKLAR", x)
        self.nl("--neu", "2", "--rest", "50000")
        self.nl("--neu", "2", "--rest", "50000", code=1)
        self.nl("--session", "9=abc", code=1)
        self.assertIn('"s1"', self.nl("--session", "1=s1", "2=s2", "3=s3", "4=s4", "5=s5", "bild=s6"))
        self.nl("--clip", "--openart", "500", code=1)                      # zuerst das Startbild
        (self.o / "hook").mkdir()
        cv2.imwrite(str(self.o / "hook/bild.jpg"), np.full((1280, 720, 3), 90, np.uint8))
        g = self.gen()
        g["jobs"]["bild"]["da"] = True
        nl.schreib(self.o / "hook_gen.json", g)
        self.nl("--clip", "--openart", "40", code=1)
        c = json.loads(self.nl("--clip", "--openart", "500").splitlines()[0])
        self.assertEqual((c["credits"], c["video"]["params"]["aspectRatio"]), (50, "9:16"))
        self.nl("--clip", "--openart", "500", code=1)
        self.nl("--clip-url", "https://boese.ch/x.mp4", code=1)
        self.nl("--clip-id", "abcdefgh12")
        (self.o / "clip").mkdir(exist_ok=True)
        subprocess.run(f"ffmpeg -y -v error -f lavfi -i testsrc=s=72x128:r=24 -t 10 {self.o}/clip/hook.mp4", shell=True, check=True)
        self.nl("--clip-url", "https://cdn.openart.ai/a/b.mp4")
        self.assertTrue((self.o / "hook_clip.jpg").exists())
        self.nl("--neu", "clip", "--openart", "500")
        self.nl("--neu", "clip", "--openart", "500", code=1)
        self.assertEqual((self.gen()["clip"]["credits"], self.gen()["clip"]["vorher"]), (50, 50))
        d = json.loads((self.o / "hook.json").read_text())                   # Rahmen darf sich ändern, bezahlter Text nicht
        d["teile"][0]["stuecke"][1]["box"][0] += 5
        (self.o / "hook.json").write_text(json.dumps(d))
        self.nl()
        d["teile"][0]["stuecke"][1]["text"] += " Heute."
        (self.o / "hook.json").write_text(json.dumps(d))
        self.assertIn("nach dem Kauf", self.nl(code=1))

    def test_verworfenes_kommt_nie_in_den_short(self):
        self.nl("--kaufen", "--rest", "50000")
        g = self.gen()
        (self.o / "hook").mkdir()
        for k, v in g["jobs"].items():
            v.update(session=f"s{k}", da=True, credits=60)
            for x in ("bild.jpg",) if k == "bild" else (f"{k}.mp3", f"{k}.json"):
                (self.o / "hook" / x).write_bytes(b"x")
        nl.schreib(self.o / "hook_gen.json", g)
        d = json.loads((self.o / "hook.json").read_text())
        d["startbild"] += " Better light on the face."                      # besserer Prompt für den zweiten Versuch ist erlaubt
        (self.o / "hook.json").write_text(json.dumps(d))
        self.nl("--clip", "--openart", "500")
        self.assertIn("Better light", self.nl("--neu", "bild", "--rest", "50000"))
        self.assertFalse((self.o / "hook/bild.jpg").exists())
        self.assertIn("Startbild", self.nl("--neu", "clip", "--openart", "500", code=1))
        self.assertIn("bild", self.nl("--bauen", code=1))
        self.assertIn("Grenze", self.nl("--neu", "3", "--rest", "50000", code=1))      # 360 bezahlt + 63 + 3. Stimme liegt über 450

    def test_bibeltext_wortgleich(self):
        d = copy.deepcopy(D)
        d["teile"][1]["stuecke"][0]["text"] = "«Wo ist denn dein Bruder Abel?»"
        (self.o / "hook.json").write_text(json.dumps(d))
        self.assertIn("nicht wortgleich", self.nl(code=1))
        d["teile"][1] = {"voice": "narr", "stuecke": [dict(D["teile"][1]["stuecke"][0])]}
        (self.o / "hook.json").write_text(json.dumps(d))
        self.assertIn("liest Hans", self.nl(code=1))

    def test_laden_und_bauen(self):
        self.nl("--kaufen", "--rest", "50000")
        self.nl("--session", *(f"{k}=s{k}" for k in ("1", "2", "3", "4", "5", "bild")))
        links, media, gens = [], [], []
        for i, p in enumerate(D["teile"], 1):
            ws = hk.woerter(" ".join(s["text"] for s in p["stuecke"]))
            (self.r / f"s{i}").mkdir()
            q = self.r / f"s{i}/t.mp3"
            subprocess.run(f"ffmpeg -y -v error -f lavfi -i sine=300 -t {len(ws) * .4 + .3} {q}", shell=True, check=True)
            links.append({"generation_id": f"g{i}", "download_url": f"file://{q}"})
            media.append({"generation_id": f"g{i}", "words": [dict(text=w, start=.1 + j * .4, end=.4 + j * .4) for j, w in enumerate(ws)]})
            gens.append({"id": f"g{i}", "price": {"credits": 40}})
        (self.r / "sbild").mkdir()
        cv2.imwrite(str(self.r / "sbild/b.png"), np.random.default_rng(1).integers(0, 255, (1280, 720, 3), np.uint8))
        links.append({"generation_id": "gb", "download_url": f"file://{self.r}/sbild/b.png"})
        gens.append({"id": "gb", "price": {"credits": 63}})
        (self.r / "st.json").write_text(json.dumps({"generation_links": links, "media": media, "generations": gens}))
        self.assertIn("263 ElevenLabs", self.nl("--laden", str(self.r / "st.json")))
        self.nl("--bauen", code=1)                                          # Clip oder ausdrücklich ohne
        nl.schreib(self.o / "hook_gen.json", {**self.gen(), "clip": {"credits": 50, "bild": "sbild", "id": "abcdefgh"}})
        self.assertIn("bezahlte Clip fehlt", self.nl("--bauen", code=1))
        self.nl("--ohne-clip")
        x = self.nl("--bauen")
        self.assertIn("OHNE Clip", x)
        s = json.loads((self.o / "short.json").read_text())
        self.assertEqual((s["art"], s["titel"], len(s["saetze"])), ("hook", D["titel"], 11))
        self.assertTrue(all(a[1] < a[2] <= b[1] for a, b in zip(s["saetze"], s["saetze"][1:])))
        self.assertEqual(nl.pruefe_mp4(self.o / "short.mp4", s["dauer"]), [])
        self.assertTrue(json.loads((self.o / "shortpaket.json").read_text())["mp4"])
        r = subprocess.run([sys.executable, NL, "short", "J1F07"], env={**os.environ, "NL_ROOT": str(self.r)}, capture_output=True, text=True)
        self.assertEqual(r.returncode, 1)                                   # die alte Art überschreibt die neue nicht


if __name__ == "__main__":
    unittest.main()
