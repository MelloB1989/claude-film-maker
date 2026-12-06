"""Slate: "So that nobody cheats" (slate-integrity), about 2 min, dry. The pilot's desk world: the app moments on the
locked teaching camera with the stylus as the only pointer (face check, the camera indicator, the exam lock, leaving
the app, the time-credit banner, the Menu's "My pen isn't working" and its cover); the beats with no screen (pen to
tablet to seat, earbuds near a seat, a phone that stands out, why, the booklet marked by number) are stills of real
objects on the same oak desk. VO: the film's own takes (Nishant L01-L11, L14; Riya L12-L13), none re-voiced.
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-integrity.py > plan.json"""
from plan import AWAY, HOVER

FILM = "slate-integrity"

VO = {"L01": 0.9, "L02": 7.4, "L03": 17.3, "L04": 33.7, "L05": 39.0, "L06": 48.3, "L07": 60.5, "L08": 72.3,
      "L09": 79.9, "L10": 90.0, "L11": 97.7, "L12": 102.9, "L13": 110.1, "L14": 121.8}

TAG = {"type": "tag", "text": "C4"}

SHOTS = [
    ("s01-open", "open", "p3-01-pagebar.png", 0.0, 6.6),
    # L02: the face check (the 1 Dec screen, its header band painted out)
    ("s02-face", "teach", "face-check.png", 6.6, 16.8),
    # L03-L04: the camera's indicator in the exam bar, then the nib back on the page ("looking down to write is fine")
    ("s03-proctor", "teach", "p3-01-pagebar.png", 16.8, 38.4),
    # L05: one app (the exam lock), then leaving it: "You left the exam ... recorded for your invigilator"
    ("s04a-lock", "teach", "p3-01-pagebar.png", 38.4, 44.07),
    ("s04b-left", "teach", "h-left.png", 44.07, 47.4),
    # L06: pen -> tablet -> seat
    ("s05-pen", "desk", "p3-01-pagebar.png", 47.4, 59.9,
     {"tablet_at": [-0.07, 0.05], "tablet_rot": -6.0, "pen": [0.085, -0.075, 92.0],
      "props": [dict(TAG, at=[0.175, -0.035], rot=5.0)],
      "cam": [0.20, -0.46, 0.36], "target": [0.06, 0.0, 0.0], "focus": [0.10, -0.02, 0.0], "lens": 50, "fstop": 4.0}),
    # L07: earbuds that stay near one seat
    ("s06-earbuds", "desk", "p3-01-pagebar.png", 59.9, 71.9,
     {"tablet_at": [-0.25, 0.08], "tablet_rot": -6.0,
      "props": [dict(TAG, at=[0.0, 0.0], rot=-4.0), {"type": "earbuds", "at": [0.085, 0.035], "rot": 22.0}],
      "cam": [0.08, -0.36, 0.30], "target": [0.045, 0.02, 0.0], "focus": [0.06, 0.02, 0.0], "lens": 55, "fstop": 3.5}),
    # L08: nobody in the hall carries a phone, so one by your seat rather stands out
    ("s07-phone", "desk", "p3-01-pagebar.png", 71.9, 79.2,
     {"tablet_at": [-0.26, 0.10], "tablet_rot": -6.0,
      "props": [dict(TAG, at=[-0.02, -0.01], rot=3.0), {"type": "phone", "at": [0.11, 0.03], "rot": -14.0}],
      "cam": [0.03, -0.36, 0.33], "target": [0.05, 0.01, 0.0], "focus": [0.10, 0.03, 0.0], "lens": 55, "fstop": 4.0}),
    # L09: our tech fails, the time comes back: the banner
    ("s08a-write", "teach", "p3-01-pagebar.png", 79.2, 84.7),
    ("s08b-credit", "teach", "h-credit.png", 84.7, 91.05),
    # L10: Menu, "My pen isn't working", the cover (the exam and the time paused); "My pen works again"
    ("s09a-menu", "teach", "h-menu.png", 91.05, 92.45),
    ("s09b-cover", "teach", "h-pen-cover.png", 92.45, 97.3),
    # L11: staring at the ceiling: the page idle, the stylus gone
    ("s10-idle", "teach", "p3-01-pagebar.png", 97.3, 102.4),
    # L12: why: the same desk, everything in its place
    ("s11-why", "desk", "p3-01-pagebar.png", 102.4, 109.6,
     {"tablet_at": [0.0, 0.03], "tablet_rot": 4.0, "pen": [0.150, -0.085, 96.0],
      "props": [dict(TAG, at=[-0.165, -0.105], rot=-7.0)],
      "cam": [0.02, -0.50, 0.32], "target": [-0.01, 0.0, 0.0], "lens": 55, "fstop": 5.6}),
    # L13: marked by a person who sees a booklet number, not a name
    ("s12-booklet", "desk", "p3-01-pagebar.png", 109.6, 121.2,
     {"no_tablet": True,
      "props": [{"type": "booklet", "text": "Booklet 12", "at": [0.0, 0.03], "rot": 7.0},
                {"type": "redpen", "at": [0.16, -0.07], "rot": 104.0}],
      "cam": [0.07, -0.40, 0.44], "target": [0.02, 0.03, 0.0], "focus": [0.0, 0.10, 0.0], "lens": 50, "fstop": 4.0}),
    ("s13-end", "end", "p3-01-pagebar.png", 121.2, 127.4),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128, "desk": 128}

