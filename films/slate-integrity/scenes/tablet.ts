// The exam tablet, flat on to the viewer, showing one of the app's screenshots, with what the narration points at:
// highlight rings, callout labels, a pen that taps and writes, handwriting appearing under it, a resting palm. The
// kit's Device draws a browser window or a phone; the student's tablet is a landscape 16:10 slate with a slim bezel
// and a front camera, so this film draws its own on the media kit's Framed (the screenshot, its shadow and entry).
//
// Positions on the screen are the screenshot's pixels (2560 x 1600, x right, y down). A scene of the narration is
// several shots (one per screenshot) cross-faded into each other; they share the scene's rings, labels, pen path and
// view, timed from the scene's start, so `offset` (the shot's start in the scene, s) keeps them continuous across cuts.
//
// Params (and Framed's src, shadow, entry 'none'):
//   offset 0          the shot's start within its scene (s); every time below is scene time
//   view              { at: [x, y], zoom } (zoom 1: the whole tablet), or from/to keys over [0, viewDur] s of the scene
//   rings             [{ at: [x, y], r } | { at, w, h }, from, to]: rounded highlight rings that breathe gently
//   labels            [{ at: [x, y], text, from, to, below }]: pill callouts on a short stem
//   pen               [[t, x, y, down] | [t, 'rest']]: up it hovers, down it touches (one down: a tap; two: a stroke)
//   ink               { text, at: [x, y], size, from, to }: handwriting revealed under the pen
//   palm              { at: [x, y], from }: a soft contact mark where the palm rests
//   chips             [{ text, at: [fx, fy] (fractions of the frame), from, to, strike, accent }]: pills beside the
//                     tablet (this film's); `strike` (s) draws a line through the text, `accent` fills the pill
import { type Frame } from '@kit/scene2d';
import { Framed, roundRect } from '@kit/media/frame';
import { W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { F, font } from '@engine/type';
import { clamp, ease, lerp } from '@engine/util';

type XY = [number, number];
interface View { at: XY; zoom: number }
interface Ring { at: XY; r?: number; w?: number; h?: number; from?: number; to?: number }
interface Label { at: XY; text: string; from?: number; to?: number; below?: boolean }
type PenKey = [number, number, number, boolean] | [number, 'rest'];
interface Ink { text: string; at: XY; size: number; from: number; to: number }

const SHOT_W = 2560, SHOT_H = 1600;
/** The tablet on the frame at zoom 1: its screen's width (fraction of W) and centre. */
const SCREEN_W = 0.7, CX = 0.5, CY = 0.43;
const HOVER = 46; // shot px the pen hovers above the glass (its shadow's offset)
const TOUCH = 0.28; // s to come down onto the glass, or lift off it

const smooth = (x: number) => ease.inOutCubic(clamp(x));
/** 0..1: on between from and to, faded over `fade` s at each end. */
const shown = (t: number, from = 0, to = 1e9, fade = 0.3) => clamp((t - from) / fade) * clamp((to - t) / fade);

export default class Tablet extends Framed {
  protected override defaults: Record<string, unknown> = { entry: 'none', shadow: 0.55, float: 0 };

  /** The screen's box on the frame at zoom 1 (logical px). */
  private screen() {
    const w = SCREEN_W * W, h = (w * SHOT_H) / SHOT_W;
    return { x: CX * W - w / 2, y: CY * H - h / 2, w, h };
  }

  private view(st: number): View {
    const v = this.k<View & { from?: View; to?: View; viewDur?: number }>('view', { at: [1280, 800], zoom: 1 });
    if (!v.from || !v.to) return v;
    const k = smooth(st / (v.viewDur ?? 1.2));
    return { at: [lerp(v.from.at[0], v.to.at[0], k), lerp(v.from.at[1], v.to.at[1], k)], zoom: lerp(v.from.zoom, v.to.zoom, k) };
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    if (!this.media) return;
    const st = this.k('offset', 0) + f.lt; // scene time
    const S = this.screen();
    const sc = S.w / SHOT_W; // frame px per shot px at zoom 1
    const v = this.view(st);
    // The view: the focus point drawn to the screen's centre, zoomed about it.
    const fx = S.x + v.at[0] * sc, fy = S.y + v.at[1] * sc;
    const z = v.zoom;
    const tx = (x: number) => CX * W + (S.x + x * sc - fx) * z;
    const ty = (y: number) => CY * H + (S.y + y * sc - fy) * z;
    c.save();
    c.translate(CX * W - fx * z, CY * H - fy * z);
    c.scale(z, z);
    // The tablet: a slim dark bezel round the screen, a hairline catching the light, the front camera.
    const bez = 0.022 * S.w, R = 0.03 * S.w;
    const body = { x: S.x - bez, y: S.y - bez, w: S.w + 2 * bez, h: S.h + 2 * bez };
    this.drawPicture(c, body, () => ({ sx: 0, sy: 0, sw: 0, sh: 0 }), f.t, { radius: R, shadow: this.k('shadow', 0.55), fill: '#15161c' });
    c.strokeStyle = rgba('#5b5f6e', 1);
    c.lineWidth = 1.5 / z;
    roundRect(c, body.x + 0.75, body.y + 0.75, body.w - 1.5, body.h - 1.5, R);
    c.stroke();
    c.fillStyle = rgba('#2a2d3a', 1);
    c.beginPath();
    c.arc(S.x + S.w / 2, S.y - bez / 2, 0.18 * bez, 0, Math.PI * 2);
    c.fill();
    this.drawPicture(c, S, (mw, mh) => ({ sx: 0, sy: 0, sw: mw, sh: mh }), f.t, { radius: R - bez, shadow: 0, fill: 'bg' });
    // On the glass, in shot px.
    c.save();
    roundRect(c, S.x, S.y, S.w, S.h, R - bez);
    c.clip();
    c.translate(S.x, S.y);
    c.scale(sc, sc);
    this.drawPalm(c, st);
    this.drawInk(c, st);
    this.drawRings(c, st);
    this.drawTaps(c, st);
    c.restore();
    this.drawPen(c, st, S, sc);
    c.restore();
    this.drawLabels(c, st, tx, ty);
    this.drawChips(c, st);
  }

  /** Pills beside the tablet, in frame fractions: they pop in, and a strike draws through them. */
  private drawChips(c: CanvasRenderingContext2D, st: number) {
    const u = this.u;
    for (const ch of this.k<{ text: string; at: XY; from?: number; to?: number; strike?: number; accent?: boolean }[]>('chips', [])) {
      const a = shown(st, ch.from, ch.to);
      if (a <= 0) continue;
      const size = 38 * u, padX = 28 * u, h = size * 2;
      c.save();
      c.font = font(F.ui(700), size);
      const tw = c.measureText(ch.text).width, w = tw + 2 * padX;
      const x = ch.at[0] * W, y = ch.at[1] * H;
      const k = ease.outCubic(clamp((st - (ch.from ?? 0)) / 0.35));
      const s = 0.85 + 0.15 * k;
      c.globalAlpha = a;
      c.translate(x, y);
      c.scale(s, s);
      c.shadowColor = 'rgba(18,21,41,0.12)';
      c.shadowBlur = 24 * u;
      c.shadowOffsetY = 8 * u;
      c.fillStyle = ch.accent ? rgba('accent', 1) : '#ffffff';
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, h / 2);
      c.fill();
      c.shadowColor = 'transparent';
      c.fillStyle = ch.accent ? '#ffffff' : rgba('fg', 1);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(ch.text, 0, 1 * u);
      if (ch.strike !== undefined && st > ch.strike) {
        const p = ease.outCubic(clamp((st - ch.strike) / 0.3));
        c.strokeStyle = rgba('accent2', 1);
        c.lineWidth = 5 * u;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-tw / 2 - 8 * u, 0);
        c.lineTo(-tw / 2 - 8 * u + (tw + 16 * u) * p, 0);
        c.stroke();
      }
      c.restore();
    }
  }

  private drawRings(c: CanvasRenderingContext2D, st: number) {
    for (const r of this.k<Ring[]>('rings', [])) {
      const a = shown(st, r.from, r.to);
      if (a <= 0) continue;
      const pulse = 1 + 0.04 * Math.sin((st - (r.from ?? 0)) * 3.2);
      c.save();
      c.globalAlpha = a;
      c.strokeStyle = rgba('accent', 1);
      c.lineWidth = 14;
      c.beginPath();
      if (r.w && r.h) c.roundRect(r.at[0] - (r.w * pulse) / 2, r.at[1] - (r.h * pulse) / 2, r.w * pulse, r.h * pulse, 26);
      else c.arc(r.at[0], r.at[1], (r.r ?? 80) * pulse, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = a * 0.18;
      c.lineWidth = 44;
      c.stroke();
      c.restore();
    }
  }

  private penKeys(): PenKey[] {
    return this.k<PenKey[]>('pen', []);
  }

  /** Ripples where the pen touches down. */
  private drawTaps(c: CanvasRenderingContext2D, st: number) {
    const keys = this.penKeys();
    keys.forEach((k, i) => {
      if (k[1] === 'rest' || !k[3]) return;
      const prev = keys[i - 1];
      if (prev && prev[1] !== 'rest' && prev[3]) return; // a stroke's continuation
      const p = (st - k[0]) / 0.6;
      if (p < 0 || p > 1) return;
      c.save();
      c.globalAlpha = 0.45 * (1 - p);
      c.fillStyle = rgba('accent', 1);
      c.beginPath();
      c.arc(k[1] as number, k[2] as number, 22 + 70 * ease.outCubic(p), 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
  }

  private drawPalm(c: CanvasRenderingContext2D, st: number) {
    const palm = this.k<{ at: XY; from: number } | null>('palm', null);
    if (!palm) return;
    const a = shown(st, palm.from, 1e9, 0.5);
    if (a <= 0) return;
    const g = c.createRadialGradient(palm.at[0], palm.at[1], 40, palm.at[0], palm.at[1], 280);
    g.addColorStop(0, `rgba(122,106,90,${0.36 * a})`);
    g.addColorStop(1, 'rgba(122,106,90,0)');
    c.save();
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(palm.at[0], palm.at[1], 280, 180, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private inkWidth(c: CanvasRenderingContext2D, ink: Ink) {
    c.save();
    c.font = font(F.ui(500), ink.size);
    const w = c.measureText(ink.text).width;
    c.restore();
    return w;
  }

  /** The handwriting: the line revealed left to right as the pen moves along it, slanted like a hand's. */
  private drawInk(c: CanvasRenderingContext2D, st: number) {
    const ink = this.k<Ink | null>('ink', null);
    if (!ink || st < ink.from) return;
    const k = clamp((st - ink.from) / (ink.to - ink.from));
    const w = this.inkWidth(c, ink);
    c.save();
    c.beginPath();
    c.rect(ink.at[0] - 30, ink.at[1] - ink.size * 1.4, 30 + w * k, ink.size * 2);
    c.clip();
    c.translate(ink.at[0], ink.at[1]);
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.font = font(F.ui(500), ink.size);
    c.fillStyle = rgba('accent2', 1);
    c.fillText(ink.text, 0, 0);
    c.restore();
  }

  /** Where the pen's tip is (shot px), how high above the glass, and how far it is put away (1: off to the side). */
  private penAt(c: CanvasRenderingContext2D, st: number): { x: number; y: number; h: number; away: number } {
    const ink = this.k<Ink | null>('ink', null);
    if (ink && st >= ink.from && st <= ink.to) {
      const w = this.inkWidth(c, ink);
      const k = (st - ink.from) / (ink.to - ink.from);
      return { x: ink.at[0] + w * k, y: ink.at[1] - ink.size * (0.3 + 0.16 * Math.sin(st * 36)), h: 0, away: 0 };
    }
    const keys = this.penKeys();
    const AWAY = { x: SHOT_W + 500, y: SHOT_H + 300 };
    if (!keys.length) return { ...AWAY, h: HOVER, away: 1 };
    const i = keys.findLastIndex((k) => k[0] <= st);
    const a = keys[Math.max(0, i)]!, b = i >= 0 ? keys[i + 1] : undefined;
    const pos = (k: PenKey) => (k[1] === 'rest' ? AWAY : { x: k[1], y: k[2] as number });
    if (i < 0 || !b) {
      const p = pos(a);
      const lifting = i >= 0 && a[1] !== 'rest' && a[3] ? clamp((st - a[0] - TOUCH * 0.4) / TOUCH) : 1;
      return { ...p, h: a[1] === 'rest' ? HOVER : HOVER * smooth(lifting), away: a[1] === 'rest' ? 1 : 0 };
    }
    const span = b[0] - a[0];
    const pa = pos(a), pb = pos(b);
    if (a[1] === 'rest' || b[1] === 'rest') {
      const e = smooth((st - a[0]) / span);
      return { x: lerp(pa.x, pb.x, e), y: lerp(pa.y, pb.y, e), h: HOVER, away: a[1] === 'rest' ? 1 - e : e };
    }
    if (a[3] && b[3]) {
      const e = (st - a[0]) / span;
      return { x: lerp(pa.x, pb.x, e), y: lerp(pa.y, pb.y, e), h: 0, away: 0 };
    }
    const lift = a[3] ? TOUCH : 0, land = b[3] ? TOUCH : 0;
    const e = smooth((st - a[0] - lift) / Math.max(0.01, span - lift - land));
    const up = a[3] ? smooth((st - a[0] - TOUCH * 0.4) / TOUCH) : 1;
    const down = b[3] ? smooth((b[0] - st) / TOUCH) : 1;
    return { x: lerp(pa.x, pb.x, e), y: lerp(pa.y, pb.y, e), h: HOVER * Math.min(up, down), away: 0 };
  }

  /** A slim stylus held from the lower right, its soft shadow on the glass (further off the higher it hovers). */
  private drawPen(c: CanvasRenderingContext2D, st: number, S: { x: number; y: number }, sc: number) {
    const p = this.penAt(c, st);
    if (p.away >= 0.999) return;
    const x = S.x + p.x * sc, y = S.y + p.y * sc - p.h * sc;
    const len = 1250 * sc, r = 26 * sc, ang = -2.25; // the barrel runs from the tip down and to the right
    const dx = Math.cos(ang + Math.PI) * len, dy = -Math.sin(ang + Math.PI) * len;
    c.save();
    c.globalAlpha = 1 - p.away;
    // shadow
    c.save();
    c.translate(S.x + p.x * sc + p.h * sc * 0.9, S.y + p.y * sc + p.h * sc * 0.5);
    c.rotate(Math.atan2(dy, dx));
    c.fillStyle = `rgba(20,20,30,${0.16 + 0.1 * (1 - p.h / HOVER)})`;
    c.filter = `blur(${(4 + 10 * (p.h / HOVER)) * sc * 4}px)`;
    c.beginPath();
    c.roundRect(0, -r, len, 2 * r, r);
    c.fill();
    c.restore();
    // barrel
    c.translate(x, y);
    c.rotate(Math.atan2(dy, dx));
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#fafafc');
    g.addColorStop(0.55, '#d9dbe3');
    g.addColorStop(1, '#a9acb8');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(110 * sc, -r);
    c.lineTo(len - r, -r);
    c.arc(len - r, 0, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(110 * sc, r);
    c.closePath();
    c.fill();
    // the tip and the end cap in the brand colour
    c.fillStyle = '#272a35';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(34 * sc, -8 * sc);
    c.lineTo(34 * sc, 8 * sc);
    c.closePath();
    c.fill();
    c.fillStyle = rgba('accent', 1);
    c.fillRect(len - 150 * sc, -r, 90 * sc, 2 * r);
    c.restore();
  }

  /** Callouts: a pill of large type on a short stem, over (or under) the point it names, kept inside the frame. */
  private drawLabels(c: CanvasRenderingContext2D, st: number, tx: (x: number) => number, ty: (y: number) => number) {
    const u = this.u;
    for (const l of this.k<Label[]>('labels', [])) {
      const a = shown(st, l.from, l.to);
      if (a <= 0) continue;
      const size = 34 * u, padX = 18 * u, padY = 11 * u, stem = 34 * u;
      c.save();
      c.globalAlpha = a;
      c.font = font(F.ui(600), size);
      const w = c.measureText(l.text).width + 2 * padX, h = size + 2 * padY;
      const px = tx(l.at[0]), py = ty(l.at[1]);
      const cx = clamp(px, w / 2 + 16 * u, W - w / 2 - 16 * u);
      const rise = (1 - a) * 8 * u;
      const top = l.below ? py + stem + rise : py - stem - h - rise;
      c.fillStyle = rgba('accent', 1);
      c.fillRect(px - 1.5 * u, l.below ? py : py - stem, 3 * u, stem);
      c.beginPath();
      c.roundRect(cx - w / 2, top, w, h, 12 * u);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(l.text, cx, top + h / 2 + 1 * u);
      c.restore();
    }
  }
}
