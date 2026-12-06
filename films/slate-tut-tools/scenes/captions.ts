// Plain captions: one phrase of the narration at a time, at most two lines, centred along the bottom, every word the same
// colour (#1D1D1F), on a ground-coloured plate so they read over the plate whatever the camera is doing. Params:
// phrases [{start, end, text}] (film seconds; film.ts makes them from the voice's words).
import { Scene2D, type Frame } from '@kit/scene2d';
import { F, font } from '@engine/type';
import { clamp } from '@engine/util';
import { P, L } from '../lib/palette';

export interface Phrase { start: number; end: number; text: string }

export default class Captions extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const ph = this.p<Phrase[]>('phrases', []);
    const i = ph.findIndex((p) => f.t >= p.start && f.t < p.end);
    if (i < 0) return;
    const p = ph[i]!;
    c.font = font(F.ui(500), 36);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const maxW = 1500, words = p.text.split(/\s+/), lines: string[] = [];
    let line = '';
    for (const w of words) { const x = line ? `${line} ${w}` : w; if (c.measureText(x).width > maxW && line) { lines.push(line); line = w; } else line = x; }
    lines.push(line);
    const lh = 48, h = lines.length * lh + 24, wmax = Math.max(...lines.map((s) => c.measureText(s).width)) + 64;
    const bottom = 1052, top = bottom - h, a = clamp((f.t - p.start) / 0.12) * clamp((p.end - f.t) / 0.12);
    c.globalAlpha = a * 0.94;
    c.fillStyle = P.canvas;
    c.beginPath(); c.roundRect(L.W / 2 - wmax / 2, top, wmax, h, 20); c.fill();
    c.globalAlpha = a;
    c.fillStyle = P.ink;
    lines.forEach((s, k) => c.fillText(s, L.W / 2, top + 12 + 36 + k * lh - 4));
  }
}
