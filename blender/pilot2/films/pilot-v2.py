"""Slate guide 7, "Finishing your exam" v2: the pilot's VO, cuts and mix, with every beat shown happening under the nib
(the operator: "add examples of what you are explaining as you explain"; "you did not explain the dragging pages feature
in the review screen"). Review opens from the writing page; the page is held until it lifts, dragged onto Q2 (the
answer lights up, the bar shows the gap, it moves when let go); Move and an answer; Undo; the page marked for review;
the confirm comes up; the receipt comes in; feedback slides in and out; the hand-back question replaces Finish.
  python3 blender/pilot2/plan.py blender/pilot2/films/pilot-v2.py > plan.json
Every screen is a real one (shots/tutorial-1206) or put together from real ones: the Review list before the drag
("before") is f-review-drag's scroll with Q1 from f-review-clean (152 px further down the same list) and Q2's pages
from f-review-after-move (620 px up); the lifted page is the app's own ghost (opacity.muted 0.6, elevation.lg) of the
page that moves. The macro (Submit exam) is the pilot's own frames, not re-rendered."""
from plan import AWAY, HOVER

FILM = "pilot-v2"

VO = {"L01": 0.9, "L02a": 6.6, "L02b": 9.8, "L02c": 20.2, "L03": 28.1, "L04": 38.8, "L05": 45.1, "L06": 54.7,
      "L07": 62.9, "L08": 71.8, "L09": 78.0}

WRITE = "06-writing-handwriting-1206.png"
DRAG, AFTER, CLEAN, FLAG = "f-review-drag.png", "f-review-after-move.png", "f-review-clean.png", "review-flagged.png"
SHEET = "f-review-move-sheet.png"
LAV, WHITE, LABEL = [244, 246, 255], [255, 255, 255], [77, 82, 107]  # bg.brandSubtle, the card, a page's label
UNDO, REDO = [1390, 70, 1442, 122], [1494, 70, 1546, 122]  # the header's Undo and Redo
FULL = [0, 0, 2560, 1600]
LIST = [0, 194, 2560, 1600]  # the list under the header
DIM = 133 / 255  # the scrim: white comes out 133


def _from(box, src, at=None):
    return [*box, src, *(at or [])]


