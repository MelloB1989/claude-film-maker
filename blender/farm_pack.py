"""Build a tablet shot into a .blend for the film-farm (docs/BLENDER-TABLET-FARM.md): the same scene render.py builds
(studio, tablet, screen layer, camera path, anchors), saved with its paths relative, and the track file written.

  blender -b -P blender/farm_pack.py -- --film <id> --shot screen|open|end [--out <file.blend>] [--res 2560x1440] [--samples 128]

The .blend is written to out/<id>/<shot>.blend and the screen layer (out/<id>/screen/ or screen.mov) is referenced
relative to it (//screen/00000.png): the farm needs the layer at the same place beside the .blend (the job's `assets`). The farm's blender engine then renders it with `-a` on its GPU.
"""
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402

import render  # noqa: E402
from lib import cli, export, look_schedule, setup  # noqa: E402


def main(argv):
    out = None
    if "--out" in argv:
        i = argv.index("--out")
        out, argv = Path(argv[i + 1]), argv[:i] + argv[i + 2:]
    a = cli.parse_args(argv + ["--mode", "final"] if "--mode" not in argv else argv)
    film, name, mod, shot, f0, f1 = render.prepare(a)
    res = cli.check_res(a.res, film.size) if a.res else cli.mode_res("final", film.size)
    scene = setup.new_scene(res, fps=film.fps, samples=a.samples or 128, engine="CYCLES", require_gpu=False)
    scene.frame_start, scene.frame_end = f0, f1 - 1
    scene["shot"], scene["film"] = name, film.id
    ctx = render.Ctx(scene, film, name, "final", f0, f1, res, film.timing(), film.spec(name),
                     look_schedule.load(film).shot(shot.get("scene") or name))
    mod.build(ctx)
    if shot.get("track"):
        print("track ->", export.track(film, shot["track"], scene.camera, f0, f1, shot=name))
    for img in bpy.data.images:  # a single still (a screenshot on a prop tablet) goes inside the .blend; the screen layer (a movie or a sequence) stays beside it
        if img.source == "FILE" and img.filepath and not img.packed_file and img.name != "Render Result":
            img.pack()
    for f in bpy.data.fonts:  # a printed word (the booklet's cover, a seat tag) needs its font on the farm, which has no films/ folder
        if f.filepath and f.filepath != "<builtin>" and not f.packed_file:
            f.pack()
    out = out or film.out / f"{name}.blend"  # next to the layer (out/<id>/screen*), so //screen... resolves on the farm
    out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out))
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=str(out))
    print(f"[{name}] saved {out}: frames [{f0}, {f1}) at {res[0]}x{res[1]}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []))
