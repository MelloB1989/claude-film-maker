// The series end card: what to remember from this film (a few lines landing at given times) and the film that comes
// next, with the series' dots. Params: n, recap: string[], at: [s...] (when each recap line lands), next ('film title' or '').
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { SERIES, display, drawDots, dotsWidth, drawMark, rise, ui } from '../lib/series';

export default class EndCard extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const u = this.u, t = f.lt;
    const n = this.need<number>('n');
    const recap = this.p<string[]>('recap', []);
    const at = this.p<number[]>('at', recap.map((_, i) => 0.5 + i * 0.7));
    const next = SERIES.find((x) => x.n === n + 1);
    const left = 150 * u;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.font = ui(600, 28 * u);
    c.fillStyle = rgba('accent', rise(t, 0.1, 0.5));
    c.fillText(`REMEMBER  ·  ${n} OF ${SERIES.length}`, left, 250 * u);
    recap.forEach((line, i) => {
      const a = rise(t, at[i]!, 0.6), y = 350 * u + i * 118 * u;
      c.fillStyle = rgba('accent', a);
      c.beginPath();
      c.roundRect(left, y - 34 * u + (1 - a) * 12 * u, 14 * u, 14 * u, 4 * u);
      c.fill();
      c.font = display(700, 58 * u);
      c.fillStyle = rgba('fg', a);
      c.fillText(line, left + 44 * u, y + (1 - a) * 12 * u);
    });
    // the next film
    const y0 = H - 250 * u, a = rise(t, at.at(-1)! + 0.8, 0.7);
    drawMark(c, left + 36 * u, y0 - 6 * u, 72 * u, 1, a);
    c.font = ui(600, 26 * u);
    c.fillStyle = rgba('fgDim', a);
    c.fillText(next ? 'UP NEXT' : 'THAT IS THE WHOLE GUIDE', left + 96 * u, y0 - 20 * u);
    c.font = display(700, 46 * u);
    c.fillStyle = rgba('fg', a);
    c.fillText(next ? `${next.n}  ${next.title}` : 'Good luck in your exam.', left + 96 * u, y0 + 32 * u);
    drawDots(c, W - 150 * u - dotsWidth(n, u), H - 120 * u, n, u, a);
  }
}
