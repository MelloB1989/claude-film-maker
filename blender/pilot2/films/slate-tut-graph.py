"""Slate guide 4, "Graph paper", in film seconds (30 fps): choosing graph paper, the rail's Graph button and its four
tools (Point, Axes, Line, Curve), what Slate leaves to the student, and which papers have the button.
Screens are shots-1206 (2560x1600); a cut is the app changing state, mostly on the stylus's lift from a tap.
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-graph.py > plan.json"""
from plan import AWAY, HOVER

FILM = "slate-tut-graph"

# VO line -> start (s); the film's own takes.
VO = {"L01": 1.0, "L02": 6.4, "L03": 11.8, "L04": 18.0, "L05": 21.2, "L06": 29.6, "L07": 41.6, "L08": 48.0,
      "L09": 55.0, "L10": 59.2, "L11": 64.4, "L12": 74.6}


def at(line, rel):
    """A word of a line, by its start in the take (vo/<line>.json)."""
    return round(VO[line] + rel, 3)


SHOTS = [
    ("s01-open", "open", "g4-08-curve-drawn.png", 0.0, 5.4),
    ("s02-ruled", "teach", "paper-type-ruled.png", 5.4, 7.05),          # the paper button
    ("s03-picker", "teach", "g4-01-paper-picker-graph.png", 7.05, 9.05),  # Graph 5 mm
    ("s04-rail", "teach", "g4-02-graph-rail.png", 9.05, 16.2),          # the Graph button, between Shapes and Select
    ("s05-macro", "macro", "g4-02-graph-rail.png", 16.2, 17.9, {"tip": [2470, 1062], "focus": [2488, 1053], "touch": 17.4}),
    ("s06-panel", "teach", "g4-03-graph-panel.png", 17.9, 21.45),       # Point, Axes, Line, Curve; taps Point
    ("s07-point", "teach", "g4-04-point.png", 21.45, 29.2),
    ("s08-panel", "teach", "g4-03-graph-panel.png", 29.2, 29.85),        # taps Axes
    ("s09-empty", "teach", "g4-02-graph-rail.png", 29.85, 30.75),
    ("s10-origin", "teach", "g4-05-origin-ring.png", 30.75, 33.85),     # pressed at the origin, drags, lifts
    ("s11-axes", "teach", "g4-05-axes-drawn.png", 33.85, 41.3),
    ("s12-crosses", "teach", "g4-04-point.png", 41.3, 44.65),           # Line: one point, then another
    ("s13-line", "teach", "g4-06-line.png", 44.65, 50.35),               # Curve: three crosses in order
    ("s14-chosen", "teach", "g4-07-curve.png", 50.35, 51.3),            # Done
    ("s15-plotted", "teach", "graph-curve-plotted.png", 51.3, 54.8),
    ("s16-drawn", "teach", "g4-08-curve-drawn.png", 54.8, 64.3),        # no numbers, no fit; ordinary ink
    ("s17-g5", "teach", "paper-type-graph-5mm.png", 64.3, 66.0),        # each paper as it is named, the nib at the rail
    ("s18-g1", "teach", "paper-type-graph-1mm.png", 66.0, 67.45),
    ("s19-semilog", "teach", "paper-type-semilog.png", 67.45, 68.5),
    ("s20-loglog", "teach", "paper-type-loglog.png", 68.5, 69.6),
    ("s21-dot", "teach", "paper-type-dot-5mm.png", 69.6, 71.3),
    ("s22-iso", "teach", "paper-type-isometric.png", 71.3, 72.25),
    ("s23-polar", "teach", "paper-type-polar.png", 72.25, 74.2),
    ("s24-end", "end", "graph-curve-plotted.png", 74.2, 81.6),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TAPS = [17.4]  # the macro's Graph button

TITLE = {"label": "SLATE · STUDENT GUIDE 4", "lines": ["Graph", "paper"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 4", "heading": "Plot it yourself.",
           "items": ["Pick graph paper first", "Then Graph, and a tool", "You write the numbers"]}
MIX = {"drops": [[17.35, 18.1]], "lift_from": 74.2, "accent": [17.4]}

PT = 0.004  # pointing: the nib just above the glass
GRAPH_BTN = (2440, 1053)  # beside the rail's Graph button (between Shapes and Select)
X1, X2, X3, X4, X5, X6 = (521, 1148), (697, 947), (867, 836), (1093, 722), (1263, 722), (1499, 689)  # the crosses
ORIGIN = (583, 1287)


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(5.4, *AWAY)]

    def tap(t, x, y, before=0.3, after=0.45):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + after, x, y, HOVER)])

    def point(t, x, y, until):
        k.extend([(t, x, y, PT), (until, x, y, PT)])

    # s02-03: the paper button, then Graph 5 mm ("choose graph paper"): the sheet closes on the pick
    tap(6.9, 1579, 146, 0.4)
    tap(8.9, 1276, 490, 0.4)
    point(9.9, 1250, 800, 11.6)                                   # "your exam must offer it"
    # s04: the Graph button, Shapes, Select, back to Graph
    point(at("L03", 1.3), *GRAPH_BTN, at("L03", 2.7))
    point(at("L03", 2.9), 2440, 952, at("L03", 3.3))
    point(at("L03", 3.5), 2440, 1158, at("L03", 4.0))
    point(at("L03", 4.15), *GRAPH_BTN, 16.15)
    # s05 is the macro's touch on the Graph button; the teaching pen lifts from it into the panel
    k.extend([(16.2, 2470, 1062, HOVER), (17.9, 2470, 1062, 0.002), (18.2, 2470, 1062, HOVER)])
    # s06: each tool as it is named, then Point
    for x, w in ((1794, 0.68), (1970, 1.08), (2146, 1.50), (2322, 1.94)):
        point(at("L04", w - 0.05), x, 1200, at("L04", w + 0.18))
    tap(21.3, 1794, 1145, 0.35)
    # s07: taps where a point goes; at a cross ("snaps"), at the first ("a small cross")
    tap(at("L05", 1.6), *X3)
    point(at("L05", 3.2), X2[0] + 40, X2[1] + 40, at("L05", 5.4))
    point(at("L05", 6.2), X1[0] + 40, X1[1] + 40, 28.9)
    # s08: Axes in the panel; s09-10: pressed at the origin, a little drag, lifted on "lift"
    tap(29.7, 1970, 1145, 0.3, 0.3)
    k.extend([(30.55, *ORIGIN, HOVER), (30.75, *ORIGIN, 0.0), (at("L06", 2.9), *ORIGIN, 0.0),
              (at("L06", 3.6), ORIGIN[0] + 24, ORIGIN[1] - 10, 0.0), (at("L06", 4.2), ORIGIN[0] + 24, ORIGIN[1] - 10, 0.0),
              (at("L06", 4.55), ORIGIN[0] + 24, ORIGIN[1] - 10, HOVER)])
    # s11: along the x axis, up the y axis, the arrow, then beside the origin ("you write the numbers")
    point(at("L06", 6.0), 1500, 1330, at("L06", 6.5))
    point(at("L06", 6.9), 630, 800, at("L06", 7.7))
    point(at("L06", 8.1), 630, 300, at("L06", 9.4))
    point(at("L06", 10.0), 720, 1340, 41.1)
    # s12: Line: one point, then another; s13: along the line
    tap(at("L07", 1.4), *X1)
    tap(at("L07", 2.9), *X4, 0.4)
    point(at("L07", 4.4), 807, 960, at("L07", 5.8))
    # s13-14: Curve: three crosses in order, then Done
    tap(48.85, *X2, 0.35, 0.2)
    tap(49.55, *X5, 0.25, 0.2)
    tap(50.2, *X6, 0.2, 0.25)
    tap(51.15, 1623, 1510, 0.35)
    # s15: All points, left to right
    point(at("L08", 3.9), 923, 1560, 54.6)
    # s16: the student's numbers, the curve (no fitted line), then undo, erase, select in the rail
    point(at("L09", 0.8), 813, 1365, at("L09", 2.0))
    point(at("L09", 2.3), 1000, 900, at("L10", 1.4))
    point(at("L10", 2.0), 2440, 300, at("L10", 2.7))
    point(at("L10", 2.85), 2440, 740, at("L10", 3.45))
    point(at("L10", 3.6), 2440, 1155, at("L10", 4.4))
    # s17-23: held beside the Graph button while the paper changes under it; isometric and polar have none
    point(64.2, *GRAPH_BTN, 74.2)
    return k
