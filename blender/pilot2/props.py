"""Real objects for the desk beats (a shot of kind "desk"): a seat tag, an earbuds case, a phone face down, a paper
booklet and a red marking pen, all on the pilot's oak desk (stage.py). Units are metres, the desk top is z = 0.
Printed words are Hanken Grotesk text objects (the font is packed with the .blend), never a texture with a name on it.
A prop is a dict from the film file: {"type": "tag", "at": [x, y], "rot": deg, ...}; see PROPS. A prop with
"move": {"t": [t0, t1], "d": [dx, dy, dz], "rot": [rx, ry, rz], "lift": m} comes to rest at its place over [t0, t1]:
it starts offset by d (metres, in the prop's own axes) and turned by rot (degrees about its own x, y, z), eased to
nothing (smootherstep), with lift (m) added as an arc in between (a phone turned over, a tag set down). A roll:
d across the barrel and rot about its axis, d = radius x angle."""
import math
from pathlib import Path

import bpy

from stage import box, lathe, principled

FONT = Path(__file__).resolve().parent / "fonts"
_fonts = {}


def font(w):
    if w not in _fonts:
        _fonts[w] = bpy.data.fonts.load(str(FONT / f"HankenGrotesk-{w}.ttf"))
    return _fonts[w]


def words(name, text, size, mat, loc, rot, weight=600, align="CENTER"):
    """Flat printed words lying on a surface at loc (x, y, z), turned rot degrees about z."""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body, cu.font, cu.size = text, font(weight), size
    cu.align_x, cu.align_y = align, "CENTER"
    cu.extrude = 0.00002
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (0, 0, math.radians(rot))
    cu.materials.append(mat)
    return ob


def _on(at, rot, dx, dy, z):
    a = math.radians(rot)
    return (at[0] + dx * math.cos(a) - dy * math.sin(a), at[1] + dx * math.sin(a) + dy * math.cos(a), z)


def tag(p):
    """A seat tag: a stiff white card 80 x 50 mm, 'SEAT' small over the seat number, as invigilators lay out."""
    at, rot, text = p["at"], p.get("rot", 0.0), p.get("text", "C4")
    card, _, _ = principled("tag_card", "#F1EEE8", 0.7)
    ink, _, _ = principled("tag_ink", "#1D1D1F", 0.55)
    box("tag", (0.080, 0.050, 0.0012), card, (at[0], at[1], 0.0006), rot=rot, bevel=0.0005, seg=2)
    words("tag_seat", "SEAT", 0.0075, ink, _on(at, rot, 0.0, 0.0145, 0.00125), rot, 600)
    words("tag_no", text, 0.026, ink, _on(at, rot, 0.0, -0.004, 0.00125), rot, 700)


def earbuds(p):
    """A white earbuds case: a rounded pebble 60 x 48 x 24 mm, gloss plastic."""
    at, rot = p["at"], p.get("rot", 0.0)
    plastic, _, _ = principled("case_plastic", "#F4F4F2", 0.18, Coat_Weight=0.5, Coat_Roughness=0.08)
    box("case", (0.060, 0.048, 0.024), plastic, (at[0], at[1], 0.012), rot=rot, bevel=0.0115, seg=10)


def phone(p):
    """A phone face down: a dark glass back 75 x 160 x 8 mm with its camera block."""
    at, rot = p["at"], p.get("rot", 0.0)
    back, _, _ = principled("phone_back", "#26282B", 0.32, Coat_Weight=0.7, Coat_Roughness=0.15)
    lens, _, _ = principled("phone_lens", "#050506", 0.05, Coat_Weight=1.0)
    box("phone", (0.075, 0.160, 0.0080), back, (at[0], at[1], 0.0040), rot=rot, bevel=0.0036, seg=8)
    box("phone_bump", (0.030, 0.030, 0.0016), back, _on(at, rot, -0.0175, 0.0575, 0.0086), rot=rot, bevel=0.0007, seg=3)
    for k, (dx, dy) in enumerate(((-0.024, 0.064), (-0.024, 0.051), (-0.011, 0.064))):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.0045, depth=0.0012, location=_on(at, rot, dx + 0.0065, dy - 0.0005, 0.0098))
        bpy.context.active_object.data.materials.append(lens)


