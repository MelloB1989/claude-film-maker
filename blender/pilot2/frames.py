"""The pilot's four style frames, text-free (type.py sets the type):
  hero   the tablet on the desk in the morning sun, 65 mm f/2.2 from the student's left shoulder height
  teach  locked off, square to the glass (2 deg), 85 mm f/8: the stylus holds Q2's page 2 (Review: hold a page to lift it)
  macro  100 mm f/4, 10 cm from the nib as it meets the glass on Submit exam
  end    top-down 50 mm, the receipt on the right third, the desk's sun bars as the ground for the type
  blender -b -P blender/pilot2/frames.py -- --src <screens> --out <dir> [--samples 256] [--only hero,teach,macro,end] [--preview]
"""
import argparse
import math
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from stage import Stage, place  # noqa: E402

R = 0.0044


def held(st, tip_px, inplane, elev, roll=30.0):
    """The stylus held with its nib on the glass at screen pixel tip_px, leaning back along `inplane` (screen-space x right,
    y down) at `elev` degrees above the glass."""
    tip = st.px(*tip_px, lift=0.0)
    right = (st.px(tip_px[0] + 100, tip_px[1]) - st.px(*tip_px)).normalized()
    down = (st.px(tip_px[0], tip_px[1] + 100) - st.px(*tip_px)).normalized()
    v = (right * inplane[0] + down * inplane[1]).normalized()
    e = math.radians(elev)
    place(st.pen, tip, v * math.cos(e) + Vector((0, 0, 1)) * math.sin(e), roll)
    return tip


def lying(st, tip_xy, heading_deg):
    a = math.radians(heading_deg)
    place(st.pen, (tip_xy[0], tip_xy[1], R * 0.88), (math.cos(a), math.sin(a), 0.0), -90.0)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--samples", type=int, default=256)
    ap.add_argument("--only", default="hero,teach,macro,end")
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args(argv)
    src, out = Path(a.src), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for shot in a.only.split(","):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        screen = {"hero": "review-flagged.png", "teach": "f-review-drag.png", "macro": "review-flagged.png", "end": "receipt-code.png"}[shot]
        kw = {"hero": dict(tablet_at=(-0.04, 0.05), tablet_rot=-22.0), "end": dict(tablet_at=(0.13, 0.03), tablet_rot=-5.0)}.get(shot, {})
        if os.environ.get("WO"):
            kw["window_offset"] = tuple(float(x) for x in os.environ["WO"].split(","))
        st = Stage(src / screen, samples=a.samples, **kw)
        if shot == "hero":
            lying(st, (-0.115, -0.085), -22)
            for ob in bpy.data.objects:
                if ob.name.startswith("card"):
                    ob.location.x += 0.6
            st.camera((0.36, -0.53, 0.42), (-0.06, 0.02, 0.0), 65, 2.8, st.px(1700, 1200))
        elif shot == "teach":
            held(st, (700, 1330), (0.88, 0.40), 50, roll=210)
            c = st.px(1090, 1170)
            st.camera(c + Vector((0.0, -0.017, 0.50)), c, 85, 8.0, c)
        elif shot == "macro":
            tip = held(st, (2490, 104), (0.62, 0.78), 56, roll=200)
            cam = tip + Vector((-0.040, -0.080, 0.050))
            st.camera(cam, tip + Vector((-0.010, 0.004, 0.0)), 100, 5.6, st.px(2420, 96))
        elif shot == "end":
            lying(st, (0.29, -0.16), 97)
            for ob in bpy.data.objects:
                if ob.name.startswith("card"):
                    ob.location.x += 0.12
                    ob.location.y -= 0.60
            st.camera((0.0, -0.02, 0.86), (0.0, 0.0, 0.0), 50, 5.6, st.px(1280, 800))
        if a.preview:
            st.scene.render.resolution_percentage = 50
        st.render(out / f"{shot}.png")
        print("rendered", shot)


main()
