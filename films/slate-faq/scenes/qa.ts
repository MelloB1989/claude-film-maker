// One scene of the FAQ, in the Slate product look (scenes/look.ts): flat 2D on the canvas. A question scene is the
// question on top, the real screen below it in a flat tablet frame, and the voice's words as plain captions in the
// band under it. The camera only moves to show a control: a zoom in on the highlighted control, a hold, a zoom back.
// Kind 'card' draws the opening, a chapter's card, or the end card.
//
// Params (times are seconds from the scene's start; film.ts resolves '@word' anchors to them):
//   kind 'qa' | 'card';   card 'intro' | 'chapter' | 'outro'
//   q          the question;  big: a plain 'No.' / 'Yes.' at the side
//   words      [{ w, s, e }] the answer's words with their spoken start and end (captions)
//   visuals    [{ at, ... }] shown in turn, each from `at` to the next one's:
//     { kind: 'shot', src, rings: [{ at, w?, h?, r?, from, to, tap }], labels: [{ at, text, from, to }] }
//         src is a 2560 x 1600 screenshot; each ring is a control to highlight (one at a time) and zoom to
//     { kind: 'notice', title, body?, body2?, button?, example? }   the app's words, plain
//     { kind: 'chips', heading?, items, note?, cross? }   { kind: 'steps', items, note? }   { kind: 'facts', heading?, items, note? }
//   card fields: num, title, kicker, sub, items
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { W, H } from '@engine/gl';
import { clamp, lerp } from '@engine/util';
import { C, fw, roundRect } from './look';
import { MARGIN as MG, drawPlain, wrap, type PlainVisual } from './plain';
import { SHOT_H, SHOT_W, camAt, plan, ringsOf, type Ring, type XY } from './camera';

interface Word { w: string; s: number; e: number }
interface Label { at: XY; text: string; from?: number; to?: number }
type Visual = { at: number } & (
  | { kind: 'shot'; src: string; rings?: Ring[]; labels?: Label[] }
  | PlainVisual
);

// the screen: 1280 x 800, centred, under the question; the frame round it is an 18 px bezel
const SX = (W - 1280) / 2, SY = 148, SW = 1280, SH = 800, BEZ = 18;
const MARGIN = MG;

export default class QA extends Scene2D {
  private media = new Map<string, MediaSource>();
  private plans = new Map<number, KF[]>();

