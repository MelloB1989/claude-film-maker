"""A film's plan.json from its film file (films/<film-id>.py): the VO cues, the shots, the stylus track, the taps, the
type and the mix, plus each shot's render ranges (the frames where something changes: the rest are held in assembly).
Every other step reads plan.json, not the film file. Pure Python (no bpy).
  python3 blender/pilot2/plan.py blender/pilot2/films/<film-id>.py > plan.json

A film file defines (see films/pilot.py for a full one):
  FILM      the film id ("slate-tut-tools"): names the farm jobs, the S3 prefix films/<FILM>/, the outputs
  VO        {line: start s}; the takes are vo/<line>.mp3 + .json (word timings)
  SHOTS     [(id, kind, screen png, t0, t1[, opts])], kind open | teach | macro | end | card; opts per kind, see
            shots.py. A card (a chapter title) renders nothing: post.py cards makes it from a desk still and
            its type (opts {"title": ...}, type.py)
  SAMPLES   {kind: spp}
  track()   [(t, x_px, y_px, height_m)] the stylus over the teaching shots, eased between points
  TITLE     {"label": "SLATE · STUDENT GUIDE 7", "lines": ["Finishing", "your exam"]}
  ENDCARD   {"label": ..., "heading": "Handed in.", "items": ["...", "...", "..."]}
  MIX       optional, see post.py (bed edit, music drops, foley gains, swishes)
  TAPS      optional extra tap times (s) outside the teaching track (a macro's touch)
  COMPACT   optional, True: each teaching shot's .blend holds only the frames where something changes, one after
            another from the shot's f0 (plan.json "frames" names the film frame of each), so a shot is one farm job
            however its changes are spread; assemble.sh puts each plate back on its film frame and holds the rest.
A teaching shot's screen may be a list [[t, png], ...]: the screens it shows from film time t on (one .blend, the
screen switched by a keyed selector), so one shot can carry the app through several states."""
import importlib.util
import json
import sys
from pathlib import Path

FPS = 30
AWAY = (3900, 2300, 0.12)  # off frame to the lower right, where a right hand rests
HOVER = 0.010
GAP = 30  # held runs shorter than this (frames) are rendered anyway: a farm job's start costs more than a second of frames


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


def screen_at(screens, f):
    """The index of the screen a shot shows on film frame f ([[frame, png], ...])."""
    return max([i for i, (g, _) in enumerate(screens) if g <= f] or [0])


def changes(f0, f1, track, fps, screens=None):
    """Per frame of [f0, f1): True where the stylus moves or the screen changes (and on the first frame)."""
    pos = [sample(track, f / fps) for f in range(f0, f1)]
    scr = [screen_at(screens, f) for f in range(f0, f1)] if screens else [0] * len(pos)
    return [i == 0 or scr[i] != scr[i - 1] or any(abs(a - b) > 1e-7 for a, b in zip(pos[i], pos[i - 1]))
            for i in range(len(pos))]


def renders(kind, f0, f1, track, fps, screens=None):
    """[a, b) frame ranges to render. A moving camera renders every frame; a teaching shot (locked camera) only its
    first frame and the frames where the stylus moves or the screen changes, each held run under GAP frames rendered
    too."""
    if kind == "card":
        return []
    if kind != "teach":
        return [[f0, f1]]
    moving = changes(f0, f1, track, fps, screens)
    runs = []
    for i, m in enumerate(moving):
        if m:
            if runs and i - runs[-1][1] < GAP:
                runs[-1][1] = i + 1
            else:
                runs.append([i, i + 1])
    return [[f0 + a, f0 + b] for a, b in runs]


def plan(m):
    fps = getattr(m, "FPS", FPS)
    tr = [list(p) for p in m.track()]
    compact = getattr(m, "COMPACT", False)
    shots = []
    for s in m.SHOTS:
        i, k, scr, a, b = s[:5]
        f0, f1 = round(a * fps), round(b * fps)
        screens = [[round(t * fps), png] for t, png in scr] if isinstance(scr, list) else None
        sh = {"id": i, "kind": k, "screen": screens[0][1] if screens else scr, "t0": a, "t1": b, "f0": f0, "f1": f1,
              "opts": s[5] if len(s) > 5 else {}, "render": renders(k, f0, f1, tr, fps, screens)}
        if screens:
            sh["screens"] = screens
        if compact and k == "teach":
            sh["frames"] = [f for f, c in zip(range(f0, f1), changes(f0, f1, tr, fps, screens)) if c]
            sh["render"] = [[f0, f0 + len(sh["frames"])]]
        shots.append(sh)
    return {"film": m.FILM, "fps": fps, "vo": m.VO, "samples": m.SAMPLES, "track": tr,
            "taps": sorted(taps(tr) + list(getattr(m, "TAPS", []))), "title": m.TITLE, "endcard": m.ENDCARD,
            "mix": getattr(m, "MIX", {}), "shots": shots}


if __name__ == "__main__":
    p = plan(load(sys.argv[1]))
    n = sum(s["f1"] - s["f0"] for s in p["shots"])
    r = sum(b - a for s in p["shots"] for a, b in s["render"])
    print(json.dumps(p, indent=1))
    print(f"{p['film']}: {len(p['shots'])} shots, {n} frames ({n / p['fps']:.1f} s), {r} to render ({100 * r / n:.0f} %)",
          file=sys.stderr)
