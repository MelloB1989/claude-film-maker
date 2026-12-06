// One tablet shot of the Slate guide, flat and front-on: the real screenshot in a flat 2D frame on the canvas, a camera
// that zooms into the control the voice names, one highlight at a time, an optional short label joined to it by a leader
// line, a soft disc where a tap lands. Times are scene seconds (the storyboard resolves '@word'); `offset` is where this
// shot starts in its scene, so the camera and highlight carry on across the app's screen changes (cross-faded shots).
// Params: src, offset, dur (the scene's length), rings [{at, w, h, from, to}], labels [{at, text, from, to}], pen (taps),
// ink {text, at, size, from, to}, background.
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { clamp, ease } from '@engine/util';
import { PAL, rgba, ui } from '../lib/pal';

type XY = [number, number];
interface Ring { at: XY; w?: number; h?: number; r?: number; from?: number; to?: number }
interface Label { at: XY; text: string; from?: number; to?: number }
interface Ink { text: string; at: XY; size: number; from: number; to: number }
type PenKey = [number, number, number, boolean] | [number, 'rest'];
interface Cam { cx: number; cy: number; z: number }

const SHOT_W = 2560, SHOT_H = 1600;
const SW = 1400, SH = 875, SX = (1920 - SW) / 2, SY = 48, BEZ = 18;
const K0 = SW / SHOT_W;
const WHOLE: Cam = { cx: SHOT_W / 2, cy: SHOT_H / 2, z: 1 };
const STATIC = true;
const MOVE = 0.7, BACK = 0.6, LEAD = 0.3, HOLD = 1.5;

const box = (r: Ring) => ({ w: r.w ?? 2 * (r.r ?? 80), h: r.h ?? 2 * (r.r ?? 80) });

export default class Flat extends Scene2D {
  private media: MediaSource | null = null;
  private rings: (Ring & { from: number; end: number })[] = [];
  private keys: { t: number; cam: Cam }[] = [];