def booklet(p):
    """A paper answer booklet, A4 210 x 297 mm, a few sheets thick: 'Booklet 12' printed on its cover, no name box."""
    at, rot, text = p["at"], p.get("rot", 0.0), p.get("text", "Booklet 12")
    paper, _, _ = principled("booklet_paper", "#E4DFD5", 0.85)
    edge, _, _ = principled("booklet_edge", "#E2DCD0", 0.9)
    ink, _, _ = principled("booklet_ink", "#1D1D1F", 0.55)
    rule, _, _ = principled("booklet_rule", "#8C8378", 0.6)
    box("booklet", (0.210, 0.297, 0.0030), edge, (at[0], at[1], 0.0015), rot=rot, bevel=0.0004, seg=2)
    box("booklet_cover", (0.2096, 0.2966, 0.0002), paper, (at[0], at[1], 0.0031), rot=rot, bevel=0.0, seg=1)
    words("booklet_title", text, 0.024, ink, _on(at, rot, 0.0, 0.070, 0.00325), rot, 700)
    words("booklet_sub", "ANSWER BOOKLET", 0.0068, ink, _on(at, rot, 0.0, 0.098, 0.00325), rot, 600)
    box("booklet_rule", (0.120, 0.0006, 0.00004), rule, _on(at, rot, 0.0, 0.050, 0.00322), rot=rot, bevel=0.0, seg=1)


def redpen(p):
    """An examiner's red pen lying on the desk: a 140 mm red barrel with a darker cap, tip toward `rot`."""
    at, rot = p["at"], p.get("rot", 0.0)
    red, _, _ = principled("pen_red", "#B3201C", 0.3, Coat_Weight=0.6)
    cap, _, _ = principled("pen_cap", "#6E1210", 0.35, Coat_Weight=0.6)
    tip, _, _ = principled("pen_tip", "#9A9CA2", 0.2, 1.0)
    r = 0.0050
    a = lathe("redpen_tip", [(0.0, 0.0), (0.0004, 0.0006), (0.006, 0.0018), (0.012, 0.0035), (0.016, r)], tip)
    b = lathe("redpen_body", [(0.016, r), (0.100, r), (0.1005, 0.0)], red)
    c = lathe("redpen_cap", [(0.098, r * 1.08), (0.140, r * 1.08), (0.1405, 0.0)], cap)
    root = bpy.data.objects.new("redpen", None)
    bpy.context.scene.collection.objects.link(root)
    for o in (a, b, c):
        o.parent = root
    h = math.radians(rot)
    root.location = (at[0], at[1], r * 1.08)
    root.rotation_euler = (0.0, math.radians(90), h)


PROPS = {"tag": tag, "earbuds": earbuds, "phone": phone, "booklet": booklet, "redpen": redpen}


def _move(p, obs, fps):
    """The prop's objects under one pivot at its place, keyed frame by frame from its move to rest."""
    from plan import ease
    m = p["move"]
    at, rot = p["at"], p.get("rot", 0.0)
    piv = bpy.data.objects.new(p["type"] + "_move", None)
    bpy.context.scene.collection.objects.link(piv)
    piv.location = (at[0], at[1], 0.0)
    piv.rotation_euler = (0.0, 0.0, math.radians(rot))
    bpy.context.view_layer.update()
    inv = piv.matrix_world.inverted()
    for o in obs:
        mw = o.matrix_world.copy()
        o.parent = piv
        o.matrix_parent_inverse = inv
        o.matrix_world = mw
    t0, t1 = m["t"]
    d, r, lift = m.get("d", (0, 0, 0)), m.get("rot", (0, 0, 0)), m.get("lift", 0.0)
    a = math.radians(rot)
    for f in range(math.floor(t0 * fps) - 1, math.ceil(t1 * fps) + 2):
        u = min(max((f / fps - t0) / (t1 - t0), 0.0), 1.0)
        k = 1.0 - ease(u)
        dx, dy = d[0] * k, d[1] * k
        piv.location = (at[0] + dx * math.cos(a) - dy * math.sin(a), at[1] + dx * math.sin(a) + dy * math.cos(a),
                        d[2] * k + lift * math.sin(math.pi * u))
        piv.rotation_euler = (math.radians(r[0]) * k, math.radians(r[1]) * k, a + math.radians(r[2]) * k)
        piv.keyframe_insert("location", frame=f)
        piv.keyframe_insert("rotation_euler", frame=f)
    ad = piv.animation_data
    for fc in getattr(ad.action, "fcurves", []) if ad and ad.action else []:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def add(props, fps=30):
    _fonts.clear()  # a new shot starts from factory settings: the last shot's fonts are gone
    for p in props:
        before = set(bpy.data.objects)
        PROPS[p["type"]](p)
        if p.get("move"):
            _move(p, [o for o in bpy.data.objects if o not in before and o.parent is None], fps)
