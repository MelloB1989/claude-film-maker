"""Put an animated screen (anim.py) into a teaching shot's rendered plates, without re-rendering: the teaching camera
is locked, so screen px -> plate px is one homography (fitted to map.json, the camera's own projection of a screen
grid). For each frame: the plate, except where warp(new screen) and warp(screen the plate was rendered with)
differ (grown 2 px) and the plate shows the screen (not the stylus or its shadow over it), those pixels are the new
screen warped through the camera.
  python3 screencomp.py <map.json> <screens dir> <anim dir> <out dir> <shot> <f0> <f1> <spec>
spec: comma list of "a:b:<old plate dir>:<old screen png>" covering [f0, f1); writes <out>/<shot>/NNNN.png for every
frame of [f0, f1) (no holds: a frame with no change is a copy of its plate)."""
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OCC = 28  # |plate - warped screen| above this (summed RGB / 3) is the stylus or its shadow: left as rendered


def homography(src, dst):
    A = []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y, -u])
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y, -v])
    _, _, vt = np.linalg.svd(np.asarray(A, float))
    H = vt[-1].reshape(3, 3)
    return H / H[2, 2]


def main():
    mp, scr, anim, out, shot, f0, f1, spec = sys.argv[1:9]
    f0, f1 = int(f0), int(f1)
    m = json.loads(Path(mp).read_text())
    # plate -> screen, for PIL's inverse mapping
    H = homography([(r[2], r[3]) for r in m], [(r[0], r[1]) for r in m])
    coeffs = (H.flatten() / H[2, 2])[:8]
    err = max(abs(np.array([r[0], r[1], 1.0]) - (lambda p: p / p[2])(H @ np.array([r[2], r[3], 1.0]))).max() for r in m)
    print(f"homography fit max error {err:.3f} screen px")

    def warp(img):
        return np.asarray(img.convert("RGB").transform((1920, 1080), Image.Transform.PERSPECTIVE, tuple(coeffs),
                                                       Image.Resampling.BICUBIC)).astype(np.float32)

    cache = {}

    def warped(p):
        if p not in cache:
            cache[p] = warp(Image.open(p))
        return cache[p]

    segs = []
    for s in spec.split(","):
        a, b, d, sc = s.split(":")
        segs.append((int(a), int(b), Path(d), Path(scr) / sc))
    ad = Path(anim) / shot
    changes = json.loads((ad / "changes.json").read_text()) if (ad / "changes.json").exists() else []
    od = Path(out) / shot
    od.mkdir(parents=True, exist_ok=True)
    cur_anim = None
    n = 0
    for f in range(f0, f1):
        a, b, pd, old = next(s for s in segs if s[0] <= f < s[1])
        plate_p = pd / f"{f:04d}.png"
        if f in changes:
            cur_anim = ad / f"{f:04d}.png"
        new = cur_anim if cur_anim is not None else Path(scr) / Path(spec.split(",")[0]).name
        if cur_anim is None:
            new = None
        W_old = warped(old)
        W_new = warped(new) if new is not None else W_old
        delta = W_new - W_old
        if new is None or not np.any(np.abs(delta).sum(2) > 6):
            shutil.copyfile(plate_p, od / f"{f:04d}.png")
            continue
        plate = np.asarray(Image.open(plate_p).convert("RGB")).astype(np.float32)
        occ = np.abs(plate - W_old).mean(2) > OCC
        ch = np.abs(delta).sum(2) > 6
        grown = ch.copy()
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-2, -1, 0, 1, 2):
                grown |= np.roll(np.roll(ch, dy, 0), dx, 1)
        apply = grown & ~occ
        res = plate.copy()
        res[apply] = W_new[apply]  # the changed pixels are the new screen as the camera sees it
        Image.fromarray(res.astype(np.uint8)).save(od / f"{f:04d}.png")
        n += 1
    print(shot, f1 - f0, "frames,", n, "composited")


if __name__ == "__main__":
    main()
