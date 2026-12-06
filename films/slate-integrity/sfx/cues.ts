// The film's sound design: a few clean sounds per scene, each on the word its picture lands on (the same words film.ts
// names), so the punchlines get their sound and nothing plays that the picture does not do. A soft whoosh opens each
// scene after the first. Times are '@word' (+/- seconds), like film.ts.
import type { Cue, CueCtx, SceneCues } from '../../../app/src/sfx/cue';
import { norm } from '@engine/vo';

type Spec = [sound: string, at: string, gain?: number];

const SPECS: Record<string, Spec[]> = {
  open: [['pop_soft', '@Brace', -4], ['tick', '@lot-0.5'], ['tick', '@lot-0.41'], ['tick', '@lot-0.32'], ['tick', '@lot-0.23'], ['tick', '@lot-0.14'], ['tick', '@lot-0.05']],
  face: [['camera_click', '@Exactly'], ['pop_soft', '@Blink'], ['pop_soft', '@compares']],
  proctor: [['camera_click', '@three'], ['pop_soft', '@stays'], ['pop_soft', '@no face'], ['pop_soft', '@two'], ['pop_soft', '@head'], ['pop_soft', '@Looking', 2], ['ding', '@Encouraged', -6]],
  politely: [['chime', '@tells'], ['ding', '@Politely', 2]],
  kiosk: [['pop_soft', '@one app'], ['strike', '@home+0.45'], ['strike', '@notifications+0.45'], ['strike', '@screenshots+0.45'], ['chime', '@Leave', -4]],
  pen: [['pop_soft', '@Every'], ['tick', '@paired'], ['tick', '@seat'], ['snap', '@accidentally', 2], ['pocket', '@wanders'], ['chime', '@exactly', -2]],
  bluetooth: [['ping', '@listen'], ['ping', '@listen+1.1', -4], ['pop_soft', '@Earbuds'], ['chime', '@note'], ['ding', '@pointer', -8]],
  phones: [['pop_soft', '@nobody'], ['pop_soft', '@invigilators'], ['boing', '@phone near', 2]],
  credits: [['pop_soft', '@freezes'], ['pop_soft', '@crashes'], ['pop_soft', '@spare'], ['chime', '@back'], ['stamp', '@forms']],
  penreport: [['tap', '@Tap', 2], ['pop_soft', '@pauses'], ['chime', '@comes', -2]],
  ceiling: [['pop_soft', '@failures'], ['fan', '@Staring-0.3'], ['tick', '@yours']],
  why: [['pop_soft', '@Same', -4], ['pop_soft', '@rules', -4], ['pop_soft', '@everyone', -2]],
  marking: [['stamp', '@booklet'], ['tick', '@person+0.6'], ['pop_soft', '@favourites'], ['pop_soft', '@grudges'], ['chime', '@answers', -2]],
  end: [['pop_soft', '@just', -4], ['shimmer', '@exam+3.1']],
};

/** The film time of '@words(+/-s)' in this shot's scene, and an anchor naming it. */
function at(c: CueCtx, spec: string): { t: number; anchor: string } {
  const m = /^@(.+?)([+-][\d.]+)?$/.exec(spec);
  if (!m) throw new Error(`cue: bad time '${spec}'`);
  const want = m[1]!.split(/\s+/).map(norm);
  const lines = c.vo.lines.filter((l) => l.scene === c.scene.id.replace(/-2$/, ''));
  for (const l of lines) {
    const i = l.words.findIndex((_, k) => want.every((w, j) => norm(l.words[k + j]?.w ?? '') === w));
    if (i >= 0) {
      const off = Number(m[2] ?? 0);
      return { t: l.words[i]!.start + off, anchor: `word:${l.id}:${i}${off ? `${off > 0 ? '+' : ''}${off}s` : ''}` };
    }
  }
  throw new Error(`cue: the voice never says '${m[1]}' in ${c.scene.id}`);
}

export const cues: Record<string, SceneCues> = Object.fromEntries(
  Object.entries(SPECS).map(([shot, specs]) => [
    shot,
    (c: CueCtx): Cue[] => {
      const out: Cue[] = specs.map(([sound, when, gain]) => ({ sound, ...at(c, when), ...(gain ? { gain } : {}) }));
      if (shot !== 'open') out.push({ sound: 'whoosh_soft', t: Math.max(0, c.scene.start - 0.05), anchor: `${shot}:start` });
      return out;
    },
  ]),
);
