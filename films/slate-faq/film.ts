// Slate, the exam-day FAQ for students: twenty-six questions, each answered in a sentence or two, in six chapters.
// One scene of the narration per question (data/script.json, one line each); the voice says the answer, the question
// stands on the screen, and what the student will see (the app's real screen, or a notice quoted from the app) is on
// the right. Every time below is anchored to a word of the answer ('@eraser': when the voice says "eraser"), so a
// re-cut voice re-times the picture. Screens are positions in the 2560 x 1600 screenshots (assets/shots/).
import { defineFilm, type ShotSpec } from '@engine/film';
import { Stack } from '@kit/stack';
import { PlateShot } from '@kit/anime/plateshot';
import vo from './data/vo.json';
import config from './film.json';

type XY = [number, number];
type T = number | string; // seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4')
type Obj = Record<string, unknown>;

const TB = 2488; // the tool dock's column
const BAR = 148; // the page bar's row
const shot = (src: string, o: Obj = {}) => ({ kind: 'shot', src: `assets/shots/${src}.png`, ...o });
const view = (t: T, at: XY, zoom: number) => ({ t, at, zoom });
const ring = (at: XY, w: number, h: number, from: T, to?: T, tap = false) => ({ at, w, h, from, to, tap });
const label = (at: XY, text: string, from: T, to?: T, below = false) => ({ at, text, from, to, below });

interface Q { big?: string; id: string; chapter?: number; q: string; visuals: ({ at: T } & Obj)[] }

const CHAPTERS = ['If something goes wrong', 'Writing and pages', 'Reading the question', 'Drawing and tools', 'Time and handing in', 'Rules and your camera'];

