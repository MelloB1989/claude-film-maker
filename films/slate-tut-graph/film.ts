// Slate student guide 4: graph paper. Choosing it, the Graph button and its Point, Axes, Line and Curve tools, what
// Slate does not do for you, and which papers count as graph paper. One scene per line of the narration
// (data/script.json); the app's screens come from assets/shots/ (private); screens not yet shot are marked
// placeholders (data/placeholders.json lists each with the app state that reaches it, and the control boxes the
// rings point at). Every graph screen is new since 1 Dec.
import { defineFilm } from '@engine/film';
import { buildFilm, spots, type SceneDir } from './lib/storyboard';
import PH from './data/placeholders.json';
import vo from './data/vo.json';
import config from './film.json';

const S = spots(PH);
const view = (x: number, y: number, zoom: number) => ({ at: [x, y] as [number, number], zoom });
const RULED = 'g4-09-tool-rail-ruled', PICK = 'g4-01-paper-picker-graph', RAIL = 'g4-02-graph-rail', PANEL = 'g4-03-graph-panel';

export const SCENES: SceneDir[] = [
  { id: 'intro', sting: true },
  {
    id: 'switch', shots: [[0, RULED], ['@Tap+0.2', PICK]], view: view(1280, 680, 1.4),
    pen: [[0, 'rest'], ['@paper-0.4', ...S.at(RULED, 'paper'), false], ['@Tap', ...S.at(RULED, 'paper'), true], ['@choose', ...S.at(PICK, 'graph5'), true], ['@choose+0.8', 'rest']],
    rings: [S.ring(RULED, 'paper', '@Tap-0.6', '@Tap+0.2'), S.ring(PICK, 'graph5', '@choose')],
    labels: [S.label(RULED, 'paper', 'Paper button', '@Tap-0.6', '@Tap+0.2', true), S.label(PICK, 'graph5', 'Graph 5 mm', '@choose', undefined, true)],
  },
  {
    id: 'appear', shots: [[0, RAIL]], view: view(1800, 1000, 1.4),
    pen: [[0, 'rest'], ['@Graph button-0.4', ...S.at(RAIL, 'graph'), false], ['@Graph button', ...S.at(RAIL, 'graph'), true], ['@Graph button+0.8', 'rest']],
    rings: [S.ring(RAIL, 'graph', '@Graph', undefined, 16)],
    labels: [S.label(RAIL, 'graph', 'Graph', '@Graph button')],
  },
  {
    id: 'panel', shots: [[0, PANEL]], view: view(1900, 1050, 1.5),
    rings: [S.ring(PANEL, 'flyout', '@Point')],
    labels: [S.label(PANEL, 'flyout', 'Point · Axes · Line · Curve', '@Point', undefined, true)],
  },
  {
    id: 'point', shots: [[0, 'g4-04-point']], view: view(1100, 800, 1.3),
    pen: [[0, 'rest'], ['@tap-0.4', ...S.at('g4-04-point', 'cross'), false], ['@tap', ...S.at('g4-04-point', 'cross'), true], ['@tap+0.8', 'rest']],
    rings: [S.ring('g4-04-point', 'cross', '@small', undefined, 30)],
    labels: [S.label('g4-04-point', 'cross', 'Snaps to grid', '@snaps', undefined, true)],
  },
  {
    id: 'axes', shots: [[0, 'g4-05-origin-ring'], ['@Slate', 'g4-05-axes-drawn']], view: view(1000, 950, 1.3),
    rings: [S.ring('g4-05-origin-ring', 'origin', '@origin', '@Slate'), S.ring('g4-05-axes-drawn', 'xaxis', '@Slate', '@You', 14), S.ring('g4-05-axes-drawn', 'yaxis', '@Slate', '@You', 14)],
    labels: [S.label('g4-05-origin-ring', 'origin', 'Origin', '@origin', '@Slate', true), S.label('g4-05-axes-drawn', 'xaxis', 'Arrows and ticks', '@arrows', '@You', true)],
  },
  {
    id: 'line', shots: [[0, 'g4-06-line']], view: view(1300, 800, 1.3),
    rings: [S.ring('g4-06-line', 'line', '@straight')],
    labels: [S.label('g4-06-line', 'line', 'Line: two points', '@one', undefined, true)],
  },
  {
    id: 'curve', shots: [[0, 'g4-07-curve']], view: view(1150, 1000, 1.25),
    pen: [[0, 'rest'], ['@Done-0.4', ...S.at('g4-07-curve', 'done'), false], ['@Done', ...S.at('g4-07-curve', 'done'), true], ['@Done+0.8', 'rest']],
    rings: [S.ring('g4-07-curve', 'points', '@crosses', '@Done'), S.ring('g4-07-curve', 'done', '@Done', '@All'), S.ring('g4-07-curve', 'allpoints', '@All')],
    labels: [S.label('g4-07-curve', 'done', 'Done', '@Done', '@All'), S.label('g4-07-curve', 'allpoints', 'All points', '@All', undefined, true)],
  },
  {
    id: 'what', shots: [[0, 'g4-08-curve-drawn']], view: view(1000, 900, 1.2),
    rings: [S.ring('g4-08-curve-drawn', 'numbers', '@number')],
    labels: [S.label('g4-08-curve-drawn', 'numbers', 'You write the numbers', '@number', undefined, true)],
  },
  { id: 'ink', shots: [[0, 'g4-08-curve-drawn']], view: view(1150, 800, 1.1), rings: [S.ring('g4-08-curve-drawn', 'curve', '@ordinary')], labels: [S.label('g4-08-curve-drawn', 'curve', 'Ordinary ink', '@ordinary', undefined, true)] },
  {
    id: 'which', shots: [[0, 'g4-10-papers-graph'], ['@Isometric', 'g4-09-tool-rail-ruled']], view: view(1600, 690, 1.35),
    rings: [S.ring('g4-10-papers-graph', 'graphs', '@five', '@Isometric'), S.ring('g4-09-tool-rail-ruled', 'rail', '@Isometric', undefined, 20)],
    labels: [S.label('g4-10-papers-graph', 'graphs', 'Graph paper', '@five', '@Isometric'), S.label('g4-09-tool-rail-ruled', 'rail', 'No Graph button', '@Isometric', undefined, true)],
  },
  { id: 'end', end: { recap: ['Pick graph paper first', 'Then Graph, and a tool', 'You write the numbers'], at: ['@Remember', '@Then', '@You'] } },
];

export const N = 4, TITLE = 'Graph paper';
export default defineFilm(buildFilm({ config, vo, n: N, title: TITLE, scenes: SCENES }));
