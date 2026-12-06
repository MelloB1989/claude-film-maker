# Screen layer, camera path and overlays (the Blender pipeline)

- `VITE_LAYER=screen bun scripts/render.ts video --film slate-tut-writing --noaudio`: the screen layer, 2560 x 1600: only the
  screenshot states, 0.25 s cross-fades, the 4 px highlight boxes (#1D1D1F) and the tap discs (and the handwriting the
  film shows being written). No frame, background, captions, labels or camera. Blank during the opening and end cards.
- `data/camera.json`: one entry per frame (30 fps) {f, t, scene, card: 'open'|'end'|null, zoom, focus: [x, y]}: focus is the
  screen pixel at the middle of the picture, zoom 1.0 = the whole tablet in frame. Exporter: `bun ../films/slate-tut-writing/export_cam.ts` (from app/).
- `data/overlays.json`: the highlight boxes and labels with times in film seconds, plus the caption phrases.
- Palette: `lib/pal.ts` (#F5F5F7 ground, #1D1D1F type and box, #6E6E73 secondary, no accent).
- Without VITE_LAYER the film renders the flat product look (scenes/flat.ts) in the same palette.

## The composite (default build) and the farm
- No `VITE_LAYER`: the film is the composite: the Blender plates (`out/<id>/plates/{open,screen,end}/####.exr`, from
  `blender/shots/*.py`, the shared rig) with the titles (`scenes/titles.ts`), the labels anchored to the tracked highlight
  corners (`scenes/labels.ts`, `data/track/screen.json`) and the captions (`scenes/caption.ts`) over them. A shot with no
  plate yet plays as a slate. `VITE_LAYER=flat` is the flat 2D fallback; `bun scripts/cues.ts` needs `VITE_LAYER=flat`.
- `bun ../films/<id>/export_cam.ts` (from app/) rewrites `data/camera.json` and `data/overlays.json` (it builds the flat film itself).
- Screen layer for the rig: `VITE_LAYER=screen bun scripts/render.ts video --film <id> --noaudio --prores --out out/<id>/screen.mov`.
- `farm/{open,screen,end}.yaml`: the film-farm jobs (docs/BLENDER-TABLET-FARM.md); pack the .blend with `blender/farm_pack.py`.
