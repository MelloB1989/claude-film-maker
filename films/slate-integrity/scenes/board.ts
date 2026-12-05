// The glass beside the 3D: chips, cards and the timer pill in Slate's night colours, each landing on a word of the
// voice, drawn over the night and the 3D layer (background 'none'). Body text is 34 px or larger, for a phone.
//
// Params:
//   kind      'proctorChips' | 'noteCard' | 'chainCard' | 'hallCards' | 'timerRight' | 'penPill' | 'calmChips'
//             | 'scriptChips' | 'ceiling'
//   at        { <name>: s } the moments its elements land, in shot time (film.ts resolves them from the voice)
//   phones    'hallCards' only: the phones beat instead of the Bluetooth one
//   place     { dx, dy, s }: moves and scales the whole overlay about the frame's centre
import { Scene2D, glowInk, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { F, font } from '@engine/type';
import { clamp, ease, lerp } from '@engine/util';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const outC = (x: number) => ease.outCubic(clamp(x));
const inOut = (x: number) => ease.inOutCubic(clamp(x));
/** An overshooting pop, 0 → 1 (peaks a little above 1). */
const pop = (x: number) => {
  const k = clamp(x);
  return k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
};

export default class Board extends Scene2D {
  private st = 0;

  /** 0..1, eased in over `d` s from the moment `name` (never, when the board has no such moment). */
  private ap(name: string, d = 0.5, delay = 0): number {
    const t = this.p<Record<string, number>>('at', {})[name];
    if (t === undefined) return 0;
    return outC((this.st - t - delay) / d);
  }
  private since(name: string): number {
    const t = this.p<Record<string, number>>('at', {})[name];
    return t === undefined ? -1 : this.st - t;
  }

  draw(c: C, f: Frame) {
    this.st = f.lt;
    const kind = this.p<string>('kind', 'title');
    // place: move and scale the whole board about the frame's centre (an overlay beside a 3D subject)
    const pl = this.p<{ dx?: number; dy?: number; s?: number }>('place', {});
    c.translate(W / 2 + (pl.dx ?? 0) * W, H / 2 + (pl.dy ?? 0) * H);
    c.scale(pl.s ?? 1, pl.s ?? 1);
    c.translate(-W / 2, -H / 2);
    switch (kind) {
      case 'timerRight': return this.timerRight(c);
      case 'proctorChips': return this.proctorChips(c);
      case 'noteCard': return this.noteCard(c);
      case 'chainCard': return this.chainCard(c);
      case 'hallCards': return this.hallCards(c);
      case 'penPill': return this.penPill(c);
      case 'calmChips': return this.calmChips(c);
      case 'scriptChips': return this.scriptChips(c);
      case 'ceiling': return this.ceiling(c);
    }
  }

  // ------------------------------------------------------------------ primitives

  private text(c: C, s: string, x: number, y: number, size: number, o: { weight?: number; color?: string; alpha?: number; align?: CanvasTextAlign; italic?: boolean } = {}) {
    c.save();
    c.globalAlpha *= o.alpha ?? 1;
    c.font = (o.italic ? 'italic ' : '') + font(F.ui(o.weight ?? 700), size * this.u);
    c.textAlign = o.align ?? 'center';
    c.textBaseline = 'middle';
    c.fillStyle = rgba(o.color ?? 'fg', 1);
    c.fillText(s, x, y);
    c.restore();
  }

  private measure(c: C, s: string, size: number, weight = 700) {
    c.save();
    c.font = font(F.ui(weight), size * this.u);
    const w = c.measureText(s).width;
    c.restore();
    return w;
  }

  /** A headline line rising into place as it appears (k 0..1). */
  private rise(c: C, s: string, x: number, y: number, size: number, k: number, o: { weight?: number; color?: string; align?: CanvasTextAlign; italic?: boolean } = {}) {
    if (k <= 0) return;
    this.text(c, s, x, y + (1 - k) * 26 * this.u, size, { ...o, alpha: k });
  }

  /** A white card with a soft shadow. */
  private card(c: C, x: number, y: number, w: number, h: number, r = 22, alpha = 1, fill = 'surface') {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 40 * this.u;
    c.shadowOffsetY = 14 * this.u;
    c.fillStyle = rgba(fill, 1);
    c.beginPath();
    c.roundRect(x, y, w, h, r * this.u);
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = rgba('rule', 1);
    c.lineWidth = 1.5 * this.u;
    c.stroke();
    c.restore();
  }

  /** A pill chip centred on (x, y): a label, an optional mark before it, struck through when `strike` (0..1). */
  private chip(c: C, label: string, x: number, y: number, k: number, o: { size?: number; fill?: string; ink?: string; mark?: 'check' | 'cross' | 'dot'; strike?: number; dim?: number } = {}) {
    if (k <= 0) return;
    const u = this.u, size = o.size ?? 36;
    const tw = this.measure(c, label, size, 700);
    const mark = o.mark ? size * 1.05 : 0;
    const w = tw + mark + 2 * size * 0.75, h = size * 2;
    const s = pop(k);
    c.save();
    c.globalAlpha *= clamp(k * 1.6) * (1 - (o.dim ?? 0) * 0.65);
    c.translate(x, y);
    c.scale(s, s);
    c.shadowColor = 'rgba(0,0,0,0.4)';
    c.shadowBlur = 24 * u;
    c.shadowOffsetY = 8 * u;
    c.fillStyle = rgba(o.fill ?? 'surface', 1);
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, h / 2);
    c.fill();
    c.shadowColor = 'transparent';
    if ((o.fill ?? 'surface') === 'surface') {
      c.strokeStyle = rgba('ruleStrong', 1);
      c.lineWidth = 1.5 * u;
      c.stroke();
    }
    const ink = o.ink ?? 'fg';
    const x0 = -w / 2 + size * 0.75;
    if (o.mark) this.mark(c, o.mark, x0 + mark * 0.38, 0, size * 0.42, ink === 'fg' ? 'accent' : ink);
    c.font = font(F.ui(700), size * u);
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = rgba(ink, 1);
    c.fillText(label, x0 + mark, size * 0.04);
    if (o.strike && o.strike > 0) {
      c.strokeStyle = rgba('accent2', 1);
      c.lineWidth = 5 * u;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x0 + mark - 6 * u, 0);
      c.lineTo(x0 + mark - 6 * u + (tw + 12 * u) * outC(o.strike), 0);
      c.stroke();
    }
    c.restore();
  }

  private mark(c: C, kind: 'check' | 'cross' | 'dot', x: number, y: number, r: number, color: string) {
    c.save();
    c.strokeStyle = rgba(color, 1);
    c.fillStyle = rgba(color, 1);
    c.lineWidth = r * 0.36;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    if (kind === 'check') {
      c.moveTo(x - r * 0.8, y);
      c.lineTo(x - r * 0.2, y + r * 0.6);
      c.lineTo(x + r * 0.9, y - r * 0.6);
      c.stroke();
    } else if (kind === 'cross') {
      c.moveTo(x - r * 0.65, y - r * 0.65);
      c.lineTo(x + r * 0.65, y + r * 0.65);
      c.moveTo(x + r * 0.65, y - r * 0.65);
      c.lineTo(x - r * 0.65, y + r * 0.65);
      c.stroke();
    } else {
      c.arc(x, y, r * 0.45, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  private stroke(c: C, color = 'accent', w = 6) {
    c.strokeStyle = rgba(color, 1);
    c.lineWidth = w * this.u;
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }

  /** A soft accent halo on the glow layer (it blooms). */
  private halo(x: number, y: number, r: number, a: number, key = 'accent2') {
    if (a <= 0) return;
    const g = this.glow;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, glowInk(key, 0.32 * a));
    gr.addColorStop(1, glowInk(key, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  // ------------------------------------------------------------------ icons (centred, s = size in ref px)

  /** Slate's timer pill: "Ends 12:30", with a "+N min" tag beside it when time is given back. */
  private timerPill(c: C, x: number, y: number, ends: string, plus: string, plusK: number, size = 54) {
    const u = this.u;
    const label = `Ends ${ends}`;
    const tw = this.measure(c, label, size, 700);
    const w = tw + size * 2.2, h = size * 1.9;
    this.card(c, x - w / 2, y - h / 2, w, h, h / 2);
    // a clock
    c.save();
    this.stroke(c, 'accent', 4.5);
    const cx = x - w / 2 + size * 0.95;
    c.beginPath();
    c.arc(cx, y, size * 0.36, 0, TAU);
    c.moveTo(cx, y);
    c.lineTo(cx, y - size * 0.22);
    c.moveTo(cx, y);
    c.lineTo(cx + size * 0.16, y + size * 0.08);
    c.stroke();
    c.restore();
    this.text(c, label, cx + size * 0.6, y + 2 * u, size, { align: 'left', weight: 700 });
    if (plusK > 0) this.chip(c, plus, x + w / 2 + 120 * u, y, plusK, { size: 34, fill: 'accent2', ink: 'fg' });
  }

  // ------------------------------------------------------------------ overlays beside the 3D scenes

  private proctorChips(c: C) {
    const u = this.u, rx = 1440 * u;
    const cyc = this.since('three') >= 0 ? (this.since('three') * 5) % 15 : 0;
    const always = this.ap('stays', 0.6);
    const k = this.ap('three', 0.5);
    if (k > 0) {
      const cw = 30 * u, gap = 4 * u, x0 = rx - (15 * cw + 14 * gap) / 2, y = 250 * u;
      for (let i = 0; i < 15; i++) {
        const lit = Math.max(i < 3 ? 1 : 0, always);
        const here = Math.floor(cyc) === i && always < 1;
        c.save();
        c.globalAlpha = k;
        c.fillStyle = lit ? rgba('accent2', 0.95) : 'rgba(175,188,255,0.16)';
        c.beginPath();
        c.roundRect(x0 + i * (cw + gap), y - 14 * u, cw, 28 * u, 7 * u);
        c.fill();
        if (here) {
          c.strokeStyle = rgba('fg', 0.9);
          c.lineWidth = 2.5 * u;
          c.stroke();
        }
        c.restore();
      }
      this.text(c, 'Camera: 3 s in every 15', rx, 310 * u, 36, { alpha: k * (1 - always), weight: 700 });
      this.text(c, 'or always on: set by the exam office', rx, 310 * u, 34, { alpha: always, weight: 700, color: 'accentBright' });
    }
    const ok = this.ap('looking', 0.5);
    this.chip(c, 'No face', rx, 450 * u, this.ap('noface', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Two faces', rx, 550 * u, this.ap('two', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Head turned away', rx, 650 * u, this.ap('head', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Looking down to write', rx, 790 * u, ok, { mark: 'check', fill: 'accent', ink: 'bg', size: 38 });
    this.rise(c, 'encouraged, even', rx, 875 * u, 36, this.ap('encouraged', 0.5), { italic: true, color: 'accent2Bright', weight: 600 });
  }

  /** Time back, in a column beside the tablet: what failed, the timer moving, the app's banner, no forms. */
  private timerRight(c: C) {
    const u = this.u, rx = 1440 * u;
    const items: [string, string][] = [['freezes', 'App freezes'], ['crashes', 'App crashes'], ['spare', 'Spare tablet']];
    items.forEach(([k, s], i) => this.chip(c, s, rx, (170 + i * 96) * u, this.ap(k, 0.4), { size: 36, mark: 'dot' }));
    const back = this.ap('back', 0.5);
    if (this.ap('freezes', 0.4) > 0) this.timerPill(c, rx - 70 * u, 520 * u, back > 0.3 ? '12:34' : '12:30', '+4 min', back, 46);
    this.halo(rx - 70 * u, 520 * u, 240 * u, 0.6 * back * (1 - clamp(this.since('back') - 0.8)));
    const bk = this.ap('automatically', 0.5);
    if (bk > 0) {
      const w = 680 * u, h = 170 * u, x = rx - w / 2, y = 630 * u + (1 - bk) * 30 * u;
      this.card(c, x, y, w, h, 24, bk, 'surface2');
      this.text(c, '4 minutes added for', x + 34 * u, y + 52 * u, 36, { align: 'left', alpha: bk, weight: 800 });
      this.text(c, 'a technical problem', x + 34 * u, y + 98 * u, 36, { align: 'left', alpha: bk, weight: 800 });
      this.text(c, 'New end time 12:34', x + 34 * u, y + 142 * u, 34, { align: 'left', alpha: bk, weight: 500, color: 'fgDim' });
    }
    this.chip(c, 'No forms', rx, 880 * u, this.ap('forms', 0.4), { mark: 'cross', size: 36 });
  }

  private noteCard(c: C) {
    const u = this.u, cx = W / 2;
    const k = this.ap('tells', 0.6);
    if (k <= 0) return;
    const w = 760 * u, h = 160 * u, x = cx - w / 2, y = 700 * u + (1 - k) * 40 * u;
    this.card(c, x, y, w, h, 26, k);
    c.save();
    c.globalAlpha = k;
    this.stroke(c, 'accent', 6);
    const bx = x + 90 * u, by = y + h / 2;
    c.beginPath();
    c.moveTo(bx - 30 * u, by + 22 * u);
    c.quadraticCurveTo(bx - 28 * u, by - 34 * u, bx, by - 36 * u);
    c.quadraticCurveTo(bx + 28 * u, by - 34 * u, bx + 30 * u, by + 22 * u);
    c.closePath();
    c.moveTo(bx - 8 * u, by + 34 * u);
    c.lineTo(bx + 8 * u, by + 34 * u);
    c.stroke();
    c.restore();
    this.text(c, 'A note to the invigilator', x + 160 * u, y + 60 * u, 42, { align: 'left', alpha: k, weight: 800 });
    this.text(c, 'with a snapshot, for them to look at', x + 160 * u, y + 112 * u, 34, { align: 'left', alpha: k, color: 'fgDim', weight: 500 });
  }

  private chainCard(c: C) {
    const u = this.u, ex = this.ap('exactly', 0.5, 0.4);
    if (ex <= 0) return;
    const w = 500 * u, h = 124 * u, x = 120 * u, y = 120 * u + (1 - ex) * 30 * u;
    this.card(c, x, y, w, h, 22, ex);
    this.text(c, 'Pen · Seat C-14', x + 34 * u, y + 46 * u, 38, { align: 'left', alpha: ex, weight: 800 });
    this.text(c, 'logged with the time', x + 34 * u, y + 92 * u, 34, { align: 'left', alpha: ex, weight: 500, color: 'fgDim' });
  }

  private hallCards(c: C) {
    const u = this.u, phones = this.p('phones', false);
    if (!phones) {
      const nk = this.ap('note', 0.55);
      if (nk <= 0) return;
      const w = 520 * u, h = 220 * u, x = 1330 * u + (1 - nk) * 60 * u, y = 120 * u;
      this.card(c, x, y, w, h, 24, nk);
      this.text(c, 'Earbuds near seat C4', x + 36 * u, y + 62 * u, 38, { align: 'left', alpha: nk, weight: 800 });
      this.text(c, 'for 1 min', x + 36 * u, y + 112 * u, 34, { align: 'left', alpha: nk, weight: 500, color: 'fgDim' });
      this.text(c, 'a pointer, not proof', x + 36 * u, y + 168 * u, 34, { align: 'left', alpha: this.ap('pointer', 0.5), weight: 700, italic: true, color: 'accent2Bright' });
      return;
    }
    const ck = this.ap('nobody', 0.5), one = this.ap('phonenear', 0.35);
    if (ck > 0) {
      const w = 500 * u, h = 110 * u, x = 1340 * u, y = 120 * u;
      this.card(c, x, y, w, h, 24, ck);
      this.text(c, 'Phones in the hall:', x + 36 * u, y + h / 2 + 2 * u, 36, { align: 'left', alpha: ck, weight: 700 });
      this.text(c, one > 0.5 ? '1' : '0', x + w - 50 * u, y + h / 2 + 2 * u, 50, { alpha: ck, weight: 800, color: one > 0.5 ? 'accent2Bright' : 'accentBright' });
    }
    this.chip(c, 'Invigilators too', 1590 * u, 300 * u, this.ap('invigilators', 0.5), { size: 36, mark: 'cross' });
    this.rise(c, 'rather stands out', 1590 * u, 420 * u, 44, this.ap('stands', 0.5), { italic: true, color: 'accent2Bright', weight: 700 });
  }

  private penPill(c: C) {
    const u = this.u, rx = 1440 * u;
    const bk = this.ap('pen', 0.5), tap = this.since('tap');
    this.chip(c, 'My pen isn’t working', rx, 420 * u, bk, { size: 40, fill: 'accent', ink: 'bg' });
    if (tap >= 0 && tap < 0.7) {
      c.save();
      c.globalAlpha = 0.45 * (1 - tap / 0.7);
      c.fillStyle = rgba('accent2Bright', 1);
      c.beginPath();
      c.arc(rx + 160 * u, 420 * u, 20 * u + 90 * u * outC(tap / 0.7), 0, TAU);
      c.fill();
      c.restore();
    }
    this.chip(c, '+ that time, back', rx, 600 * u, this.ap('comes', 0.5), { size: 36, fill: 'accent2', ink: 'fg' });
  }

  private calmChips(c: C) {
    const u = this.u, cx = W / 2;
    const words: [string, string][] = [['same', 'Same exam.'], ['rules', 'Same rules.'], ['everyone', 'For everyone.']];
    words.forEach(([k, s], i) => this.chip(c, s, cx + (i - 1) * 400 * u, 800 * u, this.ap(k, 0.45), { size: 40, fill: i === 2 ? 'accent' : 'surface', ink: i === 2 ? 'bg' : 'fg' }));
  }

  private scriptChips(c: C) {
    const u = this.u, rx = 1460 * u;
    this.chip(c, 'Marked by a person', rx, 230 * u, this.ap('person', 0.45), { size: 36, mark: 'check' });
    this.chip(c, 'No favourites.', rx, 420 * u, this.ap('favourites', 0.45), { size: 42 });
    this.chip(c, 'No grudges.', rx, 540 * u, this.ap('grudges', 0.45), { size: 42 });
    this.chip(c, 'Just your answers.', rx, 680 * u, this.ap('answers', 0.45), { size: 46, fill: 'accent', ink: 'bg' });
  }

  // ------------------------------------------------------------------ boards

  private ceiling(c: C) {
    const u = this.u, cx = W / 2;
    this.chip(c, 'Our failures: time back', cx, 420 * u, this.ap('failures', 0.45) * (1 - this.ap('staring', 0.4)), { mark: 'check', size: 38 });
    const k = this.ap('staring', 0.6);
    if (k > 0) {
      // a ceiling, and its fan turning slowly
      c.save();
      c.globalAlpha = k;
      c.fillStyle = rgba('bg2', 1);
      c.fillRect(0, 0, W, 90 * u);
      c.strokeStyle = rgba('ruleStrong', 1);
      c.lineWidth = 2 * u;
      c.beginPath();
      c.moveTo(0, 90 * u);
      c.lineTo(W, 90 * u);
      c.stroke();
      const fx = cx, fy = 90 * u + (1 - k) * -80 * u + 150 * u;
      this.stroke(c, 'fgDim', 6);
      c.beginPath();
      c.moveTo(fx, 90 * u);
      c.lineTo(fx, fy);
      c.stroke();
      const ang = this.st * 1.4;
      c.fillStyle = rgba('fgDim', 1);
      for (let b = 0; b < 3; b++) {
        const a = ang + (b * TAU) / 3;
        c.save();
        c.translate(fx, fy);
        c.scale(1, 0.28);
        c.rotate(a);
        c.beginPath();
        c.ellipse(150 * u, 0, 140 * u, 26 * u, 0, 0, TAU);
        c.fill();
        c.restore();
      }
      c.beginPath();
      c.arc(fx, fy, 26 * u, 0, TAU);
      c.fill();
      c.restore();
      this.timerPill(c, cx - 60 * u, 600 * u, '12:30', '+0 min', this.ap('staring', 0.4, 0.8), 50);
    }
    this.rise(c, 'all yours.', cx, 780 * u, 44, this.ap('yours', 0.5), { italic: true, color: 'accent2', weight: 700 });
  }

}
