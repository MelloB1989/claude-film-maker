// Slate student guide 3: pages. The page bar's controls, the paper and how the exam decides it, striking a page off.
// One scene per line of the narration (data/script.json); the app's screens come from assets/shots/ (private; screens
// not yet shot are marked placeholders, data/placeholders.json lists each with the app state that reaches it, and
// the control boxes the rings point at).
import { defineFilm } from '@engine/film';
import { buildFilm, spots, WHOLE, type SceneDir } from './lib/storyboard';
import PH from './data/placeholders.json';
import vo from './data/vo.json';
import config from './film.json';

const S = spots(PH);
const BAR = 'p3-01-pagebar';
const view = (x: number, y: number, zoom: number) => ({ at: [x, y] as [number, number], zoom });
const BARVIEW = view(1350, 400, 1.25), SHEETVIEW = view(1250, 620, 1.4);

export const SCENES: SceneDir[] = [
  { id: 'intro', sting: true },
  {
    id: 'bar', shots: [[0, BAR]], view: BARVIEW,
    pen: [[0, 'rest'], ['@arrows-0.5', ...S.at(BAR, 'next'), false], ['@arrows', ...S.at(BAR, 'next'), true], ['@Page 1+0.2', ...S.at(BAR, 'pageof'), false], ['@Page 1+1.0', 'rest']],
    rings: [S.ring(BAR, 'prev', '@arrows', '@arrows+1.0'), S.ring(BAR, 'next', '@arrows+1.0', '@Page 1'), S.ring(BAR, 'pageof', '@Page 1')],
    labels: [S.label(BAR, 'next', 'Previous · Next page', '@arrows', '@Page 1', true), S.label(BAR, 'pageof', 'Page 1 of 2', '@Page 1', undefined, true)],
  },
  {
    id: 'tag', shots: [[0, BAR], ['@Tap+0.2', 'p3-02-question-picker']], view: SHEETVIEW,
    pen: [[0, 'rest'], ['@shows-0.4', ...S.at(BAR, 'tag'), false], ['@Tap', ...S.at(BAR, 'tag'), true], ['@Rough+0.2', ...S.at('p3-02-question-picker', 'rough'), false], ['@Rough+1.0', 'rest']],
    rings: [S.ring(BAR, 'tag', 0.2, '@Tap+0.2'), S.ring('p3-02-question-picker', 'rough', '@Rough')],
    labels: [S.label(BAR, 'tag', 'Question tag', 0.2, '@Tap+0.2', true), S.label('p3-02-question-picker', 'rough', 'Rough work: not marked', '@Rough')],
  },
  {
    id: 'flag', shots: [[0, BAR], ['@marks', 'p3-03-flag-on']], view: BARVIEW,
    pen: [[0, 'rest'], ['@flag-0.5', ...S.at(BAR, 'flag'), false], ['@marks-0.3', ...S.at(BAR, 'flag'), true], ['@marks+0.5', 'rest']],
    rings: [S.ring(BAR, 'flag', '@flag')],
    labels: [S.label(BAR, 'flag', 'Mark for review', '@flag', undefined, true)],
  },
  {
    id: 'add', shots: [[0, BAR], ['@list', 'p3-04-add-paper-list']], view: SHEETVIEW,
    pen: [[0, 'rest'], ['@Add-0.5', ...S.at(BAR, 'add'), false], ['@Add+0.1', ...S.at(BAR, 'add'), true], ['@Add+0.9', 'rest']],
    rings: [S.ring(BAR, 'add', '@Add', '@offers'), S.ring('p3-04-add-paper-list', 'sheet', '@list')],
    labels: [S.label(BAR, 'add', 'Add page', '@Add', '@offers', true)],
  },
  {
    id: 'paper', shots: [[0, BAR], ['@Tap+0.2', 'p3-05-paper-list-all']], view: SHEETVIEW,
    pen: [[0, 'rest'], ['@paper-0.5', ...S.at(BAR, 'paper'), false], ['@Tap', ...S.at(BAR, 'paper'), true], ['@Tap+0.8', 'rest']],
    rings: [S.ring(BAR, 'paper', 0.3, '@Tap+0.2'), S.ring('p3-05-paper-list-all', 'sheet', '@Your')],
    labels: [S.label(BAR, 'paper', 'Paper for this page', 0.3, '@Tap+0.2', true)],
  },
  { id: 'exam', shots: [[0, 'p3-05-paper-list-all']], view: view(1210, 720, 1.45), rings: [S.ring('p3-05-paper-list-all', 'sheet', '@first')], labels: [S.label('p3-05-paper-list-all', 'sheet', 'Exam decides papers', '@decides')] },
  { id: 'types', shots: [[0, 'p3-05-paper-list-all']], view: view(1210, 720, 1.45), rings: [S.ring('p3-05-paper-list-all', 'sheet', 0.2)] },
  {
    id: 'strike', shots: [[0, BAR], ['@Strike', 'p3-06-strike-dialog'], ['@crossed', 'p3-07-struck-page']], view: view(1280, 800, 1.0),
    pen: [[0, 'rest'], ['@Strike-0.5', ...S.at(BAR, 'strike'), false], ['@Strike+0.1', ...S.at(BAR, 'strike'), true], ['@deleted', ...S.at('p3-06-strike-dialog', 'confirm'), true], ['@deleted+0.8', 'rest']],
    rings: [S.ring(BAR, 'strike', '@drop', '@Strike+0.6'), S.ring('p3-06-strike-dialog', 'dialog', '@Strike+0.6', '@crossed'), S.ring('p3-07-struck-page', 'banner', '@crossed')],
    labels: [S.label(BAR, 'strike', 'Strike off page', '@drop', '@Strike+0.6', true), S.label('p3-07-struck-page', 'banner', 'Struck off: not marked', '@crossed', undefined, true)],
  },
  {
    id: 'restore', shots: [[0, 'p3-07-struck-page'], ['@Restore+0.4', 'p3-08-restore-dialog']], view: view(1280, 640, 1.25),
    pen: [[0, 'rest'], ['@Tap-0.4', ...S.at('p3-07-struck-page', 'restore'), false], ['@Restore', ...S.at('p3-07-struck-page', 'restore'), true], ['@Restore+0.8', 'rest']],
    rings: [S.ring('p3-07-struck-page', 'restore', 0.2, '@Restore+0.4'), S.ring('p3-08-restore-dialog', 'dialog', '@marked-1.0')],
    labels: [S.label('p3-07-struck-page', 'restore', 'Restore page', 0.2, '@Restore+0.4', true)],
  },
  {
    id: 'more', shots: [[0, 'p3-09-more-panel']], view: view(2000, 480, 1.35),
    pen: [[0, 'rest'], ['@some-0.4', ...S.at('p3-09-more-panel', 'more'), false], ['@some', ...S.at('p3-09-more-panel', 'more'), true], ['@some+0.8', 'rest']],
    rings: [S.ring('p3-09-more-panel', 'more', '@More'), S.ring('p3-09-more-panel', 'panel', '@More+0.3')],
    labels: [S.label('p3-09-more-panel', 'more', 'More', '@More')],
  },
  { id: 'end', end: { recap: ['Every page has its own paper', 'A struck page is never deleted', 'Your exam decides which papers'], at: ['@every', '@struck', '@never+0.8'] } },
];

export const N = 3, TITLE = 'Pages';
export default defineFilm(buildFilm({ config, vo, n: N, title: TITLE, scenes: SCENES }));
