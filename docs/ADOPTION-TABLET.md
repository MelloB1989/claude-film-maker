# Adopting the shared tablet rig (for the film agents)

The tablet films (light studio, a real tablet in Blender, the app's screen on it) share one rig: `blender/lib/device.py`
(the tablet), `blender/lib/studio.py` (cyclorama and lights), `blender/lib/screenrig.py` (camera, anchors, beauty shots),
and three shot files you copy. Nothing in the rig names a film. You export three things; the rig renders the plate; the
engine composites the plain caption and the title cards over it. No on-screen labels: the look is the real screen, the push-in,
one highlight box and the caption in the bottom band.

## What the film exports (the standard export, already in series B)

1. **Screen layer**: `VITE_LAYER=screen bun scripts/render.ts video --film <id> --noaudio`, **2560x1600**, the UI and nothing
   else: screenshot states, 0.25 s crossfades, highlight boxes (4 px #1D1D1F, rounded) and tap discs, all in screen pixels.
   No frame, background, caption, label or camera. Blank on the opening and end cards. Frame n of the layer is film frame n.
   Put it at `out/<id>/screen.mov` (use `--prores`; best), `out/<id>/screen.mp4`, or as PNG frames in `out/<id>/screen/`
   (`00000.png` ...), or point `$SCREEN_LAYER` or `layer` in `data/look/screen.json` at it. A layer that is not exactly
   2560x1600 is refused. H.264 mp4 smears fine type and thin boxes (4:2:0): prefer ProRes or PNG frames.
2. **Camera path**: `films/<id>/data/camera.json`, one entry per film frame:
   `{f, t, scene, card: 'open'|'end'|null, zoom, focus: [x, y]}`. `focus` = the screen pixel at the middle of the picture,
   `zoom` 1.0 = the whole tablet in frame, push-ins 1.5-2.2. Optional per entry: `orbit` (degrees, camera swung to the
   viewer's right round the focus point, 0 = straight on) and `tilt` (degrees up). No gaps in `f`. The `card` flags give the
   shots their frames: the run of `open` frames is the opening shot, the run of `end` frames the end shot, the rest is the
   screen shot.
3. **Timeline / overlays**: `films/<id>/data/overlays.json` (`captions` with times in film seconds; the `label` entries of `highlights_and_labels` are not used; the highlights are in the layer).
   Each highlight's box becomes two tracked points; times stay in the file for the compositor.

The film's `film.json` needs `format` and `fps` as usual (landscape, 30). `data/vo.json` (or a timeline) must exist: render.py
reads it.

## Using the rig in a film

```sh
for k in screen open end; do cp blender/templates/tablet/$k.py films/<id>/blender/shots/$k.py; done   # unchanged
blender -b -P blender/render.py -- --film <id> --shot screen --mode look                # stills of the look frames
blender -b -P blender/render.py -- --film <id> --shot screen --mode final               # the plate (EXR) per frame
```

Each shot file is five lines: `SHOT = screenrig.shot_for(ROOT, kind)` (frames from the `card` flags, tracked points,
default look frames) and `build(ctx)` calling `screenrig.build_shot`. Do not edit them; if a film needs something, add it
to `screenrig` generally or discuss it. `--frames a-b,c` are film frames; `--res 1920x1080` for a look still at full size.

Tracked points (`films/<id>/data/track/<shot>.json`, in the film's px, from the top-left, written by render.py):
- `focus` (every shot): the focus point on the glass;
- screen shot: `hl<i>_tl` and `hl<i>_br`, the corners of the i-th highlight box of `overlays.json` as drawn (control box
  + 14 px pad), kept for anything that must follow a box (nothing draws on them by default). Their `visible` flag says whether they are in frame.

Composite in the engine as for any plate (docs/PIPELINE-BLENDER.md): `Plate` = `out/<id>/plates/<shot>/####.exr`, `Track` for
the anchors, then your captions and titles (no labels over the UI). The film's engine look must not touch the plate's colours: `look: clean`
(or `film` with `flatTone`), no grain, vignette or bloom, so the ground stays #F5F5F7 and the UI exact.

## The look, fixed by the rig (do not restyle)

Ground exactly #F5F5F7 (flat; only a soft contact shadow darkens it), type #1D1D1F, secondary #6E6E73, highlights 2 px
#1D1D1F at tablet scale. Hanken Grotesk, flat. No gradients, bokeh, glow, haze, chrome text, glass cards, grain or vignette.
The device: 16:10, 8.5 mm even bezel, 12.5 mm corners, matte aluminium back and edges, glass with a faint coated reflection.
Colour: Standard view transform, screen emission 1.0 (`blender/tests/measure_colour.py` renders a ramp and the palette and
checks them: greys and white exact, the ground exactly #F5F5F7; run it after touching the rig).

## Notes

- **The UI is tack sharp in screen shots.** The screen shot (`card` null) has no depth of field, no motion blur, a 1 px pixel
  filter, and its camera is at most 3 degrees off the screen's normal whatever `orbit`/`tilt` the path asks for. DOF and angles
  belong to the open/end beauty shots.
- The opening and end shots show the UI's first and last state on the screen (the layer is blank on the cards), then
  reveal/settle on the front view (`screenrig.beauty`): open = a swing in from 34 degrees right and 7 up, settling to straight
  on; end = a drift onto the front view, then a hold.
- Rendering: Cycles, OptiX denoiser on a GPU, 128 samples at final (render.py's default). Seconds per frame are in
  docs/BLENDER-TABLET-FARM.md with the farm job file.
