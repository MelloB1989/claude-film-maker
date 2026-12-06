"""Write a film's farm 'pilot' job files from its plan.json: one per render range of each shot (a shot's held frames are
not rendered; assemble.sh holds them), the shot's packed .blend at s3://BUCKET/films/<film>/farm/<shot>.blend (screens
packed inside, so no assets), plates to s3://BUCKET/films/<film>/plates/<shot>/ named by film frame.
  python3 blender/pilot2/farmjobs.py <plan.json> <out dir> [kinds]"""
import json
import sys
from pathlib import Path

P = json.loads(Path(sys.argv[1]).read_text())
out = Path(sys.argv[2])
kinds = sys.argv[3].split(",") if len(sys.argv) > 3 else None
out.mkdir(parents=True, exist_ok=True)
F = P["film"]
for s in P["shots"]:
    if kinds and s["kind"] not in kinds:
        continue
    rs = s["render"]
    for n, (a, b) in enumerate(rs):
        jid = f"{F}-{s['id']}" + (f"-r{n}" if len(rs) > 1 else "")
        (out / f"{jid}.yaml").write_text(f"""# {F} '{s['id']}' ({s['kind']}, {s['screen']}): film frames [{a}, {b}) of [{s['f0']}, {s['f1']}). Built by shots.py.
id: {jid}
engine: blender
frames: [{a}, {b}]
chunk: 200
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
