#!/usr/bin/env python3
"""The film's YouTube caption file: out/slate-integrity/slate-integrity.srt (UTF-8), from the narration's measured words (data/vo.json).
Each line of narration is cut at its punctuation into phrases; a phrase is at most 2 lines of at most 42 characters, shown from its
first word to a moment after its last. Usage: python3 films/slate-integrity/make_srt.py [out.srt]"""
import json
import sys
import textwrap
from pathlib import Path

ROOT = Path(__file__).resolve().parent
vo = json.loads((ROOT / "data" / "vo.json").read_text())
MAXC, MAXL = 42, 2


def ts(t: float) -> str:
    ms = round(t * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def phrases(words):
    out, cur = [], []
    for w in words:
        cur.append(w)
        text = " ".join(x["w"] for x in cur)
        if (w["w"][-1] in ".,;:?!" and len(text) >= 20) or len(text) >= MAXC * MAXL - 6:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


cues = []
for line in vo["lines"]:
    for ph in phrases(line["words"]):
        text = " ".join(x["w"] for x in ph)
        lines = textwrap.wrap(text, MAXC, break_long_words=False)
        assert len(lines) <= MAXL, text
        cues.append([ph[0]["start"] - 0.05, ph[-1]["end"] + 0.3, "\n".join(lines)])
for a, b in zip(cues, cues[1:]):
    a[1] = min(a[1], b[0] - 0.02)
out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parents[1] / "out" / "slate-integrity" / "slate-integrity.srt"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text("".join(f"{i}\n{ts(max(a, 0))} --> {ts(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(cues, 1)), encoding="utf-8")
print(f"{len(cues)} cues -> {out}")
