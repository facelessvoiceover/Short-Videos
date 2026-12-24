#!/usr/bin/env python3
"""Leben im Ölbild (Besitzer 24.12.2026: Gratis-Bewegung gilt für alle künftigen Folgen). 0 Credits, nur Rechenzeit.
Der Agent nennt pro Bild ein paar Punkte (bewegung.json), der Code schneidet aus (Segment Anything), misst, prüft und rendert.
Wichtigste Regel: Im Zweifel bleibt etwas still. Feste Dinge bewegen sich nie, Köpfe werden nie verbogen, ein Fehler hier hält nie eine Folge auf.

  python3 leben.py raster <Folge>                         Bilder mit Koordinaten -> bewegung_raster_*.jpg
  python3 leben.py lupe <Folge> NN x0,y0,x1,y1            Ausschnitt gross mit Koordinaten -> bewegung_lupe.jpg
  python3 leben.py masken <Folge> [NN ...]                bewegung.json -> material/bew.json, material/bew_NN.npz, bewegung_kontrolle_*.jpg
episode2.py ruft clips() auf. Koordinaten immer im 1280x720-Bild.

bewegung.json: {"03": {"himmel": [[x,y]], "sterne": 1, "wasser": [[x,y]], "wasser_nicht": [[x,y]], "fall": [[x,y]], "laub": [Vieleck], "blumen": [Vieleck],
 "kerzen": [[x, y unten, Höhe der Flamme]] (auch Öllampe, Fackel), "feuer": [[x, y unten, Höhe]] (Lagerfeuer, Herd), "schein": [[x,y,r]], "licht": [x,y], "personen": [[Brust x,y,rx,ry]],
 "tiere": [{"name": "esel", "koerper": [[x,y]], "nicht": [[x,y]], "box": [x0,y0,x1,y1], "kopf": Vieleck knapp um den ganzen Kopf samt Ohren und Hörnern, "gelenk": [x,y],
            "ohren": [[ansatz x,y, spitze x,y]], "hoerner": [[ansatz x,y, spitze x,y]], "augen": [[x,y]], "grast": 1, "vogel": 1, "gleitet": [px/s, px/s]}]}}
Alles ist freiwillig. Modelle: Segment Anything vit_b und Depth Anything V2 small (ONNX, GitHub-Releases)."""
import json, multiprocessing, os, subprocess, sys, tempfile, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import bewegung as bw
import tiere

W, H, FPS, S, TAU = bw.W, bw.H, bw.FPS, bw.S, bw.TAU
MODELLE = Path(os.environ.get("NL_MODELLE") or Path.home() / ".cache/northloom")
_REMBG = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/"
QUELLEN = {"depth.onnx": "https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx",
           "encoder.onnx": _REMBG + "vit_b-encoder-quant.onnx", "decoder.onnx": _REMBG + "vit_b-decoder-quant.onnx"}
FARBEN = {"wasser": (255, 80, 0), "fall": (255, 255, 0), "himmel": (255, 0, 200), "laub": (0, 220, 255), "blumen": (0, 140, 255), "person": (0, 0, 255)}
FRISCH = multiprocessing.get_context("spawn")                        # nie fork: nach den Modellen laufen Threads, ein abgezweigter Prozess bliebe hängen
FRIST = 45 * 60                                                      # so lange darf das Rendern der Bewegung höchstens dauern


def bildpfad(o, k):
    p = Path(o) / f"i/{k}.png"
    return p if p.exists() else Path(o) / f"material/{k}.jpg"


def bild(o, k):
    return cv2.resize(cv2.imread(str(bildpfad(o, k))), (1280, 720), interpolation=cv2.INTER_AREA)


def abdruck(im):
    """Winziges Graubild: passt es nicht mehr, wurde das Bild getauscht und die alten Masken gelten nicht."""
    return cv2.resize(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (16, 9), interpolation=cv2.INTER_AREA).ravel().tolist()


def vieleck(polys):
    m = np.zeros((720, 1280), np.uint8)
    for p in polys or []: cv2.fillPoly(m, [np.int32(p)], 1)
    return m > 0


