"""Shorts offline: python3 northloom/test/test_short.py  (0 Credits)"""
import json, os, subprocess, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import short as sh
import nl

S = lambda *l: [dict(szene=k, a=a, b=b, text=t, teile=[[a, b, t]]) for k, a, b, t in l]


class Short(unittest.TestCase):
    def test_saetze(self):
        self.assertEqual(sh.saetze_text("[warm] Gott sprach: «Es werde Licht. Und es ward Licht.» [pause] Schön? Ja!"), ["Gott sprach: «Es werde Licht.", "Und es ward Licht.»", "Schön?", "Ja!"])

    def test_teile_lueckenlos(self):
        t = "Er ist wie ein Refrain: Gott arbeitet Schritt für Schritt, mit Ruhe und mit Plan, und niemand treibt ihn an."
        r = sh.teile(t, 10, 20)
        self.assertEqual(" ".join(x[2] for x in r), t)
        self.assertEqual((r[0][0], r[-1][1]), (10, 20))
        self.assertTrue(all(a[1] == b[0] for a, b in zip(r, r[1:])))

    def test_grenzen_auf_pausen(self):
        r = sh.verteile(["a" * 100, "b" * 50, "c" * 100], 0, 25.8, [(4, 4.2), (10, 10.4), (15.4, 15.8), (20, 20.2)])
        self.assertEqual(r, [(0, 10), (10.4, 15.4), (15.8, 25.8)])

    def test_ohne_pausen_nach_laenge(self):
        self.assertEqual(sh.verteile(["aa", "aa"], 0, 10, []), [(0, 5), (5, 10)])

    def test_material_genau(self):
        m = {"01": {"dauer": 30, "cues": [[0, 5, "Am Anfang"], [5, 9, "war ein Garten."], [10, 29, "Was nun?"]]}}
        import schnitt as sn
        r = sh.aus_material(sn.standard(m), m)
        self.assertEqual([x["text"] for x in r], ["Am Anfang war ein Garten.", "Was nun?"])
        self.assertAlmostEqual(r[0]["a"], 9.7)

    def test_vorschlag_regel(self):
        s = S(("01", 0, 30, "In der letzten Folge war Licht."), ("02", 40, 50, "Und dann kam er."), ("02", 50, 60, "Was heisst Odem?"), ("02", 60, 84, "Odem heisst Atem."), ("03", 90, 125, "Lass uns beten. Amen."))
        self.assertEqual(sh.vorschlag(s), (2, 3))
        self.assertIsNone(sh.vorschlag(S(("01", 0, 5, "Kurz."))))

    def test_pruefung(self):
        s = S(("01", 0, 30, "A."), ("01", 31, 80, "B."))
        self.assertEqual(nl.pruefe_short(s, 0, 0, "Was ist das?"), [])
        for i, j, t in ((0, 1, "abc"), (1, 0, "abc"), (0, 9, "abc"), (True, 0, "abc"), (0, 0, "Strasse ß"), (0, 0, "a\nbcd"), (0, 0, None)):
            self.assertTrue(nl.pruefe_short(s, i, j, t), (i, j, t))

    def test_untertitel_im_bild(self):
        """Neue Optik brennt Untertitel ein, auch wenn die Szenendateien fehlen: der Short schneidet sie weg."""
        self.assertEqual([nl.untertitel_im_bild(f"J1F0{i}") for i in range(1, 6)], [False] * 4 + [True])

    def test_echte_folgen(self):
        """Folge 1 bis 5: Datei, Sätze und Ausschnitt passen zusammen."""
        for i in range(1, 6):
            o = nl.LONG / f"J1F0{i}"; d = json.loads((o / "short.json").read_text())
            s = d["saetze"]
            self.assertTrue(all(a[1] < a[2] <= b[1] + 0.01 for a, b in zip(s, s[1:])), i)
            self.assertEqual(nl.pruefe_mp4(o / "short.mp4", d["dauer"]), [])
            self.assertTrue(20 <= d["dauer"] <= 59)


if __name__ == "__main__":
    unittest.main()
