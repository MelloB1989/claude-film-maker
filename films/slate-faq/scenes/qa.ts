// One question of the FAQ: the question in big type on the left, its answer under it with each word lit as the voice
// says it, and on the right what the student will see: the app's real screen in a drawn tablet (a window onto the
// screenshot, with rings and labels), a notice quoted word for word from the app, a list of chips, or steps.
// The same scene draws the chapter cards, the opening and the close.
//
// Params (times are seconds from the scene's start; film.ts resolves '@word' anchors to them):
//   kind 'qa'         'qa' | 'chapter' | 'intro' | 'outro'
//   kicker            the chapter's name, small over the question
//   num, count        for 'chapter': its number and how many chapters there are; ticks along the bottom edge
//   q                 the question (or a chapter's / the title's text); sub: a line under a title
//   words             [{ w, s, e }] the answer's words with their spoken start and end
//   visuals           [{ at, ... }] shown in turn, each from `at` to the next one's:
//     { kind: 'shot', src, views: [{ t, at: [x, y], zoom }], rings: [{ at, w, h, r, from, to }],
//       labels: [{ at, text, from, to, below }] }       src is a 2560 x 1600 screenshot; views move a window over it
//     { kind: 'notice', title, body, button?, example? }   a card in the app's own words
//     { kind: 'chips', heading?, items, note?, cross? }    pills (cross: each struck with a red line)
//     { kind: 'steps', items: [text], note? }              numbered steps
//     { kind: 'facts', heading?, items, note? }            ticked lines
import { Scene2D, type Frame } from '@kit/scene2d';
import { roundRect } from '@kit/media/frame';
import { openSource, type MediaSource } from '@kit/media/source';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { F, font } from '@engine/type';
import { clamp, ease, lerp } from '@engine/util';

type XY = [number, number];
interface Word { w: string; s: number; e: number }
interface View { t: number; at: XY; zoom: number }
interface Ring { at: XY; w?: number; h?: number; r?: number; from?: number; to?: number }
interface Label { at: XY; text: string; from?: number; to?: number; below?: boolean }
type Visual = { at: number } & (
  | { kind: 'shot'; src: string; views?: View[]; rings?: Ring[]; labels?: Label[] }
  | { kind: 'notice'; title: string; body?: string; body2?: string; button?: string; example?: boolean }
  | { kind: 'chips'; heading?: string; items: string[]; note?: string; cross?: boolean }
  | { kind: 'steps'; items: string[]; note?: string }
  | { kind: 'facts'; heading?: string; items: string[]; note?: string }
);

// Slate's own colours (slate-native src/theme/tokens/palette.ts: neutral and brand ramps, success, danger, warning)
const INK = '#121529', INK2 = '#4D526B', INK3 = '#8B8E9C', BRAND = '#1E027F', BRAND_L = '#E7ECFF', RULE = '#D2D5E0';
const GREEN = '#2E7D5B', RED = '#C0362C', AMBER = '#B7791F';
const SHOT_W = 2560, SHOT_H = 1600;

const fw = (wt: number, px: number) => font(F.display(100, wt), px);
const sm = (x: number) => ease.inOutCubic(clamp(x));
const win = (t: number, a: number, b: number, fade = 0.35) => clamp((t - a) / fade) * clamp((b - t) / fade);

/** Wrap `text` to `maxW` px in the context's current font: the lines, and each word's line and x. */
function wrap(c: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: { text: string; words: { w: string; x: number; i: number }[] }[] = [];
  const space = c.measureText(' ').width;
  let cur: { text: string; words: { w: string; x: number; i: number }[] } = { text: '', words: [] };
  let x = 0, i = 0;
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const ww = c.measureText(w).width;
    if (cur.words.length && x + ww > maxW) {
      lines.push(cur);
      cur = { text: '', words: [] };
      x = 0;
    }
    cur.words.push({ w, x, i: i++ });
    cur.text += (cur.text ? ' ' : '') + w;
    x += ww + space;
  }
  if (cur.words.length) lines.push(cur);
  return lines;
}

