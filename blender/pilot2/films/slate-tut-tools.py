"""Slate guide 6, "Tools", in film seconds (30 fps): the VO cues (film/slate-tut-tools takes, L07 re-voiced so it says
what the screens show: t-protractor has no angle badge), the shots (shots-1206 and agent-06's t- shots), the stylus,
the type and the mix. A film file for plan.py:
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-tools.py > plan.json
The stylus only taps where the next screen is the result (Pin shape is the macro; Protractor and the calculator's
button and MODE cut to what they open); elsewhere it hovers over what the voice names, or rests."""
from plan import AWAY, HOVER

FILM = "slate-tut-tools"
VO = {"L01": 2.0, "L02": 9.4, "L03": 23.3, "L04": 33.4, "L05": 40.0, "L06": 49.0, "L07": 58.3, "L08": 67.0, "L09": 75.5}

FLYOUT = "10-shapes-flyout-1206.png"
SHOTS = [
    ("s01-open", "open", FLYOUT, 0.0, 4.6),
    ("s02-limited", "teach", "t-rail-limited.png", 4.6, 9.2),
    ("s03-shapes", "teach", FLYOUT, 9.2, 15.75),
    ("s04-drag", "teach", "t-shape-drag.png", 15.75, 19.6),
    ("s05-macro", "macro", FLYOUT, 19.6, 22.6, {"tip": [1240, 1069], "focus": [1240, 1117], "touch": 20.5, "aim": [0.004, 0.004]}),
    ("s06-select", "teach", "q-copied.png", 22.6, 39.6),
    ("s07-text", "teach", "13-text-tool-1206.png", 39.6, 48.5),
    ("s08-ruler", "teach", "t-ruler-only.png", 48.5, 56.1),
    ("s09-ruled", "teach", "t-ruler-line.png", 56.1, 58.0),
    ("s10-inst", "teach", "t-instruments.png", 58.0, 63.95),
    ("s11-protractor", "teach", "t-protractor.png", 63.95, 70.45),
    ("s12-calc", "teach", "16-calculator-1206.png", 70.45, 81.8),
    ("s13-mode", "teach", "t-calc-mode.png", 81.8, 88.2),
    ("s14-end", "end", "16-calculator-1206.png", 88.2, 94.2),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TAPS = [20.5]  # the macro's Pin shape tap

TITLE = {"label": "SLATE · STUDENT GUIDE 6", "lines": ["Tools"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 6", "heading": "Your tools.",
           "items": ["Your exam decides which tools you get", "Select moves and resizes", "A ruler rules your pen line straight",
                     "The calculator never writes on your page"]}
# the pilot's bed (80 bpm, 79.1 s) extended twice by bars 13-16 (36-48 s) and 13-20 (36-60 s); a beat's drop on Pin shape
MIX = {"bed": [[0, 48.2], [36, 60.2], [36, 79.109]], "drops": [[20.45, 21.2]], "lift_from": 88.2, "accent": [20.5]}

RAIL = 2488
ITEMS = {"line": 1442, "arrow": 1618, "rect": 1794, "ellipse": 1970, "triangle": 2146, "table": 2322}


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(4.6, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def hover(t, x, y, h=HOVER):
        k.append((t, x, y, h))

    def away(t0, t1):
        k.extend([(t0, *k[-1][1:]), (t1, *AWAY)])

    # 2: the restricted rail, no stylus. 3: Shapes on the rail, then over each shape as it is named
    k.append((9.2, *AWAY))
    hover(9.75, RAIL, 1003)
    hover(10.0, RAIL, 1003)
    for t, it in ((10.3, "line"), (11.05, "arrow"), (11.85, "rect"), (12.8, "ellipse"), (13.6, "triangle"), (14.55, "table")):
        hover(t, ITEMS[it], 1069)
        hover(t + 0.3, ITEMS[it], 1069)
    # "Drag corner to corner": the nib lands where the rectangle starts; the cut is the drag, the nib at the far corner
    hover(15.5, 1499, 520)
    k.append((15.74, 1499, 520, 0.0))
    k.extend([(15.75, 2093, 816, 0.0), (19.3, 2093, 816, 0.0), (19.59, 2093, 816, HOVER)])
    # 6 (Select, q-copied): over the Select button, a tap on the picture, then rests on its corner square
    k.append((22.6, *AWAY))
    hover(23.7, RAIL, 1104)
    hover(24.3, RAIL, 1104)
    tap(25.0, 1720, 900, 0.35)
    hover(25.9, 1760, 940, 0.004)
    hover(30.2, 1760, 940, 0.004)
    hover(30.9, 2126, 1096, 0.0)
    hover(32.6, 2126, 1096, 0.0)
    # L04: over the bar below, then over Undo on the rail
    hover(33.6, 1700, 1440, 0.008)
    hover(36.2, 1700, 1440, 0.008)
    hover(36.95, RAIL, 352)
    hover(38.5, RAIL, 352)
    away(38.6, 39.5)
    # 7 (Text): over Text on the rail, a tap in the box, then over size, bold, italic and Done
    k.append((39.9, *AWAY))
    hover(40.5, RAIL, 1208)
    hover(41.6, RAIL, 1208)
    tap(42.5, 1430, 456, 0.35)
    for t, x in ((44.5, 1482), (45.05, 1715), (45.55, 1818), (46.8, 2094)):
        hover(t, x, 284)
        hover(t + 0.25, x, 284)
    hover(47.5, 2094, 284)
    away(47.6, 48.4)
    # 8: no stylus while the voice speaks of fingers; the nib sets down at the ruler's edge on "pen line", and the
    # cut on "rules" lands with the line ruled and the nib at its end (9)
    k.append((53.0, *AWAY))
    hover(53.65, 1300, 846)
    k.extend([(53.9, 1300, 846, 0.0), (56.09, 1300, 846, 0.0), (56.1, 1960, 846, 0.0), (57.3, 1960, 846, 0.0)])
    hover(57.6, 1960, 846)
    # 10 (Instruments): over each instrument as it is named, then a tap on Protractor that cuts to it on the page (11)
    hover(58.6, 1969, 1408)
    hover(59.6, 1969, 1408)
    hover(60.35, 2145, 1408)
    hover(60.8, 2145, 1408)
    hover(61.25, 2322, 1408)
    hover(62.4, 2322, 1408)
    tap(63.75, 1969, 1408, 0.5)
    away(64.3, 65.2)
    # L08: the calculator's button (its tap cuts to it open, 12), its top bar, then over Close
    k.append((69.2, *AWAY))
    hover(69.9, RAIL, 1441)
    tap(70.35, RAIL, 1441, 0.2)
    hover(71.5, 1644, 261)
    k.extend([(71.9, 1644, 261, 0.0), (72.8, 1644, 261, 0.0)])
    hover(73.1, 1644, 261)
    hover(73.75, 2304, 261)
    hover(74.7, 2304, 261)
    # L09: over SHIFT, DEG, RAD and History as they are named, then a tap on MODE that cuts to its list (13)
    hover(76.9, 1690, 722)
    hover(77.6, 1690, 722)
    hover(78.25, 1692, 376)
    hover(79.0, 1692, 376)
    hover(79.6, 1789, 376)
    hover(80.1, 1789, 376)
    hover(80.6, 2273, 376)
    hover(81.1, 2273, 376)
    tap(81.75, 1766, 261, 0.4)
    for t, y in ((82.4, 550), (83.3, 678), (84.25, 809)):
        hover(t, 1700, y)
        hover(t + 0.4, 1700, y)
    away(85.2, 86.3)
    return k
