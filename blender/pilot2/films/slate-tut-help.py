"""Slate guide 8, "When something goes wrong", in film seconds (30 fps): the VO cues (film/slate-tut-help takes, as
voiced), the shots (agent-06's h- bench shots), the stylus, the type and the mix. A film file for plan.py:
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-help.py > plan.json

v2: every beat happens on the screen as the voice names it (screen.py, from the real captures only): the app reopens
with the answer still there (Restored, nothing was lost); the stylus opens the Menu and the cover drops on My pen isn't
working; the nib's touch lifts it, My pen works again clears it; the time-back banner rises as the clock gains the 17 s;
the Reconnecting and Paused covers appear and clear over the same paper; You left the exam rises and is tapped closed;
the stylus lifts off the glass on "raise your hand"; the Please raise your hand cover appears. The VO is unchanged.

Screens built from the captures (src/), each named for what it shows:
  W2      the writing (h-save-pill) with h-credit's seconds: 3:33:19, the clock every Focus screen keeps
  W3      W2 with the seconds of h-menu (tens) and h-restored (ones): 3:33:36, after the 17 s credit
  Rtip    the app reopened: h-restored (its tip) with W2's clock, the banner cleaned off (the ruled page repeated)
  Wmenu   W2 with the open Menu from h-menu (the panel and the pressed menu button)
  grey    h-pen-cover with its card cleaned off (the cover's flat grey)
  Hcc     h-credit without its banner, the clean the banner is cut against
  SP      h-break-clean (the connection-break screen without its banner: the strip under it is h-fatal's, undimmed by
          the cover's fitted 0.36 dim: films/slate-tut-help-clean.py) with the clock moved to 3:33:01 from its own
          digits, as on h-reconnect
  Spause, Sfatal  h-paused, h-fatal with h-reconnect's clock (3:33:01): the time stays where it was paused
  Lc      h-left without its banner"""
from plan import AWAY, HOVER

FILM = "slate-tut-help"
VO = {"L01": 2.0, "L02": 9.0, "L03": 17.4, "L04": 23.8, "L05": 31.4, "L06": 40.6, "L07": 46.5, "L08": 52.8}

BANNER = [800, 1352, 1760, 1552]  # every banner's box (Focus and Side alike)
UNDER = [780, 1330, 1780, 1575, 400]  # the page under a banner, its rules repeated from column 400
SCREENS = {
    "W2": {"img": "h-save-pill.png", "from": [[1376, 18, 1430, 78, "h-credit.png"]]},
    "W3": {"img": "W2", "from": [[1376, 18, 1403, 78, "h-menu.png"], [1403, 18, 1430, 78, "h-restored.png"]]},
    "Rtip": {"img": "h-restored.png", "from": [[1290, 18, 1430, 78, "W2"]], "fill": [UNDER]},
    "Wmenu": {"img": "W2", "from": [[1940, 88, 2560, 1275, "h-menu.png"], [2410, 0, 2560, 88, "h-menu.png"]]},
    "grey": {"img": "h-pen-cover.png", "fill": [[600, 300, 1960, 1300, 100]]},
    "Hcc": {"img": "h-credit.png", "fill": [UNDER]},
    "SP": {"img": "h-break-clean.png", "patch": [[1690, 18, 1714, 78, 1636, 18], [1636, 18, 1660, 78, 1614, 18]]},
    "SPB": {"img": "SP", "from": [[770, 1325, 1790, 1585, "h-credit-connection-break.png"]]},
    "Srec": {"img": "h-reconnect.png"},
    "Spause": {"img": "h-paused.png", "from": [[1576, 14, 1720, 82, "h-reconnect.png"]]},
    "Sfatal": {"img": "h-fatal.png", "from": [[1576, 14, 1720, 82, "h-reconnect.png"]]},
    "Lc": {"img": "h-left.png", "fill": [UNDER]},
}


def rise(src, t, clean=None, close=None, dy=230):
    """A banner sliding up into place at t (0.35 s), and down off the screen from `close` if given (a tap to close)."""
    keys = [[t, 0, dy, 0], [t + 0.35, 0, 0, 0]]
    if close:
        keys += [[close, 0, 0, 0], [close + 0.3, 0, dy, 0]]
    L = {"src": src, "box": BANNER, "alpha": "box", "on": t, "keys": keys}
    if close:
        L["off"] = close + 0.3
    return L


def drop(t):
    """The pen cover's card dropping into place over the grey at t."""
    return {"src": "h-pen-cover.png", "clean": "grey", "box": [700, 380, 1860, 1250], "on": t,
            "keys": [[t, 0, -110, 0], [t + 0.3, 0, 0, 0]]}


def anim(base, *layers):
    return {"anim": {"screens": SCREENS, "base": base, "layers": list(layers)}}


