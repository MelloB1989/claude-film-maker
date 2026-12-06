# pilot2: the Slate tutorial film pipeline

One film = one film file, `films/<film-id>.py` (copy `films/pilot.py`): VO cues, shots, stylus track, type, mix.
Everything downstream reads the `plan.json` built from it.

    python3 blender/pilot2/plan.py blender/pilot2/films/<film-id>.py > plan.json   # prints frames vs frames to render
    blender -b -P blender/pilot2/shots.py -- --plan plan.json --src <screens> --out <dir>      # packed .blend per shot
    blender -b -P blender/pilot2/shots.py -- --plan plan.json --src <screens> --out <dir> --test FRAME --only <shot> --percent 50
    python3 blender/pilot2/farmjobs.py plan.json <farm dir>     # farm 'pilot' jobs, one per shot (its render span)
    ~/farm.sh submit pilot <abs path>.yaml --dry-run            # then without --dry-run
    blender/pilot2/assemble.sh <work dir> <shot...>             # engine box: plates, holds, qc, mezzanines pic/<shot>.mkv
    python3 blender/pilot2/type.py --overlays <dir> plan.json   # title.png, endcard.png
    python3 blender/pilot2/post.py srt|mix|master <dir>         # build host: <film>.srt, mix.wav, <film>-master.mp4

S3: `s3://BUCKET/films/<film-id>/farm/<shot>.blend` in, `s3://BUCKET/films/<film-id>/plates/<shot>/NNNN.png` out.

Budget (about $3 of farm per film): teaching shots at 32 spp (OIDN is on), and a teaching shot renders one span, from
the last still frame before the stylus moves to its last moving frame (`render` in plan.json; a still shot renders one
frame); assemble.sh holds the frames outside it by hard link. One job per shot, chunk up to 400: a farm claim costs
far more than the still frames inside a span, so never split a shot into many small jobs.
A screen change is a new shot, so it always gets a fresh first frame. Open, macro and end move the camera: every frame.
Engine-box renders of a packed .blend need OptiX turned on (`-P gpu.py`); the farm sets it itself.

## Fast renders: the set once, the screen in 2D

A teaching shot's camera, desk, tablet and light never move. Only the screen image and the stylus change. So the set is
rendered once, as plates, and every frame is composited (`passes.py`, `comp.py`, `fast.sh`). Measured on the engine box:

| | before | now |
|---|---|---|
| opener, end card | 128 spp path-traced per film (~30 s/frame) | no GPU: the shared move's plates, this film's screen put through them (~4-14 s/frame CPU) |
| teaching shot | full 1920x1080 at 32 spp per moving frame | a border render of only the stylus's corner (~27 % of the picture) per frame it is in the picture; the screen composited |
| screen animation | not possible without re-rendering | free: the screen is an image sequence (screen.py, the shot's `anim` option) |

Checked against the pilot's path-traced frames: mean difference 0.46/255 on a teaching frame, 0.6/255 on the opener (99th
percentile 4 and 8), no sub-pixel shift, the same white and grade. Where it differs: the lens blur on the far part of the
opener's screen is a touch lighter than the path tracer's, and the screen's glow on the stylus comes from the real screen
only inside the stylus's box.

How a frame is made, per pixel in linear light: `out = B + (W - B) * S(uv)`. B is the set with the screen black (the glass's
sheen, the bezel, the desk), W the same with it white, uv the screen's coordinates seen through the lens (an emission-only
UV pass, with depth for the lens blur), and S the screen image sampled with the pixel's own footprint and circle of
confusion. The stylus's box is pasted over it with a 24 px feather.

Shared plates on the engine box, `~/films/shared/` (render them again only if stage.py's set or cameras change):
- `teach/` the locked teaching camera (plate frame 384, 256 spp)
- `open/` the opener move, 192 frames (6.4 s); a shorter opener takes its first frames
- `end/` the end-card move, 180 frames (6.0 s), plate frames 2532-2711

A film then needs no opener or end-card render at all:

    cd ~/films/<film>      # plan.json, src/, out/blend/ (shots.py, for the macro)
    ~/films/blender/pilot2/fast.sh . s01-open s14-end s02-... s05-macro ...
    ~/films/blender/pilot2/assemble.sh . <shots...>    # holds, QC, mezzanines, as before

Rules for a film to fit the shared plates: an opener of at most 6.4 s and an end card of at most 6.0 s, with the
default `open`/`end` opts (no tablet_at, cam, pen... overrides), and teaching shots with the stock teaching camera.
The macro is still path-traced (its camera moves with the nib), at 64 spp.

## Screen animation (a teaching shot's `anim` option)

A gesture can play out on the screen under the stylus: a shape drawn out, a selection dragged or resized, a copy pasted
or deleted, text typed, the ruler dragged and turned. `screen.py` makes the shot's screen an image sequence from the
real screenshots only. Nothing is drawn by hand:
- an object is cut from the "after" screenshot by its difference against the same screen with the object cleaned away;
- the page is cleaned by repeating a clean column of the ruled page across the object;
- the object is then shown, moved, scaled, turned, drawn out (nine-slice, so its stroke keeps its width) or revealed.

A layer that follows a drag is driven by the plan's own stylus track, so the nib and the object never drift apart.
`plan.py` counts the frames where the screen changes by itself into the shot's render span, and `fast.sh` runs
`screen.py` before the stylus renders. With the fast method the animation costs no GPU, beyond the stylus box that
the shot renders anyway.

The spec is documented at the top of `screen.py`; `films/slate-tut-tools.py` (DRAW, SELECT, COPY, TEXT, RULER) has
five worked examples. Check a spec in 2D before rendering: `python3 screen.py plan.json src out <shot>`, and look at
the frames.

Screen animation additions (Guide 7 v2):
- `from` takes an optional source offset, for the same list scrolled elsewhere.
- `ink` takes a page colour and a new one, to move a label onto a tinted card.
- `swap` replaces one flat colour; `undim` takes a scrim's dimming off.
- Layers take `fade` ([[ta, tb, a0, a1]]), `opacity`, `shadow` ([blur, alpha, dx, dy], drawn only outside a
  see-through layer) and `clip` (a list scrolling under a fixed header).
- fast.sh `STAGE=gpu|comp` queues every stylus render before any composite.
