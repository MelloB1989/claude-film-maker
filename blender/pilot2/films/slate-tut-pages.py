"""Slate guide 3, "Pages", in film seconds (30 fps): the page bar (arrows, page count, question tag, flag), Add page and
the paper list, the paper of a page and the ten papers, striking a page off and restoring it, the narrow bar's More.
Screens are shots-1206 (2560x1600); a cut is the app changing state, mostly on the stylus's lift from a tap.
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-pages.py > plan.json"""
from plan import AWAY, HOVER

FILM = "slate-tut-pages"

# VO line -> start (s). L01 is re-voiced (same voice, model, speed); the rest are the film's takes.
VO = {"L01": 0.9, "L02": 6.4, "L03": 15.6, "L04": 23.6, "L05": 26.4, "L06": 35.4, "L07": 41.6, "L08": 47.8,
      "L09": 63.4, "L10": 71.4, "L11": 77.6, "L12": 81.2}


def at(line, rel):
    """A word of a line, by its start in the take (vo/<line>.json)."""
    return round(VO[line] + rel, 3)


BAR = "p3-01-pagebar.png"
LIST = "p3-05-paper-list-all.png"
SHOTS = [
    ("s01-open", "open", BAR, 0.0, 6.0),
    ("s02-bar", "teach", BAR, 6.0, 19.6),                              # arrows, Page 1 of 2, then taps the tag
    ("s03-picker", "teach", "p3-02-question-picker.png", 19.6, 23.05),  # Rough work, then Close
    ("s04-bar", "teach", BAR, 23.05, 24.25),                           # taps the flag
    ("s05-flag", "teach", "p3-03-flag-on.png", 24.25, 26.0),
    ("s06-write", "teach", "w2-01-writing.png", 26.0, 33.05),          # Q5(b) page 1 of 1: Add page
    ("s07-added", "teach", "p3-04-add-paper-list.png", 33.05, 34.75),  # the list opens over the new page; Done
    ("s08-newpage", "teach", "paper-type-ruled.png", 34.75, 37.85),    # Q5(b) page 2 of 2: the paper button
    ("s09-papers", "teach", LIST, 37.85, 61.15),                       # the ten papers, then Graph 5 mm
    ("s10-graph", "teach", "paper-type-graph-5mm.png", 61.15, 63.0),
    ("s11-bar", "teach", BAR, 63.0, 65.25),                            # Strike off page
    ("s12-dialog", "teach", "p3-06-strike-dialog.png", 65.25, 67.0),
    ("s13-macro", "macro", "p3-06-strike-dialog.png", 67.0, 68.9, {"tip": [1942, 1018], "focus": [1800, 996], "touch": 68.2}),
    ("s14-struck", "teach", "p3-07-struck-page.png", 68.9, 73.65),     # crossed out; Restore page
    ("s15-restore", "teach", "p3-08-restore-dialog.png", 73.65, 77.2),
    ("s16-more", "teach", "p3-09-more-panel.png", 77.2, 81.0),
    ("s17-end", "end", "w2-01-writing.png", 81.0, 88.0),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TAPS = [68.2]  # the macro's Strike off page

TITLE = {"label": "SLATE · STUDENT GUIDE 3", "lines": ["Pages", "and paper"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 3", "heading": "Nothing is lost.",
           "items": ["Each page has its own paper", "Your exam decides the papers", "A struck page is never deleted"]}
# the bed (80 bpm, 86.75 s) as made for this film; one beat's drop on the strike; up under the end card
MIX = {"drops": [[68.15, 68.9]], "lift_from": 81.0, "accent": [68.2]}

PT = 0.004  # pointing: the nib just above the glass, under the control so its label stays clear
ROW1, ROW2 = 680, 1120  # the paper list's two rows, under each tile's name
COLS = [710, 994, 1276, 1558, 1840]


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.0, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def point(t, x, y, until):
        k.extend([(t, x, y, PT), (until, x, y, PT)])

    # s02: in under the bar ("the page bar"), then the arrows, then Page 1 of 2
    point(7.1, 900, 205, at("L02", 2.5))
    point(at("L02", 2.85), 376, 205, at("L02", 3.6))      # previous
    point(at("L02", 4.3), 656, 205, at("L02", 5.2))       # next
    point(at("L02", 5.7), 516, 205, at("L02", 8.8))       # Page 1 of 2
    # the question tag; "Tap it" opens the picker
    point(at("L03", 0.5), 1210, 205, at("L03", 3.4))
    tap(at("L03", 3.85), 1210, 146)
    # s03: Rough work (not marked), then Close
    point(at("L03", 5.3), 1018, 1012, 22.3)
    tap(22.9, 1690, 946)
    # s04-05: the flag, tapped on "marks"
    tap(at("L04", 0.5), 1466, 146, 0.25)
    point(24.9, 1466, 205, 25.9)
    # s06: Add page, pointed at while the voice says what it does, tapped as "the paper list" opens
    point(26.6, 2030, 205, 32.5)
    tap(32.9, 2030, 146)
    # s07: Done
    tap(34.6, 1895, 1364, 0.35)
    # s08: the new page (2 of 2), then the paper button
    point(35.5, 1150, 760, 37.0)
    tap(37.7, 1579, 146)
    # s09: rests on Ruled (the current paper), over the list as the exam decides, back to Ruled on "first paper"
    point(38.5, COLS[0], ROW1, at("L07", 0.2))
    point(at("L07", 0.9), 1276, 900, at("L07", 2.6))
    point(at("L07", 3.3), COLS[0], ROW1, at("L08", 0.6))
    # every paper as it is named
    names = [0.86, 1.78, 3.46, 5.14, 6.22, 7.08, 8.12, 9.20, 10.18]
    for i, w in enumerate(names, 1):
        x, y = COLS[i % 5], ROW1 if i < 5 else ROW2
        nxt = names[i] - 0.45 if i < len(names) else 11.6
        point(at("L08", w - 0.05), x, y, at("L08", nxt))
    # "only some" ... then picks Graph 5 mm: the sheet closes on the pick
    tap(61.0, COLS[2], 490, 0.4)
    point(61.8, 1276, 760, 62.7)
    # s11: Strike off page
    point(at("L09", 0.5), 1768, 205, at("L09", 1.2))
    tap(65.1, 1768, 146, 0.25)
    # s12: "Pages cannot be deleted", then over the red Strike off page (the macro takes the touch)
    point(66.1, 1420, 780, 66.7)
    k.extend([(67.0, 1942, 1018, HOVER), (68.9, 1942, 1018, 0.002), (69.3, 1942, 1018, HOVER)])
    # s14: beside the banner ("not marked"), under the writing ("stays on it"), then Restore page
    point(69.8, 1650, 1490, 70.9)
    point(71.6, 1100, 650, 72.8)
    tap(73.5, 1772, 146)
    # s15: on "marked again", at the dialog's Restore page
    point(75.5, 1826, 1050, 76.9)
    # s16: the narrow bar, the panel's buttons, then More
    point(at("L11", 0.35), 1336, 205, at("L11", 1.0))
    point(at("L11", 1.4), 2096, 450, at("L11", 2.0))
    point(at("L11", 2.35), 2494, 205, 80.7)
    return k
