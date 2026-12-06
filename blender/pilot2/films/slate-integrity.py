"""Slate: "So that nobody cheats" (slate-integrity), about 2 min, dry. The pilot's desk world: the app moments on the
locked teaching camera with the stylus as the only pointer (face check, the camera indicator, the exam lock, leaving
the app, the time-credit banner, the Menu's "My pen isn't working" and its cover); the beats with no screen (pen to
tablet to seat, earbuds near a seat, a phone that stands out, why, the booklet marked by number) are real objects on
the same oak desk, each coming to rest (props.py moves). VO: the film's own takes (Nishant L01-L11, L14; Riya L12-L13),
none re-voiced.
v2: something happens in every beat, all from the real screens and slate-native's own behaviour (origin/main): the face
check's states in order, ink written stroke by stroke under a moving nib, the exam clock counting down every second
(digits cut from the screenshots' timers) and gaining the credited seconds, the banners fading in and out (their
FadeIn/FadeOut), the Menu, the pen cover. The derived screens come from films/slate-integrity-screens.py.
  python3 blender/pilot2/films/slate-integrity-screens.py <screenshots> <src>
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-integrity.py > plan.json"""
from plan import AWAY, HOVER, sample

FILM = "slate-integrity"

VO = {"L01": 0.9, "L02": 7.4, "L03": 17.3, "L04": 33.7, "L05": 39.0, "L06": 48.3, "L07": 60.5, "L08": 72.3,
      "L09": 79.9, "L10": 90.0, "L11": 97.7, "L12": 102.9, "L13": 110.1, "L14": 121.8}

TAG = {"type": "tag", "text": "C4"}

SHOTS = [
    ("s01-open", "open", "p3-01-pagebar.png", 0.0, 6.6),
    # L02: the face check: looking, the face good (the oval green, the bar filling), the blink prompt, the photo, the tick
    ("s02-face", "teach", "face-check.png", 6.6, 16.8, {"anim": "face"}),
    # L03-L04: the camera's indicator in the exam bar, then lines written under the nib ("looking down to write is fine")
    ("s03-proctor", "teach", "p3-on.png", 16.8, 38.4, {"anim": "write1"}),
    # L05: one app (the exam lock), the pen lifted to leave; back: "You left the exam ..." fades in, tapped closed
    ("s04a-lock", "teach", "p3-on.png", 38.4, 44.07, {"anim": "part"}),
    ("s04b-left", "teach", "p3-on.png", 44.07, 47.4, {"anim": "left"}),
    # L06: pen -> tablet -> seat: the seat tag set down by the tablet
    ("s05-pen", "desk", "p3-on.png", 47.4, 59.9,
     {"tablet_at": [-0.07, 0.05], "tablet_rot": -6.0, "pen": [0.085, -0.075, 92.0],
      "props": [dict(TAG, at=[0.175, -0.035], rot=5.0,
                     move={"t": [48.0, 49.2], "d": [-0.02, 0.035, 0.03], "rot": [0.0, 0.0, 14.0]})],
      "cam": [0.20, -0.46, 0.36], "target": [0.06, 0.0, 0.0], "focus": [0.10, -0.02, 0.0], "lens": 50, "fstop": 4.0}),
    # L07: earbuds that stay near one seat: the case slid in beside the tag
    ("s06-earbuds", "desk", "p3-on.png", 59.9, 71.9,
     {"tablet_at": [-0.42, 0.10], "tablet_rot": -6.0,
      "props": [dict(TAG, at=[0.0, 0.0], rot=-4.0),
                {"type": "earbuds", "at": [0.085, 0.035], "rot": 22.0,
                 "move": {"t": [60.4, 61.6], "d": [0.15, -0.03, 0.0], "rot": [0.0, 0.0, -25.0]}}],
      "cam": [0.08, -0.36, 0.30], "target": [0.045, 0.02, 0.0], "focus": [0.06, 0.02, 0.0], "lens": 55, "fstop": 3.5}),
    # L08: nobody in the hall carries a phone, so one by your seat rather stands out: the phone turned face down
    ("s07-phone", "desk", "p3-on.png", 71.9, 79.2,
     {"tablet_at": [-0.42, 0.12], "tablet_rot": -6.0,
      "props": [dict(TAG, at=[-0.02, -0.01], rot=3.0),
                {"type": "phone", "at": [0.11, 0.03], "rot": -14.0,
                 "move": {"t": [72.4, 73.6], "d": [0.012, 0.0, 0.004], "rot": [0.0, 180.0, 0.0], "lift": 0.045}}],
      "cam": [0.03, -0.36, 0.33], "target": [0.05, 0.01, 0.0], "focus": [0.10, 0.03, 0.0], "lens": 55, "fstop": 4.0}),
    # L09: our tech fails, the time comes back: the line finished, then the banner and the clock gaining the seconds
    ("s08a-write", "teach", "p3-on.png", 79.2, 84.7, {"anim": "write2"}),
    ("s08b-credit", "teach", "p3-on.png", 84.7, 91.05, {"anim": "credit"}),
    # L10: Menu, "My pen isn't working", the cover (it shows and goes at once: no animation in the app); "My pen works
    # again", the page back
    ("s09a-menu", "teach", "p3-on.png", 91.05, 92.45, {"anim": "menu"}),
    ("s09b-cover", "teach", "h-pen-cover.png", 92.45, 97.3, {"anim": "cover"}),
    # L11: staring at the ceiling: the page idle, the stylus gone, the clock running
    ("s10-idle", "teach", "p3-on.png", 97.3, 102.4, {"anim": "idle"}),
    # L12: why: the same desk, the tag squared up in the light
    ("s11-why", "desk", "p3-on.png", 102.4, 109.6,
     {"tablet_at": [0.0, 0.03], "tablet_rot": 4.0, "pen": [0.150, -0.085, 96.0],
      "props": [dict(TAG, at=[-0.115, -0.095], rot=-7.0,
                     move={"t": [102.9, 104.1], "d": [-0.05, -0.02, 0.0], "rot": [0.0, 0.0, -12.0]})],
      "cam": [0.02, -0.50, 0.32], "target": [-0.01, 0.0, 0.0], "lens": 55, "fstop": 5.6}),
    # L13: marked by a person who sees a booklet number, not a name: the red pen rolls to rest by the booklet
    ("s12-booklet", "desk", "p3-on.png", 109.6, 121.2,
     {"no_tablet": True,
      "props": [{"type": "booklet", "text": "Booklet 12", "at": [0.0, 0.03], "rot": 7.0},
                {"type": "redpen", "at": [0.16, -0.07], "rot": 104.0,
                 # a roll across its barrel (local y) about its axis (local x): 6 cm on a 5.4 mm radius, 637 degrees
                 "move": {"t": [110.1, 111.5], "d": [0.0, -0.06, 0.0], "rot": [637.0, 0.0, 0.0]}}],
      "cam": [0.07, -0.40, 0.44], "target": [0.02, 0.03, 0.0], "focus": [0.0, 0.10, 0.0], "lens": 50, "fstop": 4.0}),
    ("s13-end", "end", "p3-01-pagebar.png", 121.2, 127.4),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128, "desk": 48}

