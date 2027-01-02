"""Shorts als Zeichentrick offline: python3 northloom/test/test_hook.py  (0 Credits; ohne ElevenLabs und OpenArt)"""
import argparse, copy, json, os, shutil, subprocess, sys, tempfile, unittest
import numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import hook as hk
import nl

NL, ECHT = Path(nl.__file__), nl.LONG / "J1F07"
D = json.loads((ECHT / "hook.json").read_text())
SZ = [k for k, _ in hk.szenen(D)]


def gesprochen(d, takt=.33):
    return [[(x, .1 + i * takt, .1 + i * takt + .3) for i, x in enumerate(hk.woerter(" ".join(s["text"] for s in p["stuecke"])))] for p in d["teile"]]


class Text(unittest.TestCase):
    def test_bloecke_lueckenlos(self):
        for t in ("Kain weicht aus. Er muss fort, heimatlos, und hat Angst: Wer mich findet, schlägt mich tot.", "Und der HERR machte ein Zeichen an Kain, dass ihn niemand erschlüge, wer ihn fände.", "Ja – nein."):
            ws = hk.woerter(t)
            b = hk.bloecke(ws)
            self.assertEqual([i for x, y in b for i in range(x, y)], list(range(len(ws))))
            self.assertTrue(all(len(" ".join(ws[x:y])) <= 21 or y - x == 1 for x, y in b))

    def test_zeiten_auch_wenn_die_zahl_der_woerter_abweicht(self):
        g = [("Im", 0, .2), ("Jahr", .3, .6), ("zwei", .7, .9), ("tausend", .9, 1.4), ("kam", 1.6, 2)]
        z = hk.zeiten(["Im", "Jahr", "zweitausend", "kam"], g)
        self.assertEqual(len(z), 4)
        self.assertTrue(all(a < b for a, b in z) and all(x[1] <= y[0] + .02 for x, y in zip(z, z[1:])))
        self.assertAlmostEqual(z[3][0], 1.6, 1)


class Pruefung(unittest.TestCase):
    def test_echter_short(self):
        self.assertEqual(hk.pruefe(D), ([], []))

    def test_fehler(self):
        def f(tu):
            d = copy.deepcopy(D)
            tu(d)
            return " ".join(hk.pruefe(d)[0])
        s = lambda d, i, j: d["teile"][i]["stuecke"][j]
        self.assertIn("Frage", f(lambda d: d.update(titel="Ein ganz anderer Satz.")))
        self.assertIn("genau die Frage", f(lambda d: d.update(titel="Ist das eine ganz andere Frage?")))
        self.assertIn("zeigt", f(lambda d: s(d, 0, 1).pop("zeigt")))
        self.assertIn("bewegung", f(lambda d: s(d, 0, 1).pop("bewegung")))
        self.assertIn("wende", f(lambda d: d.update(wende=10)))
        self.assertIn("stimme", f(lambda d: d["teile"][2].pop("stimme")))
        self.assertIn("ab ist eine Zahl", f(lambda d: s(d, 0, 1).update(ab="0.5")))
        self.assertIn("ohne ß", f(lambda d: s(d, 3, 0).update(text="Er heißt so.")))
        self.assertIn("Abo", f(lambda d: s(d, 3, 0).update(text="Jetzt abonnieren.")))
        self.assertIn("letzte Satz ist die Antwort", f(lambda d: s(d, -1, -1).update(text="Und du?")))
        self.assertIn("Erzähler", f(lambda d: d["teile"].pop()and d["teile"].pop(0)))

    def test_zeitplan(self):
        w = gesprochen(D)
        w[4] = [(x, a + (2 if i > 5 else 0), b + (2 if i > 5 else 0)) for i, (x, a, b) in enumerate(w[4])]        # lange Atempause vor der Wende wird gekürzt
        w[9] = [(x, a + (2 if i > 5 else 0), b + (2 if i > 5 else 0)) for i, (x, a, b) in enumerate(w[9])]        # danach bleibt sie
        p = hk.zeitplan(D, w)
        s = p["szenen"]
        self.assertEqual((s[0]["t"], s[-1]["bis"], p["texte"][0]["a"], [x["k"] for x in s]), (0, p["lang"], 0, SZ))
        self.assertTrue(all(a["bis"] == b["t"] > a["t"] for a, b in zip(s, s[1:])))
        self.assertTrue(all(a["b"] <= b["a"] for a, b in zip(p["texte"], p["texte"][1:])))
        self.assertEqual([len(t["stuecke"]) for t in p["teile"]], [1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1])
        e = lambda i: p["teile"][i + 1]["t"] - p["teile"][i]["t"]
        self.assertLess(e(4), len(w[4]) * .33)
        self.assertGreater(e(9), len(w[9]) * .33 + 2)
        self.assertTrue(all(t["tempo"] == 1 for t in p["teile"][8:]) and all(t["tempo"] > 1 for t in p["teile"][:8]))
        self.assertAlmostEqual(p["teile"][8]["t"] - p["wende"], hk.STILLE)
        self.assertTrue(all(5 <= hk.clip_dauer(x) <= 15 and hk.clip_dauer(x) >= x["laenge"] + x["ab"] for x in s))


