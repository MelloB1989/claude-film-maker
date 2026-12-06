// Slate, for students: everything we do so that nobody cheats, and why that is good for them. About two minutes, dry
// and kind: a deadpan narrator lists the lengths the exam goes to, each one only as far as the software really goes,
// and a warm second voice lands the point.
//
// The look is Slate's night (the landing page's hero: scenes/night.ts) under real 3D: the tablet with the app's own
// screens, the exam hall in perspective, the pen-tablet-seat chain, the booklet whose name becomes a number
// (scenes/studio.ts), extruded type for the punchlines (Hero3D, Logo3D), glass chips and cards beside them
// (scenes/board.ts). Each shot is a Stack: the night, the 3D, the glass.
//
// One scene per line of the narration (data/script.json); a punchline cuts to its own shot. Every moment is named by
// the word it lands on ('@stays': when the narrator says "stays"), resolved from the voice's measured words
// (data/vo.json), so a re-cut voice re-times the picture. Tablet positions are the screenshot's pixels (2560 x 1600).
import { defineFilm, type ShotSpec } from '@engine/film';
import { Captions } from '@kit/overlays';
import { Hero3D, Logo3D } from '@kit/3d';
import { Stack } from '@kit/stack';
import vo from './data/vo.json';
import config from './film.json';
import { cues } from './sfx/cues';

type T = number | string; // seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4')
type V3 = [number, number, number];
type Layer = { scene: unknown; params?: Record<string, unknown>; start?: number; end?: number; fade?: number; blend?: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const span = (id: string) => {
  const s = vo.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`no scene '${id}' in data/vo.json`);
  return s;
};

/** Scene time (s from the scene's start) of a T: '@first words' is when the voice starts saying them. */
function timeIn(sceneId: string, t: T): number {
  if (typeof t === 'number') return t;
  const m = /^@(.+?)([+-][\d.]+)?$/.exec(t);
  if (!m) throw new Error(`${sceneId}: bad time '${t}'`);
  const want = m[1]!.split(/\s+/).map(norm);
  const words = vo.lines.filter((l) => l.scene === sceneId).flatMap((l) => l.words);
  const i = words.findIndex((_, k) => want.every((w, j) => norm(words[k + j]?.w ?? '') === w));
  if (i < 0) throw new Error(`${sceneId}: the voice never says '${m[1]}'`);
  return words[i]!.start - span(sceneId).start + Number(m[2] ?? 0);
}

const studio = () => import('./scenes/studio');
const board = () => import('./scenes/board');
const night = () => import('./scenes/night');

/** A shot of a scene, from `from` to `to` (scene times; default the whole scene). Its moments are in shot time. */
interface ShotDir {
  scene: string;
  from?: T;
  to?: T;
  transition?: 'xfade' | 'cut' | 'dip' | { kind: string; pre?: number; post?: number };
  mood?: number;
  layers: (at: (t: T) => number) => Layer[];
}

/** Moments named '@words' → shot seconds. */
const ats = (at: (t: T) => number, o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, at(v)]));
const times = (at: (t: T) => number, o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (k === 'from' || k === 'to' || k === 'strike') && v !== undefined ? at(v as T) : v]));
const keys = (at: (t: T) => number, ks: [T, V3, V3, number?][]) => ks.map(([t, pos, target, fov]) => ({ t: at(t), pos, target, ...(fov ? { fov } : {}) }));
// titles stay inside the title-safe area at rest: a modest size, a nearly frontal angle (no curl), a gentle push
// The app's screens, each with the height (shot px) of its header band, which studio.ts paints out: it carries the
// institution's crest and name, and the signed-in student's name, none of which belongs in a public film.
const FACE = { src: 'assets/shots/03-face-check.png', band: 170 };
const WRITING = { src: 'assets/shots/w2-01-writing.png', band: 0, paint: [[205, 46, 275, 44]] }; // the 6 Dec bench shot: new bars, a fixture student, no crest
const hero = (o: Record<string, unknown>): Layer => ({ scene: Hero3D, params: { background: 'none', spot: 0, emphasisColor: 'accent2', rimColor: 'accent', sweep: true, pulse: 0, az: -6, el: 3, cameraAmount: 0.5, glow: 3, ...o } });

