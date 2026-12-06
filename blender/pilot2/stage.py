"""The pilot's set, "morning exam room": the tablet lies flat on a blackened-oak exam desk, as it does in an exam; a low
sun comes through a tall window on the left, so the window's frame throws crisp bars across the desk and a warm clay
plaster wall; the cool sky through the same window fills the shadows. A brass pendant (the practical) hangs out of focus
over the next desk. Indigo appears only where the app puts it (the screen, the stylus's ring): the set is warm and dark
so the near-white screen is the brightest, cleanest thing in frame.

Units are metres; the desk top is z = 0; the tablet's screen top points +Y (away from a camera on -Y).
Used by frames.py. Geometry and materials are procedural: nothing is loaded but the screenshots."""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib import device, setup  # noqa: E402
from lib.device import _mesh, _nodes  # noqa: E402

INDIGO = "#1E027F"
SUN = (1.0, 0.80, 0.60)  # ~4300 K, a low morning sun
SKY = (0.70, 0.80, 1.0)


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def principled(name, base, rough, metal=0.0, **kw):
    m = bpy.data.materials.new(name)
    nt, nodes, links = _nodes(m)
    b = nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*(lin(base) if isinstance(base, str) else base), 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for k, v in kw.items():
        b.inputs[k.replace("_", " ")].default_value = v
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(b.outputs["BSDF"], out.inputs["Surface"])
    return m, nt, b


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n


def link(nt, a, b):
    nt.links.new(a, b)


