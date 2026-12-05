"""Writes a clearly marked placeholder (2560x1600) into assets/shots/ for every screen in data/placeholders.json that has
no real screenshot yet. A real shot is dropped in under the same name (see README.md: `swap_shots.sh`); the wireframe
boxes are the controls the storyboard points at, at the coordinates film.ts reads from the same json."""
import json, os
from PIL import Image, ImageDraw, ImageFont

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, 'assets', 'shots')
os.makedirs(out, exist_ok=True)
W, H = 2560, 1600

def font(px):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', os.path.join(here, 'fonts', 'HankenGrotesk-700.ttf')):
        if os.path.exists(p):
            return ImageFont.truetype(p, px)
    return ImageFont.load_default()

def wrap(d, text, f, width):
    words, line, lines = text.split(), '', []
    for w in words:
        t = (line + ' ' + w).strip()
        if d.textlength(t, font=f) > width and line:
            lines.append(line); line = w
        else:
            line = t
    return lines + [line]

for s in json.load(open(os.path.join(here, 'data', 'placeholders.json'))):
    if s.get('real'):
        continue  # a shot kept from before (listed so film.ts can read its control boxes)
    path = os.path.join(out, s['file'] + '.png')
    if os.path.exists(path) and not os.path.exists(path + '.placeholder'):
        continue  # a real shot is there: keep it
    im = Image.new('RGB', (W, H), '#eceff7')
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 90], fill='#dfe3f0')
    for step in range(0, W, 160):
        d.line([step, 90, step, H], fill='#e3e7f2', width=2)
    for c in s.get('controls', []):
        x, y, w, h = c['at'][0], c['at'][1], c['w'], c['h']
        d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], 18, outline='#8a93b8', width=5, fill='#f8f9fd')
        f = font(34)
        d.text((x, y), c['name'], font=f, fill='#4d526b', anchor='mm')
    d.rounded_rectangle([300, 420, W - 300, 1250], 40, fill=(30, 2, 127, 255))
    d.text((W / 2, 520), 'PLACEHOLDER: the real screen is shot on a bench tablet', font=font(60), fill='#ffd24a', anchor='mm')
    d.text((W / 2, 640), s['title'], font=font(110), fill='white', anchor='mm')
    y = 770
    for ln in wrap(d, s['state'], font(50), W - 700):
        d.text((W / 2, y), ln, font=font(50), fill='#e7ecff', anchor='mm'); y += 70
    d.text((W / 2, 1180), s['file'] + '.png', font=font(54), fill='#ffd24a', anchor='mm')
    im.save(path)
    open(path + '.placeholder', 'w').close()
    print('placeholder', s['file'])
