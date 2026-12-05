"""Chapter and question timestamps for slate-faq, from the voice timing (data/vo.json) and the questions in film.ts.

    python3 films/slate-faq/chapters.py            # writes data/chapters.json, chapters.txt and chapters.ffmeta

chapters.txt is a video description's chapter list (m:ss title); chapters.ffmeta is for
`ffmpeg -i film.mp4 -i chapters.ffmeta -map_metadata 1 -map_chapters 1 -c copy out.mp4`; chapters.json has every
question too, with its start and end, to split the film with `ffmpeg -ss <start> -to <end>`.
"""
import json
import re
from pathlib import Path

F = Path(__file__).resolve().parent
vo = json.loads((F / "data/vo.json").read_text())
src = (F / "film.ts").read_text()
chapters = re.search(r"const CHAPTERS = \[(.*?)\];", src, re.S).group(1)
names = re.findall(r"'([^']+)'", chapters)
qs = dict(re.findall(r"id: '(q\d+)', chapter: \d, q: ('[^\n]*?'|\"[^\n]*?\"),", src))
questions = {k: v[1:-1] for k, v in qs.items()}
span = {s["id"]: s for s in vo["scenes"]}
out = {"duration": vo["duration"], "chapters": []}
order = [s["id"] for s in vo["scenes"]]
cur = None
for sid in order:
    s = span[sid]
    if sid == "intro":
        cur = {"title": "Introduction", "start": s["start"], "questions": []}
        out["chapters"].append(cur)
    elif re.fullmatch(r"c\d", sid):
        cur = {"title": names[int(sid[1]) - 1], "start": s["start"], "questions": []}
        out["chapters"].append(cur)
    elif sid == "outro":
        cur = {"title": "All the best", "start": s["start"], "questions": []}
        out["chapters"].append(cur)
    else:
        cur["questions"].append({"id": sid, "question": questions[sid], "start": s["start"], "end": s["end"]})
for i, ch in enumerate(out["chapters"]):
    ch["end"] = out["chapters"][i + 1]["start"] if i + 1 < len(out["chapters"]) else vo["duration"]
(F / "data/chapters.json").write_text(json.dumps(out, indent=1) + "\n")
mmss = lambda t: f"{int(t // 60)}:{int(t % 60):02d}"
lines = []
for ch in out["chapters"]:
    lines.append(f"{mmss(ch['start'])} {ch['title']}")
    lines += [f"  {mmss(q['start'])} {q['question']}" for q in ch["questions"]]
(F / "chapters.txt").write_text("\n".join(lines) + "\n")
meta = [";FFMETADATA1"]
for ch in out["chapters"]:
    meta += ["[CHAPTER]", "TIMEBASE=1/1000", f"START={int(ch['start'] * 1000)}", f"END={int(ch['end'] * 1000)}", f"title={ch['title']}"]
(F / "chapters.ffmeta").write_text("\n".join(meta) + "\n")
print("\n".join(lines))
