// Exports the screen layer's companions from the film's own timing (no browser): data/camera.json (the camera path, per
// frame) and data/overlays.json (the highlight boxes, labels, questions, chapter titles and caption phrases, for the
// compositor). The camera is scenes/camera.ts, the same zoom timing the voice asks for.
//   bun ../films/slate-faq/export_cam.ts      (run from app/)
// Camera: `focus` is the point of the screen (2560 x 1600 px) at the middle of the picture, `zoom` 1.0 = the whole tablet in
// frame. `card` marks the frames with no tablet: 'open' (the opening), 'end' (the end card), 'chapter' (a chapter's card).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import film from './film';
import vo from './data/vo.json';
import { focusAt, plan, ringsOf, type Ring } from './scenes/camera';

const here = process.env.CAM_OUT ?? path.dirname(new URL(import.meta.url).pathname);
const fps = (film.fps ?? 30) as number;
const dur = film.duration ?? vo.duration;
type P = { kind: string; card?: string; num?: number; title?: string; q?: string; big?: string; visuals?: any[]; words?: { w: string; s: number; e: number }[] };
const shots = film.scenes as { id: string; start: number; end: number; params: P }[];
const n = Math.round(dur * fps);
// the chapter pose: tablet small and low, the title above it (tune with the look stills)
const CH = { zoom: 0.62, focusY: 120, orbit: -3, tilt: 2 };
const frames: { f: number; t: number; scene: string; card: string | null; zoom: number; focus: [number, number]; chapter?: boolean; orbit?: number; tilt?: number }[] = [];
const plans = new Map<string, ReturnType<typeof plan>>();
for (let f = 0; f < n; f++) {
  const t = f / fps;
  const sh = shots.filter((x) => t >= x.start && t < x.end).at(-1) ?? shots.at(-1)!;
  if (sh.params.kind === 'card' && sh.params.card !== 'chapter') {
    frames.push({ f, t: +t.toFixed(4), scene: sh.id, card: sh.params.card === 'intro' ? 'open' : 'end', zoom: 1, focus: [1280, 800] });
    continue;
  }
  if (sh.params.kind === 'card') {
    // a chapter's card: the tablet (its screen blank) pulls back and settles low in the frame under the title, then returns to the
    // front view for the next question. Part of the screen shot (card null), with the camera easing in and out over 0.5 s.
    const lt = t - sh.start, sd = sh.end - sh.start;
    const sm = (x: number) => { const k = Math.min(Math.max(x, 0), 1); return k * k * (3 - 2 * k); };
    const b = sm(lt / 0.5) * (1 - sm((lt - (sd - 0.5)) / 0.5));
    frames.push({ f, t: +t.toFixed(4), scene: sh.id, card: null, zoom: +(1 + (CH.zoom - 1) * b).toFixed(4), focus: [1280, +(800 + (CH.focusY - 800) * b).toFixed(1)], chapter: true, orbit: +(CH.orbit * b).toFixed(2), tilt: +(CH.tilt * b).toFixed(2) } as never);
    continue;
  }
  const lt = t - sh.start, sd = sh.end - sh.start;
  // one camera over the whole scene: each highlight of each screen, in order, so a state change keeps the camera moving
  const key = sh.id;
  let kf = plans.get(key);
  if (!kf) {
    const vs = sh.params.visuals ?? [];
    const rs: (Ring & { from: number; to: number })[] = [];
    vs.forEach((v, k) => {
      if (v.kind !== 'shot') return;
      rs.push(...ringsOf(v.rings as Ring[], k === 0 ? 0 : v.at, k + 1 < vs.length ? vs[k + 1].at : sd));
    });
    rs.sort((x, y) => x.from - y.from).forEach((r, k) => { r.to = Math.min(r.to, rs[k + 1]?.from ?? 1e9); });
    plans.set(key, (kf = plan(rs, 0, sd)));
  }
  const c = focusAt(kf, lt);
  frames.push({ f, t: +t.toFixed(4), scene: sh.id, card: null, zoom: +c.zoom.toFixed(4), focus: [+c.at[0].toFixed(1), +c.at[1].toFixed(1)] });
}
writeFileSync(path.join(here, process.env.CAM_OUT ? 'camera.json' : 'data/camera.json'), JSON.stringify({ film: film.id, fps, width: 2560, height: 1600, frames }) + '\n');


