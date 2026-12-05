# slate-integrity

A short, dry film for students: everything the exam does so that nobody cheats, and why that is good for them.
1920x1080, 30 fps, about 115 s. A deadpan narrator (Nishant, Indian English) lists the lengths the exam goes to, each
only as far as the software really goes; Riya K. Rao (Indian English, the Slate explainer's voice) lands the point. Drawn
boards in Slate's colours and type (`scenes/board.ts`), the app's real screens on a tablet (`scenes/tablet.ts`, from
`slate-student-explainer`), a sound on every punchline (`sfx/cues.ts`), a quiet temp score, captions burned in.

## What it claims

Students act on this film in a real exam, so every line was checked against the software that ships: the app, the venue
server and the tablet helper. The claims table (each line, the file and line that does it) is kept with the private
inputs, beside the app's source.

## Private inputs (not in this repo)

The screenshots (`assets/shots/`) and the narration's spoken clips (`audio/vo/cached/`) are the app's and are kept with
the app's source (`tools/tutorial-videos/slate-integrity/` there), not here (`.gitignore`). Copy them in before
a render:

```
cp <app repo>/tools/tutorial-videos/slate-integrity/shots/*.png  films/slate-integrity/assets/shots/
cp <app repo>/tools/tutorial-videos/slate-integrity/vo/*.wav     films/slate-integrity/audio/vo/cached/
```

## Render

```
cd tools && uv sync
uv run python ../films/slate-integrity/vo_import.py      # the cached clips → the takes (nothing is spoken)
uv run film-pace --film slate-integrity && uv run film-edit --film slate-integrity
uv run film-vo-chain --film slate-integrity && uv run film-temptrack --film slate-integrity
uv run film-sfx-lib gen --budget 700 --film slate-integrity   # paid, cached by request; ~560 credits once
uv run film-sfx --film slate-integrity && uv run film-mix --film slate-integrity
cd ../app && bun install && bun scripts/render.ts video --film slate-integrity --samples auto
```

`data/vo.json`, `data/audio.json` and `data/sfx.json` are committed, so the picture renders without the audio steps.
Every time in `film.ts` and `sfx/cues.ts` is anchored to a word of the voice (`'@stays'`), so a re-cut voice re-times
both.
