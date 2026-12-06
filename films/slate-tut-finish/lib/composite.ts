// The composite of a tablet film: three shots (open, screen, end) whose frames come from data/camera.json's `card` runs,
// each a Blender plate (blender/render.py: out/<id>/plates/<shot>/####.exr) with the engine's overlay on it (scenes/overlay.ts):
// the opening title, the labels on the tracked highlight boxes, the end card's list. The captions are the film's overlay.
import type { ShotSpec } from '@engine/film';
import PlateShot from '@kit/anime/plateshot';
import { Stack } from '@kit/stack';
import camera from '../data/camera.json';
import overlays from '../data/overlays.json';
import { SERIES } from './series';

type Item = { kind: string; from: number; to: number; text?: string };

export function compositeShots(o: { n: number; title: string; recap: string[]; recapAt?: number[] }): ShotSpec[] {
  const fps = camera.fps, fr = camera.frames as { f: number; card: string | null }[];
  const span = (card: string | null) => {
    const f = fr.filter((x) => x.card === card).map((x) => x.f);
    return { f0: Math.min(...f), f1: Math.max(...f) + 1 };
  };
  const items = (overlays as { highlights_and_labels: Item[] }).highlights_and_labels;
  const hl = items.filter((x) => x.kind === 'highlight').map((x, i) => ({ i, from: x.from, to: x.to }));
  const labels = items.filter((x) => x.kind === 'label').map((x) => ({ text: x.text!, from: x.from, to: x.to }));
  const next = SERIES.find((s) => s.n === o.n + 1) ?? null;
  const mk = (id: string, card: string | null, overlay: Record<string, unknown>): ShotSpec => {
    const { f0, f1 } = span(card);
    return {
      id, scene: Stack, start: f0 / fps, end: f1 / fps,
      params: { layers: [{ scene: PlateShot, params: { plate: id, f0 } }, { scene: () => import('../scenes/overlay'), params: { plate: id, ...overlay } }] },
    };
  };
  return [
    mk('open', 'open', { kind: 'open', n: o.n, title: o.title }),
    // no on-screen labels (look decision): the highlight box and the caption carry it
    mk('screen', null, { kind: 'screen', hl: [], labels: [] }),
    mk('end', 'end', { kind: 'end', recap: o.recap, at: o.recap.map((_, i) => 1.0 + i * 0.55), next }),
  ];
}
