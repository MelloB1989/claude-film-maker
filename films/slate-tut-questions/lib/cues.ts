// The series' sound design as cue modules, one per shot, read off the shot's own params (what the picture does): a soft
// pen tap where the pen touches down, a pop where a label lands, a swish into each new scene, the sting's hit and the end
// card's chime. Used by film.ts: `sfx: { cues: cuesFor(shots) }`.
import type { ShotSpec } from '@engine/film';
import type { Cue, SceneCues } from '@engine/../sfx/cue';

type PenKey = [number, number, number, boolean] | [number, 'rest'];

export function cuesFor(shots: ShotSpec[]): Record<string, SceneCues> {
  const out: Record<string, SceneCues> = {};
  for (const s of shots) {
    const lp = (s.params as { layers?: { params?: unknown }[] } | undefined)?.layers;
    const p = ((lp?.[1]?.params ?? s.params) ?? {}) as { offset?: number; pen?: PenKey[]; labels?: { from?: number; text: string }[]; at?: number[] };
    const start = s.start!, end = s.end!;
    const base = start - (p.offset ?? 0); // scene time 0 on the film's clock
    out[s.id] = () => {
      const cues: Cue[] = [];
      const add = (sound: string, t: number, anchor: string, gain = 0) => {
        if (t >= start - 0.2 && t < end && t >= 0) cues.push({ sound, t: Math.max(0, t), anchor, gain });
      };
      if (s.id === 'sting') add('sting', 0.15, 'sting:hit');
      else if (s.id === 'end') add('chime', start + 0.9, 'end:chime');
      else {
        if ((p.offset ?? 0) === 0 && start > 3) add('swish', start - 0.1, `${s.id}:in`);
        (p.pen ?? []).forEach((k, i, a) => {
          const prev = a[i - 1];
          if (k[1] === 'rest' || !k[3]) return;
          if (prev && prev[1] !== 'rest' && prev[3]) return; // the rest of a stroke
          add('tap', base + k[0], `${s.id}:tap:${i}`);
        });
        (p.labels ?? []).forEach((l, i) => l.from !== undefined && add('pop', base + l.from, `${s.id}:label:${i}`));
      }
      return cues.sort((a, b) => a.t - b.t);
    };
  }
  return out;
}
