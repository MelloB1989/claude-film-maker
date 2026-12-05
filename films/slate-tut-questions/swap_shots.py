"""Records which shots are real: data/shots.json {key: true} when assets/shots/<key>.png exists.  python swap_shots.py"""
import json
from pathlib import Path
HERE = Path(__file__).resolve().parent
keys = json.loads((HERE / "data/placeholders.json").read_text())["shots"]
real = {k: (HERE / f"assets/shots/{k}.png").exists() for k in keys}
(HERE / "data/shots.json").write_text(json.dumps(real, indent=1) + "\n")
print({k: v for k, v in real.items()})
