"""Slate, "Exam day questions": the student FAQ in the pilot's style, 26 questions in 6 chapters. A film file for plan.py:
  python3 blender/pilot2/plan.py blender/pilot2/films/slate-faq.py > plan.json

Each question is asked by a student (Nishant, new takes <q>Q) and answered by the narrator (Riya K. Rao, the film's own
takes, unchanged but q10, re-voiced as a10 to set the page arrows against the question arrows), over one locked teaching shot per chapter: the app changes state under the still frame and the stylus
goes to each control the answer names. A chapter card (the chapter's title on the desk) opens each chapter. COMPACT: a
chapter's .blend holds only its changing frames, so the film is a handful of farm jobs.

Answers with no screen of their own (raise your hand, rules, marking) hold a real screen of that moment with the stylus
off the glass. Face check: the 1 Dec screen with its header band painted out (never the dev test-face screens)."""
from plan import AWAY, HOVER

FILM = "slate-faq"
COMPACT = True
REST = 0.004

# take lengths (s): the answers (narrator) and the questions (student)
A = {"q01": 8.13, "q02": 10.26, "q03": 7.85, "q04": 9.01, "q05": 9.61, "q06": 7.66, "q07": 6.36, "q08": 2.79,
     "q09": 7.48, "q10": 18.95, "q11": 8.22, "q12": 5.85, "q13": 5.62, "q14": 7.34, "q15": 5.53, "q16": 11.7,
     "q17": 8.92, "q18": 8.41, "q19": 9.06, "q20": 9.01, "q21": 6.08, "q22": 10.59, "q23": 13.47, "q24": 9.75,
     "q25": 7.76, "q26": 6.97}
Q = {"q01": 3.62, "q02": 2.14, "q03": 2.09, "q04": 2.28, "q05": 2.37, "q06": 2.09, "q07": 1.49, "q08": 2.23,
     "q09": 2.32, "q10": 2.28, "q11": 1.49, "q12": 3.11, "q13": 2.14, "q14": 3.95, "q15": 2.41, "q16": 1.53,
     "q17": 2.09, "q18": 2.55, "q19": 2.74, "q20": 1.35, "q21": 1.58, "q22": 1.67, "q23": 2.23, "q24": 1.49,
     "q25": 2.79, "q26": 2.32}
CH = [("c1", "If something goes wrong", ["q01", "q02", "q03", "q04", "q05", "q06", "q07", "q08", "q09"]),
      ("c2", "Writing and pages", ["q10", "q11", "q12", "q13"]),
      ("c3", "Reading the question", ["q14", "q15"]),
      ("c4", "Drawing and tools", ["q16", "q17", "q18"]),
      ("c5", "Time and handing in", ["q19", "q20", "q21", "q22"]),
      ("c6", "Rules and your camera", ["q23", "q24", "q25", "q26"])]
CHAPTER_VO = {"c1": 1.53, "c2": 1.53, "c3": 1.3, "c4": 1.49, "c5": 1.39, "c6": 1.44}

