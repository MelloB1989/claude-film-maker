"""The objects of the exam hall (films/slate-integrity/blender/shots/hall.py): the room, white desks, pale chairs, the
tablets (instances of one real device), a pair of earbuds in their case and a phone. Everything is a plain matte
material in the light palette; the daylight comes through a row of tall windows on the left wall.

Frame of the hall (m): x right, y into the hall (toward the front, where the students face), z up; the floor is z = 0.
Rows A..E run from the front (+y) to the back (-y); seats 1..6 run left to right as a student sees them (+x). A student
sits on the -y side of a desk, so a tablet lying on it has its top toward +y and reads upright from behind the rows.

Only `desk_pos`, `seat_name` and the layout numbers are bpy-free; the builders import bpy.
"""
from __future__ import annotations

import math

ROWS = "ABCDE"
SEATS = 6
PITCH_X = 1.5  # m between desks along a row
PITCH_Y = 1.3  # m between rows
DESK_W, DESK_D, DESK_H, TOP_T = 1.2, 0.6, 0.74, 0.025
ROOM = {"x0": -7.0, "x1": 7.0, "y0": -6.0, "y1": 6.0, "h": 3.6}
Y_FRONT_ROW = 2.6  # row A's desk centre

FLOOR = "#E6E6EA"
WALL = "#FAFAFB"
DESK = "#EBEBEE"
CHAIR = "#DEDEE2"
METAL = "#C9C9CE"


def desk_pos(row: str, seat: int) -> tuple[float, float, float]:
    """The middle of desk `row``seat` on the floor plan (z = the desk top)."""
    r = ROWS.index(row)
    return ((seat - 1 - (SEATS - 1) / 2) * PITCH_X, Y_FRONT_ROW - r * PITCH_Y, DESK_H)


def seat_name(row: str, seat: int) -> str:
    return f"{row}{seat}"


# ------------------------------------------------------------------------------------------------------- materials
def _hex(h: str) -> tuple[float, float, float, float]:
    from lib.studio import srgb_to_linear

    return (*srgb_to_linear(h), 1.0)


def matte(name: str, hexcolor: str, rough: float = 0.55, spec: float = 0.35, metal: float = 0.0):
    import bpy

    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = _hex(hexcolor)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for k in ("Specular IOR Level",):
        if k in b.inputs:
            b.inputs[k].default_value = spec
    return m


def emission(name: str, strength: float, hexcolor: str = "#FFFFFF"):
    import bpy

    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = _hex(hexcolor)
    em.inputs["Strength"].default_value = strength
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return m


