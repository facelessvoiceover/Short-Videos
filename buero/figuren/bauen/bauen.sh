#!/bin/bash
# Baut buero/figuren/*.bin und *.webp aus den Charakter-Sheets neu. Kein KI-Modell, keine Credits, rund eine Minute.
# Aufruf: bash buero/figuren/bauen/bauen.sh <Ordner mit den Sheets> [ids]
# Braucht Python mit numpy scipy opencv-python-headless scikit-image xatlas fast-simplification. PY=… wählt ein anderes Python.
set -e; hier=$(cd "$(dirname "$0")" && pwd); sheets=$(cd "$1" && pwd); shift; ids=${*:-plan studio pruefung upload schnitt shorts community shop analyse skript credits ich}; PY=${PY:-python3}
mkdir -p /tmp/figuren/{ans,kopf,fig}; cd /tmp/figuren; ln -sfn "$sheets" bogen
$PY "$hier/frei.py"; $PY "$hier/port.py"; $PY "$hier/schuh.py"; node "$hier/kopf.mjs"
export OMP_NUM_THREADS=1; echo $ids | tr ' ' '\n' | xargs -P 4 -I{} $PY "$hier/aus.py" "$hier/.." {}
