"""The pilot's finish: the .srt from the VO takes, the mix (VO, music bed, pen foley) and the master (shots in order,
the type layers, H.264 1920x1080 30 fps, AAC). Python 3 + ffmpeg only; runs where the work is (the build host).
  python3 post.py srt  <dir>          -> <dir>/pilot.srt
  python3 post.py mix  <dir>          -> <dir>/mix.wav
  python3 post.py master <dir>        -> <dir>/pilot-master.mp4  (needs pic/<shot>.mkv, title.png, endcard.png, mix.wav)
<dir> holds plan.json, vo/<line>.mp3|json, music.wav, sfx/tap.wav, sfx/swish.wav."""
import json
import re
import subprocess
import sys
from pathlib import Path

D = Path(sys.argv[2])
P = json.loads((D / "plan.json").read_text())
END = P["shots"][-1]["t1"]


def ts(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def wrap(text, n=42):
    if len(text) <= n:
        return text
    words = text.split()
    best = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:]))))
    return " ".join(words[:best]) + "\n" + " ".join(words[best:])


def srt():
    """One cue per sentence (two lines at most), timed by the take's own word timings."""
    cues = []
    for line, t0 in P["vo"].items():
        words = json.loads((D / "vo" / f"{line}.json").read_text())["words"]
        cur = []
        for w in words:
            cur.append(w)
            if re.search(r"[.?!]$", w["w"]) or w is words[-1]:
                text = " ".join(x["w"] for x in cur)
                cues.append((t0 + cur[0]["start"], t0 + cur[-1]["end"], text))
                cur = []
    out = []
    for i, (a, b, text) in enumerate(cues, 1):
        nxt = cues[i][0] if i < len(cues) else END
        out.append(f"{i}\n{ts(a)} --> {ts(min(b + 0.6, nxt - 0.05))}\n{wrap(text)}\n")
    (D / "pilot.srt").write_text("\n".join(out))
    print("srt", len(cues), "cues")


def mix():
    taps = P["taps"]
    ins, fl = [], []
    k = 0
    vo = []
    for line, t0 in P["vo"].items():
        ins += ["-i", str(D / "vo" / f"{line}.mp3")]
        fl.append(f"[{k}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay={int(t0 * 1000)}:all=1[v{k}]")
        vo.append(f"[v{k}]")
        k += 1
    fl.append(f"{''.join(vo)}amix=inputs={len(vo)}:normalize=0,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120,"
              f"volume=1.0,apad=whole_dur={END}[vo]")
    fl.append("[vo]asplit=2[vom][vosc]")
    # the bed: 80 bpm, extended past its 79.1 s by repeating bars 13-16 (36-48 s), cut on the bar line
    ins += ["-i", str(D / "music.wav")]
    m = k
    k += 1
    fl.append(f"[{m}:a]aresample=48000,asplit=2[ma][mb]")
    fl.append("[ma]atrim=0:48.2,asetpts=PTS-STARTPTS[m1]")
    fl.append("[mb]atrim=36:79.109,asetpts=PTS-STARTPTS[m2]")
    fl.append(f"[m1][m2]acrossfade=d=0.4:c1=tri:c2=tri,atrim=0:{END},afade=t=in:d=1.2,afade=t=out:st={END - 3.2}:d=3.2,"
              # the Submit tap: the music drops out for one beat
              "volume=0.08:enable='between(t,25.85,26.6)',volume=0.7:enable='gte(t,84.4)',volume=0.42[bed]")
    fl.append("[bed][vosc]sidechaincompress=threshold=0.025:ratio=5:attack=30:release=450:makeup=1[mus]")
    # foley: the nib on the glass; the Submit tap is the most present, the first landing the softest
    ins += ["-i", str(D / "sfx" / "tap.wav"), "-i", str(D / "sfx" / "swish.wav")]
    tp, sw = k, k + 1
    fl.append(f"[{tp}:a]aresample=48000,aformat=channel_layouts=stereo,asplit={len(taps)}" + "".join(f"[t{i}]" for i in range(len(taps))))
    fx = []
    for i, t in enumerate(taps):
        g = 0.55 if abs(t - 25.9) < 0.01 else (0.16 if i == 0 else 0.26)
        fl.append(f"[t{i}]volume={g},adelay={int((t - 0.004) * 1000)}:all=1[tt{i}]")
        fx.append(f"[tt{i}]")
    fl.append(f"[{sw}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.10,adelay=12750:all=1[sw]")
    fx.append("[sw]")
    fl.append(f"{''.join(fx)}amix=inputs={len(fx)}:normalize=0[fx]")
    fl.append(f"[vom][mus][fx]amix=inputs=3:normalize=0,atrim=0:{END},loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000[out]")
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *ins, "-filter_complex", ";".join(fl), "-map", "[out]",
           "-c:a", "pcm_s24le", "-ar", "48000", str(D / "mix.wav")]
    subprocess.run(cmd, check=True)
    print("mix ok")


def master():
    shots = P["shots"]
    lst = D / "pic" / "list.txt"
    lst.write_text("".join(f"file '{s['id']}.mkv'\n" for s in shots))
    o, e = shots[0], shots[-1]
    fl = [
        "[0:v]setpts=PTS-STARTPTS[pic]",
        # the title fades up over the opener's desk and leaves before the cut; the end card's type settles in
        f"[1:v]format=rgba,fade=t=in:st=0.7:d=0.9:alpha=1,fade=t=out:st={o['t1'] - 1.2}:d=0.8:alpha=1[ti]",
        f"[2:v]format=rgba,fade=t=in:st={e['t0'] + 0.6}:d=1.0:alpha=1,setpts=PTS-STARTPTS[ec]",
        "[pic][ti]overlay=0:0:eof_action=pass[a]",
        f"[a][ec]overlay=0:0:enable='gte(t,{e['t0']})'[b]",
        f"[b]fade=t=out:st={END - 1.0}:d=1.0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]",
    ]
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
           "-f", "concat", "-safe", "0", "-i", str(lst),
           "-loop", "1", "-framerate", "30", "-t", str(o["t1"]), "-i", str(D / "title.png"),
           "-loop", "1", "-framerate", "30", "-t", str(END), "-i", str(D / "endcard.png"),
           "-i", str(D / "mix.wav"),
           "-filter_complex", ";".join(fl), "-map", "[v]", "-map", "3:a",
           "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-tune", "film",
           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
           "-r", "30", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-t", str(END),
           str(D / "pilot-master.mp4")]
    subprocess.run(cmd, check=True)
    print("master ok")


{"srt": srt, "mix": mix, "master": master}[sys.argv[1]]()
