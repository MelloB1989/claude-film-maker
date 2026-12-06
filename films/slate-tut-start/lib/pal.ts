// The one palette of the Slate guide's clean product look: every colour of every scene comes from here, so a change of
// scheme is an edit of this object. (Values: the app's own tokens, slate-native src/theme/tokens/palette.ts.)
import { F, font } from '@engine/type';

export const PAL = {
  canvas: '#F7F8FA', // neutral-50
  ink: '#121529', // neutral-900
  second: '#6A7282', // neutral-600
  accent: '#1E027F', // brand-800, the app's primary button
  card: '#FFFFFF', // the screen's own white, behind a screenshot
  frame: '#121529', // the tablet's flat bezel
  onAccent: '#FFFFFF', // type on an accent frame
  ink2: '#1E3A9E', // the pen's blue ink, for the handwriting the film shows being written
} as const;

/** Hanken Grotesk, as in the app. */
export const ui = (w: number, px: number) => font(F.ui(w), px);
export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
