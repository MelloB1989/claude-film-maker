// Turns a film's storyboard (one SceneDir per scene of the narration, in data/script.json) into the engine's shots.
// Shared by every film of the Slate guide (copied into each film's folder, like series.ts). A scene is the series sting,
// the end card, or one or more tablet shots, one per screenshot, cut as the app's screen changes. Every time is anchored
// to a word of the voice ('@eraser': when the voice says "eraser", '@two words+0.4'), read from the voice's measured
// words (data/vo.json, film-edit), so a re-cut voice re-times the picture. Positions are the screenshot's pixels
// (2560 x 1600).
import { PAL } from './pal';
import { SERIES } from './series';
import { planCamera } from './camera';
import HLPAD from '../data/hlpad.json';
import { PlateShot } from '@kit/anime/plateshot';

// VITE_LAYER=screen renders the screen layer alone (2560 x 1600, no frame, background, captions or labels): a Blender
// tablet's screen (scenes/screen.ts). Without it, the plain flat product look in the same palette.
const LAYER = (import.meta as unknown as { env?: { VITE_LAYER?: string } }).env?.VITE_LAYER;
const SCREEN = LAYER === 'screen';
// default: the composite (the Blender plates of the open, screen and end shots, with titles, labels and captions as overlays);
// VITE_LAYER=flat: the flat 2D fallback look
const COMP = LAYER !== 'screen' && LAYER !== 'flat';
import type { FilmSpec, ShotSpec } from '@engine/film';
import type { Cue, SceneCues } from '../../../app/src/sfx/cue';

export type XY = [number, number];
export type T = number | string; // seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4')
export interface View { at: XY; zoom: number }
export interface SceneDir {
  id: string;
  /** The series sting (this scene's voice plays over it). */
  sting?: boolean;
  /** The end card: what to remember, each line landing on a word. */
  end?: { recap: string[]; at: T[] };
  shots?: [T, string][];
  view?: View;
  pen?: ([T, number, number, boolean] | [T, 'rest'])[];
  rings?: { at: XY; r?: number; w?: number; h?: number; from?: T; to?: T }[];
  labels?: { at: XY; text: string; from?: T; to?: T; below?: boolean }[];
  ink?: { text: string; at: XY; size: number; from: T; to: T };
  palm?: { at: XY; from: T };
}
interface VOData {
  duration: number;
  scenes: { id: string; start: number; end: number }[];
  lines: { scene: string; words: { w: string; start: number; end: number }[] }[];
}

