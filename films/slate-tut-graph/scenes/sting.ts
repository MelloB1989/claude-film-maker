// The series sting's flat layer, over the night and under Hero3D's extruded "Slate": the guide's number over it, the
// film's title and the series' dots under it. Params: num (the film's number in the series), title.
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { SERIES, display, drawDots, dotsWidth, drawMark, rise, ui } from '../lib/series';

export default class Sting extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const u = this.u, t = f.lt;
    const n = this.need<number>('num'), title = this.need<string>('title');
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    const a = rise(t, 0.5, 0.7);
    const kick = `STUDENT GUIDE  ·  ${n} OF ${SERIES.length}`;
    c.font = ui(700, 34 * u);
    const kw = c.measureText(kick).width, mark = 52 * u, gap = 22 * u, x0 = W / 2 - (mark + gap + kw) / 2, ky = H * 0.285 + (1 - a) * 12 * u;
    drawMark(c, x0 + mark / 2, ky, mark, 1, a);
    c.textAlign = 'left';
    c.fillStyle = rgba('accentBright', a);
    c.fillText(kick, x0 + mark + gap, ky);
    c.textAlign = 'center';
    const b = rise(t, 1.5, 0.7);
    c.font = display(800, 96 * u);
    c.fillStyle = rgba('fg', b);
    c.fillText(title, W / 2, H * 0.755 + (1 - b) * 24 * u);
    drawDots(c, W / 2 - dotsWidth(n, u) / 2, H * 0.875, n, u, rise(t, 1.9, 0.5));
  }
}
