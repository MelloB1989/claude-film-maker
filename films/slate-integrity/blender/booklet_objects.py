"""The paper answer booklet of the `booklet` shot, and a plain pen: an A4 stapled booklet (a warm off-white cover that lies
very slightly bowed with a soft crease near the spine, a block of loose-edged sheets, two staples) printed with
'Answer booklet', 'Booklet 12' and ruled lines. Geometry in metres, the booklet's middle at its root's origin, the cover's top
face at z = TOP."""
from __future__ import annotations

import math
import random

import pen_objects as po

W, H = 0.2100, 0.2970  # A4, x across, y up the page
SHEETS = 22
SHEET_T = 0.00016
COVER_T = 0.00045
TOP = SHEETS * SHEET_T + 2 * COVER_T + 0.0004  # the cover's top face above the root's origin plane (the ground)


def cover_mesh(name, mat, parent):
    import bmesh
    import bpy
    import numpy as np

    nx, ny = 90, 126
    xs = np.linspace(-W / 2 - 0.0008, W / 2 + 0.0008, nx)
    ys = np.linspace(-H / 2 - 0.0008, H / 2 + 0.0008, ny)
    X, Y = np.meshgrid(xs, ys)
    # the cover lifts a hair at the far edges, and has a soft crease 11 mm in from the spine
    Z = 0.00012 * (np.maximum(X - 0.02, 0) / (W / 2)) ** 2 + 0.0001 * (np.maximum(Y - 0.10, 0) / (H / 2)) ** 2
    Z -= 0.00028 * np.exp(-(((X + W / 2 - 0.011) / 0.0022) ** 2))
    verts = [(float(x), float(y), float(z)) for x, y, z in zip(X.ravel(), Y.ravel(), Z.ravel())]
    faces = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    me.shade_smooth()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    po.link(ob, parent=parent)
    sol = ob.modifiers.new("solid", "SOLIDIFY")
    sol.thickness = COVER_T
    sol.offset = -1.0
    return ob


def build_booklet(root_loc=(0, 0, 0), yaw=0.0):
    """Returns (root, title_empty)."""
    import bpy

    root = bpy.data.objects.new("booklet", None)
    root.empty_display_size = 0.05
    root.location = root_loc
    root.rotation_euler = (0, 0, yaw)
    po.link(root)
    cover_m = po.material("cover_paper", "#E7E7E2", 0.82, 0.0, 0.2)
    paper_m = po.material("sheet_paper", "#E2E2DD", 0.9, 0.0, 0.15)
    rnd = random.Random(12)
    z = 0.00006
    # back cover and the sheets, each a hair off its neighbour so the page block's edges read as paper
    po.rbox("back_cover", (W + 0.001, H + 0.001, COVER_T), (0, 0, z + COVER_T / 2), 0.00012, cover_m, 1, parent=root)
    z += COVER_T
    for i in range(SHEETS):
        dx, dy = rnd.uniform(-0.0006, 0.0006), rnd.uniform(-0.0005, 0.0005)
        w, h = W - 0.0035 + rnd.uniform(-0.0007, 0.0007), H - 0.0035 + rnd.uniform(-0.0007, 0.0007)
        t = SHEET_T * rnd.uniform(0.96, 1.05)
        po.rbox(f"sheet{i}", (w, h, t), (dx + 0.0008, dy, z + t / 2), 0.00004, paper_m, 1, parent=root)
        z += t + 0.00001
    z += 0.0004
    cover = cover_mesh("cover", cover_m, root)
    cover.location = (0, 0, z)
    top = z
    # staples: two bars with a crown, 8 mm in from the spine edge, their crowns along the spine
    st_m = po.material("staple", "#B9B9BD", 0.28, 1.0, 0.6)
    for y in (-0.082, 0.082):
        po.rbox("staple", (0.0011, 0.0125, 0.00055), (-W / 2 + 0.0095, y, top + 0.00022), 0.00018, st_m, 2, parent=root)
    # print: flat type and rules just above the paper
    ink = po.material("print_ink", po.INK, 0.9, 0.0, 0.1)
    sec = po.material("print_secondary", po.SECONDARY, 0.9, 0.0, 0.1)
    pz = top + 0.00022
    f500, f700 = po.load_font(500), po.load_font(700)
    # keep the print clear of the spine band and the staples
    x0 = -0.074
    po.flat_text("t_kind", "Answer booklet", 0.0105, (x0 + 0.010, 0.1175, pz), f500, sec, "LEFT", root)
    rule_w = 0.152
    po.rbox("rule_top", (rule_w, 0.00045, 0.00004), (x0 + 0.010 + rule_w / 2, 0.1045, pz - 0.00002), 0, ink, 1, parent=root)
    title = po.flat_text("t_title", "Booklet 12", 0.0335, (0.0105, 0.022, pz), f700, ink, "CENTER", root)
    for y in (-0.082, -0.103):
        po.rbox("rule_line", (rule_w, 0.00035, 0.00004), (x0 + 0.010 + rule_w / 2, y, pz - 0.00002), 0, sec, 1, parent=root)
    tag = po.empty("title", (0.0105, 0.022, pz + 0.01), parent=root)
    return root, tag


def build_pen(loc, yaw):
    """A plain dark ballpoint lying on the ground: a barrel with a grip band, a metal tip cone and a flat clip."""
    import bpy

    root = bpy.data.objects.new("marking_pen", None)
    root.location = loc
    root.rotation_euler = (0, 0, yaw)
    po.link(root)
    R = 0.0047
    barrel = po.material("pen_barrel", "#2C2C2F", 0.38, 0.0, 0.5)
    metal = po.material("pen_metal", "#B9B9BE", 0.28, 1.0, 0.5)
    grip = po.material("pen_grip", "#1D1D1F", 0.7, 0.0, 0.2)
    prof = [(-0.0705, 0.0), (-0.0702, 0.0004), (-0.0690, 0.0012), (-0.0620, 0.0030), (-0.0540, 0.0042)]
    po.revolve("pen_tip", prof + [(-0.0525, 0.0042), (-0.0525, 0.0)], 40, metal, root)
    body = [(-0.0525, 0.0), (-0.0525, R * 0.95), (-0.0420, R * 0.95), (-0.0415, R), (0.062, R)]
    for i in range(1, 7):
        a = (math.pi / 2) * i / 6
        body.append((0.062 + R * math.sin(a), R * math.cos(a)))
    body[-1] = (body[-1][0], 0.0)
    po.revolve("pen_body", body, 56, barrel, root)
    po.revolve("pen_grip", [(-0.0525, 0.0), (-0.0525, R * 0.99), (-0.0300, R * 0.99), (-0.0300, 0.0)], 56, grip, root)
    po.rbox("pen_clip", (0.0380, 0.0016, 0.0009), (0.043, 0.0, R + 0.0006), 0.0003, metal, 2, parent=root)
    return root
