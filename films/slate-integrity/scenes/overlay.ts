// The engine's layer over the Blender plates (lib/plan.ts TEXT): a column of type to the left of the tablet whose lines
// arrive on the words they name, one label line above the tablet, small tags and 2 px boxes that ride tracked anchors of a
// plate (data/track/<plate>.json). Flat #1D1D1F / #6E6E73 Hanken Grotesk, nothing else: no shadow, glow or plate behind type.
// Params: items (plan.ts Item[]).
import { Scene2D, type Frame } from '@kit/scene2d';
import { Track } from '@engine/track';
import { F, font } from '@engine/type';
import { clamp, ease, lerp } from '@engine/util';
import { P, L } from '../lib/palette';
import type { Item, Line } from '../lib/plan';

const PAD = 14; // px a box stands off the objects it frames
const io = (x: number) => ease.inOutCubic(clamp(x));

export default class Overlay extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private tracks = new Map<string, Track>();

  override async init() {
    const plates = new Set((this.p<Item[]>('items', [])).flatMap((i) => (i.kind === 'box' ? [i.plate] : i.kind === 'tag' ? ['pen'] : [])));
    for (const p of plates) this.tracks.set(p, await Track.load(p));
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const t = f.t;
    for (const it of this.p<Item[]>('items', [])) {
      if (t < it.from || t >= it.to) continue;
      const a = clamp((t - it.from) / 0.25) * clamp((it.to - t) / 0.25);
      if (it.kind === 'column') this.column(c, t, it, a);
      else if (it.kind === 'label') this.label(c, it.text, a);
      else if (it.kind === 'tag') this.tag(c, t, it, a);
      else this.box(c, t, it);
    }
  }

  private column(c: CanvasRenderingContext2D, t: number, it: Extract<Item, { kind: 'column' }>, a: number) {
    const size = (l: Line) => l.size ?? it.size ?? 60, weight = (l: Line) => l.weight ?? it.weight ?? 600;
    // the whole group is measured up front, so lines arriving later do not move the ones already there
    let widest = 0;
    for (const l of it.lines) { c.font = font(F.display(weight(l)), size(l)); widest = Math.max(widest, c.measureText(l.text).width); }
    const k = Math.min(1, L.col.w / widest);
    const lh = (l: Line) => size(l) * k * 1.22;
    const total = it.lines.reduce((s, l) => s + lh(l), 0);
    let y = L.col.cy - total / 2;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    for (const l of it.lines) {
      const h = lh(l), base = y + h * 0.78;
      y += h;
      if (t < l.at) continue;
      const la = clamp((t - l.at) / 0.3);
      const struck = l.strike !== undefined && t >= l.strike;
      c.save();
      c.globalAlpha = a * la;
      c.font = font(F.display(weight(l)), size(l) * k);
      c.fillStyle = l.secondary || struck ? P.secondary : P.ink;
      c.fillText(l.text, L.col.x, base + (1 - io(la)) * 12);
      if (l.strike !== undefined && t >= l.strike) {
        const w = c.measureText(l.text).width * io((t - l.strike) / 0.2);
        c.strokeStyle = P.ink; c.lineWidth = Math.max(3, size(l) * k * 0.06);
        c.beginPath(); c.moveTo(L.col.x, base - size(l) * k * 0.3); c.lineTo(L.col.x + w, base - size(l) * k * 0.3); c.stroke();
      }
      c.restore();
    }
  }

  private label(c: CanvasRenderingContext2D, text: string, a: number) {
    c.save();
    c.globalAlpha = a;
    c.font = font(F.ui(600), 40);
    c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, L.W / 2, L.labelY);
    c.restore();
  }

  private tag(c: CanvasRenderingContext2D, t: number, it: Extract<Item, { kind: 'tag' }>, a: number) {
    const tr = this.tracks.get('pen');
    if (!tr) return;
    const p = tr.at(it.anchor, t);
    c.save();
    c.globalAlpha = a * p.visible;
    c.font = font(F.ui(600), 32);
    c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(it.text, p.x + (it.dx ?? 0), p.y + (it.dy ?? -34));
    c.restore();
  }

  private box(c: CanvasRenderingContext2D, t: number, it: Extract<Item, { kind: 'box' }>) {
    const tr = this.tracks.get(it.plate);
    if (!tr) return;
    const pts = it.anchors.map((n) => tr.at(n, t));
    const vis = Math.min(...pts.map((p) => p.visible));
    const x0 = Math.min(...pts.map((p) => p.x)) - PAD, x1 = Math.max(...pts.map((p) => p.x)) + PAD;
    const y0 = Math.min(...pts.map((p) => p.y)) - PAD, y1 = Math.max(...pts.map((p) => p.y)) + PAD;
    const w = x1 - x0, h = y1 - y0, r = 10, perim = 2 * (w + h) - (8 - 2 * Math.PI) * r;
    const draw = io((t - it.from) / 0.35), out = 1 - clamp((t - (it.to - 0.2)) / 0.2);
    c.save();
    c.globalAlpha = out * vis;
    c.strokeStyle = P.ink; c.lineWidth = 2; c.lineJoin = 'round';
    c.setLineDash([perim * draw, perim]);
    c.beginPath(); c.roundRect(x0, y0, w, h, r); c.stroke();
    c.setLineDash([]);
    if (it.text) {
      const ta = clamp((t - it.from - 0.2) / 0.25);
      c.globalAlpha = out * vis * ta;
      c.font = font(F.ui(600), 34);
      c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'bottom';
      const ly = y0 > 56 ? y0 - 12 : y1 + 46;
      c.fillText(it.text, lerp(x0, x0, 0) + 2, ly + (1 - ta) * 8 * (y0 > 56 ? 1 : -1));
    }
    c.restore();
  }
}
