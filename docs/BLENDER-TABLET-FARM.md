# Tablet films on the farm: job file and speed

Pack a shot into a .blend, put the screen layer beside it, and let film-farm's Blender engine render it with `-a`.

```sh
# 1. pack (any machine with Blender 5.2.2; the track file is written too and is committed)
blender -b -P blender/farm_pack.py -- --film <id> --shot screen          # -> out/<id>/screen.blend  (open, end the same)
# 2. put out/<id>/screen.blend and the layer (out/<id>/screen/ or screen.mov) in S3 beside each other, then
film-farm submit <farm> films/<id>/farm/screen.yaml --workers 2
```

The job (`examples/farm/tablet-screen.yaml` is the generic one; copy it to `films/<id>/farm/` and set the frames from
`films/<id>/data/camera.json`'s `card` runs: the screen shot is the frames that are no card):

```yaml
id: <id>-screen
engine: blender
frames: [F0, F1]              # the shot's film frames [f0, f1): Blender's frame numbers are film frames
chunk: 120
privacy: public
presenter: false
output: {prefix: "s3://BUCKET/farm/<id>/screen/frames/", ext: exr, pad: 4, fps: 30}
blender:
  version: "5.2.2"
  device: OPTIX                # Cycles on the GPU; the denoiser in the .blend is OpenImageDenoise (on the GPU)
  file: "s3://BUCKET/farm/<id>/screen.blend"
  assets: "s3://BUCKET/farm/<id>/screen/"   # the layer, synced next to the .blend: the .blend says //screen/00000.png
  resolution: [1920, 1080]      # or [2560, 1440] for the farm's 4/3 final
  samples: 128
```

The farm names a frame by its Blender (= film) frame, `####` = F; render.py's plates are indexed from the shot's first frame
(`film frame - f0`, docs/PIPELINE-BLENDER.md): rename on the way into `out/<id>/plates/<shot>/` (`F - f0`), or register the
shot's f0 in the film's Plate.

## Speed (measured)

`blender -b -P blender/render.py -- --film slate-tut-start --shot screen --mode preview --res 1920x1080 --samples N`, the
real shot (tablet, studio, 2560x1600 layer, motion blur 0.5, OpenImageDenoise on the GPU), seconds per frame including
the EXR and proxy writes, steady state after the first frame, on **one NVIDIA L4** (g6.4xlarge, Blender 5.2.2, OptiX
backend; the first frame of a run costs about 1 s more for the kernels and the layer):

| samples | s/frame, 1080p, L4 |
|---|---|
| 64 | 2.0 |
| 128 (render.py's final) | 2.7-2.8 (2.9 while the camera pushes in) |

L40S: not measured (no L40S was available). From FARM.md's measured round-7 ratio (1.25-1.4 s/frame on L40S against 3.3 s on
L4) an L40S is about 2.4x faster on the render and the EXR write does not shrink with it: estimate **1.2-1.4 s/frame at 128
spp, 1080p**. A 2100-frame screen shot is then ~45 min on one L40S (~1.6 h on one L4); 4/3 finals (2560x1440) cost ~1.8x.
Cycles + denoiser, not EEVEE: the glass, the rounded aluminium edges and the contact shadow are the point of the shot.

The OptiX *denoiser* fails on the L4 box ("Failed to create OptiX denoiser", driver 595 + Blender 5.2.2), so the rig uses
OpenImageDenoise on the GPU unless `FILM_DENOISER=OPTIX` is set (try it on an L40S image; it should be a little faster).
