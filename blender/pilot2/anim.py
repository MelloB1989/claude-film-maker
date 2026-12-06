"""Screen animation from real before/after screenshots, pixel-true: a frame is the AFTER screen, except where a change
has not been revealed yet, which shows the BEFORE screen. Nothing is drawn: every pixel is one of the two shots.

A shot's "reveal" opt (films/<id>.py) is {"before": "<png>", "events": [...]}; each event reveals the pixels that differ
between the two shots inside its box:
  {"box": [x0, y0, x1, y1], "at": t}                                   all at once at film time t (a tap)
  {"box": [...], "t0": a, "t1": b, "from": [x, y], "to": [x, y]}       swept along from->to (a stroke drawn)
  {"box": [...], "t0": a, "t1": b, "from": [x, y], "radial": true}     grown out from a point (axes from the origin)
Pixels outside every box are the AFTER screen's from the first frame.
  python3 anim.py <plan.json> <screens dir> <out dir> [--all] [shot...]   -> <out>/<shot>/NNNN.png (2560x1600, film
      frames; with --all every frame of the shot, repeats as hard links, as comp.py's --screen <dir> wants) and
      <out>/<shot>/changes.json (frames that differ)"""
import os
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

THRESH = 3  # summed RGB difference that counts as a change (the shots are lossless PNGs of one app: edges count too)


def load(p):
    return np.asarray(Image.open(p).convert("RGB")).astype(np.int16)


def progress(ev, t):
    if "at" in ev:
        return 1.0 if t >= ev["at"] else 0.0
    u = (t - ev["t0"]) / max(1e-6, ev["t1"] - ev["t0"])
    return min(1.0, max(0.0, u))


class Anim:
    def __init__(self, after, before, events):
        self.a, self.b = load(after), load(before)
        diff = np.abs(self.a - self.b).sum(2) > THRESH
        # grow each changed pixel a little so antialiased edges travel with their stroke
        d = diff.copy()
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-2, -1, 0, 1, 2):
                d |= np.roll(np.roll(diff, dy, 0), dx, 1)
        self.events = []
        H, W = d.shape
        yy, xx = np.mgrid[0:H, 0:W]
        for ev in events:
            x0, y0, x1, y1 = ev["box"]
            m = np.zeros_like(d)
            m[y0:y1, x0:x1] = d[y0:y1, x0:x1]
            key = None
            if "at" not in ev:
                fx, fy = ev["from"]
                if ev.get("radial"):
                    key = np.hypot(xx - fx, yy - fy)
                else:
                    tx, ty = ev["to"]
                    v = np.array([tx - fx, ty - fy], float)
                    n = np.linalg.norm(v)
                    key = ((xx - fx) * v[0] + (yy - fy) * v[1]) / n
                key = key / max(1e-6, key[m].max()) if m.any() else key
            self.events.append((ev, m, key))

    def frame(self, t):
        hide = np.zeros(self.a.shape[:2], bool)
        for ev, m, key in self.events:
            u = progress(ev, t)
            if key is None:
                if u < 1.0:
                    hide |= m
            else:
                hide |= m & (key > u)
        out = self.a.copy()
        out[hide] = self.b[hide]
        return out.astype(np.uint8), hide


def main():
    P = json.loads(Path(sys.argv[1]).read_text())
    src, out = Path(sys.argv[2]), Path(sys.argv[3])
    rest = sys.argv[4:]
    every = "--all" in rest
    want = set(x for x in rest if x != "--all")
    for s in P["shots"]:
        an = s.get("opts", {}).get("reveal")
        if not an or (want and s["id"] not in want):
            continue
        A = Anim(src / s["screen"], src / an["before"], an["events"])
        d = out / s["id"]
        d.mkdir(parents=True, exist_ok=True)
        prev, changes = None, []
        for f in range(s["f0"], s["f1"]):
            img, hide = A.frame(f / P["fps"])
            p = d / f"{f:04d}.png"
            if prev is None or not np.array_equal(hide, prev):
                changes.append(f)
                if p.exists():
                    p.unlink()
                Image.fromarray(img).save(p)
                last = p
            elif every:
                if p.exists():
                    p.unlink()
                os.link(last, p)
            prev = hide
        (d / "changes.json").write_text(json.dumps(changes))
        print(s["id"], len(changes), "distinct frames")


if __name__ == "__main__":
    main()
