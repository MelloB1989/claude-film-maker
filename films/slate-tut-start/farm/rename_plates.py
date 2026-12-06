"""Bring the farm's frames home: the farm names a frame by its film number (0223.exr ...), the engine's Plate by the shot's
own index (film frame - f0). Moves/renames <frames dir>/####.exr of each shot into out/<id>/plates/<shot>/####.exr.

  python3 films/slate-tut-start/farm/rename_plates.py <frames dir> [--root <repo root>]   (the shots' f0, f1 from data/camera.json)
"""
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
frames_dir = Path(sys.argv[1])
repo = Path(sys.argv[sys.argv.index("--root") + 1]) if "--root" in sys.argv else ROOT.parents[1]
cam = json.loads((ROOT / "data/camera.json").read_text())["frames"]
for shot, card in (("open", "open"), ("screen", None), ("end", "end")):
    fs = [e["f"] for e in cam if e["card"] == card]
    f0, f1 = fs[0], fs[-1] + 1
    out = repo / "out" / "slate-tut-start" / "plates" / shot
    out.mkdir(parents=True, exist_ok=True)
    missing = [f for f in range(f0, f1) if not (frames_dir / f"{f:04d}.exr").exists()]
    if missing:
        sys.exit(f"{shot}: {len(missing)} frames missing from {frames_dir} (first {missing[0]}); not renamed")
    for f in range(f0, f1):
        shutil.copyfile(frames_dir / f"{f:04d}.exr", out / f"{f - f0:04d}.exr")
    print(f"{shot}: {f1 - f0} plates (film frames {f0}..{f1 - 1}) -> {out}")
