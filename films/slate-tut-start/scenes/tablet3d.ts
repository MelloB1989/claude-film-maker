// The exam tablet in 3D: a slim graphite slab with a bevelled edge, the app's real screenshot as its screen (with what
// the narration points at drawn on the glass: highlight rings and a spotlight, a pen that taps and writes, handwriting,
// a resting palm), a slow light sweep across the glass, and a camera that moves over it (a focus point and a zoom, with a
// parallax sway). Callouts float over the frame, projected from points on the screen. It is a Scene3D, so depth of field,
// the studio's reflections, supersampling and motion blur come with it; stack it over a background block (its own
// background is 'none').
//
// Positions on the screen are the screenshot's pixels (2560 x 1600, x right, y down). A scene of the narration is
// several shots (one per screenshot); they share the scene's rings, labels, pen path and view, timed from the scene's
// start, so `offset` (the shot's start in the scene, s) keeps them continuous across cuts.
//
// Params (and Scene3D's):
//   src               the screenshot (a path in the film's folder)
//   offset 0          the shot's start within its scene (s); every time below is scene time
//   view              { at: [x, y], zoom } (zoom 1: the whole tablet), or { from, to, viewDur } over [0, viewDur] s
//   rings             [{ at: [x, y], r } | { at, w, h }, from, to]: rounded highlight rings that breathe gently
//   labels            [{ at: [x, y], text, from, to, below }]: pill callouts on a short stem, floating over the frame
//   pen               [[t, x, y, down] | [t, 'rest']]: up it hovers, down it touches (one down: a tap; two: a stroke)
//   ink               { text, at: [x, y], size, from, to }: handwriting revealed under the pen
//   spot 0.34         how much the glass outside the rings dims (0: not at all)
//   palm              { at: [x, y], from }: a soft contact mark where the palm rests
//   sway 1            the parallax sway of the camera (0: none)
import * as THREE from 'three';
import { Scene3D, type Frame } from '@kit/3d/scene3d';
import { openSource, type MediaSource } from '@kit/media/source';
import { roundRect } from '@kit/media/frame';
import { H, W } from '@engine/gl';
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
const CW = 1920, CH = 1200; // the screen's texture
const SW = 1.6, SH = 1.0; // the screen's size in world units
const BEZ = 0.05, DEPTH = 0.034;
const PEN_SCALE = 0.7; // the stylus's size against its drawn size
const HOVER = 46; // shot px the pen hovers above the glass
/** The warm accent of the night look (the landing page's signal): rings, taps and callout marks. */
const SIGNAL = '#E4853B';
const ZOOM_EASE = 0.55;
const TOUCH = 0.28; // s to come down onto the glass, or lift off it

const smooth = (x: number) => ease.inOutCubic(clamp(x));
/** 0..1: on between from and to, faded over `fade` s at each end. */
const shown = (t: number, from = 0, to = 1e9, fade = 0.3) => clamp((t - from) / fade) * clamp((to - t) / fade);

/** A rounded rectangle as a THREE shape. */
function roundedShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, (3 * Math.PI) / 2, false);
  return s;
}

export default class Tablet3D extends Scene3D {
  protected override defaults: Record<string, unknown> = { background: 'none', fov: 28, fstop: 2.2, camera: 'static', drift: false, rimColor: '#9aa8ff', rim: 1.5, key: 1.1, softbox: 1.4, glow: 2, spot: 0 };
  private media: MediaSource | null = null;
  private canvas!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;
  private tex!: THREE.CanvasTexture;
  private sheen!: THREE.ShaderMaterial;
  private screenZ = DEPTH / 2 + 0.0008;

  private k<T>(key: string, fb: T): T {
    return (this.ctx.params[key] ?? fb) as T;
  }

