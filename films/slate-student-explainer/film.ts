// Slate, for students: how the exam on the tablet works, in about eighty seconds. Shown inside the app before its
// hands-on practice, so it is calm and plain: the app's real screens on a tablet, a pen that
// taps where the voice says, one ring and one label at a time, large captions for a tablet with its sound off.
//
// One scene of the narration per idea (data/script.json, one line each). A scene is one or more shots, one per
// screenshot, cut as the app's screen changes; their windows and every time in them come from the voice's measured words (data/vo.json,
// film-edit), named by the word they land on ('@eraser': when the voice says "eraser"), so a re-cut voice re-times the
// picture. Positions are the screenshot's pixels (2560 x 1600), as read off assets/shots/.
import { defineFilm, type ShotSpec } from '@engine/film';
import { Captions } from '@kit/overlays';
import vo from './data/vo.json';
import config from './film.json';

type XY = [number, number];
type T = number | string; // seconds from the scene's start, or '@word' / '@two words' (+/- seconds: '@word+0.4')
interface View { at: XY; zoom: number }
interface SceneDir {
  id: string;
  shots: [T, string][];
  view: View;
  pen?: ([T, number, number, boolean] | [T, 'rest'])[];
  rings?: { at: XY; r?: number; w?: number; h?: number; from?: T; to?: T }[];
  labels?: { at: XY; text: string; from?: T; to?: T; below?: boolean }[];
  ink?: { text: string; at: XY; size: number; from: T; to: T };
  palm?: { at: XY; from: T };
}

const TB = 2488; // the tool dock's column
const BAR = 148; // the page bar's row
const WHOLE: View = { at: [1280, 800], zoom: 1 };

