// The opening and end cards as overlays on the Blender plate (the tablet is the picture): the wordmark, "Student guide N of
// 8" and the title over the opener; "Remember" with its lines and "Up next" over the end shot. Hanken, #1D1D1F / #6E6E73,
// plain. Params: num, title, openEnd, endStart (film seconds), recap, at (film seconds each line shows), next.
import { Scene2D, type Frame } from '@kit/scene2d';
import { PAL, ui } from '../lib/pal';

export default class Titles extends Scene2D {
  protected override defaultBackground = 'none' as const;
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const n = this.need<number>('num'), title = this.need<string>('title');
    const openEnd = this.need<number>('openEnd'), endStart = this.need<number>('endStart');
    const recap = this.p<string[]>('recap', []), at = this.p<number[]>('at', []), next = this.p<string | null>('next', null);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    if (f.t < openEnd) {
      c.fillStyle = PAL.ink;
      c.font = ui(700, 40);
      c.fillText('Slate', 120, 66);
      c.fillStyle = PAL.second;
      c.font = ui(500, 28);
      c.fillText(`Student guide ${n} of 8`, 270, 66);
      c.fillStyle = PAL.ink;
      c.font = ui(600, 80);
      c.fillText(title, 120, 148);
    } else if (f.t >= endStart) {
      c.fillStyle = PAL.ink;
      c.font = ui(700, 40);
      c.fillText('Slate', 120, 66);
      if (next) {
        c.fillStyle = PAL.second;
        c.font = ui(500, 28);
        c.textAlign = 'right';
        c.fillText(`Up next: ${next}`, 1800, 66);
        c.textAlign = 'left';
      }
      c.fillStyle = PAL.second;
      c.font = ui(500, 28);
      c.fillText('Remember', 120, 972);
      c.font = ui(600, 42);
      c.fillStyle = PAL.ink;
      let x = 120;
      recap.forEach((line, i) => {
        if (f.t < at[i]!) return;
        c.fillText(line, x, 1040);
        x += c.measureText(line).width + 90;
      });
    }
  }
}
