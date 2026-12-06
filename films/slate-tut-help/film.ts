// Slate student guide, film 8: when something goes wrong. A clean product film at 1920x1080: the app's real screens, flat in a flat tablet
// frame on the canvas, a camera that zooms into the control the voice names, one highlight and one label at a time,
// plain captions under the tablet. All colour is in lib/palette.ts. See README.md.
import { defineFilm } from '@engine/film';
import vo from './data/vo.json';
import config from './film.json';
import real from './data/shots.json';
import { build } from './lib/tour';
import { cuesFor } from './lib/cues';
import { phrasesOf } from './lib/phrases';
import { SCENES, RECAP } from './tour';

const N = 8, TITLE = 'When something goes wrong';
const { shots, endStart } = build({
  vo, n: N, title: TITLE, scenes: SCENES, recap: RECAP,
  shotFile: (k) => (/^\d/.test(k) || (real as Record<string, boolean>)[k] ? k : `PH-${k}`),
});

const hanken = (w: number, role: string) => ({ family: `Hanken-${role}-${w}`, url: `fonts/HankenGrotesk-${w}.ttf`, role, weight: w });

export default defineFilm({
  ...config,
  wordGuard: false,
  fonts: { faces: [400, 500, 600, 700].map((w) => hanken(w, 'ui')).concat([600, 700, 800].map((w) => hanken(w, 'display'))), replace: ['ui', 'display'] },
  scenes: shots,
  sfx: { cues: cuesFor(shots), transitions: {} },
  overlays: [
    { id: 'captions', scene: () => import('./scenes/captions'), params: { phrases: phrasesOf(vo.lines) } },
  ],
});
