"""A stand-in screen layer for trying the tablet rig before the engine has rendered the film's own: one PNG per frame of
the film (symlinks to a few composed states) from data/camera.json's scenes and data/overlays.json's highlights, in a folder
the shots find with SCREEN_LAYER. The real layer is `VITE_LAYER=screen bun scripts/render.ts video ...` (README-layers.md).

  python3 films/slate-tut-start/blender/make_proof_layer.py --shots <dir of 2560x1600 screenshots> --out <dir>

The screenshots are private: keep them and the output out of git. Needs PIL.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
STATE = {"signin": "s1-01-signin", "signin-2": "s1-01-signin", "roll": "s1-03-roll-error", "face": "03-face-check",
         "lobby": "s1-08-lobby", "pen": "s1-08-lobby", "pen-2": "s1-08-lobby", "info": "s1-10-tablet-info",
         "wait": "s1-11-countdown"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    shots, out = Path(a.shots), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    cam = json.loads((ROOT / "data/camera.json").read_text())["frames"]
    hl = [h for h in json.loads((ROOT / "data/overlays.json").read_text())["highlights_and_labels"] if h["kind"] == "highlight"]
    made = {}

    def state(name, h):
        key = (name, h)
        if key not in made:
            p = shots / f"{name}.png"
            if name is None or not p.exists():
                im = Image.new("RGB", (2560, 1600), (0, 0, 0))
            else:
                im = Image.open(p).convert("RGB")
                if h is not None:
                    x, y, w, hh = hl[h]["box"]
                    ImageDraw.Draw(im).rounded_rectangle((x - 14, y - 14, x + w + 14, y + hh + 14), radius=18, outline=(0x1D, 0x1D, 0x1F), width=4)
            q = out / f"_state{len(made):03d}.png"
            im.save(q)
            made[key] = q.name
        return made[key]

    for e in cam:
        name = None if e["card"] else STATE.get(e["scene"], "s1-08-lobby")
        h = next((i for i, x in enumerate(hl) if x["from"] <= e["t"] < x["to"]), None) if name else None
        link = out / f"{e['f']:05d}.png"
        link.unlink(missing_ok=True)
        link.symlink_to(state(name, h))
    print(f"{len(cam)} frames, {len(made)} states in {out}")


main()
