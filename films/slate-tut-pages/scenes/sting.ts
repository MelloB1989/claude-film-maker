// The series sting: Slate's mark draws itself, the wordmark rises, then the film's number and title. Params: n (the
// film's number in the series), title. Every film of the series opens with it.
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { clamp } from '@engine/util';
import { SERIES, display, drawDots, dotsWidth, drawMark, rise, ui } from '../lib/series';

export default class Sting extends Scene2D {
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const u = this.u, t = f.lt;
    const n = this.need<number>('num'), title = this.need<string>('title');
    // a calm wash behind the mark
    const g = c.createRadialGradient(W / 2, H * 0.44, 0, W / 2, H * 0.44, 760 * u);
    g.addColorStop(0, 'rgba(231,236,255,0.95)');
    g.addColorStop(1, 'rgba(231,236,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const cy = H * 0.4;
    const s = 150 * u * (0.86 + 0.14 * rise(t, 0, 0.7));
    drawMark(c, W / 2 - 220 * u, cy, s, clamp((t - 0.25) / 0.7), rise(t, 0, 0.35));
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = display(800, 150 * u);
    const a = rise(t, 0.45, 0.7);
    c.fillStyle = rgba('fg', a);
    c.fillText('Slate', W / 2 - 120 * u, cy + 6 * u + (1 - a) * 26 * u);
    c.textAlign = 'center';
    c.font = ui(600, 30 * u);
    c.fillStyle = rgba('fgDim', rise(t, 1.0, 0.5));
    c.fillText(`STUDENT GUIDE  ·  ${n} OF ${SERIES.length}`, W / 2, cy + 150 * u);
    c.font = display(700, 64 * u);
    const b = rise(t, 1.3, 0.6);
    c.fillStyle = rgba('accent', b);
    c.fillText(title, W / 2, cy + 235 * u + (1 - b) * 20 * u);
    drawDots(c, W / 2 - dotsWidth(n, u) / 2, H * 0.74, n, u, rise(t, 1.6, 0.5));
  }
}