# ------------------------------------------------------------ Ausschneiden
class Schere:
    def __init__(self):
        import onnxruntime as ort
        MODELLE.mkdir(parents=True, exist_ok=True)
        for n, u in QUELLEN.items():
            z = MODELLE / n
            if not z.exists():
                subprocess.run(["curl", "-fsSL", "--retry", "3", "-m", "600", "-o", f"{z}.teil", u], check=True); os.replace(f"{z}.teil", z)
        so = ort.SessionOptions(); so.intra_op_num_threads = os.cpu_count() or 1
        self.depth, self.enc, self.dec = (ort.InferenceSession(str(MODELLE / n), so) for n in ("depth.onnx", "encoder.onnx", "decoder.onnx"))

    def lade(self, im):
        x = cv2.resize(im, (518, 518), interpolation=cv2.INTER_AREA)[..., ::-1] / 255.
        x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype("f")
        d = self.depth.run(None, {self.depth.get_inputs()[0].name: x})[0].squeeze(); self.D = cv2.resize((d - d.min()) / (np.ptp(d) + 1e-6), (1280, 720)).astype("f")
        x = cv2.resize(im[..., ::-1], (1024, 576), interpolation=cv2.INTER_AREA).astype("f")
        y = np.zeros((1024, 1024, 3), "f"); y[:576] = (x - np.float32([123.675, 116.28, 103.53])) / np.float32([58.395, 57.12, 57.375])
        self.e = self.enc.run(None, {"x": y.transpose(2, 0, 1)[None]})[0]

    def __call__(self, pos, neg=(), box=None):
        P = [*pos, *neg]; L = [1] * len(pos) + [0] * len(neg)
        if box: P += [box[:2], box[2:]]; L += [2, 3]
        else: P += [(0, 0)]; L += [-1]
        m, iou, _ = self.dec.run(None, dict(image_embeddings=self.e, point_coords=(np.float32(P) * .8)[None], point_labels=np.float32(L)[None],
                                            mask_input=np.zeros((1, 1, 256, 256), "f"), has_mask_input=np.zeros(1, "f"), orig_im_size=np.float32([855, 1280])))
        return m[0, 0, :720] > 0, float(iou.max())


def putz(m, mn=150):
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, l, s, _ = cv2.connectedComponentsWithStats(m)
    return np.isin(l, [i for i in range(1, n) if s[i, 4] >= mn])


def auge(im, x, y):
    """Sitz und Grösse des Auges messen: dunkler Fleck nahe beim genannten Punkt. Ohne klaren Fleck: kein Lidschlag."""
    g = cv2.GaussianBlur(im.astype("f").mean(2), (0, 0), .8); x, y = int(x), int(y); R = 9; a, b = max(0, y - R), max(0, x - R); f = g[a:y + R + 1, b:x + R + 1]
    if f.shape != (2 * R + 1, 2 * R + 1): return None
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; j = np.argmin(f + 2.2 * np.hypot(xx, yy)); py, px = np.unravel_index(j, f.shape); um = np.median(f)
    if um - f[py, px] < 22: return None
    n, l, s, c = cv2.connectedComponentsWithStats((f < (um + f[py, px]) / 2).astype(np.uint8)); i = l[py, px]
    if not i or s[i, 2] > 15 or s[i, 3] > 12 or s[i, 0] == 0 or s[i, 1] == 0 or s[i, 0] + s[i, 2] == f.shape[1] or s[i, 1] + s[i, 3] == f.shape[0]: return None
    return [round(b + float(c[i, 0]), 1), round(a + float(c[i, 1]), 1), max(3., round(s[i, 2] * .62, 1)), max(2.4, round(s[i, 3] * .62, 1))]


