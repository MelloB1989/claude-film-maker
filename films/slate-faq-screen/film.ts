// The FAQ's SCREEN LAYER: only the flat app UI, 2560 x 1600, for mapping onto a 3D tablet's screen. The same scenes, the
// same timings and the same highlight / tap / state-change timing as films/slate-faq (its film.ts is the single source
// of the questions, the real screens and the voice anchors); here every screen is drawn full frame and still, with no frame,
// background, captions or labels, and the camera lives in the exported path (export-path.ts), not in the picture.
import { defineFilm, type ShotSpec } from '@engine/film';
import slate from '../slate-faq/film';
import config from './film.json';

const scenes: ShotSpec[] = (slate.scenes as ShotSpec[]).map((s) => ({ ...s, scene: () => import('./scenes/screen') }));

export default defineFilm({
  ...config,
  fonts: slate.fonts,
  post: { exposure: 1.0, vignette: 0, grain: 0, bloom: 0, halation: 0, ca: 0 },
  scenes,
} as never);