TITLE = {"label": "SLATE · FOR STUDENTS", "lines": ["So that", "nobody cheats"]}
ENDCARD = {"label": "SLATE · FOR STUDENTS", "heading": "Just write.",
           "items": ["Checks tell the invigilator, never stop you", "Our tech fails? You get the time back",
                     "Marked by booklet number, not name"]}
# the film's own bed (92 bpm, 117.6 s), bars 20-24 played twice to reach the end card; up under the end card
MIX = {"bed": [[0, 62.608696], [49.565217, 117.587]], "lift_from": 121.2}

# screen pixels (2560 x 1600)
OVAL = (740, 820)
CHIP = (1124, 52)  # the camera's indicator (its preview and dot) in the exam bar
LOCK = (1012, 52)  # the exam lock
CLOCK = (1440, 64)  # right of the exam clock's digits, so the nib leaves them clear
BANNER = (1745, 1404)  # right of a bottom banner's title
MENU = (2480, 50)
PEN_ITEM = (2425, 1204)  # "My pen isn't working": the button's right end, so the stylus leaves the label clear
PAUSED = (1722, 800)  # right of "Your exam is paused until your pen works"
WORKS = (1455, 1064)  # "My pen works again": its right end
POINT = 0.004  # pointing: the nib just off the glass

# the page's last two lines, glyph group by glyph group (x0, x1), and their middles: "Total R = 4 + 2 = 6 ohm",
# "Current I = V / R = 12 / 6 = 2 A"; written on L03-L04 up to "R =", the rest on L09
LINE3 = (696, [(299, 425), (457, 498), (533, 573), (613, 645), (681, 718), (758, 792), (827, 866), (905, 937),
               (968, 1074)])
LINE4 = (801, [(302, 485), (513, 542), (579, 620), (652, 694), (734, 760), (803, 843), (880, 919), (961, 979),
               (994, 1028), (1067, 1093), (1134, 1165), (1202, 1243), (1280, 1314), (1345, 1384)])