# Thumbnails are 240 x 340 (x 319, 583, 847). Rows: f-review-drag ("before", "A", "B") = f-review-clean - 152 =
# f-review-after-move + 620 = review-flagged + 580.
SCREENS = {
    # Review as it opens (the top of the list): its header and pages those of the drag's exam
    "rev0": {"img": CLEAN,
             "from": [_from([0, 0, 2560, 192], DRAG), _from(REDO, CLEAN),
                      _from([319, 577, 559, 917], AFTER, [583, 557]),       # Q1: the page that will move
                      _from([319, 1328, 559, 1600], AFTER, [319, 557]),     # Q2's own two pages
                      _from([583, 1328, 823, 1600], AFTER, [847, 557])]},
    # scrolled to Q1 and Q2, nothing lifted
    "before0": {"img": DRAG,
               "from": [_from(REDO, CLEAN),
                        _from([0, 300, 2560, 1064], CLEAN, [0, 452]),      # Q1 as it is before the drag
                        _from([319, 425, 559, 765], AFTER, [583, 557]),
                        _from([0, 1064, 2560, 1600], AFTER, [0, 444]),     # Q2, white
                        _from([1700, 1064, 2300, 1176], CLEAN, [1700, 1216]),  # Marked for review, 2 pages
                        _from([583, 1177, 823, 1517], AFTER, [847, 557]),
                        _from([330, 1525, 550, 1570], FLAG, [330, 945])]},  # the flag on Q2's page 1
    "before": {"img": "before0", "fill": [[838, 1170, 1110, 1600, 1150]]},  # no third page
    # lifted: Q1's page a ghost in a dashed box (the app's own), Q2 not yet under the nib
    "A": {"img": "before", "from": [_from([0, 300, 2560, 1056], DRAG)]},
    # over Q2: it lights up, the bar between its pages; the ghost itself is the layer
    "B": {"img": DRAG,
          "fill": [[559, 1160, 850, 1600, 900]],
          "from": [_from(REDO, CLEAN), _from([319, 1177, 559, 1517], AFTER, [319, 557]),
                   _from([583, 1177, 823, 1517], AFTER, [847, 557]),
                   _from([600, 1525, 810, 1570], AFTER, [600, 905]),
                   _from([568, 1177, 570, 1517], DRAG, [301, 1200]),          # the bar
                   _from([1800, 1090, 2062, 1152], CLEAN, [1800, 1242])],
          "ink": [[600, 1525, 810, 1570, LABEL, LABEL, WHITE, LAV]],
          "swap": [[1800, 1090, 2062, 1152, WHITE, LAV, 2]]},
    "B2": {"img": "B", "fill": [[562, 1177, 578, 1517, 900]],              # the bar after page 2
           "from": [_from([834, 1177, 836, 1517], DRAG, [301, 1200])]},
    "ghost": {"img": AFTER, "from": [_from([583, 897, 823, 950], AFTER, [319, 897])]},
    # after the move (f-review-after-move), with the same exam's mark for review
    "am": {"img": AFTER, "from": [_from([1800, 470, 2062, 532], CLEAN, [1800, 1242]),
                                  _from([330, 905, 550, 950], FLAG, [330, 945])]},
    "amtop": {"img": "am", "rows": [[0, 444, 2560, 1600, 440]]},       # Q1 gone, the list not yet closed up
    "undone": {"img": "am", "from": [_from(REDO, DRAG)]},
    "undonetop": {"img": "amtop", "from": [_from(REDO, DRAG)]},
    "before2": {"img": "before", "from": [_from(UNDO, AFTER)]},
    "sheet": {"img": SHEET, "from": [_from([1860, 470, 2062, 532], "am"), _from([330, 905, 550, 950], "am")],
              "undim": [[1860, 470, 2062, 532, DIM], [330, 905, 550, 950, DIM]]},
    # the confirm's review without its scrim and dialog
    "unconfirm": {"img": "27-submit-confirm-1206.png", "undim": [[0, 0, 2560, 1600, 255 / 133]],
                  "fill": [[730, 490, 1835, 1120, 1845]]},
    "rbg": {"img": "receipt-code.png", "fill": [[0, 0, 2560, 1560, 20]]},
    "fbbase": {"img": "receipt-feedback-form.png", "fill": [[1248, 0, 2560, 1560, 1240]]},
}


def _anim(base, layers):
    return {"screens": SCREENS, "base": base, "layers": layers}


def _slide(src, t):  # the list closing up over a collapsed Q1 (620 px), as the app re-lays it out
    return {"src": src, "box": [0, 444, 2560, 1600], "alpha": "box", "on": t, "off": t + 0.35,
            "keys": [[t, 0, 620, 0], [t + 0.35, 0, 0, 0]], "clip": LIST}


LIFT = 11.24  # 300 ms (page-drag DRAG_HOLD_MS) after the nib lands on the page
REVIEW = _anim([[6.4, WRITE]], [{"src": "rev0", "box": FULL, "alpha": "box", "on": 7.3, "fade": [[7.3, 7.55, 0, 1]]}])
DRAGGED = _anim([[9.6, "before"], [LIFT, "A"], [13.3, "B2"], [15.3, "B"]], [
    {"src": "rev0", "box": LIST, "alpha": "box", "off": 10.1, "keys": [[9.6, 0, 0, 0], [10.1, 0, -152, 0]], "clip": LIST},
    {"src": "ghost", "box": [583, 557, 823, 950], "alpha": "box", "opacity": 0.6, "shadow": [14, 0.3, 0, 10],
     "on": LIFT, "keys": [[0, -264, -132, 0]], "move": [[LIFT, 17.5]]}])
MOVED = _anim([[17.5, "amtop"], [17.85, "am"], [21.7, "before2"], [22.9, "undonetop"], [23.25, "undone"]], [
    _slide("am", 17.5),
    {"src": "sheet", "box": FULL, "alpha": "box", "on": 20.95, "off": 21.95, "fade": [[20.95, 21.2, 0, 1], [21.7, 21.95, 1, 0]]},
    _slide("undone", 22.9)])
