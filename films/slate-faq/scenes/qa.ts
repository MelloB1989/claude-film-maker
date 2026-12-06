// One question of the FAQ, in the Slate night look (scenes/look.ts): the question in big type on the left and, under
// it, the answer with each word lit as the voice says it; on the right, filling the frame, what the student will see:
// the app's real screen in a drawn tablet, or the app's own words (a notice, a list) on a glass panel. The panel is
// projected in 3D: it turns in, drifts, catches a light sweep, and has a reflection under it.
// The same file draws the title layers (kind 'night': the backdrop with a chapter's number and a title's subtitle),
// which sit under Hero3D's extruded type.
//
// Params (times are seconds from the scene's start; film.ts resolves '@word' anchors to them):
//   kind 'qa'         'qa' | 'night'
//   kicker            the chapter's name, small over the question (kind 'night': the line over the title)
//   num, count        the chapter's number and how many there are: ticks along the bottom edge
//   q                 the question; sub: a line under a title (kind 'night')
//   words             [{ w, s, e }] the answer's words with their spoken start and end
//   visuals           [{ at, ... }] shown in turn, each from `at` to the next one's:
//     { kind: 'shot', src, views: [{ t, at: [x, y], zoom }], rings: [{ at, w, h, r, from, to }],
//       labels: [{ at, text, from, to, below }] }       src is a 2560 x 1600 screenshot; views move a window over it
//     { kind: 'notice', title, body?, body2?, button?, example?, icon? }   the app's words; icon: check clock wifi pen hand battery info
//     { kind: 'chips', heading?, items, note?, cross? }             pills (cross: each struck through)
//     { kind: 'steps', items, note? }                               numbered steps
//     { kind: 'facts', heading?, items, note? }                     ticked lines
import { Scene2D, type Frame } from '@kit/scene2d';
import { openSource, type MediaSource } from '@kit/media/source';
import { W, H } from '@engine/gl';
import { clamp, ease, lerp } from '@engine/util';
import { C, drawNight, drawPanel3D, fw, glare, roundRect, sm, sweep, win } from './look';

type XY = [number, number];
interface Word { w: string; s: number; e: number }
interface View { t: number; at: XY; zoom: number }
interface Ring { at: XY; w?: number; h?: number; r?: number; from?: number; to?: number }
interface Label { at: XY; text: string; from?: number; to?: number; below?: boolean }
type Visual = { at: number } & (
  | { kind: 'shot'; src: string; views?: View[]; rings?: Ring[]; labels?: Label[] }
  | { kind: 'notice'; title: string; body?: string; body2?: string; button?: string; example?: boolean; icon?: string }
  | { kind: 'chips'; heading?: string; items: string[]; note?: string; cross?: boolean }
  | { kind: 'steps'; items: string[]; note?: string }
  | { kind: 'facts'; heading?: string; items: string[]; note?: string }
);

const SHOT_W = 2560, SHOT_H = 1600;
// the panel's logical stage (a 16:10 screen), the padding round it for the bezel, and its pixel density
const SW = 920, SH = 575, PAD = 28, K = 1.3;
const S = { x: 0, y: 0, w: SW, h: SH };

