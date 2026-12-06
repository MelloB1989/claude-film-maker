// The SCREEN LAYER (docs/ADOPTION-TABLET.md): the app's screen and nothing else, 2560 x 1600 (a Blender tablet's screen
// texture): the screenshot, the 4 px #1D1D1F highlight box and the tap disc, all in screen pixels, no frame, background,
// caption or label. Shots crossfade 0.25 s by the engine's transitions. Used when the film runs with VITE_LAYER=screen.
// Params: src, offset (scene time at the shot's start), hl [{box, from, to}], taps [{t, at}]; `blank` draws white.
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { ease, clamp, lerp } from '@engine/util';
import { W, H } from '@engine/gl';
import { P } from '../lib/palette';

/** box: the control's real bounds (screen px); r: its corner radius (default 18); ellipse: the control is an oval. */
export interface Hl { box: [number, number, number, number]; from: number; to: number; r?: number; ellipse?: boolean }
export interface Tap { t: number; at: [number, number] }

export default class Screen extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private media: MediaSource | null = null;

  override async init() {
    const src = this.p<string | null>('src', null);
    if (src) this.media = await openSource(src, { id: this.ctx.id, start: this.ctx.start, rate: 1, offset: 0, loop: true });
  }
  override async prepare(t: number) {
    await this.media?.prepare(t);
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    if (this.p('blank', false)) return;
    const st = this.p('offset', 0) + f.lt;
    const hl = this.p<Hl[]>('hl', []), taps = this.p<Tap[]>('taps', []);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    const img = this.media?.frame(f.t);
    c.imageSmoothingQuality = 'high';
    if (img) c.drawImage(img.el, 0, 0, W, H);
    const k = W / 2560;
    const cur = hl.find((h) => st >= h.from && st < h.to);
    if (cur) {
      const pad = 10 * k, [bx, by, bw, bh] = cur.box; // 10 px of free space round the control, never over its neighbours' text
      const x0 = bx * k - pad, y0 = by * k - pad, w = bw * k + 2 * pad, h = bh * k + 2 * pad;
      const draw = clamp((st - cur.from) / 0.25), out = 1 - clamp((st - (cur.to - 0.15)) / 0.15);
      const r = Math.min((cur.r ?? 18) * k, w / 2, h / 2);
      const perim = cur.ellipse ? Math.PI * (3 * (w / 2 + h / 2) - Math.sqrt((3 * w / 2 + h / 2) * (w / 2 + 3 * h / 2))) : 2 * (w + h) - (8 - 2 * Math.PI) * r;
      c.save();
      c.globalAlpha = out;
      c.strokeStyle = P.ink; c.lineWidth = 4 * k; c.lineJoin = 'round';
      c.setLineDash([perim * draw, perim]);
      c.beginPath();
      if (cur.ellipse) c.ellipse(x0 + w / 2, y0 + h / 2, w / 2, h / 2, 0, -Math.PI / 2, 1.5 * Math.PI); else c.roundRect(x0, y0, w, h, r);
      c.stroke();
      c.restore();
    }
    for (const tp of taps) {
      const u = (st - tp.t) / 0.35;
      if (u < 0 || u > 1) continue;
      c.save();
      c.globalAlpha = 0.3 * (1 - u);
      c.fillStyle = P.ink;
      c.beginPath(); c.arc(tp.at[0] * k, tp.at[1] * k, 40 * k * lerp(0.6, 1, ease.outCubic(u)), 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
}
