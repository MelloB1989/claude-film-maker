# Pilot: "Slate guide 7: Finishing your exam" — look and shot list

Style frames: `/work/out/pilot2/style-{1-opener,2-teaching,3-macro,4-end}.png` (1920x1080, Cycles 256 spp, OptiX
denoise). Code: `blender/pilot2/` (stage.py, frames.py, type.py).

## The look, in one paragraph

A real exam desk on a real morning. The tablet lies flat on blackened oak, as it does in an exam. A low sun comes
through a tall window on the left: its frame throws one crisp bar across the desk, the aluminium edge catches the
sun, and the same window is what the stylus reflects. Everything around the screen is warm and dark (oak #221914 to
#4A3729, sun ~4300 K), so the near-white app is the brightest, cleanest thing in frame and its indigo #1E027F is the
only cool colour — the classic indigo/amber complement, with no gradients, glows or bokeh kitsch. Grade: Khronos PBR
Neutral, so the UI's sRGB colours come out as drawn and only the sun's highlights roll off.
Type: Hanken Grotesk 600/500, flush left on a 128 px margin, warm off-white #F4EFE7; the one accent is a short
sand rule and the step numerals (#D8B07A, the sun's colour) — never a second indigo. Type appears only on the opener
and the end card, over the desk, never over the UI.

The stylus is the only marker: no rings, arrows, labels or captions on or over the screen. The screen layer is the
real screenshot, nothing baked in. Subtitles ship as a .srt only.

## Script (tightened; lines marked * are re-voiced, same ElevenLabs voice)

| # | VO | Changed because |
|---|----|-----------------|
| L01* | Here's how your exam ends: review, submit, and hand the tablet back. | names the three beats the film follows |
| L02a* | Review shows every question with its pages. | one idea per line |
| L02b* | To move a page, hold it until it lifts, then drag it onto another answer. A bar shows where it will land. Let go, and it moves there. | the drag was missing; this is what page-drag.tsx does (300 ms hold lifts it; the answer under it lights up; a bar marks the gap; let go elsewhere and nothing moves) |
| L02c* | Or tap Move and pick the answer. Undo takes a move back. | the Move sheet and Undo, as in review-answers.tsx / move-sheet.tsx |
| L03 | Submit exam asks you to confirm. It counts questions with no writing and pages marked for review. After you submit, you cannot change anything. | kept |
| L04 | In some exams Submit stays grey until the last minutes. It then turns on by itself. | kept |
| L05 | If time runs out, your paper locks and Slate hands it in about a minute later. You get warnings at five minutes and one minute. | kept |
| L06 | If it cannot hand in yet, your answers stay safe on the tablet. Tap Try again, or call your invigilator. | kept |
| L07 | Your receipt shows your exam, name, time, pages and receipt code. Note the code down: it proves you handed in. | kept |
| L08 | Quick feedback is optional and never affects your exam. Tap Submit, or Skip. | kept |
| L09 | Last, tap Finish and hand the tablet back, then confirm. Give the tablet to your invigilator. | kept |

Not claimed on screen: the Rough work drop zone (not visible in f-review-drag); the VO doesn't mention it.

## Shot list (~80 s, 30 fps; music 80 bpm = a bar every 3.0 s, cuts on the downbeat nearest the line's start)

Camera rules: teaching shots are locked off, square to the glass (<=3 deg), 85 mm f/8, the UI 1:1.1 px or better.
Only three shots move, each for a reason, each one slow ease-in-out move with no push-ins to controls.

| Shot | Time | Screen (shots-1206) | What the student learns | Framing / lens | Camera | Stylus / sound |
|---|---|---|---|---|---|---|
| 1 Opener (style frame 1) | 0:00–0:06 | review-flagged | this is the end of your exam; calm, premium | 3/4 high, 65 mm f/2.8, tablet and stylus in the sun, title top-left | slow 4 cm lateral slide left to right over 6 s, so the sun's glint travels along the aluminium edge (the move *is* the light) | stylus lying; room tone, music in |
| 2 Review wide | 0:06–0:10 | f-review | Review = every question with its pages | locked top-down, 85 mm f/8, whole screen + bezel + a strip of oak | locked | stylus enters from frame right, rests; one soft tap as it lands on the glass |
| 3 Drag (style frame 2) | 0:10–0:18 | review-flagged → f-review-drag | hold, lift, drag onto another answer, the bar shows where | locked, 85 mm f/8, framed on Q1/Q2 (as frame 2) | locked | nib lands on Q2's page, holds (VO "hold it until it lifts"), cut to the lifted state on "drag" with the nib on the ghost page; tap + faint lift whoosh, nothing louder |
| 4 Move + Undo | 0:18–0:24 | f-review-move-sheet → f-review-after-move | Move picks the answer; Undo takes it back | locked, 85 mm f/8, sheet centred; then header right with Undo | locked; one cut between states | nib taps Move, then the answer, then Undo in the header; 3 taps |
| 5 Submit macro (style frame 3) | 0:24–0:27 | review-flagged | the one tap that matters | 100 mm f/5.6, 10 cm, low, nib on "Submit exam" | locked, a 1 mm drift toward the nib over 3 s (no zoom) | nib descends, touches; the single most present tap in the film, music drops out for one beat |
| 6 Confirm | 0:27–0:36 | 27-submit-confirm | it counts empty questions and marked pages; final | locked top-down, 85 mm f/8 | locked | stylus rests beside the counts, lifts away before "you cannot change anything" |
| 7 Held submit | 0:36–0:42 | review-submit-held | grey until the last minutes | locked, framed on header | locked | no stylus (nothing to tap) |
| 8 Time up | 0:42–0:50 | time-up-cover | lock and auto hand-in; 5 and 1 min warnings | locked, whole screen | locked | none; music thins |
| 9 Can't hand in | 0:50–0:56 | hand-in-failed | answers safe; Try again or invigilator | locked, whole screen | locked | nib taps Try again |
| 10 Receipt | 0:56–1:04 | receipt-code | note the receipt code | locked, 85 mm, framed on the receipt card | locked | nib rests under the code (never over it) |
| 11 Feedback | 1:04–1:09 | receipt-feedback-form | optional; Submit or Skip | locked | locked | nib taps Skip |
| 12 Hand back | 1:09–1:15 | receipt-handback-confirm | Finish, confirm, give the tablet back | locked | locked | nib taps Finish, then confirm |
| 13 End card (style frame 4) | 1:15–1:21 | 28-receipt / receipt-code | the three steps, as a recap | top-down 50 mm f/5.6, tablet right third, type left | slow 3 % crane up over 6 s as the type settles (a breath out at the end) | stylus lying; music resolves |

## Render budget (engine box, one L4)

Measured today: 1080p at 256 spp is ~11 s a frame (4 frames, 44 s with scene build); 64 spp estimated ~3 s. Plan:
- Locked teaching shots (2–4, 6–12, ~55 s): the set doesn't move, so render at 64 spp + denoise (the screen is
  emission and clean at any sample count) and only the frames where the stylus moves; holds with nothing moving are
  one frame repeated in the edit. About 25 s of stylus motion = 750 frames ≈ 40 min.
- Beauty shots (1, 5, 13; 15 s = 450 frames) at 128 spp ≈ 45 min.
- Total about 1.5 h of GPU, under the box's idle rule if queued as one job. The 15 s motion test is shots 3–5.

## As rendered (operator notes of 6 Dec applied)

The operator approved the look with four notes, all applied in `blender/pilot2/shots.py` (timeline: `plan.py`):
1. Teaching shots frame the whole tablet (locked top-down, 85 mm f/8, tablet height x1.08), one camera for all of
   them: the cuts are the app changing state under a still frame, the stylus continuous across them.
2. Submit macro: focus on the "Submit exam" label (f/11, a higher camera), the nib a touch soft.
3. Opener: the tablet turned so the UI is upright to the lens, f/4, shifted low-right under the title.
4. The screen white is true #FFFFFF: Standard view transform, screen emission 1.06 behind the glass (measured 255).

L02b was re-voiced again so the bar is said before "let go" (the order page-drag.tsx shows it). Timeline: 18 shots,
2712 frames, 90.4 s; each shot is a packed .blend rendered on farm `pilot` (`farm/*.yaml`, made by `farmjobs.py`).
Finish: `assemble.sh` (engine box: plates, `qc.py`, lossless mezzanine), `post.py` (build host: .srt, mix, master).
