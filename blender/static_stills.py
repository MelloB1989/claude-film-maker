"""The static tablet rig: render the light-studio tablet ONCE as stills (no per-frame Blender, no camera move).

  blender -b -P blender/static_stills.py -- --out <dir> [--screen-w 1480] [--samples 256] [--beauty-screen <png>]

Writes, all 1920x1080 and in sRGB:
  hero.png        the tablet straight on (0 degrees, still), its screen black, on the flat #F5F5F7 ground with the soft contact shadow
  hero_hole.png   the same with the screen opening cut out (transparent, rounded corners, anti-aliased): lay it OVER the screen layer
  reflection.png  the glass's reflection over the screen as a white overlay (alpha = its strength), transparent elsewhere
  beauty.png      one calm 3/4 view, tablet to the right of frame, the left kept clear for the title and end cards
  rig.json        the screen rectangle in frame px (x, y, w, h, corner radius) and the frame size
docs/STATIC-COMP.md has the composite (blender/static_comp.py).
"""
import argparse
import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402

from lib import device, screenrig, setup, studio  # noqa: E402

W, H = 1920, 1080


def args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--screen-w", type=float, default=1480.0, help="the screen's width in frame px (the body must fit the 1080 px height)")
    ap.add_argument("--samples", type=int, default=256)
    ap.add_argument("--beauty-screen", help="a 2560x1600 png for the beauty still's screen (default black)")
    ap.add_argument("--beauty-focus", type=float, nargs=2, default=(760.0, 800.0), help="screen px at the middle of the beauty frame")
    ap.add_argument("--beauty-zoom", type=float, default=0.95)
    ap.add_argument("--beauty-orbit", type=float, default=22.0)
    ap.add_argument("--beauty-tilt", type=float, default=4.0)
    return ap.parse_args(argv)


def place(cam, dev, focus_px, zoom, orbit, tilt):
    from mathutils import Matrix

    pose = screenrig.camera_pose(dev.px_to_world(*focus_px), zoom, dev.spec.body_size[0], orbit, tilt)
    m = Matrix([list(map(float, pose["rotation"][r])) + [float(pose["location"][r])] for r in range(3)] + [[0, 0, 0, 1]])
    cam.matrix_world = m
    cam.data.lens = pose["lens"]
    bpy.context.view_layer.update()


def screen_rect(scene, cam, dev):
    sw, sh = dev.spec.screen_px
    pts = []
    for px, py in ((0, 0), (sw, 0), (sw, sh), (0, sh)):
        v = world_to_camera_view(scene, cam, dev.px_to_world(px, py, lift=0.0))
        pts.append((v.x * W, (1 - v.y) * H))
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def save_rgba(path, arr):
    """arr: float (H, W, 4) top row first, display values 0..1."""
    img = bpy.data.images.new("o", W, H, alpha=True, float_buffer=False)
    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(np.flipud(arr).astype(np.float32).ravel())
    img.filepath_raw = str(path)
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def load_rgb(path):
    img = bpy.data.images.load(str(path))
    img.colorspace_settings.name = "sRGB"
    a = np.array(img.pixels[:], dtype=np.float32).reshape(img.size[1], img.size[0], 4)
    bpy.data.images.remove(img)
    return np.flipud(a)


def render(scene, path):
    scene.render.filepath = str(path)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_depth = "8"
    bpy.ops.render.render(write_still=True)


def main():
    a = args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    scene = setup.new_scene((W, H), fps=30, samples=a.samples, motion_blur=0, view="Standard")
    screenrig.look(scene)
    scene.render.use_motion_blur = False
    scene.cycles.filter_width = 1.0
    spec = device.Spec()
    z = screenrig.device_height(spec)
    studio.build(floor_z=0.0, target=(0.0, 0.0, z), shadow=0.55)
    dev = device.build(spec, lift=z)

    black = out / "_black.png"
    img = bpy.data.images.new("black", *spec.screen_px, alpha=False)
    img.pixels.foreach_set(np.tile(np.array([0, 0, 0, 1], np.float32), spec.screen_px[0] * spec.screen_px[1]))
    img.filepath_raw, img.file_format = str(black), "PNG"
    img.save()
    device.show(dev, black)

    cam_data = bpy.data.cameras.new("cam")
    cam_data.sensor_fit, cam_data.sensor_width = "HORIZONTAL", screenrig.SENSOR
    cam_data.clip_start, cam_data.clip_end = 0.02, 40.0
    cam_data.dof.use_dof = False
    cam = bpy.data.objects.new("camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    # hero: straight on, the screen width a.screen_w px; the zoom that does it (the body spans FRAME_SHARE x zoom of the width)
    body_w = spec.body_size[0]
    zoom = a.screen_w * body_w / spec.screen_size[0] / W / screenrig.FRAME_SHARE
    centre = (spec.screen_px[0] / 2, spec.screen_px[1] / 2)
    place(cam, dev, centre, zoom, 0.0, 0.0)
    x, y, w, h = screen_rect(scene, cam, dev)
    print(f"screen rectangle {x:.2f},{y:.2f} {w:.2f}x{h:.2f} (zoom {zoom:.4f}); body {w * body_w / spec.screen_size[0]:.0f} px wide")
    render(scene, out / "hero.png")
    hero = load_rgb(out / "hero.png")

    # the opening in the hero, on whole pixels, as a rounded rectangle with a 1 px anti-aliased edge
    rx, ry, rw, rh = round(x), round(y), round(w), round(h)
    r = spec.screen_corner / spec.screen_size[0] * rw
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) + 0.5
    qx, qy = np.abs(xx - (rx + rw / 2)) - (rw / 2 - r), np.abs(yy - (ry + rh / 2)) - (rh / 2 - r)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r  # signed distance, < 0 inside
    inside = np.clip(0.5 - d, 0, 1)
    hole = hero.copy()
    hole[..., 3] = 1 - inside
    save_rgba(out / "hero_hole.png", hole)
    refl = np.zeros_like(hero)
    refl[..., :3] = 1.0
    refl[..., 3] = np.clip(hero[..., :3].mean(axis=2), 0, 1) * inside   # black glass: what is there is the reflection
    save_rgba(out / "reflection.png", refl)
    print(f"reflection: mean alpha in the screen {refl[..., 3][inside > 0.5].mean():.4f}, max {refl[..., 3].max():.3f}")

    # beauty: 3/4, tablet to the right, the left clear
    if a.beauty_screen:
        device.show(dev, a.beauty_screen)
    place(cam, dev, a.beauty_focus, a.beauty_zoom, a.beauty_orbit, a.beauty_tilt)
    render(scene, out / "beauty.png")

    black.unlink()
    (out / "rig.json").write_text(json.dumps({"frame": [W, H], "screen": {"x": rx, "y": ry, "w": rw, "h": rh, "radius": round(r, 2)},
                                              "exact_rect": [x, y, w, h], "layer_px": list(spec.screen_px)}, indent=1))
    print("done", out)


main()
