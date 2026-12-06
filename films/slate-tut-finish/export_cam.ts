// Exports the screen layer's companions from the film's own timing (no browser): data/camera.json (the camera path, per
// frame) and data/overlays.json (the highlights' boxes, labels and captions' phrases, for the compositor).
//   VITE_LAYER=screen bun ../films/slate-tut-<id>/export_cam.ts      (run from app/; the screen form of the film carries the zoom data)
// Camera: `focus` is the point of the screen (2560 x 1600 px) at the middle of the picture, `zoom` 1.0 = the whole tablet
// in frame; the push-ins are the zooms the voice asks for (flat.ts camAt). `card` marks the opening / end card frames
// (the screen layer is blank there).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import film from './film';
import vo from './data/vo.json';
import { camAt, type Cam } from './scenes/flat';
import { L, K } from './lib/palette';
import { phrasesOf } from './lib/phrases';

const here = path.dirname(new URL(import.meta.url).pathname);
const fps = (film.fps ?? 30) as number;
const dur = film.duration ?? vo.duration;
const shots = film.scenes as { id: string; start?: number; end?: number; params?: Record<string, any> }[];
const S = L.screen, cx = S.x + S.w / 2, cy = S.y + S.h / 2;
const frames: { f: number; t: number; scene: string; card: string | null; zoom: number; focus: [number, number] }[] = [];
const n = Math.round(dur * fps);
for (let f = 0; f < n; f++) {
  const t = f / fps;
  const sh = shots.filter((x) => t >= x.start! && t < x.end!).at(-1);
  const card = !sh ? null : sh.id === 'open' ? 'open' : sh.id === 'end' ? 'end' : null;
  if (!sh || card || !sh.params?.cam) { frames.push({ f, t: +t.toFixed(4), scene: sh?.id ?? '', card, zoom: 1, focus: [1280, 800] }); continue; }
  const st = (sh.params.offset as number) + (t - sh.start!);
  const cm = camAt(sh.params.cam as Cam[], st);
  frames.push({ f, t: +t.toFixed(4), scene: sh.id, card: null, zoom: +cm.s.toFixed(4), focus: [+((cx - cm.tx) / (cm.s * K)).toFixed(1), +((cy - cm.ty) / (cm.s * K)).toFixed(1)] });
}
writeFileSync(path.join(here, 'data/camera.json'), JSON.stringify({ film: film.id, fps, width: 2560, height: 1600, frames }) + '\n');
const hl = new Map<string, unknown>(), labels: unknown[] = [];
for (const s of shots) {
  if (!s.params?.hl) continue;
  const base = s.start! - (s.params.offset as number);   // scene time 0 on the film's clock
  if (hl.has(base.toFixed(3))) continue;
  hl.set(base.toFixed(3), true);
  for (const h of s.params.hl as { box: number[]; rect?: number[]; from: number; to: number }[]) labels.push({ kind: 'highlight', from: +(base + h.from).toFixed(3), to: +(base + h.to).toFixed(3), box: h.box, ...(h.rect ? { rect: h.rect } : {}) });
  for (const l of s.params.labels as { text: string; from: number; to: number }[]) labels.push({ kind: 'label', text: l.text, from: +(base + l.from).toFixed(3), to: +(base + l.to).toFixed(3) });
}
writeFileSync(path.join(here, 'data/overlays.json'), JSON.stringify({ film: film.id, highlights_and_labels: labels, captions: phrasesOf(vo.lines) }, null, 1) + '\n');
console.log(`${film.id}: ${frames.length} frames, ${labels.length} overlay items`);
