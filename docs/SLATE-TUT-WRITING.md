# Slate guide 2, "Writing": as rendered with the fast method

Film file: `blender/pilot2/films/slate-tut-writing.py` (14 shots, 2958 frames, 98.6 s). Fast renders (README "Fast
renders"): the opener and end card from the shared plates, the teaching shots as the shared locked plate with the screen
composited in 2D and a Cycles border render of the stylus's corner (32 spp) per frame. No farm.

## Script (L15 new: same ElevenLabs voice, model eleven_multilingual_v2, speed 0.95, settings)

| # | VO | Note |
|---|----|------|
| L01 | Here is everything about writing. | opener |
| L02 | Only the pen writes. A finger or palm never marks the page. Press harder for a thicker line. | the pen writes the page's three lines |
| L03 | Your palm can rest on the screen. Slate ignores anything as wide as a palm. | |
| L04 | The tool rail is on the right: undo, redo, pen, highlighter, eraser, ink, shapes, select, text, instruments and calculator, if your exam allows them. | the nib down the rail |
| L05 | The ink button gives blue, black, red or green, then fine, medium or bold. | |
| L11 | Hold the pen's side button and drag to move the page. | under the flyout's "Pen button: Move page" |
| L06 | The highlighter has yellow, green, pink and blue. | then the highlighter crosses line 1 |
| L07 | The eraser rubs out only what you touch, in three sizes. A quick tap on a small mark removes it whole. | the eraser rubs out the 1 and the 75 |
| L08 | Undo and redo work on the page in front of you. | |
| L09 | Zoom with minus and plus above the page. Tap the percentage to fit the page. Pinching does not zoom. | |
| L10 | Slate smooths your handwriting, so loops look round. It is always on. | |
| L12 | Hold the pen still at a line's end, and it straightens. | |
| L13 | Left-handed, in the menu, moves the tools left. | |
| L15* | There are two kinds of arrows above the page. The page arrows turn the pages of this answer. The question arrows go to the previous or next question. | new: the two navigations students mix up (page-bar.tsx: "Previous/Next page", "Previous/Next question"; guide 3's claim "Its arrows turn to the previous or next page") |
| L14 | Remember: only the pen writes. Your palm can rest. Zoom with minus and plus. | starts 1 s before the end card (the shared end move is 6 s) |

## Examples in use (screenfx.py)

`STROKES` in the film file drive both the nib and the screen: a pixel that differs between a real "before" screen and the
shot's own screen shows the "after" once the nib, on the glass, has passed its column. Nothing is drawn.

| shot | before | after | what happens |
|---|---|---|---|
| s02-page | w2-01-writing-blank | w2-01-writing | the three lines appear under the nib as it writes |
| s04-hl | w2-02-ink-flyout | w2-03-highlighter-flyout | line 1 turns yellow behind the highlighter (right to left) |
| s05-erase | w2-03-highlighter-flyout | w2-04-eraser-flyout | the 1 of 1200 and the 75 of 3.75 vanish under the eraser |

Page vs question arrows (s11-s13): p3-01 (Q2, Page 1 of 2) -> Next page -> p3-10 (Page 2 of 2, still Writing 2) ->
Next question -> p3-13 (Writing 3, Page 1 of 1); the nib rests under each pair, the counter and the tag.
Known: p3-01 is another bench session than p3-10/p3-13, so the clock jumps (3:52:58 to 1:29:00) and the camera thumbnail
changes at the first cut. A same-session "Q2 Page 1 of 2" shot fixes it.

## Screens (2560x1600, real; shots-1206)

w2-01-writing-blank, w2-01..w2-09, p3-01-pagebar, p3-10-q2-page2, p3-13-next-question. No screen is in this repo.

## Pipeline changes on this branch

- `screenfx.py`: the before/after reveal along the nib's path; fast.sh takes `<film>/fx/<shot>` as the screen and passes
  it to the stylus render (`--anim`), so the box pasted over the screen carries the same screen.
- `passes.py`: a stylus frame whose pose equals the last rendered one's reuses that render (hard links).
- `comp.py`: a stylus box on the frame's edge can come back a pixel short; paste what was rendered (it raised and the
  whole composite chunk was lost).
- `lib/device.py` show(): a PNG sequence's size from its first file (Blender reports 0x0 until a frame is drawn).

## Sound

The film's temp bed (film-temptrack cinematic, seed 1, 80 bpm), its sections [0, 78] + [66, 88.4] crossfaded to cover
98.6 s, lifted under the end card; foley: pen_tap on the 15 taps. 27 captions.

## Checks and cost

- qc.py on every frame of every shot: 14/14 OK, 2958 frames (sharpness median 18.3-19.7); 3 s contact sheet looked at.
- Master: 1920x1080, 30 fps, H.264 High, BT.709 tagged, AAC; 98.6 s; -15.6 LUFS integrated. Captions as the .srt.
- Farm: none for the delivered film (the earlier Guide 2 farm jobs rendered nothing before the farm shut down).
  Engine box: ~15 min of L4 for the stylus renders (hard-link reuse: ~880 of 1963 in-picture frames rendered),
  ~45 min of CPU composites (6 single-threaded comp.py), opener and end card from the shared plates.

## v2

- s07: "loop all the little lines" written under the nib before "Slate smooths" (w2-06 with the line filled from the
  page's own column, revealed by screenfx along the nib).
- s08: the held line drawn freehand (w2-07's own freehand stroke set down 104 px, revealed as the nib draws), held still
  1.6 s, then the straight line (w2-07).
- s11-s13 as one session: p3-01 with p3-10's top bar and tool rail; the exam clock set from the screenshots' own digits
  (films/slate-tut-writing-screens.py) runs 1:29:05 -> 1:29:00 (p3-10's reading) -> 1:28:56 (p3-13's) across the cuts.
- Not done: moving the page with the pen's side button (no real screen of a moved page; the area it uncovers would be
  invented).
- Only s07, s08, s11-s13 were re-rendered; the rest are v1's. Master 98.6 s, -15.6 LUFS, 14/14 shots qc OK.
