#!/bin/bash
# Baut buero/figuren/*.bin und *.webp aus den Charakter-Sheets neu: eigene 3D-Form (Kopf, Haar, Brille, Kopfhörer, Körper, Stofflagen, Schuhe), Farben aus den Sheets.
# Kein KI-Modell, keine Credits, rund fünf Minuten. Ablauf nah: person.py Masse und Masken, koepfe.py Kopf und Haar, zub.py Brille und Kopfhörer, fuss.py Schuhe, neu.py Farben und Atlas, rezept.py Kleider je Person mit den Werkzeugen aus figur.py und bk.py (Blender als Python-Paket), straehne.py Haare, haarbild.py Haarbild, bauen.py setzt zusammen. Ablauf fern: neu.py Farben und Atlas, aus.py Dateien.
# Aufruf: bash buero/figuren/bauen/bauen.sh <Ordner mit den Sheets> [ids]
# Braucht Python mit numpy scipy opencv-python-headless scikit-image xatlas fast-simplification bpy (Blender, gratis über PyPI). PY=… wählt ein anderes Python.
set -e; hier=$(cd "$(dirname "$0")" && pwd); sheets=$(cd "$1" && pwd); shift; ids=${*:-plan studio pruefung upload schnitt shorts community shop analyse skript credits ich}; PY=${PY:-python3}
A=${ARBEIT:-/tmp/figuren}; mkdir -p "$A"/{ans,fig,alt}; cd "$A"; ln -sfn "$sheets" bogen
$PY "$hier/frei.py"; $PY "$hier/port.py"; $PY "$hier/schuh.py"
export OMP_NUM_THREADS=1; echo $ids | tr ' ' '\n' | xargs -P 4 -I{} $PY "$hier/aus.py" "$A/alt" {}
for i in $ids; do cp "$A/alt/${i}_fern.bin" "$A/alt/${i}_fern.webp" "$hier/.."; done
$PY "$hier/haarbild.py" "$hier/../haar.webp"; echo $ids | tr ' ' '\n' | xargs -P 4 -I{} $PY "$hier/bauen.py" "$hier/.." {}
