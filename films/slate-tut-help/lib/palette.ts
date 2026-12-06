// The look of the series in one place: every colour of the films is here, so a change of palette is an edit of P.
// Flat, front-on, nothing decorative: the app's own screens are the picture (README: "The clean product film").
export const P = {
  canvas: '#F7F8FA',    // the ground (the app's neutral-50)
  ink: '#121529',       // text, the tablet's frame (neutral-900)
  secondary: '#6A7282', // secondary text (neutral-600)
  accent: '#1E027F',    // the one accent: highlights, labels, the tap (brand-800)
  card: '#FFFFFF',      // a plain card, where a film needs one
  frame: '#121529',     // the tablet's bezel
} as const;

/** Layout of the 1920x1080 frame: the tablet, the screen inside it, the caption band under it. */
export const L = {
  W: 1920, H: 1080,
  margin: 120,
  screen: { x: 260, y: 48, w: 1400, h: 875 },   // the screenshot (2560 x 1600) fits it: 1400 / 2560 px per shot px
  bezel: 18, radius: 28,
  band: { top: 941, bottom: 1080 },             // captions live here, never over the UI
  shot: { w: 2560, h: 1600 },
} as const;
export const K = L.screen.w / L.shot.w; // screen px per shot px
