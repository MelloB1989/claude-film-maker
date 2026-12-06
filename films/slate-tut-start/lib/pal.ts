// The one palette of the Slate guide's clean product look: every colour of every scene comes from here, so a change of
// scheme is an edit of this object. (The "light studio" palette.)
import { F, font } from '@engine/type';

export const PAL = {
  canvas: '#F5F5F7', // light studio
  ink: '#1D1D1F',
  second: '#6E6E73',
  accent: '#1D1D1F', // the highlight: a 2 px ink box, no colour accent
  card: '#FFFFFF', // the screen's own white, behind a screenshot
  frame: '#1D1D1F', // the tablet's flat bezel (flat look only)
  onAccent: '#FFFFFF', // type on an accent frame
  ink2: '#1E3A9E', // the pen's blue ink, for the handwriting the film shows being written
} as const;

/** Hanken Grotesk, as in the app. */
export const ui = (w: number, px: number) => font(F.ui(w), px);
export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