export default class QA extends Scene2D {
  private media = new Map<string, MediaSource>();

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
    const kind = this.p<string>('kind', 'qa');
    const t = f.lt;
    const dur = f.end - f.start;
    this.backdrop(c, f);
    c.save();
    c.globalAlpha = clamp((dur - t) / 0.3) * clamp(t / 0.01 + 1);
    if (kind === 'qa') this.drawQA(c, t, dur);
    else this.drawTitle(c, t, dur, kind);
    c.restore();
    this.drawTicks(c, t);
  }

  /** A calm, slightly warm-cool wash with two slow indigo glows. */
  private backdrop(c: CanvasRenderingContext2D, f: Frame) {
    c.fillStyle = '#F7F8FA';
    c.fillRect(0, 0, W, H);
    const g = (x: number, y: number, r: number, a: number) => {
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(113,126,218,${a})`);
      gr.addColorStop(1, 'rgba(113,126,218,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, W, H);
    };
    g(W * (0.82 + 0.02 * Math.sin(f.t * 0.25)), H * 0.18, 900, 0.16);
    g(W * 0.08, H * (0.95 + 0.02 * Math.cos(f.t * 0.2)), 800, 0.1);
  }

  /** Chapter ticks along the bottom edge: which of the chapters this is. */
  private drawTicks(c: CanvasRenderingContext2D, t: number) {
    const num = this.p<number>('num', 0), count = this.p<number>('count', 0);
    if (!num || !count) return;
    const w = 64, gap = 14, total = count * w + (count - 1) * gap, x0 = (W - total) / 2;
    for (let i = 0; i < count; i++) {
      c.fillStyle = i + 1 === num ? BRAND : RULE;
      roundRect(c, x0 + i * (w + gap), H - 44, w, 6, 3);
      c.fill();
    }
  }

  private drawTitle(c: CanvasRenderingContext2D, t: number, dur: number, kind: string) {
    const cx = W / 2, cy = H / 2;
    const a = ease.outCubic(clamp((t - 0.15) / 0.8));
    const rise = (1 - a) * 28;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    if (kind === 'chapter') {
      const num = this.p<number>('num', 1);
      c.globalAlpha *= a;
      c.fillStyle = BRAND;
      c.font = fw(700, 30);
      c.fillText(`CHAPTER ${num}`, cx, cy - 80 + rise);
      c.fillStyle = INK;
      c.font = fw(800, 108);
      c.fillText(this.p<string>('q', ''), cx, cy + 40 + rise);
      const rw = 120 * sm((t - 0.5) / 0.7);
      c.fillStyle = BRAND;
      roundRect(c, cx - rw / 2, cy + 100, rw, 6, 3);
      c.fill();
      return;
    }
    c.globalAlpha *= a;
    c.fillStyle = BRAND;
    c.font = fw(700, 30);
    c.fillText(this.p<string>('kicker', 'SLATE'), cx, cy - 150 + rise);
    c.fillStyle = INK;
    c.font = fw(800, kind === 'intro' ? 116 : 104);
    const lines = this.p<string>('q', '').split('\n');
    lines.forEach((l, i) => c.fillText(l, cx, cy - 20 + i * 124 + rise));
    const sub = this.p<string>('sub', '');
    if (sub) {
      c.fillStyle = INK2;
      c.font = fw(500, 38);
      c.fillText(sub, cx, cy + 40 + (lines.length - 1) * 124 + 40 + rise);
    }
  }

  private drawQA(c: CanvasRenderingContext2D, t: number, dur: number) {
    const L = 120, colW = 700;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    // kicker
    const ka = ease.outCubic(clamp(t / 0.5));
    c.globalAlpha *= 1;
    c.save();
    c.globalAlpha *= ka;
    c.fillStyle = BRAND;
    c.font = fw(700, 24);
    c.fillText(this.p<string>('kicker', '').toUpperCase(), L, 190 - (1 - ka) * 12);
    c.restore();
    // question: word by word rising
    c.font = fw(800, 60);
    const q = wrap(c, this.p<string>('q', ''), colW);
    let y = 270;
    q.forEach((ln) => {
      ln.words.forEach((wd) => {
        const a = ease.outCubic(clamp((t - 0.12 - wd.i * 0.05) / 0.45));
        c.save();
        c.globalAlpha *= a;
        c.fillStyle = INK;
        c.fillText(wd.w, L + wd.x, y + (1 - a) * 22);
        c.restore();
      });
      y += 72;
    });
    // the rule, then the answer
    const rw = 96 * sm((t - 0.5) / 0.6);
    c.fillStyle = BRAND;
    roundRect(c, L, y - 22, rw, 5, 2.5);
    c.fill();
    y += 44;
    const words = this.p<Word[]>('words', []);
    c.font = fw(500, 36);
    const space = c.measureText(' ').width;
    const al = wrap(c, words.map((w) => w.w).join(' '), colW);
    const lh = 54;
    al.forEach((ln) => {
      ln.words.forEach((wd) => {
        const w = words[wd.i];
        if (!w) return;
        // each word: dim until spoken, then lit; the word being spoken is in the brand colour with a soft underline
        const on = clamp((t - w.s) / 0.12);
        const now = on > 0 && t < w.e + 0.08 ? 1 : 0;
        c.fillStyle = rgba(now ? BRAND : INK, lerp(0.22, 1, on));
        c.font = fw(now ? 700 : 500, 36);
        c.fillText(wd.w, L + wd.x, y);
      });
      y += lh;
    });
    void space;
    void dur;
    this.drawVisuals(c, t);
  }

  private drawVisuals(c: CanvasRenderingContext2D, t: number) {
    const vs = this.p<Visual[]>('visuals', []);
    if (!vs.length) return;
    const enter = ease.outCubic(clamp((t - 0.5) / 0.8));
    vs.forEach((v, i) => {
      const from = i === 0 ? 0 : v.at;
      const to = i + 1 < vs.length ? vs[i + 1]!.at : 1e9;
      const a = i === 0 ? clamp((to - t) / 0.35) : win(t, from, to);
      if (a <= 0) return;
      c.save();
      c.globalAlpha *= a * enter;
      const dy = (1 - enter) * 36 + (i > 0 ? (1 - clamp((t - from) / 0.5)) * 14 : 0);
      c.translate(0, dy);
      if (v.kind === 'shot') this.drawShot(c, v, t);
      else if (v.kind === 'notice') this.drawNotice(c, v);
      else if (v.kind === 'chips') this.drawChips(c, v, t - from);
      else if (v.kind === 'steps') this.drawSteps(c, v, t - from);
      else this.drawFacts(c, v, t - from);
      c.restore();
    });
  }

  /** The visual's stage: right of the text, 16:10. */
  private stage() {
    const w = 920, h = w / 1.6;
    return { x: W - 100 - w, y: (H - h) / 2 - 20, w, h };
  }

  private drawShot(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'shot' }>, t: number) {
    const S = this.stage();
    const bez = 16;
    // the tablet: a slim dark bezel, a soft shadow
    c.save();
    c.shadowColor = 'rgba(18,21,41,0.28)';
    c.shadowBlur = 60;
    c.shadowOffsetY = 26;
    c.fillStyle = '#15161c';
    roundRect(c, S.x - bez, S.y - bez, S.w + 2 * bez, S.h + 2 * bez, 34);
    c.fill();
    c.restore();
    c.strokeStyle = 'rgba(120,125,150,0.55)';
    c.lineWidth = 1.5;
    roundRect(c, S.x - bez + 0.75, S.y - bez + 0.75, S.w + 2 * bez - 1.5, S.h + 2 * bez - 1.5, 34);
    c.stroke();
    // the view: a window onto the screenshot
    const views = v.views?.length ? v.views : [{ t: 0, at: [SHOT_W / 2, SHOT_H / 2] as XY, zoom: 1 }];
    let cur = views[0]!;
    for (let i = 1; i < views.length; i++) {
      const nx = views[i]!;
      if (t >= nx.t) cur = nx;
      else break;
    }
    // interpolate from the previous view to this one over 0.9 s
    const idx = views.indexOf(cur);
    const prev = idx > 0 ? views[idx - 1]! : cur;
    const k = idx > 0 ? sm((t - cur.t) / 0.9) : 1;
    const at: XY = [lerp(prev.at[0], cur.at[0], k), lerp(prev.at[1], cur.at[1], k)];
    const zoom = lerp(prev.zoom, cur.zoom, k);
    const vw = SHOT_W / zoom, vh = SHOT_H / zoom;
    const sx = clamp(at[0] - vw / 2, 0, SHOT_W - vw), sy = clamp(at[1] - vh / 2, 0, SHOT_H - vh);
    const sc = S.w / vw;
    const m = this.media.get(v.src);
    const img = m?.frame(t);
    c.save();
    roundRect(c, S.x, S.y, S.w, S.h, 20);
    c.clip();
    c.fillStyle = '#F7F8FA';
    c.fillRect(S.x, S.y, S.w, S.h);
    if (img) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(img.el, sx, sy, vw, vh, S.x, S.y, S.w, S.h);
    }
    const X = (x: number) => S.x + (x - sx) * sc, Y = (y: number) => S.y + (y - sy) * sc;
    for (const r of v.rings ?? []) {
      const a = win(t, r.from ?? 0, r.to ?? 1e9, 0.3);
      if (a <= 0) continue;
      const pulse = 1 + 0.025 * Math.sin((t - (r.from ?? 0)) * 3);
      c.save();
      c.globalAlpha *= a;
      c.strokeStyle = rgba(BRAND, 1);
      c.lineWidth = 5;
      c.beginPath();
      if (r.w && r.h) c.roundRect(X(r.at[0]) - (r.w * sc * pulse) / 2, Y(r.at[1]) - (r.h * sc * pulse) / 2, r.w * sc * pulse, r.h * sc * pulse, 12);
      else c.arc(X(r.at[0]), Y(r.at[1]), (r.r ?? 60) * sc * pulse, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha *= 0.14;
      c.lineWidth = 16;
      c.stroke();
      c.restore();
    }
    c.restore();
    for (const l of v.labels ?? []) {
      const a = win(t, l.from ?? 0, l.to ?? 1e9, 0.3);
      if (a <= 0) continue;
      c.save();
      c.globalAlpha *= a;
      c.font = fw(700, 24);
      const tw = c.measureText(l.text).width, ph = 46, pw = tw + 36;
      const px = clamp(X(l.at[0]) - pw / 2, S.x + 10, S.x + S.w - pw - 10);
      const py = clamp(Y(l.at[1]) - (l.below ? 0 : ph), S.y + 10, S.y + S.h - ph - 10);
      c.shadowColor = 'rgba(18,21,41,0.25)';
      c.shadowBlur = 14;
      c.shadowOffsetY = 4;
      c.fillStyle = BRAND;
      roundRect(c, px, py, pw, ph, ph / 2);
      c.fill();
      c.shadowColor = 'transparent';
      c.fillStyle = '#fff';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText(l.text, px + 18, py + ph / 2 + 1);
      c.restore();
    }
  }

  /** Text wrapped inside a box, returning the y after it. */
  private para(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
    const ls = wrap(c, text, maxW);
    for (const ln of ls) {
      c.fillText(ln.text, x, y);
      y += lh;
    }
    return y;
  }

  private drawNotice(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'notice' }>) {
    const S = this.stage();
    const w = 800, pad = 44;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    // measure
    c.font = fw(700, 38);
    const tl = wrap(c, v.title, w - 2 * pad - 12).length;
    c.font = fw(400, 28);
    const bl = v.body ? wrap(c, v.body, w - 2 * pad - 12).length : 0;
    const b2 = v.body2 ? wrap(c, v.body2, w - 2 * pad - 12).length : 0;
    const h = pad * 2 + tl * 48 + (bl ? 14 + bl * 40 : 0) + (b2 ? 14 + b2 * 40 : 0) + (v.button ? 96 : 0);
    const x = S.x + (S.w - w) / 2, y = S.y + (S.h - h) / 2 + 10;
    c.save();
    c.shadowColor = 'rgba(18,21,41,0.22)';
    c.shadowBlur = 60;
    c.shadowOffsetY = 24;
    c.fillStyle = '#fff';
    roundRect(c, x, y, w, h, 28);
    c.fill();
    c.restore();
    c.fillStyle = BRAND;
    roundRect(c, x, y + 28, 8, h - 56, 4);
    c.fill();
    let yy = y + pad + 34;
    c.fillStyle = INK;
    c.font = fw(700, 38);
    yy = this.para(c, v.title, x + pad + 12, yy, w - 2 * pad - 12, 48);
    c.fillStyle = INK2;
    c.font = fw(400, 28);
    if (v.body) yy = this.para(c, v.body, x + pad + 12, yy + 6, w - 2 * pad - 12, 40);
    if (v.body2) yy = this.para(c, v.body2, x + pad + 12, yy + 14, w - 2 * pad - 12, 40);
    if (v.button) {
      c.font = fw(700, 28);
      const bw = c.measureText(v.button).width + 64;
      c.fillStyle = BRAND;
      roundRect(c, x + pad + 12, yy + 24, bw, 62, 31);
      c.fill();
      c.fillStyle = '#fff';
      c.textBaseline = 'middle';
      c.fillText(v.button, x + pad + 12 + 32, yy + 24 + 32);
      c.textBaseline = 'alphabetic';
    }
    if (v.example) {
      c.font = fw(500, 20);
      c.fillStyle = INK3;
      c.textAlign = 'right';
      c.fillText('The times and numbers here are examples', x + w, y + h + 38);
      c.textAlign = 'left';
    }
  }

  private drawChips(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'chips' }>, lt: number) {
    const S = this.stage();
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = fw(600, 32);
    const gap = 18, ph = 72, maxW = S.w - 40;
    // lay out rows
    const rows: { s: string; w: number }[][] = [[]];
    let rw = 0;
    for (const s of v.items) {
      const w = c.measureText(s).width + 56;
      if (rw + w > maxW && rows.at(-1)!.length) {
        rows.push([]);
        rw = 0;
      }
      rows.at(-1)!.push({ s, w });
      rw += w + gap;
    }
    const heading = v.heading ? 70 : 0;
    const total = rows.length * ph + (rows.length - 1) * gap + heading + (v.note ? 70 : 0);
    let y = S.y + (S.h - total) / 2;
    if (v.heading) {
      c.fillStyle = INK2;
      c.font = fw(600, 28);
      c.textBaseline = 'alphabetic';
      c.fillText(v.heading, S.x + 20, y + 34);
      c.textBaseline = 'middle';
      y += heading;
    }
    let n = 0;
    for (const row of rows) {
      let x = S.x + 20;
      for (const ch of row) {
        const a = ease.outCubic(clamp((lt - 0.2 - n * 0.09) / 0.4));
        n++;
        c.save();
        c.globalAlpha *= a;
        c.translate(0, (1 - a) * 16);
        c.shadowColor = 'rgba(18,21,41,0.12)';
        c.shadowBlur = 20;
        c.shadowOffsetY = 6;
        c.fillStyle = '#fff';
        roundRect(c, x, y, ch.w, ph, ph / 2);
        c.fill();
        c.shadowColor = 'transparent';
        c.strokeStyle = RULE;
        c.lineWidth = 1.5;
        roundRect(c, x, y, ch.w, ph, ph / 2);
        c.stroke();
        c.fillStyle = INK;
        c.font = fw(600, 32);
        c.fillText(ch.s, x + 28, y + ph / 2 + 1);
        if (v.cross) {
          const k = sm((lt - 0.9 - n * 0.12) / 0.4);
          c.strokeStyle = RED;
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(x + 18, y + ph / 2);
          c.lineTo(x + 18 + (ch.w - 36) * k, y + ph / 2);
          c.stroke();
        }
        c.restore();
        x += ch.w + gap;
      }
      y += ph + gap;
    }
    if (v.note) {
      c.fillStyle = INK2;
      c.font = fw(500, 26);
      c.textBaseline = 'alphabetic';
      c.fillText(v.note, S.x + 20, y + 34);
    }
  }

  private drawSteps(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'steps' }>, lt: number) {
    const S = this.stage();
    c.textAlign = 'left';
    const rowH = 150;
    const total = v.items.length * rowH + (v.note ? 60 : 0);
    let y = S.y + (S.h - total) / 2;
    v.items.forEach((s, i) => {
      const a = ease.outCubic(clamp((lt - 0.2 - i * 0.3) / 0.5));
      c.save();
      c.globalAlpha *= a;
      c.translate((1 - a) * 30, 0);
      c.shadowColor = 'rgba(18,21,41,0.12)';
      c.shadowBlur = 24;
      c.shadowOffsetY = 8;
      c.fillStyle = '#fff';
      roundRect(c, S.x + 20, y, S.w - 40, rowH - 26, 26);
      c.fill();
      c.shadowColor = 'transparent';
      c.fillStyle = BRAND;
      c.beginPath();
      c.arc(S.x + 20 + 56, y + (rowH - 26) / 2, 26, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff';
      c.font = fw(800, 28);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(i + 1), S.x + 20 + 56, y + (rowH - 26) / 2 + 1);
      c.textAlign = 'left';
      c.fillStyle = INK;
      c.font = fw(600, 33);
      c.textBaseline = 'alphabetic';
      const ls = wrap(c, s, S.w - 40 - 130 - 30);
      const th = ls.length * 42;
      ls.forEach((ln, k) => c.fillText(ln.text, S.x + 20 + 110, y + (rowH - 26) / 2 - th / 2 + 33 + k * 42));
      c.restore();
      y += rowH;
    });
    if (v.note) {
      c.fillStyle = INK2;
      c.font = fw(500, 26);
      c.fillText(v.note, S.x + 20, y + 30);
    }
  }

  private drawFacts(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'facts' }>, lt: number) {
    const S = this.stage();
    const w = 860, pad = 44, rowH = 92;
    const hh = v.heading ? 80 : 0;
    const h = pad * 2 + hh + v.items.length * rowH + (v.note ? 56 : 0);
    const x = S.x + (S.w - w) / 2, y = S.y + (S.h - h) / 2;
    c.save();
    c.shadowColor = 'rgba(18,21,41,0.2)';
    c.shadowBlur = 56;
    c.shadowOffsetY = 22;
    c.fillStyle = '#fff';
    roundRect(c, x, y, w, h, 28);
    c.fill();
    c.restore();
    let yy = y + pad;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    if (v.heading) {
      c.fillStyle = BRAND;
      c.font = fw(700, 30);
      c.fillText(v.heading, x + pad, yy + 28);
      yy += hh;
    }
    v.items.forEach((s, i) => {
      const a = ease.outCubic(clamp((lt - 0.2 - i * 0.28) / 0.45));
      c.save();
      c.globalAlpha *= a;
      c.fillStyle = BRAND_L;
      c.beginPath();
      c.arc(x + pad + 24, yy + rowH / 2, 24, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = BRAND;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x + pad + 13, yy + rowH / 2 + 1);
      c.lineTo(x + pad + 21, yy + rowH / 2 + 9);
      c.lineTo(x + pad + 36, yy + rowH / 2 - 8);
      c.stroke();
      c.fillStyle = INK;
      c.font = fw(600, 31);
      c.fillText(s, x + pad + 72, yy + rowH / 2 + 1);
      c.restore();
      yy += rowH;
    });
    if (v.note) {
      c.fillStyle = INK2;
      c.font = fw(500, 24);
      c.textBaseline = 'alphabetic';
      c.fillText(v.note, x + pad, yy + 22);
    }
  }
}
