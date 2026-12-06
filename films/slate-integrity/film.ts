// Slate, for students: everything we do so that nobody cheats, and why that is good for them. About two minutes, dry
// and kind: a deadpan narrator lists the lengths the exam goes to, each one only as far as the software really goes,
// and a warm second voice lands the point.
//
// The look is a clean product film (the Apple-support kind) made entirely in Blender: a light studio, the real app on a
// real-looking tablet, a stylus, a desk and a seat joined by one thin line, an exam hall with white desks, a paper booklet.
// Every picture is a Blender plate (blender/shots/*.py, one per place; docs/ADOPTION-TABLET.md for the tablet); this file
// only places the engine's flat layer over them: the type column, one label line, tracked tags and boxes, plain captions
// (scenes/overlay.ts, scenes/captions.ts). Palette #F5F5F7 / #1D1D1F / #6E6E73, Hanken Grotesk, nothing glows.
//
// VITE_LAYER=screen renders the screen layer instead: the app's screens and the highlight boxes at 2560 x 1600, which the
// Blender tablet shows (see README.md). What the picture does on each line of the narration is lib/plan.ts, all of it
// named by the words of the voice (data/vo.json), so a re-cut voice re-times everything.
import { defineFilm, type ShotSpec } from '@engine/film';
import { PlateShot } from '@kit/anime/plateshot';
import vo from './data/vo.json';
import config from './film.json';
import { cues } from './sfx/cues';
import { SHOTS, SCREENS, TEXT, plateOf, plateFrames, shotWindow } from './lib/plan';
import type { Phrase } from './scenes/captions';
import { phrasesOf } from './lib/phrases';

const SCREEN = import.meta.env.VITE_LAYER === 'screen';
const XFADE = { kind: 'xfade', pre: 0.125, post: 0.125 } as const;

function plateShots(): ShotSpec[] {
  return SHOTS.map((d, k): ShotSpec => {
    const [start, end] = shotWindow(d);
    const plate = plateOf(d.scene);
    const prev = SHOTS[k - 1];
    const same = prev && plateOf(prev.scene) === plate;
    return {
      id: d.id, scene: PlateShot, start, end,
      transition: k === 0 ? undefined : same ? 'cut' : { kind: 'xfade', pre: 0.2, post: 0.24 },
      params: { plate, f0: plateFrames(plate)[0], missing: 'slate' },
    };
  });
}

function screenShots(): ShotSpec[] {
  return SCREENS.map((s, k): ShotSpec => ({
    id: s.id, scene: () => import('./scenes/screen'), start: s.from, end: s.to,
    transition: k === 0 ? undefined : XFADE,
    params: { src: s.src, blank: s.src === null, offset: 0, hl: s.hl, taps: s.taps },
  }));
}

/** One text per moment: a caption is dropped while a column of type already says it (the narration is the column's words). */
function captionPhrases(): Phrase[] {
  const cols = TEXT.filter((i) => i.kind === 'column');
  return phrasesOf(vo.lines).filter((p) => {
    const mid = (p.start + p.end) / 2;
    return !cols.some((c) => mid >= c.from && mid < c.to);
  });
}

const hanken = (w: number, role: string) => ({ family: `Hanken-${role}-${w}`, url: `fonts/HankenGrotesk-${w}.ttf`, role, weight: w });

export default defineFilm({
  ...config,
  ...(SCREEN ? { format: { width: 2560, height: 1600 } } : {}),
  wordGuard: false,
  fonts: { faces: [400, 500, 600, 700].map((w) => hanken(w, 'ui')).concat([600, 700, 800].map((w) => hanken(w, 'display'))), replace: ['ui', 'display'] },
  scenes: SCREEN ? screenShots() : plateShots(),
  sfx: SCREEN ? { cues: {}, transitions: {} } : { cues },
  overlays: SCREEN ? [] : [
    { id: 'type', scene: () => import('./scenes/overlay'), params: { items: TEXT } },
    { id: 'captions', scene: () => import('./scenes/captions'), params: { phrases: captionPhrases() } },
  ],
});
