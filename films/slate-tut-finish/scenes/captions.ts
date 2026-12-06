// Plain captions: one phrase of the narration at a time, at most two lines, centred in the band under the tablet, every
// word the same colour. Params: phrases [{start, end, text}] (film seconds; film.ts makes them from the voice's words).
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
    c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.globalAlpha = clamp((f.t - p.start) / 0.12) * clamp((p.end - f.t) / 0.12);
    const maxW = 1560, words = p.text.split(/\s+/), lines: string[] = [];
    let line = '';
    for (const w of words) { const x = line ? `${line} ${w}` : w; if (c.measureText(x).width > maxW && line) { lines.push(line); line = w; } else line = x; }
    lines.push(line);
    const mid = (L.band.top + L.band.bottom) / 2 + 6, lh = 48;
    lines.forEach((s, k) => c.fillText(s, L.W / 2, mid - ((lines.length - 1) * lh) / 2 + k * lh + 6));
  }
}
