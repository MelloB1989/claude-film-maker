// The exam tablet as a real 3D object: a glossy slate with a slim bezel and the app's screenshot on its glass, lit by the
// studio's rig (a hard rim along the bezel, a softbox sheen on the glass), with depth of field, a slow push and a little
// parallax. What the narration points at is drawn on the glass (a soft spotlight, highlight rings that breathe, handwriting,
// a resting palm, ripples where the pen touches) and above it (callout labels and a stylus, projected through the camera).
// Use it in a Stack over a MeshGradient (background 'none').
//
// Positions on the screen are the screenshot's pixels (2560 x 1600, x right, y down).
// Params:
//   src               the screenshot ('assets/shots/x.png')
//   offset 0          the shot's start within its scene (s); every time below is scene time
//   view              { at: [x, y], zoom } (zoom 1: the whole tablet), or { from, to, viewDur }: the camera's focus
//   rings             [{ at: [x, y], r } | { at, w, h }, from, to]: rounded highlight rings that breathe gently
//   labels            [{ at: [x, y], text, from, to, below }]: pill callouts on a short stem
//   pen               [[t, x, y, down] | [t, 'rest']]: up it hovers, down it touches (one down: a tap; two: a stroke)
//   ink               { text, at: [x, y], size, from, to }: handwriting revealed under the pen
//   palm              { at: [x, y], from }: a soft contact mark where the palm rests
//   spot 0.22         how much the glass outside the rings dims (0: not at all)
import * as THREE from 'three';
import { Scene3D, type Frame } from '@kit/3d/scene3d';
import { openSource, type MediaSource } from '@kit/media/source';
import { Layer2D, W, H } from '@engine/gl';
import { rgba } from '@engine/palette';
import { F, font } from '@engine/type';
import { clamp, ease, lerp } from '@engine/util';

type XY = [number, number];
interface View { at: XY; zoom: number }
interface Ring { at: XY; r?: number; w?: number; h?: number; from?: number; to?: number }
interface Label { at: XY; text: string; from?: number; to?: number; below?: boolean }
type PenKey = [number, number, number, boolean] | [number, 'rest'];
interface Ink { text: string; at: XY; size: number; from: number; to: number }

const SHOT_W = 2560, SHOT_H = 1600;
const TW = 1.6, TH = 1.0; // the glass in world units
const BEZ = 0.04;
const HOVER = 46; // shot px the pen hovers above the glass
const TOUCH = 0.28;
const wx = (x: number) => (x / SHOT_W - 0.5) * TW;
const wy = (y: number) => (0.5 - y / SHOT_H) * TH;

const smooth = (x: number) => ease.inOutCubic(clamp(x));
const shown = (t: number, from = 0, to = 1e9, fade = 0.3) => clamp((t - from) / fade) * clamp((to - t) / fade);

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

export default class Tablet3D extends Scene3D {
  protected override defaults: Record<string, unknown> = { camera: 'static', fov: 26, fstop: 4, maxBlur: 26, spot: 0, key: 0.9, rim: 1.6, softbox: 1.2, background: 'none' };
  private media: MediaSource | null = null;
  private glass!: Layer2D;
  private group = new THREE.Group();
  private dist0 = 4;
  private cur: { at: XY; zoom: number } = { at: [1280, 800], zoom: 1 };

  private k<T>(key: string, fb: T): T {
    return (this.ctx.params[key] ?? fb) as T;
  }

  override async prepare(t: number) {
    await this.media?.prepare(t);
  }

