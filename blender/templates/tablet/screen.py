"""The tablet shot `screen` of a film (copy to films/<id>/blender/shots/screen.py; docs/ADOPTION-TABLET.md). Its frames, its tracked
points and its camera come from films/<id>/data/camera.json (and overlays.json); the screen layer is found by
lib/screenrig.py find_layer. Nothing film-specific is here."""
from pathlib import Path

from lib import screenrig

ROOT = Path(__file__).resolve().parents[2]  # films/<id>/
SHOT = screenrig.shot_for(ROOT, "screen")


def build(ctx):
    screenrig.build_shot(ctx, "screen", ROOT)
