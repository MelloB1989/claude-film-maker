"""The film's screenshots from the app's raw ones (a test rig's: 2560x1600, a red "TEST RIG" badge at the top centre).

    python3 films/slate-student-explainer/prepare_shots.py <raw shots dir>     (Pillow)

Writes assets/shots/<name>.png for each shot the film uses: the badge painted out row by row in the bar's own colour
just right of it (on the writing screens also the timer it half hides, down to the bar's edge), and on the face check
the rig's "test face" oval replaced by a simple drawing of the front camera looking at a face.
"""
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

FILM = Path(__file__).resolve().parent
SHOTS = ["01-signin-empty", "02-signin-filled", "03-face-check", "04-lobby", "05-writing-empty", "06-writing-handwriting",
         "07-pen-ink-flyout", "08-eraser", "09-undo-redo", "10-shapes-flyout", "12-select-tool", "13-text-tool",
         "15-ruler-on-page", "16-calculator", "17-question-paper", "19-question-picker", "20-add-page",
         "21-strike-dialog", "22-struck-page", "23-flag", "26-review", "27-submit-confirm", "28-receipt",
         "28b-feedback-filled", "28c-receipt-after-feedback", "29a-handback-confirm"]
BADGE_X0, BADGE_X1, BADGE_DEPTH = 1037, 1527, 58
EXAM_BAR = re.compile(r"^(0[5-9]|1[0-9]|2[0-5])")  # the writing screens: their top bar has the timer
EXAM_BAR_X0, EXAM_BAR_DEPTH = 1048, 100
BRAND, WASH, INK = (44, 46, 135), (231, 236, 255), (39, 44, 68)


def clean(im: Image.Image, name: str) -> Image.Image:
    im = im.convert("RGB")
    px = im.load()
    rects = [(BADGE_X0 - 4, 0, BADGE_X1 + 15, BADGE_DEPTH)]
    if EXAM_BAR.match(name):
        rects.append((EXAM_BAR_X0, 0, BADGE_X1 + 15, EXAM_BAR_DEPTH))
    d = ImageDraw.Draw(im)
    for x0, y0, x1, y1 in rects:
        for y in range(y0, y1):
            d.line([(x0, y), (x1, y)], fill=px[BADGE_X1 + 15, y])
    if name.startswith("03-"):
        d.rectangle((440, 470, 1040, 1260), fill=px[420, 860])
        cx, cy = 740, 860
        d.ellipse((cx - 250, cy - 330, cx + 250, cy + 330), fill=WASH, outline=BRAND, width=14)
        d.ellipse((cx - 95, cy - 165, cx + 95, cy + 25), fill=BRAND)
        d.pieslice((cx - 170, cy + 70, cx + 170, cy + 310), 180, 360, fill=BRAND)
        d.ellipse((cx - 26, 474, cx + 26, 526), fill=INK)
    return im


raw = Path(sys.argv[1])
out = FILM / "assets/shots"
out.mkdir(parents=True, exist_ok=True)
for name in SHOTS:
    clean(Image.open(raw / f"{name}.png"), name).save(out / f"{name}.png", optimize=True)
    print(name)
