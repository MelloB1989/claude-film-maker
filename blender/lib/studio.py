"""The light studio for product shots (Apple-support style): a seamless cyclorama, large soft lights, a soft contact shadow.

The ground is exactly GROUND (#F5F5F7). To a camera ray the cyclorama and the world are a flat emission of that colour,
so the pixels behind the device are the colour and not an exposure's idea of it; to every other ray (a bounce, a
reflection in the aluminium or the glass) the cyclorama is a matt white surface and the world a dim grey, so the lights
bounce and the device has something real to reflect. The contact shadow is ambient occlusion (the share of the sky a
point on the floor sees within `shadow_reach` m), mapped to a darkening of the ground colour: soft, with no hard edge, and
exactly zero (not 1/255 of it) away from the device.

Nothing else is in the frame: no gradient, vignette, haze, bokeh or glow. The lights are rectangles, hidden from the
camera; they show only as soft strips in the aluminium and, at an angle, in the glass.

`srgb_to_linear` is bpy-free (tested without Blender).
"""
from __future__ import annotations

import math

GROUND = "#F5F5F7"
INK = "#1D1D1F"
SECONDARY = "#6E6E73"


def srgb_to_linear(hexcolor: str) -> tuple[float, float, float]:
    h = hexcolor.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def cyclo_profile(front: float, wall: float, radius: float, top: float, n: int = 24) -> list:
    """The cyclorama's side view as (y, z) points from `front` (y, toward the camera) along the floor (z = 0) to
    `wall` (y), up a quarter circle of `radius` and the wall to `top` (z)."""
    pts = [(front, 0.0), (wall - radius, 0.0)]
    for i in range(1, n + 1):
        a = i / n * math.pi / 2
        pts.append((wall - radius + radius * math.sin(a), radius - radius * math.cos(a)))
    pts.append((wall, top))
    return pts


def _cyclo_object(name, prof, half_width, coll):
    import bpy

    verts = []
    for y, z in prof:
        verts += [(-half_width, y, z), (half_width, y, z)]
    faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def ground_material(*, shadow: float = 0.30, reach: float = 0.14, ambient: float = 0.8, glossy: float = 0.04,
                    cast=(0.34, 0.075, 0.122, 0.010, 0.025, 0.012)):
    """The cyclorama's material (see the module doc). `shadow` is the darkest the contact shadow gets (0.30: the
    ground loses 30 % under the device's edge). `cast` = (strength, blur, half width, half depth, x offset, y offset): the
    soft shadow the tablet casts on the floor, a blurred footprint (a rounded box on the floor, offset away from the key
    light), multiplied with the contact shadow; falls to exactly zero at `blur` from the footprint."""
    import bpy

    mat = bpy.data.materials.new("studio_ground")
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()
    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = reach
    ao.inside = False
    ao.only_local = False
    inv = nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    links.new(ao.outputs["AO"], inv.inputs[1])
    cut = nodes.new("ShaderNodeMath")  # drop the faint occlusion of the cyclorama's own curve: nothing under 4 %
    cut.operation = "SUBTRACT"
    cut.inputs[1].default_value = 0.04
    links.new(inv.outputs["Value"], cut.inputs[0])
    mask = nodes.new("ShaderNodeMath")
    mask.operation = "MULTIPLY"
    mask.use_clamp = True
    mask.inputs[1].default_value = 1 / 0.96
    links.new(cut.outputs["Value"], mask.inputs[0])
    # smoothstep the mask so the shadow's edge has no kink
    sm = nodes.new("ShaderNodeMapRange")
    sm.interpolation_type = "SMOOTHSTEP"
    links.new(mask.outputs["Value"], sm.inputs["Value"])
    lvl = nodes.new("ShaderNodeMath")
    lvl.operation = "MULTIPLY_ADD"
    lvl.inputs[1].default_value = -shadow
    lvl.inputs[2].default_value = 1.0
    links.new(sm.outputs["Result"], lvl.inputs[0])
    # the cast shadow: distance (in the floor plane) from the footprint rectangle, smoothstepped over `blur`
    strength, blur, hw, hd, ox, oy = cast
    pos = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(pos.outputs["Position"], sep.inputs["Vector"])

    def mexp(op, a, b=None, clamp=False):
        n = nodes.new("ShaderNodeMath")
        n.operation = op
        n.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                links.new(v, n.inputs[i])
        return n.outputs["Value"]

    dx = mexp("MAXIMUM", mexp("SUBTRACT", mexp("ABSOLUTE", mexp("SUBTRACT", sep.outputs["X"], ox)), hw), 0.0)
    dy = mexp("MAXIMUM", mexp("SUBTRACT", mexp("ABSOLUTE", mexp("SUBTRACT", sep.outputs["Y"], oy)), hd), 0.0)
    dist = mexp("SQRT", mexp("ADD", mexp("MULTIPLY", dx, dx), mexp("MULTIPLY", dy, dy)))
    msk = nodes.new("ShaderNodeMapRange")
    msk.interpolation_type = "SMOOTHSTEP"
    msk.inputs["From Min"].default_value = blur
    msk.inputs["From Max"].default_value = 0.0
    links.new(dist, msk.inputs["Value"])
    # only on the floor (the wall behind curves up out of it)
    fl = nodes.new("ShaderNodeMapRange")
    fl.interpolation_type = "SMOOTHSTEP"
    fl.inputs["From Min"].default_value = 0.06
    fl.inputs["From Max"].default_value = 0.0
    links.new(sep.outputs["Z"], fl.inputs["Value"])
    cast_lvl = mexp("SUBTRACT", 1.0, mexp("MULTIPLY", mexp("MULTIPLY", msk.outputs["Result"], fl.outputs["Result"]), strength))
    both = mexp("MULTIPLY", lvl.outputs["Value"], cast_lvl)
    col = nodes.new("ShaderNodeVectorMath")
    col.operation = "SCALE"
    col.inputs[0].default_value = srgb_to_linear(GROUND)
    links.new(both, col.inputs["Scale"])
    em = nodes.new("ShaderNodeEmission")
    links.new(col.outputs["Vector"], em.inputs["Color"])
    em.inputs["Strength"].default_value = 1.0
    lp = nodes.new("ShaderNodeLightPath")
    dim = nodes.new("ShaderNodeMath")  # seen in a reflection the studio is dim: a black flag round the camera
    dim.operation = "MULTIPLY_ADD"
    dim.inputs[1].default_value = -(1.0 - glossy)
    dim.inputs[2].default_value = ambient
    links.new(lp.outputs["Is Glossy Ray"], dim.inputs[0])
    dim.inputs[1].default_value = -(ambient - glossy)
    dcol = nodes.new("ShaderNodeVectorMath")
    dcol.operation = "SCALE"
    dcol.inputs[0].default_value = srgb_to_linear(GROUND)
    links.new(dim.outputs["Value"], dcol.inputs["Scale"])
    df = nodes.new("ShaderNodeBsdfDiffuse")
    links.new(dcol.outputs["Vector"], df.inputs["Color"])
    mix = nodes.new("ShaderNodeMixShader")
    links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    links.new(df.outputs["BSDF"], mix.inputs[1])
    links.new(em.outputs["Emission"], mix.inputs[2])
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def world(ambient: float = 0.012):
    """The world: GROUND to a camera ray, a dim neutral to everything else (so the glass reflects a dark room)."""
    import bpy

    scene = bpy.context.scene
    w = scene.world or bpy.data.worlds.new("studio_world")
    scene.world = w
    if w.node_tree is None:
        w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    a = nt.nodes.new("ShaderNodeBackground")
    a.inputs["Color"].default_value = (*srgb_to_linear(GROUND), 1.0)
    a.inputs["Strength"].default_value = 1.0
    b = nt.nodes.new("ShaderNodeBackground")
    b.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    b.inputs["Strength"].default_value = ambient
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(b.outputs["Background"], mix.inputs[1])
    nt.links.new(a.outputs["Background"], mix.inputs[2])
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return w


