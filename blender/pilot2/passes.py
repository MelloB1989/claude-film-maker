"""Render a shot the compositor's way: the set once, the screen in 2D (comp.py), and only the stylus's corner per frame.
  blender -b -P blender/pilot2/passes.py -- --plan plan.json --src <screens> --shot <id> --out <dir> --what plates|stylus
      [--frames A:B] [--samples N] [--anim <screen.py out dir>]

plates  the set without the stylus (teach: one frame, the camera never moves; open/end/macro: every frame of the move,
        the stylus left in where it lies still). Per frame, linear float EXRs:
          B/####.exr   the scene with the screen black (the glass's sheen, the bezel, the desk)
          W/####.exr   the same with the screen white: W - B is how much of the screen reaches each pixel
          UV/####.exr  the screen's own UV (R, G), the camera's depth (B, for the lens blur) and coverage (A),
                       premultiplied: one emission-only render without denoising
        A film never renders these again: an opener or end card is the same move in every film, a teaching shot the same
        locked camera (comp.py puts any screen image through them).
stylus  teaching shots: for each frame where the stylus is in the picture, a Cycles border render of just the box that
        holds the stylus, its shadow and its reflection in the glass, with the frame's real screen under it:
          P/####.exr + P/####.json {"box": [x0, y0, x1, y1]} (pixels from the top-left)
        A frame whose stylus is off the picture renders nothing.
Samples: --samples, else plates 256 (once only) and the stylus the plan's teach samples, OIDN on both."""
import argparse
import json
import os
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402

import shots  # noqa: E402


def gpu(sc):
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"
    p.get_devices()
    for d in p.devices:
        d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"


def exr(sc, path):
    ims = sc.render.image_settings
    ims.file_format = "OPEN_EXR"
    ims.color_depth = "32"
    ims.exr_codec = "ZIP"
    ims.color_mode = "RGBA"
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def screen_nodes(st):
    mat = st.dev.screen.data.materials[0]
    nt = mat.node_tree
    em = next(n for n in nt.nodes if n.type == "EMISSION")
    return nt, em


def pen_objects(st):
    return [st.pen] + list(st.pen.children_recursive)


