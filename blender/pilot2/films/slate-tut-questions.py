"""Slate guide 5, "The question paper", in film seconds (30 fps): the VO cues, the shots, the stylus's track over the
teaching shots, the type and the mix. A film file for plan.py:
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-questions.py > plan.json

Script (film/slate-tut-questions data/script.json, tightened): L02a is re-voiced (the layouts named while the stylus
touches each one in the open Menu); L02b-d are L02's own sentences, cut apart so each lands on its layout; L03's
"Compulsory ones say so" is dropped (no real screen shows the badge); every other line is the film's take."""
from plan import AWAY, HOVER

FILM = "slate-tut-questions"

# VO line -> start (s). L02b-d and L03a-b are sentences of the L02 and L03 takes (vo/<id>.mp3 cut on the pauses).
VO = {"L01": 0.9, "L02a": 6.8, "L02b": 11.25, "L02c": 13.9, "L02d": 16.45, "L03a": 20.6, "L03b": 22.6, "L04": 26.1,
      "L05": 31.95, "L06": 37.0, "L07": 45.5, "L08": 51.95, "L09": 62.2, "L10": 69.9}

SHOTS = [
    ("s01-open", "open", "q-fig.png", 0.0, 6.4),
    ("s02-focus", "teach", "p3-01-pagebar.png", 6.4, 8.0),
    ("s03-menu", "teach", "h-menu.png", 8.0, 11.0),
    ("s04-side", "teach", "q-side.png", 11.0, 13.8),
    ("s05-oneq", "teach", "q-oneq.png", 13.8, 16.3),
    ("s06-focus", "teach", "p3-01-pagebar.png", 16.3, 20.3),
    ("s07-cards", "teach", "q-side.png", 20.3, 31.7),
    ("s08-long", "teach", "long-question-top.png", 31.7, 34.4),
    ("s09-scrolled", "teach", "q-long.png", 34.4, 36.8),
    ("s10-focus", "teach", "p3-01-pagebar.png", 36.8, 37.55),
    ("s11-pane", "teach", "q-split.png", 37.55, 40.9),
    ("s12-browsed", "teach", "q-split-browsed.png", 40.9, 45.2),
    ("s13-fig", "teach", "q-fig.png", 45.2, 47.15),
    ("s14-big", "teach", "q-fig-big.png", 47.15, 50.75),
    ("s15-fig", "teach", "q-fig.png", 50.75, 52.5),
    ("s16-copied", "teach", "q-copied.png", 52.5, 61.9),
    ("s17-tag", "teach", "q-tagbar.png", 61.9, 65.85),
    ("s18-picker", "teach", "p3-02-question-picker.png", 65.85, 69.6),
    ("s19-tag", "teach", "q-tagbar.png", 69.6, 70.4),
    ("s20-flagged", "teach", "q-flagged.png", 70.4, 72.85),
    ("s21-review", "teach", "review-flagged.png", 72.85, 76.4),
    ("s22-end", "end", "q-fig.png", 76.4, 82.4),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}

TITLE = {"label": "SLATE · STUDENT GUIDE 5", "lines": ["The question", "paper"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 5", "heading": "Read, then write.",
           "items": ["Choose a layout in the Menu", "Tap a question to go to its page", "Flag a page to come back to"]}
# the bed (80 bpm, 78.2 s) extended by repeating bars 13-16 (36-48 s) on the bar line; up under the end card
MIX = {"bed": [[0, 48.0], [36, 78.165]], "lift_from": 76.4}

REST = 0.004  # the nib just above the glass: pointing at a control the voice names, no tap


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points (screen px, 2560x1600)."""
    k = [(6.4, *AWAY)]

    def go(t, x, y, h, dur=0.6):
        """Hold where it is, then glide to (x, y, h), arriving at t."""
        t0, *p = k[-1]
        if t0 < t - dur:
            k.append((t - dur, *p))
        k.append((t, x, y, h))

    def tap(t, x, y, before=0.3, dur=0.6):
        go(t - before, x, y, HOVER, dur)
        k.extend([(t, x, y, 0.0), (t + 0.12, x, y, 0.0), (t + 0.4, x, y, HOVER)])

    def point(t0, t1, x, y, dur=0.6):
        """Glide over to (x, y), arriving at t0, and rest just above it until t1."""
        go(t0, x, y, REST, dur)
        k.append((t1, x, y, REST))

    def away(t0, t1):
        go(t1, *AWAY, t1 - t0)

    # 2-3 "Choose a layout in the Menu: Side, One Q, or Focus": the Menu, then each layout as it is named, then Side
    tap(7.9, 2480, 48, 0.35)
    point(8.65, 9.05, 2074, 173)
    point(9.3, 9.75, 2243, 173)
    point(10.2, 10.55, 2413, 173)
    tap(10.88, 2074, 173, 0.25)
    # 4 Side: the paper, then the page beside it
    point(11.6, 12.2, 560, 1000)
    point(12.75, 13.5, 1500, 760)
    # 5 One Q: the one question above the page
    point(14.5, 15.8, 1100, 420)
    # 6 Focus: the paper is gone; the Question paper button
    point(17.1, 18.0, 1300, 900)
    point(19.0, 20.0, 190, 144)
    # 7 cards: Q1's marks, then Answered; tap Q2 and over to its answer page; away
    point(21.0, 22.2, 218, 554)
    point(24.6, 25.6, 372, 554)
    tap(26.3, 600, 745, 0.35)
    point(28.0, 28.9, 1872, 144)
    away(29.2, 30.4)
    # 8-9 long questions: the long one, then a scroll (the nib drags up; the cut lands on the scrolled paper)
    point(32.9, 33.9, 560, 1300, 0.9)
    k.extend([(34.25, 560, 1250, 0.0), (34.35, 560, 1250, 0.0), (35.05, 560, 760, 0.0), (35.25, 560, 760, HOVER)])
    # 10-12 Paper beside: tap it, the next arrow, then plus and minus
    tap(37.4, 2064, 48, 0.4)
    point(40.0, 40.4, 406, 157)
    tap(40.8, 406, 157, 0.25)
    point(42.45, 42.75, 829, 157)
    point(42.95, 43.6, 614, 157)
    away(43.9, 44.9)
    # 13-15 pictures: Enlarge, zoom in, Close
    tap(47.05, 250, 1267, 0.3, 0.9)
    point(49.15, 49.7, 2294, 64)
    tap(50.65, 2442, 64, 0.35)
    # 16 Copy to my answer; the picture, its corner, the bin
    tap(52.4, 554, 1267, 0.25, 1.0)
    point(54.5, 55.4, 1718, 902)
    point(56.2, 57.1, 1718, 902)
    point(57.7, 58.9, 2128, 1094)
    point(59.6, 60.6, 2080, 643)
    away(60.8, 61.7)
    # 17-18 the question tag; tap it: the picker, Rough work
    point(62.7, 64.9, 1210, 144)
    tap(65.75, 1210, 144, 0.3)
    point(67.4, 68.9, 1018, 944)
    # 19-21 the flag; Review lists it as Marked for review
    tap(70.3, 1466, 144, 0.3)
    point(71.4, 72.2, 1466, 210)
    tap(72.75, 2314, 48, 0.35)
    point(73.9, 75.2, 1930, 600)
    away(75.4, 76.3)
    return k