  protected async build() {
    this.media = await openSource(this.need<string>('src'), { id: this.ctx.id, start: this.ctx.start });
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW;
    this.canvas.height = CH;
    this.g = this.canvas.getContext('2d')!;
    this.tex = this.own(new THREE.CanvasTexture(this.canvas));
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
    this.tex.anisotropy = 4;
    // the slab: a rounded body with a bevelled edge, in dark satin metal
    const tw = SW + 2 * BEZ, th = SH + 2 * BEZ;
    const body = this.own(new THREE.ExtrudeGeometry(roundedShape(tw, th, 0.075), { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 5, curveSegments: 28 }));
    body.translate(0, 0, -DEPTH / 2);
    const metal = this.own(new THREE.MeshPhysicalMaterial({ color: 0x2a2c38, metalness: 0.9, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 }));
    const slab = new THREE.Mesh(body, metal);
    this.stage.scene.add(slab);
    // the display: a black glass under the picture, the picture, and a sheen over both
    const black = new THREE.Mesh(this.own(new THREE.PlaneGeometry(SW + 0.012, SH + 0.012)), this.own(new THREE.MeshBasicMaterial({ color: 0x050509, toneMapped: false })));
    black.position.z = DEPTH / 2 + 0.0004 + 0.007;
    this.stage.scene.add(black);
    this.screenZ = DEPTH / 2 + 0.0008 + 0.007;
    const screen = new THREE.Mesh(this.own(new THREE.PlaneGeometry(SW, SH)), this.own(new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })));
    screen.position.z = this.screenZ;
    this.stage.scene.add(screen);
    this.sheen = this.own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uAmt: { value: 0.1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float uT; uniform float uAmt;
        void main(){
          // a soft diagonal band that crosses the glass, and a faint fixed reflection in its upper left
          float d = (vUv.x * 0.9 + vUv.y * 0.55) - uT;
          float band = exp(-d * d * 60.0);
          float fixedR = smoothstep(0.65, 0.0, vUv.x * 0.8 + (1.0 - vUv.y) * 0.9 - 0.15) * 0.05;
          float a = (band * uAmt + fixedR);
          gl_FragColor = vec4(vec3(0.82, 0.86, 1.0) * a, a);
        }`,
    }));
    const glass = new THREE.Mesh(this.own(new THREE.PlaneGeometry(SW, SH)), this.sheen);
    glass.position.z = this.screenZ + 0.0006;
    this.stage.scene.add(glass);
    // its reflection in the glossy surface it floats over: the screen's lower rows mirrored and faded
    const R = 0.42;
    const refl = new THREE.Mesh(this.own(new THREE.PlaneGeometry(tw, R)), this.own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: this.tex }, uR: { value: R / SH }, uW: { value: SW / tw } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uR; uniform float uW;
        void main(){
          float x = (vUv.x - 0.5) / uW + 0.5;
          if (x < 0.0 || x > 1.0) discard;
          vec4 c = texture2D(uMap, vec2(x, (1.0 - vUv.y) * uR));
          float a = 0.30 * pow(vUv.y, 1.7);
          gl_FragColor = vec4(c.rgb * a, a);
        }`,
    })));
    refl.position.set(0, -(th / 2) - R / 2 - 0.012, this.screenZ);
    this.stage.scene.add(refl);
    this.frame({ centre: [0, 0, 0], w: tw, h: th, margin: 0.14 });
  }

  override async prepare(t: number) {
    await this.media?.prepare(t);
  }

  // ---- the glass, in shot px

  private view(st: number): View {
    const v = this.k<View & { from?: View; to?: View; viewDur?: number }>('view', { at: [1280, 800], zoom: 1 });
    // (the 2D tablet's views are tuned for a flatter, smaller picture: close-ups are eased back so the tablet keeps its place)
    const soft = (z: number) => 1 + (z - 1) * ZOOM_EASE;
    if (!v.from || !v.to) return { at: v.at, zoom: soft(v.zoom) };
    const k = smooth(st / (v.viewDur ?? 1.3));
    return { at: [lerp(v.from.at[0], v.to.at[0], k), lerp(v.from.at[1], v.to.at[1], k)], zoom: soft(lerp(v.from.zoom, v.to.zoom, k)) };
  }

  private drawGlass(st: number, t: number) {
    const c = this.g;
    c.reset();
    c.setTransform(CW / SHOT_W, 0, 0, CH / SHOT_H, 0, 0);
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, SHOT_W, SHOT_H);
    const img = this.media?.frame(t);
    if (img) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(img.el, 0, 0, img.width, img.height, 0, 0, SHOT_W, SHOT_H);
    }
    this.drawPalm(c, st);
    this.drawInk(c, st);
    this.drawSpot(c, st);
    this.drawRings(c, st);
    this.drawTaps(c, st);
    this.drawPen(c, st);
    this.tex.needsUpdate = true;
  }

  /** A dim over the glass everywhere but the rings: the eye goes to what the voice names. */
  private drawSpot(c: CanvasRenderingContext2D, st: number) {
    const strength = this.k('spot', 0.34);
    const rings = this.k<Ring[]>('rings', []);
    const a = Math.max(0, ...rings.map((r) => shown(st, r.from, r.to)));
    if (strength <= 0 || a <= 0) return;
    c.save();
    c.fillStyle = `rgba(9,12,28,${strength * a})`;
    c.beginPath();
    c.rect(-100, -100, SHOT_W + 200, SHOT_H + 200);
    for (const r of rings) {
      const k = shown(st, r.from, r.to);
      if (k <= 0) continue;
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
      c.strokeStyle = SIGNAL;
      c.lineWidth = 12;
      c.beginPath();
      if (r.w && r.h) c.roundRect(r.at[0] - (r.w * pulse) / 2, r.at[1] - (r.h * pulse) / 2, r.w * pulse, r.h * pulse, 26);
      else c.arc(r.at[0], r.at[1], (r.r ?? 80) * pulse, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = a * 0.2;
      c.lineWidth = 40;
      c.stroke();
      c.restore();
    }
  }

  private drawTaps(c: CanvasRenderingContext2D, st: number) {
    const keys = this.k<PenKey[]>('pen', []);
    keys.forEach((k, i) => {
      if (k[1] === 'rest' || !k[3]) return;
      const prev = keys[i - 1];
      if (prev && prev[1] !== 'rest' && prev[3]) return; // a stroke's continuation
      const p = (st - k[0]) / 0.6;
      if (p < 0 || p > 1) return;
      c.save();
      c.globalAlpha = 0.5 * (1 - p);
      c.fillStyle = SIGNAL;
      c.beginPath();
      c.arc(k[1] as number, k[2] as number, 22 + 70 * ease.outCubic(p), 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
  }

  private drawPalm(c: CanvasRenderingContext2D, st: number) {
    const palm = this.k<{ at: XY; from: number } | null>('palm', null);
    if (!palm) return;
    const a = shown(st, palm.from, 1e9, 0.5);
    if (a <= 0) return;
    const g = c.createRadialGradient(palm.at[0], palm.at[1], 40, palm.at[0], palm.at[1], 280);
    g.addColorStop(0, `rgba(122,106,90,${0.36 * a})`);
    g.addColorStop(1, 'rgba(122,106,90,0)');
    c.save();
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(palm.at[0], palm.at[1], 280, 180, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private inkWidth(ink: Ink) {
    const c = this.g;
    c.save();
    c.font = font(F.ui(500), ink.size);
    const w = c.measureText(ink.text).width;
    c.restore();
    return w;
  }

  /** The handwriting: the line revealed left to right as the pen moves along it, slanted like a hand's. */
  private drawInk(c: CanvasRenderingContext2D, st: number) {
    const ink = this.k<Ink | null>('ink', null);
    if (!ink || st < ink.from) return;
    const k = clamp((st - ink.from) / (ink.to - ink.from));
    const w = this.inkWidth(ink);
    c.save();
    c.beginPath();
    c.rect(ink.at[0] - 30, ink.at[1] - ink.size * 1.4, 30 + w * k, ink.size * 2);
    c.clip();
    c.translate(ink.at[0], ink.at[1]);
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.font = font(F.ui(500), ink.size);
    c.fillStyle = '#1b3a9a';
    c.fillText(ink.text, 0, 0);
    c.restore();
  }

  /** Where the pen's tip is (shot px), how high above the glass, and how far it is put away (1: off to the side). */
  private penAt(st: number): { x: number; y: number; h: number; away: number } {
    const ink = this.k<Ink | null>('ink', null);
    if (ink && st >= ink.from && st <= ink.to) {
      const w = this.inkWidth(ink);
      const k = (st - ink.from) / (ink.to - ink.from);
      return { x: ink.at[0] + w * k, y: ink.at[1] - ink.size * (0.3 + 0.16 * Math.sin(st * 36)), h: 0, away: 0 };
    }
    const keys = this.k<PenKey[]>('pen', []);
    const AWAY = { x: SHOT_W + 500, y: SHOT_H + 300 };
    if (!keys.length) return { ...AWAY, h: HOVER, away: 1 };
    const i = keys.findLastIndex((k) => k[0] <= st);
    const a = keys[Math.max(0, i)]!, b = i >= 0 ? keys[i + 1] : undefined;
    const pos = (k: PenKey) => (k[1] === 'rest' ? AWAY : { x: k[1], y: k[2] as number });
    if (i < 0 || !b) {
      const p = pos(a);
      const lifting = i >= 0 && a[1] !== 'rest' && a[3] ? clamp((st - a[0] - TOUCH * 0.4) / TOUCH) : 1;
      return { ...p, h: a[1] === 'rest' ? HOVER : HOVER * smooth(lifting), away: a[1] === 'rest' ? 1 : 0 };
    }
    const span = b[0] - a[0];
    const pa = pos(a), pb = pos(b);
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

  /** A slim stylus held from the lower right, its soft shadow on the glass. */
  private drawPen(c: CanvasRenderingContext2D, st: number) {
    const p = this.penAt(st);
    if (p.away >= 0.999) return;
    const x = p.x, y = p.y - p.h;
    const len = 1250, r = 26, ang = -2.25;
    const dx = Math.cos(ang + Math.PI) * len, dy = -Math.sin(ang + Math.PI) * len;
    c.save();
    c.globalAlpha = 1 - p.away;
    c.save();
    c.translate(p.x + p.h * 0.9, p.y + p.h * 0.5);
    c.rotate(Math.atan2(dy, dx));
    c.scale(PEN_SCALE, PEN_SCALE);
    c.fillStyle = `rgba(20,20,30,${0.16 + 0.1 * (1 - p.h / HOVER)})`;
    c.filter = `blur(${4 + 10 * (p.h / HOVER)}px)`;
    c.beginPath();
    c.roundRect(0, -r, len, 2 * r, r);
    c.fill();
    c.restore();
    c.translate(x, y);
    c.rotate(Math.atan2(dy, dx));
    c.scale(PEN_SCALE, PEN_SCALE);
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#fafafc');
    g.addColorStop(0.55, '#d9dbe3');
    g.addColorStop(1, '#a9acb8');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(110, -r);
    c.lineTo(len - r, -r);
    c.arc(len - r, 0, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(110, r);
    c.closePath();
    c.fill();
    c.fillStyle = '#272a35';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(34, -8);
    c.lineTo(34, 8);
    c.closePath();
    c.fill();
    c.fillStyle = SIGNAL;
    c.fillRect(len - 150, -r, 90, 2 * r);
    c.restore();
  }

  // ---- the camera and the callouts

  protected update(f: Frame): THREE.Vector3 {
    const st = this.k('offset', 0) + f.lt;
    this.drawGlass(st, f.t);
    this.sheen.uniforms.uT!.value = -0.5 + 2.6 * ((st * 0.085) % 1);
    const v = this.view(st);
    return new THREE.Vector3(...this.screenPoint(v.at));
  }

  /** The world point of a shot px on the glass. */
  private screenPoint(p: XY): [number, number, number] {
    return [(p[0] / SHOT_W - 0.5) * SW, (0.5 - p[1] / SHOT_H) * SH, this.screenZ];
  }

  protected override placeCamera(f: Frame) {
    const st = this.k('offset', 0) + f.lt;
    const v = this.view(st);
    const cam = this.stage.camera;
    const T = new THREE.Vector3(...this.screenPoint(v.at));
    const sway = this.k('sway', 1);
    const push = 1 - 0.05 * (1 - Math.exp(-st / 14)); // a slow push through the whole scene
    const d = (this.base.dist * push) / v.zoom;
    const az = THREE.MathUtils.degToRad(this.k('az', -9) + sway * 7 * Math.sin(st * 0.23));
    const el = THREE.MathUtils.degToRad(this.k('el', 5) + sway * 2.2 * Math.sin(st * 0.17 + 1));
    cam.position.set(T.x + d * Math.sin(az) * Math.cos(el), T.y + d * Math.sin(el), T.z + d * Math.cos(az) * Math.cos(el));
    cam.up.set(0, 1, 0);
    cam.lookAt(T);
    cam.fov = this.base.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    this.drawLabels(st);
  }

  /** Callouts: a dark pill of large type on a short stem over (or under) the point it names, kept inside the frame. */
  private drawLabels(st: number) {
    const labels = this.k<Label[]>('labels', []);
    if (!labels.length) return;
    const flat = this.flatLayer(), c = flat.ctx, u = this.u;
    const cam = this.stage.camera;
    for (const l of labels) {
      const a = shown(st, l.from, l.to);
      if (a <= 0) continue;
      const q = new THREE.Vector3(...this.screenPoint(l.at)).project(cam);
      const px = ((q.x + 1) / 2) * W, py = ((1 - q.y) / 2) * H;
      const size = 38 * u, padX = 22 * u, padY = 13 * u, stem = 40 * u;
      c.save();
      c.globalAlpha = a;
      c.font = font(F.ui(700), size);
      const w = c.measureText(l.text).width + 2 * padX + 26 * u, h = size + 2 * padY;
      const cx = clamp(px, w / 2 + 24 * u, W - w / 2 - 24 * u);
      const rise = (1 - a) * 10 * u;
      const top = clamp(l.below ? py + stem + rise : py - stem - h - rise, 90 * u, H - h - 150 * u);
      c.strokeStyle = SIGNAL;
      c.lineWidth = 3 * u;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(cx, l.below ? top : top + h);
      c.stroke();
      c.shadowColor = 'rgba(0,0,0,0.5)';
      c.shadowBlur = 30 * u;
      c.shadowOffsetY = 10 * u;
      c.fillStyle = 'rgba(9,12,28,0.92)';
      c.beginPath();
      c.roundRect(cx - w / 2, top, w, h, h / 2);
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(175,188,255,0.45)';
      c.lineWidth = 1.5 * u;
      c.stroke();
      c.fillStyle = SIGNAL;
      c.beginPath();
      c.arc(cx - w / 2 + padX + 6 * u, top + h / 2, 7 * u, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#F7F8FA';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText(l.text, cx - w / 2 + padX + 26 * u, top + h / 2 + 1 * u);
      c.restore();
    }
  }

  override dispose() {
    this.media?.dispose();
    this.media = null;
    super.dispose();
  }
}