const SHOTS: ShotDir[] = [
  {
    scene: 'open', to: "@It's-0.12", mood: 0,
    layers: (at) => [hero({ lines: [{ text: 'Everything we do', at: 0.35 }, { text: 'so that nobody cheats.', at: at('@so') }], size: 118, leading: 1.18, reveal: 'rise', emphasis: ['cheats.'], camera: 'push', exit: 'fade' })],
  },
  {
    scene: 'open', from: "@It's-0.12", transition: 'cut', mood: 0.4,
    layers: (at) => [hero({ lines: [{ text: 'It’s a lot.', at: at('@lot-0.25') }], size: 190, reveal: 'slam', emphasis: ['lot.'], camera: 'push' })],
  },
  {
    scene: 'face', mood: 1, transition: 'dip',
    layers: (at) => [{
      scene: studio, params: {
        kind: 'tablet', ...FACE, pose: { rx: -4, ry: -8 },
        camera: keys(at, [[0, [0.9, 0.35, 4.2], [0, 0, 0]], ['@Exactly', [0.3, 0.14, 3.2], [-0.02, 0.02, 0]], ['@compares+2', [0.2, 0.1, 3.05], [-0.02, 0.0, 0]]]),
        rings: [{ at: [740, 860], r: 380, from: at('@Exactly') }],
        labels: [
          { at: [740, 1350], text: 'Exactly one face', from: at('@Exactly'), to: at('@Blink') },
          { at: [740, 1350], text: 'Blink or turn, when it asks', from: at('@Blink'), to: at('@compares') },
          { at: [740, 1350], text: 'Compared with your registered photo', from: at('@compares') },
        ],
        at: {},
      },
    }],
  },
  {
    scene: 'proctor', mood: 2,
    layers: (at) => [
      { scene: studio, params: { kind: 'tablet', ...WRITING, pose: { rx: -5, ry: 20 }, camLed: true, at: ats(at, { three: '@three', stays: '@stays' }), camera: keys(at, [[0, [0.75, -0.62, 3.5], [0.5, 0.12, 0]], ['@three-0.4', [0.6, -0.3, 2.9], [0.4, 0.2, 0]], ['@three+0.7', [0.2, 0.62, 1.05], [0.02, 0.5, 0]], ['@stays+0.6', [0.24, 0.6, 1.2], [0.02, 0.48, 0]], ['@notices+0.3', [0.65, 0.2, 3.3], [0.48, 0.05, 0]], ['@Encouraged+1.5', [0.65, 0.18, 3.15], [0.48, 0.05, 0]]]) } },
      { scene: board, params: { kind: 'proctorChips', background: 'none', at: ats(at, { three: '@three', stays: '@stays', noface: '@no face', two: '@two', head: '@head', looking: '@Looking', encouraged: '@Encouraged' }) } },
    ],
  },
  {
    scene: 'politely', to: '@Politely-0.1', mood: 2.5,
    layers: (at) => [
      hero({ lines: [{ text: 'It never stops', at: at('@never') }, { text: 'your exam.', at: at('@your') }], size: 118, leading: 1.18, reveal: 'rise', camera: 'drift' }),
      { scene: board, params: { kind: 'noteCard', background: 'none', at: ats(at, { tells: '@tells' }) } },
    ],
  },
  {
    scene: 'politely', from: '@Politely-0.1', transition: 'cut', mood: 2.9,
    layers: (at) => [hero({ lines: [{ text: 'Politely.', at: at('@Politely') }], size: 190, reveal: 'tip', emphasis: ['Politely.'], camera: 'push' })],
  },
  {
    scene: 'kiosk', mood: 3, transition: { kind: 'xfade', pre: 0.2, post: 0.24 },
    layers: (at) => [{
      scene: studio, params: {
        kind: 'tablet', ...WRITING, pose: { rx: -84, ry: 0, rz: 6 },
        camera: keys(at, [[0, [0.35, 3.9, 1.2], [0.55, 0, 0.05]], ['@Leave+1.5', [0.5, 3.3, 0.9], [0.55, 0, 0.05]]]),
        chips: [
          { text: 'One app', at: [0.8, 0.2], from: '@one app', accent: true },
          { text: 'Home screen', at: [0.8, 0.33], from: '@home', strike: '@home+0.45' },
          { text: 'Notifications', at: [0.8, 0.46], from: '@notifications', strike: '@notifications+0.45' },
          { text: 'Screenshots', at: [0.8, 0.59], from: '@screenshots', strike: '@screenshots+0.45' },
          { text: 'Left the app? They know.', at: [0.78, 0.74], from: '@Leave' },
        ].map((c) => times(at, c)),
        at: {},
      },
    }],
  },
  {
    scene: 'pen', mood: 4,
    layers: (at) => [
      { scene: studio, params: { kind: 'chain', ...WRITING, at: ats(at, { every: '@Every', paired: '@paired', seat: '@seat', accidentally: '@accidentally', wanders: '@wanders', exactly: '@exactly' }), camera: keys(at, [[0, [-0.4, 0.75, 3.9], [0, 0, -0.1]], ['@accidentally', [-0.7, 0.55, 3.0], [-0.5, 0, 0]], ['@exactly', [0.0, 0.6, 3.2], [0.3, 0, -0.2]], ['@came+1', [0.9, 0.55, 2.2], [1.15, -0.02, -0.3]]]) } },
      { scene: board, params: { kind: 'chainCard', background: 'none', at: ats(at, { exactly: '@exactly' }) } },
    ],
  },
  {
    scene: 'bluetooth', mood: 5,
    layers: (at) => [
      { scene: studio, params: { kind: 'hall', ...WRITING, fstop: 2.4, rim: 1.2, softbox: 0.3, key: 0.35, at: ats(at, { listen: '@listen', earbuds: '@Earbuds', stay: '@stay', note: '@note', pointer: '@pointer' }), camera: keys(at, [[0, [-2.9, 0.42, 2.9], [0.2, 0.0, -0.6]], ['@listen', [-2.3, 0.62, 2.6], [0.4, -0.05, -0.2]], ['@Earbuds', [-1.3, 0.95, 2.4], [0.6, -0.05, 0.2]], ['@note', [-0.55, 0.8, 1.9], [0.75, 0, 0.3]], ['@proof+1', [-0.4, 0.74, 1.75], [0.75, 0, 0.3]]]) } },
      { scene: board, params: { kind: 'hallCards', background: 'none', at: ats(at, { note: '@note', pointer: '@pointer' }) } },
    ],
  },
  {
    scene: 'phones', mood: 5.6,
    layers: (at) => [
      { scene: studio, params: { kind: 'hall', phones: true, ...WRITING, fstop: 2.4, rim: 1.2, softbox: 0.3, key: 0.35, at: ats(at, { invigilators: '@invigilators', phonenear: '@phone near' }), camera: keys(at, [[0, [2.4, 2.3, 3.0], [0.2, -0.2, -0.3]], ['@invigilators', [2.2, 1.6, 2.8], [0.4, -0.1, -0.1]], ['@phone near', [1.7, 1.05, 2.4], [0.7, 0, -0.15]], ['@out+1', [1.5, 0.9, 2.05], [0.85, 0, -0.2]]]) } },
      { scene: board, params: { kind: 'hallCards', phones: true, background: 'none', at: ats(at, { nobody: '@nobody', invigilators: '@invigilators', phonenear: '@phone near', stands: '@stands' }) } },
    ],
  },
  {
    scene: 'credits', mood: 6,
    layers: (at) => [
      { scene: studio, params: { kind: 'tablet', ...WRITING, pose: { rx: -6, ry: 24 }, camera: keys(at, [[0, [-0.7, -0.35, 3.7], [0.66, 0.05, 0]], ['@forms+1', [0.2, -0.05, 3.35], [0.66, 0, 0]]]), at: {} } },
      { scene: board, params: { kind: 'timerRight', background: 'none', at: ats(at, { freezes: '@freezes', crashes: '@crashes', spare: '@spare', back: '@back', automatically: '@Automatically', forms: '@forms' }) } },
    ],
  },
  {
    scene: 'penreport', mood: 6.5,
    layers: (at) => [
      { scene: studio, params: { kind: 'tablet', ...WRITING, pose: { rx: -5, ry: 12 }, pauseAt: at('@pauses'), camera: keys(at, [[0, [1.3, 1.25, 3.3], [0.5, -0.05, 0]], ['@comes+1', [0.8, 0.55, 3.0], [0.48, 0, 0]]]), at: {} } },
      { scene: board, params: { kind: 'penPill', background: 'none', at: ats(at, { pen: '@Pen', tap: '@Tap', comes: '@comes' }) } },
    ],
  },
  {
    scene: 'ceiling', to: '@Staring-0.1', mood: 7,
    layers: (at) => [{ scene: board, params: { kind: 'ceiling', background: 'none', at: ats(at, { failures: '@failures' }) } }],
  },
  {
    scene: 'ceiling', from: '@Staring-0.1', transition: 'cut', mood: 7.4,
    layers: (at) => [hero({ lines: [{ text: 'Staring at the ceiling', at: at('@Staring') }, { text: 'is all yours.', at: at('@all') }], size: 118, leading: 1.18, reveal: 'rise', emphasis: ['ceiling'], el: -8, camera: 'drift' })],
  },
  {
    scene: 'why', mood: 8,
    layers: (at) => [
      hero({ lines: [{ text: 'So your marks', at: at('@marks-0.5') }, { text: 'mean something.', at: at('@mean') }], size: 118, leading: 1.18, reveal: 'rise', emphasis: ['something.'], emphasisColor: 'accent', camera: 'push' }),
      { scene: board, params: { kind: 'calmChips', background: 'none', at: ats(at, { same: '@Same', rules: '@rules', everyone: '@everyone' }) } },
    ],
  },
  {
    scene: 'marking', mood: 9,
    layers: (at) => [
      { scene: studio, params: { kind: 'booklet', fstop: 2.4, at: ats(at, { booklet: '@booklet', person: '@person' }), camera: keys(at, [[0, [0.2, 1.5, 3.3], [0.05, -0.1, 0]], ['@booklet', [0.15, 1.25, 2.75], [0.05, -0.08, 0]], ['@answers+1', [0.1, 1.2, 2.6], [0.05, -0.08, 0]]]) } },
      { scene: board, params: { kind: 'scriptChips', background: 'none', at: ats(at, { person: '@person', favourites: '@favourites', grudges: '@grudges', answers: '@answers' }) } },
    ],
  },
  {
    scene: 'end', to: '@exam+2.4', mood: 10,
    layers: (at) => [hero({ lines: [{ text: 'So…', at: at('@So') }, { text: 'just write the exam.', at: at('@just') }], size: 128, leading: 1.18, reveal: 'rise', emphasis: ['exam.'], camera: 'push' })],
  },
  {
    scene: 'end', from: '@exam+2.4', transition: 'xfade', mood: 10.5,
    layers: () => [{ scene: Logo3D, params: { background: 'none', spot: 0, name: 'Slate', reveal: 'rise', logoSize: 0.3, landAt: 0.8, sway: 6, rimColor: 'accent', exit: 'fade', exitDur: 1 } }],
  },
];

