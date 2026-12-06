"""Build a film's shots from its plan.json (plan.py), one packed .blend each (Blender frame numbers are film frames),
ready to render here (`blender -b <shot>.blend -a`) or on the farm.
  blender -b -P blender/pilot2/shots.py -- --plan plan.json --src <screens> --out <dir> [--only s01-open,...]
      [--test FRAME] [--samples N]
--test renders that film frame of each shot to <out>/test/<shot>-<frame>.png instead of saving the .blend.
Shot opts (the 6th SHOTS field), defaults are the pilot's:
  open   tablet_at, tablet_rot, pen [x, y, heading], cam [x, y, z], target [x, y, z], shift [x, y], slide (m)
  end    tablet_at, tablet_rot, pen [x, y, heading]
  macro  tip [x_px, y_px] (the button the nib taps), focus [x_px, y_px] (the sharp label), touch (s),
         aim [dx, dy] (m) the camera's target from the tip"""
import json
import argparse
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from plan import ease, sample, screen_at  # noqa: E402
from stage import Stage, place  # noqa: E402

R = 0.0044
TEACH_POSE = dict(inplane=(0.88, 0.40), elev=50.0, roll=210.0)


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


def build(P, shot, src, samples=None):
    kind, f0, f1, o = shot["kind"], shot["f0"], shot["f1"], shot.get("opts", {})
    kw = {"open": dict(tablet_at=(-0.04, 0.05), tablet_rot=18.0), "end": dict(tablet_at=(0.13, 0.03), tablet_rot=-5.0)}.get(kind, {})
    kw.update({k: o[k] for k in ("tablet_at", "tablet_rot") if k in o})
    st = Stage(Path(src) / shot["screen"], samples=samples or P["samples"][kind], **kw)
    sc = st.scene
    sc.frame_start, sc.frame_end = f0, f1 - 1
    fps = P["fps"]
    if kind == "open":
        # the UI upright to the lens, so the screen reads; the stylus lies along the tablet's front edge
        px, py, ph = o.get("pen", (-0.095, -0.090, 18))
        lying(st, (px, py), ph)
        for ob in bpy.data.objects:
            if ob.name.startswith("card"):
                ob.location.x += 0.6
        tgt = Vector(o.get("target", (-0.045, 0.025, 0.0)))
        c0 = Vector(o.get("cam", (0.13, -0.50, 0.40)))
        # shifted so the tablet sits low and right, under the title
        cam = st.camera(c0, tgt, 60, 4.0, st.px(1280, 800), shift=tuple(o.get("shift", (-0.07, 0.07))))
        # a slow 4 cm slide left to right: the sun's glint travels along the aluminium edge
        for f, dx in ((f0, 0.0), (f1 - 1, o.get("slide", 0.04))):
            aim(cam, c0 + Vector((dx, 0, 0)), tgt + Vector((dx * 0.5, 0, 0)))
            key_cam(cam, f)
        _smooth(cam)
    elif kind == "end":
        px, py, ph = o.get("pen", (0.29, -0.16, 97))
        lying(st, (px, py), ph)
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
        x, y = o.get("tip", (2490, 104))
        fx, fy = o.get("focus", (2360, 96))
        cam0 = st.px(x, y) + Vector((-0.035, -0.065, 0.068))
        tgt = st.px(x, y) + Vector((*o.get("aim", (-0.010, 0.004)), 0.0))
        # focus on the button's label, the nib a touch soft
        cam = st.camera(cam0, tgt, 100, 11.0, st.px(fx, fy))
        d = (st.px(x, y) - cam0).normalized()
        touch = o.get("touch", 25.9)
        for f in range(f0, f1):
            t = f / fps
            h = 0.008 * (1 - ease((t - (touch - 0.9)) / 0.9))
            held_at(st, x, y, h, (0.62, 0.78), 56, 200)
            key_pen(st, f)
            u = (f - f0) / max(1, f1 - 1 - f0)
            cam.location = cam0 + d * 0.001 * ease(u)
            cam.keyframe_insert("location", frame=f)
        cam.data.dof.focus_distance = (st.px(fx, fy) - cam0).length
    else:
        c = st.px(1280, 800)
        D = 0.162 * 1.08 * 16 / 9 * 85 / 36
        st.camera(c + Vector((0.0, -0.030, D)), c, 85, 8.0, c)
        tr = P["track"]
        # compact: blend frame f0 + i is film frame frames[i] (only the frames where something changes)
        frames = shot.get("frames") or list(range(f0, f1))
        if shot.get("frames"):
            sc.frame_end = f0 + len(frames) - 1
        sel = screens(st, shot, src) if shot.get("screens") else None
        for i, f in enumerate(frames):
            x, y, h = sample(tr, f / fps)
            held_at(st, x, y, h, **TEACH_POSE)
            key_pen(st, f0 + i)
            if sel is not None:
                sel.outputs[0].default_value = float(screen_at(shot["screens"], f))
                sel.outputs[0].keyframe_insert("default_value", frame=f0 + i)
        if sel is not None:
            constant(sel.id_data)
    linear(st.pen)
    return st


def screens(st, shot, src):
    """Several screens on one .blend: an image node per screen after the first, mixed in by a keyed selector (a Value
    node, constant between keys: screen i shows where the selector is i). Returns the selector node."""
    nt = st.dev.screen_node.id_data
    base = st.dev.screen_node
    outs = [l.to_socket for l in base.outputs["Color"].links]
    vec = base.inputs["Vector"].links[0].from_socket if base.inputs["Vector"].links else None
    sel = nt.nodes.new("ShaderNodeValue")
    cur = base.outputs["Color"]
    for i, (_, png) in enumerate(shot["screens"][1:], 1):
        img = bpy.data.images.load(str(Path(src) / png), check_existing=True)
        img.colorspace_settings.name = base.image.colorspace_settings.name
        img.alpha_mode = base.image.alpha_mode
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image, tex.interpolation, tex.extension = img, base.interpolation, base.extension
        if vec is not None:
            nt.links.new(vec, tex.inputs["Vector"])
        gt = nt.nodes.new("ShaderNodeMath")
        gt.operation = "GREATER_THAN"
        gt.inputs[1].default_value = i - 0.5
        nt.links.new(sel.outputs[0], gt.inputs[0])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(gt.outputs[0], mix.inputs["Factor"])
        nt.links.new(cur, mix.inputs[6])
        nt.links.new(tex.outputs["Color"], mix.inputs[7])
        cur = mix.outputs[2]
    for to in outs:
        nt.links.new(cur, to)
    return sel


def constant(idb):
    ad = idb.animation_data
    if ad and ad.action:
        for fc in getattr(ad.action, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"


def _smooth(cam):
    ad = cam.animation_data
    for fc in getattr(ad.action, "fcurves", []):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", required=True)
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--test", type=int, default=None)
    ap.add_argument("--samples", type=int, default=None)
    ap.add_argument("--percent", type=int, default=100)
    a = ap.parse_args(argv)
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    P = json.loads(Path(a.plan).read_text())
    shots = P["shots"]
    if a.only:
        want = a.only.split(",")
        shots = [s for s in shots if s["id"] in want]
    for s in shots:
        if s["kind"] == "card":
            continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        st = build(P, s, a.src, a.samples)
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


if __name__ == "__main__":
    main()
