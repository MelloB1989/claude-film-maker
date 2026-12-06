"""A film's type over the text-free plates (hero, end); teach and macro carry none. Hanken Grotesk, flush left on a
128 px margin, warm off-white on the dark oak; the one accent is the sun's sand, never a second indigo.
  uv run --with pillow python blender/pilot2/type.py --overlays <out dir> <plan.json>   title.png, endcard.png
  uv run --with pillow python blender/pilot2/type.py <raw dir> <out dir>               the pilot's style frames"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT = Path(__file__).resolve().parent / "fonts"
INK = (244, 239, 231)
DIM = (200, 188, 172)
SAND = (216, 176, 122)
M = 128


def font(w, s):
    return ImageFont.truetype(str(FONT / f"HankenGrotesk-{w}.ttf"), s)


def tracked(d, xy, text, f, fill, track=0.0):
    """Text with letter-spacing `track` (a share of the size), baseline at xy[1]."""
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill, anchor="ls")
        x += f.getlength(ch) + track * f.size


PILOT = {"title": {"label": "SLATE · STUDENT GUIDE 7", "lines": ["Finishing", "your exam"]},
         "endcard": {"label": "SLATE · STUDENT GUIDE 7", "heading": "Handed in.",
                     "items": ["Review, then Submit exam", "Note your receipt code", "Hand the tablet back"]}}


def label(d, y, text="SLATE · STUDENT GUIDE 7"):
    d.rectangle((M, y - 44, M + 40, y - 41), fill=SAND)
    tracked(d, (M, y), text, font(600, 19), DIM, 0.16)


def title(d, t=PILOT["title"]):
    label(d, 150, t["label"])
    for i, line in enumerate(t["lines"]):
        tracked(d, (M - 4, 262 + 96 * i), line, font(600, 92), INK, -0.015)


def endcard(d, e=PILOT["endcard"]):
    label(d, 190, e["label"])
    tracked(d, (M - 5, 318), e["heading"], font(600, 104), INK, -0.02)
    y = 420
    for n, line in enumerate(e["items"], 1):
        tracked(d, (M, y), f"{n}", font(600, 30), SAND, 0)
        tracked(d, (M + 40, y), line, font(500, 30), INK, 0)
        y += 54


def overlays(out, p=PILOT):
    """The film's type as 1920x1080 RGBA layers, laid over the opener and end plates in the edit."""
    for name, draw in (("title", title), ("endcard", endcard)):
        im = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
        draw(ImageDraw.Draw(im), p[name])
        im.save(out / f"{name}.png")
    for sh in p.get("shots", []):
        if sh["kind"] == "card":
            im = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
            card(ImageDraw.Draw(im), p["endcard"]["label"], sh["opts"])
            im.save(out / f"card-{sh['id']}.png")


def card(d, lab, o):
    """A chapter card: the series label, a small sand chapter numeral, the chapter's title in the end card's heading."""
    label(d, 190, lab)
    if o.get("n"):
        tracked(d, (M, 252), f"{o['n']:02d}", font(600, 30), SAND, 0.04)
    for i, line in enumerate(o["title"] if isinstance(o["title"], list) else [o["title"]]):
        tracked(d, (M - 5, 358 + 110 * i), line, font(600, 104), INK, -0.02)


def main():
    if sys.argv[1] == "--overlays":
        out = Path(sys.argv[2])
        out.mkdir(parents=True, exist_ok=True)
        overlays(out, json.loads(Path(sys.argv[3]).read_text()) if len(sys.argv) > 3 else PILOT)
        print("ok")
        return
    raw, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)

    im = Image.open(raw / "hero.png").convert("RGB")
    d = ImageDraw.Draw(im)
    label(d, 150)
    tracked(d, (M - 4, 262), "Finishing", font(600, 92), INK, -0.015)
    tracked(d, (M - 4, 358), "your exam", font(600, 92), INK, -0.015)
    im.save(out / "style-1-opener.png")

    Image.open(raw / "teach.png").convert("RGB").save(out / "style-2-teaching.png")
    Image.open(raw / "macro.png").convert("RGB").save(out / "style-3-macro.png")

    im = Image.open(raw / "end.png").convert("RGB")
    d = ImageDraw.Draw(im)
    label(d, 190)
    tracked(d, (M - 5, 318), "Handed in.", font(600, 104), INK, -0.02)
    y = 420
    for n, line in enumerate(("Review, then Submit exam", "Note your receipt code", "Hand the tablet back"), 1):
        tracked(d, (M, y), f"{n}", font(600, 30), SAND, 0)
        tracked(d, (M + 40, y), line, font(500, 30), INK, 0)
        y += 54
    im.save(out / "style-4-end.png")
    print("ok")


main()
