// The opening card (2.5 s+) and the end card of every film of the series: the canvas, the wordmark, plain type.
// Params: kind 'open' | 'end', n, title, recap, at (when each recap line lands), next ({n, title} or null).
import { Scene2D, type Frame } from '@kit/scene2d';
import { F, font } from '@engine/type';
import { clamp } from '@engine/util';
import { P, L } from '../lib/palette';

const ui = (w: number, px: number) => font(F.ui(w), px);
const fade = (t: number, from: number, dur = 0.25) => clamp((t - from) / dur);

export default class Card extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const t = f.lt, m = L.margin;
    c.fillStyle = P.canvas; c.fillRect(0, 0, L.W, L.H);
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.font = ui(700, 40); c.fillStyle = P.ink;
    c.fillText('Slate', m, 120);
    if (this.p('kind', 'open') === 'open') {
      const n = this.need<number>('n'), title = this.need<string>('title');
      c.globalAlpha = fade(t, 0.1);
      c.font = ui(500, 28); c.fillStyle = P.secondary;
      c.fillText(`Student guide ${n} of 8`, m, 470);
      c.font = ui(600, 88); c.fillStyle = P.ink;
      const words = title.split(' '), lines: string[] = [];
      let line = '';
      for (const w of words) { const x = line ? `${line} ${w}` : w; if (c.measureText(x).width > L.W - 2 * m && line) { lines.push(line); line = w; } else line = x; }
      lines.push(line);
      lines.forEach((s, i) => c.fillText(s, m, 570 + i * 104));
      c.globalAlpha = 1;
      return;
    }
    const recap = this.p<string[]>('recap', []), at = this.p<number[]>('at', recap.map((_, i) => 0.4 + i * 0.6));
    const next = this.p<{ n: number; title: string } | null>('next', null);
    c.font = ui(500, 28); c.fillStyle = P.secondary;
    c.globalAlpha = fade(t, 0.05);
    c.fillText('Remember', m, 280);
    recap.forEach((line, i) => {
      c.globalAlpha = fade(t, at[i]!);
      c.fillStyle = P.accent; c.fillRect(m, 352 + i * 100 - 22, 10, 10);
      c.font = ui(600, 52); c.fillStyle = P.ink;
      c.fillText(line, m + 36, 352 + i * 100);
    });
    const a = fade(t, (at.at(-1) ?? 1) + 0.6);
    c.globalAlpha = a;
    c.font = ui(500, 28); c.fillStyle = P.secondary;
    c.fillText(next ? 'Up next' : 'That is the whole guide', m, L.H - 190);
    c.font = ui(600, 44); c.fillStyle = P.ink;
    c.fillText(next ? `${next.n}  ${next.title}` : 'Good luck in your exam.', m, L.H - 130);
    c.globalAlpha = 1;
  }
}
