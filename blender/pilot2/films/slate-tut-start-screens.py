"""The derived screens slate-tut-start's v2 animation needs, cut from the real screenshots (PIL; no bpy):
  python3 blender/pilot2/films/slate-tut-start-screens.py <screenshots dir> <src dir>
Writes into <src>:
  signin-empty.png   s1-01 with the roll field's placeholder ("e.g. HT-1001") gone: the field's own white
  signin-typed.png   s1-01 with the field as s1-02 shows it once "S0001" is typed (s1-02's card sits 97 px higher: its
                     notice pushes the card up; the field's inside is the same pixels)
The face check's states (face-hold, face-hold-full, face-blink, face-photo, face-done) come from
films/slate-integrity-screens.py run on the same <src>, whose face-check.png is the cleaned 1 Dec face check."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

FIELD = (1477, 756, 2367, 848)  # the roll field's inside on s1-01 (its 2 px border left as it is)
DY = 97  # s1-02's card is this much higher


def main():
    shots, src = Path(sys.argv[1]), Path(sys.argv[2])
    a = np.asarray(Image.open(shots / "s1-01-signin.png").convert("RGB")).copy()
    b = np.asarray(Image.open(shots / "s1-02-signin-countdown.png").convert("RGB"))
    x0, y0, x1, y1 = FIELD
    empty = a.copy()
    empty[y0:y1, x0:x1] = 255
    typed = a.copy()
    typed[y0:y1, x0:x1] = b[y0 - DY:y1 - DY, x0:x1]
    for name, img in (("signin-empty.png", empty), ("signin-typed.png", typed)):
        Image.fromarray(img).save(src / name)
        print("wrote", name)


if __name__ == "__main__":
    main()
