// What the picture does, in one place, from the narration's measured words (data/vo.json). Every moment is named by the
// word it lands on ('@Exactly': when the voice says "Exactly"; '@word+0.4' shifts it), so a re-cut voice re-times it.
//
// Four things come out of it, all in film time:
//   SCREENS   the screen layer (VITE_LAYER=screen: the app's screen alone, 2560 x 1600; scenes/screen.ts)
//   CAMERA    data/camera.json: where the Blender camera looks at the tablet, per frame (blender/lib/screenrig.py)
//   TEXT      the engine layer over the plates: the type column, one label line, tracked tags and boxes (scenes/overlay.ts)
//   SHOTS     the film's shots, ids and windows as before (the sound cues are keyed on them), each on a Blender plate
// Positions on the screen are the screenshot's pixels (2560 x 1600).
import vo from '../data/vo.json';

export type T = number | string;
export type XY = [number, number];
export type Box = [number, number, number, number];

export const FPS = 30;
export const DURATION = vo.duration;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const span = (id: string) => {
  const s = vo.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`no scene '${id}' in data/vo.json`);
  return s;
};

/** Film time (s) of a T in a scene: a number is seconds from the scene's start; '@first words' is when the voice starts them. */
export function at(sceneId: string, t: T): number {
  const sp = span(sceneId);
  if (typeof t === 'number') return sp.start + t;
  const m = /^@(.+?)([+-][\d.]+)?$/.exec(t);
  if (!m) throw new Error(`${sceneId}: bad time '${t}'`);
  const want = m[1]!.split(/\s+/).map(norm);
  const words = vo.lines.filter((l) => l.scene === sceneId).flatMap((l) => l.words);
  const i = words.findIndex((_, k) => want.every((w, j) => norm(words[k + j]?.w ?? '') === w));
  if (i < 0) throw new Error(`${sceneId}: the voice never says '${m[1]}'`);
  return words[i]!.start + Number(m[2] ?? 0);
}
export const start = (id: string) => span(id).start;
export const end = (id: string) => span(id).end;
/** The film frame showing film time t (the engine's, and render.py's: the first frame at or after t). */
export const frameOf = (t: number) => Math.ceil(t * FPS - 1e-6);

// ------------------------------------------------------------------------------------------------ the Blender plates
/** Each plate (blender/shots/<name>.py) and the scenes it covers: the film's shots play on them. */
export const PLATES: { name: string; scenes: string[] }[] = [
  { name: 'open', scenes: ['open'] },
  { name: 'screen_a', scenes: ['face', 'proctor', 'politely', 'kiosk'] },
  { name: 'pen', scenes: ['pen'] },
  { name: 'hall', scenes: ['bluetooth', 'phones'] },
  { name: 'screen_b', scenes: ['credits', 'penreport', 'ceiling', 'why'] },
  { name: 'booklet', scenes: ['marking'] },
  { name: 'end', scenes: ['end'] },
];
export const plateOf = (scene: string) => PLATES.find((p) => p.scenes.includes(scene))!.name;
/** The plate's film frames [f0, f1). */
export function plateFrames(name: string): [number, number] {
  const p = PLATES.find((x) => x.name === name)!;
  const a = start(p.scenes[0]!), b = name === 'end' ? DURATION : end(p.scenes.at(-1)!);
  return [frameOf(a), name === 'end' ? Math.ceil(DURATION * FPS - 1e-6) : frameOf(b)];
}

// ----------------------------------------------------------------------------------------------------------- shots
/** The film's shots: the old film's ids and windows (data/sfx.json, sfx/cues.ts), each on its plate. */
export interface ShotDir { id: string; scene: string; from?: T; to?: T }
export const SHOTS: ShotDir[] = [
  { id: 'open', scene: 'open', to: "@It's-0.12" },
  { id: 'open-2', scene: 'open', from: "@It's-0.12" },
  { id: 'face', scene: 'face' },
  { id: 'proctor', scene: 'proctor' },
  { id: 'politely', scene: 'politely', to: '@Politely-0.1' },
  { id: 'politely-2', scene: 'politely', from: '@Politely-0.1' },
  { id: 'kiosk', scene: 'kiosk' },
  { id: 'pen', scene: 'pen' },
  { id: 'bluetooth', scene: 'bluetooth' },
  { id: 'phones', scene: 'phones' },
  { id: 'credits', scene: 'credits' },
  { id: 'penreport', scene: 'penreport' },
  { id: 'ceiling', scene: 'ceiling', to: '@Staring-0.1' },
  { id: 'ceiling-2', scene: 'ceiling', from: '@Staring-0.1' },
  { id: 'why', scene: 'why' },
  { id: 'marking', scene: 'marking' },
  { id: 'end', scene: 'end', to: '@exam+2.4' },
  { id: 'end-2', scene: 'end', from: '@exam+2.4' },
];
export function shotWindow(d: ShotDir): [number, number] {
  const a = d.from === undefined ? start(d.scene) : at(d.scene, d.from);
  const b = d.to === undefined ? (d.scene === 'end' ? DURATION : end(d.scene)) : at(d.scene, d.to);
  return [a, b];
}

