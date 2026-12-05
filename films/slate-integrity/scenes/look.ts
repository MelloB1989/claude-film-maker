// Copied unchanged from films/slate-faq/scenes/look.ts (branch film/slate-faq, 528e16ac): one night look for every
// Slate film.
//
// The Slate night look, shared by the FAQ's scenes: Slate's own colours (slate-native src/theme/tokens/palette.ts: the
// neutral, brand and plum ramps; the landing page's night palette), a drifting indigo / periwinkle / plum mesh with soft
// bokeh over deep night, and a panel projected in 3D (a tablet or a glass card, tilted, with a reflection under it and a
// light sweep across it). Pure functions of time: nothing here keeps state.
import { roundRect } from '@kit/media/frame';
import { F, font } from '@engine/type';
import { clamp, ease, hash } from '@engine/util';

export const C = {
  night: '#090C1C', night2: '#121529', night3: '#1B1F33', line: '#272C44',
  indigo: '#1E027F', peri: '#5A65BC', periLight: '#AFBCFF', plum: '#822C79', rose: '#D184C6', signal: '#E4853B',
  on: '#F7F8FA', on2: '#D2D5E0', dim: '#8B8E9C', good: '#83A15A',
};

export const fw = (wt: number, px: number) => font(F.display(100, wt), px);
export const sm = (x: number) => ease.inOutCubic(clamp(x));
export const win = (t: number, a: number, b: number, fade = 0.35) => clamp((t - a) / fade) * clamp((b - t) / fade);