# Per answer: (screens [(s from the answer's start, png)], stylus steps). A screen at s < 0 shows from the question on.
# Steps: ("tap", s, x, y) | ("point", s0, s1, x, y) | ("away", s). Times are from the answer's start (word times).
FACE = "03-face-check-painted.png"
# Examples in use (operator note 2), from the answer's start: screen.py layers over the answer's screens (the fast
# method), every pixel from the real screenshots.
#   q15 Copy to my answer: the copy flies onto the answer page from the question card's edge, then lands picked
#   q17 the graph: each cross appears under the nib as it taps, then the plotted curve. g4-04-blank.png is g4-04-point
#       with its three crosses painted out from g4-03's same grid (navcomp.py).
EX_SCREENS = {"bare": {"img": "q-copied.png", "fill": [[1298, 596, 2156, 1124, 1280]]}}
EXAMPLES = {
    "q15": ([(0.75, "bare"), (1.45, "q-copied.png")],
            [{"src": "q-copied.png", "clean": "bare", "box": [1330, 718, 2110, 1080], "on": 0.75, "off": 1.45,
              "keys": [[0.75, -430, 72, 0], [1.45, 0, 0, 0]]}]),
    "q17": ([], [{"src": "g4-04-point.png", "clean": "g4-04-blank.png", "box": b, "on": t, "off": 7.6}
                 for t, b in [(5.9, [490, 1120, 552, 1182]), (6.5, [666, 919, 728, 981]), (7.1, [837, 805, 898, 867])]]),
}
PLAN = {
    "q01": ([(-9, "h-save-pill.png"), (4.6, "h-restored.png")],
            [("point", 1.7, 3.6, 1620, 112), ("point", 5.6, 7.7, 860, 1525)]),
    "q02": ([(-9, "h-credit.png")], [("point", 7.9, 9.9, 860, 1470)]),
    "q03": ([(-9, "h-restored.png")], [("point", 0.4, 1.8, 860, 1525), ("away", 5.0)]),
    "q04": ([(-9, "h-reconnect.png")], [("point", 1.3, 3.4, 1620, 112), ("point", 5.2, 7.2, 1000, 1075)]),
    "q05": ([(-9, "h-menu.png"), (1.75, "h-pen-cover.png")],
            [("tap", 1.6, 2240, 1179), ("point", 3.0, 4.4, 1290, 1110), ("away", 5.2)]),
    "q06": ([(-9, FACE)], [("point", 0.4, 2.9, 1500, 760), ("away", 3.9)]),
    "q07": ([(-9, "tablet-info-lower.png")], [("point", 0.9, 2.5, 2000, 1400), ("away", 3.4)]),
    "q08": ([(-9, "06-writing-handwriting-1206.png")], []),
    "q09": ([(-9, "h-save-pill.png")], []),
    # q10 re-voiced (vo a10): the page arrows turn this answer's pages, the barred arrows change question (students
    # mix them up): each pair, a page turn (Page 1 of 2 -> 2 of 2, back), a question change (Writing 2 -> 3, back)
    "q10": ([(-9, "p3-01-pagebar.png"), (4.6, "nav-q2-page2.png"), (6.0, "p3-01-pagebar.png"), (9.3, "nav-q3-page1.png"),
             (12.9, "p3-01-pagebar.png"), (13.9, "p3-02-question-picker.png"), (15.4, "p3-01-pagebar.png")],
            [("point", 0.3, 1.6, 517, 146), ("point", 2.3, 3.9, 657, 146), ("tap", 4.6, 657, 146),
             ("point", 4.9, 5.5, 516, 146), ("tap", 6.0, 378, 146), ("point", 6.9, 7.9, 952, 146),
             ("point", 8.3, 8.8, 847, 146), ("tap", 9.3, 952, 146), ("point", 10.8, 12.4, 1210, 144),
             ("tap", 12.9, 847, 146), ("tap", 13.9, 1210, 144), ("tap", 15.4, 1026, 814),
             ("point", 17.0, 18.3, 2053, 146), ("away", 18.8)]),
    "q11": ([(-9, "p3-06-strike-dialog.png"), (0.75, "p3-07-struck-page.png")],
            [("tap", 0.6, 1813, 995), ("point", 1.5, 3.0, 1208, 1465), ("point", 5.2, 6.8, 1773, 150), ("away", 7.6)]),
    "q12": ([(-9, "06-writing-handwriting-1206.png")], [("point", 0.4, 3.0, 900, 760), ("away", 3.8)]),
    "q13": ([(-9, "w2-01-writing.png"), (3.45, "zoom-200.png")],
            [("point", 0.4, 1.9, 900, 700), ("tap", 3.3, 2493, 144), ("away", 4.6)]),
    "q14": ([(-9, "q-fig.png"), (2.75, "q-fig-big.png"), (4.25, "q-split.png")],
            [("point", 0.3, 1.8, 560, 1000), ("tap", 2.6, 250, 1267), ("point", 4.5, 5.2, 2048, 48),
             ("point", 5.6, 6.9, 600, 700), ("away", 7.3)]),
    "q15": ([(-9, "q-fig.png")],  # then bare, q-copied: EXAMPLES
            [("tap", 0.6, 554, 1267), ("point", 3.1, 3.9, 1718, 902), ("point", 4.3, 5.4, 2483, 351), ("away", 5.9)]),
    "q16": ([(-9, "p3-04-add-paper-list.png"), (9.55, "p3-01-pagebar.png")],
            [("point", 2.0, 2.4, 712, 700), ("point", 2.7, 3.4, 992, 700), ("point", 3.7, 4.3, 1275, 700),
             ("point", 4.6, 5.4, 1840, 700), ("point", 5.7, 6.2, 712, 1140), ("point", 6.5, 7.0, 1275, 1140),
             ("point", 7.2, 8.0, 1557, 1140), ("point", 8.4, 9.3, 1840, 1140), ("point", 9.9, 11.2, 1571, 150),
             ("away", 11.6)]),
    # points go down under the nib, then the plotted curve
    "q17": ([(-9, "shapes-flyout.png"), (2.6, "g4-03-graph-panel.png"), (5.4, "g4-04-blank.png"),
             (7.6, "graph-curve-plotted.png")],
            [("point", 0.6, 1.1, 1795, 1069), ("point", 1.4, 2.2, 1619, 1069), ("point", 3.6, 4.6, 2488, 1053),
             ("tap", 5.3, 1795, 1125), ("tap", 5.9, 520, 1150), ("tap", 6.5, 696, 949), ("tap", 7.1, 867, 835),
             ("point", 7.9, 8.8, 1092, 725), ("away", 9.2)]),
    "q18": ([(-9, "t-rail-limited.png")],
            [("point", 0.2, 0.5, 2488, 453), ("point", 0.7, 1.2, 2488, 560), ("point", 1.5, 2.9, 2488, 896),
             ("point", 3.8, 6.8, 2488, 1339), ("away", 8.0)]),
    "q19": ([(-9, "h-save-pill.png"), (2.0, "countdown-amber.png"), (3.85, "countdown-red.png"),
             (5.8, "time-up-cover.png")],
            [("point", 0.3, 5.0, 1340, 98), ("away", 5.6)]),
    "q20": ([(-9, "h-save-pill.png"), (1.65, "f-review.png"), (4.1, "f-submit-confirm.png"), (5.4, "f-held.png")],
            [("tap", 1.5, 2312, 48), ("point", 2.4, 3.4, 520, 600), ("tap", 3.95, 2373, 96),
             ("point", 4.4, 5.0, 1605, 1010), ("point", 6.6, 8.6, 2373, 175), ("away", 9.0)]),
    "q21": ([(-9, "receipt-code.png"), (2.45, "receipt-handback-confirm.png")],
            [("point", 0.4, 1.6, 1330, 1135), ("tap", 2.3, 1280, 1475), ("tap", 4.6, 1387, 1475), ("away", 5.6)]),
    "q22": ([(-9, "f-submit-confirm.png")],
            [("point", 3.4, 4.1, 1440, 900), ("point", 4.6, 5.3, 1315, 1010), ("point", 5.6, 6.5, 1605, 1010),
             ("away", 7.2)]),
    "q23": ([(-9, "s1-08-lobby.png")], []),
    "q24": ([(-9, FACE)], []),
    "q25": ([(-9, "exam-lock-card.png"), (4.75, "h-left.png")],
            [("point", 1.4, 2.8, 420, 1270), ("point", 3.1, 4.4, 420, 1385), ("point", 5.0, 7.0, 860, 1445),
             ("away", 7.5)]),
    "q26": ([(-9, "06-writing-handwriting-1206.png")], []),
}

