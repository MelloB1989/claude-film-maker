"""Designed fallback for h-fatal (the 'Please raise your hand' cover cannot be staged on the bench): redraws the card of the
h-reconnect bench shot with the app's exact words (src/features/exam/write-screen.tsx:414-415). python make_fatal.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
HERE = Path(__file__).resolve().parent
im = Image.open(HERE / "assets/shots/h-paused.png").convert("RGB")
d = ImageDraw.Draw(im)
x0, y0, x1, y1 = 760, 510, 1800, 1089
d.rounded_rectangle((x0, y0, x1, y1), 36, fill=(255, 255, 255))
bold = ImageFont.truetype(str(next((HERE / "fonts").glob("HankenGrotesk*[Bb]old*.ttf"), next((HERE / "fonts").glob("*.ttf")))), 60)
reg = ImageFont.truetype(str(next((HERE / "fonts").glob("HankenGrotesk*[Rr]egular*.ttf"), next((HERE / "fonts").glob("*.ttf")))), 34)
cx = (x0 + x1) // 2
d.ellipse((cx - 72, 590, cx + 72, 734), fill=(255, 241, 232))
d.rounded_rectangle((cx - 8, 622, cx + 8, 686), 8, fill=(150, 70, 20)); d.ellipse((cx - 9, 703, cx + 9, 721), fill=(150, 70, 20))
def center(y, text, font, fill):
    w = d.textlength(text, font=font); d.text((cx - w / 2, y), text, font=font, fill=fill)
center(770, "Please raise your hand", bold, (17, 24, 39))
for i, line in enumerate(["We couldn’t save your last stroke. Call your invigilator", "now. Everything you wrote before it is safe on this tablet."]):
    center(870 + i * 50, line, reg, (75, 85, 99))
im.save(HERE / "assets/shots/h-fatal.png")
