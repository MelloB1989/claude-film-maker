"""Speaks data/script.json once, each line in its speaker's voice, as the pipeline's takes (film-vo speaks one voice).

    cd tools && fleetctl secret exec ELEVENLABS_API_KEY=elevenlabs -- uv run python ../films/slate-integrity/vo_speak.py

The narrator is film.json pipeline.voice (Nishant, Indian English, the driest of three auditioned on one line); the
ending is Riya K. Rao (Indian English), the Slate explainer's voice. A take already on disk is never spoken again
(filmtools.vo.generate_takes). Each take's words come from the TTS call's own timestamps. It also writes
audio/vo/selects.json and keeps a copy of each take's word times in data/alignment/<line>.json, and of its audio in
audio/vo/cached/<line>.wav (private: kept with the app's source, see README.md), so vo_import.py rebuilds the takes.
"""
import json
import shutil
from pathlib import Path

from filmtools import config
from filmtools.vo import client_for, generate_takes

FILM = Path(__file__).resolve().parent
cfg = json.loads((FILM / "film.json").read_text())["pipeline"]["voice"]
VOICES = {
    "narrator": {**cfg, "output_format": "pcm_48000"},
    "riya": {"voice_id": "vYENaCJHl4vFKNDYPr8y", "model": "eleven_multilingual_v2", "output_format": "pcm_48000",
             "speed": 0.95, "settings": {"stability": 0.6, "similarity_boost": 0.75, "style": 0.0, "use_speaker_boost": True}},
}

if __name__ == "__main__":
    import os
    os.environ.setdefault("FILM", FILM.name)
    f = config.load()
    client = client_for(f)
    lines = json.loads((FILM / "data/script.json").read_text())["lines"]
    takes = FILM / "audio/vo/takes"
    for who, voice in VOICES.items():
        generate_takes([l for l in lines if l["speaker"] == who], client, takes, voice, takes=1)
    (FILM / "data/alignment").mkdir(parents=True, exist_ok=True)
    (FILM / "audio/vo/cached").mkdir(parents=True, exist_ok=True)
    for l in lines:
        shutil.copy2(takes / l["id"] / "1.json", FILM / "data/alignment" / f"{l['id']}.json")
        shutil.copy2(takes / l["id"] / "1.wav", FILM / "audio/vo/cached" / f"{l['id']}.wav")
    (FILM / "audio/vo/selects.json").write_text(json.dumps({l["id"]: {"take": 1, "factor": 1.0} for l in lines}, indent=1) + "\n")
