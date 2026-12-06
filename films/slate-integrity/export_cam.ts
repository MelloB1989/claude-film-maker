// Writes the screen layer's companions from the film's plan (lib/plan.ts; no browser): data/camera.json (the camera path,
// one entry per film frame) and data/overlays.json (the highlight boxes in film time, whose corners the rig tracks).
//   bun ../films/slate-integrity/export_cam.ts      (from app/; or from anywhere: it needs no packages)
// `card` marks the opening and end scenes (the standard export's flags; this film's own shots use them as scene windows).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { DURATION, FPS, HIGHLIGHTS, TEXT, poseAt, PLATES, plateFrames } from './lib/plan';
import vo from './data/vo.json';

const here = path.dirname(new URL(import.meta.url).pathname);
const n = Math.ceil(DURATION * FPS - 1e-6);
const frames = [];
for (let f = 0; f < n; f++) {
  const t = f / FPS;
  const sc = vo.scenes.findLast((s) => t >= s.start - 1e-9)!.id;
  const p = poseAt(t);
  frames.push({ f, t: +t.toFixed(4), scene: sc, card: sc === 'open' ? 'open' : sc === 'end' ? 'end' : null, zoom: +p.zoom.toFixed(4), focus: [+p.focus[0].toFixed(1), +p.focus[1].toFixed(1)], orbit: +p.orbit.toFixed(3), tilt: +p.tilt.toFixed(3) });
}
writeFileSync(path.join(here, 'data/camera.json'), JSON.stringify({ film: 'slate-integrity', fps: FPS, width: 2560, height: 1600, frames }) + '\n');
writeFileSync(path.join(here, 'data/overlays.json'), JSON.stringify({ film: 'slate-integrity', highlights_and_labels: HIGHLIGHTS, text: TEXT, plates: Object.fromEntries(PLATES.map((p) => [p.name, plateFrames(p.name)])) }, null, 1) + '\n');
console.log(`slate-integrity: ${frames.length} frames, ${HIGHLIGHTS.length} highlights, ${TEXT.length} text items`);
