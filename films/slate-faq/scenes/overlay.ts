// The engine's overlays over the Blender plate (comp mode, film.ts): the question and the voice's captions in Hanken, in the
// light palette, on bands of the ground colour above and below the tablet that fade in only while the camera is pushed in
// (so the type never sits on the app's own content); the labels, each sitting on its tracked highlight box; the chapter's
// title; the opening's and the end's lines. Transparent: it is a layer over the plate (a Stack layer).
//
// Params: mode 'qa' | 'chapter' | 'open' | 'end';  q, big, words;  num, title
import { Scene2D, type Frame } from '@kit/scene2d';
import { Track } from '@engine/track';
import { filmUrl } from '@engine/config';
import { W, H } from '@engine/gl';
import { clamp, lerp } from '@engine/util';
import { C, fw } from './look';
import { wrap } from './plain';

interface Word { w: string; s: number; e: number }
interface HL { kind: 'highlight'; from: number; to: number; box: number[] }
interface LB { kind: 'label'; text: string; from: number; to: number }
interface Cam { f: number; zoom: number }

const TOP = 150, BOTTOM = 926, MARGIN = 120;

export default class Overlay extends Scene2D {
  private track: Track | null = null;
  private hls: HL[] = [];
  private labels: LB[] = [];
  private zoom: number[] = [];
  private cc: { s: number; e: number; text: string }[] | null = null;

  override async init() {
    if (this.p<string>('mode', 'qa') === 'qa') {
      try {
        this.track = await Track.load('screen');
      } catch (e) {
        console.warn('overlay: no track for the screen shot yet: labels are skipped', e);
      }
      const ov = (await (await fetch(filmUrl('data/overlays.json'))).json()) as { highlights_and_labels: (HL | LB)[] };
      this.hls = ov.highlights_and_labels.filter((x): x is HL => x.kind === 'highlight');
      this.labels = ov.highlights_and_labels.filter((x): x is LB => x.kind === 'label');
      const cam = (await (await fetch(filmUrl('data/camera.json'))).json()) as { frames: Cam[] };
      this.zoom = cam.frames.map((e) => e.zoom);
    }
  }

  draw(c: CanvasRenderingContext2D, f: Frame) {
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    const mode = this.p<string>('mode', 'qa');
    if (mode === 'open') this.drawOpen(c);
    else if (mode === 'end') this.drawEnd(c, f.lt);
    else if (mode === 'chapter') this.drawChapter(c);
    else this.drawQA(c, f);
    if (mode !== 'chapter') this.drawCaptions(c, f.lt, mode === 'qa' ? this.band(f) : 0);
  }

  /** 0..1: how far the camera is pushed in at this frame (the bands of ground colour fade in with it). */
  private band(f: Frame): number {
    const z = this.zoom[Math.round(f.t * 30)] ?? 1;
    return clamp((z - 1.02) / 0.2);
  }

  private bands(c: CanvasRenderingContext2D, a: number) {
    if (a <= 0) return;
    c.save();
    c.globalAlpha = a;
    c.fillStyle = C.canvas;
    c.fillRect(0, 0, W, TOP);
    c.fillRect(0, BOTTOM, W, H - BOTTOM);
    c.restore();
  }

