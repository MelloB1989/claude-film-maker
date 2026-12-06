"""Check every plate of a shot: missing frames, magenta (a missing texture), black or blown frames, and for teaching
shots the UI's sharpness (the screen region's Laplacian energy, against the shot's median). Writes a contact sheet
(one frame a second) for a look by eye.  python3 qc.py <plates dir> <f0> <f1> <kind> <sheet.png>"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

d, f0, f1, kind, sheet = Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
bad, sharp, thumbs = [], {}, []
for f in range(f0, f1):
    p = d / f"{f:04d}.png"
    if not p.exists() or p.stat().st_size == 0:
        bad.append((f, "missing"))
        continue
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = ((r > 200) & (b > 200) & (g < 60)).mean()
    if mag > 0.0005:
        bad.append((f, f"magenta {mag:.4f}"))
    m = a.mean()
    if m < 8 or m > 250:
        bad.append((f, f"mean {m:.0f}"))
    if kind == "teach":
        y = a[90:185, 240:800].mean(axis=2)  # the header text, top left: the stylus never goes there
        lap = np.abs(4 * y[1:-1, 1:-1] - y[:-2, 1:-1] - y[2:, 1:-1] - y[1:-1, :-2] - y[1:-1, 2:]).mean()
        sharp[f] = lap
    if (f - f0) % 30 == 0:
        thumbs.append(Image.open(p).convert("RGB").resize((480, 270)))
if sharp:
    med = float(np.median(list(sharp.values())))
    for f, v in sharp.items():
        if v < 0.8 * med:
            bad.append((f, f"soft {v:.2f} vs {med:.2f}"))
if thumbs:
    cols = 4
    rows = (len(thumbs) + cols - 1) // cols
    S = Image.new("RGB", (480 * cols, 270 * rows), (0, 0, 0))
    for i, t in enumerate(thumbs):
        S.paste(t, (480 * (i % cols), 270 * (i // cols)))
    S.save(sheet)
print(d.name, f"{f1 - f0} frames", "OK" if not bad else f"{len(bad)} issues: {bad[:8]}", f"sharp median {np.median(list(sharp.values())):.2f}" if sharp else "")
