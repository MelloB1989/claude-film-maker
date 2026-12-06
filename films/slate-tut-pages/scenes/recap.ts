// The end card: a plain "Remember" list on the canvas, then "Up next" in small type, then the wordmark.
// Params: num, recap (lines), at (scene seconds each line shows), next (the next film's title, optional).
import { Scene2D, type Frame } from '@kit/scene2d';
import { PAL, ui } from '../lib/pal';
import { SERIES } from '../lib/series';

export default class Recap extends Scene2D {
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const n = this.need<number>('num'), recap = this.need<string[]>('recap'), at = this.need<number[]>('at');
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.fillStyle = PAL.second;
    c.font = ui(500, 28);
    c.fillText('Remember', 120, 190);
    recap.forEach((line, i) => {
      if (f.lt < at[i]!) return;
      c.fillStyle = PAL.ink;
      c.font = ui(600, 72);
      c.fillText(line, 120, 330 + i * 130);
    });
    const next = SERIES.find((s) => s.n === n + 1);
    if (next) {
      c.fillStyle = PAL.second;
      c.font = ui(500, 28);
      c.fillText(`Up next: ${next.title}`, 120, 880);
    }
    c.fillStyle = PAL.ink;
    c.font = ui(700, 40);
    c.fillText('Slate', 120, 990);
  }
}
