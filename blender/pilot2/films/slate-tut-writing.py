"""Slate guide 2, "Writing", in film seconds (30 fps): the VO cues, the shots, the stylus's track over the teaching
shots, the type and the mix. A film file for plan.py (see films/pilot.py).
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-writing.py > plan.json
Screens: shots-1206 (slate-native shots/tutorial-1206), w2-*: the bench session's own order (ink, highlighter, eraser,
zoom, smooth line, straightened line), then the menu and Left-handed (another session's page); p3-01/p3-10/p3-13: the page
arrow and the question arrow (shots-1206 @ 308b956)."""
from plan import AWAY, HOVER

FILM = "slate-tut-writing"

# VO line -> start (s). The film's takes, all kept; L11 (the pen's side button) moved to sit under the ink flyout,
# whose "Pen button: Move page" is the control it names. L15 is new (same voice and settings): the two navigations
# students mix up, the page arrows ("Previous/Next page") and the question arrows ("Previous/Next question").
VO = {"L01": 1.2, "L02": 5.8, "L03": 13.2, "L04": 18.8, "L05": 33.0, "L11": 39.2, "L06": 42.3, "L07": 45.8,
      "L08": 54.2, "L09": 57.2, "L10": 65.4, "L12": 71.2, "L13": 75.0, "L15": 79.9, "L14": 91.6}  # L14 a second before the end card (the shared end move is 6 s)

# (id, kind, screen, t0, t1[, opts]). Teaching shots share one locked camera: their cuts are the app changing state.
SHOTS = [
    ("s01-open", "open", "w2-01-writing-blank.png", 0.0, 5.4),
    ("s02-page", "teach", "w2-01-writing.png", 5.4, 33.75),
    ("s03-ink", "teach", "w2-02-ink-flyout.png", 33.75, 42.9),
    ("s04-hl", "teach", "w2-03-highlighter-flyout.png", 42.9, 46.6),
    ("s05-erase", "teach", "w2-04-eraser-flyout.png", 46.6, 58.9),
    ("s06-zoom", "teach", "w2-05-zoomed.png", 58.9, 61.6),
    ("s07-smooth", "teach", "w2-06-smooth-closeup.png", 61.6, 70.9),
    ("s08-straight", "teach", "w2-07-straighten.png", 70.9, 76.55, {"anim": "held"}),
    ("s09-menu", "teach", "w2-08-menu-left-handed.png", 76.55, 77.6),
    ("s10-left", "teach", "w2-09-left-handed-on.png", 77.6, 79.4),
    # page vs question arrows (p3-*: another bench session, a different exam): the page arrow turns Q2 to page 2 of 2,
    # the question arrow goes to question 3, page 1 of 1
    ("s11-pages", "teach", "p3-10-q2-page2.png", 79.4, 84.7, {"anim": "nav1"}),
    ("s12-page2", "teach", "p3-10-q2-page2.png", 84.7, 89.1, {"anim": "nav2"}),
    ("s13-question", "teach", "p3-13-next-question.png", 89.1, 92.6, {"anim": "nav3"}),
    ("s14-end", "end", "p3-13-next-question.png", 92.6, 98.6),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}