def plates(st, shot, frames, out, samples):
    sc = st.scene
    sc.cycles.samples = samples
    for d in ("B", "W", "UV"):
        (out / d).mkdir(parents=True, exist_ok=True)
    if shot["kind"] == "teach":
        for o in pen_objects(st):
            o.hide_render = True
    nt, em = screen_nodes(st)
    col = em.inputs["Color"]
    src_link = col.links[0] if col.is_linked else None
    src_sock = src_link.from_socket if src_link else None
    strength = em.inputs["Strength"].default_value
    (out / "cam").mkdir(parents=True, exist_ok=True)
    for f in frames:
        sc.frame_set(f)
        cd = sc.camera.data
        (out / "cam" / f"{f:04d}.json").write_text(json.dumps(
            {"lens": cd.lens, "sensor": cd.sensor_width, "fstop": cd.dof.aperture_fstop if cd.dof.use_dof else None,
             "focus": cd.dof.focus_distance}))
        if (out / "W" / f"{f:04d}.exr").exists() and (out / "B" / f"{f:04d}.exr").exists():
            continue
        # B: the screen black
        em.inputs["Strength"].default_value = 0.0
        exr(sc, out / "B" / f"{f:04d}.exr")
        # W: the screen white, at the screen's own strength
        if col.is_linked:
            nt.links.remove(col.links[0])
        col.default_value = (1.0, 1.0, 1.0, 1.0)
        em.inputs["Strength"].default_value = strength
        exr(sc, out / "W" / f"{f:04d}.exr")
        nt.links.new(src_sock, col)
    # UV: only the screen, emitting its own UV; no denoising (it would smear the coordinates), no bounces
    keep = {st.dev.screen.name}
    for o in sc.objects:
        if o.type in ("MESH", "CURVE", "LIGHT") and o.name not in keep:
            o.hide_render = True
    w = sc.world
    if w and w.use_nodes:
        for n in w.node_tree.nodes:
            if n.type == "BACKGROUND":
                n.inputs["Strength"].default_value = 0.0
    sc.render.film_transparent = True
    sc.cycles.use_denoising = False
    sc.cycles.samples = 64
    sc.cycles.max_bounces = 0
    if col.is_linked:
        nt.links.remove(col.links[0])
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "screen_uv"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(uvn.outputs["UV"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["X"], comb.inputs["X"])
    nt.links.new(sep.outputs["Y"], comb.inputs["Y"])
    camd = nt.nodes.new("ShaderNodeCameraData")
    nt.links.new(camd.outputs["View Z Depth"], comb.inputs["Z"])
    nt.links.new(comb.outputs["Vector"], col)
    em.inputs["Strength"].default_value = 1.0
    for f in frames:
        sc.frame_set(f)
        exr(sc, out / "UV" / f"{f:04d}.exr")


def stylus_box(st, sc, pad=40):
    """The picture's pixels (from the top-left) that the stylus, its shadow on the glass/desk and its reflection in the
    glass can touch, padded; None if none of it is in the picture."""
    cam = sc.camera
    W, H = sc.render.resolution_x, sc.render.resolution_y
    zg = st.px(1280, 800).z  # the glass
    d = st.sun_dir
    pts = []
    for o in pen_objects(st):
        if o.type != "MESH":
            continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            pts.append(p)
            for z0 in (zg, 0.0):  # the shadow on the glass, and on the desk
                if p.z > z0:
                    pts.append(p - d * ((p.z - z0) / d.z))
            pts.append(Vector((p.x, p.y, 2 * zg - p.z)))  # the reflection in the glass
    uv = [world_to_camera_view(sc, cam, p) for p in pts]
    uv = [q for q in uv if q.z > 0]
    if not uv:
        return None
    x0 = min(q.x for q in uv) * W - pad
    x1 = max(q.x for q in uv) * W + pad
    y0 = (1 - max(q.y for q in uv)) * H - pad
    y1 = (1 - min(q.y for q in uv)) * H + pad
    x0, x1 = max(0, math.floor(x0)), min(W, math.ceil(x1))
    y0, y1 = max(0, math.floor(y0)), min(H, math.ceil(y1))
    if x1 - x0 < 8 or y1 - y0 < 8:
        return None
    return [x0, y0, x1, y1]


def stylus(st, frames, out, samples, screen_key=lambda f: None):
    """The stylus's corner per frame. A frame with the pen where it was and the same screen under it (screen_key: the
    screen image's identity, a hard link in an anim sequence being the same file) is the previous render, linked: a
    resting nib costs nothing."""
    sc = st.scene
    sc.cycles.samples = samples
    (out / "P").mkdir(parents=True, exist_ok=True)
    W, H = sc.render.resolution_x, sc.render.resolution_y
    sc.render.use_border = True
    sc.render.use_crop_to_border = True
    n = 0
    prev = None
    for f in frames:
        sc.frame_set(f)
        bpy.context.view_layer.update()
        box = stylus_box(st, sc)
        js = out / "P" / f"{f:04d}.json"
        if box is None:
            js.write_text(json.dumps({"box": None}))
            prev = None
            continue
        key = (tuple(round(v, 6) for o in pen_objects(st) for row in o.matrix_world for v in row), screen_key(f), box)
        if prev and prev[0] == key:
            e = out / "P" / f"{f:04d}.exr"
            if e.exists():
                e.unlink()
            os.link(prev[1], e)
            js.write_text(json.dumps({"box": box}))
            print("stylus", f, "held", flush=True)
            continue
        x0, y0, x1, y1 = box
        r = sc.render
        r.border_min_x, r.border_max_x = x0 / W, x1 / W
        r.border_min_y, r.border_max_y = 1 - y1 / H, 1 - y0 / H
        exr(sc, out / "P" / f"{f:04d}.exr")
        js.write_text(json.dumps({"box": box}))
        prev = (key, out / "P" / f"{f:04d}.exr")
        n += (x1 - x0) * (y1 - y0)
        print("stylus", f, box, f"{100 * (x1 - x0) * (y1 - y0) / (W * H):.0f} %", flush=True)
    return n


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", required=True)
    ap.add_argument("--src", required=True)
    ap.add_argument("--shot", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--what", choices=("plates", "stylus"), required=True)
    ap.add_argument("--frames", default="")
    ap.add_argument("--samples", type=int, default=None)
    ap.add_argument("--anim", default="")
    ap.add_argument("--step", type=int, default=1)
    a = ap.parse_args(argv)
    P = json.loads(Path(a.plan).read_text())
    shot = next(s for s in P["shots"] if s["id"] == a.shot)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    st = shots.build(P, shot, a.src)
    sc = st.scene
    gpu(sc)
    sc.render.use_overwrite = True
    if a.anim and shot.get("opts", {}).get("anim"):
        from lib.device import show
        show(st.dev, Path(a.anim) / shot["id"], layer_f0=shot["f0"])
        st._screen_exact()
    if a.frames:
        fa, fb = (int(x) for x in a.frames.split(":"))
    else:
        fa, fb = shot["f0"], shot["f1"]
    out = Path(a.out)
    if a.what == "plates":
        # a slow camera move needs every --step'th frame only (comp.py blends the ones between); frames already
        # rendered are kept
        frames = [shot["f0"]] if shot["kind"] == "teach" else list(range(fa, fb, a.step))
        if fb - 1 not in frames and shot["kind"] != "teach":
            frames.append(fb - 1)
        frames = [f for f in frames if not (out / "UV" / f"{f:04d}.exr").exists()] if shot["kind"] != "teach" else frames
        plates(st, shot, frames, out, a.samples or 256)
    else:
        an = Path(a.anim) / shot["id"] if a.anim and shot.get("opts", {}).get("anim") else None
        key = (lambda f: (an / f"{f:04d}.png").stat().st_ino) if an else (lambda f: None)
        stylus(st, list(range(fa, fb)), out, a.samples or P["samples"]["teach"], key)


main()
