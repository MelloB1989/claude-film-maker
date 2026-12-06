// Slate student guide 1: signing in and starting. Roll number, the face check, the lobby, the pen check, Tablet info and
// the moment the paper opens. One scene per line of the narration (data/script.json); the app's screens come from
// assets/shots/ (private); screens not yet shot are marked placeholders (data/placeholders.json lists each with the
// app state that reaches it, and the control boxes the rings point at).
import { defineFilm } from '@engine/film';
import { buildFilm, spots, type SceneDir } from './lib/storyboard';
import PH from './data/placeholders.json';
import vo from './data/vo.json';
import config from './film.json';

const S = spots(PH);
const view = (x: number, y: number, zoom: number) => ({ at: [x, y] as [number, number], zoom });
const SI = 's1-01-signin', FACE = '03-face-check', LOBBY = 's1-08-lobby';
const LOBBY_RIGHT = view(2000, 800, 1.35);

const SCENES: SceneDir[] = [
  { id: 'intro', sting: true },
  {
    id: 'signin', shots: [[0, SI], ['@opened', 's1-02-signin-countdown']], view: view(2000, 760, 1.45),
    pen: [[0, 'rest'], ['@roll-0.4', ...S.at(SI, 'roll'), false], ['@roll', ...S.at(SI, 'roll'), true], ['@Continue-0.3', ...S.at(SI, 'continue'), false], ['@Continue', ...S.at(SI, 'continue'), true], ['@Continue+0.8', 'rest']],
    rings: [S.ring(SI, 'roll', '@roll', '@Continue'), S.ring(SI, 'continue', '@Continue', '@opened'), S.ring('s1-02-signin-countdown', 'banner', '@opened')],
    labels: [S.label(SI, 'roll', 'Roll number: nothing else', '@roll', '@Continue'), S.label(SI, 'continue', 'Continue', '@Continue', '@opened', true), S.label('s1-02-signin-countdown', 'banner', 'Sign-in opens at …', '@opened', undefined, true)],
  },
  {
    id: 'roll', shots: [[0, 's1-03-roll-error']], view: view(2000, 760, 1.45),
    rings: [S.ring('s1-03-roll-error', 'banner', '@list')],
    labels: [S.label('s1-03-roll-error', 'banner', 'Check it and try again', '@Check', undefined, true)],
  },
  {
    id: 'face', shots: [[0, FACE]], view: view(1150, 860, 1.3),
    pen: [[0.6, 'rest']],
    rings: [S.ring(FACE, 'oval', '@front', '@Hold', 0), S.ring(FACE, 'hint', '@fix', '@Hold')],
    labels: [S.label(FACE, 'oval', 'Face inside the oval', '@front', '@Hold'), S.label(FACE, 'hint', 'Slate tells you what to fix', '@fix', '@Hold', true)],
  },
  {
    id: 'blink', shots: [[0, 's1-05-face-blink']], view: view(1150, 860, 1.3),
    rings: [S.ring('s1-05-face-blink', 'hint', '@blink')],
    labels: [S.label('s1-05-face-blink', 'hint', 'Blink slowly, once', '@blink', undefined, true)],
  },
  {
    id: 'trouble', shots: [[0, 's1-06-face-mismatch'], ['@camera', 's1-07-face-trouble']], view: view(1500, 900, 1.25),
    pen: [[0, 'rest'], ['@Call-0.5', ...S.at('s1-07-face-trouble', 'call'), false], ['@Call', ...S.at('s1-07-face-trouble', 'call'), true], ['@Call+0.8', 'rest']],
    rings: [S.ring('s1-06-face-mismatch', 'caption', '@tries', '@camera'), S.ring('s1-07-face-trouble', 'call', '@Call', undefined, 30)],
    labels: [S.label('s1-06-face-mismatch', 'caption', 'Tries left', '@tries', '@camera', true), S.label('s1-07-face-trouble', 'call', 'Call my invigilator', '@Call', undefined, true)],
  },
  {
    id: 'lobby', shots: [[0, LOBBY]], view: view(900, 800, 1.35),
    pen: [[0, 'rest'], ['@Not-0.5', ...S.at(LOBBY, 'signout'), false], ['@Not', ...S.at(LOBBY, 'signout'), true], ['@Not+0.8', 'rest']],
    rings: [S.ring(LOBBY, 'who', '@check', '@Not', 20), S.ring(LOBBY, 'signout', '@Not')],
    labels: [S.label(LOBBY, 'who', 'Name · Hall · Room · Seat', '@check', '@Not'), S.label(LOBBY, 'signout', 'Not you? Sign out', '@Not', undefined, true)],
  },
  {
    id: 'pen', shots: [[0, LOBBY], ['@write', 's1-09-pen-working']], view: LOBBY_RIGHT,
    ink: { text: 'Your Name', at: [1900, 1330], size: 90, from: '@write', to: '@until' },
    palm: { at: [2250, 1450], from: '@palm' },
    rings: [S.ring('s1-09-pen-working', 'working', '@Pen working+0.2', '@palm'), S.ring('s1-09-pen-working', 'lefty', '@Left-handed')],
    labels: [S.label('s1-09-pen-working', 'working', 'Pen working', '@Pen working+0.2', '@palm'), S.label('s1-09-pen-working', 'lefty', 'Left-handed: tools on the left', '@Left-handed', undefined, true)],
  },
  {
    id: 'info', shots: [[0, 'tablet-info-lower']], view: view(2000, 800, 1.3),
    rings: [S.ring('tablet-info-lower', 'server', '@Wi-Fi', '@battery'), S.ring('tablet-info-lower', 'power', '@battery')],
    labels: [S.label('tablet-info-lower', 'server', 'Exam server: Connected', '@Wi-Fi', '@battery'), S.label('tablet-info-lower', 'power', 'Battery · Pen', '@battery', undefined, true)],
  },
  {
    id: 'wait', shots: [[0, 's1-11-countdown']], view: LOBBY_RIGHT,
    rings: [S.ring('s1-11-countdown', 'clock', '@opens', '@practise'), S.ring('s1-11-countdown', 'tutorial', '@practise')],
    labels: [S.label('s1-11-countdown', 'clock', 'No Start button', '@Nobody', '@practise'), S.label('s1-11-countdown', 'tutorial', 'Practise with the tutorial', '@practise', undefined, true)],
  },
  {
    id: 'late', shots: [[0, 's1-12-late-banner']], view: view(1280, 500, 1.3),
    rings: [S.ring('s1-12-late-banner', 'banner', '@opens'), S.ring('s1-12-late-banner', 'timer', '@move')],
    labels: [S.label('s1-12-late-banner', 'banner', 'Your time ends at …', '@opens', '@move', true)],
  },
  { id: 'end', end: { recap: ['Roll number, then face', 'Nobody taps Start', 'Anything wrong? Raise your hand'], at: ['@Remember', '@Nobody', '@Anything'] } },
];

export default defineFilm(buildFilm({ config, vo, n: 1, title: 'Sign in and start', scenes: SCENES }));
