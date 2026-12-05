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

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const t = f.lt, dur = f.end - f.start;
    const kind = this.p<string>('kind', 'qa');
    const yaw = 0.12 + 0.03 * Math.sin(f.t * 0.45);
    drawNight(c, W, H, f.t, yaw);
    c.save();
    c.globalAlpha = clamp((dur - t) / 0.3);
    if (kind === 'qa') {
      this.drawText(c, t);
      this.drawVisuals(c, t, dur, yaw);
    } else this.drawTitleText(c, t);
    c.restore();
    this.drawTicks(c);
  }

  private drawTicks(c: CanvasRenderingContext2D) {
    const num = this.p<number>('num', 0), count = this.p<number>('count', 0);
    if (!num || !count) return;
    const w = 64, gap = 14, total = count * w + (count - 1) * gap, x0 = (W - total) / 2;
    for (let i = 0; i < count; i++) {
      c.fillStyle = i + 1 === num ? C.periLight : 'rgba(210,213,224,0.18)';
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

  private drawText(c: CanvasRenderingContext2D, t: number) {
    const L = 90, colW = 650;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    const ka = ease.outCubic(clamp(t / 0.5));
    c.save();
    c.globalAlpha *= ka;
    c.fillStyle = C.periLight;
    c.font = fw(700, 25);
    c.fillText(this.p<string>('kicker', '').toUpperCase(), L, 150 - (1 - ka) * 12);
    c.restore();
    c.font = fw(800, 64);
    const q = wrap(c, this.p<string>('q', ''), colW);
    let y = 232;
    for (const ln of q) {
      for (const wd of ln.words) {
        const a = ease.outCubic(clamp((t - 0.12 - wd.i * 0.05) / 0.45));
        c.save();
        c.globalAlpha *= a;
        c.fillStyle = C.on;
        c.fillText(wd.w, L + wd.x, y + (1 - a) * 22);
        c.restore();
      }
      y += 74;
    }
    const rw = 96 * sm((t - 0.5) / 0.6);
    c.fillStyle = C.periLight;
    roundRect(c, L, y - 20, rw, 5, 2.5);
    c.fill();
    y += 40;
    const words = this.p<Word[]>('words', []);
    c.font = fw(500, 36);
    const al = wrap(c, words.map((w) => w.w).join(' '), colW);
    for (const ln of al) {
      for (const wd of ln.words) {
        const w = words[wd.i];
        if (!w) continue;
        const on = clamp((t - w.s) / 0.12);
        const now = on > 0 && t < w.e + 0.08;
        c.save();
        if (now) {
          c.shadowColor = 'rgba(175,188,255,0.75)';
          c.shadowBlur = 22;
        }
        c.fillStyle = now ? C.periLight : `rgba(247,248,250,${lerp(0.26, 0.96, on)})`;
        c.font = fw(now ? 700 : 500, 36);
        c.fillText(wd.w, L + wd.x, y);
        c.restore();
      }
      y += 52;
    }
  }

  private drawVisuals(c: CanvasRenderingContext2D, t: number, dur: number, yaw: number) {
    const vs = this.p<Visual[]>('visuals', []);
    vs.forEach((v, i) => {
      const from = i === 0 ? 0.35 : v.at;
      const to = i + 1 < vs.length ? vs[i + 1]!.at : 1e9;
      const a = i === 0 ? clamp((to - t) / 0.35) : win(t, from, to);
      const enter = ease.outCubic(clamp((t - from) / 0.9));
      if (a <= 0 || (i === 0 && t < from)) return;
      const pc = (this.cv[i] ??= document.createElement('canvas'));
      this.renderVisual(pc, v, t - (i === 0 ? 0 : from), t, from);
      const push = 1 + 0.05 * clamp(t / dur);
      drawPanel3D(c, W, H, pc, {
        cx: 1385 + (1 - enter) * 70, cy: 500 + (1 - enter) * 34, w: 1090 * push, reflect: 0.22,
        yaw: yaw + (i === 0 ? 0.4 : 0.2) * (1 - enter), alpha: a * enter,
      });
    });
  }

  /** The visual flat, on its own canvas, at K x the stage's size plus its padding. */
  private renderVisual(pc: HTMLCanvasElement, v: Visual, lt: number, t: number, from: number) {
    const w = Math.round((SW + 2 * PAD) * K), h = Math.round((SH + 2 * PAD) * K);
    if (pc.width !== w || pc.height !== h) {
      pc.width = w;
      pc.height = h;
    }
    const c = pc.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(K, 0, 0, K, PAD * K, PAD * K);
    if (v.kind === 'shot') this.drawShot(c, v, t);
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

  private drawShot(c: CanvasRenderingContext2D, v: Extract<Visual, { kind: 'shot' }>, t: number) {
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
    const at: XY = [lerp(prev.at[0], cur.at[0], k), lerp(prev.at[1], cur.at[1], k)];
    // a slow push-in over the screenshot
    const zoom = lerp(prev.zoom, cur.zoom, k);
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
        c.translate(0, (1 - a) * 16);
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
      c.translate((1 - a) * 30, 0);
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
      c.translate((1 - a) * 24, 0);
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