const SCENES: SceneDir[] = [
  { id: 'intro', shots: [[0, '01-signin-empty']], view: WHOLE },
  {
    id: 'signin', shots: [[0, '01-signin-empty'], ['@roll', '02-signin-filled']], view: { at: [1700, 820], zoom: 1.45 },
    pen: [[0.9, 2000, 660, false], ['@roll', 2000, 660, true], ['@exam code', 2000, 870, true], ['@reads+0.5', 2010, 1024, true]],
    rings: [{ at: [2000, 660], w: 980, h: 150, from: '@roll', to: '@exam code' }, { at: [2000, 870], w: 980, h: 180, from: '@exam code' }],
    labels: [{ at: [2000, 580], text: 'Roll number', from: '@roll', to: '@exam code' }, { at: [2000, 965], text: 'Exam code from the invigilator', from: '@exam code', below: true }],
  },
  {
    id: 'photo', shots: [[0, '03-face-check']], view: { at: [1150, 860], zoom: 1.3 },
    pen: [[0.6, 'rest']],
    rings: [{ at: [740, 860], r: 340, from: '@Look' }],
    labels: [{ at: [740, 495], text: 'Look at the camera', from: '@Look' }],
  },
  {
    id: 'lobby', shots: [[0, '04-lobby']], view: { at: [1750, 860], zoom: 1.35 },
    pen: [['@check-0.6', 2150, 1260, false], ['@check+0.1', 2050, 1250, true], ['@check+0.5', 2250, 1230, true], ['@check+0.8', 2350, 1280, true], ['@wait', 2300, 1300, false]],
    rings: [{ at: [2200, 1265], w: 700, h: 560, from: '@check', to: '@wait+0.3' }, { at: [2190, 330], w: 720, h: 200, from: '@paper opens' }],
    labels: [{ at: [2200, 980], text: 'Check your pen', from: '@check', to: '@wait+0.3' }, { at: [2190, 435], text: 'Opens for everyone at once', from: '@paper opens', below: true }],
  },
  {
    id: 'write', shots: [[0, '05-writing-empty']], view: { at: [1150, 820], zoom: 1.35 },
    ink: { text: 'Q1. A stack is LIFO', at: [300, 610], size: 100, from: '@Write', to: '@palm' },
    palm: { at: [1350, 1200], from: '@palm' },
    labels: [{ at: [1350, 1010], text: 'Your palm can rest here', from: '@palm' }],
  },
  {
    id: 'tools',
    shots: [[0, '06-writing-handwriting'], ['@undo', '09-undo-redo'], ['@eraser', '08-eraser'], ['@colours', '07-pen-ink-flyout'], ['@shapes', '10-shapes-flyout'], ['@select', '12-select-tool']],
    view: { at: [1800, 950], zoom: 1.4 },
    pen: [['@undo-0.6', TB, 353, false], ['@undo', TB, 353, true], ['@undo+0.6', TB, 457, true], ['@eraser', TB, 790, true], ['@colours', TB, 898, true], ['@shapes', TB, 998, true], ['@select', TB, 1105, true], ['@copy', 1100, 1510, true]],
    rings: [
      { at: [TB, 405], w: 170, h: 270, from: '@undo', to: '@eraser' }, { at: [TB, 790], r: 80, from: '@eraser', to: '@colours' },
      { at: [2048, 1045], w: 740, h: 340, from: '@colours', to: '@shapes' }, { at: [1772, 1070], w: 1290, h: 190, from: '@shapes', to: '@select' },
      { at: [1203, 1510], w: 800, h: 130, from: '@copy' },
    ],
    labels: [
      { at: [TB, 250], text: 'Undo · Redo', from: '@undo', to: '@eraser' }, { at: [TB, 690], text: 'Eraser', from: '@eraser', to: '@colours' },
      { at: [2048, 860], text: 'Colours', from: '@colours', to: '@shapes' }, { at: [1772, 960], text: 'Shapes', from: '@shapes', to: '@select' },
      { at: [1203, 1430], text: 'Copy · Cut · Delete', from: '@copy' },
    ],
  },
  {
    id: 'tools2', shots: [[0, '13-text-tool'], ['@ruler', '15-ruler-on-page'], ['@calculator', '16-calculator']], view: { at: [1600, 850], zoom: 1.25 },
    pen: [['@text-0.6', TB, 1210, false], ['@text', TB, 1210, true], ['@ruler', TB, 1340, true], ['@calculator', TB, 1445, true], ['@calculator+1.2', 2300, 1300, false]],
    rings: [{ at: [1660, 415], w: 1420, h: 150, from: '@text', to: '@ruler' }, { at: [1208, 896], w: 1880, h: 240, from: '@ruler', to: '@calculator' }, { at: [2068, 888], w: 980, h: 1390, from: '@calculator' }],
    labels: [{ at: [1660, 320], text: 'Text', from: '@text', to: '@ruler' }, { at: [1208, 760], text: 'Ruler · Protractor', from: '@ruler', to: '@calculator' }, { at: [1500, 520], text: 'Calculator', from: '@calculator' }],
  },
  {
    id: 'pages',
    shots: [[0, '05-writing-empty'], ['@question paper+0.4', '17-question-paper'], ['@Tag+0.5', '19-question-picker'], ['@add a page+0.4', '20-add-page']],
    view: { at: [1300, 760], zoom: 1.2 },
    pen: [['@question paper-0.6', 192, BAR, false], ['@question paper', 192, BAR, true], ['@Tag', 1617, BAR, true], ['@Tag+1.0', 1024, 691, true], ['@add a page', 2438, BAR, true]],
    rings: [{ at: [192, BAR], w: 380, h: 100, from: '@question paper', to: '@Tag' }, { at: [1617, BAR], w: 380, h: 110, from: '@Tag', to: '@Tag+1.2' }, { at: [1275, 800], w: 1150, h: 780, from: '@Tag+1.2', to: '@add a page' }, { at: [2438, BAR], w: 300, h: 100, from: '@add a page' }],
    labels: [{ at: [400, BAR + 60], text: 'Question paper', from: '@question paper', to: '@Tag', below: true }, { at: [1617, BAR + 60], text: 'Writing 2: this page is question 2', from: '@Tag', to: '@add a page', below: true }, { at: [2250, BAR + 60], text: 'Add page', from: '@add a page', below: true }],
  },
  {
    id: 'strike', shots: [[0, '21-strike-dialog'], ['@never', '22-struck-page'], ['@Flag', '23-flag']], view: { at: [1500, 760], zoom: 1.2 },
    pen: [['@Strike-0.6', 1818, 998, false], ['@Strike', 1818, 998, true], ['@Flag', 1875, BAR, true]],
    rings: [{ at: [1818, 998], w: 330, h: 110, from: '@Strike', to: '@never' }, { at: [2202, BAR], w: 330, h: 100, from: '@never', to: '@Flag' }, { at: [1875, BAR], r: 70, from: '@Flag' }],
    labels: [{ at: [1818, 900], text: 'Strike off page', from: '@Strike', to: '@never' }, { at: [2050, BAR + 60], text: 'Never deleted: Restore page', from: '@never', to: '@Flag', below: true }, { at: [1875, BAR + 60], text: 'Flag', from: '@Flag', below: true }],
  },
  {
    // The zoom (+)/(−) buttons were not built yet when the screens were taken: a close-up, named by callouts.
    id: 'zoom', shots: [[0, '06-writing-handwriting']], view: { at: [900, 720], zoom: 1.9 },
    pen: [[0.4, 'rest']],
    labels: [{ at: [1350, 560], text: '+  Zoom in', from: '@plus' }, { at: [1350, 900], text: '−  Zoom out', from: '@minus', below: true }],
  },
  {
    id: 'review', shots: [[0, '26-review'], ['@Submit', '27-submit-confirm']], view: { at: [1500, 760], zoom: 1.2 },
    pen: [['@Review-0.6', 2370, 95, false], ['@Submit', 1603, 970, true]],
    rings: [{ at: [2370, 95], w: 310, h: 110, from: '@Review+0.8', to: '@Submit' }, { at: [1603, 970], w: 320, h: 110, from: '@Submit' }],
    labels: [{ at: [1000, 320], text: 'Every answer, page by page', from: '@Review', to: '@Submit', below: true }, { at: [1603, 880], text: 'Submit now', from: '@Submit' }],
  },
  {
    id: 'finish', shots: [[0, '28-receipt'], ['@feedback', '28b-feedback-filled'], ['@Finish', '28c-receipt-after-feedback'], ['@leave', '29a-handback-confirm']],
    view: { at: [1280, 860], zoom: 1.1 },
    pen: [['@receipt', 900, 1100, false], ['@feedback', 2050, 1100, false], ['@feedback+0.5', 2370, 1434, true], ['@Finish', 1275, 1475, true], ['@leave', 1388, 1475, true], ['@leave+1.2', 'rest']],
    rings: [{ at: [680, 1080], w: 900, h: 520, from: '@receipt', to: '@feedback' }, { at: [2240, 900], w: 1150, h: 1450, from: '@feedback', to: '@Finish' }, { at: [1275, 1475], w: 650, h: 110, from: '@Finish', to: '@leave' }],
    labels: [{ at: [680, 790], text: 'Your receipt', from: '@receipt', to: '@feedback' }, { at: [2240, 240], text: 'Quick feedback', from: '@feedback', to: '@Finish', below: true }, { at: [1275, 1380], text: 'Finish', from: '@Finish', to: '@leave' }],
  },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Scene time (s from the scene's start) of a T: '@first words' is when the voice starts saying them. */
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

const resolve = (id: string, o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (k === 'from' || k === 'to') && v !== undefined ? timeIn(id, v as T) : v]));

