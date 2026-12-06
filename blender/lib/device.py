"""A modern 16:10 tablet for product shots: thin even bezel, softly rounded corners, a matte aluminium back and edges, a
glass front with restrained reflections, and a screen that shows an image or a movie exactly as drawn.

Frame of the device (metres), the way a viewer holds it: x right, z up, the glass faces -Y (a camera on -Y looking +Y
sees the front), the middle of the body at the origin. `Device.px_to_world(px, py)` takes a point of the screen in
screen pixels (from the top-left, 2560 x 1600 by default) to the world, on the glass.

The screen. A rounded-rectangle mesh just under the glass whose UVs are the plain planar map of the screen's rectangle
(u = x / width + 1/2, v = z / height + 1/2): the picture is never stretched, and a pixel of the image is a pixel of the
screen. Its material is an Emission shader of the image (sRGB texture, Linear interpolation) at strength 1. With the
scene's view transform on `Standard` (use `exact_colour(scene)`) a #FFFFFF pixel renders white and a grey keeps its
value, so the UI's colours come out as drawn (tests: blender/tests/measure_colour.py gives the numbers).

The glass. Nothing refracts: the glass is a Transparent shader plus a Glossy one weighted by Fresnel and by `coating`
(an anti-reflective coat keeps the real thing's reflection to about 1-2 %), so the screen is seen at full strength and
the studio shows in the glass only as soft strips at an angle, and not at all straight on.

Geometry is numpy (`rounded_rect`, `sweep`, tested without Blender); `build()` makes the objects.
"""
from __future__ import annotations

import math
import re
from dataclasses import dataclass, field

import numpy as np

# --------------------------------------------------------------------------------------------------- the numbers
SCREEN_PX = (2560, 1600)  # the screen's pixels: a 16:10 panel
SCREEN_M = (0.2400, 0.1500)  # its size, m (11.3 inch diagonal)
BEZEL = 0.0060  # the border from the screen to the edge of the body, m: thin and the same on every side
THICK = 0.0062  # the body's depth, m
CORNER = 0.0125  # the body's corner radius, m
SCREEN_CORNER = 0.0040  # the screen's corner radius, m (the panel's own)
CHAMFER = 0.0007  # the machined 45 degree chamfer round the glass, m (it catches the rim highlight)
EDGE = 0.0009  # the radius of the rounded edge where the back and the glass meet the side, m
GLASS = 0.0006  # the glass's thickness, m
ALU = (0.80, 0.80, 0.82)  # the aluminium's colour (linear; a very light, neutral silver)


def rounded_rect(w: float, h: float, r: float, n: int = 20) -> np.ndarray:
    """The outline of a w x h rounded rectangle, corner radius r, as (4 (n + 1), 2) points, counter-clockwise from the
    right edge's middle, whatever r (a radius that does not fit is cut to the half of the short side)."""
    r = float(max(min(r, w / 2, h / 2), 1e-5))
    a = np.linspace(0.0, math.pi / 2, n + 1)
    pts = []
    for k, (cx, cy) in enumerate([(w / 2 - r, h / 2 - r), (-w / 2 + r, h / 2 - r), (-w / 2 + r, -h / 2 + r),
                                  (w / 2 - r, -h / 2 + r)]):
        pts.append(np.column_stack([cx + r * np.cos(a + k * math.pi / 2), cy + r * np.sin(a + k * math.pi / 2)]))
    return np.concatenate(pts)


def sweep(profile, outline, n: int = 20) -> tuple[np.ndarray, list, np.ndarray]:
    """A solid skin: `outline(inset)` gives an (N, 2) ring for each point (inset, depth) of `profile`; the rings are
    joined by quads, the first and the last (if `caps`) closed by a fan. Returns (vertices (M, 3) as (x, y, depth),
    faces, ring-end indices). The outline is counter-clockwise seen from +depth, the profile runs from the back to the
    front, so the quads face outward."""
    rings = [outline(d) for d, _ in profile]
    N = len(rings[0])
    verts = np.concatenate([np.column_stack([ring, np.full(N, c)]) for ring, (_, c) in zip(rings, profile)])
    faces = [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i)
             for k in range(len(rings) - 1) for i in range(N)]
    return verts, faces, np.array([0, (len(rings) - 1) * N])


