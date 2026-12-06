// The screen layer of one scene: the flat UI at 2560 x 1600 and nothing else. A scene of kind 'qa' shows its visuals in
// turn (the real screenshot full frame, or the app's own words where no screen could be shot) with 0.25 s crossfades
// between states, a 2 px #1D1D1F highlight box on the control the voice names (stroke-drawn in 0.25 s, one at a time)
// and a tap disc where the voice says to tap. A card scene (the opening, a chapter, the end) is blank: no tablet.
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { W, H } from '@engine/gl';
import { clamp, lerp } from '@engine/util';
import { C, roundRect } from './look';
import { drawPlain, type PlainVisual } from './plain';
import { SHOT_H, SHOT_W, ringsOf, type Ring } from './camera';

type Visual = { at: number } & ({ kind: 'shot'; src: string; rings?: Ring[] } | PlainVisual);

export default class Screen extends Scene2D {
  private media = new Map<string, MediaSource>();

  override async init() {
    const nx = this.p<Visual | null>('next', null);
    for (const v of [...this.p<Visual[]>('visuals', []), ...(nx ? [nx] : [])]) {
      if (v.kind === 'shot' && !this.media.has(v.src)) {
        this.media.set(v.src, await openSource(v.src, { id: this.ctx.id, start: this.ctx.start, loop: false }));
      }
    }
  }

  override async prepare(t: number) {
    for (const m of this.media.values()) await m.prepare(t);
  }

  override dispose() {
    for (const m of this.media.values()) m.dispose();
    this.media.clear();
    super.dispose();
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const t = f.lt, dur = f.end - f.start;
    c.fillStyle = C.canvas;
    c.fillRect(0, 0, W, H);
    const next = this.p<Visual | null>('next', null);
    if (this.p<string>('kind', 'qa') === 'card' && next) {
      // a chapter's card: the tablet shows the chapter's first screen, still
      if (next.kind === 'shot') this.drawShot(c, { ...next, rings: [] }, t, 0, dur);
      else {
        c.save();
        c.scale(W / 1920, W / 1920);
        drawPlain(c, next, 10);
        c.restore();
      }
      return;
    }
    if (this.p<string>('kind', 'qa') !== 'qa') return;
    const vs = this.p<Visual[]>('visuals', []);
    vs.forEach((v, i) => {
      const from = i === 0 ? 0 : v.at;
      const to = i + 1 < vs.length ? vs[i + 1]!.at : dur;
      if (t < from - 1e-6 || t > to + 0.25) return;
      const a = Math.min(i === 0 ? 1 : clamp((t - from) / 0.25), i + 1 < vs.length ? clamp((to + 0.25 - t) / 0.25) : 1);
      if (a <= 0) return;
      c.save();
      c.globalAlpha *= a;
      if (v.kind === 'shot') this.drawShot(c, v, t, from, to);
      else {
        c.save();
        c.scale(W / 1920, W / 1920);
        drawPlain(c, v, t - from);
        c.restore();
      }
      c.restore();
    });
  }

  private drawShot(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'shot' }>, t: number, from: number, to: number) {
    const img = this.media.get(v.src)?.frame(t);
    if (img) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(img.el, 0, 0, SHOT_W, SHOT_H, 0, 0, W, H);
    }
    const k = W / SHOT_W;
    const act = ringsOf(v.rings, from, to).find((r) => t >= r.from && t <= r.to);
    if (!act) return;
    const w = (act.w ?? (act.r ?? 60) * 2) * k + 16, h = (act.h ?? (act.r ?? 60) * 2) * k + 16;
    const x = act.at[0] * k - w / 2, y = act.at[1] * k - h / 2;
    const draw = clamp((t - act.from) / 0.25), fade = clamp((act.to - t) / 0.2);
    const perim = 2 * (w + h);
    c.save();
    c.globalAlpha *= fade;
    c.strokeStyle = C.accent;
    c.lineWidth = 4;
    c.setLineDash([perim * draw, perim]);
    roundRect(c, x, y, w, h, 16);
    c.stroke();
    c.restore();
    if (act.tap) {
      const tk = clamp((t - (act.from + 0.5)) / 0.35);
      if (tk > 0 && tk < 1) {
        c.save();
        c.globalAlpha = 0.3 * (1 - tk);
        c.fillStyle = C.accent;
        c.beginPath();
        c.arc(act.at[0] * k, act.at[1] * k, 44 * lerp(0.6, 1, tk), 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
  }
}
