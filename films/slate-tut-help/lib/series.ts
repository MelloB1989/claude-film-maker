// The Slate student guide: eight short films, one per feature group, one look and one voice. This file is the part every
// film of the series shares (it is copied into each film's folder, so a film stays self-contained):
// the list of films, Slate's mark, and the drawing helpers the sting, the end card and the chrome use.
import { rgba } from '@engine/palette';
import { F, font } from '@engine/type';
import { clamp, ease } from '@engine/util';

export interface SeriesFilm { n: number; id: string; title: string }

export const SERIES: SeriesFilm[] = [
  { n: 1, id: 'slate-tut-start', title: 'Sign in and start' },
  { n: 2, id: 'slate-tut-writing', title: 'Writing' },
  { n: 3, id: 'slate-tut-pages', title: 'Pages' },
  { n: 4, id: 'slate-tut-graph', title: 'Graph paper' },
  { n: 5, id: 'slate-tut-questions', title: 'The question paper' },
  { n: 6, id: 'slate-tut-tools', title: 'Tools' },
  { n: 7, id: 'slate-tut-finish', title: 'Finishing your exam' },
  { n: 8, id: 'slate-tut-help', title: 'When something goes wrong' },
];

/** 0..1 over [from, from + dur] s, eased out. */
export const rise = (t: number, from: number, dur = 0.6) => ease.outCubic(clamp((t - from) / dur));

/** The type face of the series (Hanken Grotesk, as in the app). */
export const ui = (w: number, px: number) => font(F.ui(w), px);
export const display = (w: number, px: number) => font(F.display(100, w), px);

/**
 * Slate's mark: a rounded slate in the brand indigo with a pen stroke across it, drawn by `k` (0..1), centred at (x, y),
 * `s` px across.
 */
export function drawMark(c: CanvasRenderingContext2D, x: number, y: number, s: number, k = 1, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, '#3A1FB0');
  g.addColorStop(1, '#5A65BC');
  c.shadowColor = 'rgba(141,156,240,0.55)';
  c.shadowBlur = s * 0.35;
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(-s / 2, -s / 2, s, s, s * 0.24);
  c.fill();
  c.shadowBlur = 0;
  // the pen stroke: a long curve with a dot at its end
  c.strokeStyle = '#ffffff';
  c.lineWidth = s * 0.085;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const pts: [number, number][] = [[-0.26, 0.2], [-0.1, -0.04], [0.04, 0.14], [0.26, -0.22]];
  const total = 3, upto = k * total;
  c.beginPath();
  c.moveTo(pts[0]![0] * s, pts[0]![1] * s);
  for (let i = 1; i < pts.length; i++) {
    const f = clamp(upto - (i - 1));
    if (f <= 0) break;
    const a = pts[i - 1]!, b = pts[i]!;
    c.lineTo((a[0] + (b[0] - a[0]) * f) * s, (a[1] + (b[1] - a[1]) * f) * s);
  }
  c.stroke();
  c.restore();
}

/** The eight dots of the series: done, this one (long), to come. */
export function drawDots(c: CanvasRenderingContext2D, x: number, y: number, now: number, u: number, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  const gap = 26 * u, h = 9 * u;
  let cx = x;
  for (const f of SERIES) {
    const here = f.n === now, w = here ? 40 * u : h;
    c.fillStyle = rgba(f.n <= now ? 'accent' : 'ruleStrong', f.n < now ? 0.55 : 1);
    c.beginPath();
    c.roundRect(cx, y - h / 2, w, h, h / 2);
    c.fill();
    cx += w + gap - 14 * u;
  }
  c.restore();
}

/** The width of drawDots, so a caller can centre it. */
export function dotsWidth(now: number, u: number) {
  const gap = 26 * u, h = 9 * u;
  return SERIES.reduce((a, f) => a + (f.n === now ? 40 * u : h) + gap - 14 * u, 0) - (gap - 14 * u);
}