OPEN, CARD, END = 6.4, 2.3, 6.0  # the shared opener is 6.4 s, the end card 6.0 s
GAP_QA, GAP_NEXT, LEAD = 0.35, 0.65, 0.5  # question -> answer; answer -> next question; cut -> first question

VO = {"intro": 0.9}
SHOTS = [("s01-open", "open", "q-fig.png", 0.0, OPEN)]
_K = []  # the stylus track, built below with the shots
_t = OPEN
for n, (cid, title, qs) in enumerate(CH, 1):
    SHOTS.append((f"{cid}-card", "card", None, _t, _t + CARD, {"title": title, "n": n}))
    VO[cid] = _t + 0.45
    _t += CARD
    t0, scr, layers = _t, [], []
    _t += LEAD
    _K.append((t0, *AWAY))
    for q in qs:
        VO[f"{q}Q"] = _t
        a = _t + Q[q] + GAP_QA
        VO[q] = a
        screens, steps = PLAN[q]
        ex_base, ex_layers = EXAMPLES.get(q, ([], []))
        for s, png in sorted(screens + ex_base):
            scr.append([max(a + s, _t - 0.25 if s < 0 else a + s), png])
        for L in ex_layers:
            L = dict(L, on=a + L["on"], off=a + L["off"])
            if "keys" in L:
                L["keys"] = [[a + k[0], *k[1:]] for k in L["keys"]]
            layers.append(L)
        for st in steps:
            if st[0] == "tap":
                _K.append(("tap", a + st[1], st[2], st[3]))
            elif st[0] == "point":
                _K.append(("point", a + st[1], a + st[2], st[3], st[4]))
            else:
                _K.append(("away", a + st[1]))
        _t = a + A[q] + GAP_NEXT
    scr[0][0] = t0
    SHOTS.append((f"{cid}-qa", "teach", scr[0][1], t0, _t,
                  {"anim": {"screens": EX_SCREENS, "base": [[round(t, 3), png] for t, png in scr], "layers": layers}}))
SHOTS.append(("s99-end", "end", "q-fig.png", _t, _t + END))
VO["outro"] = _t + 0.6

SAMPLES = {"open": 128, "teach": 32, "macro": 128, "end": 128}
TITLE = {"label": "SLATE · STUDENT FAQ", "lines": ["Exam day", "questions"]}
ENDCARD = {"label": "SLATE · STUDENT FAQ", "heading": "All the best.",
           "items": ["Your writing is saved as you go", "Something wrong? Raise your hand", "Note your receipt code"]}
MIX = {"bed": [[0, 10000]], "lift_from": _t}


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points (screen px, 2560x1600)."""
    k = []

    def go(t, x, y, h, dur=0.5):
        t0, *p = k[-1]
        if t0 < t - dur:
            k.append((t - dur, *p))
        if t > k[-1][0]:
            k.append((t, x, y, h))

    for e in _K:
        if e[0] == "tap":
            _, t, x, y = e
            go(t - 0.3, x, y, HOVER)
            k.extend([(t, x, y, 0.0), (t + 0.12, x, y, 0.0), (t + 0.4, x, y, HOVER)])
        elif e[0] == "point":
            _, t0, t1, x, y = e
            go(t0, x, y, REST)
            k.append((t1, x, y, REST))
        elif e[0] == "away":
            go(e[1] + 0.8, *AWAY, 0.8)
        else:  # a chapter's start: off the glass
            if k and k[-1][0] < e[0]:
                k.append((e[0], *AWAY))
            elif not k:
                k.append((e[0], *AWAY))
    return k
