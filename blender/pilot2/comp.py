"""Composite a shot's frames from its plates (passes.py): any screen image put through the set in 2D, the stylus's corner
pasted in. Runs on Blender's own Python (it has numpy and OpenImageIO; no Blender):
  ~/tools/blender/blender-5.2.2-linux-x64/5.2/python/bin/python3.* blender/pilot2/comp.py \
      --plates <dir> --plate-start F --screen <png | dir of ####.png> --out <dir> --frames A:B [--stylus <dir>]
Frame f of the output (film frames A..B-1) takes plate frame F + (f - A) (a locked camera: --still, plate frame F
always), screen <dir>/<f>.png (or the one png), and the stylus's corner P/<f>.exr where there is one.

Per pixel, in linear light: out = B + (W - B) * S(uv), with S the screen image (sRGB to linear, as Blender reads it)
sampled at the plate's UV with a Gaussian as wide as the pixel's footprint on the screen (the render's antialiasing)
and the lens's circle of confusion at that depth (cam.json): the same softness the path tracer gives a still screen.
Then the sRGB curve of the Standard view, to 8-bit PNG."""
import argparse
import os

# one thread per process: fast.sh runs J of them side by side, and the box is shared
for _v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_v, "1")
import json
import math
from pathlib import Path

import numpy as np
import OpenImageIO as oiio

oiio.attribute("threads", 1)

LEVELS = [0.0, 0.35, 0.7, 1.4, 2.8, 5.6, 11.2, 22.4]  # Gaussian sigmas (screen px) of the screen's blur stack
FP = float(__import__("os").environ.get("COMP_FP") or 0.22)  # the render filter's spread, as a share of a pixel (Cycles' 1 px Blackman-Harris, measured on the plates)


def read(path, want=None):
    buf = oiio.ImageBuf(str(path))
    spec = buf.spec()
    a = buf.get_pixels(oiio.FLOAT).reshape(spec.height, spec.width, spec.nchannels)
    if want is None:
        return a
    names = list(spec.channelnames)
    return np.dstack([a[..., next(i for i, n in enumerate(names) if n.endswith(w))] for w in want])


def write_png(path, rgb):
    a = np.clip(rgb, 0.0, 1.0)
    a = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1 / 2.4) - 0.055)
    a = np.round(a * 255.0).astype(np.uint8)
    spec = oiio.ImageSpec(a.shape[1], a.shape[0], 3, oiio.UINT8)
    out = oiio.ImageOutput.create(str(path))
    out.open(str(path), spec)
    out.write_image(a)
    out.close()


def srgb_to_linear(a):
    return np.where(a <= 0.04045, a / 12.92, np.power((a + 0.055) / 1.055, 2.4))


def blur(a, s):
    """Separable Gaussian, sigma s px, edges clamped."""
    if s <= 0:
        return a
    r = int(math.ceil(3 * s))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(3)], mode="edge")
        o = np.zeros_like(a)
        n = a.shape[ax]
        for i, w in enumerate(k):
            o += w * (p[i:i + n] if ax == 0 else p[:, i:i + n])
        a = o
    return a


class Screen:
    """A screen image as a stack of ever softer copies, sampled anywhere with any softness."""

    def __init__(self, path):
        im = read(path)[..., :3]
        self.lin = srgb_to_linear(im)
        self.h, self.w = im.shape[:2]
        self.levels = {}

    def level(self, i):
        if i not in self.levels:
            self.levels[i] = blur(self.lin, LEVELS[i])
        return self.levels[i]

    def sample(self, x, y, sigma):
        """Bilinear at (x, y) (pixel centres at integers, from the top-left), blurred by sigma px (arrays)."""
        s = np.clip(sigma, 0, LEVELS[-1])
        i = np.clip(np.searchsorted(LEVELS, s) - 1, 0, len(LEVELS) - 2)
        lo, hi = np.array(LEVELS)[i], np.array(LEVELS)[i + 1]
        t = np.clip((s - lo) / (hi - lo), 0, 1)
        out = np.zeros(x.shape + (3,), np.float32)
        for li in np.unique(np.concatenate([i, i + 1])):
            wgt = np.where(i == li, 1 - t, 0) + np.where(i + 1 == li, t, 0)
            m = wgt > 0
            if m.any():
                out[m] += wgt[m, None] * self._bilinear(self.level(int(li)), x[m], y[m])
        return out

    def _bilinear(self, a, x, y):
        x = np.clip(x, 0, self.w - 1.001)
        y = np.clip(y, 0, self.h - 1.001)
        x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
        fx, fy = (x - x0)[:, None], (y - y0)[:, None]
        return ((a[y0, x0] * (1 - fx) + a[y0, x0 + 1] * fx) * (1 - fy)
                + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x0 + 1] * fx) * fy)


