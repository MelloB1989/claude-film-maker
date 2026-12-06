"""Slate guide 1, "Sign in and start", in film seconds (30 fps): the VO cues, the shots, the stylus's track over the
teaching shots, the type and the mix. A film file for plan.py (see films/pilot.py).
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-start.py > plan.json
Screens: shots-1206 (slate-native shots/tutorial-1206), plus face-check-clean.png: the 1 Dec face check
(tools/explainer-video/shots/03-face-check.png) with its institution band painted out to the header's background
(#F7F8FA): the shots-1206 face screens carry the dev test-face panel and are never shown. Kept out of this repo."""
from plan import AWAY, HOVER

FILM = "slate-tut-start"

# VO line -> start (s). L06, L08, L09 re-voiced (take 2); the rest are the film's takes.
VO = {"L01": 0.9, "L02": 6.4, "L03": 16.4, "L04": 20.6, "L05": 30.8, "L06": 34.3, "L07": 45.2, "L08": 51.8,
      "L09": 60.0, "L10": 66.3, "L11": 76.7, "L12": 80.9}

# (id, kind, screen, t0, t1[, opts]). Teaching shots share one locked camera: their cuts are the app changing state.
SHOTS = [
    ("s01-open", "open", "s1-01-signin.png", 0.0, 6.0),
    ("s02-signin", "teach", "s1-01-signin.png", 6.0, 11.2, {"anim": "signin"}),
    ("s03-opens", "teach", "s1-02-signin-countdown.png", 11.2, 16.1),
    ("s04-roll", "teach", "s1-03-roll-error.png", 16.1, 20.2),
    ("s05-face", "teach", "face-check.png", 20.2, 44.8, {"anim": "face"}),
    ("s06-lobby", "teach", "s1-08-lobby.png", 44.8, 60.75),
    ("s07-info", "teach", "tablet-info-lower.png", 60.75, 65.9),
    ("s08-wait", "teach", "s1-11-countdown.png", 65.9, 76.3),
    ("s09-late", "teach", "s1-12-late-banner.png", 76.3, 80.4),
    ("s10-end", "end", "s1-11-countdown.png", 80.4, 89.4),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}

TITLE = {"label": "SLATE · STUDENT GUIDE 1", "lines": ["Sign in", "and start"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 1", "heading": "Ready.",
           "items": ["Sign in with your roll number", "Check your face", "Nobody taps Start"]}
# the film's own temp bed (film-temptrack cinematic, seed 1, 80 bpm, rendered to the film's length); up under the end card
MIX = {"lift_from": 80.4}

REST = 0.004  # the nib just off the glass, pointing

# v2: the thing happening as the voice says it (screen.py), every piece from the real screens. Derived screens:
#   films/slate-tut-start-screens.py (signin-empty, signin-typed) and films/slate-integrity-screens.py (the face
#   check's states, on face-check.png = face-check-clean.png, the cleaned 1 Dec face check)
FIELD = [1477, 756, 2367, 848]  # the roll field's inside
TYPED = [1520, 1538, 1557, 1576, 1592]  # "S0001", the right edge of each character
BAR = [1340, 754, 1888, 780]  # the face check's progress bar
ANIM = {
    # "roll number": the field tapped, S0001 typed a character at a time (the placeholder goes with the first)
    "signin": {"base": [[6.0, "s1-01-signin.png"], [7.75, "signin-empty.png"]],
               "layers": [{"src": "signin-typed.png", "clean": "signin-empty.png", "box": FIELD, "alpha": "diff",
                           "on": 7.75, "type": [7.75, 8.95, TYPED]}]},
    # L04: looking; "hold still for a second": the oval green, the bar filling (HOLD_MS 1 s); "the photo is taken":
    # Taking your photo; "by itself": the tick. L05 "blink slowly": the liveness prompt comes before the photo, then the
    # photo and the tick again; L06 "looks again": back to looking
    "face": {"base": [[20.2, "face-check.png"], [26.75, "face-hold.png"], [28.7, "face-photo.png"],
                      [29.55, "face-done.png"], [31.75, "face-blink.png"], [33.7, "face-photo.png"],
                      [34.5, "face-done.png"], [38.0, "face-check.png"]],
             "layers": [{"src": "face-hold-full.png", "clean": "face-hold.png", "box": BAR, "on": 26.75, "off": 28.7,
                         "type": [26.9, 27.9, [BAR[0] + round((BAR[2] - BAR[0]) * (i + 1) / 30) for i in range(30)]]}]},
}


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.0, *AWAY)]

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

    # 2: sign in: the roll number field ("roll number"), then Continue ("tap Continue"); the cut is its answer
    tap(7.3, 1920, 800, 0.35, travel=0.95)
    rest(8.0, 10.25, 1920, 800, HOVER)
    tap(10.95, 1920, 942, 0.4)
    # 3: sign-in not open yet: rests under "That's in 1:30" ("Slate counts down")
    rest(12.9, 15.3, 1650, 935)
    # 4: not on the list: beside the red message, to the field ("check it"), Continue ("try again")
    rest(16.9, 18.0, 2120, 1022)
    rest(18.4, 18.7, 1700, 584)
    tap(19.3, 1920, 1158, 0.35)
    away(19.8, 20.7)
    # 5: face check: the camera mark ("front camera"), the oval ("in the oval"), the hint ("what to fix"); then off
    rest(21.8, 23.2, 790, 524)
    rest(23.8, 24.5, 1000, 900)
    rest(25.0, 26.6, 1614, 732)
    away(26.7, 27.6)
    # 6: lobby: the name, hall/room/seat, "Not you? Sign out"; the pen pad; Left-handed; then Tablet info
    rest(46.2, 46.8, 590, 455)
    rest(47.2, 47.5, 300, 750)
    rest(48.0, 48.9, 300, 885)
    rest(49.8, 51.0, 388, 1022, 0.002)
    rest(52.6, 56.5, 2172, 1300)
    rest(57.0, 58.9, 2410, 1006)
    tap(60.5, 2024, 80, 0.3)
    # 7: tablet info: exam server link, battery, pen; Close (the cut back to the lobby)
    rest(62.2, 62.9, 2100, 1072)
    rest(63.5, 63.8, 2100, 1380)
    rest(64.2, 64.9, 2100, 1532)
    tap(65.6, 2440, 64, 0.35)
    # 8: wait: off while "nobody taps Start", under "opens on every tablet", on Practise with the tutorial
    away(66.1, 67.0)
    rest(69.6, 71.6, 2470, 380)
    rest(73.4, 74.9, 2200, 498, 0.003)
    away(75.0, 75.9)
    # 9: late start: under "Your time ends at 8:06 am"
    rest(78.1, 79.6, 1420, 1478)
    away(79.7, 80.4)
    return k


SHOTS = [x[:5] + ({**x[5], "anim": ANIM[x[5]["anim"]]},) if len(x) > 5 and isinstance(x[5].get("anim"), str) else x
         for x in SHOTS]
