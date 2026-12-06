"""comp.py <screens dir> <out dir>: the in-between app screens no capture shows, built only from real screens' pixels.
  nav-q2-page2.png  p3-01-pagebar (Q2, Page 1 of 2) with paper-type-ruled's counter and arrows (Page 2 of 2) and
                    w2-01-writing-blank's empty ruled page
  nav-q3-page1.png  the same with p3-07-struck-page's counter and tag (Page 1 of 1, Writing 3)
  g4-04-blank.png   g4-04-point with its three crosses painted out from g4-03-graph-panel's same grid squares"""
import sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = lambda f: Image.open(f"{src}/{f}").convert("RGB")
p, blank = im("p3-01-pagebar.png"), im("w2-01-writing-blank.png")
body = (16, 196, 2399, 1600)
for name, bar in [("nav-q2-page2.png", im("paper-type-ruled.png").crop((300, 97, 760, 195))),
                  ("nav-q3-page1.png", im("p3-07-struck-page.png").crop((300, 97, 1340, 195)))]:
    o = p.copy()
    o.paste(blank.crop(body), body[:2])
    o.paste(bar, (300, 97))
    o.save(f"{out}/{name}")
g3, g = im("g4-03-graph-panel.png"), im("g4-04-point.png")
for r in [(496, 1126, 546, 1176), (672, 925, 722, 975), (843, 811, 892, 861)]:
    g.paste(g3.crop(r), r[:2])
g.save(f"{out}/g4-04-blank.png")
