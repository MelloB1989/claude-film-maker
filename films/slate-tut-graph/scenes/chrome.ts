// An overlay for the middle of a film: the series label top left and the series' dots top right, hidden while the sting
// and the end card are up. Params: n, title, from, to (film seconds).
import { Scene2D, type Frame } from '@kit/scene2d';
import { W } from '@engine/gl';
import { rgba } from '@engine/palette';
import { clamp } from '@engine/util';
import { SERIES, display, drawDots, dotsWidth, drawMark, ui } from '../lib/series';

export default class Chrome extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const u = this.u;
    const n = this.need<number>('num'), title = this.need<string>('title');
    const from = this.need<number>('from'), to = this.need<number>('to');
    const a = clamp((f.t - from) / 0.6) * clamp((to - f.t) / 0.5);
    if (a <= 0) return;
    const x = 56 * u, y = 62 * u;
    // a soft scrim so the label reads over a zoomed screen
    const sc = c.createLinearGradient(0, 0, 0, 132 * u);
    sc.addColorStop(0, rgba('bg', 0.96 * a));
    sc.addColorStop(0.7, rgba('bg', 0.8 * a));
    sc.addColorStop(1, rgba('bg', 0));
    c.fillStyle = sc;
    c.fillRect(0, 0, W, 132 * u);
    drawMark(c, x + 22 * u, y, 44 * u, 1, a);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = ui(700, 24 * u);
    c.fillStyle = rgba('fg', a);
    c.fillText(`${n}  ${title}`, x + 62 * u, y - 1 * u);
    c.font = ui(500, 17 * u);
    c.fillStyle = rgba('fgDim', a * 0.9);
    c.fillText('SLATE STUDENT GUIDE', x + 62 * u, y + 24 * u);
    drawDots(c, W - 56 * u - dotsWidth(n, u), y, n, u, a);
  }
}
