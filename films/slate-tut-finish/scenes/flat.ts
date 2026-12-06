// A screen of the app, flat and front-on in a flat tablet frame on the canvas: the real screenshot, a camera that zooms
// into a control when the voice names it (0.7 s in, held, 0.6 s back), one 3 px highlight around the real control, one
// label beside the tablet joined to it by a leader line, and a soft disc where a tap lands. All of it a pure function of
// the scene's time. Params: src, offset (scene time at the shot's start), cam (keyframes), hl, labels, taps.
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { clamp, ease, lerp } from '@engine/util';
import { F, font } from '@engine/type';
import { P, L, K } from '../lib/palette';

export interface Cam { t: number; s: number; at: [number, number] } // scene time, scale, focus in shot px
export interface Hl { box: [number, number, number, number]; rect?: [number, number, number, number]; from: number; to: number }  // x, y, w, h in shot px
export interface Lab { text: string; from: number; to: number; side?: 'left' | 'right'; y?: number }
export interface Tap { t: number; at: [number, number] }

const S = L.screen;
const px = (x: number) => S.x + x * K, py = (y: number) => S.y + y * K;
const io = (x: number) => ease.inOutCubic(clamp(x));

/** The camera at scene time t: scale s and the translation that maps shot px to frame px (clamped so the picture always fills the screen). */
export function camAt(cam: Cam[], t: number): { s: number; tx: number; ty: number } {
  let a = cam[0] ?? { t: 0, s: 1, at: [1280, 800] as [number, number] }, b = a;
  for (let i = 0; i < cam.length; i++) { if (cam[i]!.t <= t) a = cam[i]!; b = cam[Math.min(i + 1, cam.length - 1)]!; if (cam[i]!.t > t) break; }
  const k = b.t > a.t ? io((t - a.t) / (b.t - a.t)) : 1;
  const s = lerp(a.s, b.s, k);
  const fx = lerp(a.at[0], b.at[0], k), fy = lerp(a.at[1], b.at[1], k);
  // the focus keeps its place, drawn a little towards the screen's centre as the camera comes in
  const pull = clamp((s - 1) / 1.2) * 0.55;
  const cx = S.x + S.w / 2, cy = S.y + S.h / 2;
  let tx = lerp(px(fx), cx, pull) - s * (fx * K), ty = lerp(py(fy), cy, pull) - s * (fy * K);
  // in frame px: p' = s * (shot px * K) + t; the picture spans S.x..S.x+S.w at s = 1, so clamp t to keep it covering the screen
  tx = clamp(tx, S.x + S.w - s * S.w, S.x); ty = clamp(ty, S.y + S.h - s * S.h, S.y);
  return { s, tx, ty };
}