function shots(): ShotSpec[] {
  return SHOTS.map((d, k): ShotSpec => {
    const sp = span(d.scene);
    const a = d.from === undefined ? 0 : timeIn(d.scene, d.from);
    const b = d.to === undefined ? sp.end - sp.start : timeIn(d.scene, d.to);
    const at = (t: T) => timeIn(d.scene, t) - a;
    const id = SHOTS.some((x, j) => j < k && x.scene === d.scene) ? `${d.scene}-2` : d.scene;
    const first = k === 0, last = k === SHOTS.length - 1;
    return {
      id,
      start: sp.start + a,
      end: sp.start + b,
      transition: first ? undefined : d.transition ?? 'xfade',
      scene: Stack,
      params: {
        layers: [{ scene: night, params: { mood: d.mood ?? k } }, ...d.layers(at)],
        ...(last ? { exit: 'fade' } : {}),
      },
    } as ShotSpec;
  });
}

const HANKEN = [400, 500, 600, 700, 800].map((weight) => ({ family: `Hanken-${weight}`, url: `fonts/HankenGrotesk-${weight}.ttf`, weight }));

export default defineFilm({
  ...config,
  // Slate's own face (the app's brand type) for every headline, label and caption, the 3D type included
  fonts: { faces: [...HANKEN.map((f) => ({ ...f, role: 'display' })), ...HANKEN.map((f) => ({ ...f, family: `${f.family}-ui`, role: 'ui' }))], replace: ['display', 'ui'] },
  scenes: shots(),
  sfx: { cues },
  overlays: [
    {
      // captions for a phone on mute: whole phrases, each word lit as it is spoken, on a dark plate
      id: 'captions', scene: Captions,
      params: { style: 'karaoke', pill: false, maxWords: 10, maxChars: 52, size: 44, weight: 700, box: true, dim: 0.5, position: 'bottom', hold: 0.5 },
    },
  ],
});