// ---------------------------------------------------------------------------------------------------- screen layer
export interface ScreenSeg {
  id: string; from: number; to: number; src: string | null;
  hl: { box: Box; from: number; to: number }[]; taps: { t: number; at: XY }[];
}
const SRC = {
  face: 'assets/shots/03-face-check-1206.png',
  write: 'assets/shots/w2-01-writing.png',
  left: 'assets/shots/h-left.png',
  credit: 'assets/shots/h-credit.png',
  menu: 'assets/shots/h-menu.png',
  penCover: 'assets/shots/h-pen-cover.png',
};
// the real controls (screenshot px)
const OVAL: Box = [467, 506, 538, 717];             // the face oval
const LOOK_BAR: Box = [1344, 659, 538, 122];        // "Look at the camera" and its bar
const BANNER: Box = [800, 1353, 960, 198];          // the banner at the bottom of the writing screen ("You left the exam", "17 seconds added ...")
const MENU_BTN: XY = [2480, 49];                    // the Menu button (top right)
const PEN_BTN: Box = [1984, 1126, 518, 103];        // "My pen isn't working" at the bottom of the Menu
const PEN_BTN_C: XY = [PEN_BTN[0] + PEN_BTN[2] / 2, PEN_BTN[1] + PEN_BTN[3] / 2];

function segs(): ScreenSeg[] {
  const rel = (s: { from: number }, t: number) => t - s.from;
  const out: ScreenSeg[] = [];
  const add = (id: string, from: number, to: number, src: string | null, hl: { box: Box; from: number; to: number }[] = [], taps: { t: number; at: XY }[] = []) => {
    const s = { id, from, to, src, hl: [] as ScreenSeg['hl'], taps: [] as ScreenSeg['taps'] };
    s.hl = hl.map((h) => ({ box: h.box, from: rel(s, h.from), to: rel(s, h.to) }));
    s.taps = taps.map((x) => ({ t: rel(s, x.t), at: x.at }));
    out.push(s);
  };
  const faceStart = start('face'), proc = start('proctor');
  add('blank-open', 0, faceStart, null);
  add('face', faceStart, proc, SRC.face, [
    { box: OVAL, from: at('face', '@Exactly'), to: at('face', '@Blink') },
    { box: LOOK_BAR, from: at('face', '@Blink'), to: at('face', '@compares') },
    { box: OVAL, from: at('face', '@compares'), to: proc },
  ]);
  const leave = at('kiosk', '@Leave-0.15');
  add('write-1', proc, leave, SRC.write);
  add('left', leave, end('kiosk'), SRC.left, [{ box: BANNER, from: at('kiosk', '@Leave+0.35'), to: end('kiosk') }]);
  add('blank-pen', end('kiosk'), start('credits'), null); // pen, bluetooth, phones: their own plates
  const back = at('credits', '@back-0.35');
  add('write-2', start('credits'), back, SRC.write);
  const pr = start('penreport');
  add('credit', back, pr, SRC.credit, [{ box: BANNER, from: at('credits', '@back+0.1'), to: pr }]);
  const tapMenu = at('penreport', '@writing+0.45');
  add('credit-2', pr, tapMenu + 0.35, SRC.credit, [], [{ t: tapMenu, at: MENU_BTN }]);
  const tapPen = at('penreport', '@working+0.35');
  add('menu', tapMenu + 0.35, tapPen + 0.35, SRC.menu, [{ box: PEN_BTN, from: at('penreport', '@Tap'), to: tapPen + 0.3 }], [{ t: tapPen, at: PEN_BTN_C }]);
  const comes = at('penreport', '@comes-0.1');
  add('pen-cover', tapPen + 0.35, comes, SRC.penCover);
  add('write-3', comes, end('why'), SRC.write);
  add('blank-end', end('why'), DURATION, null);
  return out;
}
export const SCREENS = segs();

