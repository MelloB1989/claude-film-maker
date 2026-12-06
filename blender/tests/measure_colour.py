"""Measure how exactly the tablet renders its screen (run under Blender, not pytest):

  blender -b -P blender/tests/measure_colour.py -- [--spp 32] [--orbit 0] [--out /tmp/measure.png]

Makes a 2560x1600 test image (a 16-step grey ramp, white, the light-studio palette, a few UI colours), puts it on the tablet,
renders a front view at 1920x1080 through the Standard view transform and prints, per patch, the colour wanted, the 8-bit
colour rendered (mean of 16x16 px at its middle) and the difference; then the ground's colour (wanted #F5F5F7) away from
the device. Exit 1 when a patch is more than TOL levels off, or the ground is off by more than 1 level or on more than 0.5 % of its pixels.
"""
import argparse
import json
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402

from lib import device, export, screenrig, setup  # noqa: E402

TOL = 1.0
PATCHES = [(round(i * 255 / 15),) * 3 for i in range(16)] + [
    (255, 255, 255), (0xF5, 0xF5, 0xF7), (0x1D, 0x1D, 0x1F), (0x6E, 0x6E, 0x73), (0xE7, 0xEC, 0xFF), (0x1E, 0x02, 0x7F),
    (0, 0, 0), (0xD2, 0xD5, 0xE0)]


def make_image(path: Path):
    img = np.full((1600, 2560, 4), 255, np.uint8)
    pos = []
    for k, c in enumerate(PATCHES):
        r, cc = divmod(k, 6)
        x0, y0 = 100 + cc * 400, 100 + r * 380
        img[y0:y0 + 300, x0:x0 + 300, :3] = c
        pos.append((x0 + 150, y0 + 150, c))
    export.write_png(path, img)
    return pos


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--spp", type=int, default=32)
    ap.add_argument("--orbit", type=float, default=0.0)
    ap.add_argument("--out", default=str(Path(tempfile.gettempdir()) / "measure.png"))
    a = ap.parse_args(argv)
    tmp = Path(tempfile.mkdtemp())
    pos = make_image(tmp / "patches.png")
    res = (1920, 1080)
    sc = setup.new_scene(res, fps=30, samples=a.spp, motion_blur=0)

    class Ctx:
        scene = sc

    path = [{"f": 1, "zoom": 1.0, "focus": (1280, 800), "card": None, "orbit": a.orbit, "tilt": 0}]
    p = screenrig.build_scene(Ctx, path, 1, 2, layer=str(tmp / "patches.png"))
    sc.frame_set(1)
    sc.render.filepath = a.out
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_depth = "8"
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(a.out)
    im.colorspace_settings.name = "Non-Color"  # the file's own numbers
    w, h = im.size
    img = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(img)
    img = np.round(img.reshape(h, w, 4)[::-1] * 255.0)  # top row first
    bad = 0
    for x, y, c in pos:
        co = world_to_camera_view(sc, sc.camera, p["device"].px_to_world(x, y))
        px, py = int(co.x * res[0]), int((1 - co.y) * res[1])
        m = img[py - 8:py + 8, px - 8:px + 8, :3].reshape(-1, 3).astype(float).mean(0)
        d = m - np.array(c)
        bad += abs(d).max() > TOL
        print(f"patch want {tuple(int(v) for v in c)} got {tuple(float(v) for v in np.round(m, 1))} diff {tuple(float(v) for v in np.round(d, 1))}")
    for name, box in (("top-left", (10, 60, 10, 60)), ("top-right", (10, 60, res[0] - 60, res[0] - 10)),
                      ("bottom-left", (res[1] - 60, res[1] - 10, 10, 60)), ("bottom-right", (res[1] - 60, res[1] - 10, res[0] - 60, res[0] - 10))):
        g = img[box[0]:box[1], box[2]:box[3], :3].reshape(-1, 3).astype(float)
        off = (g != np.array([0xF5, 0xF5, 0xF7])).any(axis=1)
        ok = off.mean() < 0.005 and abs(g - np.array([0xF5, 0xF5, 0xF7])).max() <= 1  # the denoiser may move a pixel by 1
        print(f"ground {name}: min {g.min(0)} max {g.max(0)} {100 * off.mean():.2f}% of pixels not #F5F5F7, ok: {ok}")
        bad += not ok
    print("RESULT", "FAIL" if bad else "OK", f"({bad} out of tolerance)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []))
