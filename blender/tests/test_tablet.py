"""The tablet rig's bpy-free half: the device's geometry and numbers, the studio's colour, the camera's maths, the film data."""
import json
import math

import numpy as np
import pytest

from lib import device, screenrig, studio


def test_screen_is_16_10_and_pixels_are_square():
    s = device.Spec()
    assert s.screen_px == (2560, 1600)
    assert abs(s.screen_size[0] / s.screen_size[1] - 1.6) < 1e-9
    with pytest.raises(ValueError):
        device.Spec(screen_size=(0.24, 0.16))


def test_bezel_is_thin_and_uniform():
    s = device.Spec()
    w, h = s.body_size
    assert (w - s.screen_size[0]) / 2 == pytest.approx(s.bezel) and (h - s.screen_size[1]) / 2 == pytest.approx(s.bezel)
    assert s.bezel < 0.012


def test_rounded_rect_is_closed_ccw_and_inside():
    p = device.rounded_rect(0.26, 0.17, 0.0125, 12)
    assert p.shape == (4 * 13, 2)
    assert abs(p[:, 0]).max() <= 0.13 + 1e-12 and abs(p[:, 1]).max() <= 0.085 + 1e-12
    x, y = p[:, 0], p[:, 1]
    assert 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y) > 0  # counter-clockwise


def test_screen_uv_is_the_plain_planar_map():
    v, f, uv = device.plane_mesh(0.24, 0.15, 0.004, 0.0, 8)
    assert np.allclose(uv[:, 0], v[:, 0] / 0.24 + 0.5) and np.allclose(uv[:, 1], v[:, 1] / 0.15 + 0.5)
    assert uv.min() >= 0 and uv.max() <= 1
    assert np.allclose(uv[-1], [0.5, 0.5])  # the fan's middle


def test_body_meshes_have_outward_faces():
    s = device.Spec(seg=6)
    v, f = device.body_mesh(s)
    P = device.device_xyz(v, s)
    c = P.mean(axis=0)
    out = 0
    for face in f:
        q = P[list(face)]
        n = np.cross(q[1] - q[0], q[2] - q[0])
        out += np.dot(n, q.mean(axis=0) - c) > 0
    assert out / len(f) > 0.98
    assert P[:, 1].max() <= s.thick / 2 + 1e-9  # nothing behind the glass side, front faces -Y
    assert abs(P[:, 0]).max() == pytest.approx(s.body_size[0] / 2)


def test_ground_colour_is_exact():
    lin = studio.srgb_to_linear(studio.GROUND)
    back = [round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055)) for c in lin]
    assert back == [0xF5, 0xF5, 0xF7]


def test_zoom_scales_the_picture_and_lens_stays_in_range():
    w = device.Spec().body_size[0]
    for z in (0.8, 1.0, 1.5, 2.2, 3.0, 5.0):
        assert 50 <= screenrig.lens_for(z) <= 85
    # the body's width in the frame is FRAME_SHARE * zoom
    for z in (1.0, 2.0):
        d = screenrig.distance_for(z, w)
        share = w * screenrig.lens_for(z) / (d * screenrig.SENSOR)
        assert share == pytest.approx(screenrig.FRAME_SHARE * z)


def test_camera_looks_at_the_point_straight_on():
    p = np.array([0.01, -0.0037, 0.02])
    pose = screenrig.camera_pose(p, 1.0, 0.257)
    fwd = -pose["rotation"][:, 2]
    assert np.allclose(fwd, [0, 1, 0])
    assert np.allclose(pose["location"] + fwd * pose["distance"], p)
    assert np.allclose(pose["rotation"][:, 1], [0, 0, 1])  # up stays up
    pose = screenrig.camera_pose(p, 1.0, 0.257, orbit=30, tilt=10)
    assert np.allclose(pose["location"] + -pose["rotation"][:, 2] * pose["distance"], p)
    assert pose["location"][0] > p[0] and pose["location"][2] > p[2]  # to the viewer's right, above
    assert np.linalg.det(pose["rotation"]) == pytest.approx(1.0)


def test_beauty_ends_on_the_front_view():
    for kind in ("open", "end"):
        p = screenrig.beauty(kind, 90)
        assert p[-1]["orbit"] == 0 and p[-1]["tilt"] == 0
        assert p[-1]["zoom"] == pytest.approx(1.0) and p[-1]["focus"] == (1280.0, 800.0)
    with pytest.raises(ValueError):
        screenrig.beauty("middle", 10)


def _cam(tmp_path, cards):
    fr = [{"f": i, "t": i / 30, "scene": "s", "card": c, "zoom": 1, "focus": [1280, 800]} for i, c in enumerate(cards)]
    (tmp_path / "camera.json").write_text(json.dumps({"fps": 30, "frames": fr}))
    return tmp_path / "camera.json"


def test_card_spans(tmp_path):
    path = screenrig.read_camera(_cam(tmp_path, ["open"] * 3 + [None] * 5 + ["end"] * 2))
    assert screenrig.card_span(path, "open") == (0, 3)
    assert screenrig.card_span(path, None) == (3, 8)
    assert screenrig.card_span(path, "end") == (8, 10)
    path = screenrig.read_camera(_cam(tmp_path, ["open", None, "open"]))
    with pytest.raises(ValueError):
        screenrig.card_span(path, "open")


def test_camera_json_with_a_gap_is_refused(tmp_path):
    p = tmp_path / "camera.json"
    p.write_text(json.dumps({"frames": [{"f": 0, "zoom": 1, "focus": [0, 0]}, {"f": 2, "zoom": 1, "focus": [0, 0]}]}))
    with pytest.raises(ValueError):
        screenrig.read_camera(p)


def test_highlight_anchors(tmp_path):
    p = tmp_path / "overlays.json"
    p.write_text(json.dumps({"highlights_and_labels": [{"kind": "label", "text": "x"}, {"kind": "highlight", "box": [100, 200, 50, 40], "from": 1, "to": 2}]}))
    pts = screenrig.anchor_points(screenrig.read_highlights(p))
    assert pts == {"hl0_tl": (86.0, 186.0), "hl0_br": (164.0, 254.0)}
    assert screenrig.read_highlights(tmp_path / "none.json") == []


def test_shot_for(tmp_path, monkeypatch):
    monkeypatch.setenv("TABLET_DATA", str(tmp_path))
    _cam(tmp_path, ["open"] * 3 + [None] * 5 + ["end"] * 2)
    s = screenrig.shot_for(tmp_path, "screen")
    assert s["frames"] == [3, 8] and s["track"][0] == "focus"
    assert screenrig.shot_for(tmp_path, "end")["frames"] == [8, 10]


def test_quiet_frame_skips_highlights():
    path = [{"f": f, "t": f / 10, "card": None if 5 <= f < 40 else ("open" if f < 5 else "end")} for f in range(45)]
    hl = [{"from": 3.0, "to": 4.0}]  # frames 30..39 outlined
    assert screenrig.quiet_frame(path, hl, 39, -1, margin=0.0) == 29
    assert screenrig.quiet_frame(path, [], 39, -1) == 39
    assert screenrig.quiet_frame(path, [{"from": 0.5, "to": 0.8}], 5, 1, margin=0.0) == 8