/** Wrap `text` to `maxW` px in the context's current font: the lines, and each word's x and index. */
function wrap(c: CanvasRenderingContext2D, text: string, maxW: number) {
  type Ln = { text: string; words: { w: string; x: number; i: number }[] };
  const lines: Ln[] = [];
  const space = c.measureText(' ').width;
  let cur: Ln = { text: '', words: [] };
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
  private cv: HTMLCanvasElement[] = [];
  private fx: HTMLCanvasElement | null = null;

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
    this.cv = [];
    super.dispose();
  }

  /** The scene's layout: which side the text sits on, how wide the panel is (a screen fills the frame), the big yes / no. */
  private geo() {
    const flip = !!this.p<boolean>('flip', false);
    const big = this.p<Visual[]>('visuals', []).some((v) => v.kind === 'shot');
    const colW = big ? 480 : 640;
    const L = flip ? W - 80 - colW : big ? 70 : 90;
    const pw = big ? 1200 : 1040;
    const pcx = flip ? (big ? 60 + pw / 2 : 70 + pw / 2) : W - (big ? 60 : 70) - pw / 2;
    return { flip, big, colW, L, pw, pcx, yes: this.p<string>('big', '') };
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const t = f.lt, dur = f.end - f.start;
    const kind = this.p<string>('kind', 'qa');
    const g = this.geo();
    const sgn = g.flip ? -1 : 1;
    const yaw = sgn * (0.12 + 0.03 * Math.sin(f.t * 0.45));
    drawNight(c, W, H, f.t, yaw);
    if (kind === 'qa') {
      // parallax: the text drifts one way, the panel the other, the bokeh behind both
      c.save();
      c.translate(-sgn * Math.sin(t * 0.45) * 7, Math.cos(t * 0.37) * 5);
      this.drawText(c, t, g);
      c.restore();
      this.drawVisuals(c, t, dur, yaw, g);
    } else if (kind === 'chapter') this.drawChapter(c, t, dur);
    else this.drawTitleText(c, t);
    this.drawTicks(c);
  }

  /** A chapter's title: a huge ghost number, the name's words flying in on the voice with depth, a light sweep through. */
  private drawChapter(c: CanvasRenderingContext2D, t: number, dur: number) {
    const acc = this.p<string>('accent', C.periLight), rgb = this.p<string>('accentRgb', '175,188,255');
    const num = this.p<number>('num', 1), words = this.p<Word[]>('words', []);
    const out = sm((t - (dur - 0.45)) / 0.45);
    const bloom = c.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, 980);
    bloom.addColorStop(0, `rgba(${rgb},${0.2 + 0.05 * Math.sin(t * 2)})`);
    bloom.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = bloom;
    c.fillRect(0, 0, W, H);
    c.save();
    const cam = 1 + 0.07 * (t / dur) + 0.22 * out;
    c.translate(W / 2, H / 2);
    c.scale(cam, cam);
    c.translate(-W / 2, -H / 2);
    c.globalAlpha *= 1 - 0.6 * out;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    // the number: a ghost behind, big, sliding slowly the other way from the type
    const na = ease.outCubic(clamp(t / 0.9));
    c.save();
    c.font = fw(800, 640);
    c.lineWidth = 3;
    c.strokeStyle = `rgba(${rgb},${0.14 * na})`;
    c.fillStyle = `rgba(${rgb},${0.035 * na})`;
    const nx = W / 2 + 90 - t * 26 + (1 - na) * 160, ny = H * 0.76;
    c.fillText(String(num).padStart(2, '0'), nx, ny);
    c.strokeText(String(num).padStart(2, '0'), nx, ny);
    c.restore();
    const ka = ease.outCubic(clamp((t - 0.1) / 0.6));
    c.save();
    c.globalAlpha *= ka;
    c.fillStyle = acc;
    c.font = fw(700, 38);
    c.letterSpacing = '14px';
    c.fillText(`CHAPTER ${num}`, W / 2 + 7, H * 0.3 - (1 - ka) * 24);
    c.letterSpacing = '0px';
    c.restore();
    // the name: words land as the voice says them
    const size = 138, lh = 156;
    c.font = fw(800, size);
    const lines = wrap(c, words.map((w) => w.w).join(' '), 1560);
    const y0 = H * 0.5 + 30 - ((lines.length - 1) * lh) / 2;
    const depth = 8 + 22 * (1 - sm(t / 1.6));
    lines.forEach((ln, li) => {
      const lw = ln.words.length ? ln.words.at(-1)!.x + c.measureText(ln.words.at(-1)!.w).width : 0;
      for (const wd of ln.words) {
        const sp = words[wd.i]?.s ?? 0;
        const a = ease.outCubic(clamp((t - Math.max(0.25, sp - 0.55)) / 0.6));
        if (a <= 0) continue;
        const sc = lerp(1.3, 1, a), x = W / 2 - lw / 2 + wd.x + c.measureText(wd.w).width / 2, y = y0 + li * lh + (1 - a) * 50 + Math.sin(t * 0.8 + wd.i) * 4;
        const ww = c.measureText(wd.w).width;
        c.save();
        c.translate(x, y);
        c.scale(sc, sc);
        c.globalAlpha *= a;
        c.filter = a < 0.98 ? `blur(${((1 - a) * 22).toFixed(1)}px)` : 'none';
        c.textAlign = 'center';
        c.font = fw(800, size);
        // extrusion: the back faces in a dark shade of the accent, falling away down and right
        for (let d = depth; d >= 1; d -= 1.5) {
          c.fillStyle = `rgba(${Math.round(Number(rgb.split(',')[0]) * 0.28)},${Math.round(Number(rgb.split(',')[1]) * 0.28)},${Math.round(Number(rgb.split(',')[2]) * 0.4)},1)`;
          c.fillText(wd.w, d * 0.55, d * 0.8);
        }
        const fg = c.createLinearGradient(0, -size * 0.7, 0, size * 0.1);
        fg.addColorStop(0, '#FFFFFF');
        fg.addColorStop(1, wd.i === words.length - 1 ? acc : '#DDE1F4');
        c.fillStyle = fg;
        c.fillText(wd.w, 0, 0);
        c.restore();
        void ww;
      }
    });
    const bw = 520 * sm((t - 0.9) / 0.8);
    c.fillStyle = acc;
    roundRect(c, W / 2 - bw / 2, y0 + (lines.length - 1) * lh + 64, bw, 8, 4);
    c.fill();
    c.restore();
    // a light sweep through the whole frame
    const k = (t - 0.35) / 1.5;
    if (k > 0 && k < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const x = -500 + k * (W + 1000);
      const g = c.createLinearGradient(x - 380, 0, x + 380, H * 0.5);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(0.5, `rgba(${rgb},${0.2 * Math.sin(k * Math.PI)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  }

  private drawTicks(c: CanvasRenderingContext2D) {
    const num = this.p<number>('num', 0), count = this.p<number>('count', 0);
    if (!num || !count) return;
    const w = 64, gap = 14, total = count * w + (count - 1) * gap, x0 = (W - total) / 2;
    for (let i = 0; i < count; i++) {
      c.fillStyle = i + 1 === num ? this.p<string>('accent', C.periLight) : 'rgba(210,213,224,0.18)';
      roundRect(c, x0 + i * (w + gap), H - 44, w, 6, 3);
      c.fill();
    }
  }

  /** Under Hero3D's type: a line over it (a chapter's number) and under it (a subtitle). */
  private drawTitleText(c: CanvasRenderingContext2D, t: number) {
    const a = ease.outCubic(clamp((t - 0.2) / 0.8));
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.globalAlpha *= a;
    const kicker = this.p<string>('kicker', '');
    if (kicker) {
      c.fillStyle = C.periLight;
      c.font = fw(700, 30);
      c.fillText(kicker, W / 2, H * 0.3 - (1 - a) * 14);
    }
    const sub = this.p<string>('sub', '');
    if (sub) {
      c.fillStyle = C.on2;
      c.font = fw(500, 38);
      c.fillText(sub, W / 2, H * 0.78 + (1 - a) * 14);
    }
  }

  private drawText(c: CanvasRenderingContext2D, t: number, g: ReturnType<QA['geo']>) {
    const { L, colW, big } = g;
    const acc = this.p<string>('accent', C.periLight), rgb = this.p<string>('accentRgb', '175,188,255');
    const words = this.p<Word[]>('words', []);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    const ka = ease.outCubic(clamp(t / 0.5));
    c.save();
    c.globalAlpha *= ka;
    c.fillStyle = acc;
    c.font = fw(700, 25);
    c.letterSpacing = '3px';
    c.fillText(this.p<string>('kicker', '').toUpperCase(), L, 140 - (1 - ka) * 12);
    c.letterSpacing = '0px';
    c.restore();
    // the question: with a yes / no, small over the big word
    const qs = g.yes ? 42 : big ? 50 : 62, ql = g.yes ? 52 : big ? 60 : 74;
    c.font = fw(800, qs);
    const q = wrap(c, this.p<string>('q', ''), colW);
    let y = g.yes ? 205 : 222;
    for (const ln of q) {
      for (const wd of ln.words) {
        const a = ease.outCubic(clamp((t - 0.12 - wd.i * 0.05) / 0.45));
        c.save();
        c.globalAlpha *= a;
        c.filter = a < 0.97 ? `blur(${((1 - a) * 9).toFixed(1)}px)` : 'none';
        c.fillStyle = g.yes ? C.on2 : C.on;
        c.fillText(wd.w, L + wd.x, y + (1 - a) * 22);
        c.restore();
      }
      y += ql;
    }
    let skip = 0;
    if (g.yes) {
      // the big word, landing with depth on the voice
      const w0 = words[0];
      const a = ease.outCubic(clamp((t - Math.max(0.35, (w0?.s ?? 0) - 0.25)) / 0.6));
      const size = 330;
      c.save();
      c.globalAlpha *= a;
      c.translate(L - 10, y + 250 + (1 - a) * 40);
      c.scale(lerp(1.25, 1, a), lerp(1.25, 1, a));
      c.filter = a < 0.97 ? `blur(${((1 - a) * 18).toFixed(1)}px)` : 'none';
      c.font = fw(800, size);
      const depth = 10 + 18 * (1 - sm(t / 1.4));
      for (let d = depth; d >= 1; d -= 1.5) {
        c.fillStyle = `rgba(${Math.round(Number(rgb.split(',')[0]) * 0.3)},${Math.round(Number(rgb.split(',')[1]) * 0.3)},${Math.round(Number(rgb.split(',')[2]) * 0.42)},1)`;
        c.fillText(g.yes, d * 0.55, d * 0.8);
      }
      const fg = c.createLinearGradient(0, -size * 0.7, 0, 0);
      fg.addColorStop(0, '#FFFFFF');
      fg.addColorStop(1, acc);
      c.fillStyle = fg;
      c.fillText(g.yes, 0, 0);
      c.restore();
      y += 310;
      skip = 1;
    } else {
      const rw = 96 * sm((t - 0.5) / 0.6);
      c.fillStyle = acc;
      roundRect(c, L, y - 20, rw, 5, 2.5);
      c.fill();
      y += 40;
    }
    const as = big ? 34 : 36, al = big ? 48 : 52;
    c.font = fw(500, as);
    const lines = wrap(c, words.slice(skip).map((w) => w.w).join(' '), colW);
    for (const ln of lines) {
      for (const wd of ln.words) {
        const w = words[wd.i + skip];
        if (!w) continue;
        const on = clamp((t - w.s) / 0.12);
        const now = on > 0 && t < w.e + 0.08;
        c.save();
        if (now) {
          c.shadowColor = `rgba(${rgb},0.75)`;
          c.shadowBlur = 22;
        }
        c.fillStyle = now ? acc : `rgba(247,248,250,${lerp(0.6, 0.97, on)})`;
        c.font = fw(now ? 700 : 500, as);
        c.fillText(wd.w, L + wd.x, y);
        c.restore();
      }
      y += al;
    }
  }

  private drawVisuals(c: CanvasRenderingContext2D, t: number, dur: number, yaw: number, g: ReturnType<QA['geo']>) {
    const vs = this.p<Visual[]>('visuals', []);
    const sgn = g.flip ? -1 : 1;
    vs.forEach((v, i) => {
      const from = i === 0 ? 0.35 : v.at;
      const to = i + 1 < vs.length ? vs[i + 1]!.at : 1e9;
      const a = i === 0 ? clamp((to - t) / 0.35) : win(t, from, to);
      const enter = ease.outCubic(clamp((t - from) / 0.9));
      if (a <= 0 || (i === 0 && t < from)) return;
      let pc = (this.cv[i] ??= document.createElement('canvas'));
      this.renderVisual(pc, v, t - (i === 0 ? 0 : from), t, from, Math.min(to, dur));
      // a focus pull: the panel comes in soft and sharpens
      if (enter < 0.97) {
        const blur = (this.fx ??= document.createElement('canvas'));
        blur.width = pc.width;
        blur.height = pc.height;
        const bc = blur.getContext('2d')!;
        bc.filter = `blur(${((1 - enter) * 14).toFixed(1)}px)`;
        bc.drawImage(pc, 0, 0);
        pc = blur;
      }
      const dolly = 1 + 0.06 * clamp(t / dur);
      drawPanel3D(c, W, H, pc, {
        cx: g.pcx + sgn * (1 - enter) * 80 + Math.sin(t * 0.5) * 12 - sgn * 14 * clamp(t / dur),
        cy: 515 + (1 - enter) * 34 + Math.cos(t * 0.42) * 8, w: g.pw * dolly, reflect: 0.22,
        yaw: yaw + sgn * (i === 0 ? 0.4 : 0.2) * (1 - enter), alpha: a * enter,
      });
    });
  }

  /** The visual flat, on its own canvas, at K x the stage's size plus its padding. */
  private renderVisual(pc: HTMLCanvasElement, v: Visual, lt: number, t: number, from: number, to: number) {
    const w = Math.round((SW + 2 * PAD) * K), h = Math.round((SH + 2 * PAD) * K);
    if (pc.width !== w || pc.height !== h) {
      pc.width = w;
      pc.height = h;
    }
    const c = pc.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(K, 0, 0, K, PAD * K, PAD * K);
    if (v.kind === 'shot') this.drawShot(c, v, t, from, to);
    else {
      this.glass(c);
      if (v.kind === 'notice') this.drawNotice(c, v);
      else if (v.kind === 'chips') this.drawChips(c, v, lt);
      else if (v.kind === 'steps') this.drawSteps(c, v, lt);
      else this.drawFacts(c, v, lt);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    glare(c, w, h, 0.07);
    sweep(c, w, h, (t - from - 0.55) / 1.5, 0.2);
  }

  /** The glass: deep night with an indigo wash, a bright hairline, a lit top edge. */
  private glass(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, SW, SH);
    g.addColorStop(0, 'rgba(38,36,92,0.96)');
    g.addColorStop(1, 'rgba(14,17,40,0.97)');
    c.fillStyle = g;
    roundRect(c, 0, 0, SW, SH, 38);
    c.fill();
    c.strokeStyle = 'rgba(175,188,255,0.32)';
    c.lineWidth = 1.6;
    roundRect(c, 0.8, 0.8, SW - 1.6, SH - 1.6, 38);
    c.stroke();
    const top = c.createLinearGradient(0, 0, 0, 90);
    top.addColorStop(0, 'rgba(255,255,255,0.10)');
    top.addColorStop(1, 'rgba(255,255,255,0)');
    c.save();
    roundRect(c, 0, 0, SW, SH, 38);
    c.clip();
    c.fillStyle = top;
    c.fillRect(0, 0, SW, 90);
    c.restore();
  }

  private drawShot(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'shot' }>, t: number, from: number, to: number) {
    const bez = 16;
    // the tablet: a slim dark bezel with a lit metal edge
    const body = c.createLinearGradient(0, 0, SW, SH);
    body.addColorStop(0, '#2b2f44');
    body.addColorStop(0.5, '#0c0e17');
    body.addColorStop(1, '#1d2033');
    c.fillStyle = body;
    roundRect(c, -bez, -bez, SW + 2 * bez, SH + 2 * bez, 36);
    c.fill();
    c.strokeStyle = 'rgba(175,188,255,0.45)';
    c.lineWidth = 1.6;
    roundRect(c, -bez + 0.8, -bez + 0.8, SW + 2 * bez - 1.6, SH + 2 * bez - 1.6, 36);
    c.stroke();
    c.fillStyle = '#05060b';
    roundRect(c, -3, -3, SW + 6, SH + 6, 22);
    c.fill();
    const views = v.views?.length ? v.views : [{ t: 0, at: [SHOT_W / 2, SHOT_H / 2] as XY, zoom: 1 }];
    let cur = views[0]!;
    for (let i = 1; i < views.length; i++) {
      if (t >= views[i]!.t) cur = views[i]!;
      else break;
    }
    const idx = views.indexOf(cur);
    const prev = idx > 0 ? views[idx - 1]! : cur;
    const k = idx > 0 ? sm((t - cur.t) / 0.9) : 1;
    // the camera: the whole screen first, a push in to the control, a pull back out before the next picture
    const wide = Math.max(1 - sm((t - from - 0.25) / 1.1), to - from > 3.4 ? sm((t - (to - 1.1)) / 0.9) : 0);
    const mid: XY = [SHOT_W / 2, SHOT_H / 2];
    const at: XY = [lerp(lerp(prev.at[0], cur.at[0], k), mid[0], wide), lerp(lerp(prev.at[1], cur.at[1], k), mid[1], wide)];
    // a slow push-in over the screenshot, never still
    const zoom = lerp(lerp(prev.zoom, cur.zoom, k), 1, wide) * (1 + 0.012 * (t - from));
    const vw = SHOT_W / zoom, vh = SHOT_H / zoom;
    const sx = clamp(at[0] - vw / 2, 0, SHOT_W - vw), sy = clamp(at[1] - vh / 2, 0, SHOT_H - vh);
    const sc = SW / vw;
    const img = this.media.get(v.src)?.frame(t);
    c.save();
    roundRect(c, 0, 0, SW, SH, 20);
    c.clip();
    c.fillStyle = '#F7F8FA';
    c.fillRect(0, 0, SW, SH);
    if (img) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(img.el, sx, sy, vw, vh, 0, 0, SW, SH);
    }
    const X = (x: number) => (x - sx) * sc, Y = (y: number) => (y - sy) * sc;
    for (const r of v.rings ?? []) {
      const a = win(t, r.from ?? 0, r.to ?? 1e9, 0.3);
      if (a <= 0) continue;
      const pulse = 1 + 0.025 * Math.sin((t - (r.from ?? 0)) * 3);
      c.save();
      c.globalAlpha *= a;
      c.strokeStyle = '#3A1FD6';
      c.lineWidth = 5;
      c.beginPath();
      if (r.w && r.h) c.roundRect(X(r.at[0]) - (r.w * sc * pulse) / 2, Y(r.at[1]) - (r.h * sc * pulse) / 2, r.w * sc * pulse, r.h * sc * pulse, 12);
      else c.arc(X(r.at[0]), Y(r.at[1]), (r.r ?? 60) * sc * pulse, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha *= 0.16;
      c.lineWidth = 18;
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
      const px = clamp(X(l.at[0]) - pw / 2, 10, SW - pw - 10);
      const py = clamp(Y(l.at[1]) - (l.below ? 0 : ph), 10, SH - ph - 10);
      c.shadowColor = 'rgba(30,2,127,0.5)';
      c.shadowBlur = 18;
      c.shadowOffsetY = 4;
      const g = c.createLinearGradient(px, py, px + pw, py + ph);
      g.addColorStop(0, '#3A1FD6');
      g.addColorStop(1, '#5A65BC');
      c.fillStyle = g;
      roundRect(c, px, py, pw, ph, ph / 2);
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 1.2;
      roundRect(c, px, py, pw, ph, ph / 2);
      c.stroke();
      c.fillStyle = '#fff';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText(l.text, px + 18, py + ph / 2 + 1);
      c.restore();
    }
  }

  private para(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
    for (const ln of wrap(c, text, maxW)) {
      c.fillText(ln.text, x, y);
      y += lh;
    }
    return y;
  }

  /** A round glowing badge with a simple glyph: the notice's subject at a glance. */
  private drawIcon(c: CanvasRenderingContext2D, kind: string, cx: number, cy: number) {
    const R = 58;
    const halo = c.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.1);
    halo.addColorStop(0, 'rgba(120,110,255,0.35)');
    halo.addColorStop(1, 'rgba(120,110,255,0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(cx, cy, R * 2.1, 0, Math.PI * 2);
    c.fill();
    const g = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    g.addColorStop(0, '#5B45F0');
    g.addColorStop(1, '#8F6FD8');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 1.5;
    c.stroke();
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = '#fff';
    c.fillStyle = '#fff';
    c.lineWidth = 6.5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    switch (kind) {
      case 'check': c.moveTo(-22, 2); c.lineTo(-7, 18); c.lineTo(24, -17); c.stroke(); break;
      case 'clock': c.arc(0, 0, 30, 0, Math.PI * 2); c.moveTo(0, -17); c.lineTo(0, 0); c.lineTo(14, 9); c.stroke(); break;
      case 'wifi':
        for (const r of [34, 22, 10]) { c.beginPath(); c.arc(0, 20, r, Math.PI * 1.22, Math.PI * 1.78); c.stroke(); }
        c.beginPath(); c.arc(0, 20, 3.5, 0, Math.PI * 2); c.fill(); break;
      case 'pen': c.moveTo(-24, 24); c.lineTo(-16, 2); c.lineTo(14, -28); c.lineTo(26, -16); c.lineTo(-4, 14); c.closePath(); c.stroke(); break;
      case 'battery': c.roundRect(-30, -17, 54, 34, 7); c.stroke(); c.beginPath(); c.moveTo(30, -7); c.lineTo(30, 7); c.stroke(); c.fillRect(-23, -10, 16, 20); break;
      case 'hand':
        for (const [x, top] of [[-20, -10], [-7, -24], [7, -26], [20, -12]] as [number, number][]) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, top); c.stroke(); }
        c.beginPath(); c.moveTo(-20, 4); c.quadraticCurveTo(-24, 28, 2, 30); c.quadraticCurveTo(24, 28, 20, 2); c.moveTo(-20, 4); c.lineTo(-30, -2); c.stroke(); break;
      default: c.moveTo(0, -4); c.lineTo(0, 20); c.stroke(); c.beginPath(); c.arc(0, -20, 4, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  private drawNotice(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'notice' }>) {
    const pad = 56, ix = pad + 64, tx = pad + 150, mw = SW - tx - pad;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = fw(800, 50);
    const tl = wrap(c, v.title, mw).length;
    c.font = fw(400, 33);
    const bl = v.body ? wrap(c, v.body, mw).length : 0;
    const b2 = v.body2 ? wrap(c, v.body2, mw).length : 0;
    const h = tl * 60 + (bl ? 16 + bl * 45 : 0) + (b2 ? 14 + b2 * 45 : 0) + (v.button ? 100 : 0);
    const y0 = (SH - h) / 2;
    this.drawIcon(c, v.icon ?? 'info', ix, y0 + 40);
    let y = y0 + 44;
    c.fillStyle = C.on;
    c.font = fw(800, 50);
    y = this.para(c, v.title, tx, y, mw, 60);
    c.fillStyle = C.on2;
    c.font = fw(400, 33);
    if (v.body) y = this.para(c, v.body, tx, y + 8, mw, 45);
    if (v.body2) y = this.para(c, v.body2, tx, y + 12, mw, 45);
    if (v.button) {
      c.font = fw(700, 34);
      const bw = c.measureText(v.button).width + 68;
      const g = c.createLinearGradient(tx, y, tx + bw, y + 66);
      g.addColorStop(0, '#4A35E0');
      g.addColorStop(1, C.peri);
      c.fillStyle = g;
      roundRect(c, tx, y + 24, bw, 64, 32);
      c.fill();
      c.fillStyle = '#fff';
      c.textBaseline = 'middle';
      c.fillText(v.button, tx + 34, y + 24 + 33);
      c.textBaseline = 'alphabetic';
    }
    if (v.example) {
      c.font = fw(500, 20);
      c.fillStyle = C.dim;
      c.textAlign = 'right';
      c.fillText('The times and numbers here are examples', SW - pad, SH - 30);
      c.textAlign = 'left';
    }
  }

  private drawChips(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'chips' }>, lt: number) {
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = fw(600, 40);
    const gap = 22, ph = 90, maxW = SW - 120;
    const rows: { s: string; w: number }[][] = [[]];
    let rw = 0;
    for (const s of v.items) {
      const w = c.measureText(s).width + 72;
      if (rw + w > maxW && rows.at(-1)!.length) {
        rows.push([]);
        rw = 0;
      }
      rows.at(-1)!.push({ s, w });
      rw += w + gap;
    }
    const heading = v.heading ? 84 : 0;
    const total = rows.length * ph + (rows.length - 1) * gap + heading + (v.note ? 80 : 0);
    let y = (SH - total) / 2;
    if (v.heading) {
      c.fillStyle = C.periLight;
      c.font = fw(700, 30);
      c.textBaseline = 'alphabetic';
      c.fillText(v.heading.toUpperCase(), 60, y + 34);
      c.textBaseline = 'middle';
      y += heading;
    }
    let n = 0;
    for (const row of rows) {
      let x = 60;
      for (const ch of row) {
        const a = ease.outCubic(clamp((lt - 0.2 - n * 0.09) / 0.4));
        n++;
        c.save();
        c.globalAlpha *= a;
        c.translate(Math.sin(lt * 0.7 + n) * 5, (1 - a) * 34 + Math.cos(lt * 0.6 + n) * 4);
        c.fillStyle = 'rgba(175,188,255,0.12)';
        roundRect(c, x, y, ch.w, ph, ph / 2);
        c.fill();
        c.strokeStyle = 'rgba(175,188,255,0.4)';
        c.lineWidth = 1.5;
        roundRect(c, x, y, ch.w, ph, ph / 2);
        c.stroke();
        c.fillStyle = C.on;
        c.font = fw(600, 40);
        c.fillText(ch.s, x + 36, y + ph / 2 + 1);
        if (v.cross) {
          const k = sm((lt - 0.9 - n * 0.12) / 0.4);
          c.strokeStyle = C.signal;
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
      c.fillStyle = C.on2;
      c.font = fw(500, 28);
      c.textBaseline = 'alphabetic';
      c.fillText(v.note, 60, y + 36);
    }
  }

  private drawSteps(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'steps' }>, lt: number) {
    c.textAlign = 'left';
    const rowH = 160;
    const total = v.items.length * rowH + (v.note ? 60 : 0);
    let y = (SH - total) / 2;
    v.items.forEach((s, i) => {
      const a = ease.outCubic(clamp((lt - 0.2 - i * 0.3) / 0.5));
      c.save();
      c.globalAlpha *= a;
      c.translate((1 - a) * 90 + Math.sin(lt * 0.7 + i) * 6, Math.cos(lt * 0.55 + i * 1.7) * 4);
      c.fillStyle = 'rgba(175,188,255,0.10)';
      roundRect(c, 40, y, SW - 80, rowH - 24, 28);
      c.fill();
      c.strokeStyle = 'rgba(175,188,255,0.3)';
      c.lineWidth = 1.4;
      roundRect(c, 40, y, SW - 80, rowH - 24, 28);
      c.stroke();
      const cy = y + (rowH - 24) / 2;
      const g = c.createLinearGradient(60, cy - 28, 116, cy + 28);
      g.addColorStop(0, '#4A35E0');
      g.addColorStop(1, C.peri);
      c.fillStyle = g;
      c.beginPath();
      c.arc(92, cy, 29, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff';
      c.font = fw(800, 30);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(i + 1), 92, cy + 1);
      c.textAlign = 'left';
      c.fillStyle = C.on;
      c.font = fw(600, 38);
      c.textBaseline = 'alphabetic';
      const ls = wrap(c, s, SW - 80 - 150);
      const th = ls.length * 48;
      ls.forEach((ln, k) => c.fillText(ln.text, 140, cy - th / 2 + 36 + k * 48));
      c.restore();
      y += rowH;
    });
    if (v.note) {
      c.fillStyle = C.on2;
      c.font = fw(500, 28);
      c.fillText(v.note, 60, y + 30);
    }
  }

  private drawFacts(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'facts' }>, lt: number) {
    const rowH = 118, hh = v.heading ? 92 : 0;
    const h = hh + v.items.length * rowH + (v.note ? 60 : 0);
    let y = (SH - h) / 2;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    if (v.heading) {
      c.fillStyle = C.periLight;
      c.font = fw(700, 28);
      c.fillText(v.heading.toUpperCase(), 70, y + 30);
      y += hh;
    }
    v.items.forEach((s, i) => {
      const a = ease.outCubic(clamp((lt - 0.2 - i * 0.28) / 0.45));
      c.save();
      c.globalAlpha *= a;
      c.translate((1 - a) * 80 + Math.sin(lt * 0.7 + i) * 6, Math.cos(lt * 0.55 + i * 1.7) * 4);
      const cy = y + rowH / 2;
      const g = c.createLinearGradient(70, cy - 26, 122, cy + 26);
      g.addColorStop(0, '#4A35E0');
      g.addColorStop(1, C.peri);
      c.fillStyle = g;
      c.beginPath();
      c.arc(96, cy, 26, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(84, cy + 1);
      c.lineTo(92, cy + 10);
      c.lineTo(108, cy - 9);
      c.stroke();
      c.fillStyle = C.on;
      c.font = fw(600, 36);
      c.textBaseline = 'alphabetic';
      const ls = wrap(c, s, SW - 146 - 50);
      ls.forEach((ln, k) => c.fillText(ln.text, 146, cy - ((ls.length - 1) * 44) / 2 + 12 + k * 44));
      c.textBaseline = 'middle';
      c.restore();
      y += rowH;
    });
    if (v.note) {
      c.fillStyle = C.on2;
      c.font = fw(500, 27);
      c.textBaseline = 'alphabetic';
      c.fillText(v.note, 70, y + 30);
    }
  }
}
