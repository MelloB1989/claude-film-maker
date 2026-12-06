"""Write a film's farm 'pilot' job files from its plan.json: one per shot, its render span in one chunk of up to 400
frames (a shot's held frames outside the span are not rendered; assemble.sh holds them), the shot's packed .blend at s3://BUCKET/films/<film>/farm/<shot>.blend (screens
packed inside, so no assets), plates to s3://BUCKET/films/<film>/plates/<shot>/ named by film frame.
  python3 blender/pilot2/farmjobs.py <plan.json> <out dir> [kinds] [--half]
--half: only the second half of each shot's range, job id <film>-<shot>-b (the engine box renders the first half)."""
import json
import sys
from pathlib import Path

P = json.loads(Path(sys.argv[1]).read_text())
out = Path(sys.argv[2])
half = "--half" in sys.argv
args = [a for a in sys.argv if a != "--half"]
kinds = args[3].split(",") if len(args) > 3 else None
out.mkdir(parents=True, exist_ok=True)
F = P["film"]
for s in P["shots"]:
    if kinds and s["kind"] not in kinds:
        continue
    rs = s["render"]
    if half:
        rs = [[(s["f0"] + s["f1"]) // 2, s["f1"]]]
    for n, (a, b) in enumerate(rs):
        jid = f"{F}-{s['id']}" + ("-b" if half else f"-r{n}" if len(rs) > 1 else "")
        (out / f"{jid}.yaml").write_text(f"""# {F} '{s['id']}' ({s['kind']}, {s['screen']}): film frames [{a}, {b}) of [{s['f0']}, {s['f1']}). Built by shots.py.
id: {jid}
engine: blender
frames: [{a}, {b}]
chunk: 400
privacy: public
presenter: false
output: {{prefix: "s3://BUCKET/films/{F}/plates/{s['id']}/", ext: png, pad: 4, fps: {P['fps']}}}
blender:
  version: "5.2.2"
  device: OPTIX
  file: "s3://BUCKET/films/{F}/farm/{s['id']}.blend"
  resolution: [1920, 1080]
  samples: {P['samples'][s['kind']]}
""")
        print(jid, b - a)
