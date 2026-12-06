// What the engine lays over a Blender plate of the tablet film: the opening title, the labels on the tracked highlight
// boxes (each a 1 px leader from the box's corner anchors), and the end card's list. Params: kind 'open' | 'screen' |
// 'end', n, title, recap, at, next (open / end); hl [{i, from, to}] (the i-th highlight of data/overlays.json) and
// labels [{text, from, to}] in film seconds (screen). The captions are their own overlay (captions.ts).
import { Scene2D, type Frame } from '@kit/scene2d';
import { Track } from '@engine/track';
import { F, font } from '@engine/type';
import { clamp } from '@engine/util';
import { P, L } from '../lib/palette';

const ui = (w: number, px: number) => font(F.ui(w), px);
const fade = (t: number, from: number, dur = 0.25) => clamp((t - from) / dur);

export default class PlateOverlay extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private track: Track | null = null;

  override async init() {
    if (this.p('kind', 'screen') === 'screen') this.track = await Track.load(this.p('plate', 'screen'));
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const kind = this.p<string>('kind', 'screen'), lt = f.lt, m = L.margin;
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (kind === 'open') {
      const a = fade(lt, 1.1, 0.5);
      c.globalAlpha = a;
      c.font = ui(700, 40); c.fillStyle = P.ink; c.fillText('Slate', m, 120);
      c.font = ui(500, 28); c.fillStyle = P.secondary; c.fillText(`Student guide ${this.need<number>('n')} of 8`, m, 948);
      c.font = ui(600, 88); c.fillStyle = P.ink; c.fillText(this.need<string>('title'), m, 1046);
      c.globalAlpha = 1;
      return;
    }
    if (kind === 'end') {
      // the plate drifts onto the front view; then the list comes up on the ground
      const g = fade(lt, 0.9, 0.4);
      if (g <= 0) return;
      c.globalAlpha = g; c.fillStyle = P.canvas; c.fillRect(0, 0, L.W, L.H);
      const recap = this.p<string[]>('recap', []), at = this.p<number[]>('at', []);
      const next = this.p<{ n: number; title: string } | null>('next', null);
      c.font = ui(700, 40); c.fillStyle = P.ink; c.fillText('Slate', m, 120);
      c.font = ui(500, 28); c.fillStyle = P.secondary; c.fillText('Remember', m, 280);
      recap.forEach((line, i) => {
        c.globalAlpha = fade(lt, at[i] ?? 1.3 + i * 0.6);
        c.fillStyle = P.ink; c.fillRect(m, 352 + i * 100 - 22, 10, 10);
        c.font = ui(600, 52); c.fillText(line, m + 36, 352 + i * 100);
      });
      c.globalAlpha = fade(lt, (at.at(-1) ?? 3) + 0.6);
      c.font = ui(500, 28); c.fillStyle = P.secondary; c.fillText(next ? 'Up next' : 'That is the whole guide', m, L.H - 190);
      c.font = ui(600, 44); c.fillStyle = P.ink; c.fillText(next ? `${next.n}  ${next.title}` : 'Good luck in your exam.', m, L.H - 130);
      c.globalAlpha = 1;
      return;
    }
    // the labels of the screen shot, on the tracked highlight corners
    const hl = this.p<{ i: number; from: number; to: number }[]>('hl', []), labels = this.p<{ text: string; from: number; to: number }[]>('labels', []);
    const lab = labels.find((l) => f.t >= l.from && f.t < l.to);
    if (!lab || !this.track) return;
    const h = hl.find((x) => lab.from < x.to && lab.to > x.from && f.t >= x.from && f.t < x.to) ?? hl.find((x) => f.t >= x.from && f.t < x.to);
    if (!h) return;
    const tl = this.track.at(`hl${h.i}_tl`, f.t), br = this.track.at(`hl${h.i}_br`, f.t);
    if (tl.visible < 0.5 || br.visible < 0.5) return;
    const a = fade(f.t, lab.from, 0.2) * (1 - fade(f.t, lab.to - 0.15, 0.15));
    c.save();
    c.globalAlpha = a;
    c.font = ui(500, 32); c.fillStyle = P.ink; c.textBaseline = 'middle';
    const w = c.measureText(lab.text).width, cy = (tl.y + br.y) / 2, cx = (tl.x + br.x) / 2;
    const right = cx < L.W * 0.62 && br.x + 36 + 16 + w < L.W - 24;
    const x = right ? br.x + 52 : tl.x - 52 - w;
    c.textAlign = 'left';
    const ly = clamp(cy, 60, L.H - 140);
    // a ground-coloured plate behind the text, so it reads over the screen when the camera is in close
    c.globalAlpha = a * 0.94; c.fillStyle = P.canvas;
    c.beginPath(); c.roundRect(x - 14, ly - 28, w + 28, 56, 12); c.fill();
    c.globalAlpha = a; c.fillStyle = P.ink;
    c.fillText(lab.text, x, ly);
    c.strokeStyle = P.ink; c.lineWidth = 1;
    c.beginPath(); c.moveTo(right ? br.x : tl.x, clamp(cy, 60, L.H - 140)); c.lineTo(right ? x - 14 : x + w + 14, clamp(cy, 60, L.H - 140)); c.stroke();
    c.restore();
  }
}
