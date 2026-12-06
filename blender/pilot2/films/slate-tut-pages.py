"""Slate guide 3, "Pages", in film seconds (30 fps): the page bar (page arrows vs question arrows, page count, question tag, flag), Add page and
the paper list, the paper of a page and the ten papers, striking a page off and restoring it, the narrow bar's More.
Screens are shots-1206 (2560x1600); a cut is the app changing state, mostly on the stylus's lift from a tap.
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-tut-pages.py > plan.json"""
from plan import AWAY, HOVER

FILM = "slate-tut-pages"

# VO line -> start (s). L01, L02, L02b, L02c are re-voiced (same voice, model, speed); the rest are the film's takes.
VO = {"L01": 0.9, "L02": 6.4, "L02b": 13.5, "L02c": 19.9, "L03": 26.7, "L04": 34.7, "L05": 37.5, "L06": 46.5,
      "L07": 52.7, "L08": 58.9, "L09": 74.5, "L10": 82.5, "L11": 88.7, "L12": 93.0}
D = 11.1  # v2: everything from L03 on is v1's, 11.1 s later (the two navigations beat comes before it)


def at(line, rel):
    """A word of a line, by its start in the take (vo/<line>.json)."""
    return round(VO[line] + rel, 3)


BAR = "p3-01-pagebar.png"
LIST = "p3-05-paper-list-all.png"
# v2's extra screens are shots-1206 @ 308b956 from a later session: their header row and tool rail are p3-01's /
# p3-09's (same exam, the session the neighbouring shots come from), the page and bar their own (src/ builds them)
SHOTS = [
    ("s01-open", "open", BAR, 0.0, 6.0),
    ("s02-bar", "teach", BAR, 6.0, 14.45),                             # two kinds of arrows; the page arrow
    ("s02b-page2", "teach", "p3-10m.png", 14.45, 18.15),               # Page 2 of 2, same tag; back with <
    ("s02c-bar", "teach", BAR, 18.15, 20.85),                          # the question arrow
    ("s02d-q3", "teach", "p3-13m.png", 20.85, 26.35),                  # Writing 3, Page 1 of 1; back with |<
    ("s02e-bar", "teach", BAR, 26.35, 30.7),                           # the question tag, tapped
    ("s03-picker", "teach", "p3-02-question-picker.png", 30.7, 34.15),  # Rough work, then Close
    ("s04-bar", "teach", BAR, 34.15, 35.35),                           # taps the flag
    ("s05-flag", "teach", "p3-03-flag-on.png", 35.35, 37.1),
    ("s06-write", "teach", "w2-01-writing.png", 37.1, 44.15),          # Q5(b) page 1 of 1: Add page
    ("s07-added", "teach", "p3-04-add-paper-list.png", 44.15, 45.85),  # the list opens over the new page; Done
    ("s08-newpage", "teach", "paper-type-ruled.png", 45.85, 48.95),    # Q5(b) page 2 of 2: the paper button
    ("s09-papers", "teach", LIST, 48.95, 72.25),                       # the ten papers, then Graph 5 mm
    ("s10-graph", "teach", "paper-type-graph-5mm.png", 72.25, 74.1),
    ("s11-bar", "teach", BAR, 74.1, 76.35),                            # Strike off page
    ("s12-dialog", "teach", "p3-06-strike-dialog.png", 76.35, 78.1),
    ("s13-macro", "macro", "p3-06-strike-dialog.png", 78.1, 80.0, {"tip": [1942, 1018], "focus": [1800, 996], "touch": 79.3}),
    ("s14-struck", "teach", "p3-07-struck-page.png", 80.0, 84.75, {"reveal": {"before": "p3-07c.png", "events": [
        {"box": [0, 196, 1210, 1370], "t0": 80.0, "t1": 80.55, "from": [10, 210], "to": [960, 1600]},
        {"box": [1210, 196, 2400, 1370], "t0": 80.0, "t1": 80.55, "from": [2400, 210], "to": [1440, 1600]},
        {"box": [0, 1370, 2400, 1600], "at": 80.55}]}}),               # the cross is drawn, then the banner
    ("s15-restore", "teach", "p3-08-restore-dialog.png", 84.75, 88.3),
    ("s16-narrow", "teach", "p3-12m.png", 88.3, 91.25),                # the narrow bar; More, tapped
    ("s17-more", "teach", "p3-09-more-panel.png", 91.25, 92.9),
    ("s18-end", "end", "w2-01-writing.png", 92.9, 98.9),
]
SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TAPS = [79.3]  # the macro's Strike off page

