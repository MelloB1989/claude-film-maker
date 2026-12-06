"""Bring the farm's frames home: the farm names a frame by its film number (0223.exr ...), the engine's Plate by the shot's
own index (film frame - f0). Moves/renames <frames dir>/####.exr of each shot into out/<id>/plates/<shot>/####.exr.

  python3 films/slate-tut-start/farm/rename_plates.py <frames dir> [--root <repo root>]   (the shots' f0, f1 from data/camera.json)
"""
import json
import re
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
    # the farm's file names come from the job's frames (film frame at submit time); the film may have moved since (the end
    # job was rendered at [2307, 2659), the film's end card is now [2308, 2660)): plate i = the i-th file of the job
    y0 = int(re.search(r"frames:\s*\[\s*(\d+)", (ROOT / "farm" / f"{shot}.yaml").read_text()).group(1))
    out = repo / "out" / "slate-tut-start" / "plates" / shot
    out.mkdir(parents=True, exist_ok=True)
    names = [y0 + i for i in range(f1 - f0)]
    missing = [f for f in names if not (frames_dir / f"{f:04d}.exr").exists()]
    if missing:
        sys.exit(f"{shot}: {len(missing)} frames missing from {frames_dir} (first {missing[0]}); not renamed")
    for i, f in enumerate(names):
        shutil.copyfile(frames_dir / f"{f:04d}.exr", out / f"{i:04d}.exr")
    print(f"{shot}: {f1 - f0} plates (film frames {f0}..{f1 - 1}, farm files {names[0]}..{names[-1]}) -> {out}")
