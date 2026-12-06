"""The derived screens slate-tut-writing's v2 needs, cut from the real screenshots (PIL; no bpy):
  python3 blender/pilot2/films/slate-tut-writing-screens.py <screenshots dir> <src dir>
Writes into <src>:
  w2-06-noloops.png  w2-06 before "loop all the little lines" was written: the line's box filled from the ruled page's
                     own column at x=1500 (the page is the same at every x there)
  w2-07-noline.png   w2-07 before the held line: its lower, straightened line filled the same way (the freehand line
                     above it stays)
  w2-07-nolines.png  w2-07 with both lines filled: the freehand line's "clean", to cut it out by difference
  clock-digits.png   the exam clock's digits by place (films/slate-integrity-screens.py's atlas), with p3-10 and p3-13's
                     own timers added (1:29:00, 1:28:56): the page-arrow shots' clock runs from those
The page-arrow beat's first screen is p3-01 with p3-10's top bar and tool rail (the film's SCREENS "p3-01-same"), so the
three page-bar screens read as one session: the clock (set from the atlas) runs on across the two cuts."""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location("integ", Path(__file__).resolve().parent / "slate-integrity-screens.py")
integ = importlib.util.module_from_spec(spec)
spec.loader.exec_module(integ)
integ.CLOCKS.update({"p3-10-q2-page2.png": "1:29:00", "p3-13-next-question.png": "1:28:56"})


LOOPS = (280, 1040, 1230, 1175)  # "loop all the little lines" on w2-06
HELD = (280, 1462, 1270, 1492)  # the straightened line on w2-07
FREE = (280, 1352, 1270, 1398)  # the freehand line above it
COL = 1500


def filled(img, box):
    a = np.asarray(img.convert("RGB")).copy()
    x0, y0, x1, y1 = box
    a[y0:y1, x0:x1] = a[y0:y1, COL:COL + 1]
    return Image.fromarray(a)


def main():
    shots, src = Path(sys.argv[1]), Path(sys.argv[2])
    filled(Image.open(shots / "w2-06-smooth-closeup.png"), LOOPS).save(src / "w2-06-noloops.png")
    filled(Image.open(shots / "w2-07-straighten.png"), HELD).save(src / "w2-07-noline.png")
    filled(filled(Image.open(shots / "w2-07-straighten.png"), HELD), FREE).save(src / "w2-07-nolines.png")
    print("wrote w2-06-noloops.png, w2-07-noline.png, w2-07-nolines.png")
    at, missing = integ.atlas(shots)
    Image.fromarray(at).save(src / "clock-digits.png")
    print("wrote clock-digits.png; missing (place, digit):", missing)


if __name__ == "__main__":
    main()
