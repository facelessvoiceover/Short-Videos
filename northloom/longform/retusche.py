"""Kleine Stelle (Schein-Signatur, unpassendes Gebäude) gratis überdecken, im Gemälde und im angeglichenen Clip.
    python3 northloom/longform/retusche.py J1F09 06 1198,688,1262,712 -2,-24
Rechteck und Versatz in 1280x720: die Stelle wird mit dem Bildteil ersetzt, der um dx,dy daneben liegt (weiche Kante, in jedem
Bild des Clips neu, die Bewegung bleibt). Nur bei stehender Kamera. Danach retusche_NN.jpg ansehen und «nl bauen» neu starten."""
import pathlib, subprocess, sys

import cv2
import numpy as np


def ueberdecken(f, kasten, versatz):
    """Bild f (BGR) mit weich ersetztem Rechteck; Angaben in 1280x720."""
    s = f.shape[1] / 1280
    x0, y0, x1, y1 = (int(v * s) for v in kasten)
    dx, dy = (int(v * s) for v in versatz)
    m = np.zeros(f.shape[:2], np.float32)
    m[y0:y1, x0:x1] = 1
    m = cv2.GaussianBlur(m, (0, 0), 2.5 * s)[..., None]
    quelle = cv2.warpAffine(f, np.float32([[1, 0, -dx], [0, 1, -dy]]), (f.shape[1], f.shape[0]), borderMode=cv2.BORDER_REPLICATE)
    return (f * (1 - m) + quelle * m + .5).astype(np.uint8)


def main(folge, k, kasten, versatz):
    o = pathlib.Path(__file__).parent / folge
    kasten, versatz = [int(v) for v in kasten.split(",")], [int(v) for v in versatz.split(",")]
    bild, clip = o / f"i/{k}.png", o / f"clip/{k}.mkv"
    neu = ueberdecken(cv2.imread(str(bild)), kasten, versatz)
    cv2.imwrite(str(bild), neu)
    cv2.imwrite(str(o / f"retusche_{k}.jpg"), neu)
    if clip.exists():
        teil = clip.with_suffix(".neu.mkv")
        r = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(clip), "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
        w = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1920x1080", "-r", "30", "-i", "-", "-c:v", "libx264",
                              "-preset", "veryfast", "-g", "999", "-crf", "6", "-pix_fmt", "yuv444p", str(teil)], stdin=subprocess.PIPE)
        g = 1920 * 1080 * 3
        while len(b := r.stdout.read(g)) == g:
            w.stdin.write(ueberdecken(np.frombuffer(b, np.uint8).reshape(1080, 1920, 3), kasten, versatz).tobytes())
        w.stdin.close()
        if w.wait() or r.wait():
            sys.exit("ffmpeg ist gescheitert, der Clip bleibt unverändert")
        teil.replace(clip)
    print(f"ansehen: {o / f'retusche_{k}.jpg'}")


if __name__ == "__main__":
    main(*sys.argv[1:5]) if len(sys.argv) == 5 else sys.exit(__doc__)
