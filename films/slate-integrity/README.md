# slate-integrity

A short, dry film for students: everything the exam does so that nobody cheats, and why that is good for them.
1920x1080, 30 fps, 117.6 s. A deadpan narrator (Nishant, Indian English) lists the lengths the exam goes to, each
only as far as the software really goes; Riya K. Rao (Indian English, the Slate explainer's voice) lands the point.
A sound on every punchline (`sfx/cues.ts`), a quiet temp score, plain captions.

## The look (rebuilt 6 Dec 2026)

A clean product film in the Apple-support manner, **every picture rendered in Blender** in a light studio: palette
`#F5F5F7` ground, `#1D1D1F` type, `#6E6E73` secondary, highlights 2 px `#1D1D1F` boxes, Hanken Grotesk, flat. No gradients,
bokeh, glow, haze, chrome or 3D type, glass cards, grain or vignette; calm camera moves. The old three.js look (the night,
glass chips, extruded type) is gone; the script, voice, timing, sound cues and music plan are unchanged.

| plate (blender/shots/) | scenes | what |
|---|---|---|
| `open` | open | the tablet swinging in beside the title |
| `screen_a` | face, proctor, politely, kiosk | the tablet with the real screens (face check, writing, "You left the exam") |
| `pen` | pen | stylus, tablet, desk and seat joined by one thin line that draws on |
| `hall` | bluetooth, phones | a bright exam hall of white desks; seat C4 boxed ("Earbuds near seat C4"), then D2 |
| `screen_b` | credits, penreport, ceiling, why | the credit banner; the Menu, the highlighted "My pen isn't working", tap, "My pen works again" |
| `booklet` | marking | a paper answer booklet, "Booklet 12" |
| `end` | end | the tablet beside "just write the exam" and "Slate" |

The tablet plates use the shared rig (`blender/lib/device.py`, `studio.py`, `screenrig.py`; docs/ADOPTION-TABLET.md). The
engine adds only flat layers over a plate: the type column, one label line, tracked tags and boxes, captions
(`scenes/overlay.ts`, `scenes/captions.ts`). What happens on each line is `lib/plan.ts`, every moment named by the word of
the voice it lands on. **Rule**: whenever the voice names something to tap, the real screen shows it highlighted (1:22:
the Menu open, "My pen isn't working" boxed, a tap, then "My pen works again").

```
cd app && bun ../films/slate-integrity/export_cam.ts            # lib/plan.ts -> data/camera.json, data/overlays.json
VITE_LAYER=screen bun scripts/render.ts video --film slate-integrity --noaudio --samples 1 --prores --out out/slate-integrity/screen.mov
blender -b -P blender/render.py -- --film slate-integrity --shot <plate> --mode look|final [--frames a-b]   # plates -> out/slate-integrity/plates/<plate>/
bun scripts/render.ts video --film slate-integrity            # the engine composites plates + type + captions + the mix
```
Farm: `farm/<plate>.yaml` per plate (docs/BLENDER-TABLET-FARM.md; pack with `blender/farm_pack.py`).

## What it claims

Students act on this film in a real exam, so every line was checked against the software that ships: the app, the venue
server and the tablet helper. The claims table (each line, the file and line that does it) is kept with the private
inputs, beside the app's source.

## Private inputs (not in this repo)

The screenshots (`assets/shots/`) and the narration's spoken clips (`audio/vo/cached/`) are the app's and are kept with
the app's source, not here (`.gitignore`). The screens this look uses are the 6 Dec bench shots, from branch
`shots/tutorial-1206` of the app's repo (`tools/tutorial-videos/shots-1206/`): `03-face-check-1206`, `w2-01-writing`,
`h-left`, `h-credit`, `h-menu`, `h-pen-cover`. Copy them in before a render:

```
cp <app repo>/tools/tutorial-videos/shots-1206/{03-face-check-1206,w2-01-writing,h-left,h-credit,h-menu,h-pen-cover}.png films/slate-integrity/assets/shots/
cp <app repo>/tools/tutorial-videos/slate-integrity/vo/*.wav     films/slate-integrity/audio/vo/cached/
```
