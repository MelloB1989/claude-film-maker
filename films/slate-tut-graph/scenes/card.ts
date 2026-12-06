// The opening card: canvas, the wordmark top left, "Student guide N of 8", the title. Static (the voice plays over it).
// Params: num, title, of (default 8).
import { Scene2D, type Frame } from '@kit/scene2d';
import { PAL, ui } from '../lib/pal';

export default class Card extends Scene2D {
  draw(c: CanvasRenderingContext2D, _f: Frame) {
    const n = this.need<number>('num'), title = this.need<string>('title'), of = this.p('of', 8);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.fillStyle = PAL.ink;
    c.font = ui(700, 40);
    c.fillText('Slate', 120, 130);
    c.fillStyle = PAL.second;
    c.font = ui(500, 28);
    c.fillText(`Student guide ${n} of ${of}`, 120, 470);
    c.fillStyle = PAL.ink;
    c.font = ui(600, 88);
    c.fillText(title, 120, 580);
  }
}
