"""Slate guide 8, "When something goes wrong", in film seconds (30 fps): the VO cues (film/slate-tut-help takes, as
voiced), the shots (agent-06's h- bench shots), the stylus, the type and the mix. A film file for plan.py:
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-help.py > plan.json
The stylus acts only in the pen report: Menu, My pen isn't working (the macro), a touch on the cover and My pen works
again, each cutting to what it opens. The covers and banners arrive by themselves, so the stylus stays away."""
from plan import AWAY, HOVER

FILM = "slate-tut-help"
VO = {"L01": 2.0, "L02": 9.0, "L03": 17.4, "L04": 23.8, "L05": 31.4, "L06": 40.6, "L07": 46.5, "L08": 52.8}

W = "h-save-pill.png"  # the writing screen, saved
SHOTS = [
    ("s01-open", "open", W, 0.0, 4.6),
    ("s02-saved", "teach", W, 4.6, 11.3),
    ("s03-menu", "teach", "h-menu.png", 11.3, 12.4),
    ("s04-macro", "macro", "h-menu.png", 12.4, 14.5, {"tip": [2400, 1178], "focus": [2243, 1178], "touch": 13.3, "aim": [-0.013, -0.002]}),
    ("s05-cover", "teach", "h-pen-cover.png", 14.5, 18.8),
    ("s06-back", "teach", W, 18.8, 21.2),
    ("s07-cover", "teach", "h-pen-cover.png", 21.2, 23.0),
    ("s08-credit", "teach", "h-credit.png", 23.0, 30.9),
    ("s09-reconnect", "teach", "h-reconnect.png", 30.9, 40.3),
    ("s10-paused", "teach", "h-paused.png", 40.3, 46.1),
    ("s11-left", "teach", "h-left.png", 46.1, 52.3),
    ("s12-calm", "teach", W, 52.3, 57.4),
    ("s13-hand", "teach", "h-fatal.png", 57.4, 64.8),
    ("s14-end", "end", W, 64.8, 70.8),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TAPS = [13.3]  # the macro's tap on My pen isn't working

TITLE = {"label": "SLATE · STUDENT GUIDE 8", "lines": ["When something", "goes wrong"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 8", "heading": "Stay calm.",
           "items": ["Your writing is saved as you go", "My pen isn't working pauses your time", "Lost time is added back",
                     "To get help, raise your hand"]}
# the pilot's bed (80 bpm, 79.1 s) as it is; a beat's drop on the pen report tap; up under the end card
MIX = {"drops": [[13.25, 14.0]], "lift_from": 64.8, "accent": [13.3]}


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(4.6, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def hover(t, x, y, h=HOVER):
        k.append((t, x, y, h))

    def away(t0, t1):
        k.extend([(t0, *k[-1][1:]), (t1, *AWAY)])

    # 2: enters on "saved" and rests beside the Saved pill; then Menu, its tap cutting to the menu (3)
    k.append((5.2, *AWAY))
    hover(5.9, 1640, 430, 0.006)
    hover(8.0, 1640, 430, 0.006)
    hover(10.6, 2478, 46)
    tap(11.2, 2478, 46, 0.3)
    # 3: down the menu to My pen isn't working (the macro taps it, 4)
    hover(12.1, 2400, 1178)
    away(12.4, 13.0)
    # 5: the cover; the nib touches the screen on "pen", cutting back to the writing (6)
    k.append((17.6, *AWAY))
    hover(18.3, 700, 1300)
    k.extend([(18.6, 700, 1300, 0.0), (18.79, 700, 1300, 0.0), (18.8, 700, 1300, 0.0), (18.95, 700, 1300, 0.0)])
    hover(19.3, 700, 1300)
    hover(21.19, 1100, 1180)
    # 7: "Or tap My pen works again": over the button, a tap that cuts to the writing with its credit banner (8)
    hover(21.6, 1280, 1039)
    tap(22.6, 1280, 1039, 0.4)
    away(23.1, 24.0)
    return k
