// Slate student guide, film 8: when something goes wrong. A clean product film at 1920x1080: the app's real screens, flat in a flat tablet
// frame on the canvas, a camera that zooms into the control the voice names, one highlight and one label at a time,
// plain captions under the tablet. All colour is in lib/palette.ts. See README.md.
import { defineFilm } from '@engine/film';
import vo from './data/vo.json';
import config from './film.json';
import real from './data/shots.json';
import { build } from './lib/tour';
import { cuesFor } from './lib/cues';
import { compositeShots } from './lib/composite';
import { phrasesOf } from './lib/phrases';
import { SCENES, RECAP } from './tour';

const N = 8, TITLE = 'When something goes wrong';
// The film in three forms, by VITE_LAYER: 'screen' = the screen layer alone (2560 x 1600: the UI, the highlight boxes and the
// taps, no frame, background, captions or labels; the texture of the Blender tablet); 'flat' = the plain flat look in the
// same palette (no Blender); unset = the composite: the Blender plates with the captions, labels and titles over them.
const LAYER = import.meta.env.VITE_LAYER as string | undefined;
const SCREEN = LAYER === 'screen', COMPOSITE = !LAYER;
const { shots: layerShots, endStart } = build({
  vo, n: N, title: TITLE, scenes: SCENES, recap: RECAP, layer: SCREEN ? 'screen' : undefined,
  shotFile: (k) => (/^\d/.test(k) || (real as Record<string, boolean>)[k] ? k : `PH-${k}`),
});

const shots = COMPOSITE ? compositeShots({ n: N, title: TITLE, recap: RECAP }) : layerShots;
// the sound cues come from the layer's taps (the plates carry no taps): on the screen shot, all of them, and the end chime
const lc = cuesFor(layerShots);
const sfxCues = COMPOSITE
  ? { screen: () => layerShots.flatMap((s) => lc[s.id]?.({} as never) ?? []).filter((c) => c.sound === 'tap'), end: lc.end! }
  : lc;

const hanken = (w: number, role: string) => ({ family: `Hanken-${role}-${w}`, url: `fonts/HankenGrotesk-${w}.ttf`, role, weight: w });

export default defineFilm({
  ...config,
  ...(SCREEN ? { format: { width: 2560, height: 1600 } } : {}),
  wordGuard: false,
  fonts: { faces: [400, 500, 600, 700].map((w) => hanken(w, 'ui')).concat([600, 700, 800].map((w) => hanken(w, 'display'))), replace: ['ui', 'display'] },
  scenes: shots,
  sfx: { cues: sfxCues, transitions: {} },
  overlays: [
    { id: 'captions', scene: () => import('./scenes/captions'), params: { phrases: phrasesOf(vo.lines) } },
  ],
});
