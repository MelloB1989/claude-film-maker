#!/bin/bash
# assemble.sh <dir> <shot...>: on the engine box, in a film's work dir (plan.json, qc.py, venv/). For each shot: its
# plates from <dir>/plates/<shot> if this box rendered them, else the farm's s3://BUCKET/films/<film>/plates/<shot>/;
# the held frames filled from the nearest rendered one (plan.json's render span); QC every frame (qc.py, contact sheet in
# qc/); then a lossless RGB mezzanine pic/<shot>.mkv for the edit on the build host.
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
  # hold: every frame outside the render span is the nearest rendered frame (the last one before it, or for the frames
  # before the span its first frame), as a hard link
  python3 - "$d" "$f0" "$f1" <<'EOF'
import os, sys
d, f0, f1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
have = lambda p: os.path.exists(p) and os.path.getsize(p) > 0
first = next(f"{d}/{f:04d}.png" for f in range(f0, f1) if have(f"{d}/{f:04d}.png"))
last = first
for f in range(f0, f1):
    p = f"{d}/{f:04d}.png"
    if have(p):
        last = p
    else:
        os.link(last, p)
EOF
  venv/bin/python qc.py $d $f0 $f1 $kind qc/$s.jpg
  ~/ffbin/ffmpeg -y -hide_banner -loglevel error -framerate 30 -start_number $f0 -i $d/%04d.png -frames:v $n \
    -c:v libx264rgb -crf 0 -preset veryfast pic/$s.mkv
  echo "pic $s $(du -h pic/$s.mkv | cut -f1) from $d"
done
