// The ground of every film of the series: the Slate night (lib/look.ts drawNight, shared with the FAQ's look): deep night,
// three slow colour blooms (indigo, periwinkle, plum) and drifting bokeh. A pure function of the film's time.
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { drawNight } from '../lib/look';

export default class Night extends Scene2D {
  draw(c: CanvasRenderingContext2D, f: Frame) {
    drawNight(c, W, H, f.t, 0);
  }
}