CONFIRM = _anim([[27.8, "unconfirm"]], [{"src": "27-submit-confirm-1206.png", "box": FULL, "alpha": "box", "on": 27.85,
                                         "fade": [[27.85, 28.15, 0, 1]]}])
RC = "receipt-code.png"
RECEIPT = _anim([[62.6, "rbg"]], [
    {"src": RC, "box": [1000, 60, 1560, 480], "alpha": "box", "on": 62.65, "fade": [[62.65, 62.95, 0, 1]],
     "keys": [[62.65, 0, 30, 0], [63.0, 0, 0, 0]]},
    {"src": RC, "box": [600, 580, 1960, 1400], "alpha": "box", "on": 62.85, "fade": [[62.85, 63.2, 0, 1]],
     "keys": [[62.85, 0, 40, 0], [63.2, 0, 0, 0]]},
    {"src": RC, "box": [960, 1400, 1600, 1550], "alpha": "box", "on": 63.05, "fade": [[63.05, 63.35, 0, 1]]}])
# one layout out, then the other in (a cross-fade of two layouts doubles their text)
FEEDBACK = _anim([[71.6, RC], [71.75, "rbg"]], [
    {"src": RC, "box": [0, 0, 2560, 1560], "alpha": "box", "on": 71.75, "off": 71.92, "fade": [[71.75, 71.92, 1, 0]]},
    {"src": "fbbase", "box": [0, 0, 1248, 1560], "alpha": "box", "on": 71.9, "off": 77.45,
     "fade": [[71.9, 72.1, 0, 1], [77.3, 77.45, 1, 0]]},
    {"src": RC, "box": [0, 0, 2560, 1560], "alpha": "box", "on": 77.42, "fade": [[77.42, 77.58, 0, 1]]},
    {"src": "receipt-feedback-form.png", "box": [1248, 0, 2560, 1570], "alpha": "box", "on": 71.75,
     "keys": [[71.75, 1320, 0, 0], [72.15, 0, 0, 0], [77.3, 0, 0, 0], [77.6, 1320, 0, 0]]}])
HANDBACK = _anim([[79.5, "receipt-handback-confirm.png"]], [
    {"src": "rbg", "box": [560, 1280, 2000, 1570], "alpha": "box", "off": 79.8, "fade": [[79.62, 79.8, 1, 0]]},
    {"src": RC, "box": [560, 1280, 2000, 1570], "alpha": "box", "off": 79.64, "fade": [[79.5, 79.64, 1, 0]]}])

SHOTS = [
    ("s01-open", "open", WRITE, 0.0, 6.4),
    ("s02-review", "teach", WRITE, 6.4, 9.6, {"anim": REVIEW}),
    ("s03-drag", "teach", DRAG, 9.6, 17.5, {"anim": DRAGGED}),
    ("s04-move", "teach", AFTER, 17.5, 24.8, {"anim": MOVED}),
    ("s05-macro", "macro", "review-flagged.png", 24.8, 27.8, {"tip": [2490, 104], "focus": [2360, 96], "touch": 25.9}),
    ("s06-confirm", "teach", "27-submit-confirm-1206.png", 27.8, 38.6, {"anim": CONFIRM}),
    ("s07-held", "teach", "f-held.png", 38.6, 44.9),
    ("s08a-timeup", "teach", "f-timeup.png", 44.9, 50.4),
    ("s08b-five", "teach", "f-banner.png", 50.4, 52.9),
    ("s08c-one", "teach", "f-banner-1min.png", 52.9, 54.5),
    ("s09-fail", "teach", "f-fail.png", 54.5, 62.6),
    ("s10a-receipt", "teach", RC, 62.6, 71.6, {"anim": RECEIPT}),
    ("s10b-feedback", "teach", "receipt-feedback-form.png", 71.6, 77.6, {"anim": FEEDBACK}),
    ("s11-finish", "teach", RC, 77.6, 79.5),
    ("s12-handback", "teach", "receipt-handback-confirm.png", 79.5, 84.4, {"anim": HANDBACK}),
    ("s13-end", "end", RC, 84.4, 90.4),
]
SAMPLES = {"open": 64, "teach": 64, "macro": 128, "end": 64}
TAPS = [25.9]  # the macro's Submit tap (the pilot's frames)

