// Exports the screen layer's companions from the film's own timing (no browser): data/camera.json (the camera path, per
// frame) and data/overlays.json (the highlight boxes, labels and the captions' phrases, for the compositor).
//   bun ../films/slate-tut-writing/export_cam.ts      (run from app/)
// Camera: `focus` is the point of the screen (2560 x 1600 px) at the middle of the picture, `zoom` 1.0 = the whole tablet in
// frame; the push-ins are the zooms the voice asks for (lib/camera.ts planCamera). `card` marks the opening / end card
// frames (the screen layer is blank there).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import vo from './data/vo.json';
import { planCamera, boxOf, type RingIn } from './lib/camera';
import { phrasesOf } from './lib/phrases';
import HLPAD from './data/hlpad.json';

// the exporter reads the flat build's shots (rings, labels, camera), not the composite's plates
process.env.VITE_LAYER = 'flat';
const film = (await import('./film')).default as any;
const here = path.dirname(new URL(import.meta.url).pathname);
const fps = (film.fps ?? 30) as number;
const dur = (film.duration ?? vo.duration) as number;
interface P { src?: string; offset?: number; dur?: number; rings?: RingIn[]; labels?: { at: [number, number]; text: string; from?: number; to?: number }[]; num?: number; recap?: string[] }
const shots = film.scenes as { id: string; start: number; end: number; params: P }[];
const plans = new Map<number, ReturnType<typeof planCamera>>();
const plan = (s: (typeof shots)[number]) => {
  const base = s.start - (s.params.offset ?? 0);
  let p = plans.get(base);
  if (!p) { p = planCamera(s.params.rings ?? [], s.params.dur ?? s.end - s.start); plans.set(base, p); }
  return { p, base };
};
const frames: { f: number; t: number; scene: string; card: 'open' | 'end' | null; zoom: number; focus: [number, number] }[] = [];
const n = Math.round(dur * fps);
for (let f = 0; f < n; f++) {
  const t = f / fps;
  const s = shots.filter((x) => t >= x.start && t < x.end).at(-1);
  const card = !s ? null : s.params.recap ? 'end' : s.params.src === undefined ? 'open' : null;
  if (!s || card) { frames.push({ f, t: +t.toFixed(4), scene: s?.id ?? '', card, zoom: 1, focus: [1280, 800] }); continue; }
  const { p, base } = plan(s);
  const c = p.cam(t - base);
  frames.push({ f, t: +t.toFixed(4), scene: s.id, card: null, zoom: +c.z.toFixed(4), focus: [+c.cx.toFixed(1), +c.cy.toFixed(1)] });
}
writeFileSync(path.join(here, 'data/camera.json'), JSON.stringify({ film: film.id, fps, width: 2560, height: 1600, frames }) + '\n');
const seen = new Set<number>(), items: unknown[] = [];
for (const s of shots) {
  if (s.params.src === undefined) continue;
  const { p, base } = plan(s);
  if (seen.has(base)) continue;
  seen.add(base);
  for (const r of p.rings) {
    const { w: rw, h: rh } = boxOf(r), w = (r as any).cw ?? rw, h = (r as any).ch ?? rh;
    const src = (r as any).src as string | undefined, key = `${src}:${Math.round(r.at[0])},${Math.round(r.at[1])}`;
    items.push({ kind: 'highlight', from: +(base + r.from).toFixed(3), to: +(base + r.end).toFixed(3), box: [+(r.at[0] - w / 2).toFixed(1), +(r.at[1] - h / 2).toFixed(1), w, h], pad: (HLPAD as Record<string, number[]>)[key] ?? [8, 8, 8, 8], src, key });
    const l = (s.params.labels ?? []).find((q) => Math.abs(q.at[0] - r.at[0]) < 2 && Math.abs(q.at[1] - r.at[1]) <= rh / 2 + 40 && (q.from ?? 0) < r.end && (q.to ?? 1e9) > r.from);
    if (l) items.push({ kind: 'label', text: l.text, from: +(base + Math.max(l.from ?? 0, r.from)).toFixed(3), to: +(base + Math.min(l.to ?? r.end, r.end)).toFixed(3) });
  }
}
writeFileSync(path.join(here, 'data/overlays.json'), JSON.stringify({ film: film.id, highlights_and_labels: items, captions: phrasesOf(vo.lines) }, null, 1) + '\n');
console.log(`${film.id}: ${frames.length} frames, ${items.length} overlay items`);
