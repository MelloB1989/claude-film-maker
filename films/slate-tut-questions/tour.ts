// Film 5, "The question paper": what the picture does on each line of the narration (data/script.json). Positions are
// the screenshot's pixels (2560 x 1600). Shots: the 1 Dec screens where they still match the app ('17-question-paper',
// '19-question-picker': the paper and the picker), and placeholders ('q-...': data/placeholders.json) for the screens that
// are new or changed since, until the bench shots arrive (swap_shots.py).
import type { SceneDir } from './lib/tour';
import ph from './data/placeholders.json';

const B = ph.shots;
const mid = (b: number[]): [number, number] => [b[0]! + b[2]! / 2, b[1]! + b[3]! / 2];
const BAR = 148;

export const SCENES: SceneDir[] = [
  { id: 'intro', shots: [[0, '17-question-paper']], view: { at: [1280, 800], zoom: 1 } },
  {
    id: 'layout', shots: [[0, 'q-side'], ['@One', 'q-oneq'], ['@Focus', '17-question-paper']], view: { at: [1280, 800], zoom: 1.05 },
    pen: [[0.5, 2495, 95, false], ['@Menu', 2495, 95, true], ['@Menu+1.0', 'rest']],
    rings: [{ at: [2495, 95], r: 90, from: '@Menu', to: '@Side' }, { at: mid(B['q-side'].boxes.paper), w: 1050, h: 1330, from: '@Side', to: '@One' }, { at: mid(B['q-oneq'].boxes.pane), w: 2370, h: 420, from: '@One', to: '@Focus' }, { at: [192, BAR], w: 380, h: 100, from: '@Question paper' }],
    labels: [{ at: [2495, 190], text: 'Menu', from: '@Menu', to: '@Side', below: true }, { at: [600, 330], text: 'Side', from: '@Side', to: '@One', below: true }, { at: [1280, 700], text: 'One Q', from: '@One', to: '@Focus' }, { at: [192, BAR + 60], text: 'Question paper', from: '@Focus', below: true }],
  },
  {
    id: 'cards', shots: [[0, '17-question-paper']], view: { at: [640, 800], zoom: 1.7 },
    rings: [{ at: [230, 458], w: 300, h: 70, from: '@marks', to: '@Compulsory' }, { at: [500, 458], w: 300, h: 70, from: '@Answered', to: '@Answered+2.5' }],
    labels: [{ at: [230, 400], text: 'Marks', from: '@marks', to: '@Compulsory' }, { at: [500, 400], text: 'Answered', from: '@Answered', to: '@Answered+2.5' }],
  },
  {
    id: 'tap', shots: [[0, '17-question-paper']], view: { at: [640, 800], zoom: 1.5 },
    pen: [['@Tap-0.4', 700, 760, false], ['@Tap+0.2', 700, 680, true]],
    rings: [{ at: [600, 675], w: 1060, h: 200, from: '@Tap', to: '@Slate' }],
    labels: [{ at: [600, 560], text: 'Tap a question', from: '@Tap', to: '@Slate' }],
  },
  {
    id: 'long', shots: [[0, 'q-long']], view: { at: [640, 800], zoom: 1.4 },
    pen: [['@Scroll-0.4', 600, 1100, false], ['@Scroll', 600, 1100, true], ['@read', 600, 500, true]],
    rings: [{ at: mid(B['q-long'].boxes.question), w: 1000, h: 900, from: '@never', to: '@Scroll+3' }],
    labels: [{ at: [600, 330], text: 'Scroll to read it all', from: '@Scroll', below: true }],
  },
  {
    id: 'pane', shots: [[0, 'q-split']], view: { at: [1850, 500], zoom: 1.6 },
    rings: [{ at: mid(B['q-split'].boxes.arrows), w: 360, h: 90, from: '@arrows', to: '@plus' }, { at: mid(B['q-split'].boxes.zoom), w: 400, h: 90, from: '@plus' }],
    labels: [{ at: mid(B['q-split'].boxes.arrows), text: 'Change question', from: '@arrows', to: '@plus' }, { at: mid(B['q-split'].boxes.zoom), text: 'Size', from: '@plus' }],
  },
  {
    id: 'fig', shots: [[0, 'q-fig'], ['@Tap Close', 'q-fig-big']], view: { at: [900, 800], zoom: 1.5 },
    pen: [['@Enlarge-0.5', 600, 900, false], ['@Enlarge', mid(B['q-fig'].boxes.enlarge)[0], mid(B['q-fig'].boxes.enlarge)[1], true]],
    rings: [{ at: mid(B['q-fig'].boxes.enlarge), w: 230, h: 80, from: '@Enlarge', to: '@Tap Close' }, { at: mid(B['q-fig-big'].boxes.close), w: 220, h: 90, from: '@Tap Close' }],
    labels: [{ at: mid(B['q-fig'].boxes.enlarge), text: 'Enlarge', from: '@Enlarge', to: '@Tap Close' }, { at: mid(B['q-fig-big'].boxes.close), text: 'Close', from: '@Tap Close', below: true }],
  },
  {
    id: 'copy', shots: [[0, 'q-fig'], ['@lands', 'q-copied']], view: { at: [1000, 800], zoom: 1.4 },
    rings: [{ at: mid(B['q-fig'].boxes.copy), w: 420, h: 80, from: '@Copy', to: '@lands' }, { at: mid(B['q-copied'].boxes.figure), w: 700, h: 450, from: '@Drag', to: '@pull' }, { at: mid(B['q-copied'].boxes.corner), r: 60, from: '@pull', to: '@bin' }, { at: mid(B['q-copied'].boxes.bin), r: 60, from: '@bin' }],
    labels: [{ at: mid(B['q-fig'].boxes.copy), text: 'Copy to my answer', from: '@Copy', to: '@lands' }, { at: mid(B['q-copied'].boxes.figure), text: 'Move', from: '@Drag', to: '@pull', below: true }, { at: mid(B['q-copied'].boxes.corner), text: 'Resize', from: '@pull', to: '@bin', below: true }, { at: mid(B['q-copied'].boxes.bin), text: 'Remove', from: '@bin' }],
  },
  {
    id: 'tag', shots: [[0, 'q-tagbar'], ['@Tap it', '19-question-picker']], view: { at: [1500, 700], zoom: 1.3 },
    pen: [['@Tap it-0.5', 1700, 500, false], ['@Tap it', 1740, 165, true]],
    rings: [{ at: mid(B['q-tagbar'].boxes.tag), w: 320, h: 90, from: '@tag', to: '@Tap it+0.6' }, { at: [1280, 800], w: 1150, h: 780, from: '@Tap it+0.6', to: '@Rough' }, { at: [1030, 1066], w: 420, h: 100, from: '@Rough' }],
    labels: [{ at: mid(B['q-tagbar'].boxes.tag), text: 'Question tag', from: '@tag', to: '@Tap it+0.6', below: true }, { at: [1030, 1066], text: 'Not marked', from: '@Rough' }],
  },
  {
    id: 'flag', shots: [[0, 'q-flagged'], ['@Review', 'review-flagged']], view: { at: [1700, 500], zoom: 1.5 },
    pen: [['@flag-0.5', 1700, 400, false], ['@flag', mid(B['q-flagged'].boxes.flag)[0], mid(B['q-flagged'].boxes.flag)[1], true]],
    rings: [{ at: mid(B['q-flagged'].boxes.flag), r: 70, from: '@flag', to: '@Review' }, { at: mid(B['review-flagged'].boxes.badge), w: 300, h: 70, from: '@Marked' }],
    labels: [{ at: mid(B['q-flagged'].boxes.flag), text: 'Flag', from: '@flag', to: '@Review', below: true }, { at: mid(B['review-flagged'].boxes.badge), text: 'Marked for review', from: '@Marked', below: true }],
  },
];

export const RECAP = ['Pick a layout in the Menu', 'Enlarge a picture, or copy it to your answer', 'The question tag picks the question', 'The flag is a reminder: Review lists it'];
