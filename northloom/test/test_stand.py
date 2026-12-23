"""python3 northloom/test/test_stand.py"""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import stand

Z = lambda nr, datum, credits, status: [nr, datum, "Mi", "Bibel", f"Titel {nr}", "1. Mose 1", "B", credits, status]


class Stand(unittest.TestCase):
    def test_bericht(self):
        t = stand.bericht([Z("Folge 1", "2026-12-14", 6100, "veröffentlicht 14.12.2026 https://www.youtube.com/watch?v=abc"), Z("Folge 2", "2026-12-16", 7000, "geplant"),
                           Z("Folge 3", "2027-01-20", 5000, "geplant"), Z("Folge 4", "2026-12-17", 900, "gestrichen")], "2026-12-16", 10000, "2027-01-14")
        self.assertIn("FÄLLIG   J1F02", t)
        self.assertIn("geplant 7000, danach 3000", t)
        self.assertIn("mit Video: 1, geplant: 2", t)
        self.assertNotIn("J1F04", t)


unittest.main()
