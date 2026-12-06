"""The `pen` shot (scene `pen`, 43.454 - 54.634 s): a stylus, the tablet, a desk and a chair in the light studio, joined by a thin
ink line that draws on: pen -> tablet at 'paired', tablet -> seat at 'tablet', the pen wanders off and the trace draws back from
its new place to the tablet at 'exactly'. Composition sits right of centre (the engine's text column is on the left)."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

F0, F1 = 1304, 1640
SHOT = {"frames": [F0, F1], "track": ["pen", "tablet", "seat", "focus"], "look": [1310, 1380, 1480, 1560, 1617]}

# word times (s), data/vo.json scene 'pen'
T = {"paired": 44.40, "tablet": 46.40, "seat": 47.09, "accidentally": 48.83, "wanders": 50.51, "exactly": 52.64, "seat2": 53.43}


def build(ctx):
    import bpy
    from mathutils import Vector

    from lib import device, screenrig, studio

    import pen_objects as po

    scene = ctx.scene
    screenrig.look(scene)
    f = ctx.frame
    top_z = 0.74
    st = studio.build(floor_z=0.0, target=(0.05, -0.3, 0.72), shadow=0.45, power=0.16)

    # --- the desk, the tablet on it, the chair
    po.build_desk(top_z, (0.64, 0.44), (0.0, 0.0))
    spec = device.Spec()
    dev = device.build(spec, lift=0.0)
    device.show(dev, Path(ctx.film.root) / "assets/shots/w2-01-writing.png")
    dev.root.rotation_euler = (-math.pi / 2, 0.0, math.radians(-7.0))
    dev.root.location = (0.065, 0.03, top_z + spec.thick / 2 + 0.0004)
    bpy.context.view_layer.update()
    chair, tag = po.build_chair((0.17, -0.20, 0.0), yaw=math.radians(5.0))
    bpy.context.view_layer.update()

    # --- the stylus (lies left of the tablet, pointing a little up the desk)
    rest = Vector((-0.20, -0.07, top_z + 0.0043))
    away = Vector((-0.20, 0.14, top_z + 0.0043))
    yaw0, yaw1 = math.radians(64.0), math.radians(82.0)
    pen = po.build_stylus(rest, yaw0)
    pen_mid = po.empty("pen", (0, 0, 0.002), parent=pen)
    for (fr, loc, yaw) in ((F0 - 1, rest, yaw0), (f(T["accidentally"]), rest, yaw0)):
        po.key_loc(pen, fr, loc, (0, 0, yaw))
    # a small lift and settle at 'accidentally'
    a = f(T["accidentally"])
    po.key_loc(pen, a + 5, rest + Vector((0, 0, 0.005)), (0, math.radians(-3), yaw0))
    po.key_loc(pen, a + 14, rest, (0, 0, yaw0))
    w0, w1 = f(T["wanders"]), f(T["wanders"]) + 54
    po.key_loc(pen, w0, rest, (0, 0, yaw0))
    po.key_loc(pen, w1, away, (0, 0, yaw1))
    po.key_loc(pen, F1, away, (0, 0, yaw1))

    # --- the line's ends
    def on_tablet(px, py, rise=0.010):
        p = dev.px_to_world(px, py)
        return Vector((p.x, p.y, p.z + rise))

    t_left = on_tablet(-26, 800)
    t_right = on_tablet(2586, 900)
    seat_pt = Vector(tag.matrix_world.translation) + Vector((0.0, 0.0, 0.034))
    p_rest = rest + Vector((0, 0, 0.010))
    p_away = away + Vector((0, 0, 0.010))
    ink = po.ink_emission()
    # line 1: pen (at rest) -> tablet; draws at 'paired', retracts towards the tablet as the pen wanders off
    l1 = po.ink_line("line_pen_tablet", po.bezier_arc(p_rest, t_left, 0.030), mat=ink)
    c1 = l1.data
    po.key_prop(c1, "bevel_factor_end", F0 - 1, 0.0)
    po.key_prop(c1, "bevel_factor_end", f(T["paired"]), 0.0)
    po.key_prop(c1, "bevel_factor_end", f(T["paired"]) + 21, 1.0)
    po.key_prop(c1, "bevel_factor_start", F0 - 1, 0.0)
    po.key_prop(c1, "bevel_factor_start", w0, 0.0)
    po.key_prop(c1, "bevel_factor_start", w0 + 16, 1.0)
    # line 2: tablet -> seat tag, draws from 'tablet' over 0.8 s
    l2 = po.ink_line("line_tablet_seat", po.bezier_arc(t_right, seat_pt, 0.11, 96), mat=ink)
    c2 = l2.data
    po.key_prop(c2, "bevel_factor_end", F0 - 1, 0.0)
    po.key_prop(c2, "bevel_factor_end", f(T["tablet"]), 0.0)
    po.key_prop(c2, "bevel_factor_end", f(T["tablet"]) + 24, 1.0)
    # line 3: the trace, from the pen's new place back to the tablet, at 'exactly'
    l3 = po.ink_line("line_trace", po.bezier_arc(p_away, t_left, 0.040), mat=ink)
    c3 = l3.data
    po.key_prop(c3, "bevel_factor_end", F0 - 1, 0.0)
    po.key_prop(c3, "bevel_factor_end", f(T["exactly"]), 0.0)
    po.key_prop(c3, "bevel_factor_end", f(T["seat2"]), 1.0)

    # --- tracked points
    tab = po.empty("tablet", (0, 0, 0), size=0.01)
    c = dev.px_to_world(1280, 800)
    tab.location = (c.x, c.y, c.z + 0.045)
    foc = po.empty("focus", (0.05, -0.08, top_z + 0.02), size=0.01)

    # --- camera: from above and in front, a calm push and a little orbit; right of centre by a lens shift
    def pos(az, el, dist, tgt):
        a, e = math.radians(az), math.radians(el)
        return (tgt[0] + dist * math.sin(a) * math.cos(e), tgt[1] - dist * math.cos(a) * math.cos(e), tgt[2] + dist * math.sin(e))

    tgt = (0.0, -0.13, 0.73)
    keys = [
        (F0 - 1, pos(-20, 36, 2.05, tgt), tgt),
        (f(T["seat"]) + 40, pos(-14, 37, 1.92, tgt), tgt),
        (F1, pos(-9, 38, 1.84, tgt), tgt),
    ]
    po.key_camera(scene, keys, lens=55.0, fstop=10.0, shift_x=-0.19, shift_y=0.0)