def fan(verts: np.ndarray, faces: list, ring0: int, N: int, depth: float, up: bool) -> tuple[np.ndarray, list]:
    """Close the ring of N vertices starting at ring0 with a fan about its middle; `up` faces +depth."""
    ring = verts[ring0:ring0 + N]
    c = np.array([ring[:, 0].mean(), ring[:, 1].mean(), depth])
    ci = len(verts)
    verts = np.vstack([verts, c])
    for i in range(N):
        a, b = ring0 + i, ring0 + (i + 1) % N
        faces.append((ci, a, b) if up else (ci, b, a))
    return verts, faces


def body_profile(edge: float = EDGE, thick: float = THICK, n: int = 8, chamfer: float = CHAMFER) -> list:
    """(inset, depth) from the back's flat up the side: a quarter round at the back edge and a straight side, to where the
    front chamfer starts (`chamfer_profile`)."""
    t = np.linspace(0.0, math.pi / 2, n + 1)
    back = [(edge - edge * math.sin(a), edge - edge * math.cos(a)) for a in t]
    return back + [(0.0, thick - chamfer)]


def chamfer_profile(thick: float = THICK, chamfer: float = CHAMFER) -> list:
    """The front edge: a 45 degree chamfer from the side up to the front's flat (its own skin: a crisp crease)."""
    return [(0.0, thick - chamfer), (chamfer, thick)]


def body_mesh(spec: "Spec") -> tuple[np.ndarray, list]:
    """The aluminium body as (vertices (x, y, depth), faces): back at depth 0, glass seat at depth `thick`."""
    w, h = spec.body_size
    out = lambda d: rounded_rect(w - 2 * d, h - 2 * d, spec.corner - d, spec.seg)
    verts, faces, _ = sweep(body_profile(spec.edge, spec.thick, chamfer=spec.chamfer), out)
    verts, faces = fan(verts, faces, 0, 4 * (spec.seg + 1), 0.0, up=False)
    return verts, faces


def chamfer_mesh(spec: "Spec") -> tuple[np.ndarray, list]:
    """The front chamfer and the front's flat (the flat is under the glass and the bezel print)."""
    w, h = spec.body_size
    out = lambda d: rounded_rect(w - 2 * d, h - 2 * d, spec.corner - d, spec.seg)
    verts, faces, _ = sweep(chamfer_profile(spec.thick, spec.chamfer), out)
    N = 4 * (spec.seg + 1)
    return fan(verts, faces, len(verts) - N, N, spec.thick, up=True)


def glass_mesh(spec: "Spec") -> tuple[np.ndarray, list]:
    """The glass: one skin (the top and a rounded rim down to the side), set 0.1 mm inside the body's edge."""
    w, h = spec.body_size
    inset = spec.chamfer + 0.0001
    r, t0 = spec.edge * 0.8, spec.thick + 0.0005
    t = np.linspace(0.0, math.pi / 2, 7)
    prof = [(inset, t0)] + [(inset + r - r * math.cos(a), t0 + GLASS - r + r * math.sin(a)) for a in t]
    out = lambda d: rounded_rect(w - 2 * d, h - 2 * d, spec.corner - d, spec.seg)
    verts, faces, _ = sweep(prof, out)
    N = 4 * (spec.seg + 1)
    verts, faces = fan(verts, faces, len(verts) - N, N, t0 + GLASS, up=True)
    return verts, faces


def plane_mesh(w: float, h: float, r: float, depth: float, seg: int) -> tuple[np.ndarray, list, np.ndarray]:
    """A rounded rectangle facing +depth at `depth`: (vertices, faces, uv per vertex): the planar map of the rectangle."""
    ring = rounded_rect(w, h, r, seg)
    N = len(ring)
    verts = np.vstack([np.column_stack([ring, np.full(N, depth)]), [0.0, 0.0, depth]])
    faces = [(N, i, (i + 1) % N) for i in range(N)]
    uv = np.column_stack([verts[:, 0] / w + 0.5, verts[:, 1] / h + 0.5])
    return verts, faces, uv