SPLIT = 7  # LINE4's groups written on L03-L04
SPEED = 90.0  # px/s along a glyph group, a steady hand
LIFT = 0.3  # s between groups, the nib just off the glass
W3 = 21.9  # LINE3 starts
W4 = W3 + sum((b - a) / SPEED + LIFT for a, b in LINE3[1]) + 0.6  # LINE4 starts, after the move down a line
W5 = 80.2  # LINE4's rest starts, a touch quicker (it must be done before the banner)
FAST = (110.0, 0.22)
QUIET = [(W3 + 0.05, W4 - 0.05), (W4 + 0.05, W4 + 12.0), (W5 + 0.05, W5 + 5.0)]  # one tap as the nib lands to write


def _dur(glyphs, speed=SPEED, lift=LIFT):
    return sum((b - a) / speed + lift for a, b in glyphs)


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.6, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def away(t0, t1):
        k.extend([(t0, *k[-1][1:]), (t1, *AWAY)])

    def go(t0, t1, x, y, h):
        k.extend([(t0, *k[-1][1:]), (t1, x, y, h)])

    def write(t, y, glyphs, speed=SPEED, lift=LIFT):
        """The nib writes the glyph groups (their ink revealed under it, see _reveal); returns the end time."""
        for x0, x1 in glyphs:
            if k[-1][1] != x0:
                k.append((t, x0, y + 6, 0.0))
            dur = (x1 - x0) / speed
            k.extend([(t + dur * 0.33, x0 + (x1 - x0) * 0.33, y - 7, 0.0), (t + dur * 0.66, x0 + (x1 - x0) * 0.66, y + 5, 0.0),
                      (t + dur, x1, y - 2, 0.0), (t + dur + lift * 0.5, x1 + 10, y - 4, 0.002)])
            t += dur + lift
        k.append((t, *k[-1][1:3], 0.0))
        return t

    # s02 "Exactly one face": over the oval, away on "Blink or turn"
    go(9.3, 10.1, *OVAL, 0.006)
    away(12.0, 12.9)
    # s03 "the camera wakes up ... three seconds in every fifteen": the camera's indicator; then writing, a line and a
    # half, through "looking down to write is fine"
    go(17.6, 18.4, *CHIP, POINT)
    go(20.9, W3, LINE3[1][0][0], LINE3[0] + 6, 0.0)
    t = write(W3, LINE3[0], LINE3[1])
    go(t, W4, LINE4[1][0][0], LINE4[0] + 6, 0.0)
    t = write(W4, LINE4[0], LINE4[1][:SPLIT])
    # s04 "one app": the exam lock; the pen lifted away (leaving the app); back at the cut: the banner, tapped closed
    go(39.0, 39.8, *LOCK, POINT)
    away(41.6, 42.6)
    go(44.3, 45.1, *BANNER, HOVER)
    tap(45.6, *BANNER, 0.3)
    away(46.3, 47.3)
    # s08 back on the page, finishing the line; the banner as it fades in, then the clock that just gained the time
    k.append((79.6, *AWAY))
    go(79.6, W5, LINE4[1][SPLIT][0], LINE4[0] + 6, 0.0)
    write(W5, LINE4[0], LINE4[1][SPLIT:], *FAST)
    go(84.45, 85.2, *BANNER, POINT)
    go(86.3, 87.1, *CLOCK, POINT)
    # s08-s09 "Pen stops writing?" Menu; "Tap, My pen isn't working"; the cover's "paused"; "My pen works again"
    k.append((89.9, *CLOCK, POINT))
    tap(90.9, *MENU, 0.4)
    tap(92.25, *PEN_ITEM, 0.3)
    go(93.3, 94.1, *PAUSED, POINT)
    k.append((96.1, *PAUSED, POINT))
    tap(97.1, *WORKS, 0.4)
    # s10 "staring at the ceiling": nobody writing
    away(97.6, 98.6)
    assert all(b[0] >= a[0] for a, b in zip(k, k[1:])), "the track goes back in time"
    return k


