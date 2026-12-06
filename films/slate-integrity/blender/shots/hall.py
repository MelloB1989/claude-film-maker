"""The exam hall (scenes `bluetooth` and `phones`, 54.634 s to 72.069 s): a clean hall in the light palette, white desks with a
tablet on each, soft daylight from tall windows. The camera starts wide and high, glides to seat C4 (earbuds near the
tablet) by 'Earbuds', holds, then glides to seat D2 (a phone by the tablet) by 'a phone near' and holds.

Tracked: c4_tl/tr/bl/br and d2_tl/tr/bl/br, the corners of a rectangle on the desk top round the tablet and the small
object (the engine draws the 2 px box on their hull), and `focus`. Nothing else is in the frame: no haze, bokeh, glow or
grain. Objects are in blender/../hall_objects.py."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

F0, F1 = 1640, 2163  # ceil(54.634 * 30), ceil(72.069 * 30)
CORNERS = ("tl", "tr", "bl", "br")
SHOT = {
    "scene": "bluetooth",
    "frames": [F0, F1],
    "track": ["focus"] + [f"{s}_{c}" for s in ("c4", "d2") for c in CORNERS],
    "look": [1656, 1860, 2115],
}

T_EARBUDS, T_PHONE = 57.68, 69.92  # 'Earbuds' (bluetooth), 'a phone near' (phones)
T_PHONES = 65.634  # the scene `phones` starts


def build(ctx):
    import bpy
    from mathutils import Vector

    import hall_objects as H
    from lib import device, screenrig

    scene = ctx.scene
    screenrig.look(scene)
    c = scene.cycles
    c.diffuse_bounces, c.max_bounces, c.glossy_bounces = 4, 10, 4  # a room needs its light to bounce
    coll = scene.collection

    # the world: dark outside the windows' panes (they are the sky); a faint white ambient
    w = bpy.data.worlds.new("hall_world")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = 0.05

    H.room(coll)

    # the tablets: one real device (the writing screen on it), the rest instances that share its geometry
    spec = device.Spec()
    master = device.build(spec)
    device.show(master, ctx.film.root / "assets" / "shots" / "w2-01-writing.png")
    first = True
    for ri, row in enumerate(H.ROWS):
        for seat in range(1, H.SEATS + 1):
            H.desk(row, seat, coll)
            jitter = ((ri * 7 + seat * 13) % 9 - 4) * 0.8  # a degree or three of yaw, so they are not ruled
            H.tablet_on_desk(row, seat, master, first, coll, jitter)
            first = False

    # the small things: earbuds at C4, a phone at D2
    cx, cy, zt = H.desk_pos("C", 4)
    dx, dy, _ = H.desk_pos("D", 2)
    H.earbuds((cx + 0.215, cy - 0.075, zt), 18, coll)
    H.phone((dx + 0.235, dy - 0.02, zt), -14, coll)

    # the tracked rectangles (true corners of a rectangle on the desk top; top = far side, +y)
    def corners(name, x, y):
        hx, hy, ox, oy = 0.25, 0.135, 0.07, -0.03
        for k, (sx, sy) in zip(CORNERS, ((-1, 1), (1, 1), (-1, -1), (1, -1))):
            e = bpy.data.objects.new(f"{name}_{k}", None)
            e.location = (x + ox + sx * hx, y + oy + sy * hy, zt + 0.0005)
            e.empty_display_size = 0.01
            coll.objects.link(e)

    corners("c4", cx, cy)
    corners("d2", dx, dy)

    # the camera: wide and high from behind-left, to C4, a hold, a glide to D2, a hold
    def med(x, y, k=1.0):
        t = Vector((x + 0.05, y, zt))
        return {"pos": tuple(t + Vector((-0.42, -0.72, 0.68)) * k), "target": tuple(t), "lens": 40.0}

    wide = {"pos": (-5.4, -5.3, 3.2), "target": (0.1, 0.0, 0.55), "lens": 27.0}
    wps = [
        {"t": 54.634, **wide},
        {"t": 55.1, **wide},
        {"t": T_EARBUDS, **med(cx, cy)},
        {"t": T_PHONES, **med(cx, cy, 0.95)},
        {"t": T_PHONES + 0.3, **med(cx, cy, 0.95)},
        {"t": T_PHONE, **med(dx, dy)},
        {"t": 72.069 + 1.5, **med(dx, dy, 0.95)},
    ]
    cam_data = bpy.data.cameras.new("cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.clip_start, cam_data.clip_end = 0.05, 60.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 14.0
    cam = bpy.data.objects.new("camera", cam_data)
    coll.objects.link(cam)
    scene.camera = cam
    focus = bpy.data.objects.new("focus", None)
    focus.empty_display_size = 0.01
    coll.objects.link(focus)
    prev = None
    for f in range(F0 - 1, F1 + 1):
        p = H.waypoint_at(wps, ctx.time(f))
        pos, tgt = Vector(p["pos"]), Vector(p["target"])
        cam.location = pos
        q = (tgt - pos).to_track_quat("-Z", "Y")
        eul = q.to_euler("XYZ", prev) if prev is not None else q.to_euler("XYZ")
        cam.rotation_euler = eul
        prev = eul
        cam_data.lens = p["lens"]
        cam_data.dof.focus_distance = (tgt - pos).length
        focus.location = tgt
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cam_data.keyframe_insert("lens", frame=f)
        cam_data.dof.keyframe_insert("focus_distance", frame=f)
        focus.keyframe_insert("location", frame=f)
    bpy.context.view_layer.update()