TITLE = {"label": "SLATE · STUDENT GUIDE 2", "lines": ["Writing"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 2", "heading": "Write.",
           "items": ["Only the pen writes", "Your palm can rest", "Zoom with minus and plus"]}
# the film's own temp bed (film-temptrack cinematic, seed 1, 80 bpm, rendered to the film's length); up under the end card
MIX = {"lift_from": 92.6, "bed": [[0, 78.0], [66.0, 88.4]]}  # the bed again from bar 23, to cover the 98.6 s

REST = 0.004  # the nib just off the glass, pointing
# Examples in use: the screen under the stylus goes from a real "before" screen to the shot's own screen along the nib's
# path. (t0, t1, x0, x1, y, band, shot): the nib on the glass from x0 to x1 at y; a pixel that differs between the two
# screens shows the "after" once the nib has passed its column within y +- band. Nothing drawn: both screens are real.
STROKES = [
    (6.1, 8.3, 298, 1419, 484, 60, "s02-page"),      # the pen writes line 1 ("only the pen writes")
    (9.05, 9.9, 296, 748, 590, 45, "s02-page"),     # line 2
    (10.6, 12.5, 298, 1330, 699, 45, "s02-page"),    # line 3
    (45.25, 45.75, 1447, 318, 482, 30, "s04-hl"),    # the highlighter back across line 1 (right to left)
    (47.3, 48.2, 540, 1005, 697, 35, "s05-erase"),   # the eraser through "1200 x 3.75": the 1 and the 75 go
    (63.4, 65.6, 297, 1205, 1106, 70, "s07-smooth"),  # v2: "loop all the little lines" written, before "Slate smooths"
]
SCREENFX = {"s02-page": "w2-01-writing-blank.png", "s04-hl": "w2-02-ink-flyout.png",
            "s05-erase": "w2-03-highlighter-flyout.png", "s07-smooth": "w2-06-noloops.png"}  # shot -> its "before" screen (same bench session)

BAR, BELOW = 146, 215  # the page bar's row (p3-*), and just under it, where the nib leaves the counter and tag readable
PCOUNT, NEXTPAGE, QPAIR, NEXTQ, QTAG = 515, 657, 900, 953, 1210  # "Page n of m", Next page, the question pair, Next question, the tag
HELD_X, HELD_Y, WOBBLY_Y = (297, 1250), 1477, 1373  # the held line on w2-07, and the freehand one above it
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

    def stroke(t0, t1, x0, x1, y, travel=0.5):
        """The nib down at x0, across to x1 on the glass (a key every ~150 px, a little up and down like a hand), up."""
        hold(t0 - 0.2 - travel)
        k.extend([(t0 - 0.2, x0, y, HOVER), (t0, x0, y, 0.0)])
        n = max(2, round(abs(x1 - x0) / 150))
        k.extend((t0 + (t1 - t0) * i / n, x0 + (x1 - x0) * i / n, y + (6 if i % 2 else -6) * (i < n), 0.0)
                 for i in range(1, n + 1))
        k.append((t1 + 0.15, x1, y, HOVER))

    st = {round(a[0], 2): a for a in STROKES}

    # 2: "only the pen writes": the pen writes the page's three lines; off for the palm line
    for t in (6.1, 9.05, 10.6):
        stroke(*st[t][:5], travel=0.9 if t == 6.1 else 0.4)
    away(12.7, 13.5)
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
    for t, x, d in ((43.4, 1757, 0.2), (43.85, 1861, 0.2), (44.3, 1965, 0.2), (44.7, 2069, 0.1)):
        rest(t, t + d, x, 1012, travel=0.3)
    stroke(*st[45.25][:5], travel=0.25)  # and across line 1: it turns yellow
    # 5: the eraser ("eraser"): rubs through a line ("only what you touch"); three sizes; then undo and redo; minus, plus
    tap(46.55, RAIL, ERASER, 0.15, travel=0.45)
    stroke(*st[47.3][:5], travel=0.1)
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
    # 7: the line written with its loops, then the nib under them ("loops look round")
    stroke(*st[63.4][:5], travel=0.3)
    rest(66.2, 68.9, 420, 1160, travel=0.5)
    away(69.1, 70.0)
    # 8: a line drawn freehand (wobbly as the hand is), the nib held still at its end for 1.6 s: it straightens
    hold(71.0)
    k.extend([(71.25, HELD_X[0], HELD_Y, HOVER), (71.4, HELD_X[0], HELD_Y, 0.0)])
    n = 6
    k.extend((71.4 + 1.1 * i / n, HELD_X[0] + (HELD_X[1] - HELD_X[0]) * i / n, HELD_Y + (5 if i % 2 else -5) * (i < n), 0.0)
             for i in range(1, n + 1))
    hold(74.1)
    k.append((74.4, HELD_X[1], HELD_Y, HOVER))
    # 9-10: the Menu ("in the menu"), Left-handed: the tools move left
    tap(76.3, 2480, 45, 0.3, travel=0.9)
    tap(77.35, 2432, 813, 0.25, travel=0.4)
    away(77.9, 78.9)
    # 11-13: "two kinds of arrows": under the page pair, then the question pair; "the page arrows turn the pages":
    # Next page, then under "Page 2 of 2"; "the question arrows ... next question": Next question, then under the tag
    rest(80.5, 80.95, PCOUNT, BELOW, travel=0.9)
    rest(81.25, 81.7, QPAIR, BELOW, travel=0.3)
    rest(83.45, 83.95, NEXTPAGE, BELOW, travel=0.5)
    tap(84.6, NEXTPAGE, BAR, 0.3, travel=0.3)
    rest(85.35, 86.3, PCOUNT, BELOW, travel=0.3)
    rest(86.95, 87.6, QPAIR, BELOW, travel=0.4)
    tap(89.0, NEXTQ, BAR, 0.3, travel=0.3)
    rest(89.75, 90.2, QTAG, BELOW, travel=0.3)
    away(90.25, 90.95)
    return k

# v2: the page-arrow beat as one session. p3-01 (page 1 of 2) is another bench session than p3-10/p3-13: its top bar and
# tool rail are taken from p3-10, and the exam clock is set from the screenshots' own digits (clock-digits.png,
# films/slate-tut-writing-screens.py) and runs one second a second across the two cuts: 1:29:05 when the beat opens,
# 1:29:00 at the page arrow (p3-10's own reading), 1:28:56 at the question arrow (p3-13's).
NAV_SCREENS = {"p3-01-same": {"img": "p3-01-pagebar.png", "from": [[0, 0, 2560, 96, "p3-10-q2-page2.png"],
                                                                     [2380, 200, 2560, 1600, "p3-10-q2-page2.png"]]}}
NAV_CLOCK = {"atlas": "clock-digits.png", "cells": [[1292, 1317], [1324, 1348], [1348, 1372], [1379, 1402],
                                                    [1402, 1426]],
             "y": [26, 70], "start": [79.4 - 0.25, 1 * 3600 + 29 * 60 + 5]}
# s08: while the pen draws, the line is the freehand one above it (w2-07's own wobbly stroke, set down 104 px), revealed
# under the nib; held still 1.6 s at its end, it is the straight line (w2-07)
HELD_ANIM = {"base": [[70.9, "w2-07-noline.png"], [74.0, "w2-07-straighten.png"]],
             "layers": [{"src": "w2-07-straighten.png", "clean": "w2-07-nolines.png", "box": [290, 1352, 1270, 1398],
                         "alpha": "diff", "on": 71.4, "off": 74.0, "keys": [[71.4, 0, HELD_Y - WOBBLY_Y, 0]],
                         "type": [71.4, 72.5, [297 + round(953 * (i + 1) / 33) for i in range(33)]]}]}
ANIM = {"held": HELD_ANIM, "nav1": {"screens": NAV_SCREENS, "base": [[79.4, "p3-01-same"]], "clock": NAV_CLOCK},
        "nav2": {"screens": NAV_SCREENS, "base": [[84.7, "p3-10-q2-page2.png"]], "clock": NAV_CLOCK},
        "nav3": {"screens": NAV_SCREENS, "base": [[89.1, "p3-13-next-question.png"]], "clock": NAV_CLOCK}}
SHOTS = [x[:5] + ({**x[5], "anim": ANIM[x[5]["anim"]]},) if len(x) > 5 and isinstance(x[5].get("anim"), str) else x
         for x in SHOTS]
