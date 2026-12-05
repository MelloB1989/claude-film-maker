"""Paints out what the public must not see in the app's screens: the header band (the test student's name and roll number,
the institution's crest and the course line) of every screen that has the exam bar, and on the receipt the institution row
and the student row. Run on the raw 2560x1600 shots:  python paint_out.py <raw shots dir>  (writes assets/shots/<same name>)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
RECEIPT = {  # name -> (crest row box, student value box); the page's and the card's colour
    "28-receipt": ((380, 470, 900, 600), (560, 860, 1010, 925)),
    "28b-feedback-filled": ((380, 470, 900, 600), (560, 860, 1010, 925)),
    "28c-receipt-after-feedback": ((1030, 470, 1580, 600), (1230, 800, 1670, 880)),
    "29a-handback-confirm": ((1030, 470, 1580, 600), (1230, 800, 1670, 880)),
}
src = Path(sys.argv[1])
out = HERE / "assets/shots"
out.mkdir(parents=True, exist_ok=True)
for f in sorted(src.glob("*.png")):
    n = f.stem
    if not n[0].isdigit() or n.startswith("01") or n.startswith("02") or n.startswith("03") or n.startswith("04"):
        continue
    im = Image.open(f).convert("RGB")
    d = ImageDraw.Draw(im)
    if n in RECEIPT:
        crest, student = RECEIPT[n]
        d.rectangle(crest, fill=im.getpixel((crest[0] - 20, crest[1])))
        d.rectangle(student, fill=im.getpixel((student[0] - 20, student[1] + 5)))
    elif not n.startswith(("26", "27")):  # the screens with the exam bar
        d.rectangle((0, 0, 1530, 96), fill=im.getpixel((1535, 6)))
    im.save(out / f.name)
    print(n)
