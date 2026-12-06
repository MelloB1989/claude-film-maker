"""Build the pilot's shots from plan.py, one packed .blend each (Blender frame numbers are film frames), ready to render
here (`blender -b <shot>.blend -a`) or on the farm.
  blender -b -P blender/pilot2/shots.py -- --src <screens> --out <dir> [--only s01-open,...] [--test FRAME] [--samples N]
--test renders that film frame of each shot to <out>/test/<shot>-<frame>.png instead of saving the .blend."""
import argparse
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import plan as P  # noqa: E402
from stage import Stage, place  # noqa: E402

R = 0.0044
TEACH_POSE = dict(inplane=(0.88, 0.40), elev=50.0, roll=210.0)


def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * u * (u * (6 * u - 15) + 10)


def sample(track, t):
    if t <= track[0][0]:
        return track[0][1:]
    for (ta, *a), (tb, *b) in zip(track, track[1:]):
        if ta <= t <= tb:
            u = ease((t - ta) / (tb - ta)) if tb > ta else 1.0
            return tuple(x + (y - x) * u for x, y in zip(a, b))
    return track[-1][1:]


def held_at(st, x, y, h, inplane, elev, roll):
    tip0 = st.px(x, y, lift=0.0)
    right = (st.px(x + 100, y) - st.px(x, y)).normalized()
    down = (st.px(x, y + 100) - st.px(x, y)).normalized()
    v = (right * inplane[0] + down * inplane[1]).normalized()
    e = math.radians(elev)
    place(st.pen, tip0 + Vector((0, 0, h)), v * math.cos(e) + Vector((0, 0, 1)) * math.sin(e), roll)


def lying(st, tip_xy, heading_deg):
    a = math.radians(heading_deg)
    place(st.pen, (tip_xy[0], tip_xy[1], R * 0.88), (math.cos(a), math.sin(a), 0.0), -90.0)


def key_pen(st, f):
    ob = st.pen
    ob.rotation_mode = "QUATERNION"
    ob.keyframe_insert("location", frame=f)
    ob.keyframe_insert("rotation_quaternion", frame=f)


def key_cam(cam, f):
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)


def aim(cam, loc, target):
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def linear(ob):
    ad = ob.animation_data
    if ad and ad.action:
        for fc in getattr(ad.action, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"


def build(shot, src, samples=None):
    kind, f0, f1 = shot["kind"], shot["f0"], shot["f1"]
    kw = {"open": dict(tablet_at=(-0.04, 0.05), tablet_rot=18.0), "end": dict(tablet_at=(0.13, 0.03), tablet_rot=-5.0)}.get(kind, {})
    st = Stage(Path(src) / shot["screen"], samples=samples or P.SAMPLES[kind], **kw)
    sc = st.scene
    sc.frame_start, sc.frame_end = f0, f1 - 1
    fps = P.FPS
    if kind == "open":
        # the UI upright to the lens, so the screen reads; the stylus lies along the tablet's front edge
        lying(st, (-0.095, -0.090), 18)
        for ob in bpy.data.objects:
            if ob.name.startswith("card"):
                ob.location.x += 0.6
        tgt = Vector((-0.045, 0.025, 0.0))
        c0 = Vector((0.13, -0.50, 0.40))
        # shifted so the tablet sits low and right, under the title
        cam = st.camera(c0, tgt, 60, 4.0, st.px(1280, 800), shift=(-0.07, 0.07))
        # a slow 4 cm slide left to right: the sun's glint travels along the aluminium edge
        for f, dx in ((f0, 0.0), (f1 - 1, 0.04)):
            aim(cam, c0 + Vector((dx, 0, 0)), tgt + Vector((dx * 0.5, 0, 0)))
            key_cam(cam, f)
        _smooth(cam)
    elif kind == "end":
        lying(st, (0.29, -0.16), 97)
        for ob in bpy.data.objects:
            if ob.name.startswith("card"):
                ob.location.x += 0.12
                ob.location.y -= 0.60
        cam = st.camera((0.0, -0.02, 0.86), (0.0, 0.0, 0.0), 50, 5.6, st.px(1280, 800))
        for f, z in ((f0, 0.86), (f1 - 1, 0.86 * 1.03)):
            aim(cam, Vector((0.0, -0.02 * z / 0.86, z)), Vector((0, 0, 0)))
            key_cam(cam, f)
        _smooth(cam)
    elif kind == "macro":
        x, y = 2490, 104
        cam0 = st.px(x, y) + Vector((-0.035, -0.065, 0.068))
        tgt = st.px(x, y) + Vector((-0.010, 0.004, 0.0))
        # focus on the button's label, the nib a touch soft
        cam = st.camera(cam0, tgt, 100, 11.0, st.px(2360, 96))
        d = (st.px(x, y) - cam0).normalized()
        touch = 25.9
        for f in range(f0, f1):
            t = f / fps
            h = 0.008 * (1 - ease((t - (touch - 0.9)) / 0.9))
            held_at(st, x, y, h, (0.62, 0.78), 56, 200)
            key_pen(st, f)
            u = (f - f0) / max(1, f1 - 1 - f0)
            cam.location = cam0 + d * 0.001 * ease(u)
            cam.keyframe_insert("location", frame=f)
        cam.data.dof.focus_distance = (st.px(2360, 96) - cam0).length
    else:
        c = st.px(1280, 800)
        D = 0.162 * 1.08 * 16 / 9 * 85 / 36
        st.camera(c + Vector((0.0, -0.030, D)), c, 85, 8.0, c)
        tr = P.track()
        for f in range(f0, f1):
            x, y, h = sample(tr, f / fps)
            held_at(st, x, y, h, **TEACH_POSE)
            key_pen(st, f)
    linear(st.pen)
    return st


def _smooth(cam):
    ad = cam.animation_data
    for fc in getattr(ad.action, "fcurves", []):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--test", type=int, default=None)
    ap.add_argument("--samples", type=int, default=None)
    ap.add_argument("--percent", type=int, default=100)
    a = ap.parse_args(argv)
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    shots = P.plan()["shots"]
    if a.only:
        want = a.only.split(",")
        shots = [s for s in shots if s["id"] in want]
    for s in shots:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        st = build(s, a.src, a.samples)
        sc = st.scene
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_depth = "8"
        sc.render.resolution_percentage = a.percent
        if a.test is not None:
            f = min(max(a.test, s["f0"]), s["f1"] - 1)
            sc.frame_set(f)
            (out / "test").mkdir(exist_ok=True)
            sc.render.filepath = str(out / "test" / f"{s['id']}-{f:04d}.png")
            bpy.ops.render.render(write_still=True)
        else:
            sc.render.filepath = str(out / "plates" / s["id"] / "####")
            (out / "blend").mkdir(exist_ok=True)
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_as_mainfile(filepath=str(out / "blend" / f"{s['id']}.blend"), compress=True)
        print("built", s["id"], s["f0"], s["f1"])


main()