@dataclass
class Spec:
    """The device's dimensions (metres); the defaults are the 16:10 tablet above."""
    screen_px: tuple = SCREEN_PX
    screen_size: tuple = SCREEN_M
    bezel: float = BEZEL
    thick: float = THICK
    corner: float = CORNER
    screen_corner: float = SCREEN_CORNER
    edge: float = EDGE
    chamfer: float = CHAMFER
    seg: int = 20  # points per corner arc
    angle_boost: float = 1.4  # extra reflection at the beauty angles (x(1 + boost) from ~37 degrees off the normal; none front-on)
    coating: float = 0.6  # the glass's reflection, as a share of the plain Fresnel reflection of glass
    roughness: float = 0.30  # the aluminium's
    alu: tuple = ALU

    @property
    def body_size(self) -> tuple[float, float]:
        return self.screen_size[0] + 2 * self.bezel, self.screen_size[1] + 2 * self.bezel

    def __post_init__(self):
        sx, sy = self.screen_size
        if abs(sx / sy - self.screen_px[0] / self.screen_px[1]) > 1e-6:
            raise ValueError(f"the screen {sx} x {sy} m is not the aspect of its {self.screen_px} px: pixels would not be square")


def device_xyz(v: np.ndarray, spec: Spec) -> np.ndarray:
    """(x, b, depth) of the build (x right, b up, depth toward the viewer, the back at 0) as the device's world frame:
    x right, y = -depth (the glass faces -Y), z up, the body's middle at the origin."""
    return np.column_stack([v[:, 0], -(v[:, 2] - spec.thick / 2), v[:, 1]])


@dataclass
class Device:
    root: object
    body: object
    glass: object
    screen: object
    bezel: object
    spec: Spec
    screen_node: object = None  # the image texture node
    anchors: dict = field(default_factory=dict)

    def px_to_local(self, px: float, py: float, lift: float = 0.0006) -> tuple[float, float, float]:
        """A screen pixel (from the top-left of the 2560 x 1600 screen) on the glass, in the device's frame."""
        sx, sy = self.spec.screen_size
        u, v = px / self.spec.screen_px[0], py / self.spec.screen_px[1]
        top = self.spec.thick / 2 + 0.0005 + GLASS + lift
        return ((u - 0.5) * sx, -top, (0.5 - v) * sy)

    def px_to_world(self, px: float, py: float, lift: float = 0.0006):
        from mathutils import Vector

        return self.root.matrix_world @ Vector(self.px_to_local(px, py, lift))


def exact_colour(scene) -> None:
    """Colour management for a screen that must come out as drawn: the Standard view transform (no tone curve, no look),
    sRGB display, exposure 0, no dither."""
    vs = scene.view_settings
    vs.view_transform = "Standard"
    vs.look = "None"
    vs.exposure = 0.0
    vs.gamma = 1.0
    vs.use_curve_mapping = False
    scene.display_settings.display_device = "sRGB"
    scene.render.dither_intensity = 0.0
    scene.render.image_settings.color_management = "FOLLOW_SCENE"


# --------------------------------------------------------------------------------------------------------- Blender
def _mesh(name: str, verts, faces, uv=None, smooth=True):
    import bpy

    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    if uv is not None:
        layer = me.uv_layers.new(name="screen_uv")
        idx = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", idx)
        layer.data.foreach_set("uv", np.asarray(uv, np.float32)[idx].ravel())
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    return ob


def _nodes(mat):
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    return nt, nt.nodes, nt.links


def aluminium(spec: Spec, polished: bool = False):
    import bpy

    mat = bpy.data.materials.new("tablet_chamfer" if polished else "tablet_aluminium")
    nt, nodes, links = _nodes(mat)
    b = nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*spec.alu, 1.0)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.16 if polished else spec.roughness
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(b.outputs["BSDF"], out.inputs["Surface"])
    return mat


def bezel_ink():
    import bpy

    mat = bpy.data.materials.new("tablet_bezel")
    nt, nodes, links = _nodes(mat)
    b = nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.0005, 0.0005, 0.0005, 1.0)  # with the studio's light on it, reads about #121212
    b.inputs["Roughness"].default_value = 0.35  # satin: a faint broad sheen, not flat grey
    b.inputs["Specular IOR Level"].default_value = 0.03
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(b.outputs["BSDF"], out.inputs["Surface"])
    return mat


