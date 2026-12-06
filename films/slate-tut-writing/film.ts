// Slate student guide 2: writing. The pen, palm rejection, the tool rail, ink and widths, the highlighter, the eraser,
// undo and redo, zoom, smoothing, the pen's side button, straightening, left-handed. One scene per line of the narration
// (data/script.json); the app's screens come from assets/shots/ (private); screens not yet shot are marked
// placeholders (data/placeholders.json lists each with the app state that reaches it, and the control boxes the rings
// point at).
import { defineFilm } from '@engine/film';
import { buildFilm, spots, type SceneDir } from './lib/storyboard';
import PH from './data/placeholders.json';
import vo from './data/vo.json';
import config from './film.json';

const S = spots(PH);
const view = (x: number, y: number, zoom: number) => ({ at: [x, y] as [number, number], zoom });
const W1 = 'w2-01-writing', INK = 'w2-02-ink-flyout';
const RAILVIEW = view(1800, 950, 1.4);
// the rail's tools, named as the voice says them: each ring lasts until the next is said
const RAILWORDS: [string, string][] = [['undo', 'undo'], ['redo', 'redo'], ['pen', 'pen'], ['highlighter', 'highlighter'], ['eraser', 'eraser'], ['ink', 'ink'], ['shapes', 'shapes'], ['select', 'select'], ['text', 'text'], ['ruler', 'instruments'], ['calculator', 'calculator']];
const railRings = RAILWORDS.map(([ctl, word], i) => S.ring(W1, ctl, `@${word}`, RAILWORDS[i + 1] ? `@${RAILWORDS[i + 1]![1]}` : undefined, 14));
const railPen = RAILWORDS.map(([ctl, word]) => [`@${word}`, ...S.at(W1, ctl), true] as [string, number, number, boolean]);

