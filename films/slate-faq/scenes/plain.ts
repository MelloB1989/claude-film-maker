// The app's own words, plain, where there is no screen to show (a notice, a list), in the Slate light palette.
import { clamp } from '@engine/util';
import { C, fw, roundRect, sm } from './look';

export const MARGIN = 120;
export type PlainVisual =
  | { kind: 'notice'; title: string; body?: string; body2?: string; button?: string; example?: boolean }
  | { kind: 'chips'; heading?: string; items: string[]; note?: string; cross?: boolean }
  | { kind: 'steps'; items: string[]; note?: string }
  | { kind: 'facts'; heading?: string; items: string[]; note?: string };

/** Wrap `text` to `maxW` px in the context's current font. */
export function wrap(c: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && c.measureText(t).width > maxW) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawPlain(c: CanvasRenderingContext2D, v: PlainVisual, lt: number) {
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const maxW = 1500;
  const fade = (i: number) => clamp((lt - i * 0.35) / 0.25);
  let y = 300;
  if (v.kind === 'notice') {
    c.fillStyle = C.accent;
    c.fillRect(MARGIN, y - 70, 96, 6);
    c.fillStyle = C.ink;
    c.font = fw(600, 72);
    for (const ln of wrap(c, v.title, maxW)) {
      c.fillText(ln, MARGIN, y + 40);
      y += 88;
    }
    y += 10;
    c.fillStyle = C.ink2;
    c.font = fw(500, 40);
    for (const b of [v.body, v.body2]) {
      if (!b) continue;
      for (const ln of wrap(c, b, 1400)) {
        c.fillText(ln, MARGIN, y + 40);
        y += 56;
      }
      y += 14;
    }
    if (v.button) {
      c.font = fw(600, 36);
      const bw = c.measureText(v.button).width + 72;
      c.fillStyle = C.accent;
      roundRect(c, MARGIN, y + 36, bw, 72, 16);
      c.fill();
      c.fillStyle = C.onAccent;
      c.textBaseline = 'middle';
      c.fillText(v.button, MARGIN + 36, y + 73);
      c.textBaseline = 'alphabetic';
    }
    if (v.example) {
      c.fillStyle = C.ink2;
      c.font = fw(500, 28);
      c.fillText('The times and numbers here are examples.', MARGIN, 840);
    }
    return;
  }
  if ('heading' in v && v.heading) {
    c.fillStyle = C.accent;
    c.font = fw(600, 36);
    c.fillText(v.heading, MARGIN, y);
    y += 80;
  }
  const gap = v.kind === 'steps' ? 150 : 96;
  v.items.forEach((s, i) => {
    c.save();
    c.globalAlpha *= fade(i);
    c.fillStyle = C.accent;
    if (v.kind === 'steps') {
      c.font = fw(600, 44);
      c.fillText(String(i + 1), MARGIN, y + 14);
    } else c.fillRect(MARGIN, y - 4, 14, 14);
    c.fillStyle = C.ink;
    c.font = fw(500, 44);
    const lines = wrap(c, s, maxW - 80);
    lines.forEach((ln, k) => c.fillText(ln, MARGIN + 56, y + 14 + k * 54));
    if (v.kind === 'chips' && v.cross) {
      const k = sm((lt - 0.9 - i * 0.2) / 0.4);
      c.strokeStyle = C.accent;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(MARGIN + 50, y + 2);
      c.lineTo(MARGIN + 56 + c.measureText(s).width + 8, y + 2);
      c.setLineDash([(c.measureText(s).width + 14) * k, 4000]);
      c.stroke();
    }
    c.restore();
    y += gap + (lines.length - 1) * 54;
  });
  if (v.note) {
    c.fillStyle = C.ink2;
    c.font = fw(500, 36);
    c.fillText(v.note, MARGIN, y + 30);
  }
}
