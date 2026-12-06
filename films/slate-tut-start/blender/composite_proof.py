"""Proof composite of the tablet plate: the plain caption in the bottom band over the plate frames (no on-screen labels). A stand-in for the engine's composite (Plate + Track in a film scene) so the
rig can be seen in motion before that scene exists; the layout rules are the ones the engine scene should follow.

  python3 composite_proof.py --plates <dir of plate PNGs (sRGB), named by plate index> --track <screen.json> --out <dir> [--f0 223]

Needs PIL. Output: <out>/%05d.png at the plates' size, one per plate frame.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
INK, SECONDARY = (0x1D, 0x1D, 0x1F), (0x6E, 0x6E, 0x73)
LOGICAL = (1920, 1080)


def font(w, size):
    return ImageFont.truetype(str(ROOT / "fonts" / f"HankenGrotesk-{w}.ttf"), max(int(round(size)), 6))


def ramp(t, a, b, fade=0.2):
    return max(0.0, min(1.0, (t - a) / fade, (b - t) / fade))


def wrap(draw, text, f, maxw):
    rows, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=f) > maxw and cur:
            rows.append(cur)
            cur = w
        else:
            cur = t
    return rows + [cur]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plates", required=True)
    ap.add_argument("--track", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--f0", type=int, default=None)
    a = ap.parse_args()
    ov = json.loads((ROOT / "data/overlays.json").read_text())
    tr = json.loads(Path(a.track).read_text())
    fps, f0 = tr["fps"], a.f0 if a.f0 is not None else tr["f0"]
    files = sorted(Path(a.plates).glob("*.png"))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for k, fp in enumerate(files):
        t = (f0 + int(fp.stem)) / fps
        im = Image.open(fp).convert("RGB")
        W, H = im.size
        s = W / LOGICAL[0]
        sx, sy = W / tr["width"], H / tr["height"]
        d = ImageDraw.Draw(im, "RGBA")
        # captions: the narration phrase in the band under the tablet
        for c in ov["captions"]:
            if c["start"] <= t < c["end"]:
                f = font(500, 36 * s)
                rows = wrap(d, c["text"], f, 1500 * s)
                lh = 36 * 1.25 * s
                y = 1010 * s - (len(rows) - 1) * lh / 2
                al = int(255 * ramp(t, c["start"], c["end"], 0.12))
                for r in rows:
                    d.text((W / 2, y), r, font=f, fill=(*INK, al), anchor="ms")
                    y += lh
        im.save(out / f"{k:05d}.png")
    print(f"{len(files)} frames -> {out}")


main()
