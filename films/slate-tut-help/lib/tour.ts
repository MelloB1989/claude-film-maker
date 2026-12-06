// Turns a film's scene directives (tour.ts) and its measured voice (data/vo.json) into shots. Shared by the series' films.
//
// A scene of the narration is one or more shots (one per screenshot, cut as the app's screen changes); their windows and
// every time in them come from the voice's measured words, named by the word they land on ('@eraser': when the voice
// says "eraser"), so a re-cut voice re-times the picture. Positions are the screenshot's pixels (2560 x 1600).
// The sting fills the voice's lead-in; the end card fills its tail.
import type { ShotSpec } from '@engine/film';
import { Stack } from '@kit/stack';
import { Hero3D } from '@kit/3d';

/** The series' ground: a deep night with an indigo / periwinkle / plum mesh drifting slowly under everything. */
export const mesh = (_intensity = 1) => ({ scene: () => import('../scenes/night'), params: {} });

export type XY = [number, number];
/** Seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4'). */
export type T = number | string;
export interface View { at: XY; zoom: number }
export interface SceneDir {
  id: string;
  shots: [T, string][];
  view: View;
  pen?: ([T, number, number, boolean] | [T, 'rest'])[];
  rings?: { at: XY; r?: number; w?: number; h?: number; from?: T; to?: T }[];
  labels?: { at: XY; text: string; from?: T; to?: T; below?: boolean }[];
  ink?: { text: string; at: XY; size: number; from: T; to: T };
  palm?: { at: XY; from: T };
}
export interface VO {
  duration: number;
  scenes: { id: string; start: number; end: number }[];
  lines: { scene: string; words: { w: string; start: number; end: number }[] }[];
}

const WHOLE: View = { at: [1280, 800], zoom: 1 };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function build(o: {
  vo: VO; n: number; title: string; scenes: SceneDir[]; shotFile: (key: string) => string;
  recap: string[]; recapAt?: T[]; emphasis?: string[];
}) {
  const { vo } = o;
  /** Scene time (s from the scene's start) of a T. */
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
  const resolve = (id: string, r: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, (k === 'from' || k === 'to') && v !== undefined ? timeIn(id, v as T) : v]));

  const out: ShotSpec[] = [];
  const first = vo.scenes[0]!, last = vo.scenes.at(-1)!;
  const voiceEnd = Math.max(...vo.lines.flatMap((l) => l.words.map((w) => w.end)));
  const endStart = voiceEnd + 0.9; // the last picture stays a moment after the last word
  // the voice starts after the lead-in: the sting plays over it
  const voiceStart = Math.min(...vo.lines.flatMap((l) => l.words.map((w) => w.start)));
  const stingEnd = Math.max(2.6, voiceStart - 0.3);
  out.push({
    id: 'sting', scene: Stack, start: 0, end: stingEnd,
    params: { layers: [mesh(0.9), { scene: Hero3D, params: { text: 'Slate', size: 230, weight: 800, reveal: 'rise', delay: 0.35, sweep: true, az: -6, camera: 'push', fstop: 4, exit: 'fade', exitDur: 0.4 } }, { scene: () => import('../scenes/sting'), params: { n: o.n, title: o.title } }] },
  });

  let prevView: View = { ...WHOLE, zoom: 0.94 };
  let prevPen: [number, number, number, boolean] | [number, 'rest'] = [0, 'rest'];
  for (const d of o.scenes) {
    const span = vo.scenes.find((s) => s.id === d.id);
    if (!span) throw new Error(`no scene '${d.id}' in data/vo.json`);
    const pen = (d.pen ?? []).map((k) => [timeIn(d.id, k[0]), ...k.slice(1)] as [number, number, number, boolean] | [number, 'rest']);
    pen.unshift(prevPen[1] === 'rest' ? [0, 'rest'] : [0, prevPen[1], prevPen[2] as number, false]);
    prevPen = pen.at(-1)!;
    const scene = {
      view: { from: prevView, to: d.view, viewDur: 1.3 },
      pen,
      rings: (d.rings ?? []).map((r) => resolve(d.id, r)),
      labels: (d.labels ?? []).map((l) => resolve(d.id, l)),
      ink: d.ink && resolve(d.id, d.ink),
      palm: d.palm && resolve(d.id, d.palm),
    };
    prevView = d.view;
    // the first scene's window starts at 0 (the lead-in); its picture comes in after the sting
    const sceneStart = d.id === first.id ? stingEnd : span.start;
    const starts = d.shots.map(([t]) => timeIn(d.id, t));
    d.shots.forEach(([, key], k) => {
      const start = k === 0 ? sceneStart : span.start + starts[k]!;
      const end = k + 1 < d.shots.length ? span.start + starts[k + 1]! : d === o.scenes.at(-1) ? endStart : span.end;
      if (d.id === 'intro') { // the chapter card: the film's title in extruded type (one card, whatever the shot list says)
        if (k) return;
        out.push({
          id: 'intro', scene: Stack, start, end: d === o.scenes.at(-1) ? endStart : span.end, transition: 'xfade',
          params: { layers: [mesh(0.85), { scene: Hero3D, params: { text: o.title, size: 170, weight: 800, reveal: 'rise', delay: 0.3, sweep: true, az: -5, emphasis: o.emphasis ?? [], camera: 'push', fstop: 4, exit: 'fade', exitDur: 0.5 } }] },
        });
        return;
      }
      out.push({
        id: k ? `${d.id}-${k + 1}` : d.id,
        scene: Stack,
        start, end,
        transition: k === 0 ? 'xfade' : 'cut',
        params: { layers: [mesh(0.8), { scene: () => import('../scenes/tablet3d'), params: { src: `assets/shots/${o.shotFile(key)}.png`, offset: k === 0 ? sceneStart - span.start : starts[k], ...scene } }] },
      });
    });
  }
  const tail = vo.duration - endStart;
  out.push({
    id: 'end', scene: Stack, start: endStart, end: vo.duration, transition: 'xfade',
    params: { layers: [mesh(0.9), { scene: () => import('../scenes/endcard'), params: { n: o.n, recap: o.recap, at: o.recap.map((_, i) => 0.7 + i * Math.min(0.9, (tail - 2.4) / Math.max(1, o.recap.length))) } }] },
  });
  return { shots: out, stingEnd, endStart };
}
