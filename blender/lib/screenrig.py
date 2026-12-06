"""The shared rig of the tablet films: the device in the studio, the screen layer on its screen, a physical camera that
follows the film's camera path, tracked points for the engine's overlays, and the opening and ending beauty shots.

What a film hands over (docs/ADOPTION-TABLET.md has the commands):
  the screen layer   a movie (or numbered PNG frames, or one image) of exactly 2560 x 1600: the UI and nothing else; frame
                     n of the layer is film frame n (`layer_f0`, default 0).
  data/camera.json   {"fps", "frames": [{"f", "t", "scene", "card": "open" | "end" | null, "zoom", "focus": [x, y]}, ...]}
                     one entry per film frame. `focus` is the screen pixel at the middle of the picture; zoom 1.0 = the
                     whole tablet in frame. An entry may add "orbit" (degrees, the camera swung round the focus point to
                     the viewer's right, 0 = straight on) and "tilt" (degrees up); the beauty shots set them themselves.
  data/overlays.json optional: {"highlights_and_labels": [{"kind": "highlight", "box": [x, y, w, h], ...}]}: each
                     highlight's corners become tracked points `hl<i>_tl` and `hl<i>_br` (the box as the screen layer
                     draws it, with its padding), so a label can sit on it.
The `card` frames (the opening and end cards) are the beauty shots; the other frames are the screen shot.

The camera. A physical camera, 36 mm sensor fit to the frame's width: the lens is 50 mm at zoom 1 and eases up to 85 mm
by zoom 3, and the camera's distance is set so the picture is `zoom` times the size of zoom 1 (the tablet's body
spanning `FRAME_SHARE` of the frame's width at zoom 1). It looks straight at the focus point on the glass (orbit 0: the
screen is square to the lens, so the UI is not in perspective) from `orbit` / `tilt` round it. Depth of field (f/`FSTOP`, focused on the focus point) is for the beauty shots only: the screen shot has none, no
motion blur, and stays within MAX_OFF_AXIS degrees of the screen's normal, so the UI is tack sharp in every push-in.

The maths (`lens_for`, `distance_for`, `camera_pose`, `beauty`, `read_camera`, `card_span`) is numpy only (tested
without Blender); the builders import bpy.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

SENSOR = 36.0  # mm, fit to the frame's width
FRAME_SHARE = 0.60  # the tablet's body spans this share of the frame's width at zoom 1
FSTOP = 7.1
HL_PAD = 14.0  # screen px: the padding of a highlight box in the screen layer (the box is drawn this far outside the control)


# ------------------------------------------------------------------------------------------------------ the camera
def smoothstep(x: float) -> float:
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def lens_for(zoom: float) -> float:
    """The lens, mm: 50 at zoom 1 (and below), easing to 85 by zoom 3."""
    return 50.0 + 35.0 * smoothstep((zoom - 1.0) / 2.0)


def distance_for(zoom: float, body_width: float, lens: float | None = None) -> float:
    """The camera's distance from the glass, m, that makes the body span FRAME_SHARE x zoom of the frame's width."""
    f = lens_for(zoom) if lens is None else lens
    return f * body_width / (SENSOR * FRAME_SHARE * zoom)


def camera_pose(focus_world, zoom: float, body_width: float, orbit: float = 0.0, tilt: float = 0.0) -> dict:
    """The camera for a focus point on the glass: its position, its 3x3 rotation (columns: right, up, back, the Blender
    camera looking down -Z with +Y up), the lens in mm and the focus distance in m. `orbit` degrees swings the camera round
    the vertical axis through the point to the viewer's right, `tilt` degrees raises it."""
    lens = lens_for(zoom)
    d = distance_for(zoom, body_width, lens)
    o, t = math.radians(orbit), math.radians(tilt)
    u = np.array([math.sin(o) * math.cos(t), -math.cos(o) * math.cos(t), math.sin(t)])  # from the point to the camera
    p = np.asarray(focus_world, float) + d * u
    back = u
    right = np.cross([0.0, 0.0, 1.0], back)
    right /= np.linalg.norm(right)
    up = np.cross(back, right)
    return {"location": p, "rotation": np.column_stack([right, up, back]), "lens": lens, "distance": d}


