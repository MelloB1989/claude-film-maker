// The Slate product look, shared by the FAQ's scenes: the app's own tokens (slate-native src/theme/tokens/palette.ts:
// neutral-50 canvas, neutral-900 ink, neutral-600 secondary, brand-800 the one accent) and Hanken Grotesk, flat 2D, no effects.
import { roundRect } from '@kit/media/frame';
import { F, font } from '@engine/type';
import { clamp, ease } from '@engine/util';

// One palette: change a colour here and every scene follows. card/cardText: the chapter cards; frame: the tablet's bezel;
// shadow: the screen's soft shadow.
export const C = {
  canvas: '#F7F8FA', ink: '#121529', ink2: '#6A7282', accent: '#1E027F',
  card: '#1E027F', cardText: '#FFFFFF', frame: '#121529', shadow: 'rgba(18,21,41,0.10)', onAccent: '#FFFFFF',
};

export const fw = (wt: number, px: number) => font(F.display(100, wt), px);
export const sm = (x: number) => ease.inOutCubic(clamp(x));

export { roundRect };
