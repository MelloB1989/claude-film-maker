"""Slate guide 2, "Writing", in film seconds (30 fps): the VO cues, the shots, the stylus's track over the teaching
shots, the type and the mix. A film file for plan.py (see films/pilot.py).
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-writing.py > plan.json
Screens: shots-1206 (slate-native shots/tutorial-1206), w2-*: the bench session's own order (ink, highlighter, eraser,
zoom, smooth line, straightened line), then the menu and Left-handed (another session's page)."""
from plan import AWAY, HOVER

FILM = "slate-tut-writing"

# VO line -> start (s). The film's takes, all kept; L11 (the pen's side button) moved to sit under the ink flyout,
# whose "Pen button: Move page" is the control it names.
VO = {"L01": 1.2, "L02": 5.8, "L03": 13.2, "L04": 18.8, "L05": 33.0, "L11": 39.2, "L06": 42.3, "L07": 45.8,
      "L08": 54.2, "L09": 57.2, "L10": 65.4, "L12": 71.2, "L13": 75.0, "L14": 79.9}

# (id, kind, screen, t0, t1[, opts]). Teaching shots share one locked camera: their cuts are the app changing state.
SHOTS = [
    ("s01-open", "open", "w2-01-writing.png", 0.0, 5.4),
    ("s02-page", "teach", "w2-01-writing.png", 5.4, 33.75),
    ("s03-ink", "teach", "w2-02-ink-flyout.png", 33.75, 42.9),
    ("s04-hl", "teach", "w2-03-highlighter-flyout.png", 42.9, 46.4),
    ("s05-erase", "teach", "w2-04-eraser-flyout.png", 46.4, 58.9),
    ("s06-zoom", "teach", "w2-05-zoomed.png", 58.9, 61.6),
    ("s07-smooth", "teach", "w2-06-smooth-closeup.png", 61.6, 70.9),
    ("s08-straight", "teach", "w2-07-straighten.png", 70.9, 76.55),
    ("s09-menu", "teach", "w2-08-menu-left-handed.png", 76.55, 77.6),
    ("s10-left", "teach", "w2-09-left-handed-on.png", 77.6, 79.4),
    ("s11-end", "end", "w2-09-left-handed-on.png", 79.4, 88.4),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}

TITLE = {"label": "SLATE · STUDENT GUIDE 2", "lines": ["Writing"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 2", "heading": "Write.",
           "items": ["Only the pen writes", "Your palm can rest", "Zoom with minus and plus"]}
# the film's own temp bed (film-temptrack cinematic, seed 1, 80 bpm, rendered to the film's length); up under the end card
MIX = {"lift_from": 79.4}

REST = 0.004  # the nib just off the glass, pointing
RAIL = 2488  # the tool rail's x (right-handed), and its buttons' y
UNDO, REDO, PEN, HL, ERASER, INK, SHAPES, SELECT, TEXT, INSTR, CALC = 349, 456, 584, 691, 792, 896, 1003, 1104, 1208, 1339, 1443


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(5.4, *AWAY)]

    def hold(t):
        """Stay put until t: a move then takes its own time, not the whole gap since the last point."""
        if t > k[-1][0]:
            k.append((t, *k[-1][1:]))

    def tap(t, x, y, before=0.3, travel=0.7):
        hold(t - before - travel)
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def rest(t0, t1, x, y, h=REST, travel=0.7):
        hold(t0 - travel)
        k.extend([(t0, x, y, h), (t1, x, y, h)])

    def away(t0, t1):
        hold(t0)
        k.append((t1, *AWAY))

    # 2: "only the pen writes": the nib under the first line of writing; off for the palm line
    rest(6.6, 9.4, 760, 790, travel=0.9)
    away(9.6, 10.6)
    # the rail, top to bottom, each tool as it is named (L04 at 18.8)
    t0 = 18.8
    names = [(2.12, UNDO), (3.08, REDO), (4.08, PEN), (4.82, HL), (5.90, ERASER), (6.98, INK), (7.74, SHAPES),
             (8.60, SELECT), (9.48, TEXT), (10.26, INSTR), (11.04, CALC)]
    rest(t0 + names[0][0], t0 + names[0][0] + 0.3, RAIL - 60, names[0][1], travel=0.9)
    for (a, y), (b, _) in zip(names[1:], names[2:] + [(13.3, 0)]):
        rest(t0 + a, t0 + min(a + 0.3, b - 0.35), RAIL - 60, y, travel=0.35)
    # 3: the ink button ("the ink button"): the flyout; blue, black, red, green; fine, medium, bold
    tap(33.55, RAIL, INK, 0.3, travel=0.5)
    for t, x in ((34.2, 1707), (34.9, 1813), (35.6, 1915), (36.15, 2019), (37.0, 2149), (37.65, 2253), (38.2, 2357)):
        rest(t, t + 0.25, x, 1012, travel=0.35)
    # L11 under it: "side button ... move the page": the Pen button's Move page
    rest(39.9, 41.6, 1744, 1180)
    # 4: the highlighter ("highlighter"): its flyout; yellow, green, pink, blue
    tap(42.7, RAIL, HL, 0.3, travel=0.6)
    for t, x in ((43.4, 1757), (43.85, 1861), (44.3, 1965), (44.7, 2069)):
        rest(t, t + 0.2, x, 1012, travel=0.3)
    # 5: the eraser ("eraser"): the gap it cut ("only what you touch"); three sizes; then undo and redo; minus, plus
    tap(46.2, RAIL, ERASER, 0.3, travel=0.6)
    rest(47.2, 48.2, 975, 735)
    for t, x in ((48.75, 1757), (49.05, 1861), (49.35, 1965)):
        rest(t, t + 0.15, x, 1012, travel=0.25)
    away(50.0, 51.0)
    rest(54.25, 54.6, RAIL - 60, UNDO)
    rest(54.9, 55.6, RAIL - 60, REDO, travel=0.3)
    away(55.8, 56.7)
    rest(57.7, 58.1, 2277, 185)
    tap(58.7, 2496, 144, 0.25, travel=0.35)
    # 6: zoomed to 150 %: tap the percentage ("tap the percentage to fit the page"): the page fits again
    tap(61.4, 2387, 144, 0.3, travel=0.6)
    away(62.0, 62.9)
    # 7: the smoothed line: under its loops
    rest(66.2, 68.9, 420, 1160)
    away(69.1, 70.0)
    # 8: the straightened line: the nib held still at its end
    rest(72.4, 74.1, 1250, 1475, h=0.0)
    hold(74.3)
    k.append((74.6, 1250, 1475, HOVER))
    # 9-10: the Menu ("in the menu"), Left-handed: the tools move left
    tap(76.3, 2480, 45, 0.3, travel=0.9)
    tap(77.35, 2432, 813, 0.25, travel=0.4)
    away(77.9, 78.9)
    return k