# -------------------------------------------------------------------------------------------------- the film's data
def read_camera(path: Path) -> list[dict]:
    """The camera path's frames (data/camera.json): sorted by `f`, each with f, zoom, focus (x, y), card, and optional orbit and tilt.
    Checked: one entry per film frame, no gap."""
    doc = json.loads(Path(path).read_text())
    frames = doc["frames"] if isinstance(doc, dict) else doc
    fps = float(doc.get("fps", 30)) if isinstance(doc, dict) else 30.0
    out = []
    for e in frames:
        zx, fx = float(e["zoom"]), e["focus"]
        if not zx > 0 or len(fx) != 2:
            raise ValueError(f"camera frame {e.get('f')}: zoom {e['zoom']!r} and focus {fx!r} must be a positive number and [x, y]")
        out.append({"f": int(e["f"]), "zoom": zx, "focus": (float(fx[0]), float(fx[1])), "card": e.get("card"),
                    "t": float(e.get("t", int(e["f"]) / fps)), "orbit": float(e.get("orbit", 0.0)), "tilt": float(e.get("tilt", 0.0)), "scene": e.get("scene", "")})
    out.sort(key=lambda e: e["f"])
    for a, b in zip(out, out[1:]):
        if b["f"] != a["f"] + 1:
            raise ValueError(f"the camera path jumps from frame {a['f']} to {b['f']}: one entry per film frame")
    return out


def card_span(frames: list[dict], kind: str | None) -> tuple[int, int]:
    """[f0, f1) of the film frames whose `card` is `kind` ('open' | 'end'), or, for None, of the frames that are no card.
    The span must be one run."""
    fs = [e["f"] for e in frames if e["card"] == kind]
    if not fs:
        raise ValueError(f"no frame of the camera path has card {kind!r}")
    if fs[-1] - fs[0] + 1 != len(fs):
        raise ValueError(f"the frames with card {kind!r} are not one run ({fs[0]}..{fs[-1]}, {len(fs)} frames)")
    return fs[0], fs[-1] + 1


def read_highlights(path: Path | None) -> list[dict]:
    """The highlight boxes of data/overlays.json in order ([] if there is no file): {"i", "box", "from", "to"}."""
    if path is None or not Path(path).exists():
        return []
    doc = json.loads(Path(path).read_text())
    items = doc.get("highlights_and_labels", [])
    return [{"i": i, "box": [float(v) for v in h["box"]], "from": h.get("from"), "to": h.get("to")}
            for i, h in enumerate(h for h in items if h.get("kind") == "highlight")]


def anchor_points(highlights: list[dict], pad: float = HL_PAD) -> dict:
    """Tracked points (screen px) for the highlights: hl<i>_tl and hl<i>_br, the drawn box's corners."""
    pts = {}
    for h in highlights:
        x, y, w, hh = h["box"]
        pts[f"hl{h['i']}_tl"] = (x - pad, y - pad)
        pts[f"hl{h['i']}_br"] = (x + w + pad, y + hh + pad)
    return pts


def quiet_frame(path: list[dict], highlights: list[dict], start: int, step: int, *, margin: float = 0.4) -> int:
    """The film frame the opening / end card's tablet shows: `start` (the first or last frame of the screen shot), moved
    by `step` (+1 / -1) into the screen shot until no highlight is on (or within `margin` s of) it, so the card shows the
    UI plain: a highlight box is for the screen shot's story and must not outline a header on a beauty shot."""
    by_f = {e["f"]: e for e in path}
    f = start
    while f in by_f and by_f[f].get("card") is None:
        t = by_f[f]["t"]
        if not any(h["from"] - margin <= t < h["to"] + margin for h in highlights):
            return f
        f += step
    return start


def beauty(kind: str, n: int) -> list[dict]:
    """The camera for an opening or an end card of `n` frames: dicts of zoom, focus, orbit, tilt, ending on the front view.
    'open': a slow reveal, the camera swinging in from the right and above to straight on, while it settles back.
    'end': a short drift onto the front view, then a hold, the tablet at rest."""
    def ease_out(x):  # a long, gentle arrival
        return 1 - (1 - min(max(x, 0.0), 1.0)) ** 4

    out = []
    for i in range(n):
        x = i / max(n - 1, 1)
        if kind == "open":
            e = ease_out(x)
            out.append({"zoom": 0.80 + 0.20 * e, "focus": (1280.0, 800.0), "orbit": 34.0 * (1 - e), "tilt": 7.0 * (1 - e)})
        elif kind == "end":
            e = ease_out(min(x / 0.7, 1.0))
            out.append({"zoom": 1.0 + 0.10 * (1 - e), "focus": (1280.0, 800.0), "orbit": -16.0 * (1 - e), "tilt": 4.0 * (1 - e)})
        else:
            raise ValueError(f"beauty kind {kind!r}: 'open' or 'end'")
    return out


def sample(path: list[dict], f: int) -> dict:
    """The path's entry at film frame f, held at either end (the frame before the first and after the last are the first
    and the last, so motion blur at the ends matches the middle)."""
    return path[min(max(f - path[0]["f"], 0), len(path) - 1)]