TITLE = {"label": "SLATE · FOR STUDENTS", "lines": ["So that", "nobody cheats"]}
ENDCARD = {"label": "SLATE · FOR STUDENTS", "heading": "Just write the exam.",
           "items": ["Checks tell the invigilator, never stop you", "Our tech fails? You get the time back",
                     "Marked by booklet number, not name"]}
# the film's own bed (92 bpm, 117.6 s), bars 20-24 played twice to reach the end card; up under the end card
MIX = {"bed": [[0, 62.608696], [49.565217, 117.587]], "lift_from": 121.2}

# screen pixels (2560 x 1600)
OVAL = (740, 820)
CHIP = (1124, 52)  # the camera's indicator (its preview and dot) in the exam bar
LOCK = (1012, 52)  # the exam lock
PAGE = (1420, 800)  # the end of the last written line
BANNER = (1745, 1404)  # right of a bottom banner's title
MENU = (2480, 50)
PEN_ITEM = (2425, 1204)  # "My pen isn't working": the button's right end, so the stylus leaves the label clear
PAUSED = (1722, 800)  # right of "Your exam is paused until your pen works"
WORKS = (1455, 1064)  # "My pen works again": its right end
POINT = 0.004  # pointing: the nib just off the glass


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.6, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def away(t0, t1):
        k.extend([(t0, *k[-1][1:]), (t1, *AWAY)])

    def go(t0, t1, x, y, h):
        k.extend([(t0, *k[-1][1:]), (t1, x, y, h)])

    # s02 "Exactly one face": over the oval, away on "Blink or turn"
    go(9.3, 10.1, *OVAL, 0.006)
    away(12.0, 12.9)
    # s03 "the camera wakes up ... three seconds in every fifteen": the camera's indicator; then back on the page
    go(17.6, 18.4, *CHIP, POINT)
    go(21.3, 22.1, *PAGE, 0.0)
    # s04 "one app": the exam lock; at the cut, "Leave the app": the banner; away
    go(39.0, 39.8, *LOCK, POINT)
    go(44.2, 45.0, *BANNER, POINT)
    away(46.5, 47.35)
    # s08 back on the page as the line starts; the banner on "you get that time back"
    k.append((79.6, *AWAY))
    go(79.6, 80.5, *PAGE, 0.0)
    go(84.55, 85.3, *BANNER, POINT)
    # s08-s09 "Pen stops writing?" Menu; "Tap, My pen isn't working"; the cover's "paused"; "My pen works again"
    k.append((89.9, *BANNER, POINT))
    tap(90.9, *MENU, 0.4)
    tap(92.25, *PEN_ITEM, 0.3)
    go(93.3, 94.1, *PAUSED, POINT)
    k.append((96.1, *PAUSED, POINT))
    tap(97.1, *WORKS, 0.4)
    # s10 "staring at the ceiling": nobody writing
    away(97.6, 98.6)
    return k
