// The screen layer film of slate-tut-start: the flat UI only, 2560 x 1600, silent (see scenes/screen.ts). Render with
// --noaudio; export-camera.ts writes the matching camera path (data/camera.json).
import { defineFilm } from '@engine/film';
import { buildFilm } from '../slate-tut-start/lib/storyboard';
import { SCENES, N, TITLE } from '../slate-tut-start/film';
import vo from '../slate-tut-start/data/vo.json';
import config from './film.json';

const built = buildFilm({ config: {}, vo, n: N, title: TITLE, scenes: SCENES });
export const timeline = (built.scenes as unknown as { id: string; start: number; end: number; params: Record<string, any> }[]).map((s) => {
  const p = s.params;
  const shot = typeof p.src === 'string';
  return {
    kind: shot ? 'shot' : 'card', start: s.start, end: s.end, sceneStart: s.start - (shot ? p.offset : 0), dur: shot ? p.dur : s.end - s.start,
    src: shot ? p.src : undefined, rings: shot ? p.rings : [], labels: shot ? p.labels : [], pen: shot ? p.pen : [], ink: shot ? p.ink : undefined,
  };
});

export default defineFilm({
  ...(config as object),
  scenes: [{ id: 'screen', scene: () => import('./scenes/screen'), start: 0, end: vo.duration, params: { timeline } }],
} as never);
