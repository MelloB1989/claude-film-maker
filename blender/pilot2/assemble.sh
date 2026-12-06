#!/bin/bash
# assemble.sh <dir> <shot...>: on the engine box, in a film's work dir (plan.json, qc.py, venv/). For each shot: its
# plates from <dir>/plates/<shot> if this box rendered them, else the farm's s3://BUCKET/films/<film>/plates/<shot>/;
# the held frames filled from the last rendered one (plan.json's render ranges); QC every frame (qc.py, contact sheet in
# qc/); then a lossless RGB mezzanine pic/<shot>.mkv for the edit on the build host. A compact shot's plates are first
# put back on their film frames (film/<shot>, hard links).
set -e
cd "$1"; shift
F=$(python3 -c "import json;print(json.load(open('plan.json'))['film'])")
B=s3://campx-slate-film-farm-a1280c/films/$F/plates
mkdir -p pic qc s3p
for s in "$@"; do
  read f0 f1 kind need < <(python3 -c "import json;p=json.load(open('plan.json'));s=[x for x in p['shots'] if x['id']=='$s'][0];print(s['f0'],s['f1'],s['kind'],sum(b-a for a,b in s['render']))")
  n=$((f1-f0))
  have=$(find plates/$s -name '*.png' -size +1k 2>/dev/null | wc -l)
  if [ "$have" -ge "$need" ]; then d=plates/$s; else d=s3p/$s; aws s3 sync --only-show-errors $B/$s/ $d/; fi
  # a compact shot (plan.json "frames"): plate f0+i is film frame frames[i], linked onto it in film/<shot>
  if python3 -c "import json,sys;s=[x for x in json.load(open('plan.json'))['shots'] if x['id']=='$s'][0];sys.exit(0 if s.get('frames') else 1)"; then
    python3 - "$d" "$s" <<'EOF'
import json, os, sys
d, sid = sys.argv[1], sys.argv[2]
s = [x for x in json.load(open("plan.json"))["shots"] if x["id"] == sid][0]
out = f"film/{sid}"
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    os.unlink(f"{out}/{f}")
for i, f in enumerate(s["frames"]):
    src = f"{d}/{s['f0'] + i:04d}.png"
    if os.path.exists(src) and os.path.getsize(src) > 0:
        os.link(src, f"{out}/{f:04d}.png")
EOF
    d=film/$s
  fi
  # hold: every frame outside the render ranges is the last rendered frame before it (a hard link, no copy)
  python3 - "$d" "$f0" "$f1" <<'EOF'
import os, sys
d, f0, f1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
last = None
for f in range(f0, f1):
    p = f"{d}/{f:04d}.png"
    if os.path.exists(p) and os.path.getsize(p) > 0:
        last = p
    elif last:
        os.link(last, p)
EOF
  venv/bin/python qc.py $d $f0 $f1 $kind qc/$s.jpg
  ~/ffbin/ffmpeg -y -hide_banner -loglevel error -framerate 30 -start_number $f0 -i $d/%04d.png -frames:v $n \
    -c:v libx264rgb -crf 0 -preset veryfast pic/$s.mkv
  echo "pic $s $(du -h pic/$s.mkv | cut -f1) from $d"
done