TITLE = {"label": "SLATE · STUDENT GUIDE 3", "lines": ["Pages", "and paper"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 3", "heading": "Nothing is lost.",
           "items": ["Each page has its own paper", "Your exam decides the papers", "A struck page is never deleted"]}
# the bed (80 bpm, 86.75 s), its last 24 s (a section) again from 72 s to reach 98.9 s; a beat's drop on the strike
MIX = {"bed": [[0, 72.0], [48.0, 86.75]], "drops": [[79.25, 80.0]], "lift_from": 92.9, "accent": [79.3]}

PT = 0.004  # pointing: the nib just above the glass, under the control so its label stays clear
ROW1, ROW2 = 680, 1120  # the paper list's two rows, under each tile's name
COLS = [710, 994, 1276, 1558, 1840]
PREV_PAGE, NEXT_PAGE, PREV_Q, NEXT_Q, COUNT = (376, 146), (656, 146), (848, 146), (952, 146), (516, 205)


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.0, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def point(t, x, y, until):
        k.extend([(t, x, y, PT), (until, x, y, PT)])

    # s02: in under the bar ("the page bar"); "two kinds of arrows": the page pair, then the question pair
    point(7.1, 900, 205, at("L02", 2.8))
    point(at("L02", 3.2), 516, 205, at("L02", 4.0))
    point(at("L02", 4.4), 900, 205, at("L02", 6.4))
    # "These arrows turn the pages": > ... Page 2 of 2, same question; "Page 1 of 2 counts only this answer's pages": <
    point(at("L02b", 0.0), NEXT_PAGE[0], 205, at("L02b", 0.45))
    tap(at("L02b", 0.8), *NEXT_PAGE)
    point(at("L02b", 1.6), *COUNT, at("L02b", 3.9))
    tap(at("L02b", 4.5), *PREV_PAGE, 0.35)
    # "These arrows jump to another question": >| ... the tag says Writing 3, Page 1 of 1; back with |<
    point(at("L02c", 0.0), NEXT_Q[0], 205, at("L02c", 0.45))
    tap(at("L02c", 0.8), *NEXT_Q)
    point(at("L02c", 2.5), 1210, 205, at("L02c", 4.45))
    point(at("L02c", 5.0), *COUNT, at("L02c", 5.85))
    tap(26.2, *PREV_Q, 0.3)
    # the question tag; "Tap it" opens the picker
    point(at("L03", 0.5), 1210, 205, at("L03", 3.4))
    tap(at("L03", 3.85), 1210, 146)
    # s03: Rough work (not marked), then Close
    point(at("L03", 5.3), 1018, 1012, 22.3 + D)
    tap(22.9 + D, 1690, 946)
    # s04-05: the flag, tapped on "marks"
    tap(at("L04", 0.5), 1466, 146, 0.25)
    point(24.9 + D, 1466, 205, 25.9 + D)
    # s06: Add page, pointed at while the voice says what it does, tapped as "the paper list" opens
    point(26.6 + D, 2030, 205, 32.5 + D)
    tap(32.9 + D, 2030, 146)
    # s07: Done
    tap(34.6 + D, 1895, 1364, 0.35)
    # s08: the new page (2 of 2), then the paper button
    point(35.5 + D, 1150, 760, 37.0 + D)
    tap(37.7 + D, 1579, 146)
    # s09: rests on Ruled (the current paper), over the list as the exam decides, back to Ruled on "first paper"
    point(38.5 + D, COLS[0], ROW1, at("L07", 0.2))
    point(at("L07", 0.9), 1276, 900, at("L07", 2.6))
    point(at("L07", 3.3), COLS[0], ROW1, at("L08", 0.6))
    # every paper as it is named
    names = [0.86, 1.78, 3.46, 5.14, 6.22, 7.08, 8.12, 9.20, 10.18]
    for i, w in enumerate(names, 1):
        x, y = COLS[i % 5], ROW1 if i < 5 else ROW2
        nxt = names[i] - 0.45 if i < len(names) else 11.6
        point(at("L08", w - 0.05), x, y, at("L08", nxt))
    # "only some" ... then picks Graph 5 mm: the sheet closes on the pick
    tap(61.0 + D, COLS[2], 490, 0.4)
    point(61.8 + D, 1276, 760, 62.7 + D)
    # s11: Strike off page
    point(at("L09", 0.5), 1768, 205, at("L09", 1.2))
    tap(65.1 + D, 1768, 146, 0.25)
    # s12: "Pages cannot be deleted", then over the red Strike off page (the macro takes the touch)
    point(66.1 + D, 1420, 780, 66.7 + D)
    k.extend([(67.0 + D, 1942, 1018, HOVER), (68.9 + D, 1942, 1018, 0.002), (69.3 + D, 1942, 1018, HOVER)])
    # s14: beside the banner ("not marked"), under the writing ("stays on it"), then Restore page
    point(69.8 + D, 1650, 1490, 70.9 + D)
    point(71.6 + D, 1100, 650, 72.8 + D)
    tap(73.5 + D, 1772, 146)
    # s15: on "marked again", at the dialog's Restore page
    point(75.5 + D, 1826, 1050, 76.9 + D)
    # s16: the narrow bar ("on a narrow bar"), then More, tapped: s17 its panel ("some buttons")
    point(at("L11", 0.35), 1336, 205, at("L11", 1.2))
    tap(at("L11", 2.4), 2494, 146, 0.45)
    point(91.8, 2372, 450, 92.85)
    return k
