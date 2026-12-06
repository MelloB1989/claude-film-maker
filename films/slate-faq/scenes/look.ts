// The Slate product look, shared by the FAQ's scenes: the app's own tokens (slate-native src/theme/tokens/palette.ts:
// light studio: #F5F5F7 canvas, #1D1D1F ink, #6E6E73 secondary, the highlight a 2 px ink box) and Hanken Grotesk, flat 2D, no effects.
import { roundRect } from '@kit/media/frame';
import { F, font } from '@engine/type';
import { clamp, ease } from '@engine/util';

// One palette: change a colour here and every scene follows. card/cardText: the chapter cards; frame: the tablet's bezel;
// shadow: the screen's soft shadow.
export const C = {
  canvas: '#F5F5F7', ink: '#1D1D1F', ink2: '#6E6E73', accent: '#1D1D1F', card: '#1D1D1F', cardText: '#FFFFFF', frame: '#1D1D1F', shadow: 'rgba(29,29,31,0.10)', onAccent: '#FFFFFF',
};

export const fw = (wt: number, px: number) => font(F.display(100, wt), px);
export const sm = (x: number) => ease.inOutCubic(clamp(x));

export { roundRect };
