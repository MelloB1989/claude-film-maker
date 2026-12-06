// Film 6, "Tools": what the picture does on each line of the narration (data/script.json). Positions are the
// screenshot's pixels (2560 x 1600). Real shots (the 1 Dec screens; the tool rail, flyouts, select bar, text bar, ruler
// and calculator are unchanged in the app since): '10-shapes-flyout', '12-select-tool', '13-text-tool',
// '15-ruler-on-page', '16-calculator'. Placeholders ('t-...': data/placeholders.json) for what is new or not shot.
import type { SceneDir } from './lib/tour';
import ph from './data/placeholders.json';

const B = ph.shots;
const mid = (b: number[]): [number, number] => [b[0]! + b[2]! / 2, b[1]! + b[3]! / 2];
const TB = 2488; // the tool rail's column
const RAIL = { shapes: 998, select: 1105, text: 1210, ruler: 1340, calc: 1445 };

export const SCENES: SceneDir[] = [
  {
    id: 'intro', shots: [[0, '17-question-paper-1206'], ['@If', 't-rail-limited']], view: { at: [1700, 900], zoom: 1.25 },
    rings: [{ at: [TB, 1300], w: 150, h: 380, from: '@bar', to: '@your' }, { at: mid(B['t-rail-limited'].boxes.rail), w: 120, h: 1010, from: '@your' }],
    labels: [{ at: [TB, 1160], text: 'Text · Ruler · Calculator', from: '@bar', to: '@your' }, { at: mid(B['t-rail-limited'].boxes.rail), text: 'Not allowed: not shown', from: '@your' }],
  },
  {
    id: 'shapes', shots: [[0, '10-shapes-flyout-1206'], ['@Drag', 't-shape-drag'], ['@Pin', '10-shapes-flyout-1206']], view: { at: [1700, 900], zoom: 1.3 },
    pen: [['@Shapes-0.5', TB, RAIL.shapes, false], ['@Shapes', TB, RAIL.shapes, true], ['@Pin+0.4', 1238, 1072, true]],
    rings: [
      { at: [TB, RAIL.shapes], r: 60, from: '@Shapes', to: '@Shapes+1.4' }, { at: [1790, 1072], w: 1290, h: 190, from: '@Shapes+1.4', to: '@Drag' }, { at: mid(B['t-shape-drag'].boxes.badge), w: 270, h: 70, from: '@badge', to: '@Pin' },
      { at: [1238, 1072], w: 190, h: 190, from: '@Pin' },
    ],
    labels: [{ at: [1790, 960], text: 'Shapes', from: '@Shapes', to: '@Drag' }, { at: mid(B['t-shape-drag'].boxes.badge), text: 'Size', from: '@badge', to: '@Pin', below: true }, { at: [1238, 960], text: 'Pin shape', from: '@Pin' }],
  },
  {
    id: 'select', shots: [[0, 'q-copied']], view: { at: [1700, 900], zoom: 1.5 },
    pen: [['@Select-0.5', TB, RAIL.select, false], ['@Select', TB, RAIL.select, true], ['@tap+0.4', 1719, 895, true], ['@Drag', 1719, 895, true], ['@Drag+1.2', 2127, 1095, true]],
    rings: [{ at: [TB, RAIL.select], r: 80, from: '@Select', to: '@tap' }, { at: [1719, 895], w: 840, h: 410, from: '@tap', to: '@corner' }, { at: [2127, 1095], r: 60, from: '@corner' }],
    labels: [{ at: [TB, RAIL.select - 100], text: 'Select', from: '@Select', to: '@tap' }, { at: [1719, 640], text: 'Tap or draw loop', from: '@tap', to: '@corner' }, { at: [2127, 1180], text: 'Resize', from: '@corner', below: true }],
  },
  {
    id: 'bar', shots: [[0, 'q-copied']], view: { at: [1900, 1000], zoom: 1.6 },
    rings: [{ at: [1725, 1512], w: 780, h: 110, from: '@Copy', to: '@Undo' }, { at: [TB, 353], w: 170, h: 270, from: '@Undo' }],
    labels: [{ at: [1725, 1420], text: 'Copy · Cut · Paste · Delete', from: '@Copy', to: '@Undo' }, { at: [TB, 250], text: 'Undo', from: '@Undo' }],
  },
  {
    id: 'text', shots: [[0, '13-text-tool-1206']], view: { at: [1900, 650], zoom: 1.5 },
    pen: [['@Text-0.5', TB, RAIL.text, false], ['@Text', TB, RAIL.text, true], ['@tap+0.3', 1900, 700, true]],
    rings: [{ at: [TB, RAIL.text], r: 80, from: '@Text', to: '@bar' }, { at: [1750, 284], w: 870, h: 115, from: '@bar', to: '@Done' }, { at: [2091, 285], w: 190, h: 100, from: '@Done' }],
    labels: [{ at: [TB, RAIL.text - 100], text: 'Text', from: '@Text', to: '@bar' }, { at: [1700, 380], text: 'Size · Bold · Italic', from: '@bar', to: '@Done', below: true }, { at: [2091, 380], text: 'Done', from: '@Done', below: true }],
  },
  {
    id: 'ruler', shots: [[0, 't-ruler-only'], ['@Start', 't-ruler-line']], view: { at: [1700, 900], zoom: 1.35 },
    pen: [['@ruler-0.5', TB, RAIL.ruler, false], ['@ruler', TB, RAIL.ruler, true]],
    rings: [{ at: [TB, RAIL.ruler], r: 60, from: '@ruler', to: '@drag' }, { at: [1675, 895], w: 880, h: 130, from: '@drag', to: '@Start' }, { at: mid(B['t-ruler-line'].boxes.line), w: 880, h: 130, from: '@Start', to: '@rules' }, { at: mid(B['t-ruler-line'].boxes.badge), w: 190, h: 70, from: '@rules' }],
    labels: [{ at: [1675, 740], text: 'Drag · Turn', from: '@drag', to: '@Start' }, { at: mid(B['t-ruler-line'].boxes.badge), text: 'Length', from: '@rules', below: true }],
  },
  {
    id: 'inst', shots: [[0, 't-instruments'], ['@protractor+0.2', 't-protractor']], view: { at: [1900, 1000], zoom: 1.3 },
    rings: [{ at: mid(B['t-instruments'].boxes.flyout), w: 740, h: 280, from: '@protractor-0.5', to: '@protractor+1.5' }, { at: mid(B['t-protractor'].boxes.protractor), w: 780, h: 410, from: '@shows' }],
    labels: [{ at: mid(B['t-instruments'].boxes.flyout), text: 'If your exam adds', from: '@protractor-0.5', to: '@protractor+1.5' }, { at: mid(B['t-protractor'].boxes.protractor), text: 'Protractor', from: '@shows', below: true }],
  },
  {
    id: 'calc', shots: [[0, '16-calculator-1206']], view: { at: [1950, 900], zoom: 1.35 },
    pen: [['@tap-0.5', TB, RAIL.calc, false], ['@tap', TB, RAIL.calc, true], ['@Close-0.3', 2313, 262, true]],
    rings: [{ at: [TB, RAIL.calc], r: 80, from: '@calculator', to: '@drag' }, { at: [1998, 262], w: 770, h: 90, from: '@drag', to: '@Close' }, { at: [2313, 262], w: 200, h: 90, from: '@Close' }],
    labels: [{ at: [TB, RAIL.calc - 100], text: 'Calculator', from: '@calculator', to: '@drag' }, { at: [1998, 170], text: 'Drag to move', from: '@drag', to: '@Close' }, { at: [2313, 350], text: 'Close', from: '@Close', below: true }],
  },
  {
    id: 'calc2', shots: [[0, '16-calculator-1206'], ['@MODE', 't-calc-mode']], view: { at: [2000, 900], zoom: 1.45 },
    rings: [{ at: [1848, 262], w: 350, h: 90, from: '@SHIFT', to: '@MODE' }, { at: [1689, 720], w: 170, h: 90, from: '@SHIFT', to: '@MODE' }, { at: mid(B['t-calc-mode'].boxes.list), w: 790, h: 930, from: '@MODE' }],
    labels: [{ at: [1848, 262], text: 'MODE', from: '@SHIFT', to: '@MODE', below: true }, { at: mid(B['t-calc-mode'].boxes.list), text: 'Matrices · Equations · Statistics…', from: '@MODE' }],
  },
];

export const RECAP = ['Your exam decides which tools you get', 'Select moves, resizes, copies and deletes', 'Drag a ruler with one finger, turn it with two', 'The calculator never writes onto your page'];
