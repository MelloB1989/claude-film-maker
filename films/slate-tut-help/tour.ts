// Film 8, "When something goes wrong": what the picture does on each line of the narration. Positions are the
// screenshot's pixels (2560 x 1600). Every screen here is new since 1 Dec (the pen report, the time credits, the
// covers, the Menu), so each is a placeholder ('h-...': data/placeholders.json) until the bench shots arrive.
import type { SceneDir } from './lib/tour';
import ph from './data/placeholders.json';

const B = ph.shots;
const mid = (b: number[]): [number, number] => [b[0]! + b[2]! / 2, b[1]! + b[3]! / 2];
const ring = (k: keyof typeof B, box: string, from: string, to?: string) => {
  const b = (B[k].boxes as Record<string, number[]>)[box]!;
  return { at: mid(b), w: b[2]!, h: b[3]!, from, to };
};
const label = (k: keyof typeof B, box: string, text: string, from: string, to?: string, below = false) =>
  ({ at: mid((B[k].boxes as Record<string, number[]>)[box]!), text, from, to, below });

export const SCENES: SceneDir[] = [
  { id: 'intro', shots: [[0, 'h-save-pill']], view: { at: [1280, 800], zoom: 1 }, rings: [ring('h-save-pill', 'pill', '@saved')], labels: [label('h-save-pill', 'pill', 'Saved on this tablet', '@saved', undefined, true)] },
  {
    id: 'pen', shots: [[0, 'h-menu']], view: { at: [2000, 600], zoom: 1.4 },
    pen: [['@Menu-0.5', 2400, 300, false], ['@Menu', 2478, 48, true], ['@tap+0.2', mid(B['h-menu'].boxes.pen)[0], mid(B['h-menu'].boxes.pen)[1], true]],
    rings: [{ at: [2478, 48], r: 70, from: '@Menu', to: '@tap' }, ring('h-menu', 'pen', '@tap')],
    labels: [{ at: [2478, 140], text: 'Menu', from: '@Menu', to: '@tap', below: true }, label('h-menu', 'pen', "My pen isn't working", '@tap')],
  },
  {
    id: 'back', shots: [[0, 'h-pen-cover']], view: { at: [1280, 800], zoom: 1.3 },
    pen: [['@Touch-0.5', 1700, 1100, false], ['@Touch+0.3', 1280, 650, true]],
    rings: [{ at: [1280, 800], w: 1040, h: 744, from: '@Touch', to: '@Or' }, ring('h-pen-cover', 'button', '@Or')],
    labels: [{ at: [1280, 400], text: 'Touch with your pen', from: '@Touch', to: '@Or' }, label('h-pen-cover', 'button', 'My pen works again', '@Or', undefined, true)],
  },
  {
    id: 'credit', shots: [[0, 'h-credit']], view: { at: [1300, 1100], zoom: 1.4 },
    rings: [ring('h-credit', 'banner', '@added')],
    labels: [label('h-credit', 'banner', 'Time added back', '@added')],
  },
  {
    id: 'link', shots: [[0, 'h-reconnect']], view: { at: [1280, 800], zoom: 1.3 },
    rings: [ring('h-reconnect', 'card', '@Reconnecting')],
    labels: [label('h-reconnect', 'card', 'Your time is paused', '@paused')],
  },
  {
    id: 'pause', shots: [[0, 'h-paused']], view: { at: [1280, 800], zoom: 1.3 },
    rings: [ring('h-paused', 'card', '@pauses')],
    labels: [label('h-paused', 'card', 'You lose nothing', '@lose')],
  },
  {
    id: 'left', shots: [[0, 'h-left']], view: { at: [1300, 1100], zoom: 1.4 },
    rings: [ring('h-left', 'banner', '@You')],
    labels: [label('h-left', 'banner', 'Recorded for your invigilator', '@recorded')],
  },
  {
    id: 'hand', shots: [[0, 'h-fatal']], view: { at: [1280, 800], zoom: 1.2 },
    rings: [ring('h-fatal', 'card', '@Please')],
    labels: [label('h-fatal', 'card', 'Raise your hand', '@raise')],
  },
];

export const RECAP = ['Your writing is saved as you go', 'My pen isn\'t working pauses your time', 'Lost time is added back', 'To get help: raise your hand'];
