// The captions' phrases (for data/overlays.json): each line of the narration cut at its punctuation into phrases of at most
// two lines, timed by the voice's measured words (data/vo.json).
export interface Phrase { start: number; end: number; text: string }
interface Word { w: string; start: number; end: number }

export function phrasesOf(lines: { words: Word[] }[], maxChars = 78): Phrase[] {
  const out: Phrase[] = [];
  for (const l of lines) {
    let cur: Word[] = [];
    const flush = () => {
      if (!cur.length) return;
      out.push({ start: cur[0]!.start - 0.05, end: cur.at(-1)!.end + 0.3, text: cur.map((w) => w.w).join(' ') });
      cur = [];
    };
    for (const w of l.words) {
      cur.push(w);
      const len = cur.map((x) => x.w).join(' ').length;
      if ((/[.,;:?!]$/.test(w.w) && len >= 24) || len >= maxChars) flush();
    }
    flush();
  }
  out.forEach((p, i) => { const n = out[i + 1]; if (n) p.end = Math.min(p.end, n.start - 0.02); });
  return out;
}
