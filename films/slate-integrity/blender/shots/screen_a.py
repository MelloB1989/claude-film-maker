"""The tablet shot `screen_a` of the Slate integrity film (see ../si.py)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import si  # noqa: E402

SHOT = si.shot_for("screen_a")


def build(ctx):
    si.build_follow(ctx, "screen_a")
