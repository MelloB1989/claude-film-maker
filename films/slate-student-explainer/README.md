# slate-student-explainer

A calm, short explainer for students: how the exam on the tablet works, shown inside the app before its hands-on
practice. 1280x800 (the tablet's 16:10), 30 fps, about 83 s; the app's real screens on a drawn tablet
(`scenes/tablet.ts`), a pen that taps where the voice says, one ring and one label at a time, large captions
(`Captions`), cross-fades between scenes, a very quiet temp score under an Indian English voice.

## Private inputs (not in this repo)

The screenshots (`assets/shots/`) and the narration's spoken clips (`audio/vo/cached/`) are the app's and are kept
with the app's source, not here (`.gitignore`). Copy them in before a render:

```
cp <app repo>/tools/explainer-video/shots/*.png  films/slate-student-explainer/assets/shots/
cp <app repo>/tools/explainer-video/vo/*.mp3     films/slate-student-explainer/audio/vo/cached/
```

(`prepare_shots.py <raw shots dir>` makes `assets/shots/` from new raw screenshots: the test rig's badge painted out.)

## Render

```
cd tools && uv sync
uv run python ../films/slate-student-explainer/vo_import.py      # the cached clips → the takes (nothing is spoken)
uv run film-pace --film slate-student-explainer && uv run film-edit --film slate-student-explainer
uv run film-vo-chain --film slate-student-explainer && uv run film-temptrack --film slate-student-explainer
uv run film-mix --film slate-student-explainer --no-sfx
cd ../app && bun install && bun scripts/render.ts video --film slate-student-explainer   # (+ --allow-software on a CPU box)
```

`data/vo.json` and `data/audio.json` are committed, so the picture renders without the audio steps (the mix is
needed for the soundtrack). Every time in `film.ts` is anchored to a word of the voice (`'@eraser'`), so a re-cut
voice re-times the picture.