export const WHOLE: View = { at: [1280, 800], zoom: 1 };
/** A cross-fade, kept within a quarter of the incoming shot's window (the engine's rule). */
const xfade = (len: number) => ({ kind: 'xfade' as const, pre: Math.min(0.2, 0.24 * len), post: Math.min(0.2, 0.24 * len) });
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function buildFilm(o: {
  config: Record<string, unknown>;
  vo: VOData;
  n: number;
  title: string;
  scenes: SceneDir[];
}): FilmSpec {
  const { vo } = o;
  /** Scene time (s from the scene's start) of a T: '@first words' is when the voice starts saying them. */
  const timeIn = (sceneId: string, t: T): number => {
    const span = vo.scenes.find((s) => s.id === sceneId)!;
    if (typeof t === 'number') return t;
    const m = /^@(.+?)([+-][\d.]+)?$/.exec(t);
    if (!m) throw new Error(`${sceneId}: bad time '${t}'`);
    const want = m[1]!.split(/\s+/).map(norm);
    const words = vo.lines.filter((l) => l.scene === sceneId).flatMap((l) => l.words);
    const i = words.findIndex((_, k) => want.every((w, j) => norm(words[k + j]?.w ?? '') === w));
    if (i < 0) throw new Error(`${sceneId}: the voice never says '${m[1]}'`);
    return words[i]!.start - span.start + Number(m[2] ?? 0);
  };
  const resolve = (id: string, r: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, (k === 'from' || k === 'to') && v !== undefined ? timeIn(id, v as T) : v]));

  const out: ShotSpec[] = [];
  const cues: Record<string, SceneCues> = {};
  /** Sounds on a scene's moments (scene seconds), under the scene's first shot: the sheet takes absolute times. */
  const sounds = (id: string, start: number, items: [string, number, string, number?][]) => {
    cues[id] = () => items.map(([sound, t, anchor, gain]) => ({ sound, t: start + t, anchor: `${id}:${anchor}`, ...(gain ? { gain } : {}) }) as Cue);
  };
  let prevPen: [number, number, number, boolean] | [number, 'rest'] = [0, 'rest'];
  let first = true;
  for (const d of o.scenes) {
    const span = vo.scenes.find((s) => s.id === d.id);
    if (!span) throw new Error(`no scene '${d.id}' in data/vo.json`);
    if (d.sting) {
      out.push(SCREEN
        ? { id: 'open', scene: () => import('../scenes/screen'), start: span.start, end: span.end, params: { blank: true } }
        : { id: d.id, scene: () => import('../scenes/card'), start: span.start, end: span.end, params: { num: o.n, title: o.title, background: PAL.canvas } });
      first = false;
      continue;
    }
    if (d.end) {
      sounds(d.id, span.start, d.end.at.map((t, i) => ['chime_land', timeIn(d.id, t), `recap${i}`, -2 * i] as [string, number, string, number]));
      out.push(SCREEN
        ? { id: 'end', scene: () => import('../scenes/screen'), start: span.start, end: span.end, params: { blank: true } }
        : {
          id: d.id, scene: () => import('../scenes/recap'), start: span.start, end: span.end,
          params: { num: o.n, recap: d.end.recap, at: d.end.at.map((t) => timeIn(d.id, t)), background: PAL.canvas },
        });
      continue;
    }
    const pen = (d.pen ?? []).map((k) => [timeIn(d.id, k[0]), ...k.slice(1)] as [number, number, number, boolean] | [number, 'rest']);
    // the pen goes on from where the last scene left it
    pen.unshift(prevPen[1] === 'rest' ? [0, 'rest'] : [0, prevPen[1], prevPen[2] as number, false]);
    prevPen = pen.at(-1)!;
    const scene = {
      pen,
      rings: (d.rings ?? []).map((r) => resolve(d.id, r)),
      labels: (d.labels ?? []).map((l) => resolve(d.id, l)),
      ink: d.ink && resolve(d.id, d.ink),
    };
    const shots = d.shots ?? [];
    {
      // a tick as each ring lights, a tap where the pen touches down, the pen's scratch while it writes
      const items: [string, number, string, number?][] = [];
      scene.rings.forEach((r, i) => { if (typeof r.from === 'number') items.push(['ui_tick', r.from, `ring${i}`]); });
      pen.forEach((k, i) => {
        if (k[1] === 'rest' || !k[3] || k[0] <= 0) return;
        const prev = pen[i - 1];
        if (!(prev && prev[1] !== 'rest' && prev[3])) items.push(['pen_tap', k[0], `tap${i}`]);
      });
      if (scene.ink) items.push(['pen_scratch', (scene.ink as { from: number }).from, 'ink']);
      items.sort((a, b) => a[1] - b[1]);
      if (items.length) sounds(d.id, span.start, items);
    }
    const starts = shots.map(([t]) => timeIn(d.id, t));
    // each highlight knows the screenshot it is drawn on (for the box's padding check: data/hlpad.json)
    scene.rings = scene.rings.map((r) => ({ ...r, src: shots[Math.max(0, starts.findLastIndex((t0) => t0 <= ((r.from as number | undefined) ?? 0) + 0.25))]?.[1] }));
    shots.forEach(([, src], k) => {
      const start = span.start + starts[k]!;
      const end = k + 1 < shots.length ? span.start + starts[k + 1]! : span.end;
      const transition = k === 0 ? ('cut' as const) : { kind: 'xfade' as const, pre: 0.125, post: 0.125 };
      if (SCREEN) {
        const plan = planCamera(scene.rings as never, span.end - span.start);
        const taps = pen.flatMap((q, j) => (q[1] !== 'rest' && q[3] && !(pen[j - 1] && pen[j - 1]![1] !== 'rest' && (pen[j - 1] as [number, number, number, boolean])[3]) ? [{ t: q[0], at: [q[1], q[2]] }] : []));
        out.push({
          id: k ? `${d.id}-${k + 1}` : d.id, scene: () => import('../scenes/screen'), start, end, transition,
          params: {
            src: `assets/shots/${src}.png`, offset: starts[k],
            hl: plan.rings.map((r) => {
              const w = (r as { cw?: number }).cw ?? r.w ?? 2 * (r.r ?? 80), h = (r as { ch?: number }).ch ?? r.h ?? 2 * (r.r ?? 80);
              const key = `${(r as { src?: string }).src}:${Math.round(r.at[0])},${Math.round(r.at[1])}`;
              return { box: [r.at[0] - w / 2, r.at[1] - h / 2, w, h], pad: (HLPAD as Record<string, number[]>)[key] ?? [8, 8, 8, 8], from: r.from, to: r.end };
            }),
            taps, ink: scene.ink,
          },
        });
      } else out.push({
        id: k ? `${d.id}-${k + 1}` : d.id,
        scene: () => import('../scenes/flat'),
        start, end,
        // a new scene is a hard cut; within a scene the app's screen changes with a 0.25 s cross-fade
        transition,
        params: { src: `assets/shots/${src}.png`, offset: starts[k], dur: span.end - span.start, background: PAL.canvas, rings: scene.rings, labels: scene.labels, pen: scene.pen, ink: scene.ink },
      });
      first = false;
    });
  }
  const endc = out.find((s) => s.id === o.scenes.find((d) => d.end)?.id);
  if (COMP) {
    // the composite: the Blender plates (blender/shots open, screen, end: the frames data/camera.json flags as card 'open',
    // none, 'end') with the titles and the captions over them (no labels: the real screen, the push-in and one highlight box)
    const sting = out.find((s) => s.id === o.scenes.find((d) => d.sting)?.id)!;
    const t0 = sting.end, t1 = endc!.start, dur = vo.duration;
    const recapDir = o.scenes.find((d) => d.end)!;
    const plate = (id: string, start: number, end: number) => ({ id, scene: PlateShot, start, end, params: { background: PAL.canvas } });
    return {
      ...(o.config as object),
      scenes: [plate('open', 0, t0), plate('screen', t0, t1), plate('end', t1, dur)],
      post: { bloom: 0, halation: 0, ca: 0, grain: 0, vignette: 0 },
      wordGuard: false,
      sfx: { cues, palette: 'data/sfx_palette.json', transitions: {} },
      overlays: [
        { id: 'captions', scene: () => import('../scenes/caption'), end: t1, params: { size: 36, weight: 500, to: t1 } },
        {
          id: 'titles', scene: () => import('../scenes/titles'),
          params: { num: o.n, title: o.title, openEnd: t0, endStart: t1, recap: recapDir.end!.recap, at: recapDir.end!.at.map((t) => timeIn(recapDir.id, t) + t1), next: SERIES.find((s) => s.n === o.n + 1)?.title ?? null },
        },
      ],
    } as unknown as FilmSpec;
  }
  return {
    ...(o.config as object),
    ...(SCREEN ? { format: { width: 2560, height: 1600 } } : {}),
    scenes: out,
    // flat 2D: no bloom, haze, fringe, grain or vignette
    post: { bloom: 0, halation: 0, ca: 0, grain: 0, vignette: 0 },
    wordGuard: false,
    sfx: { cues, palette: 'data/sfx_palette.json', transitions: {} },
    overlays: SCREEN ? [] : [{ id: 'captions', scene: () => import('../scenes/caption'), end: endc?.start, params: { size: 36, weight: 500, to: endc?.start } }],
  } as unknown as FilmSpec;
}

interface PlaceholderShot { file: string; controls: { name: string; at: XY; w: number; h: number }[] }
/** Where a control is on a screenshot (data/placeholders.json: the box a placeholder draws, retuned to the real shot). */
export function spots(ph: PlaceholderShot[]) {
  const box = (shot: string, name: string) => {
    const c = ph.find((s) => s.file === shot)?.controls.find((k) => k.name === name);
    if (!c) throw new Error(`no control '${name}' on shot '${shot}'`);
    return c;
  };
  return {
    at: (shot: string, name: string): XY => box(shot, name).at,
    /** A ring round the control (padded). */
    ring: (shot: string, name: string, from?: T, to?: T, pad = 24) => {
      const c = box(shot, name);
      return { at: c.at, w: c.w + pad, h: c.h + pad, cw: c.w, ch: c.h, from, to };
    },
    /** A callout over the control (below: under it). */
    label: (shot: string, name: string, text: string, from?: T, to?: T, below = false) => {
      const c = box(shot, name);
      return { at: [c.at[0], c.at[1] + (below ? c.h / 2 : -c.h / 2)] as XY, text, from, to, below };
    },
  };
}