/** The night: deep ground, three slow colour blooms, bokeh that drifts (more with `par`, the panel's yaw), a soft vignette. */
export function drawNight(c: CanvasRenderingContext2D, W: number, H: number, t: number, par = 0) {
  c.fillStyle = C.night;
  c.fillRect(0, 0, W, H);
  const bloom = (x: number, y: number, r: number, rgb: string, a: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.55, `rgba(${rgb},${a * 0.35})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  };
  bloom(W * (0.78 + 0.03 * Math.sin(t * 0.21)), H * (0.3 + 0.04 * Math.cos(t * 0.17)), 1150, '60,32,200', 0.55);
  bloom(W * (0.55 + 0.04 * Math.cos(t * 0.15)), H * (1.0 + 0.03 * Math.sin(t * 0.23)), 950, '90,101,188', 0.42);
  bloom(W * (0.05 + 0.03 * Math.sin(t * 0.19)), H * (0.12 + 0.03 * Math.cos(t * 0.13)), 850, '130,44,121', 0.42);
  // bokeh: seeded discs drifting upward, two depths
  for (let i = 0; i < 22; i++) {
    const h = (k: number) => hash(i * 7 + k);
    const depth = 0.4 + 0.6 * h(1);
    const r = (22 + 80 * h(2)) * depth;
    const x = ((h(3) * W * 1.2 + t * (4 + 10 * depth) * (h(4) > 0.5 ? 1 : -1) + par * 260 * depth) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * 0.1;
    const y = ((h(5) * H * 1.2 - t * (5 + 9 * depth)) % (H * 1.2) + H * 1.2) % (H * 1.2) - H * 0.1;
    const a = (0.035 + 0.07 * h(6)) * (0.7 + 0.3 * Math.sin(t * 0.5 + i));
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const rgb = h(7) < 0.5 ? '175,188,255' : h(7) < 0.8 ? '209,132,198' : '228,133,59';
    g.addColorStop(0, `rgba(${rgb},${a * 0.5})`);
    g.addColorStop(0.8, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  v.addColorStop(0, 'rgba(5,6,16,0)');
  v.addColorStop(1, 'rgba(5,6,16,0.55)');
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
}

let scratch: HTMLCanvasElement | null = null;
const scratchCanvas = (w: number, h: number) => {
  scratch ??= document.createElement('canvas');
  if (scratch.width !== w || scratch.height !== h) {
    scratch.width = w;
    scratch.height = h;
  }
  return scratch;
};

export interface Projection { cx: number; cy: number; w: number; yaw: number; d?: number; reflect?: number; alpha?: number }

/**
 * Draw `src` (a flat panel) as a plane turned by `yaw` (radians; the right edge is the far one) about its vertical
 * axis, in perspective, centred at (cx, cy) and `w` px wide before the turn: as thin vertical strips, each scaled by its
 * depth. A reflection under it fades out over `reflect` of its height.
 */
export function drawPanel3D(c: CanvasRenderingContext2D, W: number, H: number, src: HTMLCanvasElement, p: Projection) {
  const N = 150, d = p.d ?? 1900, alpha = p.alpha ?? 1;
  const h = (p.w * src.height) / src.width;
  const cos = Math.cos(p.yaw), sin = Math.sin(p.yaw);
  const strips: { x0: number; w: number; hh: number; sx: number }[] = [];
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N;
    const xa = (u0 - 0.5) * p.w, xb = (u1 - 0.5) * p.w;
    const sa = d / (d + xa * sin), sb = d / (d + xb * sin);
    const X0 = p.cx + xa * cos * sa, X1 = p.cx + xb * cos * sb;
    strips.push({ x0: X0, w: X1 - X0, hh: h * ((sa + sb) / 2), sx: u0 * src.width });
  }
  const sw = src.width / N;
  const reflect = p.reflect ?? 0.32;
  if (reflect > 0 && alpha > 0) {
    const T = scratchCanvas(W, H);
    const t = T.getContext('2d')!;
    t.clearRect(0, 0, W, H);
    let maxB = 0, minB = 1e9;
    for (const s of strips) {
      const bottom = p.cy + s.hh / 2;
      maxB = Math.max(maxB, bottom + s.hh * reflect);
      minB = Math.min(minB, bottom);
      t.save();
      t.translate(0, bottom + 6);
      t.scale(1, -1);
      t.drawImage(src, s.sx, src.height * (1 - reflect), sw, src.height * reflect, s.x0, -s.hh * reflect, s.w + 0.8, s.hh * reflect);
      t.restore();
    }
    t.globalCompositeOperation = 'destination-in';
    const g = t.createLinearGradient(0, minB, 0, maxB);
    g.addColorStop(0, `rgba(0,0,0,${0.3 * alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    t.globalCompositeOperation = 'source-over';
    c.drawImage(T, 0, 0);
  }
  // a soft contact shadow under the panel
  const bottom = p.cy + h / 2;
  const sh = c.createRadialGradient(p.cx, bottom + 30, 10, p.cx, bottom + 30, p.w * 0.6);
  sh.addColorStop(0, `rgba(0,0,10,${0.45 * alpha})`);
  sh.addColorStop(1, 'rgba(0,0,10,0)');
  c.save();
  c.translate(0, 0);
  c.fillStyle = sh;
  c.beginPath();
  c.ellipse(p.cx, bottom + 30, p.w * 0.6, 46, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.save();
  c.globalAlpha *= alpha;
  c.imageSmoothingQuality = 'high';
  for (const s of strips) c.drawImage(src, s.sx, 0, sw, src.height, s.x0, p.cy - s.hh / 2, s.w + 0.8, s.hh);
  c.restore();
}

/** A light sweep over what is already on `c` (use 'source-atop' so it stays on the panel): a soft diagonal band at x = k * (w + band). */
export function sweep(c: CanvasRenderingContext2D, w: number, h: number, k: number, strength = 0.22) {
  if (k <= 0 || k >= 1) return;
  const band = w * 0.28, x = -band + k * (w + 2 * band);
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(x - band, 0, x + band, h * 0.35);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, `rgba(255,255,255,${strength * Math.sin(k * Math.PI)})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.restore();
}

/** A static glare on the glass: a faint white wedge from the top left. */
export function glare(c: CanvasRenderingContext2D, w: number, h: number, a = 0.06) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(0, 0, w * 0.7, h * 0.9);
  g.addColorStop(0, `rgba(255,255,255,${a})`);
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.restore();
}

export { roundRect };