  override async init() {
    for (const v of this.p<Visual[]>('visuals', [])) {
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
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    if (this.p<string>('kind', 'qa') === 'card') this.drawCard(c, t);
    else {
      this.drawQuestion(c);
      this.drawVisuals(c, t, dur);
    }
    this.drawCaptions(c, t);
  }

  // ── cards ───────────────────────────────────────────────────────────────────────────────────────────────────────
  private wordmark(c: CanvasRenderingContext2D, x: number, y: number, col: string) {
    c.fillStyle = col;
    c.font = fw(700, 40);
    c.fillText('Slate', x, y);
  }

  private drawCard(c: CanvasRenderingContext2D, t: number) {
    void t;
    const card = this.p<string>('card', 'intro');
    const title = this.p<string>('title', '');
    if (card === 'chapter') {
      c.fillStyle = C.card;
      c.fillRect(0, 0, W, H);
      c.fillStyle = C.cardText;
      c.font = fw(500, 28);
      c.fillText(`Chapter ${this.p<number>('num', 1)}`, MARGIN, H / 2 - 40);
      c.font = fw(600, 80);
      let y = H / 2 + 50;
      for (const ln of wrap(c, title, W - 2 * MARGIN)) {
        c.fillText(ln, MARGIN, y);
        y += 96;
      }
      return;
    }
    this.wordmark(c, MARGIN, 110, C.ink);
    if (card === 'intro') {
      c.fillStyle = C.ink2;
      c.font = fw(500, 28);
      c.fillText(this.p<string>('kicker', ''), MARGIN, 400);
      c.fillStyle = C.ink;
      c.font = fw(600, 88);
      let y = 510;
      for (const ln of title.split('\n')) {
        c.fillText(ln, MARGIN, y);
        y += 104;
      }
      c.fillStyle = C.ink2;
      c.font = fw(500, 40);
      c.fillText(this.p<string>('sub', ''), MARGIN, y + 30);
    } else {
      c.fillStyle = C.ink;
      c.font = fw(600, 80);
      c.fillText('Remember', MARGIN, 330);
      let y = 440;
      c.font = fw(500, 44);
      for (const s of this.p<string[]>('items', [])) {
        c.fillStyle = C.accent;
        c.fillRect(MARGIN, y - 22, 14, 14);
        c.fillStyle = C.ink;
        c.fillText(s, MARGIN + 44, y);
        y += 84;
      }
    }
  }

  // ── a question ──────────────────────────────────────────────────────────────────────────────────────────────────
  private drawQuestion(c: CanvasRenderingContext2D) {
    const q = this.p<string>('q', '');
    let size = 56;
    c.font = fw(600, size);
    while (size > 40 && c.measureText(q).width > W - 2 * MARGIN) {
      size -= 2;
      c.font = fw(600, size);
    }
    c.fillStyle = C.ink;
    c.fillText(q, MARGIN, 100);
    const big = this.p<string>('big', '');
    if (big) {
      c.font = fw(600, 120);
      c.fillStyle = C.ink;
      c.fillText(big, 28, SY + SH / 2 + 40);
    }
  }

  private drawVisuals(c: CanvasRenderingContext2D, t: number, dur: number) {
    const vs = this.p<Visual[]>('visuals', []);
    vs.forEach((v, i) => {
      const from = i === 0 ? 0 : v.at;
      const to = i + 1 < vs.length ? vs[i + 1]!.at : dur;
      if (t < from - 1e-6 || t > to + 0.25) return;
      // a 0.25 s crossfade between the states of one screen
      const a = Math.min(i === 0 ? 1 : clamp((t - from) / 0.25), i + 1 < vs.length ? clamp((to + 0.25 - t) / 0.25) : 1);
      if (a <= 0) return;
      c.save();
      c.globalAlpha *= a;
      if (v.kind === 'shot') this.drawShot(c, v, i, t, from, to);
      else drawPlain(c, v, t - from);
      c.restore();
    });
  }

  private drawShot(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'shot' }>, i: number, t: number, from: number, to: number) {
    // one highlight at a time: each ring ends where the next begins
    const rings = ringsOf(v.rings, from, to);
    let kf = this.plans.get(i);
    if (!kf) this.plans.set(i, (kf = plan(rings, from, to)));
    const cam = camAt(kf, t);
    const vw = SHOT_W / cam.zoom, vh = SHOT_H / cam.zoom;
    const sx = clamp(cam.at[0] - vw / 2, 0, SHOT_W - vw), sy = clamp(cam.at[1] - vh / 2, 0, SHOT_H - vh);
    const sc = SW / vw;
    const X = (x: number) => SX + (x - sx) * sc, Y = (y: number) => SY + (y - sy) * sc;
    // the tablet: a flat frame with a soft shadow
    c.save();
    c.shadowColor = C.shadow;
    c.shadowBlur = 48;
    c.shadowOffsetY = 16;
    c.fillStyle = C.frame;
    roundRect(c, SX - BEZ, SY - BEZ, SW + 2 * BEZ, SH + 2 * BEZ, 28);
    c.fill();
    c.restore();
    c.save();
    roundRect(c, SX, SY, SW, SH, 10);
    c.clip();
    c.fillStyle = '#FFFFFF';
    c.fillRect(SX, SY, SW, SH);
    const img = this.media.get(v.src)?.frame(t);
    if (img) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(img.el, sx, sy, vw, vh, SX, SY, SW, SH);
    }
    // the highlight on the real control
    const act = rings.find((r) => t >= r.from! && t <= r.to!);
    let ringBox: { x: number; y: number; w: number; h: number } | null = null;
    if (act) {
      const w = (act.w ?? (act.r ?? 60) * 2) * sc + 16, h = (act.h ?? (act.r ?? 60) * 2) * sc + 16;
      const x = X(act.at[0]) - w / 2, y = Y(act.at[1]) - h / 2;
      ringBox = { x, y, w, h };
      const k = clamp((t - act.from!) / 0.25), fade = clamp((act.to! - t) / 0.2);
      const perim = 2 * (w + h);
      c.save();
      c.globalAlpha *= fade;
      c.strokeStyle = C.accent;
      c.lineWidth = 3;
      c.setLineDash([perim * k, perim]);
      roundRect(c, x, y, w, h, 12);
      c.stroke();
      c.restore();
      if (act.tap) {
        const tk = clamp((t - (act.from! + 0.5)) / 0.35);
        if (tk > 0 && tk < 1) {
          c.save();
          c.globalAlpha = 0.3 * (1 - tk);
          c.fillStyle = C.accent;
          c.beginPath();
          c.arc(X(act.at[0]), Y(act.at[1]), 22 * lerp(0.6, 1, tk), 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
    }
    c.restore();
    // the label: on the canvas beside the screen, on the leader's line to the highlight
    if (ringBox) {
      const rb = ringBox;
      for (const l of v.labels ?? []) {
        const lf = l.from ?? from, lt = l.to ?? to;
        const a = Math.min(clamp((t - lf) / 0.25), clamp((lt - t) / 0.25));
        if (a <= 0) continue;
        const cy = clamp(rb.y + rb.h / 2, SY + 40, SY + SH - 40);
        let left = rb.x + rb.w / 2 < SX + SW / 2;
        if (this.p<string>('big', '') && left) left = false;
        c.save();
        c.globalAlpha *= a;
        c.font = fw(500, 32);
        const ls = wrap(c, l.text, 262);
        c.fillStyle = C.accent;
        c.textAlign = left ? 'right' : 'left';
        const tx = left ? SX - BEZ - 22 : SX + SW + BEZ + 22;
        ls.forEach((ln, k) => c.fillText(ln, tx, cy - ((ls.length - 1) * 40) / 2 + 11 + k * 40));
        c.strokeStyle = C.accent;
        c.lineWidth = 1;
        c.beginPath();
        const lx = left ? SX - BEZ - 8 : SX + SW + BEZ + 8;
        const ex = left ? rb.x : rb.x + rb.w;
        c.moveTo(lx, cy + 0.5);
        c.lineTo(ex, cy + 0.5);
        c.stroke();
        c.restore();
      }
    }
  }

  // ── captions: plain lines for each phrase of the voice, in the band under the screen ──────────────────────────────
  private chunks(): { s: number; e: number; text: string }[] {
    const words = this.p<Word[]>('words', []);
    const out: { s: number; e: number; text: string }[] = [];
    let cur: Word[] = [];
    const flush = () => {
      if (cur.length) out.push({ s: cur[0]!.s, e: cur.at(-1)!.e, text: cur.map((w) => w.w).join(' ') });
      cur = [];
    };
    for (const w of words) {
      cur.push(w);
      const len = cur.reduce((n, x) => n + x.w.length + 1, 0);
      if ((/[.;?!:]$/.test(w.w) && cur.length >= 3) || (/,$/.test(w.w) && len > 70) || len > 120) flush();
    }
    flush();
    return out;
  }

  private cc: { s: number; e: number; text: string }[] | null = null;

  private drawCaptions(c: CanvasRenderingContext2D, t: number) {
    if (this.p<string>('kind', 'qa') === 'card' && this.p<string>('card', '') === 'chapter') return;
    const cs = (this.cc ??= this.chunks());
    const i = cs.findIndex((k, n) => t >= k.s - 0.05 && (t < (cs[n + 1]?.s ?? 1e9) - 0.05) && t < k.e + 0.6);
    if (i < 0) return;
    const k = cs[i]!;
    c.save();
    c.fillStyle = C.ink;
    c.textAlign = 'center';
    c.font = fw(500, 36);
    const lines = wrap(c, k.text, 1560);
    const y0 = 1018 - ((lines.length - 1) * 46) / 2;
    lines.forEach((ln, n) => c.fillText(ln, W / 2, y0 + n * 46));
    c.restore();
  }
}