# The animated screens (screen.py), every piece from the real screenshots, all on the one page (p3-01, its camera chip
# in the "Proctoring on" state: p3-on) so the page stays the same from cut to cut.
L3 = [290, 640, 1400, 734]  # the line boxes
L4 = [290, 745, 1400, 852]
BANNER_BOX = [769, 1333, 1791, 1595]  # a bottom banner and its shadow
BAR = [1340, 754, 1888, 780]  # the face check's progress bar
SCREENS = {
    "blank34": {"img": "p3-on.png", "fill": [L3 + [1500], L4 + [1500]]},  # the ruled page, column x=1500
    "part7": {"img": "p3-on.png", "fill": [[940, 745, 1400, 852, 1500]]},  # up to "Current I = V / R ="
    "left": {"img": "part7", "from": [BANNER_BOX + ["h-left.png"]]},
    "credit": {"img": "p3-on.png", "from": [BANNER_BOX + ["h-credit.png"]]},
    "menu": {"img": "credit", "from": [[1800, 0, 2560, 1440, "h-menu.png"]]},  # the panel, its shadow, the button
}
# the exam clock: 3:53:20 as the exam opens (s03), one second a second; 7 s gone while out of the app (s04b: "away for
# 7 s"); 17 s back with the credit (its notice comes with the new end time: the clock has jumped as it shows)
CLOCK_ANIM = {"atlas": "clock-digits.png", "cells": [[1292, 1317], [1324, 1348], [1348, 1372], [1379, 1402],
                                                     [1402, 1426]],
              "y": [26, 70], "start": [16.8, 3 * 3600 + 53 * 60 + 20], "jumps": [[44.07, -7], [84.75, 17]],
              "except": ["h-pen-cover.png"]}


def _reveal(t0, line, glyphs, src, clean, box, speed=SPEED, lift=LIFT):
    """A layer showing src's ink of the line up to the nib, frame by frame from the stylus track."""
    tr = [list(p) for p in track()]
    fps = 30
    n = round((_dur(glyphs, speed, lift) + 0.1) * fps)
    cuts, m = [], glyphs[0][0]
    for i in range(n):
        x, y, h = sample(tr, t0 + i / fps)
        if h < 0.001 and abs(y - line) < 30:
            m = max(m, round(x))
        cuts.append(m)
    cuts[-1] = max(cuts[-1], glyphs[-1][1] + 4)
    return {"src": src, "clean": clean, "box": box, "type": [t0, t0 + n / fps, cuts]}


def _anim(base, layers=(), clock=True):
    a = {"screens": SCREENS, "base": base, "layers": list(layers)}
    if clock:
        a["clock"] = CLOCK_ANIM
    return a


ANIM = {
    # Look at the camera; the face good: the oval green, "Hold still…", the bar filling (HOLD_MS 1 s); the liveness
    # prompt; "Taking your photo…"; the tick, 1.2 s before the exam (PROCEED_AFTER_MS)
    "face": {"base": [[6.6, "face-check.png"], [10.0, "face-hold.png"], [12.0, "face-blink.png"],
                      [14.0, "face-photo.png"], [15.6, "face-done.png"]],
             "layers": [{"src": "face-hold-full.png", "clean": "face-hold.png", "box": BAR, "on": 10.0, "off": 12.0,
                         "type": [10.0, 11.0, [BAR[0] + round((BAR[2] - BAR[0]) * (i + 1) / 30) for i in range(30)]]}]},
    "write1": _anim([[16.8, "blank34"]],
                    [_reveal(W3, LINE3[0], LINE3[1], "p3-on.png", "blank34", L3),
                     _reveal(W4, LINE4[0], LINE4[1][:SPLIT], "part7", "blank34", L4)]),
    "part": _anim([[38.4, "part7"]]),
    # back in the app: the notice fades in (FadeIn), tapped closed (FadeOut)
    "left": _anim([[44.07, "part7"]], [{"src": "h-left.png", "box": BANNER_BOX, "alpha": "box",
                                        "fade": [[44.15, 44.45, 0.0, 1.0], [45.7, 46.0, 1.0, 0.0]]}]),
    "write2": _anim([[79.2, "part7"]], [_reveal(W5, LINE4[0], LINE4[1][SPLIT:], "p3-on.png", "part7", L4, *FAST)]),
    # the credit's notice fades in as the clock jumps; the Menu opens on the tap
    "credit": _anim([[84.7, "p3-on.png"], [90.95, "menu"]],
                    [{"src": "h-credit.png", "box": BANNER_BOX, "alpha": "box", "off": 90.95,
                      "fade": [[84.75, 85.05, 0.0, 1.0]]}]),
    "menu": _anim([[91.05, "menu"]]),
    # the cover shows on the tap and goes on "My pen works again" (PenReportCover renders or not: no animation)
    "cover": _anim([[92.45, "h-pen-cover.png"], [97.2, "p3-on.png"]]),
    "idle": _anim([[97.3, "p3-on.png"]]),
}
SHOTS = [s[:5] + ({**s[5], "anim": ANIM[s[5]["anim"]]},) if len(s) > 5 and isinstance(s[5].get("anim"), str) else s
         for s in SHOTS]
