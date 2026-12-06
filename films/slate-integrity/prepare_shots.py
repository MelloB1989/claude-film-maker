#!/usr/bin/env python3
"""Makes the two composite screens this film shows from the app's real screenshots (private inputs in assets/shots/):

  face-check.png      03-face-check.png (the 1 Dec explainer shot, the real face-check screen) with the institution's crest and
                      name, top left, painted out in the page's own background colour
  menu-composite.png  w2-01-writing.png (the 6 Dec page, the v^2 working) with the Menu panel and the Menu button pixel-copied from
                      h-menu.png (same layout and position: both are the same tablet at the same size), so the Menu opens over
                      the right page. Needs Pillow:  python3 prepare_shots.py   (cd films/slate-integrity)
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

D = Path(__file__).resolve().parent / "assets" / "shots"

face = Image.open(D / "03-face-check.png").convert("RGB")
bg = face.getpixel((700, 200))  # the screen's own background
face.paste(bg, (0, 0, 560, 150))
face.save(D / "face-check.png")

base = Image.open(D / "w2-01-writing.png").convert("RGB")
menu = Image.open(D / "h-menu.png").convert("RGB")
assert base.size == menu.size == (2560, 1600)
# the panel with its soft shadow: copied with a feathered edge so no seam shows where the shadow fades into the page
x0, y0, x1, y1 = 1890, 40, 2560, 1340
mask = Image.new("L", (x1 - x0, y1 - y0), 0)
ImageDraw.Draw(mask).rectangle((1950 - x0, 90 - y0, x1 - x0, 1290 - y0), fill=255)  # the panel (1961..2528 x 96..1254) and its shadow
mask = mask.filter(ImageFilter.GaussianBlur(14))
base.paste(menu.crop((x0, y0, x1, y1)), (x0, y0), mask)
base.paste(menu.crop((2400, 0, 2560, 96)), (2400, 0))  # the Menu button, pressed
base.save(D / "menu-composite.png")
print("face-check.png, menu-composite.png written to", D)