  override async init() {
    this.media = await openSource(this.need<string>('src'), { id: this.ctx.id, start: this.ctx.start });
    const dur = this.need<number>('dur');
    const raw = this.p<Ring[]>('rings', []).map((r) => ({ ...r, from: r.from ?? 0 })).sort((a, b) => a.from - b.from);
    // one highlight at a time: each runs to its `to`, at least HOLD s, and stops where the next begins
    this.rings = raw.map((r, i) => {
      const next = raw[i + 1];
      const want = Math.max(r.to ?? dur, r.from + HOLD);
      return { ...r, end: Math.min(want, next ? next.from : dur, dur) };
    });
    // groups of highlights close together that one camera position holds
    const groups: (typeof this.rings)[] = [];
    for (const r of this.rings) {
      const g = groups.at(-1);
      if (g && r.from - g.at(-1)!.from < 2.6 && this.fits([...g, r])) g.push(r);
      else groups.push([r]);
    }
    const focus = (g: typeof this.rings): Cam => {
      const b = this.bbox(g);
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      const z = clamp(0.72 * SHOT_W / Math.max(bw, bh * 1.6), 1.2, 2.2);
      return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, z };
    };
    const keys: { t: number; cam: Cam }[] = [{ t: 0, cam: WHOLE }];
    let cur = WHOLE, free = 0; // free: when the camera is next at rest
    groups.forEach((g) => {
      const f = focus(g);
      const ts = Math.max(g[0]!.from - LEAD, 0);
      if (cur !== WHOLE && ts > free + BACK + 0.05) {
        keys.push({ t: free, cam: cur }, { t: free + BACK, cam: WHOLE });
        cur = WHOLE;
      }
      const t0 = Math.max(ts, cur === WHOLE ? ts : free);
      keys.push({ t: t0, cam: cur }, { t: t0 + MOVE, cam: f });
      cur = f;
      free = Math.max(g.at(-1)!.end, t0 + MOVE);
    });
    if (cur !== WHOLE && free + BACK < dur) keys.push({ t: free, cam: cur }, { t: free + BACK, cam: WHOLE });
    this.keys = keys.sort((a, b) => a.t - b.t);
  }

  private bbox(g: (Ring & { from: number })[]) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const r of g) {
      const { w, h } = box(r);
      x0 = Math.min(x0, r.at[0] - w / 2); x1 = Math.max(x1, r.at[0] + w / 2);
      y0 = Math.min(y0, r.at[1] - h / 2); y1 = Math.max(y1, r.at[1] + h / 2);
    }
    return { x0, y0, x1, y1 };
  }
  private fits(g: (Ring & { from: number })[]) {
    const b = this.bbox(g);
    return b.x1 - b.x0 < 0.8 * SHOT_W / 1.6 && b.y1 - b.y0 < 0.8 * SHOT_H / 1.6;
  }

  override async prepare(t: number) {
    await this.media?.prepare(t);
  }

  private cam(st: number): Cam {
    if (STATIC) return WHOLE; // no zooms or push-ins anywhere
    const ks = this.keys;
    let a = ks[0]!, b = ks[0]!;
    for (let i = 0; i < ks.length; i++) {
      if (ks[i]!.t <= st) { a = ks[i]!; b = ks[i + 1] ?? ks[i]!; } else break;
    }
    const k = b.t > a.t ? ease.inOutCubic(clamp((st - a.t) / (b.t - a.t))) : 1;
    const z = a.cam.z + (b.cam.z - a.cam.z) * k;
    const hw = SHOT_W / (2 * z), hh = SHOT_H / (2 * z);
    return {
      z,
      cx: clamp(a.cam.cx + (b.cam.cx - a.cam.cx) * k, hw, SHOT_W - hw),
      cy: clamp(a.cam.cy + (b.cam.cy - a.cam.cy) * k, hh, SHOT_H - hh),
    };
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const st = this.p<number>('offset', 0) + f.lt;
    const cam = this.cam(st), k = K0 * cam.z;
    const sx = (x: number) => SX + SW / 2 + (x - cam.cx) * k;
    const sy = (y: number) => SY + SH / 2 + (y - cam.cy) * k;
    // the flat frame, with a very soft shadow
    c.save();
    c.shadowColor = 'rgba(18,21,41,0.10)';
    c.shadowBlur = 48;
    c.shadowOffsetY = 16;
    c.fillStyle = PAL.frame;
    c.beginPath();
    c.roundRect(SX - BEZ, SY - BEZ, SW + 2 * BEZ, SH + 2 * BEZ, 28);
    c.fill();
    c.restore();
    // the screen
    c.save();
    c.beginPath();
    c.roundRect(SX, SY, SW, SH, 10);
    c.clip();
    c.fillStyle = PAL.card;
    c.fillRect(SX, SY, SW, SH);
    const img = this.media?.frame(f.t);
    c.imageSmoothingQuality = 'high';
    if (img) c.drawImage(img.el, 0, 0, img.width, img.height, sx(0), sy(0), SHOT_W * k, SHOT_H * k);
    this.drawInk(c, st, sx, sy, k);
    this.drawTaps(c, st, sx, sy);
    c.restore();
    const ring = this.rings.find((r) => st >= r.from && st < r.end);
    if (ring) this.drawRing(c, st, ring, sx, sy, k);
  }

  private drawInk(c: CanvasRenderingContext2D, st: number, sx: (x: number) => number, sy: (y: number) => number, k: number) {
    const ink = this.p<Ink | null>('ink', null);
    if (!ink || st < ink.from) return;
    const p = clamp((st - ink.from) / (ink.to - ink.from));
    c.save();
    c.font = ui(500, ink.size * k);
    const w = c.measureText(ink.text).width;
    c.beginPath();
    c.rect(sx(ink.at[0]) - 30 * k, sy(ink.at[1]) - ink.size * 1.4 * k, 30 * k + w * p, ink.size * 2 * k);
    c.clip();
    c.translate(sx(ink.at[0]), sy(ink.at[1]));
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.fillStyle = PAL.ink2;
    c.fillText(ink.text, 0, 0);
    c.restore();
  }

  /** A 44 px disc at the accent, 30%, grows 0.6 to 1.0 and fades over 0.35 s where the pen touches down. */
  private drawTaps(c: CanvasRenderingContext2D, st: number, sx: (x: number) => number, sy: (y: number) => number) {
    const keys = this.p<PenKey[]>('pen', []);
    keys.forEach((kk, i) => {
      if (kk[1] === 'rest' || !kk[3]) return;
      const prev = keys[i - 1];
      if (prev && prev[1] !== 'rest' && prev[3]) return;
      const p = (st - kk[0]) / 0.35;
      if (p < 0 || p > 1) return;
      c.fillStyle = rgba(PAL.accent, 0.3 * (1 - p));
      c.beginPath();
      c.arc(sx(kk[1] as number), sy(kk[2] as number), 22 * (0.6 + 0.4 * p), 0, Math.PI * 2);
      c.fill();
    });
  }

  private drawRing(c: CanvasRenderingContext2D, st: number, r: Ring & { from: number }, sx: (x: number) => number, sy: (y: number) => number, k: number) {
    const { w, h } = box(r);
    const pad = 8;
    const x0 = sx(r.at[0] - w / 2) - pad, y0 = sy(r.at[1] - h / 2) - pad, W = w * k + 2 * pad, H = h * k + 2 * pad;
    const radius = 12;
    // stroke-drawn in 0.25 s
    const per = 2 * (W + H) - (8 - 2 * Math.PI) * radius;
    const p = ease.outCubic(clamp((st - r.from) / 0.25));
    c.save();
    c.strokeStyle = PAL.accent;
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.setLineDash([per * p, per]);
    c.beginPath();
    c.roundRect(x0, y0, W, H, radius);
    c.stroke();
    c.restore();
    this.drawLabel(c, st, r, x0, y0, W, H);
  }

  private drawLabel(c: CanvasRenderingContext2D, st: number, r: Ring, x0: number, y0: number, W: number, H: number) {
    const labels = this.p<Label[]>('labels', []);
    const l = labels.find((q) => (q.from ?? 0) <= st && st < (q.to ?? 1e9) && Math.abs(q.at[0] - r.at[0]) < 2 && Math.abs(q.at[1] - r.at[1]) <= box(r).h / 2 + 40);
    if (!l) return;
    const a = clamp((st - (l.from ?? 0)) / 0.2);
    const cx = x0 + W / 2, right = cx > SX + SW / 2;
    const edge = right ? SX + SW + BEZ + 22 : SX - BEZ - 22; // where the text meets the leader
    c.save();
    c.globalAlpha = a;
    c.font = ui(500, 32);
    c.fillStyle = PAL.accent;
    c.textAlign = right ? 'left' : 'right';
    c.textBaseline = 'middle';
    // wrap into the margin beside the tablet
    const maxW = 190, words = l.text.split(/\s+/), lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? `${cur} ${w}` : w;
      if (cur && c.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
    }
    lines.push(cur);
    const cy = clamp(y0 + H / 2, 120, 880), lh = 38;
    lines.forEach((ln, i) => c.fillText(ln, right ? edge + 6 : edge - 6, cy + (i - (lines.length - 1) / 2) * lh));
    // the leader: 1 px from the text to the highlight's near side
    const tx = right ? x0 + W : x0, ty = clamp(cy, y0 + 6, y0 + H - 6);
    c.strokeStyle = PAL.accent;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(edge, cy);
    c.lineTo(tx, ty);
    c.stroke();
    c.restore();
  }
}