class Ablauf(unittest.TestCase):
    """nl.py hook: jeder Auftrag genau einmal, Grenzen, Laden, Bauen."""
    kenn = "J1F07"

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.r = Path(self.tmp.name)
        self.o, self.d = self.r / "northloom/longform/J1F07", D
        (self.o / "clip").mkdir(parents=True)
        (self.r / "northloom/bible").symlink_to(NL.parent / "bible")
        shutil.copy(ECHT / "hook.json", self.o / "hook.json")
        (self.o / "J1F07.mp4").write_bytes(b"x")
        nl.schreib(self.o / "gen.json", {"flow": "flow1", "jobs": {}})

    def tearDown(self):
        self.tmp.cleanup()

    def nl(self, *a, code=0):
        r = subprocess.run([sys.executable, NL, "hook", self.kenn, *a], env={**os.environ, "NL_ROOT": str(self.r)}, capture_output=True, text=True)
        self.assertEqual(r.returncode, code, r.stdout + r.stderr)
        return r.stdout + r.stderr

    def auf(self, *a):
        return json.loads(next(x for x in self.nl(*a).splitlines() if x.startswith("{")))

    def gen(self):
        return json.loads((self.o / "hook_gen.json").read_text())

    def stimmen(self, credits=40):
        """Fertig bezahlte Stimmen hinlegen (Ton: Sinus)."""
        (self.o / "hook").mkdir(exist_ok=True)
        self.nl("--kaufen", "--rest", "50000")
        g = self.gen()
        for i, w in enumerate(gesprochen(self.d), 1):
            subprocess.run(f"ffmpeg -y -v error -f lavfi -i sine=300 -t {w[-1][2] + .3} {self.o}/hook/{i}.mp3", shell=True, check=True)
            nl.schreib(self.o / f"hook/{i}.json", {"media": [{"words": [dict(text=t, start=a, end=b) for t, a, b in w]}]})
            g["jobs"][str(i)].update(session=f"s{i}", da=True, credits=credits)
        nl.schreib(self.o / "hook_gen.json", g)

    def lege(self, ks):
        """So tun, als läge der Download schon da, und die Ergebnisse melden."""
        for k in ks:
            p = self.o / f"clip/{k}.{'mp4' if k[0] == 'V' else 'jpg'}"
            quelle = "testsrc=s=72x128:r=24 -t 7" if k[0] == "V" else "testsrc=s=72x128 -frames:v 1"
            subprocess.run(f"ffmpeg -y -v error -f lavfi -i {quelle} {p}", shell=True, check=True)
        return [f"{k}=res{k}abcdefg,https://cdn.openart.ai/a/{k}.{'mp4' if k[0] == 'V' else 'png'}" for k in ks]

    def test_stimmen_nie_doppelt(self):
        self.assertIn('"ok":true', self.nl())
        self.nl("--kaufen", code=1)
        self.assertIn("Reserve", self.nl("--kaufen", "--rest", "10100", code=1))
        self.assertFalse((self.o / "hook_gen.json").exists())
        z = [json.loads(x) for x in self.nl("--kaufen", "--rest", "50000").splitlines() if x.startswith("{")]
        self.assertEqual([x["id"] for x in z], [str(i) for i in range(1, 12)])
        self.assertEqual({x["args"]["generations_count"] for x in z} | {x["args"]["flow_id"] for x in z}, {1, "flow1"})
        self.assertEqual([z[i]["args"]["voice_id"] for i in (0, 1, 2)], [nl.STIMMEN["narr"], nl.STIMMEN["vers"], D["teile"][2]["stimme"]])
        x = self.nl("--kaufen", "--rest", "50000")
        self.assertNotIn("{", x)
        self.assertIn("UNKLAR", x)
        self.nl("--neu", "2", "--rest", "50000")
        self.nl("--neu", "2", "--rest", "50000", code=1)
        self.nl("--session", "19=abc", code=1)
        self.assertIn('"s1"', self.nl("--session", "1=s1", "2=s2"))
        self.assertIn("Zuerst die Stimmen", self.nl("--openart", "9000", code=1))
        d = copy.deepcopy(D)
        d["teile"][0]["stuecke"][1]["y"] = 900                               # Lage darf sich ändern, bezahlter Text nicht
        (self.o / "hook.json").write_text(json.dumps(d))
        self.nl()
        d["teile"][0]["stuecke"][1]["text"] += " Heute."
        (self.o / "hook.json").write_text(json.dumps(d))
        self.assertIn("nach dem Kauf", self.nl(code=1))

    def test_grenze_stimmen(self):
        self.stimmen(credits=90)
        self.assertIn("Grenze", self.nl("--neu", "1", "--rest", "50000", code=1))        # 990 bezahlt, erlaubt 1000

    def test_openart_nie_doppelt_und_bauen(self):
        self.stimmen()
        self.assertIn("nächste Folge", self.nl("--openart", "1500", code=1))
        self.assertEqual(self.gen()["openart"], {})
        a = self.auf("--openart", "9000")
        self.assertEqual((a["ids"], a["tool"], a["args"]["params"]["aspectRatio"]), (["FIG"], "openart_generate_image", "16:9"))
        self.assertIn("unterwegs", self.nl("--openart", "9000", code=1))
        self.nl("--da", "FIG=resFIGabcdefg,https://boese.ch/x.png", code=1)
        self.nl("--da", "B01=resFIGabcdefg,https://cdn.openart.ai/x.png", code=1)
        self.nl("--da", *self.lege(["FIG"]))
        a = self.auf("--openart", "9000")
        self.assertEqual((a["ids"], a["tool"]), ([f"B{k}" for k in SZ], "openart_generate_image_batch"))
        q = [x["params"] for x in a["args"]["requests"]]
        self.assertEqual({(x["visualReferences"][0]["id"], x["aspectRatio"], x["imageCount"]) for x in q}, {("resource:resFIGabcdefg", "9:16", 1)})
        self.assertTrue("tense" in q[0]["prompt"] and "Quiet, calm" in q[-1]["prompt"])
        self.lege(a["ids"])                                                  # Zuordnung über den Prompt aus openart_creation_list
        (self.r / "l.json").write_text(json.dumps({"items": [dict(id=f"res{k}abcdefg", url=f"https://cdn.openart.ai/a/{k}.png", prompt=x["prompt"], createdAt=1) for k, x in list(zip(a["ids"], q))[:-1]]}))
        self.assertIn("fehlen noch: B14", self.nl("--geladen", str(self.r / "l.json"), code=1))
        self.nl("--fehlt", "B01", code=1)
        self.nl("--fehlt", "B14")
        self.assertEqual(self.auf("--openart", "9000")["ids"], ["B14"])
        self.assertIn("hook_bilder.jpg", self.nl("--da", *self.lege(["B14"])))
        self.assertEqual(self.auf("--neu", "B03", "--openart", "9000")["credits"], 16)
        self.assertFalse((self.o / "clip/B03.jpg").exists())                 # Verworfenes kommt nie in den Short
        self.assertIn("verworfene", self.nl("--da", *self.lege(["B03"]), code=1))
        self.assertIn("startDateAt 20", self.nl("--openart", "9000", code=1))
        self.nl("--da", *[x.replace("=res", "=neu") for x in self.lege(["B03"])])
        self.nl("--neu", "B03", "--openart", "9000", code=1)
        a = self.auf("--openart", "9000")
        self.assertEqual((a["ids"], a["tool"]), ([f"V{k}" for k in SZ[:8]], "openart_generate_video_batch"))
        self.assertEqual(a["args"]["requests"][2]["params"]["startFrame"]["id"], "resource:neuB03abcdefg")
        self.nl("--da", *self.lege(a["ids"]))
        d = copy.deepcopy(D)
        for n in ("bild", "zeigt", "bewegung"):
            d["teile"][0]["stuecke"][1].pop(n)
        (self.o / "hook.json").write_text(json.dumps(d))
        self.assertIn("Einteilung", self.nl("--openart", "9000", code=1))     # sonst gehörten die Bilder zu anderen Sätzen
        self.assertIn("Einteilung", self.nl("--bauen", code=1))
        (self.o / "hook.json").write_text(json.dumps(D))
        self.assertIn("Zu spät", self.nl("--neu", "B05", "--openart", "9000", code=1))
        self.assertIn("Es fehlen Clips", self.nl("--bauen", code=1))
        a = self.auf("--openart", "9000")
        self.assertEqual(a["ids"], [f"V{k}" for k in SZ[8:]])
        self.assertIn("hook_clips.jpg", self.nl("--da", *self.lege(a["ids"])))
        self.assertIn("Weiter: --bauen", self.nl("--openart", "9000"))
        summe = sum(v["credits"] + v.get("vorher", 0) for v in self.gen()["openart"].values())
        self.assertLessEqual(summe, nl.SHORT_OPENART)
        g = self.gen()
        g["openart"]["V01"]["credits"] += nl.SHORT_OPENART - summe
        nl.schreib(self.o / "hook_gen.json", g)
        self.assertIn("Grenze", self.nl("--neu", "V05", "--openart", "9000", code=1))
        self.assertIn("440 ElevenLabs", self.nl("--bauen"))
        s = json.loads((self.o / "short.json").read_text())
        self.assertEqual((s["art"], s["titel"], len(s["saetze"])), ("hook", D["titel"], sum(len(p["stuecke"]) for p in D["teile"])))
        self.assertTrue(all(a[1] < a[2] <= b[1] for a, b in zip(s["saetze"], s["saetze"][1:])))
        self.assertEqual(nl.pruefe_mp4(self.o / "short.mp4", s["dauer"]), [])
        self.assertLess((self.o / "shortpaket.json").stat().st_size, 32 << 20)
        r = subprocess.run([sys.executable, NL, "short", "J1F07"], env={**os.environ, "NL_ROOT": str(self.r)}, capture_output=True, text=True)
        self.assertEqual(r.returncode, 1)                                    # die alte Art überschreibt die neue nicht

    def test_bibeltext_wortgleich(self):
        for i in (1, 2):                                                     # Vers und Figur
            d = copy.deepcopy(D)
            d["teile"][i]["stuecke"][0]["text"] = "«Wo ist denn dein Bruder Abel?»"
            (self.o / "hook.json").write_text(json.dumps(d))
            self.assertIn("nicht wortgleich", self.nl(code=1))
        d = copy.deepcopy(D)
        d["teile"][1] = {"voice": "narr", "stuecke": [dict(D["teile"][1]["stuecke"][0])]}
        (self.o / "hook.json").write_text(json.dumps(d))
        self.assertIn("liest der Vorleser", self.nl(code=1))

    def test_laden(self):
        self.nl("--kaufen", "--rest", "50000")
        self.nl("--session", *(f"{i}=s{i}" for i in range(1, 12)))
        links, media, gens = [], [], []
        for i, w in enumerate(gesprochen(D), 1):
            (self.r / f"s{i}").mkdir()
            (self.r / f"s{i}/t.mp3").write_bytes(b"x" * 9000)
            links.append({"generation_id": f"g{i}", "download_url": f"file://{self.r}/s{i}/t.mp3"})
            media.append({"generation_id": f"g{i}", "words": [dict(text=t, start=a, end=b) for t, a, b in w]})
            gens.append({"id": f"g{i}", "price": {"credits": 40}})
        (self.r / "st.json").write_text(json.dumps({"generation_links": links, "media": media, "generations": gens}))
        self.assertIn("440 ElevenLabs", self.nl("--laden", str(self.r / "st.json")))

    def test_zusaetzlicher_short_auf_englisch(self):
        folge, self.kenn = self.o, "J1F07-de"
        self.o = folge / "de"
        self.o.mkdir()
        shutil.copy(folge / "hook.json", self.o)
        self.assertIn("von der Serie", self.nl(code=1))         # gleiche Sprache wie der vorhandene
        vorher = {p.name for p in folge.iterdir()}
        self.kenn, self.o = "J1F07-en", folge / "en"
        (self.o / "clip").mkdir(parents=True)
        self.d = d = copy.deepcopy(D)
        verse = {"1. Mose 4,9": ["Where is your brother Abel?", "Am I my brother’s keeper?"]}
        d["titel"] = "Does a murderer deserve mercy?"
        d["teile"][0]["stuecke"][0]["text"] = "[tense, fast] Does a murderer deserve mercy?"
        for p in d["teile"]:
            if p["voice"] != "narr":
                p["stelle"] = "1. Mose 4,9"
                p["stuecke"] = [dict(p["stuecke"][0], text=f"«{verse['1. Mose 4,9'][p['voice'] == 'figur']}»")]
        nl.schreib(self.o / "hook.json", d)
        self.assertIn('"ok":true', self.nl())
        z = [json.loads(x) for x in self.nl("--kaufen", "--rest", "50000").splitlines() if x.startswith("{")]
        self.assertEqual([z[i]["args"]["voice_id"] for i in (0, 1)], [nl.STIMMEN_EN["narr"], nl.STIMMEN_EN["vers"]])
        self.assertEqual((z[1]["args"]["prompt"], z[1]["args"]["flow_id"]), ("“Where is your brother Abel?”", "flow1"))
        self.stimmen()
        for _ in range(4):
            self.nl("--da", *self.lege(self.auf("--openart", "9000")["ids"]))
        a = self.nl("--bauen")
        for x in ("northloom/longform/J1F07/en/short.mp4", "longform/J1F07/en/shortpaket.json", 'doc_id "J1F07-en"', "berichte", '"zusatz'):
            self.assertIn(x, a.replace('\\"', '"'))
        texte = []
        alt_r, hk.rendere = hk.rendere, lambda pl, *x: texte.extend(pl["texte"]) or (_ for _ in ()).throw(nl.Fehler("genug"))
        alt_l, nl.LONG = nl.LONG, self.r / "northloom/longform"
        try:
            nl.hook(argparse.Namespace(folge="J1F07-en", bauen=True, **dict.fromkeys(("kaufen", "neu", "rest", "flow", "session", "laden", "openart", "geladen", "da", "fehlt", "probe"))))
        except nl.Fehler as e:
            self.assertEqual(str(e), "genug")
        finally:
            hk.rendere, nl.LONG = alt_r, alt_l
        self.assertEqual({x["stelle"] for x in texte}, {None, "Genesis 4:9"})
        s = json.loads((self.o / "shortpaket.json").read_text())
        self.assertEqual((s["folge"], s["sprache"], s["titel"]), ("J1F07-en", "en", d["titel"]))
        self.assertEqual({p.name for p in folge.iterdir()}, vorher | {"en"})      # der Short der Folge bleibt unberührt
        alt = nl.LONG, nl.ROOT, nl.speichern, nl.lauf
        try:
            pfade = []
            nl.LONG, nl.ROOT = self.r / "northloom/longform", self.r
            nl.lauf = lambda *x, **k: argparse.Namespace(stdout="")
            nl.speichern = lambda p, *x: pfade.extend(p) or (1, "sha")
            nl.repo(argparse.Namespace(folge="J1F07-en", teil=True, pfade=[], nachricht="x", zusatz=None, fuss=""))
            self.assertEqual(nl.short_offen(None), [])
        finally:
            nl.LONG, nl.ROOT, nl.speichern, nl.lauf = alt
        self.assertEqual({"hook.json", "hook_gen.json", "1.mp3"} - {Path(p).name for p in pfade}, set())
        self.assertTrue(all(p.startswith("northloom/longform/J1F07/en/") for p in pfade))
        self.assertTrue(nl.luther("J1F07-de") and not nl.luther("J1F09-de") and nl.ort("J1F09") == nl.LONG / "J1F09")

    def test_papier_stil_ohne_openart(self):
        folge, self.kenn = self.o, "J1F07-de-papier"            # auch in der Sprache, die die Serie als Zeichentrick macht
        self.o = folge / "de-papier"
        self.o.mkdir()
        self.d = d = copy.deepcopy(D)
        nl.schreib(self.o / "hook.json", d)
        self.assertIn("«stil»", self.nl(code=1))
        d["stil"] = "papier"
        del d["figuren"]
        for p in d["teile"]:
            for s in p["stuecke"]:
                if "bild" in s:
                    s["bild"] = s.pop("zeigt")
                    s.pop("bewegung")
        d["teile"][0]["stuecke"][0]["klang"] = [["trompete", 0]]
        nl.schreib(self.o / "hook.json", d)
        self.assertIn("klang ist", self.nl(code=1))
        d["teile"][0]["stuecke"][0]["klang"] = [["donner", 0.1, 0.5]]
        nl.schreib(self.o / "hook.json", d)
        self.assertEqual(self.auf()["openart_rund"], 0)
        self.stimmen()
        self.assertIn("kein OpenArt", self.nl("--openart", "9000", code=1))
        self.assertIn("szenen.js fehlt", self.nl("--probe", code=1))
        welt = "import * as K from '/kit.js';const A=K.welt(),m=K.mensch({robe:'#3a6fb0'});A.add(m.G);export const szenen={};for(const k of KENN)szenen[k]=({mund})=>{m.at(0,0,0).face(1,mund);K.nah(m);return A};"
        (self.o / "szenen.js").write_text(welt.replace("KENN", json.dumps(SZ[:-1])))
        self.assertIn(f"fehlen die Szenen {SZ[-1]}", self.nl("--probe", code=1))
        (self.o / "szenen.js").write_text(welt.replace("KENN", json.dumps(SZ)))
        self.nl("--probe", "1", "20")
        self.assertGreater((self.o / "hook_bogen.jpg").stat().st_size, 5000)
        import papier
        pl = hk.zeitplan(d, gesprochen(d))
        js = papier.plan_js(pl, d, np.zeros(int((pl["lang"] + 1) * hk.SR), np.float32))
        self.assertEqual([x["k"] for x in js["szenen"]], SZ)
        self.assertTrue(all(a["a"] < a["b"] <= b["a"] for a, b in zip(js["worte"], js["worte"][1:])))
        self.assertEqual({x["figur"] for x in js["szenen"]}, {True, False})
        alt = papier.node, papier.subprocess.run, nl.LONG, nl.ROOT
        try:                                                    # Bilder ersetzen, damit der Test kurz bleibt; Ton, Film und Paket sind echt
            class Fertig:
                returncode = 0
                def communicate(self): return "", ""
            def node(ordner, plan, ziel, breite, was):
                i, n = map(int, was.split(":")[1:])
                if i == 0:
                    subprocess.run(f"ffmpeg -v error -f lavfi -i color=c=blue:s=1080x1920:r=30 -frames:v {round(pl['lang'] * 30) + 2} -start_number 0 {ziel}/%05d.jpg", shell=True, check=True)
                return Fertig()
            papier.node, nl.LONG, nl.ROOT = node, self.r / "northloom/longform", self.r
            nl.hook(argparse.Namespace(folge=self.kenn, bauen=True, **dict.fromkeys(("kaufen", "neu", "rest", "flow", "session", "laden", "openart", "geladen", "da", "fehlt", "probe"))))
        finally:
            papier.node, _, nl.LONG, nl.ROOT = alt
        s = json.loads((self.o / "shortpaket.json").read_text())
        self.assertEqual((s["folge"], s["stil"], s["sprache"], s["art"]), (self.kenn, "papier", "de", "hook"))
        self.assertEqual([nl.basis(k) for k in ("J1F03-en-papier", "J1F03-de", "J1F03")], ["J1F03"] * 3)
        self.assertTrue(nl.englisch("J1F03-en-papier") and not nl.englisch("J1F03-de-papier"))


if __name__ == "__main__":
    unittest.main()