function shots(): ShotSpec[] {
  const out: ShotSpec[] = [];
  let prevView = { ...WHOLE, zoom: 0.94 };
  let prevPen: [number, number, number, boolean] | [number, 'rest'] = [0, 'rest'];
  for (const d of SCENES) {
    const span = vo.scenes.find((s) => s.id === d.id);
    if (!span) throw new Error(`no scene '${d.id}' in data/vo.json`);
    const pen = (d.pen ?? []).map((k) => [timeIn(d.id, k[0]), ...k.slice(1)] as [number, number, number, boolean] | [number, 'rest']);
    // the pen goes on from where the last scene left it
    pen.unshift(prevPen[1] === 'rest' ? [0, 'rest'] : [0, prevPen[1], prevPen[2] as number, false]);
    prevPen = pen.at(-1)!;
    const scene = {
      view: { from: prevView, to: d.view, viewDur: d.id === 'intro' ? 4 : 1.3 },
      pen,
      rings: (d.rings ?? []).map((r) => resolve(d.id, r)),
      labels: (d.labels ?? []).map((l) => resolve(d.id, l)),
      ink: d.ink && resolve(d.id, d.ink),
      palm: d.palm && resolve(d.id, d.palm),
    };
    prevView = d.view;
    const starts = d.shots.map(([t]) => timeIn(d.id, t));
    d.shots.forEach(([, src], k) => {
      const start = span.start + starts[k]!;
      const end = k + 1 < d.shots.length ? span.start + starts[k + 1]! : span.end;
      const first = out.length === 0, last = d.id === 'finish' && k === d.shots.length - 1;
      out.push({
        id: k ? `${d.id}-${k + 1}` : d.id,
        scene: () => import('./scenes/tablet'),
        start,
        end,
        // a new scene cross-fades in (between the voice's lines); within a scene the app's screen simply changes
        transition: first ? undefined : k === 0 ? 'xfade' : 'cut',
        params: {
          src: `assets/shots/${src}.png`,
          offset: starts[k],
          entry: first ? 'fade' : 'none',
          entryDur: 1.2,
          exit: last ? 'fade' : 'none',
          exitDur: 1.4,
          ...scene,
        },
      });
    });
  }
  return out;
}

export default defineFilm({
  ...config,
  scenes: shots(),
  overlays: [
    {
      // large, plain captions for a tablet with its sound off: whole phrases, each word lit as it is spoken
      id: 'captions', scene: Captions,
      params: { style: 'karaoke', pill: false, maxWords: 12, maxChars: 56, size: 56, weight: 700, box: true, dim: 0.55, position: 'bottom', hold: 0.5 },
    },
  ],
});
