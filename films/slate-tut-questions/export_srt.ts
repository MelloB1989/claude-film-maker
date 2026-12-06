// A YouTube caption file (SubRip) from the voice's measured words: phrases cut at their punctuation, at most 2 lines of 42
// characters each, timed to the voice. No captions are burned into the picture.
//   bun ../films/slate-tut-<id>/export_srt.ts      (run from app/)  ->  out/<id>/<id>.srt
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vo from './data/vo.json';

interface Word { w: string; start: number; end: number }
const MAX_LINE = 42;
const t = (s: number) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n: number, d: number) => String(n).padStart(d, '0');
  return `${p(Math.floor(ms / 3600000), 2)}:${p(Math.floor(ms / 60000) % 60, 2)}:${p(Math.floor(ms / 1000) % 60, 2)},${p(ms % 1000, 3)}`;
};
/** Greedy lines of at most MAX_LINE characters; null if the words need more than two lines. */
const wrap = (words: string[]): string[] | null => {
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const x = cur ? `${cur} ${w}` : w;
    if (x.length > MAX_LINE && cur) { lines.push(cur); cur = w; } else cur = x;
  }
  lines.push(cur);
  return lines.length <= 2 && lines.every((l) => l.length <= MAX_LINE) ? lines : null;
};

const cues: { start: number; end: number; lines: string[] }[] = [];
for (const l of vo.lines as { words: Word[] }[]) {
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    cues.push({ start: cur[0]!.start - 0.05, end: cur.at(-1)!.end + 0.3, lines: wrap(cur.map((x) => x.w))! });
    cur = [];
  };
  for (const w of l.words) {
    const next = [...cur, w];
    if (!wrap(next.map((x) => x.w))) flush();          // a third line would be needed: close the cue before this word
    cur.push(w);
    if (/[.,;:?!]$/.test(w.w) && cur.map((x) => x.w).join(' ').length >= 24) flush();
  }
  flush();
}
cues.forEach((c, i) => { const n = cues[i + 1]; if (n) c.end = Math.min(c.end, n.start - 0.02); });

const id = path.basename(path.dirname(new URL(import.meta.url).pathname));
const out = path.join(path.dirname(new URL(import.meta.url).pathname), '../../out', id);
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${id}.srt`), cues.map((c, i) => `${i + 1}\n${t(c.start)} --> ${t(c.end)}\n${c.lines.join('\n')}\n`).join('\n'));
console.log(`${id}: ${cues.length} cues -> out/${id}/${id}.srt`);
