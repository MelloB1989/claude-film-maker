"""A film's plan.json from its film file (films/<film-id>.py): the VO cues, the shots, the stylus track, the taps, the
type and the mix, plus each shot's render span (from the first to the last frame where something changes: the rest are held in assembly).
Every other step reads plan.json, not the film file. Pure Python (no bpy).
  python3 blender/pilot2/plan.py blender/pilot2/films/<film-id>.py > plan.json

A film file defines (see films/pilot.py for a full one):
  FILM      the film id ("slate-tut-tools"): names the farm jobs, the S3 prefix films/<FILM>/, the outputs
  VO        {line: start s}; the takes are vo/<line>.mp3 + .json (word timings)
  SHOTS     [(id, kind, screen png, t0, t1[, opts])], kind open | teach | macro | end | desk; opts per kind, see shots.py
  SAMPLES   {kind: spp}
  track()   [(t, x_px, y_px, height_m)] the stylus over the teaching shots, eased between points
  TITLE     {"label": "SLATE · STUDENT GUIDE 7", "lines": ["Finishing", "your exam"]}
  ENDCARD   {"label": ..., "heading": "Handed in.", "items": ["...", "...", "..."]}
  MIX       optional, see post.py (bed edit, music drops, foley gains, swishes)
  TAPS      optional extra tap times (s) outside the teaching track (a macro's touch)
  QUIET     optional [(t0, t1)] spans with no tap foley (the nib writing: it meets the glass at every word)"""
import importlib.util
import json
import sys
from pathlib import Path

FPS = 30
AWAY = (3900, 2300, 0.12)  # off frame to the lower right, where a right hand rests
HOVER = 0.010


def load(path):
    spec = importlib.util.spec_from_file_location("film", path)
    m = importlib.util.module_from_spec(spec)
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    spec.loader.exec_module(m)
    return m


def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * u * (u * (6 * u - 15) + 10)


def sample(track, t):
    """The stylus at t: (x_px, y_px, height), smootherstep between the track's points. shots.py uses the same."""
    if t <= track[0][0]:
        return tuple(track[0][1:])
    for (ta, *a), (tb, *b) in zip(track, track[1:]):
        if ta <= t <= tb:
            u = ease((t - ta) / (tb - ta)) if tb > ta else 1.0
            return tuple(x + (y - x) * u for x, y in zip(a, b))
    return tuple(track[-1][1:])


def taps(k):
    """Times the nib meets the glass (for the foley)."""
    return [round(t, 3) for (t, _, _, h), (tp, _, _, hp) in zip(k[1:], k[:-1]) if h == 0.0 and hp > 0.0 and t - tp > 0.01]


def anim_changes(opts, fps):
    """Film frames where a shot's animated screen (screen.py) changes by itself: base switches, layers on and off, keyed
    moves, typing. A layer that follows the stylus changes only while the stylus moves, which renders() counts already."""
    an = (opts or {}).get("anim")
    if not an:
        return []
    ts = [b[0] for b in an["base"][1:]]
    for L in an.get("layers", []):
        ts += [L[k] for k in ("on", "off") if k in L]
        for a, b, *_ in L.get("move", []) + L.get("scale", []) + L.get("grow", []):
            ts += [a, b]
        if L.get("keys"):
            ts += [L["keys"][0][0], L["keys"][-1][0]]
        if L.get("type"):
            ts += L["type"][:2]
        for a, b, *_ in L.get("fade", []):
            ts += [a, b]
    ck = an.get("clock")
    if ck:  # it ticks every second
        t0 = ck["start"][0]
        ts += [t0 + i for i in range(-600, 600)] + [j[0] for j in ck.get("jumps", [])]
    return sorted({round(t * fps) for t in ts})


def renders(kind, f0, f1, track, fps, opts=None):
    """[a, b) frame ranges to render: one span per shot, so one farm job (a farm claim costs far more than a few held
    frames inside the span). A moving camera renders every frame; a teaching shot (locked camera, one screen) renders
    from the last still frame before the stylus first moves to its last moving frame, or its first frame alone if
    nothing moves; a desk still (nothing moves) its first frame only. assemble.sh holds the frames outside the span."""
    if kind == "desk":
        mv = [p["move"]["t"] for p in (opts or {}).get("props", []) if p.get("move")]
        if not mv:
            return [[f0, f0 + 1]]
        a, b = min(m[0] for m in mv), max(m[1] for m in mv)
        return [[max(f0, int(a * fps)), min(f1, int(b * fps) + 2)]]
    if kind != "teach":
        return [[f0, f1]]
    pos = [sample(track, f / fps) for f in range(f0, f1)]
    moving = [i for i in range(1, len(pos)) if any(abs(a - b) > 1e-7 for a, b in zip(pos[i], pos[i - 1]))]
    moving = sorted(set(moving) | {f - f0 for f in anim_changes(opts, fps) if f0 < f < f1})
    if not moving:
        return [[f0, f0 + 1]]
    return [[f0 + moving[0] - 1, f0 + moving[-1] + 1]]


def plan(m):
    fps = getattr(m, "FPS", FPS)
    tr = [list(p) for p in m.track()]
    shots = []
    for s in m.SHOTS:
        i, k, scr, a, b = s[:5]
        f0, f1 = round(a * fps), round(b * fps)
        shots.append({"id": i, "kind": k, "screen": scr, "t0": a, "t1": b, "f0": f0, "f1": f1,
                      "opts": s[5] if len(s) > 5 else {}, "render": renders(k, f0, f1, tr, fps, s[5] if len(s) > 5 else None)})
    return {"film": m.FILM, "fps": fps, "vo": m.VO, "samples": m.SAMPLES, "track": tr,
            "taps": sorted(t for t in taps(tr) + list(getattr(m, "TAPS", []))
                           if not any(a < t < b for a, b in getattr(m, "QUIET", []))), "title": m.TITLE, "endcard": m.ENDCARD,
            "mix": getattr(m, "MIX", {}), "shots": shots}


if __name__ == "__main__":
    p = plan(load(sys.argv[1]))
    n = sum(s["f1"] - s["f0"] for s in p["shots"])
    r = sum(b - a for s in p["shots"] for a, b in s["render"])
    print(json.dumps(p, indent=1))
    print(f"{p['film']}: {len(p['shots'])} shots, {n} frames ({n / p['fps']:.1f} s), {r} to render ({100 * r / n:.0f} %)",
          file=sys.stderr)
