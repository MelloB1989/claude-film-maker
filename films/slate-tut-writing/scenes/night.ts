// The ground of every shot of the Slate guide: the shared night look (look.ts: deep night, a drifting indigo / periwinkle
// / plum mesh, bokeh, a soft vignette), drawn on film time so one night continues across the cuts of a scene.
import { Scene2D, type Frame } from '@kit/scene2d';
import { H, W } from '@engine/gl';
import { drawNight } from './look';

export default class Night extends Scene2D {
  draw(c: CanvasRenderingContext2D, f: Frame) {
    // the film's logical frame is 1920 x 1080 and look.ts draws in it
    drawNight(c, W, H, f.t, this.p<number>('par', 0));
  }
}
