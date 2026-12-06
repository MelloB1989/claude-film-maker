// Film 7, "Finishing your exam": what the picture does on each line of the narration. Positions are the screenshot's
// pixels (2560 x 1600). Real shots (1 Dec screens that still match the app): '27-submit-confirm' (the dialog),
// '28-receipt', '28b-feedback-filled', '28c-receipt-after-feedback', '29a-handback-confirm'. Placeholders ('f-...':
// data/placeholders.json) for what is new or not shot: Review (page moves since 4 Dec), the held Submit, the warnings,
// the time-up cover and a failed hand-in.
import type { SceneDir } from './lib/tour';
import ph from './data/placeholders.json';

const B = ph.shots;
const mid = (b: number[]): [number, number] => [b[0]! + b[2]! / 2, b[1]! + b[3]! / 2];

export const SCENES: SceneDir[] = [
  { id: 'intro', shots: [[0, 'f-review']], view: { at: [1280, 800], zoom: 1 } },
  {
    id: 'review', shots: [[0, 'f-writing'], ['@Tap one', 'f-review']], view: { at: [1280, 700], zoom: 1.25 },
    pen: [['@Tap-0.5', 2000, 400, false], ['@Tap+0.1', 2310, 48, true], ['@Move-0.4', 560, 1000, false], ['@Move', mid(B['f-review'].boxes.move)[0], mid(B['f-review'].boxes.move)[1], true]],
    rings: [{ at: [2310, 48], w: 250, h: 100, from: '@Tap', to: '@Tap one' }, { at: mid(B['f-review'].boxes.row), w: 2200, h: 480, from: '@Tap one', to: '@Move' }, { at: mid(B['f-review'].boxes.move), w: 360, h: 90, from: '@Move', to: '@Undo' }, { at: mid(B['f-review'].boxes.undoredo), w: 260, h: 100, from: '@Undo' }],
    labels: [{ at: [2310, 130], text: 'Review', from: '@Tap', to: '@Tap one', below: true }, { at: mid(B['f-review'].boxes.row), text: 'Tap a question to open it', from: '@Tap one', to: '@Move' }, { at: mid(B['f-review'].boxes.move), text: 'Move', from: '@Move', to: '@Undo', below: true }, { at: mid(B['f-review'].boxes.undoredo), text: 'Undo page move', from: '@Undo', below: true }],
  },
  {
    id: 'confirm', shots: [[0, '27-submit-confirm-1206']], view: { at: [1280, 800], zoom: 1.5 },
    rings: [{ at: [1280, 710], w: 920, h: 90, from: '@counts', to: '@After' }, { at: [1603, 970], w: 320, h: 110, from: '@After' }],
    labels: [{ at: [1280, 620], text: 'Not answered', from: '@counts', to: '@After' }, { at: [1603, 1060], text: 'Submit now', from: '@After', below: true }],
  },
  {
    id: 'held', shots: [[0, 'f-held']], view: { at: [1280, 330], zoom: 1.15 },
    rings: [{ at: mid(B['f-held'].boxes.submit), w: 250, h: 110, from: '@grey', to: '@It' }, { at: mid(B['f-held'].boxes.line), w: 720, h: 70, from: '@last' }],
    labels: [{ at: mid(B['f-held'].boxes.submit), text: 'Greyed for now', from: '@grey', to: '@It', below: true }, { at: mid(B['f-held'].boxes.line), text: 'Submit opens at…', from: '@last', below: true }],
  },
  {
    id: 'time', shots: [[0, 'f-timeup'], ['@warnings', 'f-banner']], view: { at: [1280, 850], zoom: 1.2 },
    rings: [{ at: mid(B['f-banner'].boxes.banner), w: 1000, h: 210, from: '@warnings' }, { at: mid(B['f-timeup'].boxes.card), w: 1060, h: 560, from: '@locks', to: '@warnings' }],
    labels: [{ at: mid(B['f-timeup'].boxes.card), text: 'Time is up', from: '@locks', to: '@warnings' }, { at: mid(B['f-banner'].boxes.banner), text: 'Time check', from: '@warnings' }],
  },
  {
    id: 'fail', shots: [[0, 'f-fail']], view: { at: [800, 480], zoom: 1.4 },
    rings: [{ at: mid(B['f-fail'].boxes.banner), w: 980, h: 260, from: '@cannot', to: '@Tap' }, { at: mid(B['f-fail'].boxes.retry), w: 240, h: 100, from: '@Tap' }],
    labels: [{ at: mid(B['f-fail'].boxes.banner), text: 'Your answers are safe', from: '@safe', to: '@Tap' }, { at: mid(B['f-fail'].boxes.retry), text: 'Try again', from: '@Tap', below: true }],
  },
  {
    id: 'receipt', shots: [[0, '28c-receipt-after-feedback']], view: { at: [1281, 950], zoom: 1.45 },
    rings: [{ at: [1281, 1038], w: 820, h: 740, from: '@exam', to: '@code' }, { at: [1281, 1095], w: 800, h: 100, from: '@code' }],
    labels: [{ at: [1281, 620], text: 'Your receipt', from: '@exam', to: '@code' }, { at: [1281, 1160], text: 'Note the code', from: '@code', below: true }],
  },
  {
    id: 'feedback', shots: [[0, '28b-feedback-filled']], view: { at: [1900, 800], zoom: 1.35 },
    pen: [['@Tap-0.5', 2200, 1300, false], ['@Tap', 2374, 1437, true], ['@Skip-0.2', 2403, 129, true]],
    rings: [{ at: [1900, 800], w: 1250, h: 1400, from: '@Quick', to: '@Tap' }, { at: [2374, 1437], w: 260, h: 100, from: '@Tap', to: '@Skip' }, { at: [2403, 129], w: 200, h: 90, from: '@Skip' }],
    labels: [{ at: [2374, 1350], text: 'Submit', from: '@Tap', to: '@Skip' }, { at: [2403, 225], text: 'Skip', from: '@Skip', below: true }],
  },
  {
    id: 'handback', shots: [[0, '28c-receipt-after-feedback'], ['@confirm', '29a-handback-confirm-1206']], view: { at: [1280, 1100], zoom: 1.4 },
    pen: [['@Finish-0.6', 1100, 1300, false], ['@Finish', 1275, 1475, true], ['@confirm+0.6', 1386, 1475, true]],
    rings: [{ at: [1275, 1475], w: 620, h: 110, from: '@Finish', to: '@confirm' }, { at: [1386, 1475], w: 380, h: 110, from: '@confirm' }],
    labels: [{ at: [1275, 1380], text: 'Finish and hand the tablet back', from: '@Finish', to: '@confirm' }, { at: [1386, 1380], text: 'Yes, hand it back', from: '@confirm' }],
  },
];

export const RECAP = ['Review: tap a question, or Move a page', 'Submit now cannot be undone', 'If time runs out, Slate hands in for you', 'Note your receipt code'];
