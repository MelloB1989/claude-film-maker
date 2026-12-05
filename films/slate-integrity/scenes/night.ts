// The film's ground: Slate's night (the landing page's hero) — a deep #090C1C with an indigo glow from the top left,
// periwinkle from the right and plum from the bottom right, drifting very slowly, under a fine grain.
//
// Params:
//   mood 0     shifts the mesh round the frame (each scene its own arrangement; a number, any value)
//   lift 1     how strong the glows are
import { Scene2D, type Frame } from '@kit/scene2d';
import { W, H } from '@engine/gl';

let grain: HTMLCanvasElement | null = null;

/** A tile of fine monochrome noise (seeded, made once). */
function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(256, 256);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const v = (s >> 8) & 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 22;
  }
  g.putImageData(img, 0, 0);
  return (grain = cv);
}

export default class Night extends Scene2D {
  draw(c: CanvasRenderingContext2D, f: Frame) {
    const mood = this.p('mood', 0), lift = this.p('lift', 1);
    const t = f.t * 0.035 + mood * 1.7;
    c.fillStyle = '#090C1C';
    c.fillRect(0, 0, W, H);
    const blob = (x: number, y: number, rx: number, ry: number, color: [number, number, number], a: number) => {
      c.save();
      c.translate(x * W, y * H);
      c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx * W);
      g.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},${a * lift})`);
      g.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},0)`);
      c.fillStyle = g;
      c.fillRect(-rx * W, -rx * W, 2 * rx * W, 2 * rx * W);
      c.restore();
    };
    c.globalCompositeOperation = 'lighter';
    blob(0.04 + 0.04 * Math.sin(t), -0.02 + 0.03 * Math.cos(t * 0.8), 0.62, 0.55, [30, 2, 127], 0.95);
    blob(0.82 + 0.05 * Math.sin(t * 0.7 + 1), 0.38 + 0.05 * Math.cos(t * 0.9), 0.5, 0.45, [90, 101, 188], 0.42);
    blob(1.0 + 0.03 * Math.cos(t * 0.6), 1.05 + 0.03 * Math.sin(t), 0.48, 0.4, [130, 44, 121], 0.6);
    blob(0.45 + 0.08 * Math.sin(t * 0.5 + 2), 0.55, 0.35, 0.3, [66, 75, 150], 0.12);
    c.globalCompositeOperation = 'source-over';
    // a vignette, and the grain (shifted every frame, seeded by the frame number)
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
    v.addColorStop(0, 'rgba(5,6,16,0)');
    v.addColorStop(1, 'rgba(5,6,16,0.55)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
    const tile = grainTile(), n = Math.round(f.t * 30);
    const ox = (n * 73) % 256, oy = (n * 151) % 256;
    c.save();
    c.globalCompositeOperation = 'overlay';
    for (let y = -oy; y < H; y += 256) for (let x = -ox; x < W; x += 256) c.drawImage(tile, x, y);
    c.restore();
  }
}
