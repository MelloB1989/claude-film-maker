// Writes out/<film>/<film>.srt: the narration as a YouTube caption file (UTF-8, at most 2 lines of 42 characters), timed by the
// voice's measured words (data/vo.json). No captions are burned into the picture.
//   bun ../films/slate-tut-writing/export_srt.ts      (run from app/)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vo from './data/vo.json';

const FILM = 'slate-tut-writing', MAXL = 42;
interface W { w: string; start: number; end: number }
const cues: { start: number; end: number; text: string }[] = [];
const wrap = (words: string[]): string[] | null => {
  const full = words.join(' ');
  if (full.length <= MAXL) return [full];
  let best: string[] | null = null, bestMax = 1e9;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const m = Math.max(a.length, b.length);
    if (m <= MAXL && m < bestMax) { best = [a, b]; bestMax = m; }
  }
  return best;
};
for (const l of vo.lines as { words: W[] }[]) {
  let cur: W[] = [];
  const flush = () => {
    if (!cur.length) return;
    const lines = wrap(cur.map((w) => w.w));
    if (!lines) throw new Error(`cannot wrap: ${cur.map((w) => w.w).join(' ')}`);
    cues.push({ start: cur[0]!.start - 0.05, end: cur.at(-1)!.end + 0.3, text: lines.join('\n') });
    cur = [];
  };
  for (const w of l.words) {
    const tryWords = [...cur, w];
    if (cur.length && !wrap(tryWords.map((x) => x.w))) flush();
    cur.push(w);
    if (/[.,;:?!]$/.test(w.w) && cur.map((x) => x.w).join(' ').length >= 28) flush();
  }
  flush();
}
cues.forEach((c, i) => { const n = cues[i + 1]; c.start = Math.max(0, c.start); if (n) c.end = Math.min(c.end, n.start - 0.02); });
const ts = (t: number) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
const srt = cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n');
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../out', FILM);
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${FILM}.srt`), srt);
console.log(`${FILM}.srt: ${cues.length} cues -> ${out}`);
