# slate-tut-questions

Film 5 of 8 in the Slate student guide (short films for students, one feature group each, one look and one voice):
**the question paper**. 1920x1080, 30 fps, about 78 s: the app's real screens on a drawn tablet (`scenes/tablet.ts`), a pen
that taps where the voice says, one ring and one label at a time, the series sting (`scenes/sting.ts`) and end card
(`scenes/endcard.ts`), the series label (`scenes/chrome.ts`), captions burned in, Riya K. Rao (Indian English) narrating,
a quiet temp score and ElevenLabs sound effects (`lib/cues.ts`: a tap where the pen touches, a pop where a label lands).
Type is Hanken Grotesk, Slate's own face; colours are `src/theme` tokens in the app (film.json `theme`).

The series' shared pieces are `lib/series.ts`, `lib/tour.ts`, `lib/cues.ts` and `scenes/*`: the same files in every film.
The picture is `tour.ts` (what happens on each line, times named by the spoken word) and `data/script.json` (the words).

## Private inputs (not in this repo)

The app's screenshots (`assets/shots/`, painted by `paint_out.py`: the header band with the student and the institution, and the receipt's institution and student rows, are painted out), the narration's spoken clips (`audio/vo/cached/`) and the sound-effect takes
(`audio/sfx/lib/`) are the app's and are kept with its source, in slate-native `tools/tutorial-videos/slate-tut-questions/`
(and `tools/explainer-video/shots/` for the 1 Dec screens). Copy them in before a render (see that README).

Screens that are new or changed since 1 Dec and not shot yet are drawn as marked placeholders:
`python make_placeholders.py` makes `assets/shots/PH-<key>.png` from `data/placeholders.json` (what to shoot, in which app
state). When a real shot `<key>.png` is dropped in `assets/shots/`, `python swap_shots.py` records it (`data/shots.json`)
and the film uses it; then re-check each ring and label position in `tour.ts` against it.

## Render

```
cd tools && uv sync && uv run python ../films/slate-tut-questions/vo_import.py
uv run film-pace --film slate-tut-questions && uv run film-edit --film slate-tut-questions
uv run film-vo-chain --film slate-tut-questions && uv run film-temptrack --film slate-tut-questions
cd ../app && bun scripts/render.ts video --film slate-tut-questions --samples auto     # on a GPU box
```

`data/vo.json`, `data/audio.json` and `data/sfx.json` are committed, so the picture renders without the audio steps (the
mix is needed for the soundtrack: `film-sfx`, then `film-mix`; `bun ../app/scripts/cues.ts` from the repo root rewrites
`data/sfx.json`).