/** The highlight boxes in film time, in order: overlays.json's `highlights_and_labels` (the rig tracks their corners). */
export const HIGHLIGHTS = SCREENS.flatMap((s) => s.hl.map((h) => ({ kind: 'highlight' as const, box: h.box, from: +(s.from + h.from).toFixed(3), to: +(s.from + h.to).toFixed(3) })));

// ----------------------------------------------------------------------------------------------------- the camera
export interface Pose { zoom: number; focus: XY; orbit: number; tilt: number }
/** The tablet to the right, the type column to its left; and the tablet square on. Zoom 1 = the whole tablet in frame. */
export const SIDE: Pose = { zoom: 0.78, focus: [110, 800], orbit: 12, tilt: 3 };
export const CTR: Pose = { zoom: 1.0, focus: [1280, 800], orbit: 0, tilt: 0 };
const pose = (zoom: number, x: number, y: number, orbit = 0, tilt = 0): Pose => ({ zoom, focus: [x, y], orbit, tilt });

/** Camera keys over the film's clock: between two keys the camera eases (smoothstep), outside them it holds. */
export const KEYS: [number, Pose][] = [
  [0, CTR],
  // face: square on, a modest push to the oval, then to the bar, then back
  [at('face', '@Exactly-0.6'), CTR],
  [at('face', '@Exactly+0.3'), pose(1.15, 950, 820)],
  [at('face', '@Blink-0.3'), pose(1.15, 950, 820)],
  [at('face', '@Blink+0.6'), pose(1.15, 1450, 780)],
  [at('face', '@compares-0.3'), pose(1.15, 1450, 780)],
  [at('face', '@compares+0.5'), pose(1.15, 1000, 820)],
  // proctor, politely, kiosk: the tablet to the right of the type; at "Leave" it comes square on, close
  [start('proctor') + 0.0, pose(1.15, 1000, 820)],
  [start('proctor') + 1.8, SIDE],
  [end('proctor') - 0.5, pose(0.80, 110, 800, 9, 2)],
  [at('kiosk', '@Leave-0.5'), pose(0.80, 110, 800, 9, 2)],
  [at('kiosk', '@Leave+0.7'), pose(1.15, 1280, 1000)],
  // credits: the tablet beside the list of failures; on "back", close on the banner
  [start('credits'), SIDE],
  [at('credits', '@back-0.7'), SIDE],
  [at('credits', '@back+0.6'), pose(1.15, 1280, 1000)],
  // penreport: square on, in on the Menu's button while it is named, then out
  [at('penreport', '@Pen'), pose(1.15, 1280, 1000)],
  [at('penreport', '@Pen+1.0'), CTR],
  [at('penreport', '@Tap-0.5'), CTR],
  [at('penreport', '@Tap+0.5'), pose(1.4, 2000, 1020)],
  [at('penreport', '@working+0.7'), pose(1.4, 2000, 1020)],
  [at('penreport', '@The+0.2'), CTR],
  // ceiling, why: back beside the type
  [start('ceiling'), CTR],
  [start('ceiling') + 1.6, SIDE],
  [end('why'), pose(0.80, 110, 800, 9, 2)],
];

const ease = (x: number) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c); };
export function poseAt(t: number): Pose {
  const ks = KEYS;
  if (t <= ks[0]![0]) return ks[0]![1];
  for (let i = 0; i + 1 < ks.length; i++) {
    const [ta, a] = ks[i]!, [tb, b] = ks[i + 1]!;
    if (t < tb) {
      const k = tb > ta ? ease((t - ta) / (tb - ta)) : 1;
      const l = (x: number, y: number) => x + (y - x) * k;
      return { zoom: l(a.zoom, b.zoom), focus: [l(a.focus[0], b.focus[0]), l(a.focus[1], b.focus[1])], orbit: l(a.orbit, b.orbit), tilt: l(a.tilt, b.tilt) };
    }
  }
  return ks.at(-1)![1];
}

