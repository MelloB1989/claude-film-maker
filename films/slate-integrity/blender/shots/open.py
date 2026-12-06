"""The tablet shot `open` of the Slate integrity film (see ../si.py)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import si  # noqa: E402

_f0, _f1 = si.window("open")
SHOT = {"frames": [_f0, _f1], "track": ["focus"], "look": [_f0, (_f0 + _f1) // 2, _f1 - 1]}


def build(ctx):
    si.build_card(ctx, "open")