class Plate:
    def __init__(self, d, f, sw, sh):
        d = Path(d)
        self.B = read(d / "B" / f"{f:04d}.exr")[..., :3]
        self.G = read(d / "W" / f"{f:04d}.exr")[..., :3] - self.B
        uv = read(d / "UV" / f"{f:04d}.exr")
        a = uv[..., 3]
        self.mask = (a > 1e-4) & (self.G.max(axis=2) > 1e-5)
        u = np.where(a > 1e-4, uv[..., 0] / np.maximum(a, 1e-4), 0)
        v = np.where(a > 1e-4, uv[..., 1] / np.maximum(a, 1e-4), 0)
        self.x = u * sw - 0.5
        self.y = (1 - v) * sh - 0.5
        # the pixel's footprint on the screen (screen px per picture px), from the UV's slope
        gx = np.hypot(np.gradient(self.x, axis=1), np.gradient(self.y, axis=1))
        gy = np.hypot(np.gradient(self.x, axis=0), np.gradient(self.y, axis=0))
        fp = np.sqrt((gx ** 2 + gy ** 2) / 2)
        fp = np.where(np.isfinite(fp), fp, 0)
        fp = np.clip(fp, 0, np.median(fp[self.mask]) * 4 if self.mask.any() else 1)
        sig_px = np.full(a.shape, FP)
        cj = d / "cam" / f"{f:04d}.json"
        if cj.exists():
            c = json.loads(cj.read_text())
            if c.get("fstop"):
                z = np.maximum(np.where(a > 1e-4, uv[..., 2] / np.maximum(a, 1e-4), c["focus"]), 1e-3)
                fl = c["lens"] / 1000.0
                coc = np.abs(z - c["focus"]) / z * fl * fl / (c["fstop"] * (c["focus"] - fl))  # m on the sensor
                coc_px = coc / (c["sensor"] / 1000.0) * a.shape[1]
                sig_px = np.sqrt(FP ** 2 + (coc_px / 4) ** 2)
        self.sigma = sig_px * fp


def plate(d, pf, S, cache):
    """Plate frame pf; a frame the move rendered no plate for (passes.py --step) is blended from its neighbours."""
    if pf in cache:
        return cache[pf]
    have = lambda f: (Path(d) / "UV" / f"{f:04d}.exr").exists()
    if have(pf):
        p = Plate(d, pf, S.w, S.h)
    else:
        lo = next(f for f in range(pf - 1, pf - 64, -1) if have(f))
        hi = next(f for f in range(pf + 1, pf + 64) if have(f))
        A = cache.get(lo) or Plate(d, lo, S.w, S.h)
        Bp = cache.get(hi) or Plate(d, hi, S.w, S.h)
        cache[lo], cache[hi] = A, Bp
        t = (pf - lo) / (hi - lo)
        p = Plate.__new__(Plate)
        for k in ("B", "G", "x", "y", "sigma"):
            setattr(p, k, getattr(A, k) * (1 - t) + getattr(Bp, k) * t)
        p.mask = A.mask | Bp.mask
    for k in [k for k in cache if k < pf - 8]:
        del cache[k]
    cache[pf] = p
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plates", required=True)
    ap.add_argument("--plate-start", type=int, required=True)
    ap.add_argument("--still", action="store_true")
    ap.add_argument("--screen", required=True)
    ap.add_argument("--stylus", default="")
    ap.add_argument("--frames", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--feather", type=int, default=24)
    a = ap.parse_args()
    fa, fb = (int(x) for x in a.frames.split(":"))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    scr_path = Path(a.screen)
    screens, plates = {}, {}
    last = None  # (key, frame) of the last frame made: a still plate's frame with the same screen file and stylus
    #              render (inodes: both are hard links when nothing changes) is that frame again, as a hard link
    for f in range(fa, fb):
        pf = a.plate_start if a.still else a.plate_start + f - fa
        sp = scr_path / f"{f:04d}.png" if scr_path.is_dir() else scr_path
        if a.still:
            pe = Path(a.stylus) / "P" / f"{f:04d}.exr" if a.stylus else None
            pj = Path(a.stylus) / "P" / f"{f:04d}.json" if a.stylus else None
            k = (os.stat(sp).st_ino, os.stat(pe).st_ino if pe and pe.exists() else None,
                 pj.read_text() if pj and pj.exists() else None)
            o = out / f"{f:04d}.png"
            if last and k == last[0]:
                if o.exists():
                    o.unlink()
                os.link(out / f"{last[1]:04d}.png", o)
                continue
            last = (k, f)
        key = str(sp.resolve()) if not sp.is_symlink() else str(sp.resolve())
        if key not in screens:
            screens.clear()
            screens[key] = Screen(sp)
        S = screens[key]
        p = plate(a.plates, pf, S, plates)
        rgb = p.B.copy()
        m = p.mask
        rgb[m] += p.G[m] * S.sample(p.x[m], p.y[m], p.sigma[m])
        if a.stylus:
            js = Path(a.stylus) / "P" / f"{f:04d}.json"
            box = json.loads(js.read_text())["box"] if js.exists() else None
            if box:
                x0, y0, x1, y1 = box
                P = read(Path(a.stylus) / "P" / f"{f:04d}.exr")[..., :3]
                H, W = rgb.shape[:2]
                # Cycles' border can round to a pixel more or less than the box: the render's own size wins
                y1, x1 = min(H, y0 + P.shape[0]), min(W, x0 + P.shape[1])
                P = P[:y1 - y0, :x1 - x0]
                yy, xx = np.mgrid[y0:y1, x0:x1]
                e = a.feather
                d = np.minimum.reduce([np.where(x0 > 0, xx - x0, 1e9), np.where(x1 < W, x1 - 1 - xx, 1e9),
                                       np.where(y0 > 0, yy - y0, 1e9), np.where(y1 < H, y1 - 1 - yy, 1e9)])
                w = np.clip(d / e, 0, 1)[..., None]
                rgb[y0:y1, x0:x1] = rgb[y0:y1, x0:x1] * (1 - w) + P * w
        write_png(out / f"{f:04d}.png", rgb)
        print("comp", f, flush=True)


if __name__ == "__main__":
    main()
