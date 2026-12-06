"""The screen layer of a teaching shot that shows a feature in use: the app goes from a real "before" screen to the shot's
own screen along the nib's path, pixel for pixel (ink appears where the pen writes, the highlighter's yellow follows it,
the eraser's gap opens where it rubs). Nothing is drawn: every pixel is one of the two real screens.

A film file names the shots (SCREENFX = {shot: before_png}) and the strokes (STROKES = [(t0, t1, x0, x1, y, band, shot)]).
A pixel that differs between the two screens, inside a stroke's rows (y +- band), shows the "after" once the nib, on the
glass, has passed its column; one outside every band shows the "after" throughout.
  python3 blender/pilot2/screenfx.py --film films/<id>.py --plan plan.json --src <screens> --out <dir> [--only s02-page]
writes <dir>/<shot>/####.png (2560x1600) for every film frame of the shot, a frame where nothing changed a symlink to the
last one: the screen sequence comp.py takes (fast.sh uses <film dir>/fx/<shot> when it is there)."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

from plan import load, sample


def masks(before, after, strokes, thresh=6):
    """The changed pixels, and per stroke its share of them (a bool array each)."""
    d = np.abs(before.astype(np.int16) - after.astype(np.int16)).max(axis=2) > thresh
    rows = np.arange(d.shape[0])[:, None]
    per = [d & (abs(rows - s[4]) <= s[5]) for s in strokes]
    return d, per


def reach(track, s, t, fps):
    """How far along x the nib has gone on the glass for stroke s by time t (sampled every half frame)."""
    t0, t1, x0, x1, *_ = s
    if t < t0:
        return None
    far = x0
    for u in np.arange(t0, min(t, t1 + 0.2) + 1e-9, 0.5 / fps):
        x, _, h = sample(track, u)
        if h <= 0.0005:
            far = max(far, x) if x1 >= x0 else min(far, x)
    return far


def frame(before, after, d, per, strokes, track, t, fps):
    out = after.copy()
    cols = np.arange(after.shape[1])[None, :]
    keep = np.zeros(d.shape, bool)  # still "before"
    for s, m in zip(strokes, per):
        r = reach(track, s, t, fps)
        if r is None:
            keep |= m
        else:
            keep |= m & ((cols > r) if s[3] >= s[2] else (cols < r))
    out[keep] = before[keep]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--film", required=True)
    ap.add_argument("--plan", required=True)
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    m, P = load(a.film), json.load(open(a.plan))
    fps, track = P["fps"], P["track"]
    only = set(filter(None, a.only.split(",")))
    for shot in P["shots"]:
        sid = shot["id"]
        if sid not in getattr(m, "SCREENFX", {}) or (only and sid not in only):
            continue
        before = np.asarray(Image.open(Path(a.src) / m.SCREENFX[sid]).convert("RGB"))
        after = np.asarray(Image.open(Path(a.src) / shot["screen"]).convert("RGB"))
        strokes = [s for s in m.STROKES if s[6] == sid]
        d, per = masks(before, after, strokes)
        od = Path(a.out) / sid
        od.mkdir(parents=True, exist_ok=True)
        holds, last, prev = {}, None, None
        for f in range(shot["f0"], shot["f1"]):
            img = frame(before, after, d, per, strokes, track, f / fps, fps)
            name = od / f"{f:04d}.png"
            name.unlink(missing_ok=True)
            if prev is not None and np.array_equal(img, prev):
                name.symlink_to(last)
            else:
                last, prev = name.name, img
                Image.fromarray(img).save(name)
            holds[f] = last
        print(f"{sid}: {len(set(holds.values()))} screens over {len(holds)} frames")


if __name__ == "__main__":
    main()
