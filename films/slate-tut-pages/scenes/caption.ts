// Plain captions: the narration in phrases, at most two centred lines in the band under the tablet, one colour, no
// animation. An overlay (transparent); params: size (36), weight (500), to (film second the captions stop).
import { Scene2D, type Frame } from '@kit/scene2d';
import { PAL, ui } from '../lib/pal';
import * as fx from '@kit/text/fx';

interface Chunk { chunk: fx.Chunk; rows: string[] }

export default class Caption extends Scene2D {
  protected override defaultBackground = 'none' as const;
  private chunks: Chunk[] = [];

  override init() {
    const { start, end } = this.ctx;
    const to = this.p<number>('to', end);
    const lines = this.ctx.vo.lines.filter((l) => l.start >= start - 1e-3 && l.start < Math.min(end, to));
    const chunks = fx.captionChunks(lines.map((l) => ({ words: l.words })), { maxWords: 14, maxChars: 80, minWords: 2, lead: 0.08, hold: 0.35 });
    const cv = document.createElement('canvas').getContext('2d')!;
    cv.font = ui(this.p('weight', 500), this.p('size', 36));
    const maxW = 1500;
    this.chunks = chunks.map((chunk) => {
      const words = chunk.words.map((w) => w.w);
      const rows = fx.wrapBalanced(words, (s) => cv.measureText(s).width, maxW);
      return { chunk, rows };
    });
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    const i = fx.chunkAt(this.chunks.map((s) => s.chunk), f.t);
    if (i < 0) return;
    const { rows } = this.chunks[i]!;
    const size = this.p('size', 36);
    c.font = ui(this.p('weight', 500), size);
    c.fillStyle = PAL.ink;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const lh = size * 1.25, y0 = 1010 - ((rows.length - 1) * lh) / 2;
    rows.forEach((r, k) => c.fillText(r, 960, y0 + k * lh));
  }
}
