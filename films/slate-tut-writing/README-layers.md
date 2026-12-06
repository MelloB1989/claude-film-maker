# Screen layer, camera path and overlays (the Blender pipeline)

- `VITE_LAYER=screen bun scripts/render.ts video --film slate-tut-writing --noaudio`: the screen layer, 2560 x 1600: only the
  screenshot states, 0.25 s cross-fades, the 4 px highlight boxes (#1D1D1F) and the tap discs (and the handwriting the
  film shows being written). No frame, background, captions, labels or camera. Blank during the opening and end cards.
- `data/camera.json`: one entry per frame (30 fps) {f, t, scene, card: 'open'|'end'|null, zoom, focus: [x, y]}: focus is the
  screen pixel at the middle of the picture, zoom 1.0 = the whole tablet in frame. Exporter: `bun ../films/slate-tut-writing/export_cam.ts` (from app/).
- `data/overlays.json`: the highlight boxes and labels with times in film seconds, plus the caption phrases.
- Palette: `lib/pal.ts` (#F5F5F7 ground, #1D1D1F type and box, #6E6E73 secondary, no accent).
- Without VITE_LAYER the film renders the flat product look (scenes/flat.ts) in the same palette.
