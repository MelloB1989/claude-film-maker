// Turns a film's scene directives (tour.ts) and its measured voice (data/vo.json) into shots. Shared by the series' films.
//
// A scene of the narration is one or more shots (one per screenshot, crossfaded as the app's screen changes); their
// windows and every time in them come from the voice's measured words, named by the word they land on ('@eraser': when
// the voice says "eraser"), so a re-cut voice re-times the picture. Positions are the screenshot's pixels (2560 x 1600).
// The opening card fills the voice's lead-in; the end card its tail. The camera zooms into a control while it is
// highlighted (flat.ts camAt); a ring in a scene's directives is a highlight, a pen touch-down a tap, a label a label.
import type { ShotSpec } from '@engine/film';
import type { Cam, Hl, Lab, Tap } from '../scenes/flat';
import { K } from './palette';
import { SERIES } from './series';
import hlfix from '../data/hlfix.json';

export type XY = [number, number];
/** Seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4'). */
export type T = number | string;
export interface View { at: XY; zoom: number }
export interface SceneDir {
  id: string;
  shots: [T, string][];
  /** Unused by the flat look (the camera follows the highlights); kept so the directives read as before. */
  view?: View;
  pen?: ([T, number, number, boolean] | [T, 'rest'])[];
  rings?: { at: XY; r?: number; w?: number; h?: number; from?: T; to?: T }[];
  labels?: { at: XY; text: string; from?: T; to?: T; below?: boolean }[];
  ink?: unknown;
  palm?: unknown;
}
export interface VO {
  duration: number;
  scenes: { id: string; start: number; end: number }[];
  lines: { scene: string; words: { w: string; start: number; end: number }[] }[];
}

const CENTRE: XY = [1280, 800];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const MAX_HOLD = 4.5;

