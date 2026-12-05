// The series sting's 2D layer, over a mesh gradient and an extruded "Slate" (Hero3D): Slate's mark draws itself above
// the word, then the film's number and title and the series' dots. Params: n, title.
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { clamp } from '@engine/util';
import { SERIES, display, drawDots, dotsWidth, drawMark, rise, ui } from '../lib/series';

export default class Sting extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const u = this.u, t = f.lt;
    const n = this.need<number>('n'), title = this.need<string>('title');
    drawMark(c, W / 2, H * 0.2, 96 * u * (0.86 + 0.14 * rise(t, 0, 0.7)), clamp((t - 0.2) / 0.7), rise(t, 0, 0.35));
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = ui(600, 28 * u);
    c.fillStyle = rgba('fgDim', rise(t, 1.0, 0.5));
    c.fillText(`STUDENT GUIDE  ·  ${n} OF ${SERIES.length}`, W / 2, H * 0.67);
    c.font = display(700, 66 * u);
    const b = rise(t, 1.25, 0.6);
    c.fillStyle = rgba('fg', b);
    c.fillText(title, W / 2, H * 0.755 + (1 - b) * 20 * u);
    drawDots(c, W / 2 - dotsWidth(n, u) / 2, H * 0.88, n, u, rise(t, 1.6, 0.5));
  }
}
