"""Composite a tablet film from the static stills (blender/static_stills.py): no per-frame Blender, no camera move.

  uv run --with pillow python blender/static_comp.py --film <id> --layer <screen layer: .mov | .mp4> --audio <mix.wav> \
      --stills <dir of static_stills.py> --out out/<id>/<id>.mp4 --title "Sign in and start" --num 1 [--of 8] \
      [--recap "line one|line two" --at 77.2,80.3] [--next "Writing"] [--reflection 0.8] [--xfade 0.5] [--crf 16]

The screen layer (2560x1600, the app's screen, boxes and tap discs, nothing else) is scaled into the screen rectangle of the hero
still, the hero (opening cut out, rounded) lies over it, the glass reflection over that at `--reflection` x its strength. The
opening and end cards are the beauty still with flat type in the left margin, cross-faded over the screen shot; their spans come
from films/<id>/data/camera.json (card 'open' / 'end'). The audio is muxed in (AAC 192k). The timeline keeps the film's frames.
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parents[1]
INK, SECONDARY = (0x1D, 0x1D, 0x1F), (0x6E, 0x6E, 0x73)
W, H = 1920, 1080
X0, COL = 120, 520   # the type column in the left margin


def font(film, weight, size):
    return ImageFont.truetype(str(REPO / "films" / film / "fonts" / f"HankenGrotesk-{weight}.ttf"), size)


def wrap(d, text, f, width=COL):
    rows, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) > width and cur:
            rows.append(cur)
            cur = w
        else:
            cur = t
    return rows + [cur]


def text_png(path, items):
    """items: (text, font, colour, baseline y, line height); wraps in the column. Transparent PNG, frame size."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for text, f, col, y, lh in items:
        for row in wrap(d, text, f):
            d.text((X0, y), row, font=f, fill=col, anchor="ls")
            y += lh
    im.save(path)


def card_span(cam, kind):
    fs = [e["f"] for e in cam if e["card"] == kind]
    return (fs[0], fs[-1] + 1) if fs else (0, 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--film", required=True)
    ap.add_argument("--layer", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--stills", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--title", required=True)
    ap.add_argument("--num", type=int, required=True)
    ap.add_argument("--of", type=int, default=8)
    ap.add_argument("--recap")
    ap.add_argument("--at", help="film seconds each recap line shows, comma separated")
    ap.add_argument("--next", dest="nxt")
    ap.add_argument("--reflection", type=float, default=0.8)
    ap.add_argument("--xfade", type=float, default=0.5)
    ap.add_argument("--crf", type=int, default=16)
    ap.add_argument("--keep", help="a folder to keep the card PNGs in")
    a = ap.parse_args()
    film_dir = REPO / "films" / a.film
    cam = json.loads((film_dir / "data/camera.json").read_text())
    fps, n = cam["fps"], len(cam["frames"])
    o0, o1 = card_span(cam["frames"], "open")
    e0, e1 = card_span(cam["frames"], "end")
    st = Path(a.stills)
    rig = json.loads((st / "rig.json").read_text())["screen"]
    tmp = Path(a.keep) if a.keep else Path(tempfile.mkdtemp())
    tmp.mkdir(parents=True, exist_ok=True)
    X = a.xfade

    # the type: the open card's, then one transparent PNG per recap line, the wordmark and "Up next"
    f = lambda w, s: font(a.film, w, s)  # noqa: E731
    text_png(tmp / "open.png", [("Slate", f(700, 36), INK, 130, 0), (f"Student guide {a.num} of {a.of}", f(500, 26), SECONDARY, 470, 0),
                                (a.title, f(600, 64), INK, 560, 74)])
    recap = a.recap.split("|") if a.recap else []
    at = [float(x) for x in a.at.split(",")] if a.at else []
    if len(at) != len(recap):
        sys.exit("--at needs one time per --recap line")
    text_png(tmp / "end_base.png", [("Slate", f(700, 36), INK, 990, 0), ("Remember", f(500, 26), SECONDARY, 190, 0)]
             + ([(f"Up next: {a.nxt}", f(500, 26), SECONDARY, 880, 0)] if a.nxt else []))
    y = 270
    d = ImageDraw.Draw(Image.new("RGB", (4, 4)))
    for i, line in enumerate(recap):
        rows = len(wrap(d, line, f(600, 44)))
        text_png(tmp / f"end_{i}.png", [(line, f(600, 44), INK, y, 56)])
        y += rows * 56 + 30

    ins = ["-i", a.layer, "-loop", "1", "-framerate", str(fps), "-i", str(st / "hero_hole.png"),
           "-loop", "1", "-framerate", str(fps), "-i", str(st / "reflection.png"),
           "-loop", "1", "-framerate", str(fps), "-i", str(st / "beauty.png"),
           "-loop", "1", "-framerate", str(fps), "-i", str(tmp / "open.png"),
           "-loop", "1", "-framerate", str(fps), "-i", str(tmp / "end_base.png")]
    for i in range(len(recap)):
        ins += ["-loop", "1", "-framerate", str(fps), "-i", str(tmp / f"end_{i}.png")]
    ins += ["-i", a.audio]
    ia = 6 + len(recap)
    T = n / fps
    t_o, t_e = o1 / fps, e0 / fps
    fc = [
        f"[0:v]scale={rig['w']}:{rig['h']}:flags=lanczos:in_color_matrix=bt709:in_range=tv,format=gbrp,pad={W}:{H}:{rig['x']}:{rig['y']}:color=black,setsar=1[lay]",
        f"[1:v]format=rgba[hole]", f"[2:v]format=rgba,colorchannelmixer=aa={a.reflection}[ref]",
        "[lay][hole]overlay=0:0:format=auto[a1]", "[a1][ref]overlay=0:0:format=auto[scr]",
        # the opening card: the beauty still and its title, solid until the cut, then fading out over the screen
        f"[3:v]format=rgba[b1]", f"[3:v]format=rgba[b2]",
        "[b1][4:v]overlay=0:0:format=auto,format=rgba,"
        f"fade=t=out:st={t_o:.4f}:d={X}:alpha=1[op]",
        # the end card: the beauty still fading in over the screen, its line by line type
        f"[b2]fade=t=in:st={max(t_e - X, 0):.4f}:d={X}:alpha=1[eb]",
        "[eb][5:v]overlay=0:0:format=auto[ec0]",
    ]
    last = "ec0"
    for i, t in enumerate(at):
        fc.append(f"[{6 + i}:v]format=rgba,fade=t=in:st={t:.4f}:d=0.4:alpha=1[l{i}]")
        fc.append(f"[{last}][l{i}]overlay=0:0:format=auto[ec{i + 1}]")
        last = f"ec{i + 1}"
    fc += [f"[scr][op]overlay=0:0:format=auto:enable='lt(t,{t_o + X:.4f})'[s1]",
           f"[s1][{last}]overlay=0:0:format=auto:enable='gte(t,{max(t_e - X, 0):.4f})'[s2]",
           f"[s2]trim=duration={T:.4f},setpts=PTS-STARTPTS,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]"]
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-v", "error", "-stats", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", f"{ia}:a",
           "-r", str(fps), "-frames:v", str(n), "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf), "-colorspace", "bt709", "-color_primaries",
           "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(out)]
    print(" ".join(cmd[:6]), "...", flush=True)
    subprocess.run(cmd, check=True)
    print(f"{out}: {n} frames, {T:.2f} s; open card [{o0},{o1}), end card [{e0},{e1})")


main()
