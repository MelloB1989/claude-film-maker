# slate-tut-start on the film-farm: plates, then the composite

Three jobs (open [0,223), screen [223,2308), end [2308,2660) (end was rendered as [2307,2659), see rename_plates.py)) with one output prefix: the frame ranges do not overlap, so
`s3://BUCKET/slate/plates/slate-tut-start/` holds `0000.exr` ... `2658.exr` (2659 files, 2660 film frames: end is one frame later), named by film frame. 128 spp (open, end) and 64 spp (screen), 1920x1080,
Cycles, OPTIX, Blender 5.2.2. Replace `BUCKET` in the three yaml files.

## 1. Pack (any machine with Blender 5.2.2; the rig is on this branch)

```sh
# the real screen layer from the engine (VITE_LAYER=screen ... render.ts), 2560x1600, frame n = film frame n:
cp <screen-layer.mp4> out/slate-tut-start/screen.mp4          # or screen.mov (ProRes: best), or out/slate-tut-start/screen/00000.png...
for s in open screen end; do blender -b -P blender/farm_pack.py -- --film slate-tut-start --shot $s; done
#   -> out/slate-tut-start/{open,screen,end}.blend (layer path relative) and data/track/{open,screen,end}.json (commit these)
```

## 2. Upload and submit

```sh
aws s3 cp out/slate-tut-start/open.blend   s3://BUCKET/slate/blend/slate-tut-start/open.blend      # and screen.blend, end.blend
aws s3 cp out/slate-tut-start/screen.mp4   s3://BUCKET/slate/blend/slate-tut-start/layer/screen.mp4
for s in open screen end; do film-farm submit <farm> films/slate-tut-start/farm/$s.yaml --workers 2; done
```

The .blend refers to `//screen.mp4`; the farm syncs `assets` next to the .blend, so keep the layer's file name. A movie layer
is seeked once per chunk (the first frame of a chunk costs ~10 s more); PNG frames or ProRes avoid that.

## 3. Bring the plates back and composite

```sh
aws s3 sync s3://BUCKET/slate/plates/slate-tut-start/ /tmp/slate-frames/
python3 films/slate-tut-start/farm/rename_plates.py /tmp/slate-frames        # -> out/slate-tut-start/plates/<shot>/####.exr (film frame - f0)
blender -b -P blender/render.py -- --film slate-tut-start --shot screen --scan       # checks the frames (and --shot open, --shot end)
```

Then the engine composites over `out/slate-tut-start/plates/<shot>/` with `Plate(shot, f0)` and `Track.load(shot)` (the track
files from step 1; docs/PIPELINE-BLENDER.md): the plain captions in the bottom band (`films/slate-tut-start/data/overlays.json`, `captions` only; no on-screen labels) and the
title and end cards, in the engine's `look: clean`. `films/slate-tut-start/blender/composite_proof.py` (a stand-in compositor) shows the layout.