  protected override async build() {
    this.media = await openSource(this.need<string>('src'), { id: this.ctx.id, start: this.ctx.start, rate: 1, offset: 0, loop: true });
    this.glass = new Layer2D(SHOT_W, SHOT_H, 0.8);
    const tex = this.glass.texture;
    tex.anisotropy = 8;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    // the body: a bevelled slab with a slim bezel
    const body = new THREE.ExtrudeGeometry(roundedRect(TW + 2 * BEZ, TH + 2 * BEZ, 0.085), { depth: 0.034, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 6, curveSegments: 24 });
    body.translate(0, 0, -0.034);
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x0e1020, metalness: 0.75, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
    const slab = new THREE.Mesh(body, bodyMat);
    // the glass
    const g = new THREE.ShapeGeometry(roundedRect(TW, TH, 0.05), 24);
    const uv = g.attributes.uv!, pos = g.attributes.position!;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / TW + 0.5, pos.getY(i) / TH + 0.5);
    const screen = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screen.position.z = 0.0135;
    // the front camera
    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 20), new THREE.MeshBasicMaterial({ color: 0x1c2038 }));
    cam.position.set(0, TH / 2 + BEZ / 2, 0.0135);
    this.group.add(slab, screen, cam);
    this.stage.scene.add(this.group);
    for (const x of [body, bodyMat, g, tex]) this.own(x as { dispose(): void });
    this.frame({ centre: [0, 0, 0], w: TW + 2 * BEZ, h: TH + 2 * BEZ, margin: 0.2 }, { az: 0, el: 0 });
    this.dist0 = this.base.dist;
  }

  /** The view at scene time st: the focus and zoom. */
  private view(st: number): View {
    const v = this.k<View & { from?: View; to?: View; viewDur?: number }>('view', { at: [1280, 800], zoom: 1 });
    if (!v.from || !v.to) return v;
    const k = smooth(st / (v.viewDur ?? 1.3));
    return { at: [lerp(v.from.at[0], v.to.at[0], k), lerp(v.from.at[1], v.to.at[1], k)], zoom: lerp(v.from.zoom, v.to.zoom, k) };
  }

  protected override update(f: Frame) {
    const st = this.k('offset', 0) + f.lt;
    const v = this.view(st);
    this.cur = v;
    // parallax: the slab turns a little as the film goes on, and the camera pushes in slowly
    const sway = Math.sin(f.t * 0.35);
    this.group.rotation.set(0.05 + 0.012 * sway, -0.2 + 0.05 * Math.sin(f.t * 0.27) , 0.0);
    const push = 1 - 0.05 * clamp(st / 12);
    this.base.target = [wx(v.at[0]) * 0.9, wy(v.at[1]) * 0.9, 0];
    this.base.dist = (this.dist0 / v.zoom) * push;
    this.paintGlass(st, f);
    this.glass.upload();
    return new THREE.Vector3(wx(v.at[0]), wy(v.at[1]), 0);
  }

  /** The glass in shot px: the screenshot, the spotlight, the rings, ink, palm, ripples, the pen's shadow, the sheen. */
  private paintGlass(st: number, f: Frame) {
    const c = this.glass.ctx;
    c.clearRect(0, 0, SHOT_W, SHOT_H);
    const img = this.media?.frame(f.t);
    if (img) c.drawImage(img.el, 0, 0, SHOT_W, SHOT_H);
    this.drawPalm(c, st);
    this.drawInk(c, st);
    this.drawSpot(c, st);
    this.drawRings(c, st);
    this.drawTaps(c, st);
    this.drawPenShadow(c, st);
    // the sheen: a soft diagonal band of light drifting over the glass, and a faint vignette
    const x = ((f.t * 0.06) % 1.6 - 0.3) * SHOT_W;
    const g = c.createLinearGradient(x - 500, 0, x + 500, SHOT_H);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.075)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, SHOT_W, SHOT_H);
  }

  private drawSpot(c: CanvasRenderingContext2D, st: number) {
    const strength = this.k('spot', 0.22);
    const rings = this.k<Ring[]>('rings', []);
    const a = Math.max(0, ...rings.map((r) => shown(st, r.from, r.to)));
    if (strength <= 0 || a <= 0) return;
    c.save();
    c.fillStyle = `rgba(9,12,28,${strength * a})`;
    c.beginPath();
    c.rect(-10, -10, SHOT_W + 20, SHOT_H + 20);
    for (const r of rings) {
      if (shown(st, r.from, r.to) <= 0) continue;
      if (r.w && r.h) c.roundRect(r.at[0] - r.w / 2, r.at[1] - r.h / 2, r.w, r.h, 26);
      else c.arc(r.at[0], r.at[1], r.r ?? 80, 0, Math.PI * 2);
    }
    c.fill('evenodd');
    c.restore();
  }

  private drawRings(c: CanvasRenderingContext2D, st: number) {
    for (const r of this.k<Ring[]>('rings', [])) {
      const a = shown(st, r.from, r.to);
      if (a <= 0) continue;
      const pulse = 1 + 0.035 * Math.sin((st - (r.from ?? 0)) * 3.2);
      c.save();
      c.globalAlpha = a;
      c.strokeStyle = '#AFBCFF';
      c.lineWidth = 12;
      c.shadowColor = 'rgba(141,156,240,0.9)';
      c.shadowBlur = 40;
      c.beginPath();
      if (r.w && r.h) c.roundRect(r.at[0] - (r.w * pulse) / 2, r.at[1] - (r.h * pulse) / 2, r.w * pulse, r.h * pulse, 26);
      else c.arc(r.at[0], r.at[1], (r.r ?? 80) * pulse, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  private penKeys(): PenKey[] {
    return this.k<PenKey[]>('pen', []);
  }

  private drawTaps(c: CanvasRenderingContext2D, st: number) {
    const keys = this.penKeys();
    keys.forEach((k, i) => {
      if (k[1] === 'rest' || !k[3]) return;
      const prev = keys[i - 1];
      if (prev && prev[1] !== 'rest' && prev[3]) return;
      const p = (st - k[0]) / 0.7;
      if (p < 0 || p > 1) return;
      c.save();
      c.globalAlpha = 0.5 * (1 - p);
      c.strokeStyle = '#AFBCFF';
      c.lineWidth = 10;
      c.beginPath();
      c.arc(k[1] as number, k[2] as number, 24 + 90 * ease.outCubic(p), 0, Math.PI * 2);
      c.stroke();
      c.restore();
    });
  }

  private drawPalm(c: CanvasRenderingContext2D, st: number) {
    const palm = this.k<{ at: XY; from: number } | null>('palm', null);
    if (!palm) return;
    const a = shown(st, palm.from, 1e9, 0.5);
    if (a <= 0) return;
    const g = c.createRadialGradient(palm.at[0], palm.at[1], 40, palm.at[0], palm.at[1], 280);
    g.addColorStop(0, `rgba(90,101,188,${0.4 * a})`);
    g.addColorStop(1, 'rgba(90,101,188,0)');
    c.save();
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(palm.at[0], palm.at[1], 280, 180, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private inkWidth(c: CanvasRenderingContext2D, ink: Ink) {
    c.save();
    c.font = font(F.ui(500), ink.size);
    const w = c.measureText(ink.text).width;
    c.restore();
    return w;
  }

  private drawInk(c: CanvasRenderingContext2D, st: number) {
    const ink = this.k<Ink | null>('ink', null);
    if (!ink || st < ink.from) return;
    const k = clamp((st - ink.from) / (ink.to - ink.from));
    const w = this.inkWidth(c, ink);
    c.save();
    c.beginPath();
    c.rect(ink.at[0] - 30, ink.at[1] - ink.size * 1.4, 30 + w * k, ink.size * 2);
    c.clip();
    c.translate(ink.at[0], ink.at[1]);
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.font = font(F.ui(500), ink.size);
    c.fillStyle = '#1B3A9A';
    c.fillText(ink.text, 0, 0);
    c.restore();
  }

  /** Where the pen's tip is (shot px), how high above the glass, and how far it is put away (1: off to the side). */
  private penAt(c: CanvasRenderingContext2D, st: number): { x: number; y: number; h: number; away: number } {
    const ink = this.k<Ink | null>('ink', null);
    if (ink && st >= ink.from && st <= ink.to) {
      const w = this.inkWidth(c, ink), k = (st - ink.from) / (ink.to - ink.from);
      return { x: ink.at[0] + w * k, y: ink.at[1] - ink.size * (0.3 + 0.16 * Math.sin(st * 36)), h: 0, away: 0 };
    }
    const keys = this.penKeys();
    const AWAY = { x: SHOT_W + 400, y: SHOT_H + 300 };
    if (!keys.length) return { ...AWAY, h: HOVER, away: 1 };
    const i = keys.findLastIndex((k) => k[0] <= st);
    const a = keys[Math.max(0, i)]!, b = i >= 0 ? keys[i + 1] : undefined;
    const pos = (k: PenKey) => (k[1] === 'rest' ? AWAY : { x: k[1], y: k[2] as number });
    if (i < 0 || !b) {
      const p = pos(a);
      const lifting = i >= 0 && a[1] !== 'rest' && a[3] ? clamp((st - a[0] - TOUCH * 0.4) / TOUCH) : 1;
      return { ...p, h: a[1] === 'rest' ? HOVER : HOVER * smooth(lifting), away: a[1] === 'rest' ? 1 : 0 };
    }
    const span = b[0] - a[0], pa = pos(a), pb = pos(b);
    if (a[1] === 'rest' || b[1] === 'rest') {
      const e = smooth((st - a[0]) / span);
      return { x: lerp(pa.x, pb.x, e), y: lerp(pa.y, pb.y, e), h: HOVER, away: a[1] === 'rest' ? 1 - e : e };
    }
    if (a[3] && b[3]) {
      const e = (st - a[0]) / span;
      return { x: lerp(pa.x, pb.x, e), y: lerp(pa.y, pb.y, e), h: 0, away: 0 };
    }
    const lift = a[3] ? TOUCH : 0, land = b[3] ? TOUCH : 0;
    const e = smooth((st - a[0] - lift) / Math.max(0.01, span - lift - land));
    const up = a[3] ? smooth((st - a[0] - TOUCH * 0.4) / TOUCH) : 1;
    const down = b[3] ? smooth((b[0] - st) / TOUCH) : 1;
    return { x: lerp(pa.x, pb.x, e), y: lerp(pa.y, pb.y, e), h: HOVER * Math.min(up, down), away: 0 };
  }

  private drawPenShadow(c: CanvasRenderingContext2D, st: number) {
    const p = this.penAt(c, st);
    if (p.away >= 0.999) return;
    c.save();
    c.globalAlpha = 1 - p.away;
    c.translate(p.x + p.h * 0.9, p.y + p.h * 0.5);
    c.rotate(0.62);
    c.fillStyle = `rgba(5,6,20,${0.2 + 0.12 * (1 - p.h / HOVER)})`;
    c.filter = `blur(${8 + 22 * (p.h / HOVER)}px)`;
    c.beginPath();
    c.roundRect(0, -26, 1250, 52, 26);
    c.fill();
    c.restore();
  }

  /** Callouts and the stylus, drawn on the flat layer over the 3D after the camera is placed. */
  protected override placeCamera(f: Frame) {
    super.placeCamera(f);
    const st = this.k('offset', 0) + f.lt;
    const cam = this.stage.camera;
    const pt = (x: number, y: number, z = 0) => {
      const v = new THREE.Vector3(wx(x), wy(y), z).applyMatrix4(this.group.matrixWorld);
      v.project(cam);
      return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H };
    };
    this.group.updateMatrixWorld(true);
    const c = this.flatLayer().ctx;
    this.drawPen(c, st, pt);
    this.drawLabels(c, st, pt);
  }

  private drawPen(c: CanvasRenderingContext2D, st: number, pt: (x: number, y: number, z?: number) => { x: number; y: number }) {
    const p = this.penAt(c, st);
    if (p.away >= 0.999) return;
    const hz = (p.h / SHOT_W) * TW * 1.0;
    const tip = pt(p.x, p.y, hz + 0.002);
    // the barrel runs from the tip down and to the right, rising off the glass
    const ang = 0.62, len = 1250;
    const tail = pt(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len, hz + 0.3);
    const dx = tail.x - tip.x, dy = tail.y - tip.y, L = Math.hypot(dx, dy);
    const side = pt(p.x + (0.009 / TW) * SHOT_W, p.y, hz + 0.002);
    const r = Math.max(3, Math.hypot(side.x - tip.x, side.y - tip.y));
    c.save();
    c.globalAlpha = 1 - p.away;
    c.translate(tip.x, tip.y);
    c.rotate(Math.atan2(dy, dx));
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#fafafc'); g.addColorStop(0.55, '#d3d6e4'); g.addColorStop(1, '#8e92a8');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(L * 0.09, -r); c.lineTo(L - r, -r);
    c.arc(L - r, 0, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(L * 0.09, r); c.closePath();
    c.fill();
    c.fillStyle = '#1b1f33';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.03, -r * 0.3); c.lineTo(L * 0.03, r * 0.3); c.closePath(); c.fill();
    c.fillStyle = '#8D9CF0';
    c.fillRect(L - L * 0.12, -r, L * 0.06, 2 * r);
    c.restore();
  }

  private drawLabels(c: CanvasRenderingContext2D, st: number, pt: (x: number, y: number, z?: number) => { x: number; y: number }) {
    const u = this.u;
    for (const l of this.k<Label[]>('labels', [])) {
      const a = shown(st, l.from, l.to);
      if (a <= 0) continue;
      const size = 34 * u, padX = 20 * u, padY = 12 * u, stem = 36 * u;
      c.save();
      c.globalAlpha = a;
      c.font = font(F.ui(700), size);
      const w = c.measureText(l.text).width + 2 * padX, h = size + 2 * padY;
      const p = pt(l.at[0], l.at[1], 0.01);
      const cx = clamp(p.x, w / 2 + 24 * u, W - w / 2 - 24 * u);
      const rise = (1 - a) * 10 * u;
      const top = l.below ? p.y + stem + rise : p.y - stem - h - rise;
      c.fillStyle = '#AFBCFF';
      c.fillRect(p.x - 1.5 * u, l.below ? p.y : p.y - stem, 3 * u, stem);
      c.shadowColor = 'rgba(141,156,240,0.55)';
      c.shadowBlur = 30 * u;
      c.fillStyle = '#F7F8FA';
      c.beginPath();
      c.roundRect(cx - w / 2, top, w, h, 14 * u);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#1E027F';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(l.text, cx, top + h / 2 + 1 * u);
      c.restore();
    }
  }
}
