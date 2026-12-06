// Writes data/camera.json: per frame (30 fps) the camera of the 3D render: focus point in screen px (2560 x 1600) and zoom
// (1 = the whole tablet in frame), the highlight box and the label anchored to it, for the overlays composited over the plates.
// Run: bun films/slate-tut-writing-screen/export-camera.ts
import { writeFileSync } from 'node:fs';
import { timeline } from './film';
import { planCamera, boxOf } from '../slate-tut-writing/lib/camera';
import vo from '../slate-tut-writing/data/vo.json';

const FPS = 30, N = Math.round(vo.duration * FPS);
const plans = new Map<number, ReturnType<typeof planCamera>>();
const frames = [];
for (let f = 0; f < N; f++) {
  const t = f / FPS;
  const e = timeline.find((x) => t >= x.start && t < x.end);
  if (!e || e.kind === 'card') { frames.push({ f, t: +t.toFixed(4), ui: false, focus: [1280, 800], zoom: 1, highlight: null, label: null }); continue; }
  let p = plans.get(e.sceneStart);
  if (!p) { p = planCamera(e.rings, e.dur); plans.set(e.sceneStart, p); }
  const st = t - e.sceneStart, cam = p.cam(st), r = p.ringAt(st);
  let highlight = null, label = null;
  if (r) {
    const { w, h } = boxOf(r);
    highlight = { x: r.at[0], y: r.at[1], w: w + 16, h: h + 16, drawn: +Math.min(1, (st - r.from) / 0.25).toFixed(3) };
    const l = (e.labels as { at: [number, number]; text: string; from?: number; to?: number }[]).find((q) => (q.from ?? 0) <= st && st < (q.to ?? 1e9) && Math.abs(q.at[0] - r.at[0]) < 2 && Math.abs(q.at[1] - r.at[1]) <= h / 2 + 40);
    if (l) label = { text: l.text, anchor: [r.at[0], r.at[1]], side: r.at[0] > 1280 ? 'right' : 'left' };
  }
  frames.push({ f, t: +t.toFixed(4), ui: true, focus: [+cam.cx.toFixed(2), +cam.cy.toFixed(2)], zoom: +cam.z.toFixed(4), highlight, label });
}
writeFileSync(new URL('./data/camera.json', import.meta.url), JSON.stringify({ film: 'slate-tut-writing', fps: FPS, frames: N, screen: [2560, 1600], units: 'focus in screen px, zoom 1 = whole tablet in frame', path: frames }));
console.log('camera.json', N, 'frames');