// ------------------------------------------------------------------------------------------------------ the type
export interface Line { text: string; at: number; size?: number; weight?: number; secondary?: boolean; strike?: number }
export type Item =
  | { kind: 'column'; from: number; to: number; lines: Line[]; size?: number; weight?: number }
  | { kind: 'label'; text: string; from: number; to: number }
  | { kind: 'tag'; anchor: string; text: string; from: number; to: number; dx?: number; dy?: number }
  | { kind: 'box'; plate: string; anchors: string[]; from: number; to: number; text?: string };

const col = (from: number, to: number, lines: Line[], size = 60, weight = 600): Item => ({ kind: 'column', from, to, lines, size, weight });
const L = (text: string, at: number, o: Partial<Line> = {}): Line => ({ text, at, ...o });
const BIG = { size: 92, weight: 700 };

export const TEXT: Item[] = [
  // open
  col(0.3, at('open', "@It's-0.12"), [L('Everything we do', 0.35, BIG), L('so that nobody cheats.', at('open', '@so'), BIG)]),
  col(at('open', "@It's-0.12"), end('open'), [L('It’s a lot.', at('open', '@lot-0.25'), { size: 132, weight: 700 })]),
  // face (labels above the tablet)
  { kind: 'label', text: 'Exactly one face', from: at('face', '@Exactly'), to: at('face', '@Blink') },
  { kind: 'label', text: 'Blink or turn, when it asks', from: at('face', '@Blink'), to: at('face', '@compares') },
  { kind: 'label', text: 'Compared with your registered photo', from: at('face', '@compares'), to: end('face') },
  // proctor
  col(at('proctor', '@During+0.3'), at('proctor', '@or'), [L('The camera wakes up', at('proctor', '@camera')), L('for 3 seconds in every 15.', at('proctor', '@three'), { weight: 700 })]),
  col(at('proctor', '@or'), at('proctor', '@It-0.05'), [L('Or stays on,', at('proctor', '@stays')), L('if the exam office says so.', at('proctor', '@if'), { secondary: true })]),
  col(at('proctor', '@It-0.05'), at('proctor', '@Looking-0.1'), [L('It notices', at('proctor', '@notices'), { secondary: true }), L('No face', at('proctor', '@no face'), { weight: 700 }), L('Two faces', at('proctor', '@two'), { weight: 700 }), L('A head turned away', at('proctor', '@head'), { weight: 700 })]),
  col(at('proctor', '@Looking-0.1'), end('proctor'), [L('Looking down to write', at('proctor', '@Looking')), L('is fine.', at('proctor', '@fine'), { weight: 700 }), L('Encouraged, even.', at('proctor', '@Encouraged'), { secondary: true })]),
  // politely
  col(start('politely') + 0.15, at('politely', '@Politely-0.1'), [L('It never stops', at('politely', '@never'), BIG), L('your exam.', at('politely', '@your'), BIG), L('It tells the invigilator.', at('politely', '@tells'), { secondary: true })]),
  col(at('politely', '@Politely-0.1'), end('politely'), [L('Politely.', at('politely', '@Politely'), { size: 140, weight: 700 })]),
  // kiosk
  col(at('kiosk', '@one app-0.2'), at('kiosk', '@Leave-0.3'), [
    L('One app.', at('kiosk', '@one app'), BIG),
    L('Home screen', at('kiosk', '@home'), { strike: at('kiosk', '@home+0.45') }),
    L('Notifications', at('kiosk', '@notifications'), { strike: at('kiosk', '@notifications+0.45') }),
    L('Screenshots', at('kiosk', '@screenshots'), { strike: at('kiosk', '@screenshots+0.45') }),
  ]),
  { kind: 'label', text: 'Left the app? They know.', from: at('kiosk', '@Leave'), to: end('kiosk') },
  // pen: tags ride the plate
  col(at('pen', '@Every-0.1'), at('pen', '@So-0.1'), [L('One pen,', at('pen', '@Every'), BIG), L('one tablet,', at('pen', '@paired'), BIG), L('one seat.', at('pen', '@seat-0.85'), BIG)]),
  col(at('pen', '@So-0.1'), end('pen'), [L('A pen breaks,', at('pen', '@accidentally')), L('or wanders off.', at('pen', '@wanders')), L('We know exactly', at('pen', '@exactly'), { weight: 700 }), L('whose seat it came from.', at('pen', '@whose'), { weight: 700 })]),
  { kind: 'tag', anchor: 'pen', text: 'Pen', from: at('pen', '@paired'), to: end('pen') },
  { kind: 'tag', anchor: 'tablet', text: 'Tablet', from: at('pen', '@paired+0.5'), to: end('pen') },
  { kind: 'tag', anchor: 'seat', text: 'Seat C4', from: at('pen', '@seat-0.4'), to: end('pen') },
  // the hall
  col(at('bluetooth', '@listen-0.2'), at('bluetooth', '@Earbuds-0.1'), [L('The tablets also listen', at('bluetooth', '@tablets'), {}), L('for Bluetooth.', at('bluetooth', '@Bluetooth'), { weight: 700 })]),
  { kind: 'box', plate: 'hall', anchors: ['c4_tl', 'c4_tr', 'c4_bl', 'c4_br'], from: at('bluetooth', '@Earbuds'), to: end('bluetooth') + 0.4, text: 'Earbuds near seat C4' },
  col(at('bluetooth', '@The-0.1'), end('bluetooth'), [L('The invigilator gets a note', at('bluetooth', '@invigilator')), L('with the seat number.', at('bluetooth', '@with'), { weight: 700 }), L('A pointer, not proof.', at('bluetooth', '@pointer'), { secondary: true })]),
  col(start('phones') + 0.1, at('phones', '@phone near-0.1'), [L('Nobody in the hall', at('phones', '@nobody')), L('carries a phone.', at('phones', '@carries'), { weight: 700 }), L('Not even invigilators.', at('phones', '@not'), { secondary: true })]),
  { kind: 'box', plate: 'hall', anchors: ['d2_tl', 'd2_tr', 'd2_bl', 'd2_br'], from: at('phones', '@phone near'), to: end('phones'), text: 'Phone near seat D2' },
  // credits
  col(start('credits') + 0.5, at('credits', '@back-0.5'), [L('When our tech fails:', at('credits', '@tech'), { secondary: true }), L('the app freezes,', at('credits', '@freezes'), { weight: 700 }), L('crashes,', at('credits', '@crashes'), { weight: 700 }), L('or you move to a spare tablet.', at('credits', '@spare'), { weight: 700 })]),
  { kind: 'label', text: 'You get that time back', from: at('credits', '@back-0.3'), to: at('credits', '@Automatically') },
  { kind: 'label', text: 'Automatically', from: at('credits', '@Automatically'), to: at('credits', '@No') },
  { kind: 'label', text: 'No forms', from: at('credits', '@No'), to: end('credits') },
  // penreport (zoomed in on the real controls: type only at the ends)
  { kind: 'label', text: 'The paper pauses', from: at('penreport', '@The+0.4'), to: at('penreport', '@and') },
  { kind: 'label', text: 'That time comes back too', from: at('penreport', '@that'), to: end('penreport') },
  // ceiling, why
  col(start('ceiling') + 1.6, at('ceiling', '@Staring-0.1'), [L('For our failures,', at('ceiling', '@For'), BIG), L('that is.', at('ceiling', '@that'), { ...BIG, secondary: true })]),
  col(at('ceiling', '@Staring-0.1'), end('ceiling'), [L('Staring at the ceiling', at('ceiling', '@Staring'), { size: 84, weight: 700 }), L('is all yours.', at('ceiling', '@all'), { size: 84, weight: 700 })]),
  col(start('why') + 0.1, end('why'), [L('So your marks', at('why', '@marks-0.5'), BIG), L('mean something.', at('why', '@mean'), BIG), L('Same exam.', at('why', '@Same'), { secondary: true }), L('Same rules.', at('why', '@rules'), { secondary: true }), L('For everyone.', at('why', '@everyone'), { secondary: true })]),
  // marking
  col(start('marking') + 0.1, end('marking'), [L('Marked by a person.', at('marking', '@marked'), { weight: 700 }), L('Who sees a booklet number,', at('marking', '@booklet')), L('not your name.', at('marking', '@not'), { weight: 700 }), L('No favourites.', at('marking', '@favourites'), { secondary: true }), L('No grudges.', at('marking', '@grudges'), { secondary: true }), L('Just your answers.', at('marking', '@answers'), { weight: 700 })]),
  // end
  col(at('end', '@So-0.2'), at('end', '@exam+2.4'), [L('So…', at('end', '@So'), BIG), L('just write the exam.', at('end', '@just'), { size: 96, weight: 700 })]),
  col(at('end', '@exam+2.4'), DURATION, [L('Slate', at('end', '@exam+2.6'), { size: 156, weight: 800 })]),
];
