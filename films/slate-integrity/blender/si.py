"""The tablet shots of the Slate integrity film (screen_a, screen_b, open, end): the shared rig (blender/lib/screenrig.py,
docs/ADOPTION-TABLET.md) with this film's windows. The film's plan (lib/plan.ts, exported by export_cam.ts) names the
plates' frames in data/overlays.json; its camera path is data/camera.json. The pen, hall and booklet shots are separate
files in this folder: they do not use the screen layer's camera."""
from __future__ import annotations

import json
from pathlib import Path

from lib import screenrig

ROOT = Path(__file__).resolve().parents[1]  # films/slate-integrity/
HOLD_OPEN = 10  # the opening shows the face check's first state: this many frames into its screen
HOLD_END = 12   # the end shows the writing screen, as it stood this many frames before the booklet scene

# the pose the open and end shots settle on (lib/plan.ts SIDE): the tablet to the right of the type column
SIDE = {"zoom": 0.78, "focus": (110.0, 800.0), "orbit": 3.0, "tilt": 1.0}


def plates() -> dict:
    return json.loads((ROOT / "data" / "overlays.json").read_text())["plates"]


def window(name: str) -> list[int]:
    return plates()[name]


def shot_for(name: str) -> dict:
    """SHOT of a plate that follows the film's camera path: its frames, the focus and each highlight's corners tracked."""
    f0, f1 = window(name)
    hl = screenrig.read_highlights(ROOT / "data" / "overlays.json")
    track = ["focus", *screenrig.anchor_points(hl)]
    path = screenrig.read_camera(ROOT / "data" / "camera.json")
    z = max(range(f0, f1), key=lambda f: screenrig.sample(path, f)["zoom"])
    return {"frames": [f0, f1], "track": track, "look": sorted({f0, z, (f0 + f1) // 2, f1 - 1})}


def build_follow(ctx, name: str) -> dict:
    """screen_a / screen_b: the camera path as exported, the layer playing frame for frame."""
    path = screenrig.read_camera(ROOT / "data" / "camera.json")
    path = [e for e in path if ctx.f0 - 1 <= e["f"] <= ctx.f1]  # only this plate's frames: none is a card, so the rig builds the sharp screen shot
    layer = screenrig.find_layer(ROOT, ctx.film.out)
    hl = screenrig.read_highlights(ROOT / "data" / "overlays.json")
    out = screenrig.build_scene(ctx, path, ctx.f0, ctx.f1, layer=layer, points=screenrig.anchor_points(hl))
    out["camera"].data.dof.use_dof = False  # review rule: the UI is tack sharp in every screen shot (no DOF; at most 3 degrees off axis)
    return out


def card_path(kind: str, f0: int, f1: int) -> list[dict]:
    """The camera of the opening or end shot: the tablet at the side. open: the swing in from the right and above (34 degrees,
    7 up) settling, as screenrig.beauty, but onto the side pose. end: a slow drift, the camera coming round to nearly square."""
    n = f1 - f0
    out = []
    for i in range(n):
        x = i / max(n - 1, 1)
        if kind == "open":
            e = 1 - (1 - min(x / 0.9, 1.0)) ** 4
            out.append({"f": f0 + i, "card": kind, "zoom": 0.74 + (SIDE["zoom"] - 0.74) * e, "focus": SIDE["focus"],
                        "orbit": 34.0 + (SIDE["orbit"] - 34.0) * e, "tilt": 7.0 + (SIDE["tilt"] - 7.0) * e})
        else:
            e = screenrig.smoothstep(x)
            out.append({"f": f0 + i, "card": kind, "zoom": 0.80 + 0.03 * e, "focus": SIDE["focus"], "orbit": 5.0 - 2.0 * e, "tilt": 2.0 - 1.0 * e})
    return out


def build_card(ctx, kind: str) -> dict:
    layer = screenrig.find_layer(ROOT, ctx.film.out)
    f0, f1 = window(kind)
    hold = (f1_of_open_screen() + HOLD_OPEN) if kind == "open" else (window("booklet")[0] - HOLD_END)
    return screenrig.build_scene(ctx, card_path(kind, f0, f1), ctx.f0, ctx.f1, layer=layer, hold=hold)


def f1_of_open_screen() -> int:
    return window("open")[1]  # the face check starts on the frame the opening ends
