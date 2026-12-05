# slate-integrity

A short, dry film for students: everything the exam does so that nobody cheats, and why that is good for them.
1920x1080, 30 fps, about 115 s. A deadpan narrator (Nishant, Indian English) lists the lengths the exam goes to, each
only as far as the software really goes; Riya K. Rao (Indian English, the Slate explainer's voice) lands the point. Drawn
boards in Slate's colours and type (`scenes/board.ts`), the app's real screens on a tablet (`scenes/tablet.ts`, from
`slate-student-explainer`), a sound on every punchline (`sfx/cues.ts`), a quiet temp score, captions burned in.

## What it claims, and where the code does it

Students act on this film in a real exam, so every line is checked against what ships: the app (slate-native
`d5a3c5a`), the venue server (slate-server `d0c9b89`) and the tablet helper (mdm `575b11d`).

| line | claim | where |
|---|---|---|
| L02 | the tablet looks for exactly one face | slate-native `src/features/auth/face-check-screen.tsx:30,51-56` |
| L02 | blink or turn when it asks | slate-server `internal/face/face.go:109,130-157`; slate-native `src/features/face/liveness.ts:172-184` |
| L02 | compared with the registered photo | slate-server `internal/face/face.go:59-74`, `internal/auth/students.go:635` |
| L03 | the camera wakes 3 s in every 15 by default | slate-native `src/features/proctor/burst-config.ts:1-16` |
| L03 | or stays on, if the exam office says so | slate-server `internal/proctorcam/proctorcam.go:1-5`, `internal/console/proctoring.go:20-23` |
| L03 | it notices no face, two faces, a head turned away | slate-native `src/features/proctor/proctor-rules.ts:36-44` |
| L03 | looking down to write is fine | slate-native `src/features/proctor/proctor-rules.ts:7-8` |
| L04 | it never stops the exam, it tells the invigilator (with a snapshot) | slate-server `internal/proctor/proctor.go:1-2,375-391`; slate-native `src/features/proctor/proctor-bridge.ts:6-10` |
| L05 | one app: no home screen, no notifications (lock task) | slate-native `src/features/lockdown/lockdown.ts:42-46`; mdm `ProUtils.java:206-218` |
| L05 | no screenshots (FLAG_SECURE) | slate-native `src/features/lockdown/lockdown.ts:141-154` |
| L05 | leaving the app is reported to the invigilator | slate-native `src/features/lockdown/use-lockdown.ts:47-56`; slate-server `internal/proctor/proctor.go:389` |
| L06 | every pen is paired to one tablet (others unbonded), each pairing logged with the pen and the time | mdm `helper/.../PenLink.java:29-31,180,185,235-239`, `HelperService.java:1017-1030` |
| L06 | every tablet to one seat | slate-server `internal/db/migrations/0044_device_holds.sql:7`, `internal/btwatch/btwatch.go:251`; slate-native `src/features/mdm/tablet-report.ts:3-9` |
| L06 | a pen problem is logged against the seat, with the time | slate-server `internal/techcredit/techcredit.go:392-394,449-450`; slate-native `src/features/submit/pen-check-record.ts:36-44` |
| L07 | tablets listen for Bluetooth earbuds and phones | mdm `BtMesh.java:124-125`, `BtClassifier.java:33-54` |
| L07 | one that stays near one seat: a note to the invigilator with the seat; "a pointer, not proof" | slate-server `internal/btwatch/detect.go:9-14,164-183`, `internal/btwatch/btwatch.go:216-247` |
| L08 | nobody in the hall carries a phone, invigilators included | procedure |
| L09 | freezes, crashes, a spare tablet: the time comes back automatically, no approval | slate-server `contracts/techcredit.go:5-9,54`, `internal/techcredit/techcredit.go:164-178`; slate-native `src/features/usable/usable-ticks.ts:4-12` |
| L09 | "N minutes added for a technical problem" (the banner shown) | slate-native `src/features/venue/time-credits.ts:139-143` |
| L10 | "My pen isn't working" pauses the paper; the time comes back | slate-native `src/features/usable/pen-report-cover.tsx:11,39-58`, `src/features/usable/pen-report.ts:3-6` |
| L11 | idling earns no time: the heartbeat tracks a usable app, not writing | slate-native `src/features/usable/usable-ticks.ts:53-54` |
| L13 | marked by a person who sees a booklet number, not the name | evaluator-microfrontend `docs/evaluator-requests.md:68-70`, `src/pages/Bundles/EvaluateScript.tsx:913`; campx-eval-docs `03-decisions.md:57-59` |

## Private inputs (not in this repo)

The screenshots (`assets/shots/`) and the narration's spoken clips (`audio/vo/cached/`) are the app's and are kept with
the app's source (slate-native `tools/tutorial-videos/slate-integrity/`), not here (`.gitignore`). Copy them in before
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
