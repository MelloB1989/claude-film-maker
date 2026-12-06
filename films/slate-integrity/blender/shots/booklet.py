"""The `booklet` shot (scene `marking`, 99.347 - 110.457 s): a stapled paper answer booklet printed 'Booklet 12' on the light
studio's ground, a plain pen beside it. The camera starts high and eases in to a medium close-up on the title by the word
'booklet' and holds; the booklet turns a few degrees, very slowly. The composition sits right of centre (the engine's text
column is on the left)."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

F0, F1 = 2981, 3314
SHOT = {"frames": [F0, F1], "track": ["title", "focus"], "look": [2990, 3050, 3084, 3115, 3200]}

BOOKLET_WORD = 102.78  # 'booklet' in data/vo.json


def build(ctx):
    import bpy

    from lib import screenrig, studio

    import booklet_objects as bo
    import pen_objects as po

    scene = ctx.scene
    screenrig.look(scene)
    f = ctx.frame
    studio.build(floor_z=0.0, target=(0.0, 0.0, 0.01), shadow=0.55, reach=0.06, power=0.16)
    root, title = bo.build_booklet((0.0, 0.0, 0.0), math.radians(7.0))
    pen = bo.build_pen((0.045, -0.190, 0.0049), math.radians(5.0))
    # a very slow turn of the booklet
    po.key_loc(root, F0 - 1, (0, 0, 0), (0, 0, math.radians(7.0)))
    po.key_loc(root, F1, (0, 0, 0), (0, 0, math.radians(1.5)))
    bpy.context.view_layer.update()

    foc = po.empty("focus", (0.01, 0.02, bo.TOP), size=0.01)

    def pos(az, el, dist, tgt):
        a, e = math.radians(az), math.radians(el)
        return (tgt[0] + dist * math.sin(a) * math.cos(e), tgt[1] - dist * math.cos(a) * math.cos(e), tgt[2] + dist * math.sin(e))

    t0 = (0.0, 0.02, bo.TOP)
    t1 = (0.0, -0.045, bo.TOP)
    fb = f(BOOKLET_WORD)
    keys = [
        (F0 - 1, pos(-20, 55, 1.30, t0), t0),
        (fb, pos(-9, 50, 0.82, t1), t1),
        (F1, pos(-7, 50, 0.78, t1), t1),
    ]
    po.key_camera(scene, keys, lens=50.0, fstop=8.0, shift_x=-0.15, shift_y=0.0)
