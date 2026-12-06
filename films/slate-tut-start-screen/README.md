# Screen layer and camera path (for the Blender render)

- `film.json` / `film.ts` / `scenes/screen.ts`: a silent 2560 x 1600 film of the flat UI only: the screenshot states
  (0.25 s cross-fades), a 2 px highlight box, tap discs, handwriting. No frame, background, captions or labels.
  Between the UI scenes (opening and end cards) it is the plain studio ground (#F5F5F7), `ui: false` in the camera path.
  Render: `cd app && bun scripts/render.ts video --film <id>-screen --noaudio --samples 1 --preset medium --crf 16`.
  It reads the screenshots from `../<id>/assets/shots/` (private inputs, never committed).
- `export-camera.ts` -> `data/camera.json`: per frame (30 fps): `focus` (screen px of the 2560 x 1600 screen) and `zoom`
  (1 = the whole tablet in frame; the old flat 1.2 - 2.2x zooms), `highlight` {x, y, w, h (screen px), drawn 0..1},
  `label` {text, anchor (screen px), side} for the overlays anchored to tracked points.
  Run: `bun films/<id>-screen/export-camera.ts` (the plan is `<id>/lib/camera.ts`, the film's own zoom timing).
- Palette: `<id>/lib/pal.ts` (the light studio: #F5F5F7, #1D1D1F, #6E6E73).