SHOTS = [
    ("s01-open", "open", "h-save-pill.png", 0.0, 4.6),
    # saved as you go: the app reopens with the answer there (Restored), its banner closes; then the Menu
    ("s02-saved", "teach", "h-save-pill.png", 4.6, 11.3,
     anim([[4.6, "W2"], [6.85, "Rtip"], [8.6, "W2"], [11.15, "Wmenu"]], rise("h-restored.png", 6.85, close=8.3))),
    ("s03-menu", "teach", "h-menu.png", 11.3, 12.4, anim([[11.3, "Wmenu"]])),
    ("s04-macro", "macro", "h-menu.png", 12.4, 14.5, {"tip": [2400, 1178], "focus": [2243, 1178], "touch": 13.3, "aim": [-0.013, -0.002]}),
    # the cover drops on the tap; the nib's touch lifts it
    ("s05-cover", "teach", "h-pen-cover.png", 14.5, 18.8, anim([[14.5, "grey"], [18.62, "W2"]], dict(drop(14.5), off=18.62))),
    ("s06-back", "teach", "h-save-pill.png", 18.8, 21.2, anim([[18.8, "W2"]])),
    # again, and My pen works again clears it
    ("s07-cover", "teach", "h-pen-cover.png", 21.2, 23.0, anim([[21.2, "W2"], [21.3, "grey"], [22.62, "W2"]], dict(drop(21.3), off=22.62))),
    # the time-back banner rises as the clock gains the 17 s
    ("s08-credit", "teach", "h-credit.png", 23.0, 30.9, anim([[23.0, "W2"], [23.35, "W3"]], rise("h-credit.png", 23.35))),
    # the Reconnecting cover appears on "drops" and clears; the connection-break credit rises
    ("s09-reconnect", "teach", "h-reconnect.png", 30.9, 40.3,
     anim([[30.9, "SP"], [33.2, "Srec"], [39.7, "SP"]], rise("h-credit-connection-break.png", 39.75))),
    # the invigilator's pause: the cover appears and clears, the time where it was
    ("s10-paused", "teach", "h-paused.png", 40.3, 46.1, anim([[40.3, "SPB"], [41.65, "Spause"], [43.85, "SP"]])),
    # You left the exam rises on "see", and is tapped closed
    ("s11-left", "teach", "h-left.png", 46.1, 52.3, anim([[46.1, "Lc"]], rise("h-left.png", 48.1, close=51.75))),
    # no call button; the stylus lifts off the glass on "raise your hand"
    ("s12-calm", "teach", "h-save-pill.png", 52.3, 57.4, anim([[52.3, "W2"]])),
    ("s13-hand", "teach", "h-fatal.png", 57.4, 64.8, anim([[57.4, "SP"], [57.85, "Sfatal"]])),
    ("s14-end", "end", "h-save-pill.png", 64.8, 70.8),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TAPS = [13.3]  # the macro's tap on My pen isn't working

TITLE = {"label": "SLATE · STUDENT GUIDE 8", "lines": ["When something", "goes wrong"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 8", "heading": "Stay calm.",
           "items": ["Your writing is saved as you go", "My pen isn't working pauses your time", "Lost time is added back",
                     "To get help, raise your hand"]}
# the pilot's bed (80 bpm, 79.1 s) as it is; a beat's drop on the pen report tap; up under the end card
MIX = {"drops": [[13.25, 14.0]], "lift_from": 64.8, "accent": [13.3]}

REST = 0.004  # the nib just above the glass: pointing at what the voice names, no tap


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(4.6, *AWAY)]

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

    # 2 "saved": the Saved pill; the app reopens, the answer still there; then the Menu (3), down to the pen report
    point(5.75, 6.6, 1560, 62, 0.9)
    point(7.25, 8.3, 900, 640)
    tap(11.15, 2478, 46, 0.35, 1.2)
    go(12.1, 2400, 1178, HOVER)
    away(12.4, 13.0)
    # 5 the cover; "time" on its words; the nib touches the screen on "pen" and the cover lifts (6)
    point(15.7, 16.5, 1280, 830, 0.7)
    go(18.3, 700, 1300, HOVER, 1.0)
    k.extend([(18.6, 700, 1300, 0.0), (18.95, 700, 1300, 0.0)])
    go(19.3, 700, 1300, HOVER, 0.35)
    go(21.19, 1100, 1180, HOVER, 1.2)
    # 7 "Or tap My pen works again"
    tap(22.6, 1280, 1039, 0.4)
    # 8 the clock gains the seconds ("added back"); how much; the new end time
    point(25.8, 26.6, 1330, 56, 0.9)
    point(27.9, 28.7, 960, 1404)
    point(29.4, 30.2, 1520, 1458)
    away(30.25, 30.9)
    # 9 the Reconnecting cover; the answers under it; the clock, paused
    point(34.4, 35.4, 1280, 812, 0.9)
    point(36.6, 37.5, 1445, 451)
    point(38.3, 39.3, 1650, 56)
    away(39.4, 40.2)
    # 10 the paused cover's "you lose nothing"; the clock as it clears
    point(42.7, 43.5, 1280, 935, 0.9)
    point(44.4, 45.4, 1650, 56)
    away(45.5, 46.1)
    # 11 the banner, "recorded for your invigilator", tapped closed
    point(48.5, 49.5, 1030, 1404, 0.9)
    point(50.3, 51.1, 1460, 1458)
    tap(51.75, 1300, 1460, 0.3)
    away(52.2, 52.9)
    # 12 "no call button": along the top bar; "raise your hand": the stylus lifts off the glass and away
    point(53.75, 54.2, 2310, 48, 0.8)
    point(54.6, 55.1, 2478, 48)
    go(56.45, 1900, 700, 0.07, 1.0)
    away(56.6, 57.35)
    # 13 Please raise your hand; "your earlier writing is safe": the writing beside the cover
    k.append((62.0, *AWAY))
    point(62.8, 63.9, 1430, 1122, 0.8)
    away(64.0, 64.75)
    return k