const QS: Q[] = [
  { id: 'q01', chapter: 1, q: 'My tablet froze or restarted. Are my answers lost?', big: 'No.', visuals: [
    { at: 0, ...shot('h-save-pill', { views: [view(0, [1700, 330], 2)], rings: [ring([1700, 48], 440, 100, 0.6)], labels: [label([1700, 140], 'Saved, backed up', 0.8, undefined, true)] }) },
    { at: '@Open', ...shot('h-restored', { views: [view(0, [1280, 1000], 1.7)], rings: [ring([1283, 1473], 980, 170, 0.4)], labels: [label([1283, 1390], 'Restored, nothing lost', 0.4)] }) },
  ] },
  { id: 'q02', chapter: 1, q: 'Do I lose time when my tablet has a problem?', visuals: [
    { at: 0, ...shot('h-credit', { views: [view(0, [1280, 1150], 1.9)], rings: [ring([1283, 1453], 980, 210, '@A banner')], labels: [label([1283, 1340], 'Your new end time', '@A banner')] }) },
  ] },
  { id: 'q03', chapter: 1, q: 'The app closed or crashed.', visuals: [
    { at: 0, kind: 'steps', items: ['Open the exam app again.', 'It will not open, or the screen stays frozen? Raise your hand; the invigilator will help.'] },
  ] },
  { id: 'q04', chapter: 1, q: 'The Wi-Fi dropped. Are my answers lost? Can I keep writing?', visuals: [
    { at: 0, kind: 'facts', heading: 'When the Wi-Fi drops', items: ['Keep writing', 'Answers are saved on the tablet first'] },
    { at: '@If', ...shot('h-reconnect', { views: [view(0, [1280, 800], 1.5)], rings: [ring([1280, 800], 1060, 590, 0.4)], labels: [label([1280, 480], 'Reconnecting cover', 0.4)] }) },
  ] },
  { id: 'q05', chapter: 1, q: 'My pen stopped writing, its battery died, or I lost it.', visuals: [
    { at: 0, ...shot('h-menu', { views: [view(0, [2150, 900], 1.8)], rings: [ring([2245, 1177], 520, 120, 0.8, undefined, true)], labels: [label([2245, 1100], "My pen isn't working", 0.8)] }) },
    { at: '@your time', ...shot('pen-cover', { views: [view(0, [1280, 800], 1.5)], rings: [ring([1280, 1041], 400, 104, 0.4, '@If')], labels: [label([1280, 960], 'My pen works again', 0.4, '@If')] }) },
    { at: '@If', kind: 'notice', title: 'Pen dead or lost?', icon: 'hand', body: 'Raise your hand; the invigilator will help.' },
  ] },
  { id: 'q06', chapter: 1, q: 'The face check does not recognise me.', visuals: [
    { at: 0, ...shot('03-face-check', { views: [view(0, [1280, 800], 1)], rings: [ring([740, 860], 700, 700, 0.8, '@After')], labels: [label([740, 495], 'Look at the camera', 0.8, '@After')] }) },
    { at: '@After', kind: 'notice', title: 'Waiting for your invigilator', icon: 'hand', body: "Your photo did not match. Your invigilator has been asked to confirm it's you. Please stay seated." },
  ] },
  { id: 'q07', chapter: 1, q: "My tablet's battery is low.", visuals: [
    { at: 0, kind: 'notice', title: 'Tablet info', icon: 'battery', body: 'Battery 78%', example: true },
    { at: '@If', kind: 'notice', title: 'Battery low?', icon: 'hand', body: 'Raise your hand; the invigilator will help.' },
  ] },
  { id: 'q08', chapter: 1, q: 'I need the washroom, or I feel unwell.', visuals: [
    { at: 0, kind: 'notice', title: 'Raise your hand', icon: 'hand', body: 'The invigilator will help.' },
  ] },
  { id: 'q09', chapter: 1, q: 'My tablet is broken. Can I carry on?', visuals: [
    { at: 0, kind: 'notice', title: 'Raise your hand', icon: 'hand', body: 'The invigilator will help.' },
    { at: '@Your invigilator', kind: 'notice', title: 'Your exam is open on another tablet', icon: 'info', body: 'You can continue it on this tablet. Your invigilator confirms the move, and everything you wrote comes with it.' },
  ] },
  { id: 'q10', chapter: 2, q: 'How do I move between questions and pages?', visuals: [
    { at: 0, ...shot('p3-01-pagebar', {
      views: [view(0, [900, 300], 2)],
      rings: [ring([900, BAR], 280, 100, '@Previous', '@Tap'), ring([517, BAR], 340, 100, '@page', '@Tap')],
      labels: [label([900, BAR + 60], 'Previous · Next question', '@Previous', '@Tap', true), label([517, BAR + 60], 'Pages', '@page', '@Tap', true)] }) },
    { at: '@Tap', ...shot('p3-02-question-picker', { views: [view(0, [1280, 700], 1.35)], rings: [ring([1280, 800], 1180, 540, 0.3, '@Add page')], labels: [label([1280, 520], 'Choose a question', 0.3, '@Add page')] }) },
    { at: '@Add page', ...shot('p3-01-pagebar', { views: [view(0, [2000, 300], 2)], rings: [ring([2030, BAR], 200, 70, 0, undefined, true)], labels: [label([2030, BAR + 60], 'Add page', 0, undefined, true)] }) },
  ] },
  { id: 'q11', chapter: 2, q: 'Can I strike out a page?', visuals: [
    { at: 0, ...shot('p3-06-strike-dialog', { views: [view(0, [1500, 760], 1.3)], rings: [ring([1818, 998], 330, 110, 0.8, '@Pages', true)], labels: [label([1818, 900], 'Strike off page', 0.8, '@Pages')] }) },
    { at: '@Pages', ...shot('p3-07-struck-page', { views: [view(0, [1771, 300], 1.8)], rings: [ring([1771, BAR], 300, 100, '@Restore', undefined, true)], labels: [label([1771, BAR + 60], 'Restore page', '@Restore', undefined, true)] }) },
  ] },
  { id: 'q12', chapter: 2, q: 'Can I write with my finger? Can my palm rest on the screen?', visuals: [
    { at: 0, ...shot('w2-01-writing', { views: [view(0, [1150, 820], 1.25)], rings: [ring([1350, 1150], 760, 460, '@palm')], labels: [label([1350, 960], 'Palm can rest here', '@palm', '@Move')] }) },
    { at: '@Move', kind: 'notice', title: 'Move the page', icon: 'info', body: "Use two fingers, or hold the pen's button and drag." },
  ] },
  { id: 'q13', chapter: 2, q: 'My handwriting looks bad on the screen.', visuals: [
    { at: 0, ...shot('w2-06-smooth-closeup', { views: [view(0, [900, 1000], 1.6)] }) },
    { at: '@Tap', ...shot('w2-01-writing', { views: [view(0, [2200, 200], 2.4)], rings: [ring([2380, 146], 330, 90, '@Tap', undefined, true)], labels: [label([2380, 220], 'Zoom (+)', '@Tap', undefined, true)] }) },
  ] },
  { id: 'q14', chapter: 3, q: 'The question is long, or has a figure. How do I read all of it?', visuals: [
    { at: 0, ...shot('w2-01-writing', { views: [view(0, [600, 300], 2)], rings: [ring([173, BAR], 320, 100, '@Open', '@Tap')], labels: [label([173, BAR + 60], 'Question paper', '@Open', '@Tap', true)] }) },
    { at: '@Tap', ...shot('q-fig', { views: [view(0, [600, 1000], 1.8)], rings: [ring([243, 1268], 200, 100, '@Enlarge', '@figure', true)], labels: [label([243, 1190], 'Enlarge', '@Enlarge', '@figure')] }) },
    { at: '@figure', ...shot('q-fig-big', { views: [view(0, [1280, 800], 1)] }) },
    { at: '@Paper beside', ...shot('q-split', { views: [view(0, [1000, 800], 1.2)], rings: [ring([441, 736], 880, 1270, 0.4)], labels: [label([440, 250], 'Paper beside', 0.4)] }) },
  ] },
  { id: 'q15', chapter: 3, q: "Can I copy the question's figure into my answer?", visuals: [
    { at: 0, ...shot('q-fig', { views: [view(0, [600, 1000], 1.8)], rings: [ring([545, 1268], 410, 100, 0.5, '@Then', true)], labels: [label([520, 1190], 'Copy to my answer', 0.5, '@Then')] }) },
    { at: '@Then', ...shot('q-copied-placed', { views: [view(0, [1500, 700], 1.3)], rings: [ring([1792, 520], 800, 420, 0.3, '@Undo')], labels: [label([1792, 400], 'Drag it into place', 0.3, '@Undo')] }) },
    { at: '@Undo', ...shot('q-copied', { views: [view(0, [2000, 500], 1.8)], rings: [ring([2488, 350], 170, 120, 0.2)], labels: [label([2488, 440], 'Undo', 0.2, undefined, true)] }) },
  ] },
  { id: 'q16', chapter: 4, q: 'Which paper can I write on?', visuals: [
    { at: 0, ...shot('paper-picker', { views: [view(0, [1280, 700], 1.5)], rings: [ring([1280, 520], 1300, 470, '@It depends', '@Tap')], labels: [label([1280, 270], 'Paper for this page', '@It depends', '@Tap')] }) },
    { at: '@Tap', ...shot('p3-01-pagebar', { views: [view(0, [1569, 300], 2.2)], rings: [ring([1569, BAR], 110, 100, 0, undefined, true)], labels: [label([1569, BAR + 60], 'Paper', 0, undefined, true)] }) },
  ] },
  { id: 'q17', chapter: 4, q: 'How do I draw a diagram or a graph?', visuals: [
    { at: 0, ...shot('10-shapes-flyout-1206', { views: [view(0, [1800, 950], 1.4)], rings: [ring([1772, 1070], 1290, 190, 0.8, undefined, true)], labels: [label([1772, 960], 'Shapes', 0.8)] }) },
    { at: '@On', ...shot('g4-03-graph-panel', { views: [view(0, [1900, 1000], 1.5)], rings: [ring([2057, 1120], 780, 220, 0)], labels: [label([2057, 1000], 'Graph tools', 0)] }) },
    { at: '@lines', ...shot('g4-08-curve-drawn', { views: [view(0, [1500, 1000], 1.1)] }) },
  ] },
  { id: 'q18', chapter: 4, q: 'Do I get a calculator, a ruler, an eraser, undo?', visuals: [
    { at: 0, ...shot('w2-01-writing', { views: [view(0, [1800, 950], 1.4)], rings: [ring([TB, 405], 170, 270, 0.5, '@eraser')], labels: [label([TB, 250], 'Undo · Redo', 0.5, '@eraser')] }) },
    { at: '@eraser', ...shot('w2-04-eraser-flyout', { views: [view(0, [1800, 950], 1.4)], rings: [ring([TB, 790], 160, 160, 0, '@ruler')], labels: [label([TB, 690], 'Eraser', 0, '@ruler')] }) },
    { at: '@ruler', ...shot('t-ruler-only', { views: [view(0, [1700, 850], 1.4)], rings: [ring([1751, 896], 1060, 150, 0, '@protractor')], labels: [label([1751, 800], 'Ruler', 0, '@protractor')] }) },
    { at: '@protractor', ...shot('t-protractor', { views: [view(0, [1750, 900], 1.4)], rings: [ring([1750, 902], 780, 400, 0, '@calculator')], labels: [label([1750, 700], 'Protractor', 0, '@calculator')] }) },
    { at: '@calculator', ...shot('16-calculator-1206', { views: [view(0, [1800, 850], 1.2)], rings: [ring([2000, 900], 820, 1400, 0)], labels: [label([2000, 200], 'Calculator', 0)] }) },
  ] },
  { id: 'q19', chapter: 5, q: 'How much time is left? What happens at zero?', visuals: [
    { at: 0, ...shot('w2-01-writing', { views: [view(0, [1340, 190], 2.4)], rings: [ring([1340, 48], 310, 100, 0.6)], labels: [label([1340, 130], 'Countdown', 0.6, undefined, true)] }) },
    { at: '@amber', ...shot('f-banner', { views: [view(0, [1280, 800], 1)], rings: [ring([1340, 48], 320, 100, 0.3), ring([1283, 1453], 980, 210, 0.5)], labels: [label([1283, 1340], 'Amber at five minutes', 0.5)] }) },
    { at: '@red', ...shot('f-banner-1min', { views: [view(0, [1280, 800], 1)], rings: [ring([1335, 48], 320, 100, 0.3), ring([1283, 1475], 980, 190, 0.5)], labels: [label([1283, 1370], 'Red at one minute', 0.5)] }) },
    { at: '@zero', ...shot('f-timeup', { views: [view(0, [1280, 800], 1.5)], rings: [ring([1280, 800], 1060, 550, 0.4)], labels: [label([1280, 500], 'Time is up', 0.4)] }) },
  ] },
  { id: 'q20', chapter: 5, q: 'Can I submit early?', visuals: [
    { at: 0, ...shot('26-review-1206', { views: [view(0, [1500, 760], 1.2)], rings: [ring([2370, 95], 310, 110, '@Tap', '@Submit', true)], labels: [label([2370, 170], 'Review', '@Tap', '@Submit', true)] }) },
    { at: '@Submit', ...shot('f-submit-confirm', { views: [view(0, [1500, 900], 1.2)], rings: [ring([1603, 970], 320, 110, 0, '@Some', true)], labels: [label([1603, 880], 'Submit now', 0, '@Some')] }) },
    { at: '@Some', ...shot('f-held', { views: [view(0, [800, 300], 1.8)], rings: [ring([385, 195], 780, 56, 0.3)], labels: [label([385, 280], 'Submit opens late', 0.3, undefined, true)] }) },
  ] },
  { id: 'q21', chapter: 5, q: 'What happens after I submit?', visuals: [
    { at: 0, ...shot('28c-receipt-after-feedback', { views: [view(0, [1280, 900], 1.3)], rings: [ring([1280, 1040], 800, 700, 0.6, '@Tap')], labels: [label([1280, 660], 'Your receipt', 0.6, '@Tap')] }) },
    { at: '@Tap', ...shot('28c-receipt-after-feedback', { views: [view(0, [1280, 1100], 1.5)], rings: [ring([1280, 1475], 650, 110, 0, '@then', true)], labels: [label([1280, 1380], 'Finish and hand back', 0, '@then')] }) },
    { at: '@then', ...shot('29a-handback-confirm-1206', { views: [view(0, [1280, 1200], 1.6)], rings: [ring([1388, 1475], 360, 110, 0, undefined, true)], labels: [label([1388, 1380], 'Yes, hand it back', 0)] }) },
  ] },
  { id: 'q22', chapter: 5, q: 'I submitted by mistake.', visuals: [
    { at: 0, ...shot('f-submit-confirm', { views: [view(0, [1280, 900], 1.3)], rings: [ring([1295, 970], 240, 90, '@read', '@Submit now'), ring([1603, 970], 320, 110, '@Submit now', '@If')], labels: [label([1315, 880], 'Keep writing', '@read', '@Submit now'), label([1603, 880], 'Submit now', '@Submit now', '@If')] }) },
    { at: '@If', kind: 'notice', title: 'Raise your hand', icon: 'hand', body: 'The invigilator will help.' },
  ] },
  { id: 'q23', chapter: 6, q: 'Can I bring earbuds, a smartwatch or a phone?', visuals: [
    { at: 0, kind: 'chips', items: ['Phone', 'Earbuds', 'Smartwatch'], cross: true, note: 'Not allowed in the hall: leave them all outside.' },
    { at: '@The tablets', kind: 'notice', title: 'Earbuds or a phone near your seat', icon: 'wifi', body: 'The tablets listen for them, and can tell your invigilator. It is a pointer, not proof.' },
  ] },
  { id: 'q24', chapter: 6, q: 'Is the camera recording me?', visuals: [
    { at: 0, kind: 'facts', heading: 'The camera checks, in short bursts', items: ['Your face is in view', 'No one else is in the picture', 'It records no sound'], note: 'Your invigilator reviews any alert.' },
  ] },
  { id: 'q25', chapter: 6, q: 'Can I leave the exam app or take a screenshot?', visuals: [
    { at: 0, ...shot('exam-lock-card', { views: [view(0, [700, 1150], 1.7)], rings: [ring([388, 1328], 700, 470, 0.8)], labels: [label([388, 1090], 'Exam lock', 0.8, '@leaving')] }) },
    { at: '@leaving', ...shot('h-left', { views: [view(0, [1280, 1000], 1.7)], rings: [ring([1283, 1453], 980, 210, 0.4)], labels: [label([1283, 1340], 'You left the exam', 0.4)] }) },
  ] },
  { id: 'q26', chapter: 6, q: 'Who marks my paper? Will they know it is me?', visuals: [
    { at: 0, kind: 'facts', heading: 'Your script', items: ['Marked by a person', 'They see a booklet number', 'They do not see your name'] },
  ] },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

interface W { w: string; start: number; end: number }
const wordsOf = (id: string): W[] => vo.lines.filter((l) => l.scene === id).flatMap((l) => l.words as W[]);

/** Scene time (s from the scene's start) of a T: '@first words' is when the voice starts saying them. */
function timeIn(id: string, t: T): number {
  const span = vo.scenes.find((s) => s.id === id)!;
  if (typeof t === 'number') return t;
  const m = /^@(.+?)([+-][\d.]+)?$/.exec(t);
  if (!m) throw new Error(`${id}: bad time '${t}'`);
  const want = m[1]!.split(/\s+/).map(norm);
  const words = wordsOf(id);
  const i = words.findIndex((_, k) => want.every((w, j) => norm(words[k + j]?.w ?? '') === w));
  if (i < 0) throw new Error(`${id}: the voice never says '${m[1]}'`);
  return words[i]!.start - span.start + Number(m[2] ?? 0);
}

/** Resolve every anchor in a visual: its `at`, and the from/to/t of what is in it. */
function resolve(id: string, o: unknown): unknown {
  if (Array.isArray(o)) return o.map((x) => resolve(id, x));
  if (o && typeof o === 'object') {
    return Object.fromEntries(Object.entries(o as Obj).map(([k, v]) => [k, ['at', 'from', 'to', 't'].includes(k) && (typeof v === 'string') ? timeIn(id, v) : resolve(id, v)]));
  }
  return o;
}

const scene = (id: string, params: Obj, first: boolean, last: boolean, spec: Obj = {}): ShotSpec => {
  const span = vo.scenes.find((s) => s.id === id);
  if (!span) throw new Error(`no scene '${id}' in data/vo.json`);
  return {
    id,
    scene: () => import('./scenes/qa'),
    ...spec,
    start: span.start,
    end: span.end,
    params: { ...params, entry: first ? 'fade' : 'none', exit: last ? 'fade' : 'none' },
  };
};

/** A card: the opening, a chapter's, or the end card. */
function card(id: string, o: Obj, first: boolean, last: boolean): ShotSpec {
  const ws = wordsOf(id);
  const span = vo.scenes.find((x) => x.id === id)!;
  return scene(id, { kind: 'card', ...o, words: ws.map((w) => ({ w: w.w, s: w.start - span.start, e: w.end - span.start })), visuals: [] }, first, last);
}

function shots(): ShotSpec[] {
  const out: ShotSpec[] = [];
  out.push(card('intro', { card: 'intro', kicker: 'Student FAQ', title: 'Exam day,\nanswered.', sub: 'Twenty-six questions, a sentence or two each.' }, true, false));
  let ch = 0;
  for (const q of QS) {
    if (q.chapter && q.chapter !== ch) {
      ch = q.chapter;
      // the screen layer shows the chapter's first question under the title card (the tablet is on screen there)
      out.push(card(`c${ch}`, { card: 'chapter', num: ch, title: CHAPTERS[ch - 1], next: resolve(q.id, q.visuals)[0] }, false, false));
    }
    const ws = wordsOf(q.id);
    const span = vo.scenes.find((s) => s.id === q.id)!;
    const first = ws[0]?.w ?? '';
    const yn = /^(No|Yes)\.$/.test(first) ? first : '';
    out.push(scene(q.id, {
      kind: 'qa', q: q.q, big: yn,
      words: ws.map((w) => ({ w: w.w, s: w.start - span.start, e: w.end - span.start })),
      visuals: resolve(q.id, q.visuals),
    }, false, false));
  }
  out.push(card('outro', { card: 'outro', items: ['Your answers are saved on the tablet as you write.', 'Time lost to a problem is given back.', 'Raise your hand; the invigilator will help.'] }, false, true));
  return out;
}

// VITE_LAYER=screen renders the screen layer alone (2560 x 1600: the screenshot states, 0.25 s crossfades, the highlight
// boxes and the tap discs; no frame, background, captions, labels or camera; blank on the cards): a Blender tablet's screen.
const SCREEN = import.meta.env.VITE_LAYER === 'screen';
// VITE_LAYER=comp: the composite: the Blender plates (out/slate-faq/plates/{open,screen,end}) with the engine's overlays over them
// (scenes/overlay.ts: question, captions, labels on their tracked highlights, titles).
const COMP = import.meta.env.VITE_LAYER === 'comp';
// the plates' first film frames (data/camera.json: the card runs)
const PLATE_F0: Record<string, number> = { open: 0, screen: 189, end: 8192 };

export default defineFilm({
  ...config,
  ...(SCREEN ? { format: { width: 2560, height: 1600 } } : {}),
  fonts: {
    faces: [400, 500, 600, 700, 800].map((w) => ({ family: `Hanken-${w}`, url: `fonts/HankenGrotesk-${w}.ttf`, role: 'display', weight: w })),
    replace: ['display'],
  },
  post: { exposure: 1.0, vignette: 0, grain: 0, bloom: 0, halation: 0, ca: 0 },
  scenes: shots().map((s): ShotSpec => {
    if (SCREEN) return { ...s, scene: () => import('./scenes/screen') };
    if (!COMP) return s;
    const p = s.params as Obj;
    const mode = p.kind === 'qa' ? 'qa' : p.card === 'intro' ? 'open' : p.card === 'outro' ? 'end' : 'chapter';
    const shot = mode === 'open' ? 'open' : mode === 'end' ? 'end' : 'screen';
    return {
      ...s, scene: Stack,
      params: { layers: [
        { scene: PlateShot, params: { plate: shot, f0: PLATE_F0[shot], missing: 'slate', background: 'theme' } },
        { scene: () => import('./scenes/overlay'), params: { ...p, mode } },
      ] },
    };
  }),
});
