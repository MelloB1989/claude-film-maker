// Slate, for students: everything we do so that nobody cheats, and why that is good for them. About two minutes, dry
// and kind: a deadpan narrator lists the lengths the exam goes to, each one only as far as the software really goes
// (README.md: the claims and where the code does them), and a warm second voice lands the point.
//
// One scene per line of the narration (data/script.json). A scene is a drawn board (scenes/board.ts) or the app's real
// screens on the tablet (scenes/tablet.ts, from the Slate explainer). Every moment is named by the word it lands on
// ('@stays': when the narrator says "stays"), resolved from the voice's measured words (data/vo.json), so a re-cut
// voice re-times the picture. Tablet positions are the screenshot's pixels (2560 x 1600).
import { defineFilm, type ShotSpec } from '@engine/film';
import { Captions } from '@kit/overlays';
import vo from './data/vo.json';
import config from './film.json';
import { cues } from './sfx/cues';

type XY = [number, number];
type T = number | string; // seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4')
interface View { at: XY; zoom: number }

interface BoardScene { id: string; board: string; at: Record<string, T>; params?: Record<string, unknown> }
interface TabletScene {
  id: string;
  shot: string;
  view: View;
  rings?: { at: XY; r?: number; w?: number; h?: number; from?: T; to?: T }[];
  labels?: { at: XY; text: string; from?: T; to?: T; below?: boolean }[];
  chips?: { text: string; at: XY; from?: T; to?: T; strike?: T; accent?: boolean }[];
}
type SceneDir = BoardScene | TabletScene;

const WHOLE: View = { at: [1280, 800], zoom: 1 };

const SCENES: SceneDir[] = [
  { id: 'open', board: 'title', at: { title: 0.3, cheats: '@nobody', brace: '@Brace', lot: '@lot' } },
  {
    id: 'face', shot: '03-face-check', view: { at: [1150, 860], zoom: 1.3 },
    rings: [{ at: [740, 860], r: 380, from: '@Exactly' }],
    labels: [
      { at: [740, 480], text: 'Exactly one face', from: '@Exactly', to: '@Blink' },
      { at: [740, 480], text: 'Blink or turn, when it asks', from: '@Blink', to: '@compares' },
      { at: [740, 480], text: 'Compared with your registered photo', from: '@compares' },
    ],
  },
  { id: 'proctor', board: 'camera', at: { three: '@three', stays: '@stays', noface: '@no face', two: '@two', head: '@head', looking: '@Looking', encouraged: '@Encouraged' } },
  { id: 'politely', board: 'note', at: { never: '@never', tells: '@tells', politely: '@Politely' } },
  {
    id: 'kiosk', shot: '06-writing-handwriting', view: { at: [1900, 800], zoom: 0.78 },
    chips: [
      { text: 'One app', at: [0.79, 0.2], from: '@one app', accent: true },
      { text: 'Home screen', at: [0.79, 0.33], from: '@home', strike: '@home+0.45' },
      { text: 'Notifications', at: [0.79, 0.46], from: '@notifications', strike: '@notifications+0.45' },
      { text: 'Screenshots', at: [0.79, 0.59], from: '@screenshots', strike: '@screenshots+0.45' },
      { text: 'Left the app? They know.', at: [0.765, 0.73], from: '@Leave' },
    ],
  },
  { id: 'pen', board: 'chain', at: { every: '@Every', paired: '@paired', seat: '@seat', accidentally: '@accidentally', wanders: '@wanders', exactly: '@exactly' } },
  { id: 'bluetooth', board: 'hall', at: { listen: '@listen', earbuds: '@Earbuds', stay: '@stay', note: '@note', pointer: '@pointer' } },
  { id: 'phones', board: 'hall', params: { phones: true }, at: { nobody: '@nobody', invigilators: '@invigilators', phonenear: '@phone near', stands: '@stands' } },
  { id: 'credits', board: 'timer', at: { freezes: '@freezes', crashes: '@crashes', spare: '@spare', back: '@back', automatically: '@Automatically', forms: '@forms' } },
  { id: 'penreport', board: 'penreport', at: { pen: '@Pen', tap: '@Tap', pauses: '@pauses', comes: '@comes' } },
  { id: 'ceiling', board: 'ceiling', at: { failures: '@failures', staring: '@Staring', yours: '@yours' } },
  { id: 'why', board: 'calm', at: { why: '@why', marks: '@marks', same: '@Same', rules: '@rules', everyone: '@everyone' } },
  { id: 'marking', board: 'script', at: { person: '@person', booklet: '@booklet', favourites: '@favourites', grudges: '@grudges', answers: '@answers' } },
  { id: 'end', board: 'end', at: { so: '@So', just: '@just', mark: '@exam+0.7' } },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Scene time (s from the scene's start) of a T: '@first words' is when the voice starts saying them. */
function timeIn(sceneId: string, t: T): number {
  const span = vo.scenes.find((s) => s.id === sceneId)!;
  if (typeof t === 'number') return t;
  const m = /^@(.+?)([+-][\d.]+)?$/.exec(t);
  if (!m) throw new Error(`${sceneId}: bad time '${t}'`);
  const want = m[1]!.split(/\s+/).map(norm);
  const words = vo.lines.filter((l) => l.scene === sceneId).flatMap((l) => l.words);
  const i = words.findIndex((_, k) => want.every((w, j) => norm(words[k + j]?.w ?? '') === w));
  if (i < 0) throw new Error(`${sceneId}: the voice never says '${m[1]}'`);
  return words[i]!.start - span.start + Number(m[2] ?? 0);
}

const TIMES = new Set(['from', 'to', 'strike']);
const resolve = (id: string, o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, TIMES.has(k) && v !== undefined ? timeIn(id, v as T) : v]));

