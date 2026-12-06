# Static comp: the tablet films without a moving camera

No zooms, no push-ins. The camera never moves: the tablet stands front-on and large, attention comes from the highlight boxes
and tap discs inside the screen layer. Blender renders the light-studio tablet once; ffmpeg does the rest.

## 1. The stills (once, shared by every film)

    blender -b -P blender/static_stills.py -- --out out/static            # 256 spp, ~20 s on the L4

| file | what |
|---|---|
| `hero.png` | the tablet straight on (0 degrees), still, screen black, 1920x1080, ground exactly #F5F5F7, soft contact shadow |
| `hero_hole.png` | the hero with the screen opening cut out (rounded, anti-aliased): lies OVER the screen layer |
| `reflection.png` | the glass's faint reflection as a white overlay (alpha = strength, max ~0.11) |
| `beauty.png` | one calm 3/4 view, tablet right, the left 600 px clear for the type |
| `rig.json` | the screen rectangle in frame px: `{x:221, y:78, w:1478, h:924, radius}` |

The screen is **1478 px wide** in the 1920x1080 frame (not 1640: the 16:10 tablet with its 6 mm bezel is 1552 x 998 px at that
width, which leaves 41 px above and below; 1640 would make the body taller than the frame). `--screen-w` changes it.

## 2. The composite (per film)

    uv run --with pillow python blender/static_comp.py --film <id> --layer out/<id>/screen.mov --audio films/<id>/audio/mix/mix.wav \
        --stills out/static --out out/<id>/master/<id>.mp4 --title "Sign in and start" --num 1 \
        --recap "line one|line two|line three" --at 77.23,80.29,81.82 --next "Writing"

The layer (2560x1600) is scaled into the rectangle, `hero_hole` lies over it, `reflection` over that (`--reflection 0.8`). The open and
end cards come from `data/camera.json` (`card` flags): the beauty still with flat type in the left margin (Hanken Grotesk, #1D1D1F /
#6E6E73), cross-faded over the screen shot (`--xfade 0.5` s, the timeline keeps the film's frames). H.264 crf 16 (`--crf`),
BT.709, AAC 192k. Captions only as the film's `.srt`. Run it under `~/render-slot.sh` on the engine box. About 4 minutes for 2660 frames.

The screen layer must be clean: the app, the boxes and the tap discs, nothing baked in.