# ------------------------------------------------------------------------------------------------------ Blender side
def optix_denoiser_ok() -> bool:
    """Whether to use the OptiX denoiser: only when $FILM_DENOISER=OPTIX. Blender 5.2.2 on the farm's L4 box (driver 595) fails
    with "Failed to create OptiX denoiser", so the default is OpenImageDenoise on the GPU, the same denoiser as the CPU's."""
    import os

    return os.environ.get("FILM_DENOISER", "").upper() == "OPTIX"


def look(scene):
    """The scene's settings for the tablet look: the exact colour management, a flat Cycles with the denoiser the GPU has."""
    from . import device

    device.exact_colour(scene)
    r = scene.render
    r.filter_size = 1.0  # crisper type than the default 1.5 px
    r.use_motion_blur = True
    c = getattr(scene, "cycles", None)
    if c is not None and r.engine == "CYCLES":
        c.transparent_max_bounces = 12
        c.max_bounces = 8
        c.glossy_bounces = 4
        c.diffuse_bounces = 2
        c.transmission_bounces = 2
        c.caustics_reflective = False
        c.caustics_refractive = False
        import bpy

        prefs = bpy.context.preferences.addons["cycles"].preferences
        if c.device == "GPU" and prefs.compute_device_type == "OPTIX" and optix_denoiser_ok():
            c.denoiser = "OPTIX"
            c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        else:
            c.denoiser = "OPENIMAGEDENOISE"


MAX_OFF_AXIS = 3.0  # degrees: the most a screen shot's camera leaves the screen's normal


def make_camera(scene, dev, path: list[dict], f0: int, f1: int, *, aspect_fit="HORIZONTAL", fstop: float = FSTOP,
                sharp: bool = False):
    """The physical camera, keyed on every film frame from f0 - 1 to f1 from `path` (see `camera_pose`): position, rotation,
    lens and focus distance. `sharp` (the screen shot): no depth of field, and the camera at most MAX_OFF_AXIS degrees off the
    screen's normal, so all the UI in frame is in focus. Returns the camera object (scene.camera is set)."""
    import bpy
    from mathutils import Matrix

    cam_data = bpy.data.cameras.new("cam")
    cam_data.sensor_fit = aspect_fit
    cam_data.sensor_width = SENSOR
    cam_data.clip_start, cam_data.clip_end = 0.02, 40.0
    cam_data.dof.use_dof = not sharp
    cam_data.dof.aperture_fstop = fstop
    ob = bpy.data.objects.new("camera", cam_data)
    scene.collection.objects.link(ob)
    scene.camera = ob
    body_w = dev.spec.body_size[0]
    prev = None
    for f in range(f0 - 1, f1 + 1):
        e = sample(path, f)
        p = dev.px_to_world(*e["focus"])
        orbit, tilt = e.get("orbit", 0.0), e.get("tilt", 0.0)
        if sharp:
            orbit, tilt = max(-MAX_OFF_AXIS, min(MAX_OFF_AXIS, orbit)), max(-MAX_OFF_AXIS, min(MAX_OFF_AXIS, tilt))
        pose = camera_pose(p, e["zoom"], body_w, orbit, tilt)
        m = Matrix([list(map(float, pose["rotation"][r])) + [float(pose["location"][r])] for r in range(3)] + [[0, 0, 0, 1]])
        loc, quat, _ = m.decompose()
        ob.location = loc
        eul = quat.to_euler("XYZ", prev) if prev is not None else quat.to_euler("XYZ")
        ob.rotation_euler = eul
        prev = eul
        cam_data.lens = pose["lens"]
        cam_data.dof.focus_distance = pose["distance"]
        ob.keyframe_insert("location", frame=f)
        ob.keyframe_insert("rotation_euler", frame=f)
        cam_data.keyframe_insert("lens", frame=f)
        cam_data.dof.keyframe_insert("focus_distance", frame=f)
    return ob


def make_anchors(scene, dev, path: list[dict], f0: int, f1: int, points: dict) -> list[str]:
    """Empties for the engine to track: `focus` (the focus point, keyed per frame) and each of `points` (name -> screen
    px, fixed on the glass). Returns their names."""
    import bpy

    def empty(name, loc):
        ob = bpy.data.objects.new(name, None)
        ob.empty_display_size = 0.002
        ob.location = loc
        scene.collection.objects.link(ob)
        return ob

    foc = empty("focus", dev.px_to_world(*sample(path, f0)["focus"]))
    for f in range(f0 - 1, f1 + 1):
        foc.location = dev.px_to_world(*sample(path, f)["focus"])
        foc.keyframe_insert("location", frame=f)
    for name, (x, y) in points.items():
        empty(name, dev.px_to_world(x, y))
    return ["focus", *points]


def device_height(spec) -> float:
    """The height of the device's middle above the floor when it stands on its bottom edge with a hair of air."""
    return spec.body_size[1] / 2 + 0.0015