export default class Flat extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private media: MediaSource | null = null;

  override async init() {
    this.media = await openSource(this.need<string>('src'), { id: this.ctx.id, start: this.ctx.start, rate: 1, offset: 0, loop: true });
  }
  override async prepare(t: number) {
    await this.media?.prepare(t);
  }
  override dispose() {
    super.dispose();
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const st = this.p('offset', 0) + f.lt;
    const cam = this.p<Cam[]>('cam', []), hl = this.p<Hl[]>('hl', []), labels = this.p<Lab[]>('labels', []), taps = this.p<Tap[]>('taps', []);
    c.fillStyle = P.canvas;
    c.fillRect(0, 0, L.W, L.H);
    // the tablet: a flat rounded rectangle, a very soft shadow
    const fx = S.x - L.bezel, fy = S.y - L.bezel, fw = S.w + 2 * L.bezel, fh = S.h + 2 * L.bezel;
    c.save();
    c.shadowColor = 'rgba(29,29,31,0.10)';
    c.shadowBlur = 48; c.shadowOffsetY = 16;
    c.fillStyle = P.frame;
    c.beginPath(); c.roundRect(fx, fy, fw, fh, L.radius); c.fill();
    c.restore();
    // the screen, with the camera in it
    const cm = camAt(cam, st);
    c.save();
    c.beginPath(); c.roundRect(S.x, S.y, S.w, S.h, L.radius - L.bezel); c.clip();
    c.fillStyle = '#ffffff'; c.fillRect(S.x, S.y, S.w, S.h);
    const img = this.media?.frame(f.t);
    c.imageSmoothingQuality = 'high';
    if (img) c.drawImage(img.el, cm.tx, cm.ty, S.w * cm.s, S.h * cm.s);
    const X = (x: number) => cm.tx + x * K * cm.s, Y = (y: number) => cm.ty + y * K * cm.s;
    // the highlight: one at a time, stroke-drawn in 0.25 s
    const cur = hl.find((h) => st >= h.from && st < h.to);
    let hbox: [number, number, number, number] | null = null;
    if (cur) {
      const pad = 8, [bx, by, bw, bh] = cur.box;
      const rc = cur.rect;
      const x0 = rc ? X(rc[0]) : X(bx) - pad, y0 = rc ? Y(rc[1]) : Y(by) - pad;
      const w = rc ? (rc[2] - rc[0]) * K * cm.s : bw * K * cm.s + 2 * pad, h = rc ? (rc[3] - rc[1]) * K * cm.s : bh * K * cm.s + 2 * pad;
      hbox = [x0, y0, w, h];
      const draw = clamp((st - cur.from) / 0.25), out = 1 - clamp((st - (cur.to - 0.15)) / 0.15);
      const r = Math.min(10, w / 2, h / 2), perim = 2 * (w + h) - (8 - 2 * Math.PI) * r;
      c.save();
      c.globalAlpha = out;
      c.strokeStyle = P.accent; c.lineWidth = 2; c.lineJoin = 'round';
      c.setLineDash([perim * draw, perim]);
      c.beginPath(); c.roundRect(x0, y0, w, h, r); c.stroke();
      c.restore();
    }
    // a tap: a soft disc, 0.6 -> 1.0, fading over 0.35 s
    for (const tp of taps) {
      const k = (st - tp.t) / 0.35;
      if (k < 0 || k > 1) continue;
      c.save();
      c.globalAlpha = 0.3 * (1 - k);
      c.fillStyle = P.accent;
      c.beginPath(); c.arc(X(tp.at[0]), Y(tp.at[1]), 22 * lerp(0.6, 1, ease.outCubic(k)), 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.restore();
    // the label: on the canvas beside the tablet, joined to the highlight by a 1 px leader
    const lab = labels.find((l) => st >= l.from && st < l.to);
    if (lab) {
      const a = clamp((st - lab.from) / 0.2) * (1 - clamp((st - (lab.to - 0.15)) / 0.15));
      const cx = hbox ? hbox[0] + hbox[2] / 2 : S.x + S.w / 2;
      const side = lab.side ?? (cx < L.W / 2 ? 'left' : 'right');
      const cy = hbox ? clamp(hbox[1] + hbox[3] / 2, 120, 860) : lab.y ?? 400;
      c.save();
      c.globalAlpha = a;
      c.font = font(F.ui(500), 32);
      c.fillStyle = P.accent; c.textBaseline = 'middle'; c.textAlign = side === 'left' ? 'left' : 'left';
      const wrapW = 190, words = lab.text.split(/\s+/), lines: string[] = [];
      let line = '';
      for (const w of words) { const t = line ? `${line} ${w}` : w; if (c.measureText(t).width > wrapW && line) { lines.push(line); line = w; } else line = t; }
      lines.push(line);
      const lh = 40, x = side === 'left' ? 24 : S.x + S.w + L.bezel + 18, y0 = cy - ((lines.length - 1) * lh) / 2;
      lines.forEach((t, i) => c.fillText(t, x, y0 + i * lh));
      const tw = Math.max(...lines.map((t) => c.measureText(t).width));
      if (hbox) {
        const sx = side === 'left' ? x + tw + 10 : x - 10;
        const ex = side === 'left' ? hbox[0] : hbox[0] + hbox[2];
        const ey = clamp(cy, hbox[1], hbox[1] + hbox[3]);
        c.strokeStyle = P.accent; c.lineWidth = 1;
        c.beginPath(); c.moveTo(sx, cy); c.lineTo(ex, ey); c.stroke();
      }
      c.restore();
    }
  }
}
