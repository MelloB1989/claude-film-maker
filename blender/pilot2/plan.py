"""The pilot's timeline, in film seconds (30 fps): the VO cues, the shots (one .blend each: a screen state of the
locked teaching camera, or a beauty shot), and the stylus's track over the teaching shots. Pure Python (no bpy):
shots.py builds the scenes from it, mix.py and the .srt read the same numbers.
  python blender/pilot2/plan.py > plan.json"""
import json

FPS = 30

# VO line -> start (s). Durations come from the takes (vo/<id>.json).
VO = {"L01": 0.9, "L02a": 6.6, "L02b": 9.8, "L02c": 20.2, "L03": 28.1, "L04": 38.8, "L05": 45.1, "L06": 54.7,
      "L07": 62.9, "L08": 71.8, "L09": 78.0}

# (id, kind, screen, t0, t1). kind: open | teach | macro | end. Teaching shots share one locked camera: their cuts are
# the app changing state under a still frame, with the stylus continuous across them.
SHOTS = [
    ("s01-open", "open", "review-flagged.png", 0.0, 6.4),
    ("s02-review", "teach", "f-review-clean.png", 6.4, 9.6),
    ("s03a-hold", "teach", "f-review-clean.png", 9.6, 12.8),
    ("s03b-drag", "teach", "f-review-drag.png", 12.8, 17.5),
    ("s03c-moved", "teach", "f-review-after-move.png", 17.5, 21.05),
    ("s04a-sheet", "teach", "f-review-move-sheet.png", 21.05, 21.9),
    ("s04b-undo", "teach", "f-review-after-move.png", 21.9, 24.8),
    ("s05-macro", "macro", "review-flagged.png", 24.8, 27.8),
    ("s06-confirm", "teach", "27-submit-confirm-1206.png", 27.8, 38.6),
    ("s07-held", "teach", "f-held.png", 38.6, 44.9),
    ("s08a-timeup", "teach", "f-timeup.png", 44.9, 50.4),
    ("s08b-five", "teach", "f-banner.png", 50.4, 52.9),
    ("s08c-one", "teach", "f-banner-1min.png", 52.9, 54.5),
    ("s09-fail", "teach", "f-fail.png", 54.5, 62.6),
    ("s10-receipt", "teach", "receipt-feedback-form.png", 62.6, 77.6),
    ("s11-finish", "teach", "receipt-code.png", 77.6, 79.5),
    ("s12-handback", "teach", "receipt-handback-confirm.png", 79.5, 84.4),
    ("s13-end", "end", "receipt-code.png", 84.4, 90.4),
]
SAMPLES = {"open": 128, "teach": 64, "macro": 128, "end": 128}

AWAY = (3900, 2300, 0.12)  # off frame to the lower right, where a right hand rests
HOVER = 0.010


def track():
    """The stylus over the teaching shots: [(t, x_px, y_px, height_m)], eased between points."""
    k = [(6.4, *AWAY)]

    def tap(t, x, y, before=0.3):
        k.extend([(t - before, x, y, HOVER), (t, x, y, 0.0), (t + 0.15, x, y, 0.0), (t + 0.45, x, y, HOVER)])

    def away(t0, t1):
        k.extend([(t0, *k[-1][1:]), (t1, *AWAY)])

    # 2: enters and rests in the margin beside the list, one soft tap as it lands
    k += [(7.4, 2330, 900, 0.0), (9.9, 2330, 900, 0.0)]
    # 3a: to Q1's page and holds it ("hold it until it lifts")
    k += [(10.6, 440, 750, HOVER), (10.94, 440, 750, 0.0), (12.79, 440, 750, 0.0)]
    # 3b: the cut lands on "drag": the nib on the lifted page over Q2, held through the bar, let go on "let go"
    k += [(12.8, 695, 1368, 0.0), (17.4, 695, 1368, 0.0), (17.75, 695, 1368, HOVER)]
    # 4: Move on page 2, pick question 3, then Undo in the header
    k += [(20.2, 702, 1104, HOVER)]
    tap(20.85, 702, 1104, 0.2)
    k += [(21.4, 1196, 750, HOVER)]
    tap(21.6, 1196, 750, 0.15)
    k += [(22.5, 1416, 96, HOVER)]
    tap(22.75, 1416, 96, 0.2)
    away(23.4, 24.3)
    # 6: rests beside the counts, lifts away before "you cannot change anything"
    k += [(30.0, *AWAY), (30.8, 1330, 712, 0.004), (35.1, 1330, 712, 0.004), (36.0, *AWAY)]
    # 9: Try again
    k += [(58.6, *AWAY), (59.3, 378, 566, HOVER)]
    tap(59.6, 378, 566, 0.25)
    away(60.4, 61.3)
    # 10: rests under the receipt code (never over it), away, then Skip
    k += [(67.8, *AWAY), (68.5, 790, 1205, 0.003), (71.1, 790, 1205, 0.003), (72.0, *AWAY)]
    k += [(76.2, *AWAY), (77.0, 2404, 130, HOVER)]
    tap(77.3, 2404, 130, 0.25)
    # 11-12: Finish and hand the tablet back, then Yes
    k += [(78.95, 1280, 1474, HOVER)]
    tap(79.25, 1280, 1474, 0.25)
    k += [(81.1, 1388, 1474, HOVER)]
    tap(81.4, 1388, 1474, 0.25)
    away(82.0, 83.0)
    return k


def taps():
    """Times the nib meets the glass (for the foley)."""
    k = track()
    return [round(t, 3) for (t, _, _, h), (tp, _, _, hp) in zip(k[1:], k[:-1]) if h == 0.0 and hp > 0.0 and t - tp > 0.01] + [25.9]


def plan():
    return {"fps": FPS, "vo": VO, "samples": SAMPLES, "track": track(), "taps": taps(),
            "shots": [{"id": i, "kind": k, "screen": s, "t0": a, "t1": b, "f0": round(a * FPS), "f1": round(b * FPS)}
                      for i, k, s, a, b in SHOTS]}


if __name__ == "__main__":
    print(json.dumps(plan(), indent=1))
