"""Proof composite of the tablet plate: captions and highlight labels over the plate frames, anchored to the tracks
(data/track/screen.json: hl<i>_tl / hl<i>_br). A stand-in for the engine's composite (Plate + Track in a film scene) so the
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
    items = ov["highlights_and_labels"]
    hls = [h for h in items if h["kind"] == "highlight"]
    labels = {(h["from"]): h for h in items if h["kind"] == "label"}  # a label shares its highlight's start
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
        # labels on their highlight's track
        for i, h in enumerate(hls):
            lab = labels.get(h["from"])
            if not lab or not (lab["from"] <= t < lab["to"]):
                continue
            tl, br = tr["anchors"][f"hl{i}_tl"], tr["anchors"][f"hl{i}_br"]
            n = int(fp.stem)
            (x0, y0, v0), (x1, y1, v1) = tl[n], br[n]
            if not (v0 and v1):
                continue
            x0, x1, y0, y1 = x0 * sx, x1 * sx, y0 * sy, y1 * sy
            f = font(600, 26 * s)
            al = int(255 * ramp(t, lab["from"], lab["to"]))
            tw = d.textlength(lab["text"], font=f)
            x = min(max(x1 - tw, 20 * s), W - tw - 20 * s)
            y = y1 + 20 * s
            if y + 34 * s > H:  # no room below: above the box
                y = y0 - 12 * s - 34 * s
            pad = 7 * s  # a flat chip in the ground colour so the label reads over the UI
            d.rounded_rectangle((x - pad, y - pad * 0.6, x + tw + pad, y + 34 * s - pad * 0.6), radius=6 * s, fill=(0xF5, 0xF5, 0xF7, al),
                                outline=(*INK, al), width=max(int(2 * s), 1))
            d.text((x, y), lab["text"], font=f, fill=(*INK, al))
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
