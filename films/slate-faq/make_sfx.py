"""The film's sound effects: three short ElevenLabs sounds (one request each, cached in audio/sfx/lib/), placed on the
picture: a soft swish under every cut, a chime on each chapter card, a pop where a notice, a screen or a list comes in.

    cd tools && fleetctl secret exec ELEVENLABS_API_KEY=elevenlabs -- uv run python ../films/slate-faq/make_sfx.py <cues.json>

<cues.json> is the shots' windows and the times their visuals come in (a bun one-liner over film.ts). Writes
audio/sfx/sfx.wav (stereo, 48 kHz, as long as the voice); then `uv run film-mix --film slate-faq` mixes it.
"""
import json
import sys
from pathlib import Path

import numpy as np

from filmtools.elevenlabs import ElevenLabs
from filmtools.sfxlib import to_wav48
from filmtools.wav import SR, read_wav, write_wav

F = Path(__file__).resolve().parent
LIB = F / "audio/sfx/lib"
SOUNDS = {
    "swish": ("a very soft, airy whoosh, like a page turning on a quiet desk, clean, no music, no voice", 0.8, -21),
    "pop": ("a very soft, short, glassy interface tap, a gentle notification tick, clean, no music", 0.5, -20),
    "chime": ("a gentle warm low bell chime for a title card, short, calm, quiet, no music", 1.6, -19),
}
LIB.mkdir(parents=True, exist_ok=True)
client = None
take = {}
for name, (prompt, dur, gain) in SOUNDS.items():
    wav = LIB / f"{name}.wav"
    if not wav.exists():
        client = client or ElevenLabs(credit_log=F / "audio/credits.log")
        r = client.sound(prompt, duration_seconds=dur, prompt_influence=0.5, seed=7)
        y = to_wav48(r.audio, r.output_format, dur)
        y = y / max(1e-6, np.abs(y).max())
        n = int(0.02 * SR)
        y[-n:] *= np.linspace(1, 0, n)
        write_wav(wav, y)
    y, _ = read_wav(wav)
    take[name] = y * 10 ** (gain / 20)

cues = json.loads(Path(sys.argv[1]).read_text())
n = len(read_wav(F / "audio/vo/vo.wav")[0])
out = np.zeros(n, dtype=np.float32)


def put(name: str, t: float) -> None:
    i = max(0, int(t * SR))
    y = take[name][: n - i]
    out[i:i + len(y)] += y


for k, s in enumerate(cues):
    if k:
        put("swish", s["start"] - 0.35)
    if s["kind"] == "chapter":
        put("chime", s["start"] + 0.25)
    for j, at in enumerate(s["at"]):
        put("pop", s["start"] + (0.6 if j == 0 else at + 0.05))
write_wav(F / "audio/sfx/sfx.wav", np.stack([out, out], axis=1))
print("sfx.wav", n / SR, "s")
