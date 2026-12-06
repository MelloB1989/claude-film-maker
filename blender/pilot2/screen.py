"""A teaching shot's animated screen: the shot's 'anim' option (the 6th SHOTS field) turned into one 2560x1600 PNG per film
frame, which shots.py puts on the tablet as an image sequence. Everything on it comes from the real screenshots: screens
are cleaned by copying the page from beside an object over it, objects are cut from the 'after' screen by their
difference against a cleaned one, then shown, moved, scaled, turned, drawn out (nine-slice) or revealed. A layer that
follows the stylus is driven by the plan's own stylus track, so screen and nib cannot drift apart. Pure Python (PIL,
numpy; no bpy).
  python3 blender/pilot2/screen.py <plan.json> <screens dir> <out dir> [shot ...]   -> <out>/<shot>/<frame:04d>.png

anim = {
  "screens": {name: {"img": file or another screen's name,
                     "fill":  [[x0, y0, x1, y1, col_x(, "min"(, screen))], ...],  # repeat column col_x of those rows
                                                                 # across the box (the ruled page is the same at every
                                                                 # x); "min": only where darker (a horizontal stroke
                                                                 # redrawn), the column taken from `screen` if named
                     "rows":  [[x0, y0, x1, y1, row_y(, "min"(, screen))], ...],  # the same down the box (a vertical
                                                                 # stroke)
                     "patch": [[x0, y0, x1, y1, sx, sy], ...],  # copy the box from (sx, sy) of the screen itself
                     "from":  [[x0, y0, x1, y1, name], ...],    # the box from another screen, in place
                     "ink":   [[x0, y0, x1, y1, [r, g, b], [r, g, b]], ...]}},  # recolour one ink to another (a
                                                                 # greyed button to its enabled colour, as its neighbour)
  "base":   [[t, name], ...],             # the screen under everything from t on (the first from the shot's start)
  "layers": [{"src": name, "clean": name, "box": [x0, y0, x1, y1],
              "on": t, "off": t,          # shown on [on, off); a tap that makes something appear puts `on` at the tap
              "alpha": "diff" | "box",    # diff: only where src differs from clean (an object over the page); box: all
              "thr": 40,                  # diff: the difference that is fully opaque (lower for a pale panel)
              "move":  [[ta, tb], ...],   # its top-left follows the stylus between ta and tb (a drag)
              "scale": [[ta, tb], ...],   # its bottom-right corner follows the stylus, the top-left fixed (a corner
                                          # square), uniformly, from the stylus's x
              "grow":  [[ta, tb, m]],     # drawn out from its top-left to the stylus, nine-slice: the m px border
                                          # (the stroke) keeps its width; from zero size at ta
              "type":  [ta, tb, [x, ...]],  # revealed left to right up to each x in turn, evenly over [ta, tb] (typing)
              "keys":  [[t, dx, dy, deg], ...],  # eased offsets and a turn about the box's centre (a finger's drag)
              "fade":  [[ta, tb, a0, a1], ...]}],  # its opacity eased from a0 to a1 over [ta, tb] (FadeIn/FadeOut)
  "clock":  {"atlas": file, "cells": [[x0, x1] x5], "y": [y0, y1],  # the exam clock (H:MM:SS) set from digits cut
             "start": [t, seconds], "jumps": [[t, seconds], ...],
             "except": [screen, ...]}}  # bases that hide the clock (a cover)  # from real screenshots (atlas: row = place
                                                                  # H M M S S, column = digit, cells of the same
                                                                  # width); it counts down one per second from start,
                                                                  # a jump adds (time credited) or takes off (away)
Times are film seconds. A layer's moves add up: after a drag it stays where it was left."""
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from plan import ease, sample  # noqa: E402


