"""Brings the narration's cached ElevenLabs clips into the audio pipeline as its takes, so nothing is spoken again.

    cd tools && uv run python ../films/slate-student-explainer/vo_import.py

audio/vo/cached/<scene>-<hash>.mp3 are the clips spoken once for data/script.json's lines (voice Riya K. Rao, Indian
English, eleven_multilingual_v2: film.json pipeline.voice). data/alignment/<line>.json holds each clip's forced
alignment (/v1/forced-alignment, 1 credit a clip, measured once). This writes the takes as film-vo would have
(audio/vo/takes/<line>/1.wav at 48 kHz + 1.json with the measured word times, marked aligned, so film-realign skips
them) and audio/vo/selects.json; then the chain goes on as usual: film-pace → film-edit → film-vo-chain → film-mix.
"""
import json
import subprocess
from pathlib import Path

import numpy as np

from filmtools.realign import map_words, tokens
from filmtools.wav import SR, write_wav

FILM = Path(__file__).resolve().parent
voice = json.loads((FILM / "film.json").read_text())["pipeline"]["voice"]
selects = {}
for line in json.loads((FILM / "data/script.json").read_text())["lines"]:
    al = json.loads((FILM / "data/alignment" / f"{line['id']}.json").read_text())
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", FILM / "audio/vo/cached" / al["clip"], "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], check=True, capture_output=True).stdout
    x = np.frombuffer(pcm, dtype=np.float32)
    out = FILM / "audio/vo/takes" / line["id"]
    out.mkdir(parents=True, exist_ok=True)
    write_wav(out / "1.wav", x, SR)
    (out / "1.json").write_text(json.dumps({
        "line": line["id"], "take": 1, "text": line["text"], "voice_id": voice["voice_id"], "model_id": voice["model"],
        "speed": voice.get("speed"), "sr": SR, "duration": round(len(x) / SR, 4), "cost": 0, "request_id": "cached",
        "words": map_words(tokens(line["text"]), al["words"]), "aligned": "forced", "align_loss": al.get("loss"),
    }, indent=1))
    selects[line["id"]] = {"take": 1, "factor": 1.0}
    print(f"{line['id']}: {len(x) / SR:.2f} s")
(FILM / "audio/vo/selects.json").write_text(json.dumps(selects, indent=1) + "\n")