def tier(sam, im, q, weg):
    """Ein Tier ausschneiden und seine Gelenke mit vorsichtigen Winkeln füllen. Gibt (Angaben, Alpha) oder (None, Grund)."""
    m, iou = sam(q["koerper"], q.get("nicht", ()), q.get("box"))
    if q.get("box"):
        x0, y0, x1, y1 = [int(v) for v in q["box"]]; b = np.zeros_like(m); b[max(0, y0 - 3):y1 + 3, max(0, x0 - 3):x1 + 3] = 1; m &= b
    n, l, s, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); m = np.isin(l, [j for j in range(1, n) if s[j, 4] > 25]); fl = int(m.sum())
    if fl < 120 or fl > 330000 or iou < .72: return None, f"nicht sauber erkannt (Güte {iou:.2f}, {fl} Punkte)"
    if not all(cv2.dilate(m.astype(np.uint8), np.ones((9, 9)))[min(719, int(y)), min(1279, int(x))] for x, y in q["koerper"]): return None, "Körperpunkt liegt ausserhalb des Umrisses"
    if q.get("kopf"):                                                # Ohren, Hörner und Nase holt ein zweiter Schnitt nur für den Kopf, sonst blieben sie stehen
        k = vieleck([q["kopf"]]); kp = np.float32(q["kopf"]); d = cv2.distanceTransform(k.astype(np.uint8), cv2.DIST_L2, 5); y, x = np.unravel_index(int(d.argmax()), d.shape)
        p = [(x, y)] + [((a + c) / 2, (b + e) / 2) for a, b, c, e in [*q.get("ohren", []), *q.get("hoerner", [])]]
        m2, i2 = sam(p, q.get("nicht", ()), [*kp.min(0) - 2, *kp.max(0) + 2]); rand = cv2.dilate(k.astype(np.uint8), np.ones((9, 9))) > 0
        if i2 > .72: m |= m2 & rand
        for a, b, c, e in q.get("hoerner", []): m |= sam([((a + c) / 2, (b + e) / 2), (a + .8 * (c - a), b + .8 * (e - b))])[0] & rand
    if weg is not None: m &= ~weg
    ys, xs = np.nonzero(m); h, w = np.ptp(ys), np.ptp(xs); z = {"name": q["name"], "eng": 1, "eng_px": 3, "hinter": "weich"}; warn = []
    vogel = q.get("vogel")
    if q.get("gleitet"):                                             # kleiner Vogel weit weg: segelt als Ganzes, ohne Flügelschlag
        if max(h, w) > 70: return None, "fliegender Vogel zu gross fürs Segeln, bleibt still"
        z.update(flug={"v": [float(np.clip(v, -14, 14)) for v in q["gleitet"]], "hz": 1.7, "kraft": 14, "schlaege": [2, 5], "pause": [1.4, 2.4], "gleiten": 1, "neigung": .3}); z.pop("eng")
        return z, cv2.GaussianBlur(m.astype("f"), (0, 0), .8), warn
    d = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)
    if q.get("kopf"):
        k = vieleck([q["kopf"]]); im_tier = (k & m).sum() / max(1, k.sum()); gr = float(np.sqrt(k.sum()))
        gx, gy = q.get("gelenk") or [float(v) for v in np.argwhere(k).mean(0)[::-1]]; ferne = max(np.hypot(px - gx, py - gy) for px, py in q["kopf"])
        nah = m[max(0, int(gy) - 6):int(gy) + 7, max(0, int(gx) - 6):int(gx) + 7].any()
        if im_tier < .8 or not nah: warn.append(f"Kopf passt nicht zum Umriss ({im_tier:.0%}), bleibt still")
        else:
            d = d * ~cv2.dilate(k.astype(np.uint8), np.ones((int(gr * .8) | 1,) * 2)).astype(bool)
            hals = float(np.clip(.75 * gr, 8, 55)); grad = float(np.clip(np.degrees(min(7, .085 * ferne) / ferne), 1.5, 5.))    # Nase höchstens 7 px
            z["schaedel"] = [{"poly": q["kopf"], "gelenk": [gx, gy], "hals": hals, "grad": round(grad, 1), "seit": 0 if q.get("grast") else round(min(1.6, gr / 25), 1)}]
            z.update(takt=1.9, dauer=.12) if vogel else z.update(takt=3.4 if gr > 60 else 2.8, dauer=1. if gr > 90 else .7)
            if q.get("grast"): z["grasen"] = round(min(2., gr / 22), 1)
            for ax, ay, sx, sy in q.get("ohren", []):
                if np.hypot(sx - ax, sy - ay) >= 9 and k[int(np.clip(ay, 0, 719)), int(np.clip(ax, 0, 1279))]: z.setdefault("ohren", []).append([ax, ay, sx, sy, 13 if sx >= ax else -13])
                else: warn.append("ein Ohr bleibt still (zu klein oder Ansatz nicht im Kopf)")
            for x, y in q.get("augen", []):
                a = auge(im, x, y)
                if a: z.setdefault("augen", []).append(a)
                else: warn.append(f"Auge bei {x},{y} nicht klar, kein Lidschlag")
    y, x = np.unravel_index(int(d.argmax()), d.shape); r = float(d[y, x])
    if r > 6: z["atem"] = [[int(x), int(y), round(min(r * 1.1, 70), 1), round(min(r * .9, 50), 1), round(float(np.clip(r / 32, .4, 1.4)), 2)]]; z["atemzug"] = 1.3 if vogel else 3.4 if r > 50 else 2.5
    return z, cv2.GaussianBlur(m.astype("f"), (0, 0), .8), warn


def masken(o, nur=()):
    """bewegung.json auswerten. Schreibt material/bew.json, material/bew_NN.npz und die Kontrollbilder. Gibt die Hinweise zurück."""
    o = Path(o); spez = json.loads((o / "bewegung.json").read_text(encoding="utf-8")); mat = o / "material"; mat.mkdir(exist_ok=True)
    fertig = json.loads((mat / "bew.json").read_text()) if (mat / "bew.json").exists() else {}; sam = Schere(); hinweise = []
    for k in [k for k in fertig if k not in spez]: del fertig[k]
    for k, q in sorted(spez.items()):
        if nur and k not in nur: continue
        if not bildpfad(o, k).exists(): hinweise.append(f"{k}: Bild fehlt"); continue
        try:
            fertig[k], M, hin = szene_masken(sam, bild(o, k), q); hinweise += [f"{k}: {h}" for h in hin]
            np.savez_compressed(mat / f"bew_{k}.npz", **M)
        except Exception as e: fertig.pop(k, None); hinweise.append(f"{k}: bleibt still ({type(e).__name__}: {e})")
    (mat / "bew.json").write_text(json.dumps(fertig, ensure_ascii=False), encoding="utf-8")
    ks = [k for k in sorted(fertig) if not nur or k in nur]
    with ProcessPoolExecutor(os.cpu_count() or 1, mp_context=FRISCH) as ex: erg = list(ex.map(kontrolle, [str(o)] * len(ks), ks))
    for alt in o.glob("bewegung_kontrolle_*.jpg"): alt.unlink()
    for i in range(0, len(ks), 4): cv2.imwrite(str(o / f"bewegung_kontrolle_{i // 4 + 1}.jpg"), np.vstack([z for _, z in erg[i:i + 4]]), [1, 86])
    for k, (aus, _) in zip(ks, erg):
        if aus: fertig.pop(k); hinweise.append(f"{k}: bleibt still, {aus} Bildpunkte ausserhalb der erlaubten Flächen bewegen sich")
    (mat / "bew.json").write_text(json.dumps(fertig, ensure_ascii=False), encoding="utf-8")
    return sorted(fertig), hinweise


