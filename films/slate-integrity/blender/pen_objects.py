"""Objects for the Slate integrity film's Blender shots: shared helpers (materials, rounded boxes, revolves, flat text, a
calm keyed camera), the stylus, desk and chair of the `pen` shot, and the ink line that draws on.

Imported by shots/pen.py and shots/booklet.py (they put this folder on sys.path). bpy is imported inside the functions
so the pure parts load without Blender. Colours are sRGB hex in, linear out (lib/studio.srgb_to_linear).
"""
from __future__ import annotations

import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
FONTS = HERE.parent / "fonts"
INK = "#1D1D1F"
SECONDARY = "#6E6E73"


def lin(hexc: str):
    from lib import studio

    return studio.srgb_to_linear(hexc)


# ------------------------------------------------------------------------------------------------------ materials
def material(name: str, hexc: str, rough: float = 0.5, metal: float = 0.0, spec: float = 0.5):
    import bpy

    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF") or nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*lin(hexc), 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = spec
    return m


def ink_emission(name: str = "ink_line"):
    """Flat ink: an Emission shader, so the line is exactly #1D1D1F whatever the light."""
    import bpy

    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*lin(INK), 1.0)
    em.inputs["Strength"].default_value = 1.0
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return m


# ------------------------------------------------------------------------------------------------------ geometry
def _finish(me, smooth: bool, angle_deg: float = 38.0):
    me.update()
    if smooth:
        me.shade_smooth()
        try:
            me.set_sharp_from_angle(angle=math.radians(angle_deg))
        except Exception:
            pass


def link(ob, coll=None, parent=None):
    import bpy

    (coll or bpy.context.scene.collection).objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def rbox(name, size, loc=(0, 0, 0), radius=0.002, mat=None, segments=3, rot=(0, 0, 0), parent=None):
    """A box of `size` (x, y, z) centred on `loc`, every edge rounded by `radius`, smooth with the flat faces kept flat."""
    import bmesh
    import bpy

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if radius > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=radius, offset_type="OFFSET", segments=segments, profile=0.5,
                        affect="EDGES")
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    _finish(me, radius > 0)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    if mat is not None:
        me.materials.append(mat)
    return link(ob, parent=parent)


