"""Write the farm 'pilot' job files from plan.py: one per shot, the packed .blend at s3://BUCKET/pilot/farm/<shot>.blend
(screens packed inside, so no assets), plates to s3://BUCKET/pilot/plates/<shot>/ named by film frame.
  python blender/pilot2/farmjobs.py <out dir> [kinds]"""
import sys
from pathlib import Path

import plan as P

out = Path(sys.argv[1])
kinds = sys.argv[2].split(",") if len(sys.argv) > 2 else None
out.mkdir(parents=True, exist_ok=True)
for s in P.plan()["shots"]:
    if kinds and s["kind"] not in kinds:
        continue
    (out / f"{s['id']}.yaml").write_text(f"""# pilot2 '{s['id']}' ({s['kind']}, {s['screen']}): film frames [{s['f0']}, {s['f1']}). Built by shots.py.
id: pilot-{s['id']}
engine: blender
frames: [{s['f0']}, {s['f1']}]
chunk: 200
privacy: public
presenter: false
output: {{prefix: "s3://BUCKET/pilot/plates/{s['id']}/", ext: png, pad: 4, fps: 30}}
blender:
  version: "5.2.2"
  device: OPTIX
  file: "s3://BUCKET/pilot/farm/{s['id']}.blend"
  resolution: [1920, 1080]
  samples: {P.SAMPLES[s['kind']]}
""")
    print(s["id"])
