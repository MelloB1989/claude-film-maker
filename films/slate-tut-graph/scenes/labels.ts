// Labels over the Blender plate: each label sits on its highlight box, anchored to the tracked corners the rig writes
// (data/track/screen.json: hl<i>_tl and hl<i>_br, i = the i-th highlight of data/overlays.json). Hanken 500, 32 px, #1D1D1F,
// above the box (below when it is near the top). Params: none (reads data/overlays.json and the track).
import { Scene2D, type Frame } from '@kit/scene2d';
import { Track } from '@engine/track';
import { filmUrl } from '@engine/config';
import { W, H } from '@engine/gl';
import { clamp } from '@engine/util';
import { PAL, ui } from '../lib/pal';

interface Item { kind: 'highlight' | 'label'; from: number; to: number; text?: string }

export default class Labels extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private track: Track | null = null;
  private labels: { text: string; from: number; to: number; hl: number }[] = [];

  override async init() {
    const items = ((await (await fetch(filmUrl('data/overlays.json'))).json()) as { highlights_and_labels: Item[] }).highlights_and_labels;
    let hl = -1;
    for (const it of items) {
      if (it.kind === 'highlight') hl++;
      else if (it.text && hl >= 0) this.labels.push({ text: it.text, from: it.from, to: it.to, hl });
    }
    try { this.track = await Track.load('screen'); } catch { this.track = null; } // not rendered yet: no labels
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const l = this.labels.find((q) => f.t >= q.from && f.t < q.to);
    if (!l || !this.track) return;
    const a = this.track.at(`hl${l.hl}_tl`, f.t), b = this.track.at(`hl${l.hl}_br`, f.t);
    if (a.visible < 0.5 || b.visible < 0.5) return;
    c.font = ui(500, 32);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    const w = c.measureText(l.text).width;
    const x = clamp(Math.min(a.x, b.x), 60, W - 60 - w);
    const top = Math.min(a.y, b.y), bottom = Math.max(a.y, b.y);
    const y = top - 16 > 64 ? top - 16 : Math.min(bottom + 44, H - 60);
    c.globalAlpha = clamp((f.t - l.from) / 0.15) * clamp((l.to - f.t) / 0.1);
    c.fillStyle = PAL.ink;
    c.fillText(l.text, x, y);
  }
}
