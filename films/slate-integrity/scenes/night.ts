// The film's ground: the shared Slate night (look.ts drawNight: deep night, indigo / periwinkle / plum blooms, drifting
// bokeh, a vignette), the same under every Slate film.
//
// Params:
//   mood 0     offsets the night's clock, so each scene finds the blooms and bokeh somewhere of their own
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { drawNight } from './look';

export default class Night extends Scene2D {
  draw(c: CanvasRenderingContext2D, f: Frame) {
    drawNight(c, W, H, f.t + this.p('mood', 0) * 7);
  }
}
