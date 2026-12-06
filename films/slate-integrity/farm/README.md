# Slate integrity on the farm

Seven plates (frames in `data/overlays.json`), one job file each. From the engine box, in `~/w-<tree>` (this branch):

```sh
# 1. the screen layer (the app's screens + boxes), once, ~20 min: out/slate-integrity/screen.mov
cd app && VITE_LAYER=screen bun scripts/render.ts video --fresh --film slate-integrity --noaudio --samples 1 --prores --out out/slate-integrity/screen.mov
# 2. pack the plates (a still screenshot is packed into the .blend; the layer stays beside it)
for p in open screen_a pen hall screen_b booklet end; do blender -b -P blender/farm_pack.py -- --film slate-integrity --shot $p --res 1920x1080; done
# 3. upload, dry-run, submit
aws s3 cp out/slate-integrity/screen.mov s3://<bucket>/slate/farm/slate-integrity/; aws s3 cp out/slate-integrity/ s3://<bucket>/slate/farm/slate-integrity/ --recursive --exclude '*' --include '*.blend'
for p in ...; do ~/farm.sh submit slate films/slate-integrity/farm/$p.yaml --dry-run; ~/farm.sh submit slate films/slate-integrity/farm/$p.yaml; done
# 4. when done: fetch the plates and name them by plate index (frame - f0)
films/slate-integrity/farm/fetch_plates.py <bucket>
```
Frame counts: open 181, screen_a 1123, pen 336, hall 523, screen_b 818, booklet 333, end 214 (3528). Measured: pen/booklet 5.5-6.5 s
per 1080p frame on an L4, hall 15-20 s (30 tablets, global daylight), screen shots about 3-4 s.