export const SCENES: SceneDir[] = [
  { id: 'intro', sting: true },
  {
    id: 'pen', shots: [[0, W1]], view: view(1300, 900, 1.25),
    ink: { text: 'Q2. Work done = F d', at: [330, 950], size: 100, from: '@Only', to: '@never' },
    rings: [S.ring(W1, 'pen', '@harder', undefined, 14)],
    labels: [S.label(W1, 'pen', 'Pen', '@harder')],
  },
  {
    id: 'palm', shots: [[0, W1]], view: view(1300, 950, 1.3),
    palm: { at: [1350, 1200], from: 0.3 },
    rings: [S.ring(W1, 'palmzone', '@rest', undefined, 40)],
    labels: [S.label(W1, 'palmzone', 'Palm resting: ignored', '@ignores')],
  },
  {
    id: 'rail', shots: [[0, W1]], view: RAILVIEW,
    pen: [['@rail-0.4', 2488, 300, false], ...railPen.slice(0, 10), [`@${RAILWORDS[10]![1]}`, ...S.at(W1, 'calculator'), true]] as never,
    rings: railRings,
    labels: [S.label(W1, 'rail', 'The tool rail', '@rail', '@undo')],
  },
  {
    id: 'ink', shots: [[0, INK]], view: view(1800, 950, 1.4),
    pen: [[0, 'rest'], ['@ink-0.3', ...S.at(INK, 'colours'), false], ['@blue', 2000, 780, true], ['@blue+0.8', 'rest']],
    rings: [S.ring(INK, 'colours', '@blue', '@fine'), S.ring(INK, 'widths', '@fine', undefined, 14)],
    labels: [S.label(INK, 'colours', 'Blue · Black · Red · Green', '@blue', '@fine'), S.label(INK, 'widths', 'Fine · Medium · Bold', '@fine', undefined, true)],
  },
  {
    id: 'hl', shots: [[0, 'w2-03-highlighter-flyout']], view: view(1800, 950, 1.4),
    rings: [S.ring('w2-03-highlighter-flyout', 'colours', '@yellow')],
    labels: [S.label('w2-03-highlighter-flyout', 'colours', 'Yellow · Green · Pink · Blue', '@yellow', undefined, true)],
  },
  {
    id: 'eraser', shots: [[0, 'w2-04-eraser-flyout']], view: view(1800, 950, 1.4),
    rings: [S.ring('w2-04-eraser-flyout', 'sizes', '@three')],
    labels: [S.label('w2-04-eraser-flyout', 'sizes', 'Small · Medium · Large', '@three', undefined, true)],
  },
  {
    id: 'undo', shots: [[0, W1]], view: RAILVIEW,
    pen: [[0, 'rest'], ['@Undo-0.4', ...S.at(W1, 'undo'), false], ['@Undo', ...S.at(W1, 'undo'), true], ['@redo', ...S.at(W1, 'redo'), true], ['@redo+0.8', 'rest']],
    rings: [S.ring(W1, 'undo', '@Undo', '@redo', 14), S.ring(W1, 'redo', '@redo', undefined, 14)],
    labels: [S.label(W1, 'undo', 'Undo · Redo', '@Undo')],
  },
  {
    id: 'zoom', shots: [[0, W1], ['@minus', 'w2-05-zoomed']], view: view(2000, 320, 1.6),
    pen: [[0, 'rest'], ['@minus-0.4', ...S.at(W1, 'zoomout'), false], ['@minus', ...S.at(W1, 'zoomout'), true], ['@percentage', ...S.at(W1, 'zoompct'), true], ['@percentage+0.8', 'rest']],
    rings: [S.ring(W1, 'zoomout', '@minus', '@percentage'), S.ring(W1, 'zoomin', '@minus', '@percentage'), S.ring(W1, 'zoompct', '@percentage', '@Pinching')],
    labels: [S.label(W1, 'zoompct', 'Tap % to fit', '@percentage', '@Pinching', true)],
  },
  {
    id: 'smooth', shots: [[0, 'w2-06-smooth-closeup']], view: view(900, 1130, 1.9),
    rings: [S.ring('w2-06-smooth-closeup', 'ink', '@loops')],
    labels: [S.label('w2-06-smooth-closeup', 'ink', 'Always on · no setting', '@always', undefined, true)],
  },
  {
    id: 'button', shots: [[0, INK]], view: view(1800, 1050, 1.4),
    rings: [S.ring(INK, 'penbutton', '@Hold')],
    labels: [S.label(INK, 'penbutton', 'Pen button: Move page', '@move', undefined, true)],
  },
  {
    id: 'straight', shots: [[0, 'w2-07-straighten']], view: view(900, 1250, 1.8),
    rings: [S.ring('w2-07-straighten', 'line', '@Hold')],
    labels: [S.label('w2-07-straighten', 'line', 'Hold still: it straightens', '@Hold', undefined, true)],
  },
  {
    id: 'left', shots: [[0, 'w2-08-menu-left-handed'], ['@moves', 'w2-09-left-handed-on']], view: view(1500, 800, 1.2),
    pen: [[0, 'rest'], ['@menu-0.4', ...S.at('w2-08-menu-left-handed', 'lefty'), false], ['@menu', ...S.at('w2-08-menu-left-handed', 'lefty'), true], ['@menu+0.8', 'rest']],
    rings: [S.ring('w2-08-menu-left-handed', 'lefty', '@Left-handed', '@moves'), S.ring('w2-09-left-handed-on', 'rail', '@moves', undefined, 20)],
    labels: [S.label('w2-08-menu-left-handed', 'lefty', 'Left-handed', '@Left-handed', '@moves', true)],
  },
  { id: 'end', end: { recap: ['Only the pen writes', 'Your palm can rest', 'Zoom with − and +'], at: ['@Remember', '@Your', '@Zoom'] } },
];

export const N = 2, TITLE = 'Writing';
export default defineFilm(buildFilm({ config, vo, n: N, title: TITLE, scenes: SCENES }));