function shots(): ShotSpec[] {
  let prevView = { ...WHOLE, zoom: 0.94 };
  return SCENES.map((d, k): ShotSpec => {
    const span = vo.scenes.find((s) => s.id === d.id);
    if (!span) throw new Error(`no scene '${d.id}' in data/vo.json`);
    const first = k === 0, last = k === SCENES.length - 1;
    const common = { id: d.id, start: span.start, end: span.end, transition: first ? undefined : ('xfade' as const) };
    if ('board' in d) {
      return {
        ...common,
        scene: () => import('./scenes/board'),
        params: {
          kind: d.board,
          at: Object.fromEntries(Object.entries(d.at).map(([n, t]) => [n, timeIn(d.id, t)])),
          ...d.params,
          exit: last ? 'fade' : 'none',
          exitDur: 1.2,
        },
      };
    }
    const view = { from: prevView, to: d.view, viewDur: 1.3 };
    prevView = d.view;
    return {
      ...common,
      scene: () => import('./scenes/tablet'),
      params: {
        src: `assets/shots/${d.shot}.png`,
        view,
        pen: [[0, 'rest']],
        rings: (d.rings ?? []).map((r) => resolve(d.id, r)),
        labels: (d.labels ?? []).map((l) => resolve(d.id, l)),
        chips: (d.chips ?? []).map((c) => resolve(d.id, c)),
      },
    };
  });
}

const HANKEN = [400, 500, 600, 700, 800].map((weight) => ({ family: `Hanken-${weight}`, url: `fonts/HankenGrotesk-${weight}.ttf`, weight }));

export default defineFilm({
  ...config,
  // Slate's own face (the app's brand type) for every headline, label and caption
  fonts: { faces: [...HANKEN.map((f) => ({ ...f, role: 'display' })), ...HANKEN.map((f) => ({ ...f, family: `${f.family}-ui`, role: 'ui' }))], replace: ['display', 'ui'] },
  scenes: shots(),
  sfx: { cues },
  overlays: [
    {
      // captions for a phone on mute: whole phrases, each word lit as it is spoken
      id: 'captions', scene: Captions,
      params: { style: 'karaoke', pill: false, maxWords: 10, maxChars: 52, size: 46, weight: 700, box: true, dim: 0.5, position: 'bottom', hold: 0.5 },
    },
  ],
});