  private drawQA(c: CanvasRenderingContext2D, f: Frame) {
    const a = this.band(f);
    this.bands(c, a);
    const q = this.p<string>('q', '');
    let size = 56;
    c.font = fw(600, size);
    while (size > 40 && c.measureText(q).width > W - 2 * MARGIN - 200) {
      size -= 2;
      c.font = fw(600, size);
    }
    c.fillStyle = C.ink;
    c.fillText(q, MARGIN, 104);
    const big = this.p<string>('big', '');
    if (big) {
      c.font = fw(700, 100);
      c.textAlign = 'right';
      c.fillText(big, W - MARGIN, 120);
      c.textAlign = 'left';
    }
    // labels on their tracked highlight boxes
    if (!this.track) return;
    for (const l of this.labels) {
      const al = Math.min(clamp((f.t - l.from) / 0.25), clamp((l.to - f.t) / 0.25));
      if (al <= 0) continue;
      let hi = this.hls.findIndex((h) => l.from >= h.from - 0.05 && l.from < h.to + 0.05);
      if (hi < 0) hi = this.hls.findIndex((h) => h.from >= l.from - 0.05);
      if (hi < 0) continue;
      const tl = this.track.at(`hl${hi}_tl`, f.t), br = this.track.at(`hl${hi}_br`, f.t);
      if (tl.visible < 0.5) continue;
      c.save();
      c.globalAlpha = al * tl.visible;
      c.font = fw(500, 30);
      c.fillStyle = C.ink;
      const w = c.measureText(l.text).width;
      const above = tl.y > TOP + 60;
      const x = clamp(tl.x, 24, W - w - 24), y = above ? tl.y - 16 : br.y + 40;
      c.fillText(l.text, x, y);
      c.restore();
    }
  }

  private drawOpen(c: CanvasRenderingContext2D) {
    c.fillStyle = C.ink;
    c.font = fw(700, 40);
    c.fillText('Slate', MARGIN, 70);
    c.fillStyle = C.ink2;
    c.font = fw(500, 28);
    c.fillText('Student FAQ', MARGIN, 116);
    c.fillStyle = C.ink;
    c.font = fw(600, 72);
    c.textAlign = 'right';
    c.fillText('Exam day, answered.', W - MARGIN, 118);
    c.textAlign = 'left';
  }

  private drawEnd(c: CanvasRenderingContext2D, lt: number) {
    void lt;
    c.fillStyle = C.ink;
    c.font = fw(700, 40);
    c.fillText('Slate', MARGIN, 70);
    c.font = fw(600, 72);
    c.textAlign = 'right';
    c.fillText('All the best.', W - MARGIN, 118);
    c.textAlign = 'left';
  }

  private drawChapter(c: CanvasRenderingContext2D) {
    c.fillStyle = C.ink2;
    c.font = fw(500, 30);
    c.fillText(`Chapter ${this.p<number>('num', 1)}`, MARGIN, 190);
    c.fillStyle = C.ink;
    c.font = fw(600, 96);
    let y = 300;
    for (const ln of wrap(c, this.p<string>('title', ''), W - 2 * MARGIN)) {
      c.fillText(ln, MARGIN, y);
      y += 112;
    }
  }

  // ── captions: plain lines for each phrase of the voice, in the bottom band ───────────────────────────────────────
  private chunks(): { s: number; e: number; text: string }[] {
    const words = this.p<Word[]>('words', []);
    const out: { s: number; e: number; text: string }[] = [];
    let cur: Word[] = [];
    const flush = () => {
      if (cur.length) out.push({ s: cur[0]!.s, e: cur.at(-1)!.e, text: cur.map((w) => w.w).join(' ') });
      cur = [];
    };
    for (const w of words) {
      cur.push(w);
      const len = cur.reduce((n, x) => n + x.w.length + 1, 0);
      if ((/[.;?!:]$/.test(w.w) && cur.length >= 3) || (/,$/.test(w.w) && len > 70) || len > 120) flush();
    }
    flush();
    return out;
  }

  private drawCaptions(c: CanvasRenderingContext2D, t: number, band: number) {
    void band;
    const cs = (this.cc ??= this.chunks());
    const i = cs.findIndex((k, n) => t >= k.s - 0.05 && t < (cs[n + 1]?.s ?? 1e9) - 0.05 && t < k.e + 0.6);
    if (i < 0) return;
    c.save();
    c.fillStyle = C.ink;
    c.textAlign = 'center';
    c.font = fw(500, 36);
    const lines = wrap(c, cs[i]!.text, 1560);
    const y0 = 1004 - ((lines.length - 1) * 46) / 2;
    lines.forEach((ln, n) => c.fillText(ln, W / 2, y0 + n * 46));
    c.restore();
    void lerp;
  }
}
