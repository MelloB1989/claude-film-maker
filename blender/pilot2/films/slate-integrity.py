"""Slate: "So that nobody cheats" (slate-integrity), about 2 min, dry. The pilot's desk world: the app moments on the
locked teaching camera with the stylus as the only pointer (face check, the camera indicator, the exam lock, leaving
the app, the time-credit banner, the Menu's "My pen isn't working" and its cover); the beats with no screen (pen to
tablet to seat, earbuds near a seat, a phone that stands out, why, the booklet marked by number) are stills of real
objects on the same oak desk. VO: the film's own takes (Nishant L01-L11, L14; Riya L12-L13), none re-voiced.
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-integrity.py > plan.json"""
from plan import AWAY, HOVER, sample

FILM = "slate-integrity"

VO = {"L01": 0.9, "L02": 7.4, "L03": 17.3, "L04": 33.7, "L05": 39.0, "L06": 48.3, "L07": 60.5, "L08": 72.3,
      "L09": 79.9, "L10": 90.0, "L11": 97.7, "L12": 102.9, "L13": 110.1, "L14": 121.8}

TAG = {"type": "tag", "text": "C4"}

SHOTS = [
    ("s01-open", "open", "p3-01-pagebar.png", 0.0, 6.6),
    # L02: the face check (the 1 Dec screen, its header band painted out)
    ("s02-face", "teach", "face-check.png", 6.6, 16.8),
    # L03-L04: the camera's indicator in the exam bar, then the nib back on the page ("looking down to write is fine")
    ("s03-proctor", "teach", "p3-01-pagebar.png", 16.8, 38.4, {"anim": "write1"}),
    # L05: one app (the exam lock), then leaving it: "You left the exam ... recorded for your invigilator"
    ("s04a-lock", "teach", "p3-01-pagebar.png", 38.4, 44.07, {"anim": "part"}),
    ("s04b-left", "teach", "h-left.png", 44.07, 47.4, {"anim": "left"}),
    # L06: pen -> tablet -> seat
    ("s05-pen", "desk", "p3-01-pagebar.png", 47.4, 59.9,
     {"tablet_at": [-0.07, 0.05], "tablet_rot": -6.0, "pen": [0.085, -0.075, 92.0],
      "props": [dict(TAG, at=[0.175, -0.035], rot=5.0)],
      "cam": [0.20, -0.46, 0.36], "target": [0.06, 0.0, 0.0], "focus": [0.10, -0.02, 0.0], "lens": 50, "fstop": 4.0}),
    # L07: earbuds that stay near one seat
    ("s06-earbuds", "desk", "p3-01-pagebar.png", 59.9, 71.9,
     {"tablet_at": [-0.42, 0.10], "tablet_rot": -6.0,
      "props": [dict(TAG, at=[0.0, 0.0], rot=-4.0), {"type": "earbuds", "at": [0.085, 0.035], "rot": 22.0}],
      "cam": [0.08, -0.36, 0.30], "target": [0.045, 0.02, 0.0], "focus": [0.06, 0.02, 0.0], "lens": 55, "fstop": 3.5}),
    # L08: nobody in the hall carries a phone, so one by your seat rather stands out
    ("s07-phone", "desk", "p3-01-pagebar.png", 71.9, 79.2,
     {"tablet_at": [-0.42, 0.12], "tablet_rot": -6.0,
      "props": [dict(TAG, at=[-0.02, -0.01], rot=3.0), {"type": "phone", "at": [0.11, 0.03], "rot": -14.0}],
      "cam": [0.03, -0.36, 0.33], "target": [0.05, 0.01, 0.0], "focus": [0.10, 0.03, 0.0], "lens": 55, "fstop": 4.0}),
    # L09: our tech fails, the time comes back: the banner
    ("s08a-write", "teach", "p3-01-pagebar.png", 79.2, 84.7, {"anim": "write2"}),
    ("s08b-credit", "teach", "h-credit.png", 84.7, 91.05, {"anim": "credit"}),
    # L10: Menu, "My pen isn't working", the cover (the exam and the time paused); "My pen works again"
    ("s09a-menu", "teach", "h-menu.png", 91.05, 92.45, {"anim": "menu"}),
    ("s09b-cover", "teach", "h-pen-cover.png", 92.45, 97.3, {"anim": "cover"}),
    # L11: staring at the ceiling: the page idle, the stylus gone
    ("s10-idle", "teach", "p3-01-pagebar.png", 97.3, 102.4),
    # L12: why: the same desk, everything in its place
    ("s11-why", "desk", "p3-01-pagebar.png", 102.4, 109.6,
     {"tablet_at": [0.0, 0.03], "tablet_rot": 4.0, "pen": [0.150, -0.085, 96.0],
      "props": [dict(TAG, at=[-0.115, -0.095], rot=-7.0)],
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
ENDCARD = {"label": "SLATE · FOR STUDENTS", "heading": "Just write.",
           "items": ["Checks tell the invigilator, never stop you", "Our tech fails? You get the time back",
                     "Marked by booklet number, not name"]}
# the film's own bed (92 bpm, 117.6 s), bars 20-24 played twice to reach the end card; up under the end card
MIX = {"bed": [[0, 62.608696], [49.565217, 117.587]], "lift_from": 121.2}

# screen pixels (2560 x 1600)
OVAL = (740, 820)
CHIP = (1124, 52)  # the camera's indicator (its preview and dot) in the exam bar
LOCK = (1012, 52)  # the exam lock
BANNER = (1745, 1404)  # right of a bottom banner's title
MENU = (2480, 50)
PEN_ITEM = (2425, 1204)  # "My pen isn't working": the button's right end, so the stylus leaves the label clear
PAUSED = (1722, 800)  # right of "Your exam is paused until your pen works"
WORKS = (1455, 1064)  # "My pen works again": its right end
POINT = 0.004  # pointing: the nib just off the glass
LINE_Y = 801  # the last written line's middle ("Current I = V / R = 12 / 6 = 2 A")
# its ink, glyph group by glyph group (x0, x1); the first eleven written on L03, the last three ("= 2 A") on L09
GLYPHS = [(302, 485), (513, 542), (579, 620), (652, 694), (734, 760), (803, 843), (880, 919), (961, 979), (994, 1028),
          (1067, 1093), (1134, 1165), (1202, 1243), (1280, 1314), (1345, 1384)]
WRITE1 = (22.0, GLYPHS[:11])  # (start, glyphs): the nib writes them left to right
WRITE2 = (80.5, GLYPHS[11:])
SPEED = 260.0  # px/s along a glyph group
QUIET = [(WRITE1[0] + 0.05, WRITE1[0] + 6.0), (WRITE2[0] + 0.05, WRITE2[0] + 2.0)]  # one tap as the nib lands, not one per word
LIFT = 0.12  # s between groups, the nib just off the glass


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
    def write(t, glyphs):
        """The nib writes the glyph groups (their ink revealed under it, see the anim below); returns the end time."""
        for x0, x1 in glyphs:
            if k[-1][1] != x0:
                k.append((t, x0, LINE_Y + 6, 0.0))
            dur = (x1 - x0) / SPEED
            k.extend([(t + dur * 0.5, (x0 + x1) / 2, LINE_Y - 6, 0.0), (t + dur, x1, LINE_Y + 3, 0.0),
                      (t + dur + LIFT * 0.5, x1 + 8, LINE_Y, 0.002)])
            t += dur + LIFT
        k.append((t, *k[-1][1:3], 0.0))
        return t

    # s03 "the camera wakes up ... three seconds in every fifteen": the camera's indicator; then back on the page,
    # writing the line's next words ("looking down to write is fine")
    go(17.6, 18.4, *CHIP, POINT)
    go(21.3, WRITE1[0], WRITE1[1][0][0], LINE_Y + 6, 0.0)
    write(*WRITE1)
    # s04 "one app": the exam lock; at the cut, "Leave the app": the banner; away
    go(39.0, 39.8, *LOCK, POINT)
    go(44.2, 45.0, *BANNER, POINT)
    away(46.5, 47.35)
    # s08 back on the page as the line starts, finishing it ("= 2 A"); the banner on "you get that time back"
    k.append((79.6, *AWAY))
    go(79.6, WRITE2[0], WRITE2[1][0][0], LINE_Y + 6, 0.0)
    write(*WRITE2)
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


# The animated screens (screen.py), every piece from the real screenshots, all on the one page (p3-01) so the page stays
# the same from cut to cut: the last line erased and written again under the nib; the "You left the exam" and "17
# seconds added" banners and the open Menu lifted from their screens onto it (h-left's top bar was captured with
# the exam lock off: p3-01's own bar, in the normal state, is kept); the pen cover dropped over it.
INK = [290, 745, 1400, 852]  # the last line's box
BANNER_BOX = [769, 1333, 1791, 1595]  # a bottom banner and its shadow
SCREENS = {
    "blank4": {"img": "p3-01-pagebar.png", "fill": [[290, 745, 1400, 852, 1500]]},  # the ruled page, column x=1500
    "part": {"img": "p3-01-pagebar.png", "fill": [[1183, 745, 1400, 852, 1500]]},  # up to "12 / 6"
    "left": {"img": "part", "from": [BANNER_BOX + ["h-left.png"]]},
    "credit": {"img": "p3-01-pagebar.png", "from": [BANNER_BOX + ["h-credit.png"]]},
    "menu": {"img": "credit", "from": [[1800, 0, 2560, 1440, "h-menu.png"]]},  # the panel, its shadow, the button
}


def _reveal(t0, glyphs, src, clean):
    """A layer showing src's ink of the line up to the nib, frame by frame from the stylus track."""
    tr = [list(p) for p in track()]
    fps = 30
    n = round(sum((x1 - x0) / SPEED + LIFT for x0, x1 in glyphs) * fps) + 2
    cuts, m = [], glyphs[0][0]
    for i in range(n):
        x, _, h = sample(tr, t0 + i / fps)
        if h < 0.001:
            m = max(m, round(x))
        cuts.append(m)
    cuts[-1] = INK[2]
    return {"src": src, "clean": clean, "box": INK, "type": [t0, t0 + n / fps, cuts]}


ANIM = {
    "write1": {"screens": SCREENS, "base": [[16.8, "blank4"]],
               "layers": [_reveal(*WRITE1, "part", "blank4")]},
    "part": {"screens": SCREENS, "base": [[38.4, "part"]]},
    "left": {"screens": SCREENS, "base": [[44.07, "left"]]},
    "write2": {"screens": SCREENS, "base": [[79.2, "part"]], "layers": [_reveal(*WRITE2, "p3-01-pagebar.png", "part")]},
    # the banner rises in (its panel only, tight, so no ruled line rides with its shadow), then the real screen
    "credit": {"screens": SCREENS, "base": [[84.7, "p3-01-pagebar.png"], [85.15, "credit"]],
               "layers": [{"src": "h-credit.png", "clean": "p3-01-pagebar.png", "box": [790, 1346, 1770, 1575],
                           "thr": 8, "off": 85.15, "keys": [[84.75, 0, 260, 0], [85.15, 0, 0, 0]]}]},
    "menu": {"screens": SCREENS, "base": [[91.05, "menu"]]},
    "cover": {"screens": SCREENS, "base": [[92.45, "menu"]],
              "layers": [{"src": "h-pen-cover.png", "box": [0, 0, 2560, 1600], "alpha": "box",
                          "keys": [[92.45, 0, -1600, 0], [92.85, 0, 0, 0]]}]},
}
SHOTS = [s[:5] + ({**s[5], "anim": ANIM[s[5]["anim"]]},) if len(s) > 5 and isinstance(s[5].get("anim"), str) else s
         for s in SHOTS]
