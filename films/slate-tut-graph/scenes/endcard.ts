// The series end card, over the night: what to remember from this film (big lines landing on the voice) and the film that
// comes next, with the series' dots. Params: num, recap: string[], at: [s...] (when each recap line lands).
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { clamp } from '@engine/util';
import { SERIES, display, drawDots, dotsWidth, drawMark, rise, ui } from '../lib/series';

export default class EndCard extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const u = this.u, t = f.lt;
    const n = this.need<number>('num');
    const recap = this.p<string[]>('recap', []);
    const at = this.p<number[]>('at', recap.map((_, i) => 0.5 + i * 0.7));
    const next = SERIES.find((x) => x.n === n + 1);
    const left = 160 * u;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.font = ui(700, 30 * u);
    c.fillStyle = rgba('accentBright', rise(t, 0.1, 0.5));
    c.fillText(`REMEMBER  ·  ${n} OF ${SERIES.length}`, left, 215 * u);
    recap.forEach((line, i) => {
      const a = rise(t, at[i]!, 0.6), y = 340 * u + i * 150 * u;
      c.save();
      c.shadowColor = rgba('accent', 0.55 * a);
      c.shadowBlur = 30 * u;
      c.fillStyle = rgba('accent2', a);
      c.beginPath();
      c.roundRect(left, y - 46 * u + (1 - a) * 14 * u, 18 * u, 18 * u, 5 * u);
      c.fill();
      c.restore();
      c.font = display(800, 66 * u);
      c.fillStyle = rgba('fg', a);
      c.fillText(line, left + 56 * u, y + (1 - a) * 14 * u);
    });
    // the mark, large and glowing, floating on the right: the card is not a left-hand column on an empty frame
    const ma = rise(t, 0.3, 1.0);
    c.save();
    c.shadowColor = rgba('accent', 0.7 * ma);
    c.shadowBlur = 90 * u;
    drawMark(c, W * 0.845, H * 0.42 + 8 * u * Math.sin(t * 0.9), 300 * u, clamp((t - 0.3) / 1.6), ma);
    c.restore();
    const y0 = H - 200 * u, a = rise(t, at.at(-1)! + 0.8, 0.7);
    drawMark(c, left + 36 * u, y0 - 6 * u, 72 * u, 1, a);
    c.font = ui(700, 26 * u);
    c.fillStyle = rgba('fgDim', a);
    c.fillText(next ? 'UP NEXT' : 'THAT IS THE WHOLE GUIDE', left + 96 * u, y0 - 20 * u);
    c.font = display(700, 50 * u);
    c.fillStyle = rgba('fg', a);
    c.fillText(next ? `${next.n}  ${next.title}` : 'Good luck in your exam.', left + 96 * u, y0 + 36 * u);
    drawDots(c, W - 160 * u - dotsWidth(n, u), H - 100 * u, n, u, a);
  }
}