export function build(o: {
  vo: VO; n: number; title: string; scenes: SceneDir[]; shotFile: (key: string) => string;
  recap: string[]; recapAt?: T[]; emphasis?: string[];
  /** 'screen': the screen layer (scenes/screen.ts), blank on the cards; default: the plain product look (scenes/flat.ts). */
  layer?: 'screen';
}) {
  const screen = o.layer === 'screen';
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

  const out: ShotSpec[] = [];
  const first = vo.scenes[0]!;
  const voiceEnd = Math.max(...vo.lines.flatMap((l) => l.words.map((w) => w.end)));
  const endStart = voiceEnd + 0.9; // the last picture stays a moment after the last word
  const voiceStart = Math.min(...vo.lines.flatMap((l) => l.words.map((w) => w.start)));
  const stingEnd = Math.max(2.6, voiceStart - 0.3); // the opening card fills the lead-in
  out.push(screen
    ? { id: 'open', scene: () => import('../scenes/screen'), start: 0, end: stingEnd, params: { blank: true } }
    : { id: 'open', scene: () => import('../scenes/card'), start: 0, end: stingEnd, params: { kind: 'open', n: o.n, title: o.title } });

  for (const d of o.scenes) {
    const span = vo.scenes.find((s) => s.id === d.id);
    if (!span) throw new Error(`no scene '${d.id}' in data/vo.json`);
    const sceneStart = d.id === first.id ? stingEnd : span.start;
    const sceneEnd = d === o.scenes.at(-1) ? endStart : span.end;
    const len = sceneEnd - span.start;
    // highlights: the rings, one at a time (each ends where the next begins)
    const hl: Hl[] = (d.rings ?? []).map((r) => {
      const from = r.from === undefined ? 0 : timeIn(d.id, r.from);
      const w = r.w ?? (r.r ?? 60) * 1.5, h = r.h ?? (r.r ?? 60) * 1.5;
      return { box: [r.at[0] - w / 2, r.at[1] - h / 2, w, h] as Hl['box'], from, to: r.to === undefined ? from + MAX_HOLD : timeIn(d.id, r.to) };
    }).sort((a, b) => a.from - b.from);
    hl.forEach((h, i) => { const nx = hl[i + 1]; if (nx) h.to = Math.min(h.to, nx.from); h.to = Math.min(h.to, len); });
    // labels: one at a time too, at most four words
    const labels: Lab[] = (d.labels ?? []).map((l) => {
      if (l.text.replace(/[·,:]/g, ' ').trim().split(/\s+/).length > 4) throw new Error(`${d.id}: label '${l.text}' is over four words`);
      const from = l.from === undefined ? 0 : timeIn(d.id, l.from);
      return { text: l.text, from, to: l.to === undefined ? from + MAX_HOLD : timeIn(d.id, l.to) };
    }).sort((a, b) => a.from - b.from);
    labels.forEach((l, i) => { const nx = labels[i + 1]; if (nx) l.to = Math.min(l.to, nx.from); l.to = Math.min(l.to, len); });
    // taps: where the pen touches down
    const taps: Tap[] = [];
    const pen = (d.pen ?? []).map((k) => [timeIn(d.id, k[0]), ...k.slice(1)] as [number, number, number, boolean] | [number, 'rest']);
    pen.forEach((k, i) => {
      const prev = pen[i - 1];
      if (k[1] === 'rest' || !k[3]) return;
      if (prev && prev[1] !== 'rest' && prev[3]) return;
      taps.push({ t: k[0], at: [k[1], k[2]] });
    });
    // the camera: in on a small control while it is highlighted, held at least 1.5 s, then back out
    const zooms = hl.map((h) => {
      const dm = Math.max(h.box[2], h.box[3]) * K;
      const s = Math.min(2.2, Math.max(1, 560 / dm));
      return { from: h.from, hold: Math.max(h.to, h.from + 1.5), s, at: [h.box[0] + h.box[2] / 2, h.box[1] + h.box[3] / 2] as XY };
    }).filter((z) => z.s >= 1.5);
    const cam: Cam[] = [{ t: 0, s: 1, at: CENTRE }];
    zooms.forEach((z, i) => {
      const last = cam.at(-1)!;
      const ts = Math.max(z.from - 0.35, last.t);
      cam.push({ t: ts, s: last.s, at: last.at }, { t: ts + 0.7, s: z.s, at: z.at }, { t: Math.max(z.hold, ts + 0.7), s: z.s, at: z.at });
      const nx = zooms[i + 1];
      if (!nx || nx.from - 0.35 > z.hold + 0.9) cam.push({ t: Math.max(z.hold, ts + 0.7) + 0.6, s: 1, at: CENTRE });
    });
    const starts = d.shots.map(([t]) => timeIn(d.id, t));
    // each highlight is sized to its control so it never crosses other UI text (data/hlfix.json: hlfix.py)
    hl.forEach((h) => {
      let ki = 0;
      starts.forEach((s, j) => { if (s <= h.from + 1e-6) ki = j; });
      const src = `assets/shots/${o.shotFile(d.shots[ki]![1])}.png`;
      const fx = (hlfix as Record<string, number[]>)[`${src}|${h.box.map((v) => Math.round(v)).join(',')}`];
      if (fx) h.rect = fx as Hl['rect'];
    });
    d.shots.forEach(([, key], k) => {
      const start = k === 0 ? sceneStart : span.start + starts[k]!;
      const end = k + 1 < d.shots.length ? span.start + starts[k + 1]! : sceneEnd;
      out.push({
        id: k ? `${d.id}-${k + 1}` : d.id,
        scene: screen ? () => import('../scenes/screen') : () => import('../scenes/flat'),
        start, end,
        transition: k ? { kind: 'xfade', pre: 0.125, post: 0.125 } : 'cut',
        params: { src: `assets/shots/${o.shotFile(key)}.png`, offset: k === 0 ? sceneStart - span.start : starts[k], cam, hl, labels, taps },
      });
    });
  }
  const tail = vo.duration - endStart;
  const next = SERIES.find((x) => x.n === o.n + 1) ?? null;
  out.push(screen
    ? { id: 'end', scene: () => import('../scenes/screen'), start: endStart, end: vo.duration, params: { blank: true } }
    : {
      id: 'end', scene: () => import('../scenes/card'), start: endStart, end: vo.duration,
      params: { kind: 'end', n: o.n, recap: o.recap, next, at: o.recap.map((_, i) => 0.5 + i * Math.min(0.9, (tail - 2.4) / Math.max(1, o.recap.length))) },
    });
  return { shots: out, stingEnd, endStart };
}
