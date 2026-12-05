// The film's drawn scenes: a calm light board in Slate's colours, one idea per shot, every element landing on a word of
// the voice. Flat line icons (a camera, pens, tablets, desks, earbuds, a phone, a ceiling fan, an answer script), pill
// chips and white cards with soft shadows; only the accents glow.
//
// Params:
//   kind      which board: 'title' | 'camera' | 'note' | 'chain' | 'hall' | 'timer' | 'penreport' | 'ceiling' | 'calm'
//             | 'script' | 'end'
//   at        { <name>: s } the moments the board's elements land, in shot time (film.ts resolves them from the voice)
//   phones    'hall' only: the phones beat (the hall's second shot) instead of the Bluetooth one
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
      case 'proctorChips': return this.proctorChips(c);
      case 'noteCard': return this.noteCard(c);
      case 'chainCard': return this.chainCard(c);
      case 'hallCards': return this.hallCards(c);
      case 'penPill': return this.penPill(c);
      case 'calmChips': return this.calmChips(c);
      case 'scriptChips': return this.scriptChips(c);
      case 'title': return this.title(c);
      case 'camera': return this.camera(c);
      case 'note': return this.note(c);
      case 'chain': return this.chain(c);
      case 'hall': return this.hall(c);
      case 'timer': return this.timer(c);
      case 'penreport': return this.penreport(c);
      case 'ceiling': return this.ceiling(c);
      case 'calm': return this.calm(c);
      case 'script': return this.script(c);
      case 'end': return this.end(c);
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

  private iconCamera(c: C, x: number, y: number, s: number, on: number) {
    const u = this.u * s / 100;
    c.save();
    c.translate(x, y);
    this.stroke(c, 'accent', 7 * s / 100);
    c.fillStyle = rgba('surface', 1);
    c.beginPath();
    c.roundRect(-90 * u, -60 * u, 180 * u, 120 * u, 26 * u);
    c.fill();
    c.stroke();
    c.beginPath();
    c.roundRect(-40 * u, -82 * u, 80 * u, 24 * u, 8 * u);
    c.stroke();
    c.fillStyle = rgba('accentDim', 1);
    c.beginPath();
    c.arc(0, 4 * u, 38 * u, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = on > 0 ? rgba('accent2', on) : rgba('accent', 0.25);
    c.beginPath();
    c.arc(0, 4 * u, 16 * u, 0, TAU);
    c.fill();
    c.fillStyle = rgba('accent2', on);
    c.beginPath();
    c.arc(62 * u, -36 * u, 8 * u, 0, TAU);
    c.fill();
    c.restore();
    this.halo(x, y + 4 * u, 90 * u, on);
  }

  private iconTablet(c: C, x: number, y: number, s: number, glowA = 0) {
    const u = this.u * s / 100;
    c.save();
    c.translate(x, y);
    c.fillStyle = '#15161c';
    c.beginPath();
    c.roundRect(-80 * u, -52 * u, 160 * u, 104 * u, 14 * u);
    c.fill();
    c.fillStyle = rgba('bg', 1);
    c.beginPath();
    c.roundRect(-70 * u, -42 * u, 140 * u, 84 * u, 6 * u);
    c.fill();
    c.strokeStyle = rgba('accent', 0.55);
    c.lineWidth = 4 * u;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(-52 * u, (-18 + i * 18) * u);
      c.lineTo((30 - i * 22) * u, (-18 + i * 18) * u);
      c.stroke();
    }
    c.restore();
    this.halo(x, y, 120 * u, glowA, 'accent');
  }

  private iconPen(c: C, x: number, y: number, s: number, ang = -0.6, crack = 0) {
    const u = this.u * s / 100;
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    const g = c.createLinearGradient(0, -12 * u, 0, 12 * u);
    g.addColorStop(0, '#fafafc');
    g.addColorStop(0.55, '#d9dbe3');
    g.addColorStop(1, '#a9acb8');
    c.fillStyle = g;
    c.strokeStyle = rgba('ruleStrong', 1);
    c.lineWidth = 2 * u;
    c.beginPath();
    c.moveTo(-110 * u, 0);
    c.lineTo(-80 * u, -12 * u);
    c.lineTo(100 * u, -12 * u);
    c.arc(100 * u, 0, 12 * u, -Math.PI / 2, Math.PI / 2);
    c.lineTo(-80 * u, 12 * u);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#272a35';
    c.beginPath();
    c.moveTo(-110 * u, 0);
    c.lineTo(-96 * u, -5 * u);
    c.lineTo(-96 * u, 5 * u);
    c.closePath();
    c.fill();
    c.fillStyle = rgba('accent', 1);
    c.fillRect(56 * u, -12 * u, 26 * u, 24 * u);
    if (crack > 0) {
      c.strokeStyle = rgba('fg', 0.85);
      c.lineWidth = 3 * u;
      c.lineCap = 'round';
      c.beginPath();
      const pts: [number, number][] = [[10, -13], [2, -4], [14, 2], [4, 13]];
      const n = Math.max(1, Math.round(pts.length * crack));
      pts.slice(0, n).forEach(([px, py], i) => (i ? c.lineTo(px * u, py * u) : c.moveTo(px * u, py * u)));
      c.stroke();
    }
    c.restore();
  }

  private iconSeat(c: C, x: number, y: number, s: number, label: string, glowA = 0) {
    const u = this.u * s / 100;
    c.save();
    c.translate(x, y);
    this.stroke(c, 'accent', 6 * s / 100);
    c.fillStyle = rgba('surface', 1);
    c.beginPath();
    c.roundRect(-85 * u, -40 * u, 170 * u, 56 * u, 10 * u);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-60 * u, 16 * u);
    c.lineTo(-60 * u, 60 * u);
    c.moveTo(60 * u, 16 * u);
    c.lineTo(60 * u, 60 * u);
    c.stroke();
    c.beginPath();
    c.arc(0, 98 * u, 40 * u, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    c.restore();
    this.text(c, label, x, y - 12 * u, 30 * s / 100, { color: 'accent', weight: 800 });
    this.halo(x, y, 150 * u, glowA);
  }

  private iconEarbuds(c: C, x: number, y: number, s: number) {
    const u = this.u * s / 100;
    c.save();
    c.translate(x, y);
    c.fillStyle = rgba('surface', 1);
    this.stroke(c, 'accent2', 5 * s / 100);
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.ellipse(sx * 22 * u, -12 * u, 16 * u, 18 * u, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.roundRect(sx * 22 * u - 6 * u, 0, 12 * u, 34 * u, 6 * u);
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  private iconPhone(c: C, x: number, y: number, s: number) {
    const u = this.u * s / 100;
    c.save();
    c.translate(x, y);
    c.fillStyle = '#15161c';
    c.beginPath();
    c.roundRect(-24 * u, -44 * u, 48 * u, 88 * u, 10 * u);
    c.fill();
    c.fillStyle = rgba('accent2Dim', 1);
    c.beginPath();
    c.roundRect(-19 * u, -36 * u, 38 * u, 70 * u, 5 * u);
    c.fill();
    c.restore();
  }

  private iconPerson(c: C, x: number, y: number, s: number, color = 'fgDim') {
    const u = this.u * s / 100;
    c.save();
    c.fillStyle = rgba(color, 1);
    c.beginPath();
    c.arc(x, y - 34 * u, 20 * u, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(x, y + 22 * u, 34 * u, 30 * u, 0, Math.PI, TAU);
    c.fill();
    c.restore();
  }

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
      this.text(c, 'Camera: 3 s in every 15', rx, 310 * u, 34, { alpha: k * (1 - always), weight: 700 });
      this.text(c, 'or always on: the exam office decides', rx, 310 * u, 30, { alpha: always, weight: 700, color: 'accentBright' });
    }
    const ok = this.ap('looking', 0.5);
    this.chip(c, 'No face', rx, 450 * u, this.ap('noface', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Two faces', rx, 550 * u, this.ap('two', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Head turned away', rx, 650 * u, this.ap('head', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Looking down to write', rx, 790 * u, ok, { mark: 'check', fill: 'accent', ink: 'bg', size: 38 });
    this.rise(c, 'encouraged, even', rx, 875 * u, 32, this.ap('encouraged', 0.5), { italic: true, color: 'accent2Bright', weight: 600 });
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
    this.text(c, 'with a snapshot, for them to look at', x + 160 * u, y + 112 * u, 30, { align: 'left', alpha: k, color: 'fgDim', weight: 500 });
  }

  private chainCard(c: C) {
    const u = this.u, ex = this.ap('exactly', 0.5, 0.4);
    if (ex <= 0) return;
    const w = 500 * u, h = 124 * u, x = 120 * u, y = 120 * u + (1 - ex) * 30 * u;
    this.card(c, x, y, w, h, 22, ex);
    this.text(c, 'Pen · Seat C-14', x + 34 * u, y + 46 * u, 36, { align: 'left', alpha: ex, weight: 800 });
    this.text(c, 'logged with the time', x + 34 * u, y + 90 * u, 28, { align: 'left', alpha: ex, weight: 500, color: 'fgDim' });
  }

  private hallCards(c: C) {
    const u = this.u, phones = this.p('phones', false);
    if (!phones) {
      const nk = this.ap('note', 0.55);
      if (nk <= 0) return;
      const w = 520 * u, h = 220 * u, x = 1330 * u + (1 - nk) * 60 * u, y = 120 * u;
      this.card(c, x, y, w, h, 24, nk);
      this.text(c, 'Earbuds near seat C4', x + 36 * u, y + 62 * u, 38, { align: 'left', alpha: nk, weight: 800 });
      this.text(c, 'for 1 min', x + 36 * u, y + 112 * u, 30, { align: 'left', alpha: nk, weight: 500, color: 'fgDim' });
      this.text(c, 'a pointer, not proof', x + 36 * u, y + 168 * u, 30, { align: 'left', alpha: this.ap('pointer', 0.5), weight: 700, italic: true, color: 'accent2Bright' });
      return;
    }
    const ck = this.ap('nobody', 0.5), one = this.ap('phonenear', 0.35);
    if (ck > 0) {
      const w = 500 * u, h = 110 * u, x = 1340 * u, y = 120 * u;
      this.card(c, x, y, w, h, 24, ck);
      this.text(c, 'Phones in the hall:', x + 36 * u, y + h / 2 + 2 * u, 36, { align: 'left', alpha: ck, weight: 700 });
      this.text(c, one > 0.5 ? '1' : '0', x + w - 50 * u, y + h / 2 + 2 * u, 50, { alpha: ck, weight: 800, color: one > 0.5 ? 'accent2Bright' : 'accentBright' });
    }
    this.chip(c, 'Invigilators too', 1590 * u, 300 * u, this.ap('invigilators', 0.5), { size: 30, mark: 'cross' });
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

  private title(c: C) {
    const u = this.u, cx = W / 2;
    this.rise(c, 'EXAM DAY, FROM OUR SIDE', cx, 300 * u, 30, this.ap('title', 0.7), { color: 'accent', weight: 700 });
    this.rise(c, 'Everything we do', cx, 410 * u, 104, this.ap('title', 0.8, 0.1), { weight: 800 });
    this.rise(c, 'so that nobody cheats.', cx, 530 * u, 104, this.ap('cheats', 0.6, -0.3), { weight: 800 });
    this.rise(c, 'Brace yourself.', cx, 650 * u, 40, this.ap('brace', 0.5), { color: 'fgDim', weight: 600 });
    const items = ['Face check', 'Camera', 'Locked tablet', 'Paired pens', 'Bluetooth', 'Time back'];
    const ws = items.map((s) => this.measure(c, s, 30, 700) + 64 * u);
    const gap = 18 * u, total = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    let x = cx - total / 2;
    items.forEach((s, i) => {
      this.chip(c, s, x + ws[i]! / 2, 760 * u, this.ap('lot', 0.35, -0.5 + i * 0.09), { size: 30 });
      x += ws[i]! + gap;
    });
  }

  private camera(c: C) {
    const u = this.u;
    const lx = 560 * u;
    // the cycle: 15 cells of one second, played five times faster than real time; the camera is on in the first three
    const cyc = this.since('three') >= 0 ? (this.since('three') * 5) % 15 : 0;
    const always = this.ap('stays', 0.6);
    const on = this.ap('three', 0.4) * (cyc < 3 ? 1 : 0) * (1 - always) + always;
    this.iconCamera(c, lx, 360 * u, 190, on * (0.75 + 0.25 * Math.sin(this.st * 6)));
    const k = this.ap('three', 0.5);
    if (k > 0) {
      const x0 = lx - 330 * u, cw = 40 * u, gap = 4 * u, y = 600 * u;
      for (let i = 0; i < 15; i++) {
        const lit = Math.max(i < 3 ? 1 : 0, always);
        const here = Math.floor(cyc) === i && always < 1;
        c.save();
        c.globalAlpha = k;
        c.fillStyle = lit ? rgba('accent2', 0.9) : rgba('rule', 1);
        c.beginPath();
        c.roundRect(x0 + i * (cw + gap), y - 18 * u, cw, 36 * u, 8 * u);
        c.fill();
        if (here) {
          c.strokeStyle = rgba('accent', 1);
          c.lineWidth = 3 * u;
          c.stroke();
        }
        c.restore();
      }
      this.text(c, '3 s in every 15', lx, 680 * u, 40, { alpha: k * (1 - always), weight: 700 });
      this.text(c, 'or always on: the exam office decides', lx, 680 * u, 34, { alpha: always, weight: 700, color: 'accent' });
    }
    const rx = 1360 * u;
    const ok = this.ap('looking', 0.5);
    this.chip(c, 'No face', rx, 300 * u, this.ap('noface', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Two faces', rx, 420 * u, this.ap('two', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Head turned away', rx, 540 * u, this.ap('head', 0.4), { mark: 'dot', dim: ok });
    this.chip(c, 'Looking down to write', rx, 690 * u, ok, { mark: 'check', fill: 'accent', ink: 'surface', size: 38 });
    this.rise(c, 'encouraged, even', rx, 780 * u, 32, this.ap('encouraged', 0.5), { italic: true, color: 'accent2', weight: 600 });
  }

  private note(c: C) {
    const u = this.u, cx = W / 2;
    this.rise(c, 'It never stops your exam.', cx, 300 * u, 84, this.ap('never', 0.6, -0.2), { weight: 800 });
    const k = this.ap('tells', 0.6);
    if (k > 0) {
      const w = 760 * u, h = 170 * u, x = cx - w / 2 + (1 - k) * 160 * u, y = 430 * u;
      this.card(c, x, y, w, h, 26, k);
      c.save();
      c.globalAlpha = k;
      // a bell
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
      this.text(c, 'A note to the invigilator', x + 160 * u, y + 62 * u, 42, { align: 'left', alpha: k, weight: 800 });
      this.text(c, 'with a snapshot, for them to look at', x + 160 * u, y + 118 * u, 32, { align: 'left', alpha: k, color: 'fgDim', weight: 500 });
    }
    const p = this.ap('politely', 0.45);
    if (p > 0) {
      c.save();
      c.translate(cx, 740 * u);
      const s = pop(p);
      c.scale(s, s);
      this.text(c, 'Politely.', 0, 0, 64, { italic: true, color: 'accent2', weight: 700, alpha: clamp(p * 2) });
      c.restore();
      this.halo(cx, 740 * u, 200 * u, 0.5 * p * (1 - clamp(this.since('politely') - 0.6)));
    }
  }

  private chain(c: C) {
    const u = this.u, y = 420 * u;
    const P = { x: 470 * u, y }, T = { x: 960 * u, y }, S = { x: 1450 * u, y: y - 10 * u };
    const link = (a: { x: number; y: number }, b: { x: number; y: number }, k: number, label: string) => {
      if (k <= 0) return;
      const x0 = a.x + 130 * u, x1 = b.x - 130 * u;
      c.save();
      this.stroke(c, 'accent', 5);
      c.setLineDash([2 * u, 14 * u]);
      c.beginPath();
      c.moveTo(x0, a.y);
      c.lineTo(lerp(x0, x1, k), a.y);
      c.stroke();
      c.restore();
      this.text(c, label, (x0 + x1) / 2, a.y + 46 * u, 28, { alpha: k, color: 'fgDim', weight: 600 });
      const g = this.glow;
      g.fillStyle = glowInk('accent', 0.7 * k);
      g.beginPath();
      g.arc(lerp(x0, x1, k), a.y, 7 * u, 0, TAU);
      g.fill();
    };
    // the pen: in, then cracked, then off into a pocket
    const pin = this.ap('every', 0.5);
    const crack = this.ap('accidentally', 0.4);
    const away = inOut((this.since('wanders') - 0.1) / 1.1);
    const jig = crack > 0 && crack < 1 ? Math.sin(this.st * 60) * 6 * u * (1 - crack) : 0;
    const px = P.x + jig - away * 40 * u, py = P.y + away * 330 * u;
    if (pin > 0) {
      c.save();
      c.globalAlpha = pin * (1 - clamp((this.since('wanders') - 0.9) / 0.4));
      this.iconPen(c, px, py, 110, -0.5 + away * 1.1, crack);
      c.restore();
    }
    this.rise(c, '“accidentally”', P.x, P.y - 120 * u, 34, crack * (1 - this.ap('wanders', 0.3)), { italic: true, color: 'accent2', weight: 600 });
    // a pocket for it to wander into
    const pk = this.ap('wanders', 0.4);
    if (pk > 0) {
      c.save();
      c.globalAlpha = pk;
      this.stroke(c, 'fgFaint', 5);
      c.fillStyle = rgba('bg2', 1);
      const qx = P.x - 40 * u, qy = P.y + 360 * u;
      c.beginPath();
      c.moveTo(qx - 110 * u, qy - 60 * u);
      c.lineTo(qx + 110 * u, qy - 60 * u);
      c.lineTo(qx + 90 * u, qy + 80 * u);
      c.quadraticCurveTo(qx, qy + 120 * u, qx - 90 * u, qy + 80 * u);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    if (this.ap('every', 0.5, 0.2) > 0) {
      c.save();
      c.globalAlpha = this.ap('every', 0.5, 0.2);
      this.iconTablet(c, T.x, T.y, 150, 0.4 * this.ap('exactly', 0.4) * (1 - this.ap('exactly', 0.6, 0.8)));
      c.restore();
    }
    const seatK = this.ap('seat', 0.5);
    if (seatK > 0) {
      c.save();
      c.globalAlpha = seatK;
      this.iconSeat(c, S.x, S.y, 130, 'Seat C-14', 0.8 * this.ap('exactly', 0.5));
      c.restore();
    }
    link(P, T, this.ap('paired', 0.7), 'paired');
    link(T, S, this.ap('seat', 0.7), 'signed in');
    // where it leads: the seat, with the time
    const ex = this.ap('exactly', 0.5);
    if (ex > 0) {
      const w = 470 * u, h = 120 * u, x = S.x - w / 2, yy = S.y + 170 * u;
      this.card(c, x, yy, w, h, 22, ex);
      this.text(c, 'Pen · Seat C-14', x + 34 * u, yy + 44 * u, 34, { align: 'left', alpha: ex, weight: 800 });
      this.text(c, 'logged with the time', x + 34 * u, yy + 88 * u, 28, { align: 'left', alpha: ex, weight: 500, color: 'fgDim' });
    }
  }

  private hall(c: C) {
    const u = this.u, phones = this.p('phones', false);
    const cols = 6, rows = 4, x0 = 240 * u, y0 = 230 * u, dx = 165 * u, dy = 150 * u;
    const seatXY = (i: number, j: number) => ({ x: x0 + i * dx + dx / 2, y: y0 + j * dy + dy / 2 });
    this.text(c, 'EXAM HALL', x0, y0 - 50 * u, 26, { align: 'left', color: 'fgFaint', weight: 700 });
    const listen = phones ? 1 : this.ap('listen', 0.5);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const p = seatXY(i, j);
        c.save();
        c.fillStyle = rgba('surface', 1);
        c.strokeStyle = rgba('ruleStrong', 1);
        c.lineWidth = 2 * u;
        c.beginPath();
        c.roundRect(p.x - 58 * u, p.y - 34 * u, 116 * u, 68 * u, 10 * u);
        c.fill();
        c.stroke();
        c.fillStyle = '#272a35';
        c.beginPath();
        c.roundRect(p.x - 30 * u, p.y - 18 * u, 60 * u, 38 * u, 5 * u);
        c.fill();
        c.restore();
        this.text(c, `${'ABCD'[j]}${i + 1}`, p.x - 44 * u, p.y - 22 * u, 15, { align: 'left', color: 'fgFaint', weight: 700 });
        // the tablets listening: rings going out, staggered
        if (listen > 0 && !phones) {
          const ph = ((this.since('listen') + (i * 0.37 + j * 0.61)) % 2.2) / 2.2;
          if (this.since('listen') >= 0) {
            c.save();
            c.globalAlpha = listen * 0.35 * (1 - ph);
            this.stroke(c, 'accent', 2.5);
            c.beginPath();
            c.arc(p.x, p.y, 20 * u + ph * 80 * u, 0, TAU);
            c.stroke();
            c.restore();
          }
        }
      }
    }
    if (!phones) {
      const e = seatXY(3, 2), eb = { x: e.x + 52 * u, y: e.y + 56 * u };
      const ek = this.ap('earbuds', 0.45);
      if (ek > 0) {
        c.save();
        c.translate(eb.x, eb.y);
        c.scale(pop(ek), pop(ek));
        this.iconEarbuds(c, 0, 0, 80);
        c.restore();
        // it stays: a ring fills round it
        const stay = clamp(this.since('stay') / 2.2);
        if (stay > 0) {
          c.save();
          this.stroke(c, 'accent2', 5);
          c.beginPath();
          c.arc(eb.x, eb.y, 46 * u, -Math.PI / 2, -Math.PI / 2 + TAU * stay);
          c.stroke();
          c.restore();
        }
        this.halo(e.x, e.y, 130 * u, this.ap('stay', 0.5) * (0.7 + 0.3 * Math.sin(this.st * 4)));
      }
      const nk = this.ap('note', 0.55);
      if (nk > 0) {
        const w = 520 * u, h = 220 * u, x = 1290 * u + (1 - nk) * 120 * u, y = 330 * u;
        this.card(c, x, y, w, h, 24, nk);
        this.text(c, 'Earbuds near seat C4', x + 36 * u, y + 62 * u, 38, { align: 'left', alpha: nk, weight: 800 });
        this.text(c, 'for 1 min', x + 36 * u, y + 112 * u, 30, { align: 'left', alpha: nk, weight: 500, color: 'fgDim' });
        this.text(c, 'a pointer, not proof', x + 36 * u, y + 168 * u, 30, { align: 'left', alpha: this.ap('pointer', 0.5), weight: 700, italic: true, color: 'accent2' });
      }
      return;
    }
    // phones: none in the hall, invigilators included; so one stands out
    const ck = this.ap('nobody', 0.5);
    const one = this.ap('phonenear', 0.35);
    if (ck > 0) {
      const w = 470 * u, h = 110 * u, x = 1300 * u, y = 250 * u;
      this.card(c, x, y, w, h, 24, ck);
      this.iconPhone(c, x + 60 * u, y + h / 2, 70);
      this.text(c, 'Phones in the hall:', x + 110 * u, y + h / 2 + 2 * u, 34, { align: 'left', alpha: ck, weight: 700 });
      this.text(c, one > 0.5 ? '1' : '0', x + w - 50 * u, y + h / 2 + 2 * u, 46, { alpha: ck, weight: 800, color: one > 0.5 ? 'accent2' : 'accent' });
    }
    const ik = this.ap('invigilators', 0.5);
    if (ik > 0) {
      for (const [k, lane] of [[0, 0], [1, 1]] as const) {
        const t = this.since('invigilators') + k * 1.7;
        const yy = y0 + (lane ? 2 : 0) * dy + dy;
        const xx = x0 + ((t * 0.18 + k * 0.4) % 1) * cols * dx;
        c.save();
        c.globalAlpha = ik;
        this.iconPerson(c, xx, yy, 70, 'accent');
        c.restore();
      }
      this.chip(c, 'Invigilators: no phones either', 1535 * u, 420 * u, ik, { size: 28, mark: 'cross' });
    }
    if (one > 0) {
      const p = seatXY(4, 1);
      c.save();
      c.translate(p.x + 70 * u, p.y + 40 * u);
      c.scale(pop(one), pop(one));
      this.iconPhone(c, 0, 0, 90);
      c.restore();
      this.halo(p.x + 70 * u, p.y + 40 * u, 190 * u, one * (0.75 + 0.25 * Math.sin(this.st * 5)));
      this.rise(c, 'rather stands out', 1535 * u, 560 * u, 40, this.ap('stands', 0.5), { italic: true, color: 'accent2', weight: 700 });
    }
  }

  private timer(c: C) {
    const u = this.u, cx = W / 2;
    const icons: [string, string][] = [['freezes', 'App freezes'], ['crashes', 'App crashes'], ['spare', 'Spare tablet']];
    icons.forEach(([k, label], i) => {
      const x = cx + (i - 1) * 380 * u, y = 270 * u, a = this.ap(k, 0.4);
      if (a <= 0) return;
      c.save();
      c.globalAlpha = a;
      c.translate(x, y);
      c.scale(pop(a), pop(a));
      this.iconTablet(c, 0, 0, 120);
      this.stroke(c, 'accent2', 6);
      c.beginPath();
      if (i === 0) for (let r = 0; r < 3; r++) {
        const ang = (r * Math.PI) / 3;
        c.moveTo(Math.cos(ang) * 30 * u, Math.sin(ang) * 30 * u);
        c.lineTo(-Math.cos(ang) * 30 * u, -Math.sin(ang) * 30 * u);
      }
      else if (i === 1) {
        c.moveTo(-22 * u, -22 * u); c.lineTo(22 * u, 22 * u); c.moveTo(22 * u, -22 * u); c.lineTo(-22 * u, 22 * u);
      } else {
        c.moveTo(-26 * u, 0); c.lineTo(26 * u, 0); c.moveTo(12 * u, -14 * u); c.lineTo(26 * u, 0); c.lineTo(12 * u, 14 * u);
      }
      c.stroke();
      c.restore();
      this.text(c, label, x, y + 100 * u, 30, { alpha: a, weight: 700, color: 'fgDim' });
    });
    const back = this.ap('back', 0.5);
    const mins = back > 0.3 ? '12:34' : '12:30';
    this.timerPill(c, cx - 70 * u, 540 * u, mins, '+4 min', back);
    this.halo(cx - 70 * u, 540 * u, 260 * u, 0.6 * back * (1 - clamp(this.since('back') - 0.8)));
    const bk = this.ap('automatically', 0.5);
    if (bk > 0) {
      const w = 900 * u, h = 140 * u, x = cx - w / 2, y = 660 * u + (1 - bk) * 30 * u;
      this.card(c, x, y, w, h, 24, bk, 'surface2');
      this.text(c, '4 minutes added for a technical problem', x + 40 * u, y + 52 * u, 36, { align: 'left', alpha: bk, weight: 800 });
      this.text(c, 'Your time has been given back. New end time 12:34.', x + 40 * u, y + 98 * u, 28, { align: 'left', alpha: bk, weight: 500, color: 'fgDim' });
    }
    this.chip(c, 'No forms', cx, 880 * u, this.ap('forms', 0.4), { mark: 'cross', strike: 0 });
  }

  private penreport(c: C) {
    const u = this.u, cx = W / 2;
    // the paper behind, then covered while the pen is out
    const pw = 760 * u, ph = 440 * u, px = cx - pw / 2, py = 190 * u;
    this.card(c, px, py, pw, ph, 18, 1);
    c.save();
    c.strokeStyle = rgba('rule', 1);
    c.lineWidth = 2 * u;
    for (let i = 1; i < 7; i++) {
      c.beginPath();
      c.moveTo(px + 40 * u, py + i * 60 * u);
      c.lineTo(px + pw - 40 * u, py + i * 60 * u);
      c.stroke();
    }
    c.strokeStyle = rgba('accent2', 0.9);
    c.lineWidth = 5 * u;
    c.beginPath();
    c.moveTo(px + 60 * u, py + 108 * u);
    for (let x = 0; x < 420; x += 12) c.lineTo(px + (60 + x) * u, py + (108 - 10 * Math.sin(x * 0.11) - (x % 36 < 12 ? 8 : 0)) * u);
    c.stroke();
    c.restore();
    const cover = this.ap('pauses', 0.5);
    if (cover > 0) {
      c.save();
      c.globalAlpha = cover * 0.92;
      c.fillStyle = rgba('bg2', 1);
      c.beginPath();
      c.roundRect(px, py, pw, ph, 18 * u);
      c.fill();
      c.globalAlpha = cover;
      c.fillStyle = rgba('accent', 1);
      c.fillRect(cx - 34 * u, py + ph / 2 - 60 * u, 22 * u, 80 * u);
      c.fillRect(cx + 12 * u, py + ph / 2 - 60 * u, 22 * u, 80 * u);
      c.restore();
      this.text(c, 'Paused', cx, py + ph / 2 + 70 * u, 36, { alpha: cover, color: 'accent', weight: 800 });
    }
    const bk = this.ap('pen', 0.5);
    const tap = this.since('tap');
    const bx = cx, by = 730 * u;
    this.chip(c, 'My pen isn’t working', bx, by, bk, { size: 40, fill: 'accent', ink: 'surface' });
    if (tap >= 0 && tap < 0.7) {
      c.save();
      c.globalAlpha = 0.4 * (1 - tap / 0.7);
      c.fillStyle = rgba('accent2', 1);
      c.beginPath();
      c.arc(bx + 150 * u, by, 20 * u + 90 * u * outC(tap / 0.7), 0, TAU);
      c.fill();
      c.restore();
    }
    // a pen comes in to tap it, then leaves
    const pin = inOut((tap + 0.8) / 0.7) * (1 - inOut((tap - 0.5) / 0.6));
    if (pin > 0) {
      c.save();
      c.globalAlpha = pin;
      this.iconPen(c, bx + 150 * u + 110 * u * Math.cos(0.7) + (1 - pin) * 120 * u, by + 110 * u * Math.sin(0.7) + (1 - pin) * 80 * u, 100, 0.7);
      c.restore();
    }
    const back = this.ap('comes', 0.5);
    if (back > 0) this.chip(c, '+ that time, back', cx + 560 * u, 420 * u, back, { size: 34, fill: 'accent2', ink: 'surface' });
  }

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

  private calm(c: C) {
    const u = this.u, cx = W / 2;
    this.rise(c, 'Why all this?', cx, 290 * u, 44, this.ap('why', 0.6), { color: 'fgDim', weight: 600 });
    this.rise(c, 'So your marks mean something.', cx, 420 * u, 88, this.ap('marks', 0.7, -0.15), { weight: 800 });
    const words: [string, string][] = [['same', 'Same exam.'], ['rules', 'Same rules.'], ['everyone', 'For everyone.']];
    words.forEach(([k, s], i) => this.chip(c, s, cx + (i - 1) * 400 * u, 600 * u, this.ap(k, 0.45), { size: 40, fill: i === 2 ? 'accent' : 'surface', ink: i === 2 ? 'surface' : 'fg' }));
  }

  private script(c: C) {
    const u = this.u;
    const w = 560 * u, h = 660 * u, x = 330 * u, y = 150 * u;
    this.card(c, x, y, w, h, 16, 1);
    // the header: a name and a roll number that the marker never sees
    const anon = this.ap('booklet', 0.6);
    c.save();
    c.fillStyle = rgba('rule', 1);
    c.fillRect(x + 40 * u, y + 120 * u, w - 80 * u, 2 * u);
    for (let i = 0; i < 9; i++) c.fillRect(x + 40 * u, y + (190 + i * 52) * u, (w - 80) * u * (i % 3 === 2 ? 0.6 : 0.9), 3 * u);
    c.restore();
    this.text(c, 'Name', x + 40 * u, y + 52 * u, 22, { align: 'left', color: 'fgFaint', weight: 600 });
    this.text(c, 'Roll no.', x + 40 * u, y + 92 * u, 22, { align: 'left', color: 'fgFaint', weight: 600 });
    c.save();
    c.fillStyle = anon > 0 ? rgba('fg', 1) : rgba('fgDim', 1);
    c.globalAlpha = 0.85;
    c.beginPath();
    c.roundRect(x + 150 * u, y + 38 * u, 300 * u * (1 - 0.0 * anon), 28 * u, 6 * u);
    c.roundRect(x + 150 * u, y + 78 * u, 190 * u, 28 * u, 6 * u);
    c.fill();
    c.restore();
    // scribbled answers
    c.save();
    c.strokeStyle = rgba('accent2', 0.85);
    c.lineWidth = 4 * u;
    for (let r = 0; r < 4; r++) {
      c.beginPath();
      const yy = y + (178 + r * 104) * u;
      c.moveTo(x + 50 * u, yy);
      for (let xx = 0; xx < 400 - r * 60; xx += 10) c.lineTo(x + (50 + xx) * u, yy - (8 * Math.sin(xx * 0.13 + r) + (xx % 30 < 10 ? 6 : 0)) * u);
      c.stroke();
    }
    c.restore();
    if (anon > 0) {
      const s = pop(anon);
      c.save();
      c.translate(x + w / 2, y + 72 * u);
      c.rotate(-0.06);
      c.scale(s, s);
      c.fillStyle = rgba('accent', 1);
      c.beginPath();
      c.roundRect(-190 * u, -44 * u, 380 * u, 88 * u, 14 * u);
      c.fill();
      c.restore();
      c.save();
      c.translate(x + w / 2, y + 72 * u);
      c.rotate(-0.06);
      c.scale(s, s);
      this.text(c, 'Booklet 12', 0, 2 * u, 48, { color: 'surface', weight: 800, alpha: clamp(anon * 2) });
      c.restore();
    }
    // the marker: a person, ticking
    const pk = this.ap('person', 0.5);
    if (pk > 0) {
      c.save();
      c.globalAlpha = pk;
      this.iconPerson(c, x + w + 120 * u, y + 300 * u, 120, 'accent');
      c.restore();
      const tick = this.ap('person', 0.4, 0.6);
      if (tick > 0) this.mark(c, 'check', x + w - 70 * u, y + 300 * u, 36 * u * pop(tick), 'accent');
    }
    const rx = 1480 * u;
    this.chip(c, 'No favourites.', rx, 360 * u, this.ap('favourites', 0.45), { size: 40 });
    this.chip(c, 'No grudges.', rx, 480 * u, this.ap('grudges', 0.45), { size: 40 });
    this.chip(c, 'Just your answers.', rx, 620 * u, this.ap('answers', 0.45), { size: 44, fill: 'accent', ink: 'surface' });
  }

  private end(c: C) {
    const u = this.u, cx = W / 2;
    this.rise(c, 'So…', cx, 380 * u, 64, this.ap('so', 0.6), { color: 'fgDim', weight: 600 });
    this.rise(c, 'just write the exam.', cx, 490 * u, 112, this.ap('just', 0.6, -0.1), { weight: 800 });
    // the Slate mark: the word, and a pen stroke under it that glows
    const mk = this.ap('mark', 0.9);
    if (mk > 0) {
      this.rise(c, 'Slate', cx, 700 * u, 84, mk, { weight: 800, color: 'accent' });
      const sw = this.measure(c, 'Slate', 84, 800);
      const k = outC((this.since('mark') - 0.3) / 0.8);
      if (k > 0) {
        c.save();
        this.stroke(c, 'accent2', 7);
        c.beginPath();
        const x0 = cx - sw / 2, x1 = cx + sw / 2;
        for (let i = 0; i <= 40 * k; i++) {
          const t = i / 40, xx = lerp(x0, x1, t), yy = 760 * u + Math.sin(t * Math.PI * 1.4) * 8 * u;
          i ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
        }
        c.stroke();
        c.restore();
        const g = this.glow;
        g.strokeStyle = glowInk('accent2', 0.6 * k);
        g.lineWidth = 9 * u;
        g.lineCap = 'round';
        g.beginPath();
        for (let i = 0; i <= 40 * k; i++) {
          const t = i / 40, xx = lerp(cx - sw / 2, cx + sw / 2, t), yy = 760 * u + Math.sin(t * Math.PI * 1.4) * 8 * u;
          i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
        }
        g.stroke();
      }
    }
  }
}
