"""The derived screens slate-integrity's animation needs, made in 2D from the real screenshots (PIL; no bpy):
  python3 blender/pilot2/films/slate-integrity-screens.py <screenshots dir> <src dir>
Writes into <src>:
  face-hold.png, face-hold-full.png  the face check once a face is good (the oval's border in status.success.solid,
                                     the hint "Hold still…"), its progress bar empty and full (the fill revealed)
  face-blink.png                     the liveness prompt "Now blink slowly, once" in the hint's place, the bar full
  face-photo.png                     "Taking your photo…" (the capturing phase shows no bar)
  face-done.png                      the success tick and "Photo taken — welcome, Student S0001"
  p3-on.png                          p3-01 with the camera chip in its "Proctoring on" state (neutral chip, green dot);
                                     every screenshot caught it amber (the dev camera is black: "face not found")
  clock-digits.png                   the exam clock's digits cut from the screenshots' own timers, by place
Strings, colours and layout are slate-native's (origin/main): face-check-screen.tsx, face-capture.tsx, liveness.ts,
proctor-indicator.tsx, theme palette (success 500 #83A15A, neutral 100 #F0F1F5). The type is the app's Hanken Grotesk:
the hint's own line set again at 500 weight, 39.8 px, matches the screenshot to the pixel."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONTS = Path(__file__).resolve().parent.parent / "fonts"
BG = (247, 248, 250)  # bg.canvas (neutral 50)
INK = (18, 21, 41)  # subheading text
BRAND = np.array([44, 46, 135])  # border.brand, the oval's ring
SUCCESS = np.array([0x83, 0xA1, 0x5A])  # status.success.solid
PRIMARY = (30, 2, 127)  # interactive.primary.rest, the Review button
HINT_C = (1443 + 1786 + 1) / 2  # the hint's centre x and top
HINT_TOP = 669
BAR = (1344, 759, 1884, 775)
OVAL = (480, 520, 1000, 1200)  # the oval's box (the ring inside it)

# each screenshot's clock, read off it: the digits are cut from these by place (tabular figures, one cell each)
CLOCKS = {"p3-01-pagebar.png": "3:52:58", "h-menu.png": "3:56:35", "h-credit.png": "3:53:19",
          "05-writing-empty-1206.png": "3:33:30", "06-writing-handwriting-1206.png": "3:33:07",
          "08-eraser-1206.png": "2:58:20", "22-struck-page-1206.png": "3:52:28", "23-flag-1206.png": "3:52:56",
          "credit-technical.png": "3:53:19", "g4-02-graph-rail.png": "3:51:06", "g4-03-graph-panel.png": "3:51:03",
          "g4-04-point.png": "3:50:41", "g4-05-axes-drawn.png": "3:48:56", "g4-05-origin-ring.png": "3:49:02",
          "g4-06-line.png": "3:50:21", "g4-07-curve.png": "3:50:02", "g4-08-curve-drawn.png": "3:47:52",
          "g4-09-tool-rail-ruled.png": "3:57:40", "graph-curve-plotted.png": "3:49:52",
          "h-restored.png": "3:30:56", "late-banner.png": "0:18:48", "p3-07-struck-page.png": "3:43:03",
          "paper-type-blank.png": "3:30:18", "paper-type-dot-5mm.png": "3:29:45",
          "paper-type-drawing-sheet.png": "2:56:39", "paper-type-graph-1mm.png": "3:30:09",
          "paper-type-graph-5mm.png": "3:30:14", "paper-type-isometric.png": "3:30:04",
          "paper-type-loglog.png": "3:29:49", "paper-type-polar.png": "3:29:59", "paper-type-ruled.png": "3:30:23",
          "paper-type-semilog.png": "3:29:54", "q-oneq.png": "3:43:39", "q-split-browsed.png": "3:43:00",
          "w2-01-writing.png": "2:58:29", "w2-03-highlighter-flyout.png": "2:58:14",
          "w2-04-eraser-flyout.png": "2:58:05", "w2-05-zoomed.png": "2:57:57", "w2-06-smooth-closeup.png": "3:56:35",
          "w2-07-straighten.png": "3:56:15", "w2-09-left-handed-on.png": "3:56:46"}
CELLS = [(1292, 1317), (1324, 1348), (1348, 1372), (1379, 1402), (1402, 1426)]  # H, M M, S S (x0, x1)
PLACES = [0, 2, 3, 5, 6]  # their index in "H:MM:SS"
CLOCK_Y = (26, 70)
CELL_W = 25


def font(size=39.8, w=500):
    return ImageFont.truetype(str(FONTS / f"HankenGrotesk-{w}.ttf"), size)


def green_ring(a):
    """The oval's border from border.brand to status.success.solid (the ring only: the person inside stays)."""
    a = a.copy()
    x0, y0, x1, y1 = OVAL
    sub = a[y0:y1, x0:x1].astype(float)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    # the ring's own ellipse, measured: centre (740, 860), semi-axes 250 x 330, border ~12 px
    r = np.sqrt(((xx - 740) / 250.0) ** 2 + ((yy - 860) / 330.0) ** 2)
    ring = (r > 0.93) & (r < 1.06) & ~((yy < 548) & (np.abs(xx - 740) < 34))  # not the camera dot on top
    lum = sub.mean(axis=2)
    t = np.clip((240.0 - lum) / (240.0 - BRAND.mean()), 0, 1)
    out = sub + (t[..., None] * (SUCCESS - BRAND))
    sub[ring] = out[ring]
    a[y0:y1, x0:x1] = np.clip(np.round(sub), 0, 255).astype(np.uint8)
    return a