def glass_material(spec: Spec):
    """Transparent + Fresnel-weighted gloss: the screen at full strength behind a faint, soft reflection."""
    import bpy

    mat = bpy.data.materials.new("tablet_glass")
    nt, nodes, links = _nodes(mat)
    tr = nodes.new("ShaderNodeBsdfTransparent")
    gl = nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.03
    fr = nodes.new("ShaderNodeFresnel")
    fr.inputs["IOR"].default_value = 1.5
    # the reflection a touch stronger as the view leaves the glass's normal: nothing within ~7 degrees (front-on and the
    # frame's edges stay exact), full `boost` from ~37 degrees (the beauty angles)
    geo = nodes.new("ShaderNodeNewGeometry")
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    links.new(geo.outputs["Incoming"], dot.inputs[0])
    links.new(geo.outputs["Normal"], dot.inputs[1])
    ab = nodes.new("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    links.new(dot.outputs["Value"], ab.inputs[0])
    off = nodes.new("ShaderNodeMapRange")  # 1 - cos(theta): 0.03 .. 0.20 -> 0 .. 1 (smoothstep)
    off.interpolation_type = "SMOOTHSTEP"
    off.inputs["From Min"].default_value = 0.97
    off.inputs["From Max"].default_value = 0.80
    links.new(ab.outputs["Value"], off.inputs["Value"])
    gain = nodes.new("ShaderNodeMath")
    gain.operation = "MULTIPLY_ADD"
    gain.inputs[1].default_value = spec.angle_boost
    gain.inputs[2].default_value = 1.0
    links.new(off.outputs["Result"], gain.inputs[0])
    sc = nodes.new("ShaderNodeMath")
    sc.operation = "MULTIPLY"
    links.new(fr.outputs["Fac"], sc.inputs[0])
    sc2 = nodes.new("ShaderNodeMath")
    sc2.operation = "MULTIPLY"
    sc2.inputs[1].default_value = spec.coating
    links.new(gain.outputs["Value"], sc2.inputs[0])
    links.new(sc2.outputs["Value"], sc.inputs[1])
    col = nodes.new("ShaderNodeCombineColor")
    for k in ("Red", "Green", "Blue"):
        links.new(sc.outputs["Value"], col.inputs[k])
    links.new(col.outputs["Color"], gl.inputs["Color"])
    add = nodes.new("ShaderNodeAddShader")
    links.new(tr.outputs["BSDF"], add.inputs[0])
    links.new(gl.outputs["BSDF"], add.inputs[1])
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(add.outputs["Shader"], out.inputs["Surface"])
    return mat


def screen_material(strength: float = 1.0):
    """An emissive screen: image texture (sRGB, linear filtering, edge-clamped) on the screen's UV, Emission at 1."""
    import bpy

    mat = bpy.data.materials.new("tablet_screen")
    nt, nodes, links = _nodes(mat)
    uv = nodes.new("ShaderNodeUVMap")
    uv.uv_map = "screen_uv"
    tex = nodes.new("ShaderNodeTexImage")
    tex.interpolation = "Linear"
    tex.extension = "EXTEND"
    links.new(uv.outputs["UV"], tex.inputs["Vector"])
    em = nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    links.new(tex.outputs["Color"], em.inputs["Color"])
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat, tex


def build(spec: Spec | None = None, *, name: str = "tablet", collection=None, lift: float = 0.0):
    """Make the tablet, its middle `lift` m above z = 0 (the studio floor). Returns a Device."""
    import bpy

    spec = spec or Spec()
    coll = collection or bpy.context.scene.collection
    root = bpy.data.objects.new(name, None)
    root.empty_display_type = "PLAIN_AXES"
    root.empty_display_size = 0.05
    coll.objects.link(root)
    root.location = (0.0, 0.0, lift)

    def add(ob, mat, smooth=True):
        ob.data.materials.append(mat)
        ob.parent = root
        coll.objects.link(ob)
        return ob

    v, f = body_mesh(spec)
    body = add(_mesh(f"{name}_body", device_xyz(v, spec), f), aluminium(spec))
    cv, cf = chamfer_mesh(spec)
    add(_mesh(f"{name}_chamfer", device_xyz(cv, spec), cf), aluminium(spec, polished=True))
    # the axis map (x, b, depth) -> (x, -depth, b) keeps handedness, so the winding survives
    w, h = spec.body_size
    # the black print under the glass, a whisker inside the body's edge
    ins = 2 * (spec.chamfer + 0.0001)
    pv, pf, _ = plane_mesh(w - ins, h - ins, spec.corner - ins / 2, spec.thick + 0.0001, spec.seg)
    bez = add(_mesh(f"{name}_bezel", device_xyz(pv, spec), pf, smooth=False), bezel_ink())
    sv, sf, suv = plane_mesh(*spec.screen_size, spec.screen_corner, spec.thick + 0.00025, spec.seg)
    scr_mat, tex = screen_material()
    scr = add(_mesh(f"{name}_screen", device_xyz(sv, spec), sf, suv, smooth=False), scr_mat)
    gv, gf = glass_mesh(spec)
    gl = add(_mesh(f"{name}_glass", device_xyz(gv, spec), gf), glass_material(spec))
    for ob in (gl,):
        ob.visible_shadow = False  # a clear pane casts no shadow of its own
    dev = Device(root, body, gl, scr, bez, spec, tex)
    bpy.context.view_layer.update()  # matrix_world, for px_to_world
    return dev


# --------------------------------------------------------------------------------------------- what the screen shows
MOVIE_EXT = {".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v"}


def show(dev: Device, source, *, layer_f0: int = 0, hold: int | None = None) -> dict:
    """Put an image, a movie or an image sequence on the screen. `source` is a file (a still, or a movie), or a folder
    / first file of numbered frames (a PNG sequence: the frames of the folder in order). A movie or sequence's first frame
    shows on film frame `layer_f0` (the shot's frame numbers are film frames); with `hold` (0-based frame of the layer) that
    one frame shows on every frame of the shot. Returns {"kind", "frames", "size"}."""
    import bpy
    from pathlib import Path

    p = Path(source)
    if p.is_dir():
        files = sorted(x for x in p.iterdir() if x.suffix.lower() in (".png", ".exr", ".jpg", ".tif", ".tiff") and x.stem[-1:].isdigit())
        if not files:
            raise FileNotFoundError(f"no frames in {p}")
        p = files[0]
        kind = "SEQUENCE"
        n = len(files)
    elif p.suffix.lower() in MOVIE_EXT:
        kind, n = "MOVIE", 0
    else:
        kind, n = "FILE", 1
    if not p.exists():
        raise FileNotFoundError(f"the screen layer {p} does not exist")
    img = bpy.data.images.load(str(p), check_existing=False)
    img.source = kind if kind != "FILE" else "FILE"
    img.colorspace_settings.name = "sRGB"
    try:
        img.alpha_mode = "CHANNEL_PACKED"
    except TypeError:
        pass
    tex = dev.screen_node
    tex.image = img
    if kind != "FILE":
        u = tex.image_user
        # Blender shows file number (idx + frame_offset) of a sequence, idx = frame - frame_start + 1; a movie's frame idx. The
        # layer's frame 0 must show on film frame layer_f0, so a sequence's offset is its first file's number - 1.
        base = (int(re.search(r"(\d+)$", p.stem).group(1)) - 1) if kind == "SEQUENCE" else 0
        u.frame_start = int(layer_f0)
        u.frame_offset = base
        u.use_auto_refresh = True
        u.use_cyclic = False
        if kind == "MOVIE":
            n = img.frame_duration
        if hold is not None:
            u.frame_duration, u.frame_offset = 1, base + int(hold)
        else:
            u.frame_duration = max(n, 1)
    size = tuple(img.size)
    if size == (0, 0) and kind == "SEQUENCE":
        # a sequence reports no size until a frame is read: take it from the first file
        first = bpy.data.images.load(str(p), check_existing=False)
        size = tuple(first.size)
        bpy.data.images.remove(first)
    if size != tuple(dev.spec.screen_px):
        raise ValueError(f"the screen layer is {size[0]}x{size[1]}, the screen is exactly {dev.spec.screen_px[0]}x"
                         f"{dev.spec.screen_px[1]} px: render the layer at that size")
    return {"kind": kind, "frames": n, "size": size}
