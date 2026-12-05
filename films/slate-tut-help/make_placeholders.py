"""Draws a clearly marked placeholder (2560x1600) for each shot in data/placeholders.json that has no real shot yet:
assets/shots/PH-<key>.png. A real shot dropped in as assets/shots/<key>.png wins (swap_shots.py records which).
    python make_placeholders.py          (needs Pillow)"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
data = json.loads((HERE / "data/placeholders.json").read_text())
out = HERE / "assets/shots"
out.mkdir(parents=True, exist_ok=True)
font_path = next((f for f in (HERE / "fonts").glob("HankenGrotesk-700.ttf")), None)
F = lambda s: ImageFont.truetype(str(font_path), s) if font_path else ImageFont.load_default()
W, H = 2560, 1600
for key, p in data["shots"].items():
    im = Image.new("RGB", (W, H), "#fff4d6")
    d = ImageDraw.Draw(im)
    for x in range(-H, W, 70):  # hazard hatching
        d.line([(x, H), (x + H, 0)], fill="#ffe3a0", width=18)
    d.rectangle([60, 60, W - 60, H - 60], fill="#fffaf0", outline="#e08a00", width=10)
    d.text((140, 130), "PLACEHOLDER: SCREEN NOT SHOT YET", font=F(96), fill="#b45f00")
    d.text((140, 280), f"{key}.png  -  {p['title']}", font=F(72), fill="#121529")
    words, line, y = p["state"].split(), "", 420
    for w in words:
        if d.textlength(line + " " + w, font=F(52)) > W - 340:
            d.text((140, y), line, font=F(52), fill="#4d526b"); y += 74; line = w
        else:
            line = (line + " " + w).strip()
    d.text((140, y), line, font=F(52), fill="#4d526b")
    d.text((140, y + 110), "Landscape 2560x1600. Drop the real shot into shots-1206/ with this name.", font=F(44), fill="#8b8e9c")
    for name, (x, yy, w, h) in p["boxes"].items():
        d.rounded_rectangle([x, yy, x + w, yy + h], radius=24, outline="#1e027f", width=8)
        d.text((x + 16, yy + 10), name, font=F(40), fill="#1e027f")
    im.save(out / f"PH-{key}.png")
    print("PH-" + key)