def szene_masken(sam, im, q):
    sam.lade(im); D = sam.D; M, c, hin = {}, {"staub": 0}, []; nix = np.zeros((720, 1280), bool)

    def flaeche(name, neg=()):
        r = nix.copy()
        for p in q.get(name, []):
            m, i = sam([p], neg)
            if i < .7: hin.append(f"{name} bei {p[0]},{p[1]} unsicher, weggelassen")
            else: r |= m
        return r
    laub, blumen = vieleck(q.get("laub")), vieleck(q.get("blumen"))
    himmel = flaeche("himmel", q.get("himmel_nicht", ())) & (D < .09)
    n, l, z, _ = cv2.connectedComponentsWithStats((~himmel).astype(np.uint8), connectivity=4)
    himmel |= np.isin(l, [i for i in range(1, n) if z[i, 4] < 2500 and z[i, 0] > 0 and z[i, 1] > 0 and z[i, 0] + z[i, 2] < 1280])   # Stern, Mond, Sonne: rundum Himmel
    luecke = np.zeros(1280, int); offen = np.ones(1280, bool)
    for y in range(720):                                             # Himmel hängt immer von oben her zusammen: Dunst zwischen Hügeln ist Landschaft und bleibt still
        luecke = np.where(himmel[y] | laub[y], 0, luecke + 1); offen &= (luecke < 5) | (y < 5); himmel[y] &= offen
    if himmel.any(): himmel = cv2.morphologyEx(himmel.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))) > 0
    himmel = cv2.morphologyEx(himmel.astype(np.uint8), cv2.MORPH_OPEN, np.ones((1, 41))) > 0            # schmale Zungen in Hügel oder Dächer hinein sind Landschaft
    wasser, fall = flaeche("wasser", q.get("wasser_nicht", ())), flaeche("fall", q.get("wasser_nicht", ())); person = nix.copy(); T = []; fest = nix.copy(); belegt = nix.copy()
    for x, y, rx, ry in q.get("personen", []):
        m, i = sam([(x, y)])
        if i < .7 or m.sum() > 300000: hin.append(f"Person bei {x},{y} unsicher, bleibt still")
        else: person |= m; c.setdefault("atem", []).append([x, y, rx, ry, 1.2])
    for j, t in enumerate(q.get("tiere", [])):
        t = {"name": f"t{j}", **t}; andere = vieleck([u["kopf"] for i, u in enumerate(q["tiere"]) if i != j and u.get("kopf")]) & ~vieleck([t["kopf"]] if t.get("kopf") else [])
        e = tier(sam, im, t, (cv2.dilate(andere.astype(np.uint8), np.ones((5, 5))) > 0) | belegt)
        if e[0] is None: hin.append(f"{t['name']}: {e[1]}"); continue
        z, a, warn = e; hin += [f"{t['name']}: {w}" for w in warn]
        if "schaedel" not in z and "atem" not in z and "flug" not in z: continue
        z["name"] = f"t{j}"; T.append(z); belegt |= a > .3; M[f"t{j}"] = (a * 255).astype(np.uint8); fest |= cv2.dilate((a > .05).astype(np.uint8), np.ones((9, 9))) > 0
    fest |= cv2.dilate(person.astype(np.uint8), np.ones((7, 7))) > 0; wasser &= ~fest; fall &= ~fest; himmel &= ~fest & ~wasser
    wasser |= fall
    M.update(wasser=putz(wasser), fall=putz(fall), himmel=putz(himmel & ~laub, 2000), luft=himmel, laub=laub & ~himmel & ~fest & ~wasser, blumen=blumen & ~himmel & ~fest & ~laub & ~wasser, person=person & ~wasser)
    M = {k: m for k, m in M.items() if m.any()}
    if "fall" in M:
        n, l, s, _ = cv2.connectedComponentsWithStats(M["fall"].astype(np.uint8))
        c["fluss"] = [{"box": [int(max(0, s[i, 0] - 4)), int(max(0, s[i, 1] - 4)), int(min(1280, s[i, 0] + s[i, 2] + 4)), int(min(720, s[i, 1] + s[i, 3] + 4))], "v": [0, float(np.clip(s[i, 3] * .6, 35, 70))]} for i in range(1, n)]
    if q.get("sterne") and himmel.any(): c["sterne"] = 1
    feuer = []
    for art, (x, y, h) in [("feuer", f) for f in q.get("feuer", [])] + [("kerze", f) for f in q.get("kerzen", [])]:
        f = im[int(max(0, y - 1.1 * h)):int(y) + 2, int(max(0, x - .3 * h - 2)):int(x + .3 * h + 3)]
        if f.size and (f[..., 2] > 215).any(): feuer.append([x, y, h, int(art == "feuer")])
        else: hin.append(f"keine helle Flamme bei {x},{y}")
    if feuer: c["flammen"] = feuer
    if q.get("schein"): c["schein"] = q["schein"]
    if q.get("licht"):
        x, y = q["licht"]; c["licht"] = {"x": x, "y": y, "strahl": 45, "weite": .26, "schein": 40}; c["sonne_fest"] = [[x, y, 45]]; c["staub"] = 40
    elif any(f[3] for f in feuer): c["staub"] = 20
    c["tiere"] = T; c["abdruck"] = abdruck(im); M["tiefe"] = (cv2.resize(D, (320, 180), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8)
    return c, M, hin


# ------------------------------------------------------------ Bewegen
class Leben(bw.Bewegung):
    """Wie Bewegung, aber ohne Kamera (die Skizze steht still) und nur dort gerechnet, wo sich etwas bewegt."""
    def __init__(self, o, k, dauer):
        o = Path(o); c = json.loads((o / "material/bew.json").read_text())[k]; z = np.load(o / f"material/bew_{k}.npz")
        if np.abs(np.float32(abdruck(bild(o, k))) - np.float32(c.pop("abdruck"))).mean() > 4: raise ValueError("Bild wurde getauscht, Masken passen nicht mehr")
        st = c.pop("sterne", None); tiere.DAUER = max(10., float(dauer))
        with tempfile.TemporaryDirectory() as d:
            cv2.imwrite(f"{d}/b.png", cv2.imread(str(bildpfad(o, k)))); np.save(f"{d}/d.npy", z["tiefe"].astype("f") / 255)
            np.savez(f"{d}/m.npz", **{n: z[n] for n in z.files if n not in ("tiefe",) and z[n].dtype == bool}); np.savez(f"{d}/t.npz", **{n: z[n] for n in z.files if z[n].dtype != bool and n != "tiefe"})
            super().__init__({**c, "bild": "b.png", "tiefe": "d.npy", "masken": "m.npz", "tiermasken": "t.npz"}, d, dauer)
        self.still = cv2.resize(cv2.imread(str(bildpfad(o, k))), (W, H), interpolation=cv2.INTER_CUBIC)
        if st:
            hell = np.clip((self.lum - cv2.GaussianBlur(self.lum, (0, 0), 6) - 14) / 30, 0, 1) * bw.rein(self.M["himmel"], 8); self.himmel = self.himmel * 0
            self.sterne = cv2.GaussianBlur(cv2.dilate(hell.astype("f"), np.ones((5, 5))), (0, 0), 1.5) * self.M["himmel"]; r = np.random.default_rng(5)
            self.sph = cv2.resize(r.uniform(0, TAU, (H // 60 + 1, W // 60 + 1)).astype("f"), (W, H), interpolation=cv2.INTER_NEAREST)
        self.zonen = []
        pers = sum((m * a for m, a in self.atem), np.zeros((H, W), "f"))
        for art, g in (("wasser", self.wasser), ("wind", self.wind), ("himmel", self.himmel), ("atem", pers)):
            n, l, s, _ = cv2.connectedComponentsWithStats(cv2.dilate((np.abs(g) > .004).astype(np.uint8), np.ones((31, 31))))
            for i in range(1, n):
                r = np.s_[s[i, 1]:s[i, 1] + s[i, 3], s[i, 0]:s[i, 0] + s[i, 2]]; self.zonen.append((art, r, np.where(l[r] == i, g[r], 0).astype("f")))
        self.kerzen = [self.kerze(*f) for f in c.get("flammen", [])]
        self.lampen = [self.ausschnitt(x, y, r, r) for x, y, r in c.get("schein", [])]

    def ausschnitt(self, x, y, rx, ry):
        r = np.s_[int(max(0, (y - 2 * ry) * S)):int(min(H, (y + 2 * ry) * S)), int(max(0, (x - 2 * rx) * S)):int(min(W, (x + 2 * rx) * S))]
        d = np.hypot((bw.XX[r] - x * S) / (rx * S), (bw.YY[r] - y * S) / (ry * S)); return r, (np.exp(-d * d * 1.2) * tiere.st((2 - d) / .7))[..., None].astype("f")

    def kerze(self, x, y, h, gross):
        """Flamme als Lichtschicht über unbewegtem Hintergrund. Klein = Kerze (ruhig), gross = Feuer (lebhaft)."""
        b = .75 * h if gross else max(.5 * h, 9); r = np.s_[int(max(0, (y - 1.35 * h) * S)):int(min(H, (y + .12 * h + 2) * S)), int(max(0, (x - b) * S)):int(min(W, (x + b) * S))]
        F = self.im[r]; hell = ((F[..., 2] > 200) & (F[..., 1] > 105)).astype(np.uint8); n, l, s, m = cv2.connectedComponentsWithStats(hell); gut = np.zeros_like(hell)
        for i in range(1, n):
            if gross or abs(s[i, 0] + s[i, 2] / 2 - F.shape[1] / 2) < .3 * h * S and s[i, 1] + s[i, 3] / 2 < 1.4 * h * S: gut |= (l == i).astype(np.uint8)
        gut[int(min(H, y * S)) - r[0].start:] = 0; q = int(max(3, .05 * h * S)) | 1; g = cv2.dilate(gut, np.ones((q, q)))
        leer = cv2.inpaint(F.clip(0, 255).astype(np.uint8), g, 5, cv2.INPAINT_TELEA).astype("f"); rand = np.minimum.reduce([bw.XX[r] - r[1].start, r[1].stop - 1 - bw.XX[r], bw.YY[r] - r[0].start]) / (6 * S)
        a = cv2.GaussianBlur(g.astype("f"), (0, 0), max(.8, .012 * h * S)) * np.clip(rand, 0, 1); schicht = np.maximum(F - leer, 0) * a[..., None]
        fh = np.clip((y * S - bw.YY[r]) / (h * S), 0, 1.2); return r, F - schicht, schicht.astype("f"), fh.astype("f"), h, gross, self.ausschnitt(x, y - .5 * h, max(40, 1.5 * h), max(34, 1.2 * h)), float(np.random.default_rng(int(x * 7 + y)).uniform(0, 40))

    def szene(self, t):
        t = float(t); src = self.im.copy(); gl = None
        for r, ohne, *_ in self.kerzen: src[r] = ohne
        for m, nur, a, b, e, g, v, T in self.fluss:
            res = 0
            for k in (0, 1 / 3, 2 / 3):
                p = (t / T + k) % 1; mx = bw.XX[a:b, e:g] - e - v[0] * S * T * (p - .5); my = bw.YY[a:b, e:g] - a - v[1] * S * T * (p - .5)
                res = res + cv2.remap(nur, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) * (1 - np.cos(TAU * p)) / 3
            src[a:b, e:g] = src[a:b, e:g] * (1 - m) + res * m
        if self.sterne is not None: src *= (1 + self.sterne * (.1 + .6 * np.sin(2.1 * t + self.sph) * np.sin(1.3 * t + 2 * self.sph)))[..., None]
        out = src.copy()
        for art, r, g in self.zonen:
            X, Y = bw.XX[r], bw.YY[r]; roh = src
            if art == "wasser":
                k = .35 + 1.1 * (Y / H); dx = (2.6 * np.sin(Y * .110 / k + X * .006 + 2.3 * t) + 1.8 * np.sin(Y * .063 / k - X * .011 - 1.7 * t)) * k * g; dy = (1.3 * np.sin(X * .021 / k + Y * .05 + 2. * t) + .9 * np.sin(X * .037 / k - 2.7 * t)) * k * g
                gl = g * np.sin(Y * .19 / k + X * .013 + 3.1 * t) * np.sin(X * .028 / k - Y * .06 - 2.2 * t) * np.clip((self.lum[r] - 50) / 130, 0, 1) * .42
            elif art == "wind":
                boe = .65 + .35 * np.sin(.7 * t); dx = g * boe * (3.4 * np.sin(1.5 * t + X * .0065 + Y * .004) + 1.5 * np.sin(3.1 * t + X * .021 - Y * .017)); dy = g * boe * (1.8 * np.sin(1.9 * t + X * .009 - Y * .006) + np.sin(3.7 * t - X * .019 + Y * .023))
            elif art == "himmel": dx = -g * min(3., 30 / self.T) * (t - self.T / 2); dy = 0 * dx
            else: dy = g * np.sin(TAU * t / 4.6); dx = 0 * dy
            neu = cv2.remap(roh, (X + dx).astype("f"), (Y + dy).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
            if gl is not None: neu = neu * (1 + gl)[..., None]; gl = None
            da = (g != 0); out[r][da] = neu[da]
        for r, ohne, schicht, fh, h, gross, (rs, gs), p in self.kerzen:
            u = t + p; k = h / 170 if gross else max(h / 170, .1); X, Y = bw.XX[r], bw.YY[r]; f = (.12 + fh) * fh ** (.3 if gross else 1)
            if gross:
                fx = f * k * (9 * np.sin((Y * .035 + X * .01) / k + 9.5 * u) + 6 * np.sin((Y * .071 - X * .03) / k + 14 * u)); fy = f * k * (13 * np.sin((X * .045 + Y * .012) / k + 7.3 * u) + 9 * np.sin((X * .085 - Y * -.03) / k - 11.1 * u))
            else: b = .75 * np.sin(1.9 * u) * np.sin(.83 * u + 1) + .25 * np.sin(5.3 * u); fx = -.13 * h * S * b * fh ** 1.6; fy = fh * h * S * .05 * (np.sin(3.1 * u) + .5 * np.sin(7.7 * u))
            fl = .5 * np.sin(7.1 * u) * np.sin(3.3 * u + 1) + .3 * np.sin(12.7 * u + 2) + .2 * np.sin(19.1 * u); fl = fl if gross else .45 * fl
            out[rs] *= 1 + gs * (.02 + .11 * fl) * np.float32([.55, .85, 1.15])
            out[r] += cv2.remap(schicht, (X - r[1].start + fx).astype("f"), (Y - r[0].start + fy).astype("f"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * (.97 + .06 * fl)
        for i, (r, g) in enumerate(self.lampen): u = t + 7 * i; out[r] *= 1 + g * .07 * (.6 * np.sin(2.3 * u) * np.sin(1.1 * u + 1) + .4 * np.sin(6.1 * u)) * np.float32([.6, .85, 1.1])
        for z in self.tiere: z.male(out, t)
        return out.clip(0, 255)

    def frame(self, t):
        out = self.szene(t); add = None
        if self.c.get("licht"):
            L = self.c["licht"]; a = self.la; ray = np.clip(.5 + .28 * np.sin(17 * a + .35 * t) + .25 * np.sin(29 * a - .5 * t + 1) + .2 * np.sin(47 * a + .3 * t + 2), 0, 1)
            g = (ray * np.exp(-self.lr / L["weite"]) * L["strahl"] + np.exp(-(self.lr / .07) ** 2) * L["schein"]) * (1 + .18 * np.sin(.9 * t))
            add = cv2.resize(g.astype("f"), (W, H))[..., None] * (1 - .6 * self.D[..., None]) * np.float32([.42, .78, 1.])
        if self.c.get("staub"):
            add = np.zeros((H, W, 3), "f") if add is None else add; f, self.feuer = self.feuer, None; self.punkte(add, t, 0, 0); self.feuer = f
        return (out if add is None else out + add * (1 - out / 255 * .75)).clip(0, 255).astype(np.uint8)


def kontrolle(o, k):
    """Eine Zeile Kontrollbild (Flächen, dann Tiere nah zu drei Zeiten) und die Zahl der Bildpunkte, die sich verbotenerweise bewegen."""
    cv2.setNumThreads(1); b = Leben(o, k, 10); ref = b.szene(0.); mx = np.zeros((H, W), "f"); zeiten = np.arange(.4, 10, 1.1)
    for t in zeiten: mx = np.maximum(mx, np.abs(b.szene(t) - ref).max(2))
    ok = np.zeros((H, W), bool)
    for n in ("wasser", "fall", "laub", "blumen", "himmel", "person", "luft"):
        if n in b.M: ok |= b.M[n]
    for r, *_, (rs, _g), _p in b.kerzen: ok[r] = 1; ok[rs] = 1
    for r, _ in b.lampen: ok[r] = 1
    for z in b.tiere:
        a = np.zeros((H, W), np.uint8); a[z.r] = np.any([z.ebene(t)[..., 3] > .02 for t in np.arange(0, 10, .25)], 0); ok |= cv2.dilate(a, np.ones((25, 25))) > 0
    aus = int(((mx > 1.5) & ~ok).sum()); f = b.still * .7
    for n, col in FARBEN.items():
        if n in b.M: f[b.M[n]] = f[b.M[n]] * .5 + np.float32(col) * .5
    for z in b.tiere:
        f[z.r] = f[z.r] * (1 - .45 * z.L[..., 3:]) + z.L[..., 3:] * .45 * np.float32([60, 255, 60])
        for h in z.q.get("schaedel", []): cv2.polylines(f, [np.int32(np.float32(h["poly"]) * S)], True, (255, 255, 255), 3); cv2.circle(f, tuple(int(v * S) for v in h["gelenk"]), 7, (0, 0, 255), -1)
        for a in z.q.get("augen", []): cv2.ellipse(f, (int(a[0] * S), int(a[1] * S)), (int(a[2] * S) + 2, int(a[3] * S) + 2), 0, 0, 360, (0, 255, 255), 2)
    for r, *_ in b.kerzen: cv2.rectangle(f, (r[1].start, r[0].start), (r[1].stop, r[0].stop), (0, 255, 255), 3)
    f = cv2.resize(f.clip(0, 255).astype(np.uint8), (800, 450), interpolation=cv2.INTER_AREA); cv2.putText(f, k, (12, 44), 0, 1.4, (0, 0, 255), 4); teile = [f]; nah = []
    for z in b.tiere[:4]:
        p = np.float32(z.q["schaedel"][0]["poly"] if z.q.get("schaedel") else [[z.x0 / S, z.y0 / S], [z.x1 / S, z.y1 / S]]) * S; c = (p.min(0) + p.max(0)) / 2; g = float(max((p.max(0) - p.min(0)).max() * .72, 40))
        x0, y0 = int(np.clip(c[0] - g, 0, W - 2 * g)), int(np.clip(c[1] - g, 0, H - 2 * g)); s0 = z.seed
        lid = next((t for t in np.arange(.2, 10, .03) if tiere.pulse(t, s0 * 11 + 3, 3.1, .13) > .9), 5.)
        nah.append(np.vstack([cv2.resize(b.szene(t)[y0:y0 + int(2 * g), x0:x0 + int(2 * g)].astype(np.uint8), (225, 225), interpolation=cv2.INTER_CUBIC) for t in (lid, 7.3)]))
    while len(nah) < 4: nah.append(np.zeros((450, 225, 3), np.uint8))
    return aus, np.hstack([*teile, *nah])  # leere Plätze rechts: weniger als vier Tiere


# ------------------------------------------------------------ Folge
def clip(auftrag):
    o, k, ab, von, bis, ganz, ziel = auftrag
    cv2.setNumThreads(1); b = Leben(o, k, ganz)
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-threads", "1",
                           "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12", "-pix_fmt", "yuv444p", f"{ziel}.teil.mp4"], stdin=subprocess.PIPE)
    for i in range(von, bis): ff.stdin.write(b.frame(ab + i / FPS).tobytes())
    ff.stdin.close()
    if ff.wait(): raise RuntimeError("ffmpeg")
    os.replace(f"{ziel}.teil.mp4", ziel); return ziel


def clips(o, auftraege, ordner):
    """[(Nr, Szene, Zeitversatz, erstes Bild, letztes Bild, ganze Dauer)] -> {Nr: Datei}. Was nicht klappt, fehlt einfach: dann steht das Bild still."""
    da = {}; ende = time.time() + FRIST; ex = ProcessPoolExecutor(os.cpu_count() or 1, mp_context=FRISCH)
    try:
        f = {n: ex.submit(clip, (str(o), k, ab, von, bis, ganz, f"{ordner}/{n:02d}.mp4")) for n, k, ab, von, bis, ganz in sorted(auftraege, key=lambda a: a[3] - a[4])}
        for n, x in f.items():
            try: da[n] = x.result(timeout=max(1, ende - time.time()))
            except Exception as e: print(f"Bewegung Teil {n} bleibt still: {type(e).__name__} {e}", flush=True)
    finally:
        if time.time() > ende:
            for p in list((ex._processes or {}).values()): p.terminate()
        ex.shutdown(wait=True, cancel_futures=True)                  # warten: übrig gebliebene Helfer hielten sonst den Aufrufer fest
    return da


class Leser:
    """Bild für Bild aus einem Clip; am Ende bleibt das letzte Bild stehen."""
    def __init__(self, datei, von):
        self.von, self.i, self.bild = von, von - 1, None
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", datei, "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE, bufsize=W * H * 3)

    def zu(self, i):
        while self.i < i:
            roh = self.p.stdout.read(W * H * 3); self.i += 1
            if len(roh) == W * H * 3: self.bild = np.frombuffer(roh, np.uint8).reshape(H, W, 3)
        return self.bild


def raster(im, x0, y0, x1, y1, breite, schritt):
    f = breite / (x1 - x0); a = cv2.resize(im[y0:y1, x0:x1], (breite, int((y1 - y0) * f)), interpolation=cv2.INTER_CUBIC)
    for v in range(-(-x0 // schritt) * schritt, x1, schritt): p = int((v - x0) * f); a[:, p] = a[:, p] // 2 + 100; cv2.putText(a, str(v), (p + 2, 11), 0, .38, (0, 255, 255), 1, cv2.LINE_AA)
    for v in range(-(-y0 // schritt) * schritt, y1, schritt): p = int((v - y0) * f); a[p] = a[p] // 2 + 100; cv2.putText(a, str(v), (2, p + 12), 0, .38, (0, 255, 255), 1, cv2.LINE_AA)
    return a


if __name__ == "__main__":
    was, folge, *rest = sys.argv[1:]; o = (HIER / folge).resolve()
    if was == "raster":
        ks = sorted(p.stem for p in (o / "i").glob("??.png")) or sorted(p.stem for p in (o / "material").glob("??.jpg"))
        for i in range(0, len(ks), 4):
            z = [raster(bild(o, k), 0, 0, 1280, 720, 960, 80) for k in ks[i:i + 4]]
            for k, a in zip(ks[i:], z): cv2.putText(a, k, (890, 50), 0, 1.4, (0, 0, 255), 4)
            z += [z[0] * 0] * (4 - len(z)); cv2.imwrite(str(o / f"bewegung_raster_{i // 4 + 1}.jpg"), np.vstack([np.hstack(z[:2]), np.hstack(z[2:])]), [1, 85])
    elif was == "lupe":
        teile = []
        for k, b in zip(rest[::2], rest[1::2]):
            x0, y0, x1, y1 = [int(v) for v in b.split(",")]; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(1280, x1), min(720, y1); br = int(min(760, 520 * (x1 - x0) / (y1 - y0)))
            a = raster(bild(o, k), x0, y0, x1, y1, br, 10 if max(x1 - x0, y1 - y0) < 180 else 20)[:520]; cv2.putText(a, k, (br - 40, 40), 0, .9, (0, 0, 255), 2); teile.append(np.pad(a, ((0, 528 - a.shape[0]), (0, 768 - br), (0, 0))))
        teile += [teile[0] * 0] * (len(teile) % 2)
        cv2.imwrite(str(o / "bewegung_lupe.jpg"), np.vstack([np.hstack(teile[i:i + 2]) for i in range(0, len(teile), 2)]) if len(teile) > 1 else teile[0], [1, 88])
    elif was == "clips":                                             # von episode2.py: Aufträge aus der Datei, Clips in deren Ordner
        a = json.loads(Path(rest[0]).read_text()); da = clips(o, a, str(Path(rest[0]).parent)); print(json.dumps(sorted(da)), flush=True)
    else:
        gut, hin = masken(o, rest); print(json.dumps({"bewegt": gut, "hinweise": hin, "ansehen": sorted(p.name for p in o.glob("bewegung_kontrolle_*.jpg"))}, ensure_ascii=False))