def _area(name, pos, target, size, power, coll, *, shape="RECTANGLE", size_y=None, spread=None):
    import bpy
    from mathutils import Vector

    d = bpy.data.lights.new(name, "AREA")
    d.shape = shape
    d.size = size
    if size_y is not None:
        d.size_y = size_y
    d.energy = power
    if spread is not None:
        d.spread = math.radians(spread)
    ob = bpy.data.objects.new(name, d)
    ob.location = pos
    ob.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    coll.objects.link(ob)
    return ob


def build(*, floor_z: float = 0.0, target=(0.0, 0.0, 0.1), collection=None, wall: float = 1.9, radius: float = 1.3,
          front: float = -9.0, shadow: float = 0.45, reach: float = 0.22, power: float = 1.0) -> dict:
    """The studio around a device whose middle is at `target`, standing on `floor_z`: the cyclorama (floor at
    floor_z, curving up into a wall `wall` m behind it), the world, and three soft lights. Returns the objects."""
    import bpy
    from mathutils import Vector

    coll = collection or bpy.context.scene.collection
    mat = ground_material(shadow=shadow, reach=reach)
    prof = cyclo_profile(front, wall, radius, 8.0)
    # two skins so the floor out in front of the device is not seen in the device's reflections (a glossy ray passes it)
    near = [(y, z) for y, z in prof if y >= -0.06]
    far = [(y, z) for y, z in prof if y <= -0.06]
    near.insert(0, (-0.06, 0.0))
    far.append((-0.06, 0.0))
    obs = {}
    for nm, p in (("cyclo", near), ("cyclo_front", far)):
        ob = _cyclo_object(nm, p, 14.0, coll)
        ob.data.materials.append(mat)
        ob.location.z = floor_z
        obs[nm] = ob
    obs["cyclo_front"].visible_glossy = False
    obs["world"] = world()
    t = Vector(target)
    k = power
    obs["key"] = _area("key", (-1.5, -1.6, 1.5), t, 1.8, 260 * k, coll, size_y=1.3)  # large soft box, upper left
    obs["fill"] = _area("fill", (1.9, -1.3, 0.55), t, 2.2, 90 * k, coll, size_y=1.6)  # broad and low, right
    obs["top"] = _area("top", (0.0, 0.1, 2.2), t, 2.4, 140 * k, coll, size_y=1.2)  # overhead: lifts the top edge
    obs["strip"] = _area("strip", (1.05, 0.55, 0.8), t, 0.18, 130 * k, coll, size_y=1.6)  # a thin strip behind, right
    return obs