# -------------------------------------------------------------------------------------------------------- geometry
def box(name, size, loc, mat, coll, bevel: float = 0.0, segments: int = 3, rot=(0, 0, 0), parent=None):
    """A box of `size` (x, y, z) centred at `loc`, its edges bevelled by `bevel` m."""
    import bmesh
    import bpy

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth() if bevel > 0 else None
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    me.materials.append(mat)
    coll.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def cylinder(name, radius, depth, loc, mat, coll, rot=(0, 0, 0), verts=24, parent=None):
    import bmesh
    import bpy

    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=radius, radius2=radius, depth=depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    me.materials.append(mat)
    coll.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def sphere(name, radii, loc, mat, coll, rot=(0, 0, 0), parent=None):
    import bmesh
    import bpy

    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
    for v in bm.verts:
        v.co.x *= radii[0]
        v.co.y *= radii[1]
        v.co.z *= radii[2]
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    me.materials.append(mat)
    coll.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def rounded_slab(name, w, h, t, r, loc, mat, coll, edge: float = 0.0, parent=None, n: int = 10, smooth: bool = True):
    """A slab w x h x t with plan corners of radius r (z from 0 up to t, at `loc`), its top and bottom edges rounded by `edge`."""
    import bmesh
    import bpy

    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, 0.0)) for x, y in pts]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)]
    for v in top:
        v.co.z = t
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if edge > 0:
        horiz = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-9]
        bmesh.ops.bevel(bm, geom=horiz, offset=edge, segments=3, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    me.materials.append(mat)
    coll.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


# ------------------------------------------------------------------------------------------------------------ room
def room(coll, window_strength: float = 4.0) -> dict:
    """Floor, ceiling, the four walls (the left one with four tall window openings, a bright pane behind each) and the
    lights. Returns the lights."""
    import bpy

    R = ROOM
    floor_m = matte("floor", FLOOR, 0.62, 0.25)
    wall_m = matte("wall", WALL, 0.9, 0.1)
    w, d, h = R["x1"] - R["x0"], R["y1"] - R["y0"], R["h"]
    cx, cy = (R["x0"] + R["x1"]) / 2, (R["y0"] + R["y1"]) / 2
    box("floor", (w + 1, d + 1, 0.2), (cx, cy, -0.1), floor_m, coll)
    box("ceiling", (w + 1, d + 1, 0.2), (cx, cy, h + 0.1), wall_m, coll)
    box("wall_front", (w + 1, 0.2, h), (cx, R["y1"] + 0.1, h / 2), wall_m, coll)
    box("wall_back", (w + 1, 0.2, h), (cx, R["y0"] - 0.1, h / 2), wall_m, coll)
    box("wall_right", (0.2, d, h), (R["x1"] + 0.1, cy, h / 2), wall_m, coll)
    # the left wall: sill, lintel and piers between four windows
    x0 = R["x0"]
    sill, head = 0.95, 3.15
    box("wall_l_sill", (0.2, d, sill), (x0 - 0.1, cy, sill / 2), wall_m, coll)
    box("wall_l_head", (0.2, d, h - head), (x0 - 0.1, cy, (head + h) / 2), wall_m, coll)
    n, pier = 4, 0.5
    win_w = (d - pier * (n + 1)) / n
    pane = emission("window_pane", window_strength)
    for i in range(n + 1):
        y = R["y0"] + pier / 2 + i * (win_w + pier)
        box(f"wall_l_pier{i}", (0.2, pier, head - sill), (x0 - 0.1, y, (sill + head) / 2), wall_m, coll)
    for i in range(n):
        y = R["y0"] + pier + win_w / 2 + i * (win_w + pier)
        pl = box(f"window{i}", (0.02, win_w, head - sill), (x0 - 0.3, y, (sill + head) / 2), pane, coll)
        pl.visible_shadow = False
    lights = {}
    # daylight: one very large soft panel outside the windows, hidden from the camera
    ld = bpy.data.lights.new("daylight", "AREA")
    ld.shape = "RECTANGLE"
    ld.size, ld.size_y = d * 0.9, 2.6
    ld.energy = 800
    ld.spread = math.radians(70)
    lo = bpy.data.objects.new("daylight", ld)
    lo.location = (x0 - 1.0, cy, 2.1)
    lo.rotation_euler = (0, math.radians(90), 0)  # -Z of the light pointing +x
    lo.visible_camera = False
    coll.objects.link(lo)
    lights["daylight"] = lo
    # a faint overhead fill, so the far side of the room is not dark
    lf = bpy.data.lights.new("fill", "AREA")
    lf.shape = "RECTANGLE"
    lf.size, lf.size_y = 9.0, 7.0
    lf.energy = 60
    fo = bpy.data.objects.new("fill", lf)
    fo.location = (0, 0, h - 0.1)
    fo.visible_camera = False
    coll.objects.link(fo)
    lights["fill"] = fo
    return lights


def desk(row: str, seat: int, coll) -> dict:
    """A desk (slab top, four slim legs) and its chair at `row``seat`. Returns the objects."""
    top_m = matte("desk_top", DESK, 0.5, 0.3)
    leg_m = matte("desk_leg", METAL, 0.35, 0.5, metal=0.9)
    seat_m = matte("chair_seat", CHAIR, 0.65, 0.2)
    x, y, zt = desk_pos(row, seat)
    nm = seat_name(row, seat)
    obs = {}
    obs["top"] = box(f"desk_{nm}", (DESK_W, DESK_D, TOP_T), (x, y, zt - TOP_T / 2), top_m, coll, bevel=0.003, segments=2)
    lh = zt - TOP_T
    for i, (sx, sy) in enumerate([(-1, -1), (1, -1), (-1, 1), (1, 1)]):
        obs[f"leg{i}"] = box(f"desk_{nm}_leg{i}", (0.035, 0.035, lh), (x + sx * (DESK_W / 2 - 0.06), y + sy * (DESK_D / 2 - 0.06), lh / 2),
                             leg_m, coll, bevel=0.004, segments=2)
    # the chair: on the student's side (-y), pushed a little under the desk
    cy_ = y - 0.52
    sh = 0.45
    obs["seat"] = box(f"chair_{nm}_seat", (0.44, 0.42, 0.04), (x, cy_, sh), seat_m, coll, bevel=0.012, segments=3)
    obs["back"] = box(f"chair_{nm}_back", (0.42, 0.035, 0.30), (x, cy_ - 0.20, sh + 0.26), seat_m, coll, bevel=0.012, segments=3, rot=(math.radians(-6), 0, 0))
    for i, (sx, sy) in enumerate([(-1, -1), (1, -1), (-1, 1), (1, 1)]):
        obs[f"cleg{i}"] = box(f"chair_{nm}_leg{i}", (0.025, 0.025, sh - 0.02), (x + sx * 0.19, cy_ + sy * 0.17, (sh - 0.02) / 2), leg_m, coll, bevel=0.003, segments=2)
    for i in (-1, 1):  # the back's two uprights
        obs[f"bpost{i}"] = box(f"chair_{nm}_post{i}", (0.025, 0.025, 0.28), (x + i * 0.17, cy_ - 0.17, sh + 0.16), leg_m, coll, bevel=0.003, segments=2)
    return obs


# ------------------------------------------------------------------------------------------------------- tablets
def make_instance(master, name: str, loc, rot, coll):
    """A copy of the device `master` (device.Device): a new root empty with a copy of each child object that shares the
    child's mesh and materials, so the 30 tablets cost one tablet's geometry."""
    import bpy

    root = bpy.data.objects.new(name, None)
    root.empty_display_type = "PLAIN_AXES"
    root.empty_display_size = 0.05
    root.location = loc
    root.rotation_euler = rot
    coll.objects.link(root)
    for ch in master.root.children:
        c = bpy.data.objects.new(f"{name}_{ch.name.split('_')[-1]}", ch.data)
        c.parent = root
        c.visible_shadow = ch.visible_shadow
        coll.objects.link(c)
    return root


def tablet_on_desk(row: str, seat: int, master, first: bool, coll, jitter: float = 0.0):
    """Lay a tablet on desk `row``seat`: the master itself for the first one, an instance for the rest. Flat, the top of
    the screen toward +y (rotated about X by -90 degrees), a hair of yaw `jitter` degrees."""
    x, y, zt = desk_pos(row, seat)
    loc = (x, y - 0.03, zt + master.spec.thick / 2 + 0.0004)
    rot = (math.radians(-90), 0.0, math.radians(jitter))
    if first:
        master.root.location = loc
        master.root.rotation_euler = rot
        return master.root
    return make_instance(master, f"tablet_{seat_name(row, seat)}", loc, rot, coll)


# ------------------------------------------------------------------------------------------------- the small things
def earbuds(loc, yaw_deg: float, coll):
    """A pair of white earbuds beside their case, lying on the desk at `loc` (the desk top under the case's middle)."""
    import bpy

    case_m = matte("case", "#F3F3F5", 0.38, 0.5)
    seam_m = matte("case_seam", "#A9A9AF", 0.5, 0.3)
    bud_m = matte("bud", "#F7F7F8", 0.3, 0.55)
    tip_m = matte("bud_tip", "#CFCFD4", 0.55, 0.3)
    root = bpy.data.objects.new("earbuds", None)
    root.location = loc
    root.rotation_euler = (0, 0, math.radians(yaw_deg))
    coll.objects.link(root)
    cw, cd, ch = 0.050, 0.040, 0.024
    box("case_base", (cw, cd, ch), (0, 0, ch / 2), case_m, coll, bevel=0.0085, segments=5, parent=root)
    seam = box("case_seam", (cw + 0.0004, cd + 0.0004, 0.0008), (0, 0, ch * 0.58), seam_m, coll, bevel=0.0003, segments=1, parent=root)
    seam.scale = (1.0, 1.0, 1.0)
    # the buds: a rounded head, a short stem and a darker tip, each lying on its side
    for sgn, (bx, by, yaw) in zip((1, -1), ((0.050, -0.010, 25), (0.050, 0.020, -20))):
        b = bpy.data.objects.new(f"bud{sgn}", None)
        b.parent = root
        b.location = (bx, by, 0.0068)
        b.rotation_euler = (0, 0, math.radians(yaw))
        coll.objects.link(b)
        sphere(f"bud{sgn}_head", (0.0090, 0.0075, 0.0068), (0, 0, 0), bud_m, coll, parent=b)
        cylinder(f"bud{sgn}_stem", 0.0030, 0.020, (0.0105, 0, 0.0004), bud_m, coll, rot=(0, math.radians(90), 0), verts=16, parent=b)
        sphere(f"bud{sgn}_tip", (0.0036, 0.0058, 0.0058), (-0.0092, 0, 0), tip_m, coll, parent=b)
    return root


def phone(loc, yaw_deg: float, coll):
    """A phone lying face up at `loc` (desk top under its middle): thin graphite slab, black glass, 7 x 15 cm."""
    import bpy

    body_m = matte("phone_body", "#2A2A2E", 0.3, 0.6, metal=0.8)
    glass_m = matte("phone_glass", "#050507", 0.06, 0.8)
    root = bpy.data.objects.new("phone", None)
    root.location = loc
    root.rotation_euler = (0, 0, math.radians(yaw_deg))
    coll.objects.link(root)
    t = 0.0082
    rounded_slab("phone_body", 0.072, 0.152, t, 0.0105, (0, 0, 0), body_m, coll, edge=0.0022, parent=root)
    rounded_slab("phone_glass", 0.0700, 0.1500, 0.0004, 0.0095, (0, 0, t - 0.0001), glass_m, coll, parent=root, smooth=False)
    return root


# ---------------------------------------------------------------------------------------------------- the camera
def smooth(x: float) -> float:
    x = min(max(x, 0.0), 1.0)
    return x * x * x * (x * (6 * x - 15) + 10)  # smootherstep: a long, calm ease


def waypoint_at(wps: list[dict], t: float) -> dict:
    """The camera at film time t from waypoints [{t, pos, target, lens}]: a smootherstep between each pair."""
    if t <= wps[0]["t"]:
        return wps[0]
    for a, b in zip(wps, wps[1:]):
        if t <= b["t"]:
            k = smooth((t - a["t"]) / (b["t"] - a["t"]))
            lerp = lambda p, q: tuple(pi + (qi - pi) * k for pi, qi in zip(p, q))
            return {"t": t, "pos": lerp(a["pos"], b["pos"]), "target": lerp(a["target"], b["target"]), "lens": a["lens"] + (b["lens"] - a["lens"]) * k}
    return wps[-1]
