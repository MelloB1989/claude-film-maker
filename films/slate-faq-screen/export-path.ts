// Exports the camera path for the screen layer: per frame, the focus point in screen pixels (2560 x 1600) and the zoom
// (1.0 = the whole tablet in frame). It is films/slate-faq's own zoom timing (scenes/camera.ts), so the Blender camera
// pushes in on the control the voice names, holds, and pulls back.
//   cd app && bun ../films/slate-faq-screen/export-path.ts [out.json]   (from the repo root: bun films/slate-faq-screen/export-path.ts)
import { focusAt, plan, ringsOf } from '../slate-faq/scenes/camera';
import { loadFilm } from '../../app/scripts/film';
import { writeFileSync } from 'node:fs';

const FPS = 30;
const film = (await loadFilm('slate-faq')).film;
const scenes = film.scenes as { id: string; start: number; end: number; params: { kind: string; card?: string; visuals?: any[] } }[];
const end = Math.max(...scenes.map((s) => s.end));
const frames = Math.round(end * FPS);
const camera: ({ f: number; scene: string; kind: string; focus: [number, number]; zoom: number } | { f: number; scene: string; kind: string })[] = [];
const segments: { id: string; kind: string; start: number; end: number; frame0: number; frame1: number }[] = [];
const plans = new Map<string, any>();
for (const s of scenes) {
  const kind = s.params.kind === 'qa' ? 'tablet' : `card:${s.params.card}`;
  segments.push({ id: s.id, kind, start: s.start, end: s.end, frame0: Math.round(s.start * FPS), frame1: Math.round(s.end * FPS) });
}
for (let f = 0; f < frames; f++) {
  const t = f / FPS;
  const s = scenes.find((x) => t >= x.start - 1e-9 && t < x.end - 1e-9) ?? scenes.at(-1)!;
  if (s.params.kind !== 'qa') {
    camera.push({ f, scene: s.id, kind: `card:${s.params.card}` });
    continue;
  }
  const lt = t - s.start, dur = s.end - s.start;
  const vs = s.params.visuals ?? [];
  let i = 0;
  vs.forEach((v, k) => { if (lt >= (k === 0 ? 0 : v.at)) i = k; });
  const v = vs[i];
  const from = i === 0 ? 0 : v.at, to = i + 1 < vs.length ? vs[i + 1].at : dur;
  let kf = plans.get(`${s.id}:${i}`);
  if (!kf) plans.set(`${s.id}:${i}`, (kf = plan(v.kind === 'shot' ? ringsOf(v.rings, from, to) : [], from, to)));
  const c = focusAt(kf, lt);
  camera.push({ f, scene: s.id, kind: 'tablet', focus: [Math.round(c.at[0] * 10) / 10, Math.round(c.at[1] * 10) / 10], zoom: Math.round(c.zoom * 1000) / 1000 });
}
const out = process.argv[2] ?? 'camera-path.json';
writeFileSync(out, JSON.stringify({ film: 'slate-faq', fps: FPS, screen: [2560, 1600], frames, note: 'focus in screen px, zoom 1.0 = whole tablet in frame; kind card:* = no tablet (overlay card)', segments, camera }));
console.log(`${out}: ${frames} frames, ${segments.length} segments, ${camera.filter((c: any) => c.zoom).length} tablet frames`);