def build_scene(ctx, path: list[dict], f0: int, f1: int, *, layer, layer_f0: int = 0, hold: int | None = None,
                points: dict | None = None, fstop: float = FSTOP, shadow: float = 0.55) -> dict:
    """The whole shot: studio, tablet with `layer` on its screen, the camera on `path`, the anchors. Returns the pieces."""
    from . import device, studio

    scene = ctx.scene
    look(scene)
    spec = device.Spec()
    z = device_height(spec)
    st = studio.build(floor_z=0.0, target=(0.0, 0.0, z), shadow=shadow)
    dev = device.build(spec, lift=z)
    info = device.show(dev, layer, layer_f0=layer_f0, hold=hold)
    sharp = all(e["card"] is None for e in path if f0 <= e["f"] < f1)   # a screen shot (the path may span the cards): tack-sharp UI (no DOF, no motion blur, a narrow pixel filter)
    cam = make_camera(scene, dev, path, f0, f1, fstop=fstop, sharp=sharp)
    if sharp:
        scene.render.use_motion_blur = False
        scene.cycles.filter_width = 1.0
    names = make_anchors(scene, dev, path, f0, f1, points or {})
    return {"studio": st, "device": dev, "camera": cam, "anchors": names, "layer": info}


# ------------------------------------------------------------------------------------------- the shots of a film
KINDS = ("screen", "open", "end")


def data_dir(film_root: Path) -> Path:
    """films/<id>/data, or $TABLET_DATA (a folder with camera.json and overlays.json: for trying the rig on data that is not
    the film's own)."""
    import os

    return Path(os.environ.get("TABLET_DATA") or film_root / "data")


def find_layer(film_root: Path, out: Path, shot: str = "screen") -> Path:
    """The screen layer: $SCREEN_LAYER, else `layer` in data/look/<shot>.json (relative to the repo or absolute), else the
    first that exists of out/<id>/screen/ (PNG frames), screen.mov, screen.mp4, screen.webm, screen.png."""
    import os

    env = os.environ.get("SCREEN_LAYER")
    if env:
        return Path(env)
    spec = film_root / "data" / "look" / f"{shot}.json"
    if spec.exists():
        v = json.loads(spec.read_text()).get("layer")
        if v:
            return Path(v)
    for name in ("screen", "screen.mov", "screen.mp4", "screen.webm", "screen.png"):
        if (out / name).exists():
            return out / name
    raise FileNotFoundError(f"no screen layer: set $SCREEN_LAYER, or put it at {out}/screen/ (PNG frames) or {out}/screen.mov")


def shot_for(film_root: Path, kind: str) -> dict:
    """SHOT for a film's `screen`, `open` or `end` shot: its frames from data/camera.json's `card` flags, and the tracked
    points (the focus point, and for the screen shot each highlight's corners)."""
    if kind not in KINDS:
        raise ValueError(f"shot kind {kind!r}: one of {KINDS}")
    path = read_camera(data_dir(film_root) / "camera.json")
    f0, f1 = card_span(path, None if kind == "screen" else kind)
    track = ["focus"]
    look = [f0, (f0 + f1) // 2, f1 - 1]
    if kind == "screen":
        track += list(anchor_points(read_highlights(data_dir(film_root) / "overlays.json")))
        z = max(range(f0, f1), key=lambda f: sample(path, f)["zoom"])
        look = [f0, z, (f0 + f1) // 2, f1 - 1]
    return {"frames": [f0, f1], "track": track, "look": sorted(set(look))}


def build_shot(ctx, kind: str, film_root: Path | None = None) -> dict:
    """build(ctx) of a film's `screen`, `open` or `end` shot (shots/*.py call this)."""
    film_root = film_root or ctx.film.root
    path = read_camera(data_dir(film_root) / "camera.json")
    layer = find_layer(film_root, ctx.film.out)
    points, hold = {}, None
    if kind == "screen":
        points = anchor_points(read_highlights(data_dir(film_root) / "overlays.json"))
    else:
        a, b = card_span(path, kind)
        n_a, n_b = card_span(path, None)
        # the card's frames show the UI's first (or last) state, from a moment with no highlight on it
        hl = read_highlights(data_dir(film_root) / "overlays.json")
        hold = quiet_frame(path, hl, n_a, 1) if kind == "open" else quiet_frame(path, hl, n_b - 1, -1)
        moves = beauty(kind, b - a)
        path = [{**e, **moves[i], "f": a + i} for i, e in enumerate(path[a - path[0]["f"]:b - path[0]["f"]])]
    f0, f1 = ctx.f0, ctx.f1
    return build_scene(ctx, path, f0, f1, layer=layer, hold=hold, points=points)
