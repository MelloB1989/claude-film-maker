"""Composite the title and end cards over the tablet plates (sRGB PNGs). No captions: the picture stays clean and nothing
covers the UI; the words ship as the .srt. A stand-in for the engine's Plate + Track composite scene; layout follows the
card scenes (scenes/card.ts, scenes/recap.ts) but sits in the ground margins above/below the tablet.

  python3 composite.py --shot open|end|screen --plates <dir of PNGs, named by plate index> --out <dir> --f0 <film frame of plate 0>
      [--title "Sign in and start" --num 1 --of 8] [--recap "a|b|c" --at 77.23,80.29,81.82 --next "Writing"]

Output: <out>/<film frame, %05d>.png. Screen frames are linked through unchanged.
"""
import argparse
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
INK, SECONDARY = (0x1D, 0x1D, 0x1F), (0x6E, 0x6E, 0x73)
FPS = 30


def font(w, size):
    return ImageFont.truetype(str(ROOT / "fonts" / f"HankenGrotesk-{w}.ttf"), max(int(round(size)), 6))


def fade(t, a, b=None, d=0.3):
    """0 -> 1 over d seconds from a; with b, back to 0 over d seconds ending at b."""
    v = max(0.0, min(1.0, (t - a) / d))
    return v if b is None else min(v, max(0.0, min(1.0, (b - t) / d)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shot", required=True)
    ap.add_argument("--plates", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--f0", type=int, required=True)
    ap.add_argument("--title")
    ap.add_argument("--num", type=int, default=1)
    ap.add_argument("--of", type=int, default=8)
    ap.add_argument("--recap")
    ap.add_argument("--at")
    ap.add_argument("--next", dest="nxt")
    a = ap.parse_args()
    recap = a.recap.split("|") if a.recap else []
    at = [float(x) for x in a.at.split(",")] if a.at else []
    files = sorted(Path(a.plates).glob("*.png"))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for fp in files:
        f = a.f0 + int(fp.stem)
        dst = out / f"{f:05d}.png"
        if a.shot == "screen":
            if dst.exists():
                dst.unlink()
            os.link(fp, dst)
            continue
        t = f / FPS
        im = Image.open(fp).convert("RGB")
        W, H = im.size
        s = W / 1920
        d = ImageDraw.Draw(im, "RGBA")
        if a.shot == "open":
            al = int(255 * fade(t, 0.25, 7.3, 0.5))
            d.text((120 * s, 80 * s), f"Slate  ·  Student guide {a.num} of {a.of}", font=font(500, 26 * s), fill=(*SECONDARY, al), anchor="ls")
            d.text((120 * s, 140 * s), a.title, font=font(600, 56 * s), fill=(*INK, al), anchor="ls")
        else:
            cur = max([i for i, x in enumerate(at) if t >= x], default=-1)
            if cur >= 0:
                al = int(255 * fade(t, at[cur], None, 0.25))
                if cur > 0:  # cross-fade from the previous line
                    pa = int(255 * (1 - fade(t, at[cur], None, 0.25)))
                    d.text((W / 2, 985 * s), recap[cur - 1], font=font(600, 52 * s), fill=(*INK, pa), anchor="ms")
                d.text((W / 2, 985 * s), recap[cur], font=font(600, 52 * s), fill=(*INK, al), anchor="ms")
            if a.nxt and t >= at[-1]:
                d.text((W / 2, 1042 * s), f"Up next: {a.nxt}", font=font(500, 26 * s), fill=(*SECONDARY, int(255 * fade(t, at[-1] + 1.0))), anchor="ms")
        im.save(dst)
    print(f"{len(files)} frames -> {out}")


main()