def oak():
    """Blackened oak: long straight grain (stretched noise) with darker rays, satin oil finish, a faint fine pore bump."""
    m, nt, b = principled("desk_oak", "#241C17", 0.42, Specular_IOR_Level=0.45, Coat_Weight=0.25, Coat_Roughness=0.35)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.5, 28.0, 2.5)  # grain runs along x
    link(nt, tc.outputs["Object"], mp.inputs["Vector"])
    warp = node(nt, "ShaderNodeTexNoise", Scale=3.0, Detail=4.0)
    link(nt, tc.outputs["Object"], warp.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeVectorMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = (0.0, 0.6, 0.0)
    link(nt, warp.outputs["Color"], mix.inputs[0])
    link(nt, mp.outputs["Vector"], mix.inputs[2])
    grain = node(nt, "ShaderNodeTexNoise", Scale=6.0, Detail=12.0, Roughness=0.62, Distortion=0.4)
    link(nt, mix.outputs["Vector"], grain.inputs["Vector"])
    fine = node(nt, "ShaderNodeTexNoise", Scale=900.0, Detail=2.0)
    link(nt, mp.outputs["Vector"], fine.inputs["Vector"])
    # fine growth lines and pores: tight, slightly wavy bands across the stretched grain
    lines = node(nt, "ShaderNodeTexWave", Scale=9.0, Distortion=1.5, Detail=3.0)
    lines.wave_type, lines.bands_direction, lines.wave_profile = "BANDS", "Y", "SAW"
    link(nt, mix.outputs["Vector"], lines.inputs["Vector"])
    mixl = node(nt, "ShaderNodeMix")
    mixl.data_type = "FLOAT"
    mixl.inputs["Factor"].default_value = 0.35
    link(nt, grain.outputs[0], mixl.inputs[2])
    link(nt, lines.outputs["Fac"], mixl.inputs[3])
    grain = mixl
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.30, 0.72
    ramp.color_ramp.elements[0].color = (*lin("#221914"), 1)
    ramp.color_ramp.elements[1].color = (*lin("#4A3729"), 1)
    link(nt, grain.outputs[0], ramp.inputs["Fac"])
    link(nt, ramp.outputs["Color"], b.inputs["Base Color"])
    rr = node(nt, "ShaderNodeMapRange", **{"To Min": 0.40, "To Max": 0.52})
    link(nt, grain.outputs[0], rr.inputs["Value"])
    link(nt, rr.outputs["Result"], b.inputs["Roughness"])
    add = node(nt, "ShaderNodeMath")
    add.operation = "ADD"
    link(nt, grain.outputs[0], add.inputs[0])
    link(nt, fine.outputs["Fac"], add.inputs[1])
    bump = node(nt, "ShaderNodeBump", Strength=0.03, Distance=0.0005)
    link(nt, add.outputs["Value"], bump.inputs["Height"])
    link(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def plaster():
    m, nt, b = principled("wall_plaster", "#A88F78", 0.95)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = node(nt, "ShaderNodeTexNoise", Scale=3.0, Detail=6.0, Roughness=0.55)
    n2 = node(nt, "ShaderNodeTexNoise", Scale=120.0, Detail=8.0, Roughness=0.7)
    for n in (n1, n2):
        link(nt, tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*lin("#8F7663"), 1)
    ramp.color_ramp.elements[1].color = (*lin("#B49C86"), 1)
    link(nt, n1.outputs["Fac"], ramp.inputs["Fac"])
    link(nt, ramp.outputs["Color"], b.inputs["Base Color"])
    bump = node(nt, "ShaderNodeBump", Strength=0.25, Distance=0.002)
    link(nt, n2.outputs["Fac"], bump.inputs["Height"])
    link(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def lathe(name, prof, mat, n=128, flat=None):
    """prof: [(z, r)] from the tip; a solid of revolution about +z. `flat`: clamp the body to a flat side at that share of r
    (a pencil's magnetic flat), on +x."""
    P = np.array(prof, float)
    th = np.linspace(0, 2 * math.pi, n, endpoint=False)
    V = []
    for z, r in P:
        for t in th:
            x, y = r * math.cos(t), r * math.sin(t)
            if flat and r > 0.0035:
                x = min(x, r * flat)
            V.append((x, y, z))
    F = []
    for i in range(len(P) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    ob = _mesh(name, np.array(V), F)
    ob.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def stylus():
    """A 166 mm stylus: bead-blasted silver anodised aluminium with one flat side, a polished diamond-cut chamfer at the
    back, a hairline indigo ring, and a soft white elastomer nib (1 mm tip radius) on a short tapered collar. +z runs
    from the tip to the back; the tip is at the origin."""
    body, nt, b = principled("stylus_body", lin("#B4B6BC"), 0.26, 1.0)
    fine = node(nt, "ShaderNodeTexNoise", Scale=4000.0, Detail=2.0)
    bump = node(nt, "ShaderNodeBump", Strength=0.04, Distance=0.0001)
    link(nt, fine.outputs["Fac"], bump.inputs["Height"])
    link(nt, bump.outputs["Normal"], b.inputs["Normal"])
    chamfer, _, _ = principled("stylus_chamfer", lin("#9A9CA2"), 0.12, 1.0)
    collar, _, _ = principled("stylus_collar", lin("#1A1B1E"), 0.30, 0.0, Coat_Weight=0.6)
    nib, _, _ = principled("stylus_nib", "#E9E7E2", 0.55, 0.0, Subsurface_Weight=0.2)
    ring, _, _ = principled("stylus_ring", INDIGO, 0.25, 0.0, Coat_Weight=0.8)
    R = 0.0044
    nibp = [(0.0, 0.0)] + [(0.001 - 0.001 * math.cos(a), 0.001 * math.sin(a)) for a in np.linspace(0.15, math.pi / 2, 8)] + [(0.0035, 0.00105)]
    lathe("stylus_nib", nibp, nib)
    colp = [(0.0035, 0.0011), (0.0036, 0.00135)] + [(0.0036 + 0.0154 * t, 0.00135 + (R - 0.00135) * (1 - (1 - t) ** 2.0)) for t in np.linspace(0, 1, 24)[1:]]
    lathe("stylus_collar", colp, collar)
    L = 0.166
    bp = [(0.019 + (L - 0.0035 - 0.019) * t, R) for t in np.linspace(0, 1, 30)]
    lathe("stylus_body", [(0.019, R * 0.985)] + bp, body, flat=0.88)
    ch = [(L - 0.0035, R), (L - 0.0012, R * 0.86), (L - 0.0004, R * 0.62), (L, R * 0.3), (L, 0.0)]
    lathe("stylus_chamfer", ch, chamfer)
    lathe("stylus_ring", [(0.0300, R * 1.001), (0.0302, R * 1.004), (0.0310, R * 1.004), (0.0312, R * 1.001)], ring)
    root = bpy.data.objects.new("stylus", None)
    bpy.context.scene.collection.objects.link(root)
    for o in bpy.data.objects:
        if o.name.startswith("stylus_"):
            o.parent = root
    return root


def place(ob, tip, axis, roll=0.0):
    """Tip at `tip`, the body running along `axis`; `roll` turns it about its own axis (degrees)."""
    z = Vector(axis).normalized()
    x = Vector((0, 0, 1)).cross(z)
    if x.length < 1e-4:
        x = Vector((1, 0, 0))
    x.normalize()
    y = z.cross(x)
    M = Matrix(((x.x, y.x, z.x, tip[0]), (x.y, y.y, z.y, tip[1]), (x.z, y.z, z.z, tip[2]), (0, 0, 0, 1)))
    ob.matrix_world = M @ Matrix.Rotation(math.radians(roll), 4, "Z")


def box(name, size, mat, loc, rot=0.0, bevel=0.002, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    ob.location = loc
    ob.rotation_euler[2] = math.radians(rot)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method = bevel, seg, "NONE"
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


class Stage:
    def __init__(self, screen_png, samples=256, res=(1920, 1080), tablet_at=(0.0, 0.0), tablet_rot=0.0, window_offset=(0.0, 0.0, 0.0)):
        self.window_offset = window_offset
        self.scene = setup.new_scene(res, fps=30, samples=samples, motion_blur=0, view="Standard")
        sc = self.scene
        sc.render.use_motion_blur = False
        sc.cycles.filter_width = 1.0
        sc.cycles.max_bounces = 8
        sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
        # Khronos PBR Neutral: sRGB colours below ~0.8 come out exactly as drawn (the UI), and only the sun's highlights roll off
        vs = sc.view_settings
        import os
        vs.view_transform, vs.look = os.environ.get("VIEW") or "Standard", "None"
        vs.exposure = float(os.environ.get("EXPO") or 0.0)
        sc.display_settings.display_device = "sRGB"
        self.spec = device.Spec()
        self.dev = device.build(self.spec, lift=self.spec.thick / 2 + 0.0002)
        self.dev.root.rotation_euler = (-math.pi / 2, 0, math.radians(tablet_rot))
        self.dev.root.location.x, self.dev.root.location.y = tablet_at
        bpy.context.view_layer.update()
        device.show(self.dev, screen_png)
        self._screen_exact()
        self.room()
        self.light()
        self.pen = stylus()

    def _screen_exact(self):
        """The screen at emission 1: under PBR Neutral the UI's colours stay as drawn (the white rolls off a whisker)."""
        mat = self.dev.screen.data.materials[0]
        em = next(n for n in mat.node_tree.nodes if n.type == "EMISSION")
        import os
        # under Standard the UI's white reaches #FFFFFF through the glass; the strength undoes any scene exposure
        em.inputs["Strength"].default_value = float(os.environ.get("EMIT") or 1.06) / 2 ** float(os.environ.get("EXPO") or 0.0)

    def room(self):
        oakm = oak()
        # the desk: a 1.2 x 0.7 m top, 30 mm thick, its front edge at y = -0.30 with a soft radius
        box("desk", (1.6, 0.9, 0.03), oakm, (0.05, 0.10, -0.015), bevel=0.004, seg=6)
        # the floor far below and the plaster wall 1.1 m behind
        floor, _, _ = principled("floor", "#2A2420", 0.8)
        bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -0.74))
        bpy.context.active_object.data.materials.append(floor)
        bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 1.15, 1.5), rotation=(math.pi / 2, 0, 0))
        w = bpy.context.active_object
        w.name = "wall"
        w.data.materials.append(plaster())
        # a candidate card: 0.12 x 0.075 m, off-white board, its printed panel a quiet warm grey (no text, no logo)
        card, _, _ = principled("card", "#EEEAE2", 0.85)
        ink, _, _ = principled("card_ink", "#3A332D", 0.6)
        box("card", (0.12, 0.075, 0.0006), card, (-0.27, 0.12, 0.0003), rot=-9, bevel=0.0002, seg=2)
        a = math.radians(-9)
        def on_card(dx, dy):
            return (-0.27 + dx * math.cos(a) - dy * math.sin(a), 0.12 + dx * math.sin(a) + dy * math.cos(a), 0.00064)
        box("card_photo", (0.026, 0.032, 0.00008), ink, on_card(-0.038, 0.004), rot=-9, bevel=0)
        for k, (w_, dy) in enumerate(((0.056, 0.015), (0.040, 0.005), (0.048, -0.005), (0.030, -0.015))):
            box(f"card_line{k}", (w_, 0.0035 if k == 0 else 0.0022, 0.00008), ink, on_card(-0.016 + w_ / 2, dy), rot=-9, bevel=0)
        for ob in bpy.data.objects:
            if ob.name.startswith("card"):
                for p_ in ob.data.polygons:
                    p_.use_smooth = False
        # a glass of water, upper right: clear glass with a heavy base, water to 70 %
        glass = bpy.data.materials.new("glass")
        nt, nodes, links = _nodes(glass)
        g = nodes.new("ShaderNodeBsdfPrincipled")
        g.inputs["Base Color"].default_value = (1, 1, 1, 1)
        g.inputs["Roughness"].default_value = 0.0
        g.inputs["Transmission Weight"].default_value = 1.0
        g.inputs["IOR"].default_value = 1.5
        o = nodes.new("ShaderNodeOutputMaterial")
        links.new(g.outputs["BSDF"], o.inputs["Surface"])
        r0, r1, h = 0.034, 0.038, 0.11
        prof = [(0, 0), (0, r0 - 0.002), (0.0015, r0), (h, r1), (h, r1 - 0.0022), (0.012, r0 - 0.0028), (0.012, 0.0)]
        gl = lathe("tumbler", [(z, r) for z, r in prof], glass, n=96)
        gl.location = (0.33, 0.30, 0.0)
        wt = lathe("water", [(0.0122, 0.0), (0.0122, r0 - 0.003), (0.075, r0 + (r1 - r0) * 0.68 - 0.0024), (0.075, 0.0)], glass, n=96)
        wt.location = gl.location
        # the practical: a brass pendant shade over the next desk, far back and to the right, its bulb glowing
        brass, _, _ = principled("brass", "#B8894A", 0.28, 1.0)
        shade = lathe("pendant", [(0.0, 0.0), (0.0, 0.012), (0.06, 0.016), (0.14, 0.11), (0.142, 0.112), (0.142, 0.108), (0.062, 0.013), (0.002, 0.0)], brass, n=96)
        shade.rotation_euler = (math.pi, 0, 0)
        shade.location = (0.42, 0.78, 0.50)
        bulb = bpy.data.materials.new("bulb")
        nt, nodes, links = _nodes(bulb)
        e = nodes.new("ShaderNodeEmission")
        e.inputs["Color"].default_value = (1.0, 0.62, 0.30, 1)
        e.inputs["Strength"].default_value = 40.0
        o = nodes.new("ShaderNodeOutputMaterial")
        links.new(e.outputs["Emission"], o.inputs["Surface"])
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(0.42, 0.78, 0.38))
        bpy.context.active_object.data.materials.append(bulb)
        bpy.context.active_object.visible_glossy = False  # its glare on the tablet's glass would sit on the UI
        cordm, _, _ = principled("cord", "#111111", 0.6)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.002, depth=1.4, location=(0.42, 0.78, 1.20))
        bpy.context.active_object.data.materials.append(cordm)
        world = bpy.data.worlds.new("room")
        world.use_nodes = True
        bg = world.node_tree.nodes["Background"]
        bg.inputs["Color"].default_value = (*lin("#2B241F"), 1)
        bg.inputs["Strength"].default_value = 0.25
        self.scene.world = world

    def light(self):
        # the sun: low (27 deg), from the window on the left; 0.6 deg disc for crisp but not CG-hard bars
        sd = bpy.data.lights.new("sun", "SUN")
        sd.energy, sd.color, sd.angle = 9.0, SUN, math.radians(0.6)
        sun = bpy.data.objects.new("sun", sd)
        self.scene.collection.objects.link(sun)
        d = Vector((-0.86, -0.22, 0.46)).normalized()  # toward the sun: low, from the left and a little in front
        sun.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        self.sun_dir = d
        # the window: a frame of four panes (mullions 45 mm) 1.4 m out toward the sun, unseen by the camera
        frame, _, _ = principled("window_frame", "#000000", 1.0)
        c = Vector((0.0, 0.0, 0.0)) + d * 1.4
        W, H, bar = 0.9, 1.1, 0.040  # the opening, and its glazing bars
        parts = [((bar, 0.02, H), (0, 0, 0)), ((W, 0.02, bar), (0, 0, 0.12))]  # a cross: one upright, one transom
        J = 3.0  # the wall round the opening
        parts += [((J, 0.03, J), (0, 0, H / 2 + J / 2)), ((J, 0.03, J), (0, 0, -H / 2 - J / 2)),
                  ((J, 0.03, H), (W / 2 + J / 2, 0, 0)), ((J, 0.03, H), (-W / 2 - J / 2, 0, 0))]
        rot = (d).to_track_quat("Y", "Z")
        root = bpy.data.objects.new("window", None)
        self.scene.collection.objects.link(root)
        root.location = c + rot @ Vector(self.window_offset)
        root.rotation_euler = rot.to_euler()
        for k, (size, loc) in enumerate(parts):
            ob = box(f"window{k}", size, frame, loc, bevel=0)
            ob.parent = root
            ob.visible_camera = False
            ob.visible_glossy = False
            ob.visible_diffuse = False
        # the window as the stylus and the glass see it: a bright pane in the opening, for reflections only (glossy rays)
        pane = bpy.data.materials.new("window_pane")
        nt, nodes, links = _nodes(pane)
        e = nodes.new("ShaderNodeEmission")
        e.inputs["Color"].default_value = (*[0.5 * a + 0.5 * b for a, b in zip(SUN, SKY)], 1)
        e.inputs["Strength"].default_value = 20.0
        o = nodes.new("ShaderNodeOutputMaterial")
        links.new(e.outputs["Emission"], o.inputs["Surface"])
        pv = box("window_glow", (W, 0.001, H), pane, (0, 0.06, 0), bevel=0)
        pv.parent = root
        pv.visible_camera = pv.visible_diffuse = pv.visible_shadow = pv.visible_transmission = False
        # the sky through the same window: a big cool area light behind the window, soft fill on the shadow side
        ld = bpy.data.lights.new("sky", "AREA")
        ld.shape, ld.size, ld.size_y, ld.energy, ld.color = "RECTANGLE", 1.4, 1.6, float(__import__("os").environ.get("SKYW") or 25.0), SKY
        sky = bpy.data.objects.new("sky", ld)
        self.scene.collection.objects.link(sky)
        sky.location = d * 1.6 + d.to_track_quat("Y", "Z") @ Vector(self.window_offset)
        sky.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        sky.visible_camera = False
        sky.visible_glossy = False
        # the room's bounce from the right (warm, very low): keeps the stylus's right side from going to black
        ld = bpy.data.lights.new("bounce", "AREA")
        ld.shape, ld.size, ld.energy, ld.color = "SQUARE", 1.2, 8.0, (1.0, 0.86, 0.72)
        b = bpy.data.objects.new("bounce", ld)
        self.scene.collection.objects.link(b)
        b.location = (1.0, -0.6, 0.5)
        b.rotation_euler = (Vector((0, 0, 0.05)) - b.location).to_track_quat("-Z", "Y").to_euler()
        b.visible_camera = False
        b.visible_glossy = False

    def camera(self, loc, target, lens, fstop=None, focus=None, shift=(0.0, 0.0), roll=0.0):
        cd = bpy.data.cameras.new("cam")
        cd.sensor_width, cd.sensor_fit, cd.lens = 36.0, "HORIZONTAL", lens
        cd.clip_start, cd.clip_end = 0.005, 30.0
        cd.shift_x, cd.shift_y = shift
        if fstop:
            cd.dof.use_dof = True
            cd.dof.aperture_fstop = fstop
            cd.dof.aperture_blades = 9
            cd.dof.focus_distance = (Vector(focus if focus is not None else target) - Vector(loc)).length
        ob = bpy.data.objects.new("cam", cd)
        self.scene.collection.objects.link(ob)
        ob.location = loc
        q = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y")
        ob.rotation_euler = (q @ Matrix.Rotation(math.radians(roll), 3, "Z").to_quaternion()).to_euler()
        self.scene.camera = ob
        return ob

    def px(self, x, y, lift=0.0):
        return self.dev.px_to_world(x, y, lift)

    def render(self, path):
        self.scene.render.filepath = str(path)
        self.scene.render.image_settings.file_format = "PNG"
        self.scene.render.image_settings.color_depth = "8"
        bpy.ops.render.render(write_still=True)
