# pilot2: the Slate tutorial film pipeline

One film = one film file, `films/<film-id>.py` (copy `films/pilot.py`): VO cues, shots, stylus track, type, mix.
Everything downstream reads the `plan.json` built from it.

    python3 blender/pilot2/plan.py blender/pilot2/films/<film-id>.py > plan.json   # prints frames vs frames to render
    blender -b -P blender/pilot2/shots.py -- --plan plan.json --src <screens> --out <dir>      # packed .blend per shot
    blender -b -P blender/pilot2/shots.py -- --plan plan.json --src <screens> --out <dir> --test FRAME --only <shot> --percent 50
    python3 blender/pilot2/farmjobs.py plan.json <farm dir>     # farm 'pilot' jobs, one per shot (its render span)
    ~/farm.sh submit pilot <abs path>.yaml --dry-run            # then without --dry-run
    blender/pilot2/assemble.sh <work dir> <shot...>             # engine box: plates, holds, qc, mezzanines pic/<shot>.mkv
    python3 blender/pilot2/type.py --overlays <dir> plan.json   # title.png, endcard.png
    python3 blender/pilot2/post.py srt|mix|master <dir>         # build host: <film>.srt, mix.wav, <film>-master.mp4

S3: `s3://BUCKET/films/<film-id>/farm/<shot>.blend` in, `s3://BUCKET/films/<film-id>/plates/<shot>/NNNN.png` out.

Budget (about $3 of farm per film): teaching shots at 32 spp (OIDN is on), and a teaching shot renders one span, from
the last still frame before the stylus moves to its last moving frame (`render` in plan.json; a still shot renders one
frame); assemble.sh holds the frames outside it by hard link. One job per shot, chunk up to 400: a farm claim costs
far more than the still frames inside a span, so never split a shot into many small jobs.
A screen change is a new shot, so it always gets a fresh first frame. Open, macro and end move the camera: every frame.
Engine-box renders of a packed .blend need OptiX turned on (`-P gpu.py`); the farm sets it itself.
