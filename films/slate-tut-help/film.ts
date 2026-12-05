// Slate student guide, film 8: when something goes wrong. About 75 s at 1920x1080: the app's screens on a drawn tablet (where
// a screen is new since 1 Dec and not shot yet, a marked placeholder), a pen that taps where the voice says, one ring
// and one label at a time, the series sting and end card, captions burned in. See README.md.
import { defineFilm } from '@engine/film';
import { Captions } from '@kit/overlays';
import vo from './data/vo.json';
import config from './film.json';
import real from './data/shots.json';
import { build } from './lib/tour';
import { cuesFor } from './lib/cues';
import { SCENES, RECAP } from './tour';

const N = 8, TITLE = 'When something goes wrong';
const { shots, stingEnd, endStart } = build({
  vo, n: N, title: TITLE, scenes: SCENES, recap: RECAP,
  shotFile: (k) => (/^\d/.test(k) || (real as Record<string, boolean>)[k] ? k : `PH-${k}`),
});

const hanken = (w: number, role: string) => ({ family: `Hanken-${role}-${w}`, url: `fonts/HankenGrotesk-${w}.ttf`, role, weight: w });

export default defineFilm({
  ...config,
  fonts: { faces: [400, 500, 600, 700].map((w) => hanken(w, 'ui')).concat([600, 700, 800].map((w) => hanken(w, 'display'))), replace: ['ui', 'display'] },
  scenes: shots,
  sfx: { cues: cuesFor(shots), transitions: {} },
  overlays: [
    { id: 'chrome', scene: () => import('./scenes/chrome'), params: { n: N, title: TITLE, from: (vo.scenes[1]?.start ?? stingEnd), to: endStart } },
    {
      id: 'captions', scene: Captions,
      params: { style: 'karaoke', pill: false, maxWords: 12, maxChars: 56, size: 46, weight: 700, box: true, dim: 0.55, position: 'bottom', hold: 0.5 },
    },
  ],
});
