"""Brings the narration's cached clips back into the audio pipeline as its takes, so nothing is spoken again.

    cd tools && uv run python ../films/<id>/vo_import.py

audio/vo/cached/<line>.mp3 and <line>.json are the clips spoken once by ElevenLabs for data/script.json (voice Riya K.
Rao, Indian English: film.json pipeline.voice) and each take's metadata with its measured word times; they are private
inputs, kept with the app (slate-native tools/tutorial-videos/<id>/vo/). This writes the takes as film-vo would have
(audio/vo/takes/<line>/1.wav at 48 kHz + 1.json) and audio/vo/selects.json; then: film-pace, film-edit, film-vo-chain,
film-temptrack, film-mix as usual.
"""
import json
import shutil
import subprocess
from pathlib import Path

import numpy as np

from filmtools.wav import SR, write_wav

FILM = Path(__file__).resolve().parent
selects = {}
for line in json.loads((FILM / "data/script.json").read_text())["lines"]:
    src = FILM / "audio/vo/cached"
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", src / f"{line['id']}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(pcm, dtype=np.float32)
    out = FILM / "audio/vo/takes" / line["id"]
    out.mkdir(parents=True, exist_ok=True)
    write_wav(out / "1.wav", x, SR)
    meta = json.loads((src / f"{line['id']}.json").read_text())
    meta["duration"] = round(len(x) / SR, 4)
    (out / "1.json").write_text(json.dumps(meta, indent=1))
    selects[line["id"]] = {"take": 1, "factor": 1.0}
(FILM / "audio/vo/selects.json").write_text(json.dumps(selects, indent=1) + "\n")
print(len(selects), "takes")
