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
import { clamp, ease, lerp } from '@engine/util';
import { C, fw, roundRect, sm } from './look';

type XY = [number, number];
interface Word { w: string; s: number; e: number }
interface Ring { at: XY; w?: number; h?: number; r?: number; from?: number; to?: number; tap?: boolean }
interface Label { at: XY; text: string; from?: number; to?: number }
type Visual = { at: number } & (
  | { kind: 'shot'; src: string; rings?: Ring[]; labels?: Label[] }
  | { kind: 'notice'; title: string; body?: string; body2?: string; button?: string; example?: boolean }
  | { kind: 'chips'; heading?: string; items: string[]; note?: string; cross?: boolean }
  | { kind: 'steps'; items: string[]; note?: string }
  | { kind: 'facts'; heading?: string; items: string[]; note?: string }
);

const SHOT_W = 2560, SHOT_H = 1600;
// the screen: 1200 x 750, centred, under the question; the frame round it is an 18 px bezel
const SX = (W - 1200) / 2, SY = 165, SW = 1200, SH = 750, BEZ = 18;
const MARGIN = 120;

/** Wrap `text` to `maxW` px in the context's current font. */
function wrap(c: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && c.measureText(t).width > maxW) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

interface KF { t: number; at: XY; zoom: number }
const MID: XY = [SHOT_W / 2, SHOT_H / 2];

/** The camera over one screenshot: wide, a zoom to each highlighted control as the voice names it, a hold, back out. */
function plan(rings: Ring[], from: number, to: number): KF[] {
  const kf: KF[] = [{ t: -1e9, at: MID, zoom: 1 }];
  let state: KF = kf[0]!;
  let freeAt = from;
  for (const r of rings) {
    const rf = r.from ?? from;
    const w = r.w ?? (r.r ?? 60) * 2;
    const zoom = clamp((SHOT_W * 0.42) / Math.max(w, 1), 1.6, 2.2);
    const tin = Math.max(freeAt, rf - 0.7);
    const tout = Math.max(rf + 1.5, Math.min(r.to ?? to - 0.6, to - 0.6));
    kf.push({ ...state, t: tin });
    state = { t: tin + 0.7, at: r.at, zoom };
    kf.push(state);
    kf.push({ ...state, t: tout });
    state = { t: tout, at: r.at, zoom };
    freeAt = tout;
    kf.push({ t: tout + 0.6, at: MID, zoom: 1 });
    state = kf.at(-1)!;
  }
  return kf;
}

function camAt(kf: KF[], t: number): { at: XY; zoom: number } {
  let a = kf[0]!;
  for (let i = 1; i < kf.length; i++) {
    const b = kf[i]!;
    if (t >= b.t) {
      a = b;
      continue;
    }
    const k = ease.inOutCubic(clamp((t - a.t) / (b.t - a.t)));
    return { at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k)], zoom: lerp(a.zoom, b.zoom, k) };
  }
  return { at: a.at, zoom: a.zoom };
}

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
    c.fillText(q, MARGIN, 108);
    const big = this.p<string>('big', '');
    if (big) {
      c.font = fw(600, 130);
      c.fillStyle = C.ink;
      c.fillText(big, 36, SY + SH / 2 + 40);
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
      else this.drawPlain(c, v, t - from);
      c.restore();
    });
  }

  private drawShot(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'shot' }>, i: number, t: number, from: number, to: number) {
    // one highlight at a time: each ring ends where the next begins
    const rings = [...(v.rings ?? [])].sort((a, b) => (a.from ?? 0) - (b.from ?? 0)).map((r, k, all) => ({ ...r, from: r.from ?? from, to: Math.min(r.to ?? to, all[k + 1]?.from ?? 1e9, to) }));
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
        const ls = wrap(c, l.text, 290);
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

  // ── the app's own words, plain, where there is no screen to show ───────────────────────────────────────────────────
  private drawPlain(c: CanvasRenderingContext2D, v: Exclude<Visual, { kind: 'shot' }>, lt: number) {
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const maxW = 1500;
    const fade = (i: number) => clamp((lt - i * 0.35) / 0.25);
    let y = 300;
    if (v.kind === 'notice') {
      c.fillStyle = C.accent;
      c.fillRect(MARGIN, y - 70, 96, 6);
      c.fillStyle = C.ink;
      c.font = fw(600, 72);
      for (const ln of wrap(c, v.title, maxW)) {
        c.fillText(ln, MARGIN, y + 40);
        y += 88;
      }
      y += 10;
      c.fillStyle = C.ink2;
      c.font = fw(500, 40);
      for (const b of [v.body, v.body2]) {
        if (!b) continue;
        for (const ln of wrap(c, b, 1400)) {
          c.fillText(ln, MARGIN, y + 40);
          y += 56;
        }
        y += 14;
      }
      if (v.button) {
        c.font = fw(600, 36);
        const bw = c.measureText(v.button).width + 72;
        c.fillStyle = C.accent;
        roundRect(c, MARGIN, y + 36, bw, 72, 16);
        c.fill();
        c.fillStyle = C.onAccent;
        c.textBaseline = 'middle';
        c.fillText(v.button, MARGIN + 36, y + 73);
        c.textBaseline = 'alphabetic';
      }
      if (v.example) {
        c.fillStyle = C.ink2;
        c.font = fw(500, 28);
        c.fillText('The times and numbers here are examples.', MARGIN, 840);
      }
      return;
    }
    if ('heading' in v && v.heading) {
      c.fillStyle = C.accent;
      c.font = fw(600, 36);
      c.fillText(v.heading, MARGIN, y);
      y += 80;
    }
    const gap = v.kind === 'steps' ? 150 : 96;
    v.items.forEach((s, i) => {
      c.save();
      c.globalAlpha *= fade(i);
      c.fillStyle = C.accent;
      if (v.kind === 'steps') {
        c.font = fw(600, 44);
        c.fillText(String(i + 1), MARGIN, y + 14);
      } else c.fillRect(MARGIN, y - 4, 14, 14);
      c.fillStyle = C.ink;
      c.font = fw(500, 44);
      const lines = wrap(c, s, maxW - 80);
      lines.forEach((ln, k) => c.fillText(ln, MARGIN + 56, y + 14 + k * 54));
      if (v.kind === 'chips' && v.cross) {
        const k = sm((lt - 0.9 - i * 0.2) / 0.4);
        c.strokeStyle = C.accent;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(MARGIN + 50, y + 2);
        c.lineTo(MARGIN + 56 + c.measureText(s).width + 8, y + 2);
        c.setLineDash([(c.measureText(s).width + 14) * k, 4000]);
        c.stroke();
      }
      c.restore();
      y += gap + (lines.length - 1) * 54;
    });
    if (v.note) {
      c.fillStyle = C.ink2;
      c.font = fw(500, 36);
      c.fillText(v.note, MARGIN, y + 30);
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
    const y0 = 1000 - ((lines.length - 1) * 46) / 2;
    lines.forEach((ln, n) => c.fillText(ln, W / 2, y0 + n * 46));
    c.restore();
  }
}
