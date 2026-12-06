"""Slate guide 6, "Tools", in film seconds (30 fps): the VO cues (film/slate-tut-tools takes, L07 re-voiced so it says
what the screens show: t-protractor has no angle badge), the shots (shots-1206 and agent-06's t- shots), the stylus,
the type and the mix. A film file for plan.py:
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-tools.py > plan.json
The stylus only taps where the next screen is the result (Pin shape is the macro; Protractor and the calculator's
button and MODE cut to what they open); elsewhere it hovers over what the voice names, or rests."""
from plan import AWAY, HOVER

FILM = "slate-tut-tools"
VO = {"L01": 2.0, "L02": 9.4, "L03": 23.3, "L04": 33.4, "L05": 40.0, "L06": 49.0, "L07": 58.3, "L08": 67.0, "L09": 75.5}

# The gesture shots' animated screens (screen.py): every object is cut from the real screenshot it is in, over the same
# screen with it cleaned away (the ruled page copied in from a clean column beside it), and moved as the app moves it.
RAIL = 2488
DRAW = {  # Rectangle, drawn out from corner to corner under the nib; the size badge when the drag ends
    "screens": {"rect": {"img": "t-shape-drag.png", "fill": [[1745, 698, 2010, 768, 1700]]},
                "page": {"img": "rect", "fill": [[1490, 510, 2105, 828, 1400]]}},
    "base": [[15.75, "page"]],
    "layers": [{"src": "rect", "clean": "page", "box": [1494, 514, 2100, 823], "grow": [[15.85, 17.5, 10]]},
               {"src": "t-shape-drag.png", "clean": "rect", "box": [1745, 698, 2010, 768], "on": 17.5}]}
SELECT = {  # the picture: a tap selects it (dashed box, corner square, bin); dragged; its corner square grows it
    "screens": {"unsel": {"img": "q-copied.png", "fill": [[1302, 695, 2134, 711, 1280], [1302, 1087, 2100, 1103, 1280],
                                                          [1302, 695, 1320, 1103, 1280], [2118, 695, 2134, 1058, 1280],
                                                          [2096, 1054, 2154, 1122, 1280], [1992, 560, 2168, 712, 1280]]},
                "bare": {"img": "q-copied.png", "fill": [[1298, 596, 2156, 1124, 1280]]}},
    "base": [[22.6, "unsel"], [25.05, "bare"]],
    "layers": [{"src": "q-copied.png", "clean": "bare", "box": [1298, 596, 2156, 1124], "on": 25.05,
                "move": [[29.4, 30.4]], "scale": [[31.3, 32.3]]}]}
_SEL = "12-select-tool.png"
SQ = [365, 912, 783, 1340]  # 12-select-tool's square with its selection (the arrow's tip beside it is kept)
_PASTE = [1195, 1490, 1322, 1536, [162, 163, 171], [18, 21, 41]]  # Paste, enabled once there is a copy (Copy's ink)
COPY = {  # Copy, Paste (the copy beside the original, picked; slate-native pasteShift: its width + 3 % of the page to
          # the right), Delete (gone), Undo (back, picked again)
    "screens": {"erased": {"img": "12-select-tool.png", "fill": [[365, 912, 777, 1340, 300], [777, 912, 783, 962, 300],
                                                                  [777, 1098, 783, 1147, 300], [777, 1288, 783, 1340, 300]]},
                "plain": {"img": "erased", "fill": [[397, 940, 753, 960, 480, "min", _SEL], [397, 1290, 753, 1309, 480, "min", _SEL]],
                          "rows": [[392, 947, 409, 1303, 1060, "min", _SEL], [742, 947, 759, 1303, 1060, "min", _SEL]]},
                "pasteon": {"img": "12-select-tool.png", "ink": [_PASTE]},
                "plainpaste": {"img": "plain", "ink": [_PASTE]}},
    "base": [[33.4, "12-select-tool.png"], [34.15, "pasteon"], [35.0, "plainpaste"]],
    "layers": [{"src": "12-select-tool.png", "clean": "erased", "box": SQ, "on": 35.0, "off": 36.2, "keys": [[0, 427, 0, 0]]},
               {"src": "12-select-tool.png", "clean": "erased", "box": SQ, "on": 37.65, "keys": [[0, 427, 0, 0]]}]}
TEXT = {  # a tap opens the box and its bar; "Given:" typed; Done closes the box and leaves the text
    "screens": {"boxonly": {"img": "13-text-tool-1206.png", "fill": [[1403, 436, 1495, 469, 1300]]},
                "notext": {"img": "13-text-tool-1206.png", "fill": [[1250, 200, 2300, 380, 2330], [1380, 385, 2372, 480, 1300]]},
                "typed": {"img": "notext", "from": [[1403, 436, 1495, 469, "13-text-tool-1206.png"]]}},
    "base": [[39.6, "notext"], [47.1, "typed"]],
    "layers": [{"src": "boxonly", "clean": "notext", "box": [1250, 200, 2380, 480], "on": 42.55, "off": 47.1},
               {"src": "13-text-tool-1206.png", "clean": "boxonly", "box": [1400, 436, 1500, 469], "on": 42.55, "off": 47.1,
                "type": [42.8, 43.7, [1426, 1432, 1450, 1467, 1481, 1495]]}]}