TITLE = {"label": "SLATE · STUDENT GUIDE 7", "lines": ["Finishing", "your exam"]}
ENDCARD = {"label": "SLATE · STUDENT GUIDE 7", "heading": "Handed in.",
           "items": ["Review, then Submit exam", "Note your receipt code", "Hand the tablet back"]}
MIX = {"bed": [[0, 48.2], [36, 79.109]], "drops": [[25.85, 26.6]], "lift_from": 84.4, "accent": [25.9],
       "swish": [LIFT]}


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.4, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def hover(t, x, y, h=HOVER):
        k.append((t, x, y, h))

    def away(t0, t1):
        k.extend([(t0, *k[-1][1:]), (t1, *AWAY)])

    # 2: Review on the writing page's header; then over Q1's page ("every question") and Q2's two ("its pages")
    tap(7.2, 2300, 52, 0.3)
    hover(8.0, 440, 800)
    hover(8.35, 440, 800)
    hover(8.8, 440, 1460)
    hover(9.05, 700, 1460)
    hover(9.6, 700, 1460)
    # 3: the list scrolls up with the nib; onto Q1's page, held until it lifts, dragged onto Q2 past its pages (the bar
    # after page 2), back between them (the bar there), let go. The ghost follows the nib: it lands where the app drew it
    hover(10.1, 700, 1308)
    hover(10.7, 445, 620)
    k.extend([(10.94, 445, 620, 0.0), (12.5, 445, 620, 0.0), (13.9, 960, 1368, 0.0), (15.0, 960, 1368, 0.0),
              (15.6, 696, 1368, 0.0), (17.45, 696, 1368, 0.0)])
    hover(17.8, 696, 1368)
    # 4: over the page where it landed ("it moves there"); Move under it, then 1 (back to Q1); Undo; then the page
    # marked for review and its mark
    hover(18.45, 703, 790)
    hover(19.5, 703, 790)
    tap(20.85, 703, 1103, 0.4)
    tap(21.6, 860, 750, 0.2)
    tap(22.8, 1416, 96, 0.3)
    hover(23.65, 1930, 548)
    hover(23.95, 1930, 548)
    hover(24.4, 392, 962)
    hover(24.8, 392, 962)
    # 6: the confirm comes up; the nib beside its count, then over Submit now ("after you submit"), then away
    k.append((27.8, *AWAY))
    k += [(30.0, *AWAY), (30.8, 1330, 712, 0.004), (34.5, 1330, 712, 0.004)]
    hover(35.6, 1604, 1000)
    hover(37.6, 1604, 1000)
    k.append((38.3, *AWAY))
    # 9: Try again
    k += [(58.6, *AWAY), (59.3, 378, 566, HOVER)]
    tap(59.6, 378, 566, 0.25)
    away(60.4, 61.3)
    # 10a: the receipt comes in; down its rows as they are named, then beside the code (never over it)
    k.append((63.3, *AWAY))
    for t, y in ((64.0, 756), (65.0, 840), (65.75, 924), (66.55, 1008), (67.4, 1096)):
        hover(t, 905, y)
        hover(t + 0.45, 905, y)
    k += [(68.8, 1720, 1096, 0.003), (70.9, 1720, 1096, 0.003), (71.5, *AWAY)]
    # 10b: feedback slides in; over its Submit, then Skip (it slides away)
    k.append((75.5, *AWAY))
    hover(76.1, 2376, 1436)
    hover(76.6, 2376, 1436)
    tap(77.3, 2404, 130, 0.3)
    # 11-12: Finish and hand the tablet back, then Yes
    hover(78.95, 1280, 1474)
    tap(79.25, 1280, 1474, 0.25)
    hover(81.1, 1388, 1474)
    tap(81.4, 1388, 1474, 0.25)
    away(82.0, 83.0)
    return k