class Screens:
    def __init__(self, spec, src):
        self.spec, self.src, self.cache = spec, Path(src), {}

    def __call__(self, name):
        if name not in self.cache:
            d = self.spec.get(name)
            if d is None:
                self.cache[name] = np.asarray(Image.open(self.src / name).convert("RGB")).copy()
            else:
                a = self(d["img"]).copy()
                for x0, y0, x1, y1, cx, *mode in d.get("fill", []):
                    o = self(mode[1]) if len(mode) > 1 else a
                    v = np.broadcast_to(o[y0:y1, cx:cx + 1], a[y0:y1, x0:x1].shape)
                    a[y0:y1, x0:x1] = np.minimum(a[y0:y1, x0:x1], v) if mode[:1] == ["min"] else v
                for x0, y0, x1, y1, ry, *mode in d.get("rows", []):
                    o = self(mode[1]) if len(mode) > 1 else a
                    v = np.broadcast_to(o[ry:ry + 1, x0:x1], a[y0:y1, x0:x1].shape)
                    a[y0:y1, x0:x1] = np.minimum(a[y0:y1, x0:x1], v) if mode[:1] == ["min"] else v
                for x0, y0, x1, y1, sx, sy in d.get("patch", []):
                    a[y0:y1, x0:x1] = a[sy:sy + y1 - y0, sx:sx + x1 - x0].copy()
                for x0, y0, x1, y1, other in d.get("from", []):
                    a[y0:y1, x0:x1] = self(other)[y0:y1, x0:x1]
                for x0, y0, x1, y1, c0, c1 in d.get("ink", []):
                    s = a[y0:y1, x0:x1].astype(float)
                    bg = np.array([255.0, 255.0, 255.0])
                    k = np.clip((bg - s).mean(axis=2) / max(1.0, (bg - np.array(c0)).mean()), 0, 1)[..., None]
                    a[y0:y1, x0:x1] = np.round(bg - k * (bg - np.array(c1))).astype(np.uint8)
                self.cache[name] = a
        return self.cache[name]


def _cut(L, scr):
    """The layer's RGBA cut-out at its own place in the screen."""
    x0, y0, x1, y1 = L["box"]
    rgb = scr(L["src"])[y0:y1, x0:x1].astype(float)
    if L.get("alpha", "diff") == "box":
        a = np.full(rgb.shape[:2], 255.0)
    else:
        d = np.abs(rgb - scr(L["clean"])[y0:y1, x0:x1]).max(axis=2)
        a = np.clip(d / L.get("thr", 40.0), 0, 1) * 255.0
    return np.dstack([rgb, a]).astype(np.uint8)


def _state(L, t, track, fps):
    """(dx, dy, s, deg, w, h, reveal_x) of the layer at t."""
    x0, y0, x1, y1 = L["box"]
    dx = dy = deg = 0.0
    s = 1.0
    for ta, tb in L.get("move", []):
        if t > ta:
            a, b = sample(track, ta), sample(track, min(t, tb))
            dx, dy = dx + b[0] - a[0], dy + b[1] - a[1]
    for ta, tb in L.get("scale", []):
        if t > ta:
            a, b = sample(track, ta), sample(track, min(t, tb))
            s *= (b[0] - (x0 + dx)) / (a[0] - (x0 + dx))
    w, h = x1 - x0, y1 - y0
    for ta, tb, m in L.get("grow", []):
        # the far corner under the nib (the stroke centred on it)
        p = sample(track, min(max(t, ta), tb))
        w, h = (max(0.0, p[0] - x0 + m / 2), max(0.0, p[1] - y0 + m / 2)) if t >= ta else (0.0, 0.0)
    k = L.get("keys")
    if k:
        if t <= k[0][0]:
            kd = k[0][1:]
        elif t >= k[-1][0]:
            kd = k[-1][1:]
        else:
            for (ta, *a), (tb, *b) in zip(k, k[1:]):
                if ta <= t <= tb:
                    u = ease((t - ta) / (tb - ta)) if tb > ta else 1.0
                    kd = [p + (q - p) * u for p, q in zip(a, b)]
                    break
        dx, dy, deg = dx + kd[0], dy + kd[1], deg + kd[2]
    rx = None
    ty = L.get("type")
    if ty:
        ta, tb, cuts = ty
        n = len(cuts)
        i = int(np.floor((t - ta) / (tb - ta) * n)) if t >= ta else -1
        rx = x0 if i < 0 else cuts[min(i, n - 1)]
    op = 1.0
    for ta, tb, a0, a1 in L.get("fade", []):
        if t <= ta:
            op = a0
            break
        op = a1 if t >= tb else a0 + (a1 - a0) * ease((t - ta) / (tb - ta))
        if t < tb:
            break
    return (round(dx, 2), round(dy, 2), round(s, 4), round(deg, 3), round(w, 1), round(h, 1), rx, round(op, 3))