def revolve(name, profile, seg=56, mat=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """A body of revolution about the local X axis from `profile` = [(x, radius), ...] (radius 0 closes an end)."""
    import bpy

    verts, faces = [], []
    rings = []
    for x, r in profile:
        if r <= 1e-9:
            verts.append((x, 0.0, 0.0))
            rings.append(("pt", len(verts) - 1))
        else:
            i0 = len(verts)
            for k in range(seg):
                a = 2 * math.pi * k / seg
                verts.append((x, r * math.cos(a), r * math.sin(a)))
            rings.append(("ring", i0))
    for (ka, ia), (kb, ib) in zip(rings, rings[1:]):
        if ka == "ring" and kb == "ring":
            for k in range(seg):
                k2 = (k + 1) % seg
                faces.append((ia + k, ia + k2, ib + k2, ib + k))
        elif ka == "pt" and kb == "ring":
            for k in range(seg):
                faces.append((ia, ib + (k + 1) % seg, ib + k))
        elif ka == "ring" and kb == "pt":
            for k in range(seg):
                faces.append((ia + k, ia + (k + 1) % seg, ib))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    _finish(me, True, 50.0)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    if mat is not None:
        me.materials.append(mat)
    return link(ob, parent=parent)


def flat_text(name, body, size, loc, font, mat, align="LEFT", parent=None, rot=(0, 0, 0)):
    """Printed type: a flat text object (no extrusion, no bevel), lying in its XY plane, facing +Z."""
    import bpy

    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = font
    cu.size = size
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.extrude = 0.0
    cu.bevel_depth = 0.0
    cu.materials.append(mat)
    ob = bpy.data.objects.new(name, cu)
    ob.location = loc
    ob.rotation_euler = rot
    return link(ob, parent=parent)


def load_font(weight: int = 700):
    import bpy

    return bpy.data.fonts.load(str(FONTS / f"HankenGrotesk-{weight}.ttf"))


# ------------------------------------------------------------------------------------------------------ the camera
def look_rot(pos, target, up=(0, 0, 1)):
    from mathutils import Vector

    d = Vector(target) - Vector(pos)
    return d.to_track_quat("-Z", "Y").to_euler()


def key_camera(scene, keys, *, lens=40.0, fstop=9.0, shift_x=0.0, shift_y=0.0):
    """A physical camera keyed on `keys` = [(film frame, position, target), ...]: eased between the keys (Bezier), held
    outside them. The focus distance follows the target. Returns the camera object (scene.camera is set)."""
    import bpy
    from mathutils import Vector

    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "HORIZONTAL"
    cd.sensor_width = 36.0
    cd.lens = lens
    cd.shift_x, cd.shift_y = shift_x, shift_y
    cd.clip_start, cd.clip_end = 0.02, 40.0
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    ob = bpy.data.objects.new("camera", cd)
    scene.collection.objects.link(ob)
    scene.camera = ob
    prev = None
    for f, pos, tgt in keys:
        ob.location = pos
        e = look_rot(pos, tgt)
        if prev is not None:
            e = e.to_quaternion().to_euler("XYZ", prev)
        ob.rotation_euler = e
        prev = e
        cd.dof.focus_distance = (Vector(tgt) - Vector(pos)).length
        ob.keyframe_insert("location", frame=f)
        ob.keyframe_insert("rotation_euler", frame=f)
        cd.dof.keyframe_insert("focus_distance", frame=f)
    return ob


def empty(name, loc, parent=None, size=0.004):
    import bpy

    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = size
    ob.location = loc
    return link(ob, parent=parent)


def key_loc(ob, frame, loc, rot=None):
    ob.location = loc
    ob.keyframe_insert("location", frame=frame)
    if rot is not None:
        ob.rotation_euler = rot
        ob.keyframe_insert("rotation_euler", frame=frame)


# --------------------------------------------------------------------------------------------- the pen shot's things
def bezier_arc(p0, p1, rise=0.08, n=64):
    """Points of a gentle arc from p0 to p1 (a quadratic Bezier whose middle control point is `rise` above the chord)."""
    import numpy as np

    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    c = (p0 + p1) / 2 + np.array([0, 0, 2 * rise])
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * p0 + 2 * (1 - t) * t * c + t ** 2 * p1


def ink_line(name, pts, radius=0.0009, mat=None):
    """A thin tube along `pts` (a Poly curve with a round bevel), drawn by bevel_factor_start / _end (0 .. 1)."""
    import bpy

    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (float(q[0]), float(q[1]), float(q[2]), 1.0)
    cu.bevel_factor_start = 0.0
    cu.bevel_factor_end = 0.0
    cu.materials.append(mat or ink_emission())
    ob = bpy.data.objects.new(name, cu)
    link(ob)
    ob.visible_shadow = False
    return ob


def key_prop(datablock, prop, frame, value):
    setattr(datablock, prop, value)
    datablock.keyframe_insert(prop, frame=frame)


def build_stylus(parent_loc, yaw, name="stylus"):
    """A slim tablet pencil, ~14 cm: white satin body with rounded end, a grey grip ring, a tapered dark tip. Lying along
    its local X, resting on the surface at `parent_loc` (the middle of the body, z = the centre line). Returns the root."""
    import bpy

    root = bpy.data.objects.new(name, None)
    root.empty_display_size = 0.01
    root.location = parent_loc
    root.rotation_euler = (0, 0, yaw)
    link(root)
    R = 0.0042
    body_m = material("stylus_body", "#F2F2F4", 0.34, 0.0, 0.5)
    tip_m = material("stylus_tip", "#2A2A2D", 0.45, 0.0, 0.4)
    ring_m = material("stylus_ring", "#B9B9BE", 0.3, 1.0, 0.5)
    L = 0.140
    # body from the shoulder at x = -0.050 to the round end at +0.070
    prof = []
    x0, x1 = -0.052, L / 2
    # a soft shoulder tapering from the tip's base into the barrel
    for i in range(7):
        u = i / 6
        prof.append((x0 + 0.012 * u, R * (0.62 + 0.38 * math.sin(u * math.pi / 2))))
    prof.append((x1 - R, R))
    for i in range(1, 7):
        a = (math.pi / 2) * i / 6
        prof.append((x1 - R + R * math.sin(a), R * math.cos(a)))
    prof[-1] = (prof[-1][0], 0.0)
    revolve(name + "_body", prof, 64, body_m, root)
    # the tapered tip: a long gentle cone ending in a rounded point
    tip = [(-0.0700, 0.0), (-0.0698, 0.00025), (-0.0690, 0.00065), (-0.0640, 0.0019), (-0.0580, 0.0030),
           (-0.0525, 0.0038), (-0.0520, 0.0)]
    revolve(name + "_tip", tip, 40, tip_m, root)
    # a thin metal ring where the tip meets the body, and a faint grip band
    revolve(name + "_ring", [(-0.0525, 0.0), (-0.0525, 0.0040), (-0.0507, 0.0040), (-0.0507, 0.0)], 48, ring_m, root)
    revolve(name + "_band", [(0.030, 0.0), (0.030, R + 0.00004), (0.0332, R + 0.00004), (0.0332, 0.0)], 56, ring_m, root)
    return root


def build_desk(top_z=0.74, size=(1.10, 0.62), loc=(0.0, 0.0)):
    """A clean white desk: a slab top with soft edges and four slim aluminium legs. Returns the top's upper surface z."""
    top_m = material("desk_top", "#D4D4D8", 0.45, 0.0, 0.4)
    leg_m = material("desk_leg", "#E2E2E6", 0.42, 0.0, 0.4)
    t = 0.028
    rbox("desk_top", (size[0], size[1], t), (loc[0], loc[1], top_z - t / 2), 0.004, top_m, 4)
    lw = 0.038
    lh = top_z - t
    for sx in (-1, 1):
        for sy in (-1, 1):
            rbox("desk_leg", (lw, lw, lh), (loc[0] + sx * (size[0] / 2 - 0.07), loc[1] + sy * (size[1] / 2 - 0.06), lh / 2),
                 0.004, leg_m, 3)
    # a slim apron under the top, front and back
    rbox("desk_apron_f", (size[0] - 0.16, 0.014, 0.05), (loc[0], loc[1] - (size[1] / 2 - 0.06), lh - 0.025), 0.002, leg_m, 2)
    rbox("desk_apron_b", (size[0] - 0.16, 0.014, 0.05), (loc[0], loc[1] + (size[1] / 2 - 0.06), lh - 0.025), 0.002, leg_m, 2)
    return top_z


def build_chair(loc, yaw=0.0, tag_text="C4"):
    """A pale modern chair facing +Y (before `yaw`): seat, a slim back panel on two posts, four metal legs; a small flat
    plate on the back's outside face printed `tag_text`. Returns (root, tag_empty)."""
    import bpy

    root = bpy.data.objects.new("chair", None)
    root.empty_display_size = 0.05
    root.location = loc
    root.rotation_euler = (0, 0, yaw)
    link(root)
    seat_m = material("chair_seat", "#CFCFD3", 0.55, 0.0, 0.4)
    leg_m = material("chair_leg", "#E2E2E6", 0.42, 0.0, 0.4)
    sh = 0.45  # seat height
    sw, sd = 0.42, 0.41
    rbox("chair_seat", (sw, sd, 0.034), (0, 0, sh - 0.017), 0.011, seat_m, 4, parent=root)
    # legs: slim tubes slightly inside the seat's corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            rbox("chair_leg", (0.022, 0.022, sh - 0.034), (sx * (sw / 2 - 0.035), sy * (sd / 2 - 0.035), (sh - 0.034) / 2),
                 0.005, leg_m, 3, parent=root)
    # back: two posts and a panel on the -Y side (the back faces away from the desk, i.e. towards -Y)
    by = -(sd / 2 - 0.02)
    for sx in (-1, 1):
        rbox("chair_post", (0.020, 0.020, 0.36), (sx * (sw / 2 - 0.05), by, sh + 0.17), 0.005, leg_m, 3, parent=root)
    pw, ph, pt = sw - 0.04, 0.17, 0.022
    pz = sh + 0.27
    rbox("chair_back", (pw, pt, ph), (0, by - 0.012, pz), 0.009, seat_m, 4, parent=root)
    # the seat tag: a white plate with printed type, on the panel's outside face
    face_y = by - 0.012 - pt / 2
    tag_m = material("tag_plate", "#FFFFFF", 0.6, 0.0, 0.3)
    rbox("chair_tag", (0.074, 0.003, 0.040), (0.0, face_y - 0.0015, pz), 0.0008, tag_m, 2, parent=root)
    ink_m = material("tag_ink", INK, 0.9, 0.0, 0.1)
    # text lies in XY facing +Z: turn it to face -Y (rotate +90 about X so +Z -> -Y)
    tx = flat_text("chair_tag_text", tag_text, 0.026, (0.0, face_y - 0.0032, pz), load_font(700), ink_m, "CENTER", parent=root,
                   rot=(math.pi / 2, 0, 0))
    tag = empty("seat", (0.0, face_y - 0.02, pz), parent=root)
    return root, tag
