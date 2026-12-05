"""Brings the narration's cached clips back as the pipeline's takes, so nothing is spoken again.

    cd tools && uv run python ../films/slate-integrity/vo_import.py

audio/vo/cached/<line>.wav are the takes vo_speak.py spoke once (private: kept with the app's source, README.md);
data/alignment/<line>.json are their take records with the word times from the TTS call. This puts both back at
audio/vo/takes/<line>/1.{wav,json} and writes audio/vo/selects.json; then film-pace → film-edit → film-vo-chain →
film-mix as usual.
"""
import json
import shutil
from pathlib import Path

FILM = Path(__file__).resolve().parent
lines = json.loads((FILM / "data/script.json").read_text())["lines"]
for line in lines:
    out = FILM / "audio/vo/takes" / line["id"]
    out.mkdir(parents=True, exist_ok=True)
    shutil.copy2(FILM / "audio/vo/cached" / f"{line['id']}.wav", out / "1.wav")
    shutil.copy2(FILM / "data/alignment" / f"{line['id']}.json", out / "1.json")
(FILM / "audio/vo/selects.json").write_text(json.dumps({l["id"]: {"take": 1, "factor": 1.0} for l in lines}, indent=1) + "\n")
print(f"{len(lines)} takes restored")
