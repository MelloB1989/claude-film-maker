// The screen layer of a Slate guide: the app's flat UI only, at 2560 x 1600 (the screenshots' own size): the screenshot
// states with 0.25 s cross-fades, a 2 px highlight box round the control the voice names, a soft disc where a tap lands,
// the handwriting being written. No frame, background, captions or labels: this movie is mapped onto the 3D tablet's
// screen. Between the UI scenes (the opening and end cards) it is the plain studio ground.
// Params: timeline [{ kind, start, end, sceneStart, dur, src, rings, pen, ink }] (film seconds; scene times inside).
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { clamp, ease } from '@engine/util';
import { PAL, rgba, ui } from '../../slate-tut-writing/lib/pal';
import { planCamera, boxOf, type RingIn } from '../../slate-tut-writing/lib/camera';

interface Entry {
  kind: 'card' | 'shot'; start: number; end: number; sceneStart: number; dur: number; src?: string;
  rings: RingIn[]; pen: ([number, number, number, boolean] | [number, 'rest'])[]; ink?: { text: string; at: [number, number]; size: number; from: number; to: number };
}
const XF = 0.125;

export default class Screen extends Scene2D {
  private tl: Entry[] = [];
  private media = new Map<string, MediaSource>();
  private plans = new Map<number, ReturnType<typeof planCamera>>();

  override async init() {
    this.tl = this.need<Entry[]>('timeline');
    let n = 0;
    for (const e of this.tl) {
      if (e.src && !this.media.has(e.src)) this.media.set(e.src, await openSource(`../slate-tut-writing/${e.src}`, { id: `${this.ctx.id}-${n++}`, start: 0 }));
    }
  }

  override async prepare(t: number) {
    for (const e of this.tl) if (e.src && t >= e.start - XF - 0.05 && t < e.end + XF + 0.05) await this.media.get(e.src)?.prepare(t);
  }

  private plan(e: Entry) {
    let p = this.plans.get(e.sceneStart);
    if (!p) { p = planCamera(e.rings, e.dur); this.plans.set(e.sceneStart, p); }
    return p;
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const t = f.t;
    c.fillStyle = PAL.canvas;
    c.fillRect(0, 0, 2560, 1600);
    const i = this.tl.findIndex((e) => t >= e.start && t < e.end);
    const e = this.tl[i];
    if (!e || e.kind === 'card') return;
    const next = this.tl[i + 1], prev = this.tl[i - 1];
    c.imageSmoothingQuality = 'high';
    const paint = (en: Entry, a: number) => {
      const img = this.media.get(en.src!)?.frame(t);
      if (!img) return;
      c.globalAlpha = a;
      c.drawImage(img.el, 0, 0, img.width, img.height, 0, 0, 2560, 1600);
      c.globalAlpha = 1;
    };
    const joins = (a?: Entry, b?: Entry) => !!a && !!b && a.kind === 'shot' && b.kind === 'shot' && a.sceneStart === b.sceneStart;
    if (joins(prev, e) && t < e.start + XF) { paint(prev!, 1); paint(e, (t - (e.start - XF)) / (2 * XF)); }
    else if (joins(e, next) && t >= e.end - XF) { paint(e, 1); paint(next!, (t - (e.end - XF)) / (2 * XF)); }
    else paint(e, 1);
    const st = t - e.sceneStart;
    // the handwriting
    const ink = e.ink;
    if (ink && st >= ink.from) {
      const p = clamp((st - ink.from) / (ink.to - ink.from));
      c.save();
      c.font = ui(500, ink.size);
      const w = c.measureText(ink.text).width;
      c.beginPath();
      c.rect(ink.at[0] - 30, ink.at[1] - ink.size * 1.4, 30 + w * p, ink.size * 2);
      c.clip();
      c.translate(ink.at[0], ink.at[1]);
      c.transform(1, 0, -0.16, 1, 0, 0);
      c.fillStyle = PAL.ink2;
      c.fillText(ink.text, 0, 0);
      c.restore();
    }
    // taps
    e.pen.forEach((k, j) => {
      if (k[1] === 'rest' || !k[3]) return;
      const pk = e.pen[j - 1];
      if (pk && pk[1] !== 'rest' && pk[3]) return;
      const p = (st - k[0]) / 0.35;
      if (p < 0 || p > 1) return;
      c.fillStyle = rgba(PAL.ink, 0.25 * (1 - p));
      c.beginPath();
      c.arc(k[1] as number, k[2] as number, 40 * (0.6 + 0.4 * p), 0, Math.PI * 2);
      c.fill();
    });
    // the highlight: a 2 px box, stroke-drawn in 0.25 s
    const r = this.plan(e).ringAt(st);
    if (r) {
      const { w, h } = boxOf(r), pad = 8, x0 = r.at[0] - w / 2 - pad, y0 = r.at[1] - h / 2 - pad, W = w + 2 * pad, H = h + 2 * pad, rad = 16;
      const per = 2 * (W + H) - (8 - 2 * Math.PI) * rad;
      c.save();
      c.strokeStyle = PAL.ink;
      c.lineWidth = 2;
      c.setLineDash([per * ease.outCubic(clamp((st - r.from) / 0.25)), per]);
      c.beginPath();
      c.roundRect(x0, y0, W, H, rad);
      c.stroke();
      c.restore();
    }
  }
}