RULER = {  # dragged into place and turned (the voice's fingers; no stylus), then a pen line along its edge: the badge
    "screens": {"nobadge": {"img": "t-ruler-line.png", "fill": [[1825, 725, 2005, 800, 1700]]},
                "noruler": {"img": "nobadge", "fill": [[1248, 842, 2254, 955, 2300]]}},
    "base": [[48.5, "noruler"]],
    "layers": [{"src": "nobadge", "clean": "noruler", "box": [1248, 842, 2254, 955],
                "keys": [[49.5, 60, 330, 0], [50.9, 0, 0, 0], [51.5, 0, 0, 0], [52.1, 0, 0, -9], [52.5, 0, 0, -9], [53.1, 0, 0, 0]]},
               {"src": "t-ruler-line.png", "clean": "nobadge", "box": [1825, 725, 2005, 800], "on": 55.95}]}

FLYOUT = "10-shapes-flyout-1206.png"
SHOTS = [
    ("s01-open", "open", FLYOUT, 0.0, 4.6),
    ("s02-limited", "teach", "t-rail-limited.png", 4.6, 9.2),
    ("s03-shapes", "teach", FLYOUT, 9.2, 15.75),
    ("s04-drag", "teach", "t-shape-drag.png", 15.75, 19.6, {"anim": DRAW}),
    ("s05-macro", "macro", FLYOUT, 19.6, 22.6, {"tip": [1240, 1069], "focus": [1240, 1117], "touch": 20.5, "aim": [0.004, 0.004]}),
    ("s06-select", "teach", "q-copied.png", 22.6, 33.4, {"anim": SELECT}),
    ("s06b-copy", "teach", "12-select-tool.png", 33.4, 39.6, {"anim": COPY}),
    ("s07-text", "teach", "13-text-tool-1206.png", 39.6, 48.5, {"anim": TEXT}),
    ("s08-ruler", "teach", "t-ruler-line.png", 48.5, 58.0, {"anim": RULER}),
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
    # "Drag corner to corner": the nib lands where the rectangle starts and draws it out (4), held at the far corner
    hover(15.5, 1499, 520)
    k.extend([(15.74, 1499, 520, 0.0), (15.85, 1499, 520, 0.0), (17.5, 2093, 816, 0.0), (19.3, 2093, 816, 0.0)])
    hover(19.59, 2093, 816)
    # 6 (Select, q-copied): over the Select button, a tap on the picture picks it; a drag moves it, its corner square
    # (now at 2245, 1028) grows it
    k.append((22.6, *AWAY))
    hover(23.7, RAIL, 1104)
    hover(24.3, RAIL, 1104)
    tap(25.0, 1720, 900, 0.35)
    hover(28.9, 1720, 900)
    k.extend([(29.2, 1720, 900, 0.0), (29.4, 1720, 900, 0.0), (30.4, 1840, 840, 0.0), (30.6, 1840, 840, 0.0)])
    hover(30.85, 1840, 840)
    hover(31.0, 2245, 1028)
    k.extend([(31.15, 2245, 1028, 0.0), (31.3, 2245, 1028, 0.0), (32.3, 2328, 1077, 0.0), (32.45, 2328, 1077, 0.0)])
    hover(32.75, 2328, 1077)
    # 6b (12-select-tool, L04): Copy, Paste, Delete in the bar below, then Undo on the rail
    k.append((33.4, *AWAY))
    hover(33.75, 935, 1512)
    tap(34.1, 935, 1512, 0.25)
    hover(34.6, 1258, 1512)
    tap(34.95, 1258, 1512, 0.25)
    hover(35.7, 1478, 1512)
    tap(36.15, 1478, 1512, 0.3)
    hover(37.15, RAIL, 352)
    tap(37.6, RAIL, 352, 0.3)
    hover(38.4, RAIL, 352)
    away(38.6, 39.5)
    # 7 (Text): over Text on the rail, a tap opens the box, "Given:" types in; over size, bold and italic; Done closes it
    k.append((39.9, *AWAY))
    hover(40.5, RAIL, 1208)
    hover(41.6, RAIL, 1208)
    tap(42.5, 1430, 456, 0.35)
    for t, x in ((44.5, 1482), (45.05, 1715), (45.55, 1818)):
        hover(t, x, 284)
        hover(t + 0.25, x, 284)
    hover(46.6, 2094, 284)
    tap(47.05, 2094, 284, 0.3)
    away(47.6, 48.4)
    # 8: no stylus while the ruler is dragged and turned (the voice's fingers); the nib sets down at its 0 on "pen line"
    # and rules along its top edge to 12.1 cm, the badge showing as it ends
    k.append((53.0, *AWAY))
    hover(53.65, 1290, 846)
    k.extend([(53.9, 1290, 846, 0.0), (54.0, 1290, 846, 0.0), (55.9, 2038, 846, 0.0), (57.3, 2038, 846, 0.0)])
    hover(57.6, 2038, 846)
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