def _nine(img, w, h, m):
    """img (RGBA) drawn out to w x h, its m px border kept at its width (corners as they are, edges stretched)."""
    W, H = img.size
    w, h = int(round(w)), int(round(h))
    if w < 1 or h < 1:
        return None
    m2 = min(m, w // 2, h // 2)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    xs = [(0, m2, 0, m2), (m2, W - m2, m2, w - m2), (W - m2, W, w - m2, w)]
    ys = [(0, m2, 0, m2), (m2, H - m2, m2, h - m2), (H - m2, H, h - m2, h)]
    for sx0, sx1, dx0, dx1 in xs:
        for sy0, sy1, dy0, dy1 in ys:
            if dx1 > dx0 and dy1 > dy0 and sx1 > sx0 and sy1 > sy0:
                out.paste(img.crop((sx0, sy0, sx1, sy1)).resize((dx1 - dx0, dy1 - dy0), Image.BILINEAR), (dx0, dy0))
    return out


def _draw(canvas, L, cut, st):
    dx, dy, s, deg, w, h, rx, op = st
    if op <= 0.0:
        return
    x0, y0, x1, y1 = L["box"]
    img = Image.fromarray(cut, "RGBA")
    if L.get("grow"):
        img = _nine(img, w, h, L["grow"][0][2])
        if img is None:
            return
    if rx is not None:
        a = np.asarray(img).copy()
        a[:, max(0, int(rx - x0)):, 3] = 0
        img = Image.fromarray(a, "RGBA")
    if op < 1.0:
        a = np.asarray(img).copy()
        a[..., 3] = np.round(a[..., 3] * op).astype(np.uint8)
        img = Image.fromarray(a, "RGBA")
    if s != 1.0:
        img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    px, py = x0 + dx, y0 + dy
    if deg:
        cx, cy = px + img.width / 2, py + img.height / 2
        img = img.rotate(deg, resample=Image.BICUBIC, expand=True)
        px, py = cx - img.width / 2, cy - img.height / 2
    # sub-pixel placement: shift by the fraction with a bilinear affine, then paste at the integer
    fx, fy = px - np.floor(px), py - np.floor(py)
    if fx or fy:
        img = img.transform((img.width + 1, img.height + 1), Image.AFFINE, (1, 0, -fx, 0, 1, -fy), resample=Image.BILINEAR)
    canvas.alpha_composite(img, (int(np.floor(px)), int(np.floor(py))))


def clock_secs(c, t):
    t0, s0 = c["start"]
    return s0 - int(np.floor(t - t0 + 1e-9)) + sum(d for tj, d in c.get("jumps", []) if t >= tj - 1e-9)


def _clock(canvas, c, secs, src, cache):
    if "atlas" not in cache:
        cache["atlas"] = np.asarray(Image.open(Path(src) / c["atlas"]).convert("RGB"))
    at = cache["atlas"]
    y0, y1 = c["y"]
    hh = y1 - y0
    cw = at.shape[1] // 10
    secs = max(0, secs)
    txt = f"{secs // 3600}:{secs // 60 % 60:02d}:{secs % 60:02d}"
    a = np.asarray(canvas).copy()
    for row, ((x0, x1), i) in enumerate(zip(c["cells"], (0, 2, 3, 5, 6))):
        d = int(txt[i])
        cell = at[row * hh:(row + 1) * hh, d * cw:d * cw + (x1 - x0)]
        a[y0:y1, x0:x1, :3] = cell
    return Image.fromarray(a, "RGBA")


def frames(P, shot, src, out):
    an = shot["opts"]["anim"]
    scr = Screens(an.get("screens", {}), src)
    fps, track = P["fps"], P["track"]
    cuts = {}
    d = Path(out) / shot["id"]
    d.mkdir(parents=True, exist_ok=True)
    prev, prev_p, n_new = None, None, 0
    for f in range(shot["f0"], shot["f1"]):
        t = f / fps
        base = [b for b in an["base"] if b[0] <= t + 1e-9]
        base = (base[-1] if base else an["base"][0])[1]
        live = [(i, L, _state(L, t, track, fps)) for i, L in enumerate(an.get("layers", []))
                if L.get("on", -1e9) <= t + 1e-9 < L.get("off", 1e9)]
        ck = an.get("clock")
        secs = clock_secs(ck, t) if ck and base not in ck.get("except", []) else None
        key = (base, secs, tuple((i, st) for i, _, st in live))
        p = d / f"{f:04d}.png"
        if p.exists():
            p.unlink()
        if key == prev:
            os.link(prev_p, p)
            continue
        canvas = Image.fromarray(scr(base)).convert("RGBA")
        if secs is not None:
            canvas = _clock(canvas, ck, secs, src, cuts)
        for i, L, st in live:
            if i not in cuts:
                cuts[i] = _cut(L, scr)
            _draw(canvas, L, cuts[i], st)
        canvas.convert("RGB").save(p, compress_level=1)
        prev, prev_p, n_new = key, p, n_new + 1
    return n_new


if __name__ == "__main__":
    P = json.loads(Path(sys.argv[1]).read_text())
    want = sys.argv[4:]
    for s in P["shots"]:
        if s.get("opts", {}).get("anim") and (not want or s["id"] in want):
            print("screen", s["id"], frames(P, s, sys.argv[2], sys.argv[3]), "frames drawn", flush=True)
