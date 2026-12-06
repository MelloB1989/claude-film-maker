#!/usr/bin/env python3
"""Fetch the farm's plates of slate-integrity and name them for the engine: out/slate-integrity/plates/<plate>/####.exr,
#### = film frame - the plate's first frame (data/overlays.json "plates"). Usage: fetch_plates.py <bucket> [plate ...]"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
bucket, only = sys.argv[1], sys.argv[2:]
src_of = dict(a.split('=') for a in only if '=' in a)  # a re-run job's folder: pen=pen2
only = [a.split('=')[0] for a in only]
plates = json.loads((ROOT / "data" / "overlays.json").read_text())["plates"]
for name, (f0, f1) in plates.items():
    if only and name not in only:
        continue
    raw = REPO / "out" / "slate-integrity" / "farm-raw" / name
    raw.mkdir(parents=True, exist_ok=True)
    subprocess.run(["aws", "s3", "sync", f"s3://{bucket}/slate/plates/slate-integrity/{src_of.get(name, name)}/", str(raw), "--exclude", "*", "--include", "*.exr"], check=True)
    out = REPO / "out" / "slate-integrity" / "plates" / name
    out.mkdir(parents=True, exist_ok=True)
    n = 0
    for f in range(f0, f1):
        src = raw / f"{f:04d}.exr"
        if src.exists():
            src.replace(out / f"{f - f0:04d}.exr")
            n += 1
    print(f"{name}: {n}/{f1 - f0} frames")