/** YouTube captions: data/<film>.srt (UTF-8), cues of at most 2 lines of 42 characters, timed by the voice's phrases. */
function writeSrt() {
  const ts = (t: number) => {
    const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  };
  const wrap2 = (text: string) => {
    const ws = text.split(/\s+/);
    let best: string[] | null = null;
    for (let k = 0; k <= ws.length; k++) {
      const a = ws.slice(0, k).join(' '), b = ws.slice(k).join(' ');
      if (a.length > 42 || b.length > 42) continue;
      const cand = b ? [a, b] : [a];
      if (!best || (cand.length === 1) || (best.length === 2 && Math.abs(a.length - b.length) < Math.abs(best[0]!.length - best[1]!.length))) best = cand.length === 1 && best?.length === 2 ? best : cand;
      if (cand.length === 1) break;
    }
    return best ?? [text.slice(0, 42), text.slice(42, 84)];
  };
  let n = 0;
  const out: string[] = [];
  for (const c of captions) {
    out.push(String(++n), `${ts(c.start)} --> ${ts(Math.max(c.end, c.start + 0.8))}`, ...wrap2(c.text), '');
  }
  writeFileSync(path.join(here, process.env.CAM_OUT ? `${film.id}.srt` : `data/${film.id}.srt`), out.join('\n'));
}

// overlays, times in film seconds
const hl: unknown[] = [], questions: unknown[] = [], chapters: unknown[] = [], captions: { start: number; end: number; text: string }[] = [];
const phrases = (start: number, words: { w: string; s: number; e: number }[]) => {
  let cur: { w: string; s: number; e: number }[] = [];
  const flush = () => {
    if (cur.length) captions.push({ start: +(start + cur[0]!.s - 0.05).toFixed(3), end: +(start + cur.at(-1)!.e + 0.3).toFixed(3), text: cur.map((w) => w.w).join(' ') });
    cur = [];
  };
  for (const w of words) {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0);
    if ((/[.;?!:]$/.test(w.w) && len >= 28) || (/,$/.test(w.w) && len >= 48) || len >= 76) flush();
  }
  flush();
};
for (const s of shots) {
  const p = s.params;
  if (p.kind === 'card') {
    if (p.card === 'chapter') chapters.push({ from: s.start, to: s.end, num: p.num, title: p.title });
    phrases(s.start, p.words ?? []);
    continue;
  }
  questions.push({ from: s.start, to: s.end, text: p.q, big: p.big || null });
  const vs = p.visuals ?? [];
  vs.forEach((v, i) => {
    if (v.kind !== 'shot') return;
    const from = i === 0 ? 0 : v.at, to = i + 1 < vs.length ? vs[i + 1].at : s.end - s.start;
    for (const r of ringsOf(v.rings as Ring[], from, to)) {
      const w = (r.w ?? (r.r ?? 60) * 2) + 16, h = (r.h ?? (r.r ?? 60) * 2) + 16;
      hl.push({ kind: 'highlight', from: +(s.start + r.from).toFixed(3), to: +(s.start + r.to).toFixed(3), box: [+(r.at[0] - w / 2).toFixed(1), +(r.at[1] - h / 2).toFixed(1), w, h], tap: !!r.tap, tap_at: r.tap ? +(s.start + r.from + 0.5).toFixed(3) : null });
    }
    for (const l of v.labels ?? []) hl.push({ kind: 'label', text: l.text, from: +(s.start + (l.from ?? from)).toFixed(3), to: +(s.start + (l.to ?? to)).toFixed(3), at: l.at });
  });
  // captions: the voice's phrases, each at most two lines
  let cur: { w: string; s: number; e: number }[] = [];
  const flush = () => {
    if (cur.length) captions.push({ start: +(s.start + cur[0]!.s - 0.05).toFixed(3), end: +(s.start + cur.at(-1)!.e + 0.3).toFixed(3), text: cur.map((w) => w.w).join(' ') });
    cur = [];
  };
  for (const w of p.words ?? []) {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0);
    if ((/[.;?!:]$/.test(w.w) && len >= 28) || (/,$/.test(w.w) && len >= 48) || len >= 76) flush();
  }
  flush();
}
captions.forEach((c, i) => { const nx = captions[i + 1]; if (nx) c.end = Math.min(c.end, nx.start - 0.02); });
writeSrt();
writeFileSync(path.join(here, process.env.CAM_OUT ? 'overlays.json' : 'data/overlays.json'), JSON.stringify({ film: film.id, highlights_and_labels: hl, questions, chapter_cards: chapters, captions }, null, 1) + '\n');
console.log(`${film.id}: ${frames.length} frames, ${hl.length} highlight/label items, ${captions.length} captions`);
