"""Bewegung im Ölbild: ein Fehler darf nie eine Folge aufhalten (0 Credits). python3 northloom/test/test_leben.py [Pfad zu einem anderen episode2.py zum Vergleich]"""
import hashlib, json, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np

LONG = Path(__file__).resolve().parents[1] / "longform"
sys.path.insert(0, str(LONG))
import leben


def folge(d, bew=None, npz=None, ep=LONG / "episode2.py"):
    o = Path(d); (o / "material").mkdir(parents=True)
    r = np.random.default_rng(1); im = cv2.resize(r.integers(60, 200, (9, 16, 3), np.uint8), (1920, 1080), interpolation=cv2.INTER_CUBIC); cv2.circle(im, (900, 500), 200, (20, 30, 90), -1)
    cv2.imwrite(str(o / "material/01.jpg"), im)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "sine=300:duration=4", str(o / "material/01.mp3")], check=True)
    k = {"l1": "a", "l2": "b", "l3": "c", "dauer": 1}
    (o / "episode.json").write_text(json.dumps({"out": "x.mp4", "style": "oil", "title": {"series": "a", "episode": "b", "ref": "c", "dauer": 1}, "end": k, "scenes": [{"audio": "material/01.mp3", "image": "material/01.jpg"}]}))
    if bew is not None: (o / "material/bew.json").write_text(bew(o) if callable(bew) else bew)
    if npz: npz(o)
    p = subprocess.run([sys.executable, str(ep), "episode.json"], cwd=o, capture_output=True, text=True)
    assert p.returncode == 0, p.stderr[-800:]
    roh = subprocess.run(["ffmpeg", "-v", "error", "-i", str(o / "x.mp4"), "-map", "0:v", "-f", "framemd5", "-"], capture_output=True).stdout
    stand = o / "bewegung_stand.json"
    return hashlib.md5(roh).hexdigest(), json.loads(stand.read_text()) if stand.exists() else None


def himmel(o, fremd=False):
    a = [255] * 144 if fremd else leben.abdruck(leben.bild(o, "01"))
    return json.dumps({"01": {"staub": 0, "tiere": [], "abdruck": a}})


def masken(o):
    m = np.zeros((720, 1280), bool); m[:300] = True; np.savez_compressed(o / "material/bew_01.npz", himmel=m, luft=m, tiefe=np.zeros((180, 320), np.uint8))


if __name__ == "__main__":
    faelle = {"still": {}, "kaputt": dict(bew="{kein json"), "fremd": dict(bew=lambda o: himmel(o, True), npz=masken), "ohne_masken": dict(bew=himmel), "bewegt": dict(bew=himmel, npz=masken)}
    if len(sys.argv) > 1: faelle["alt"] = dict(ep=Path(sys.argv[1]).resolve())
    with tempfile.TemporaryDirectory() as d, ThreadPoolExecutor(3) as ex:
        e = dict(zip(faelle, ex.map(lambda n: folge(f"{d}/{n}", **faelle[n]), faelle)))
    still = e["still"][0]
    for n in ("kaputt", "fremd", "ohne_masken", "alt"):
        if n in e: assert e[n][0] == still, f"{n}: Video sollte gleich sein wie ohne Bewegung"
    assert e["bewegt"][0] != still and e["bewegt"][1] == {"bewegt": ["01"], "still": []}, e["bewegt"]
    assert e["fremd"][1] == {"bewegt": [], "still": ["01"]}, e["fremd"]
    print("OK", list(e))