def hint(a, text, bar=None):
    """The hint line replaced by text (centred where the hint was); bar None leaves the bar, 'off' removes it."""
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    d.rectangle((1300, 650, 1930, 712), fill=BG)
    if bar == "off":
        d.rectangle((BAR[0] - 4, BAR[1] - 4, BAR[2] + 4, BAR[3] + 4), fill=BG)
    if text:
        f = font()
        b = f.getbbox(text)
        top = f.getbbox("Look")[1]
        d.text((HINT_C - (b[2] - b[0]) / 2 - b[0], HINT_TOP - top), text, font=f, fill=INK)
    return np.asarray(im).copy()


def bar_full(a):
    im = Image.fromarray(a)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle(BAR, radius=(BAR[3] - BAR[1]) // 2, fill=255)
    im.paste(Image.new("RGB", im.size, PRIMARY), (0, 0), m)
    return np.asarray(im).copy()


def done(a, credit):
    """The tick (the app's checkmark-circle glyph, cut from the credit banner, in success.solid, at lg) and the line."""
    im = Image.fromarray(hint(a, None, bar="off"))
    g = credit[1380:1428, 830:878].astype(float)
    k = np.clip((255.0 - g.mean(axis=2)) / (255.0 - np.array([69, 93, 33]).mean()), 0, 1)
    icon = Image.fromarray(np.uint8(k * 255)).resize((64, 64), Image.LANCZOS)
    f = font()
    text = "Photo taken — welcome, Student S0001"
    b = f.getbbox(text)
    gap = 16
    w = 64 + gap + (b[2] - b[0])
    x = HINT_C - w / 2
    top = f.getbbox("Look")[1]
    cap_mid = HINT_TOP + 14
    im.paste(Image.new("RGB", (64, 64), tuple(int(c) for c in SUCCESS)), (int(round(x)), int(round(cap_mid - 32))), icon)
    ImageDraw.Draw(im).text((x + 64 + gap - b[0], HINT_TOP - top), text, font=f, fill=INK)
    return np.asarray(im).copy()


def chip_on(p):
    """The proctor chip from its warning state (amber ring and tint, amber dot) to success: the chip neutral 100
    edge to edge, the dot status.success.solid."""
    a = p.copy().astype(float)
    x0, y0, x1, y1 = 1060, 4, 1190, 92
    sub = a[y0:y1, x0:x1]
    warm = (sub[..., 0] - sub[..., 2] > 3) & (sub.mean(axis=2) > 150)
    cov = np.clip((255.0 - sub[..., 2]) / 17.0, 0, 1)
    neutral = np.array([0xF0, 0xF1, 0xF5], float)
    sub[warm] = (255.0 - cov[warm][:, None] * (255.0 - neutral))
    # the dot: amber -> green by its coverage over the white ring around it
    dot = (sub[..., 0] - sub[..., 2] > 60)
    amber = np.array([0xE4, 0x85, 0x3B], float)
    c = np.clip((255.0 - sub[..., 2]) / (255.0 - amber[2]), 0, 1)
    sub[dot] = 255.0 - c[dot][:, None] * (255.0 - SUCCESS)
    a[y0:y1, x0:x1] = sub
    return np.clip(np.round(a), 0, 255).astype(np.uint8)


def atlas(shots):
    """clock-digits.png: row = place (H, M, M, S, S), column = digit; empty where no screenshot has it there."""
    h = CLOCK_Y[1] - CLOCK_Y[0]
    out = np.full((h * 5, CELL_W * 10, 3), 255, np.uint8)
    have = set()
    for name, s in CLOCKS.items():
        p = shots / name
        if not p.exists():
            continue
        a = np.asarray(Image.open(p).convert("RGB"))
        for row, ((cx0, cx1), i) in enumerate(zip(CELLS, PLACES)):
            dg = int(s[i])
            if (row, dg) in have:
                continue
            cell = a[CLOCK_Y[0]:CLOCK_Y[1], cx0:cx1]
            out[row * h:(row + 1) * h, dg * CELL_W:dg * CELL_W + (cx1 - cx0)] = cell
            have.add((row, dg))
    missing = [(r, d) for r in range(1, 5) for d in range(10 if r in (2, 4) else 6) if (r, d) not in have]
    return out, missing


def main():
    shots, src = Path(sys.argv[1]), Path(sys.argv[2])
    face = np.asarray(Image.open(src / "face-check.png").convert("RGB")).copy()
    credit = np.asarray(Image.open(shots / "h-credit.png").convert("RGB")).copy()
    g = green_ring(face)
    out = {
        "face-hold.png": hint(g, "Hold still…"),
        "face-blink.png": bar_full(hint(g, "Now blink slowly, once")),
        "face-photo.png": hint(g, "Taking your photo…", bar="off"),
        "face-done.png": done(g, credit),
    }
    out["face-hold-full.png"] = bar_full(out["face-hold.png"])
    out["p3-on.png"] = chip_on(np.asarray(Image.open(src / "p3-01-pagebar.png").convert("RGB")))
    at, missing = atlas(shots)
    out["clock-digits.png"] = at
    for k, v in out.items():
        Image.fromarray(v).save(src / k)
        print("wrote", k)
    if missing:
        print("clock digits missing (place, digit):", missing)


if __name__ == "__main__":
    main()
