// The series' sound design as cue modules, one per shot, read off the shot's own params: a soft tap where a tap lands on
// the screen, and a chime on the end card. No sweeps or whooshes (the look has no effects to sound like).
import type { ShotSpec } from '@engine/film';
import type { Cue, SceneCues } from '@engine/../sfx/cue';

export function cuesFor(shots: ShotSpec[]): Record<string, SceneCues> {
  const out: Record<string, SceneCues> = {};
  for (const s of shots) {
    const p = (s.params ?? {}) as { offset?: number; taps?: { t: number }[]; kind?: string };
    const start = s.start!, end = s.end!;
    const base = start - (p.offset ?? 0); // scene time 0 on the film's clock
    out[s.id] = () => {
      const cues: Cue[] = [];
      const add = (sound: string, t: number, anchor: string, gain = 0) => {
        if (t >= start - 0.05 && t < end && t >= 0) cues.push({ sound, t: Math.max(0, t), anchor, gain });
      };
      if (s.id === 'end') add('chime', start + 0.9, 'end:chime');
      (p.taps ?? []).forEach((tp, i) => add('tap', base + tp.t, `${s.id}:tap:${i}`));
      return cues.sort((a, b) => a.t - b.t);
    };
  }
  return out;
}
