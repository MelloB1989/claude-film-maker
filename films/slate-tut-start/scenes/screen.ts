// The SCREEN LAYER: the app's screen and nothing else, at 2560 x 1600 (a Blender tablet's screen texture): the screenshot,
// the 4 px highlight box, the tap disc and the handwriting being written, all in screen pixels. No frame, background,
// captions, labels or camera (the camera is a push-in in the 3D scene: data/camera.json). Shots cross-fade 0.25 s by the
// engine's transitions. Used when the film runs with VITE_LAYER=screen (lib/storyboard.ts). Params: src, offset, hl, taps,
// ink, blank.
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { ease, clamp, lerp } from '@engine/util';
import { W, H } from '@engine/gl';
import { PAL, rgba, ui } from '../lib/pal';

interface Hl { box: [number, number, number, number]; pad?: [number, number, number, number]; from: number; to: number }
interface Tap { t: number; at: [number, number] }
interface Ink { text: string; at: [number, number]; size: number; from: number; to: number }

export default class Screen extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private media: MediaSource | null = null;

  override async init() {
    const src = this.p<string | null>('src', null);
    if (src) this.media = await openSource(src, { id: this.ctx.id, start: this.ctx.start });
  }
  override async prepare(t: number) {
    await this.media?.prepare(t);
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    if (this.p('blank', false)) return;
    const st = this.p('offset', 0) + f.lt, k = W / 2560;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    const img = this.media?.frame(f.t);
    c.imageSmoothingQuality = 'high';
    if (img) c.drawImage(img.el, 0, 0, W, H);
    const ink = this.p<Ink | null>('ink', null);
    if (ink && st >= ink.from) {
      const p = clamp((st - ink.from) / (ink.to - ink.from));
      c.save();
      c.font = ui(500, ink.size * k);
      const w = c.measureText(ink.text).width;
      c.beginPath();
      c.rect((ink.at[0] - 30) * k, (ink.at[1] - ink.size * 1.4) * k, 30 * k + w * p, ink.size * 2 * k);
      c.clip();
      c.translate(ink.at[0] * k, ink.at[1] * k);
      c.transform(1, 0, -0.16, 1, 0, 0);
      c.fillStyle = PAL.ink2;
      c.fillText(ink.text, 0, 0);
      c.restore();
    }
    const cur = this.p<Hl[]>('hl', []).find((h) => st >= h.from && st < h.to);
    if (cur) {
      const [pl, pt, pr, pb] = (cur.pad ?? [8, 8, 8, 8]).map((q) => q * k) as [number, number, number, number];
      const [bx, by, bw, bh] = cur.box;
      const x0 = bx * k - pl, y0 = by * k - pt, w = bw * k + pl + pr, h = bh * k + pt + pb;
      const draw = clamp((st - cur.from) / 0.25), out = 1 - clamp((st - (cur.to - 0.15)) / 0.15);
      const r = Math.min(18 * k, w / 2, h / 2), perim = 2 * (w + h) - (8 - 2 * Math.PI) * r;
      c.save();
      c.globalAlpha = out;
      c.strokeStyle = PAL.ink;
      c.lineWidth = 4 * k;
      c.lineJoin = 'round';
      c.setLineDash([perim * draw, perim]);
      c.beginPath();
      c.roundRect(x0, y0, w, h, r);
      c.stroke();
      c.restore();
    }
    for (const tp of this.p<Tap[]>('taps', [])) {
      const u = (st - tp.t) / 0.35;
      if (u < 0 || u > 1) continue;
      c.save();
      c.globalAlpha = 0.3 * (1 - u);
      c.fillStyle = rgba(PAL.ink, 1);
      c.beginPath();
      c.arc(tp.at[0] * k, tp.at[1] * k, 40 * k * lerp(0.6, 1, ease.outCubic(u)), 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
}
