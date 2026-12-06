#!/bin/bash
# assemble.sh <shot...>: on the engine box. For each shot: its plates from this box's own render if complete, else from
# the farm's S3 prefix; QC every frame (qc.py, contact sheet in qc/); then a lossless RGB mezzanine pic/<shot>.mkv for
# the edit on the build host. Shot frame ranges come from plan.json.
set -e
cd ~/a08p
B=s3://campx-slate-film-farm-a1280c/pilot/plates
mkdir -p pic qc s3p
for s in "$@"; do
  read f0 f1 kind < <(python3 -c "import json;p=json.load(open('plan.json'));s=[x for x in p['shots'] if x['id']=='$s'][0];print(s['f0'],s['f1'],s['kind'])")
  n=$((f1-f0))
  have=$(find plates/$s -name '*.png' -size +1k 2>/dev/null | wc -l)
  if [ "$have" -ge "$n" ]; then d=plates/$s; else d=s3p/$s; aws s3 sync --only-show-errors $B/$s/ $d/; fi
  venv/bin/python qc.py $d $f0 $f1 $kind qc/$s.jpg
  ~/ffbin/ffmpeg -y -hide_banner -loglevel error -framerate 30 -start_number $f0 -i $d/%04d.png -frames:v $n \
    -c:v libx264rgb -crf 0 -preset veryfast pic/$s.mkv
  echo "pic $s $(du -h pic/$s.mkv | cut -f1) from $d"
done
