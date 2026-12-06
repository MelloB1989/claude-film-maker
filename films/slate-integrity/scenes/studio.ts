// The film's 3D scenes, on a transparent ground (night.ts is under them in a Stack): a real tablet showing the app's
// screens, the exam hall of tablets in perspective, the pen-tablet-seat chain that lights up, and the answer booklet
// that turns its name into a number. Glossy graphite and glass catch the studio's softboxes, which sweep slowly across
// them; soft bokeh hangs far behind; the camera moves on keys the film gives.
//
// Params (and every Scene3D param; background defaults to 'none'):
//   kind       'tablet' | 'hall' | 'chain' | 'booklet'
//   at         { <name>: s } moments in shot time (film.ts resolves them from the voice)
//   camera     keys [{ t, pos, target, fov? }] in world units (the subject sits round the origin, about 2 units wide)
//   paint      [[x, y, w, h]] small areas of the screenshot (shot px) painted out, as the band is
//   band       the screenshot's header band (shot px, from the top), painted out: it names the institution and the student
//   tablet:    src (a 2560 x 1600 screenshot), pose { rx, ry, rz } (degrees), rings [{ at: [x, y] shot px, r, from }],
//              labels [{ at: [x, y] shot px, text, from, to }], chips [{ text, at: [fx, fy], from, strike?, accent? }],
//              camLed true (the front camera's light: on in bursts of 3 s in 15 from at.three, steady from at.stays),
//              pauseAt (the screen covered, "Paused")
//   hall:      src (the screenshot every tablet shows), phones (the phones beat)
//   chain:     src (the tablet's screen)
//   booklet:   (none)
import { THREE } from '@engine/three';
import { filmUrl } from '@engine/config';
import { W, H } from '@engine/gl';
import { glow } from '@engine/look';
import { rgba } from '@engine/palette';
import { F, font } from '@engine/type';
import { clamp, ease, lerp } from '@engine/util';
import { Scene3D, type Frame } from '@kit/3d/scene3d';

type XY = [number, number];
const outC = (x: number) => ease.outCubic(clamp(x));
const inOut = (x: number) => ease.inOutCubic(clamp(x));
const SHOT_W = 2560, SHOT_H = 1600;
/** The tablet in world units: its screen is 1.6 x 1.0. */
const TW = 1.6, TH = 1.0, BEZ = 0.045, TD = 0.04;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => no(new Error(`studio: could not load ${url}`));
    img.src = url;
  });
}

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** A soft round sprite (bokeh, halos), additive. */
function discTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const hex = (role: string) => new THREE.Color(rgba(role, 1).replace(/rgba?\(([^)]+)\)/, (_, v: string) => {
  const [r, g, b] = v.split(',').map((x) => Number(x.trim()));
  return `rgb(${r},${g},${b})`;
}));

export default class Studio extends Scene3D {
  protected override defaults: Record<string, unknown> = { background: 'none', spot: 0, fov: 28, fstop: 2.2, rimColor: 'accent', rim: 1.4, key: 0.7, softbox: 1.1, env: 1.3 };
  private st = 0;
  private img: HTMLImageElement | null = null;
  private screenCv: HTMLCanvasElement | null = null;
  private screenTex: THREE.CanvasTexture | null = null;
  private screenKey = '';
  private disc!: THREE.CanvasTexture;
  private root = new THREE.Group();
  private parts: Record<string, THREE.Object3D> = {};
  private mats: Record<string, THREE.Material & { emissiveIntensity?: number; opacity: number }> = {};
  private rings: THREE.Mesh[] = [];
  private links: { mesh: THREE.Mesh; count: number; at: string }[] = [];
  private hallSeats: THREE.Vector3[] = [];
  private mirrorPairs: [THREE.Object3D, THREE.Object3D][] = [];

  private atT(name: string): number | undefined {
    return this.p<Record<string, number>>('at', {})[name];
  }
  private ap(name: string, d = 0.5, delay = 0): number {
    const t = this.atT(name);
    return t === undefined ? 0 : outC((this.st - t - delay) / d);
  }
  private since(name: string): number {
    const t = this.atT(name);
    return t === undefined ? -1 : this.st - t;
  }

  // ------------------------------------------------------------------ building

  protected async build() {
    this.disc = this.own(discTexture());
    this.stage.scene.add(this.root);
    const src = this.p<string | undefined>('src', undefined);
    if (src) this.img = await loadImage(filmUrl(src));
    const kind = this.p<string>('kind', 'tablet');
    if (kind === 'tablet') this.buildTablet();
    else if (kind === 'hall') this.buildHall();
    else if (kind === 'chain') this.buildChain();
    else this.buildBooklet();
    this.frame({ centre: [0, 0, 0], w: 2.2, h: 1.4 }, { az: 0, el: 0 });
  }

  private graphite() {
    return this.own(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#1a1c26'), metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }));
  }

  /** A tablet: graphite body, the screen (a canvas texture), a glass sheet that takes the sweeps. */
  private makeTablet(scale = 1, screenMat?: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const geo = this.own(new THREE.ExtrudeGeometry(roundedRect((TW + 2 * BEZ) * scale, (TH + 2 * BEZ) * scale, 0.07 * scale), { depth: TD * scale, bevelEnabled: true, bevelThickness: 0.008 * scale, bevelSize: 0.008 * scale, bevelSegments: 4, curveSegments: 10 }));
    geo.translate(0, 0, -TD * scale);
    const body = new THREE.Mesh(geo, this.mats.body ?? (this.mats.body = this.graphite()));
    g.add(body);
    const scr = new THREE.Mesh(this.own(new THREE.PlaneGeometry(TW * scale, TH * scale)), screenMat ?? this.screenMaterial());
    scr.position.z = 0.0095 * scale; // in front of the body's bevel (0.008)
    g.add(scr);
    const glass = new THREE.Mesh(this.own(new THREE.PlaneGeometry((TW + 2 * BEZ) * scale * 0.995, (TH + 2 * BEZ) * scale * 0.99)), this.mats.glass ?? (this.mats.glass = this.own(new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.08, depthWrite: false }))));
    glass.position.z = 0.0115 * scale;
    g.add(glass);
    // the front camera
    const cam = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.009 * scale, 20)), this.own(new THREE.MeshBasicMaterial({ color: 0x2a2d3a })));
    cam.position.set(0, (TH / 2 + BEZ / 2) * scale, 0.0105 * scale);
    g.add(cam);
    return g;
  }

  private screenMaterial(): THREE.Material {
    if (this.mats.screen) return this.mats.screen;
    if (!this.screenCv) {
      this.screenCv = document.createElement('canvas');
      this.screenCv.width = 1600;
      this.screenCv.height = 1000;
      this.screenTex = this.own(new THREE.CanvasTexture(this.screenCv));
      this.screenTex.colorSpace = THREE.SRGBColorSpace;
      this.screenTex.anisotropy = 8;
    }
    this.drawScreen(0);
    const m = this.own(new THREE.MeshBasicMaterial({ map: this.screenTex!, toneMapped: false }));
    m.color.setScalar(0.92);
    this.mats.screen = m as unknown as THREE.Material & { opacity: number };
    return m;
  }

  /** The screen: the screenshot, then the rings and the pause cover of this moment (redrawn only when they change). */
  private drawScreen(st: number) {
    const cv = this.screenCv, img = this.img;
    if (!cv || !img) return;
    const rings = this.p<{ at: XY; r?: number; from?: number }[]>('rings', []);
    const pauseAt = this.p<number | undefined>('pauseAt', undefined);
    const ringState = rings.map((r) => (r.from === undefined || st < r.from ? 0 : Math.round(Math.min(1, (st - r.from) / 0.4) * 20 + 20 * (0.5 + 0.5 * Math.sin((st - r.from) * 3.2)))));
    const pause = pauseAt === undefined ? 0 : Math.round(clamp((st - pauseAt) / 0.4) * 20);
    const key = `${ringState.join(',')}|${pause}`;
    if (key === this.screenKey) return;
    this.screenKey = key;
    const g = cv.getContext('2d')!;
    const k = cv.width / SHOT_W;
    g.drawImage(img, 0, 0, cv.width, cv.height);
    // band: the screenshot's header band, painted out in the colour of its own blank middle
    const band = this.p('band', 0) * k;
    if (band > 0) {
      const [r, gr, b] = g.getImageData(cv.width / 2, 2, 1, 1).data;
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(0, 0, cv.width, band);
    }
    // paint: small areas (shot px [x, y, w, h]) painted out in the colour just right of each (a build string)
    for (const [x, y, w, h] of this.p<[number, number, number, number][]>('paint', [])) {
      const [r, gr, b] = g.getImageData((x + w + 6) * k, y * k, 1, 1).data;
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(x * k, y * k, w * k, h * k);
    }
    rings.forEach((r, i) => {
      const s = ringState[i]!;
      if (!s) return;
      const a = Math.min(1, s / 20), pulse = 1 + 0.04 * ((s - 20) / 20);
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = rgba('accentDim', 1);
      g.lineWidth = 12 * k * 2;
      g.beginPath();
      g.arc(r.at[0] * k, r.at[1] * k, (r.r ?? 100) * k * pulse, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = a * 0.2;
      g.lineWidth = 40 * k * 2;
      g.stroke();
      g.restore();
    });
    if (pause) {
      const a = pause / 20;
      g.save();
      g.globalAlpha = 0.9 * a;
      g.fillStyle = '#e8eaf2';
      g.fillRect(0, 0, cv.width, cv.height);
      g.globalAlpha = a;
      g.fillStyle = '#1e027f';
      const cx = cv.width / 2, cy = cv.height / 2;
      g.fillRect(cx - 60, cy - 110, 40, 150);
      g.fillRect(cx + 20, cy - 110, 40, 150);
      g.font = font(F.ui(800), 64);
      g.textAlign = 'center';
      g.fillText('Paused', cx, cy + 130);
      g.restore();
    }
    if (this.screenTex) this.screenTex.needsUpdate = true;
  }

  private buildTablet() {
    const t = this.makeTablet();
    this.parts.tablet = t;
    this.root.add(t);
    // the camera's light: a tiny lit point and its halo
    const led = new THREE.Sprite(this.own(new THREE.SpriteMaterial({ map: this.disc, color: hex('accent2Bright'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
    led.position.set(0, TH / 2 + BEZ / 2, 0.016);
    led.scale.set(0.08, 0.08, 1);
    t.add(led);
    this.parts.led = led;
    // a light sweep across the glass: a soft diagonal band
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 64;
    const g = cv.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 64);
    const tex = this.own(new THREE.CanvasTexture(cv));
    const band = new THREE.Mesh(this.own(new THREE.PlaneGeometry(0.5, 3)), this.own(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })));
    band.rotation.z = -0.5;
    band.position.z = 0.014;
    const clip = new THREE.Group();
    clip.add(band);
    t.add(clip);
    this.parts.band = band;
  }

  private buildHall() {
    const cols = 6, rows = 4, dx = 0.62, dz = 0.62, floorY = -0.34;
    // everything above the floor goes in one group, so the glossy floor can show its mirror image
    const hall = new THREE.Group();
    this.root.add(hall);
    const deskGeo = this.own(new THREE.BoxGeometry(0.46, 0.03, 0.3));
    const deskMat = this.own(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#1a1e36'), metalness: 0.2, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }));
    const glowMat = () => this.own(new THREE.SpriteMaterial({ map: this.disc, color: hex('accent'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const legGeo = this.own(new THREE.BoxGeometry(0.02, 0.32, 0.02));
    // every tablet shows the app's screen, dimmed
    const scr = this.screenMaterial();
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = (i - (cols - 1) / 2) * dx, z = (j - (rows - 1) / 2) * dz;
        const desk = new THREE.Mesh(deskGeo, deskMat);
        desk.position.set(x, 0, z);
        hall.add(desk);
        for (const [lx, lz] of [[-0.2, -0.12], [0.2, -0.12], [-0.2, 0.12], [0.2, 0.12]] as const) {
          const leg = new THREE.Mesh(legGeo, deskMat);
          leg.position.set(x + lx, -0.17, z + lz);
          hall.add(leg);
        }
        const tab = this.makeTablet(0.17, scr);
        tab.rotation.x = -Math.PI / 2 + 0.32;
        tab.position.set(x, 0.05, z + 0.02);
        hall.add(tab);
        this.hallSeats.push(new THREE.Vector3(x, 0.05, z));
        // the tablet's listening ring
        const ring = new THREE.Mesh(this.own(new THREE.RingGeometry(0.96, 1, 48)), this.own(new THREE.MeshBasicMaterial({ color: hex('accent'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.02, z);
        ring.userData.phase = ((i * 0.37 + j * 0.61) % 1) * 2.2;
        hall.add(ring);
        this.rings.push(ring);
        // the pulse's glow, hanging in the haze above the seat
        const gl = new THREE.Sprite(glowMat());
        gl.position.set(x, 0.14, z);
        gl.scale.set(0.7, 0.7, 1);
        hall.add(gl);
        ring.userData.glow = gl;
      }
    }
    // earbuds near C4, a phone near B5 (glowing), two invigilators
    const white = this.own(new THREE.MeshPhysicalMaterial({ color: 0xf4f5fa, roughness: 0.25, clearcoat: 1 }));
    const buds = new THREE.Group();
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(this.own(new THREE.CapsuleGeometry(0.018, 0.035, 6, 12)), white);
      b.position.set(s * 0.03, 0.03, 0);
      b.rotation.z = s * 0.4;
      buds.add(b);
    }
    const c4 = this.hallSeats[2 * cols + 3]!;
    buds.position.set(c4.x + 0.2, 0.02, c4.z + 0.12);
    hall.add(buds);
    this.parts.buds = buds;
    const phone = new THREE.Group();
    phone.add(new THREE.Mesh(this.own(new THREE.BoxGeometry(0.07, 0.008, 0.14)), this.mats.body ?? (this.mats.body = this.graphite())));
    const pscr = new THREE.Mesh(this.own(new THREE.PlaneGeometry(0.06, 0.125)), this.own(new THREE.MeshBasicMaterial({ color: hex('accent2Bright'), toneMapped: false })));
    pscr.rotation.x = -Math.PI / 2;
    pscr.position.y = 0.005;
    phone.add(pscr);
    const b5 = this.hallSeats[1 * cols + 4]!;
    phone.position.set(b5.x + 0.18, 0.025, b5.z + 0.1);
    phone.rotation.y = 0.5;
    hall.add(phone);
    this.parts.phone = phone;
    for (const key of ['halo', 'phoneHalo']) {
      const h = new THREE.Sprite(this.own(new THREE.SpriteMaterial({ map: this.disc, color: hex('accent2'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
      h.scale.set(0.6, 0.6, 1);
      hall.add(h);
      this.parts[key] = h;
    }
    (this.parts.halo as THREE.Sprite).position.copy(buds.position).add(new THREE.Vector3(0, 0.05, 0));
    (this.parts.phoneHalo as THREE.Sprite).position.copy(phone.position).add(new THREE.Vector3(0, 0.05, 0));
    const person = this.own(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#2e3560'), roughness: 0.5, clearcoat: 0.4 }));
    for (let k = 0; k < 2; k++) {
      const p = new THREE.Group();
      const body = new THREE.Mesh(this.own(new THREE.CapsuleGeometry(0.07, 0.3, 6, 16)), person);
      body.position.y = 0.0;
      const head = new THREE.Mesh(this.own(new THREE.SphereGeometry(0.06, 20, 16)), person);
      head.position.y = 0.27;
      p.add(body, head);
      p.visible = false;
      hall.add(p);
      this.parts[`inv${k}`] = p;
    }
      // the floor: dark, glossy, and under it the hall's mirror image (it shares the materials, so the pulses and the
    // halos glow in it too; updateHall copies what moves)
    const mirror = hall.clone();
    mirror.scale.y = -1;
    mirror.position.y = 2 * floorY;
    this.root.add(mirror);
    const pairs: [THREE.Object3D, THREE.Object3D][] = [];
    const a: THREE.Object3D[] = [], b: THREE.Object3D[] = [];
    hall.traverse((o) => a.push(o));
    mirror.traverse((o) => b.push(o));
    a.forEach((o, i) => { if (i > 0) pairs.push([o, b[i]!]); }); // not the groups themselves: the mirror keeps its flip
    this.mirrorPairs = pairs;
    const floor = new THREE.Mesh(this.own(new THREE.PlaneGeometry(16, 12)), this.own(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#05060f'), metalness: 0.0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true, opacity: 0.84 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = floorY;
    this.root.add(floor);
    // haze: an indigo fog that swallows the far rows, and a few soft veils of light hanging in it
    this.stage.scene.fog = new THREE.FogExp2(new THREE.Color('#1c1846'), 0.16);
    const veils: [number, number, number, number, string][] = [[-1.6, 0.5, -1.4, 3.2, 'accentDim'], [1.4, 0.7, -1.9, 3.6, 'accent2Dim'], [0.2, 0.3, -0.4, 2.6, 'accentDim'], [-0.4, 0.9, -2.6, 4.2, 'accent2Dim']];
    for (const [x, y, z, sc, col] of veils) {
      const v = new THREE.Sprite(this.own(new THREE.SpriteMaterial({ map: this.disc, color: hex(col), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      v.position.set(x, y, z);
      v.scale.set(sc, sc * 0.55, 1);
      this.root.add(v);
    }
    // rim lights from the far end of the hall, periwinkle and plum, that draw the desks' and tablets' edges
    for (const [x, col, k] of [[1.5, 'accent', 2.4], [-2.0, 'accent2', 1.4]] as const) {
      const l = new THREE.DirectionalLight(new THREE.Color(hex(col)), k);
      l.position.set(x, 1.4, -4);
      l.target.position.set(0, 0, 0.5);
      this.root.add(l, l.target);
    }
}

  private buildChain() {
    // the pen: a light satin barrel, a dark tip, a band in the accent; two halves so it can crack
    const barrel = this.own(new THREE.MeshPhysicalMaterial({ color: 0xe6e8ef, metalness: 0.3, roughness: 0.28, clearcoat: 1 }));
    const pen = new THREE.Group();
    const halves: THREE.Group[] = [];
    for (let h = 0; h < 2; h++) {
      const half = new THREE.Group();
      const len = 0.42;
      const cyl = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.028, 0.028, len, 28)), barrel);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.x = (h ? 1 : -1) * len / 2;
      half.add(cyl);
      if (h === 0) {
        const tip = new THREE.Mesh(this.own(new THREE.ConeGeometry(0.028, 0.09, 28)), this.own(new THREE.MeshStandardMaterial({ color: 0x272a35, roughness: 0.4 })));
        tip.rotation.z = Math.PI / 2;
        tip.position.x = -len - 0.045;
        half.add(tip);
      } else {
        const band = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.0285, 0.0285, 0.07, 28)), this.own(new THREE.MeshStandardMaterial({ color: hex('accent'), emissive: hex('accent'), emissiveIntensity: 0.6 })));
        band.rotation.z = Math.PI / 2;
        band.position.x = len * 0.75;
        half.add(band);
      }
      pen.add(half);
      halves.push(half);
    }
    pen.position.set(-1.25, 0.05, 0.25);
    pen.rotation.set(0.2, 0.5, 0.35);
    this.root.add(pen);
    this.parts.pen = pen;
    this.parts.half0 = halves[0]!;
    this.parts.half1 = halves[1]!;
    const tab = this.makeTablet(0.5);
    tab.position.set(0, 0.05, -0.1);
    tab.rotation.set(-0.15, -0.1, 0);
    this.root.add(tab);
    this.parts.tablet = tab;
    // the seat: a desk and a chair, the desk's front edge lights up
    const seat = new THREE.Group();
    const deskMat = this.own(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#232842'), roughness: 0.45, clearcoat: 0.6 }));
    const top = new THREE.Mesh(this.own(new THREE.BoxGeometry(0.7, 0.04, 0.42)), deskMat);
    seat.add(top);
    for (const [lx, lz] of [[-0.31, -0.18], [0.31, -0.18], [-0.31, 0.18], [0.31, 0.18]] as const) {
      const leg = new THREE.Mesh(this.own(new THREE.BoxGeometry(0.03, 0.45, 0.03)), deskMat);
      leg.position.set(lx, -0.24, lz);
      seat.add(leg);
    }
    const edge = new THREE.Mesh(this.own(new THREE.BoxGeometry(0.7, 0.012, 0.012)), this.mats.edge = this.own(new THREE.MeshStandardMaterial({ color: hex('accent2'), emissive: hex('accent2'), emissiveIntensity: 0 })) as unknown as THREE.Material & { opacity: number });
    edge.position.set(0, 0.0, 0.215);
    seat.add(edge);
    const chair = new THREE.Mesh(this.own(new THREE.BoxGeometry(0.36, 0.04, 0.34)), deskMat);
    chair.position.set(0, -0.2, 0.42);
    const back = new THREE.Mesh(this.own(new THREE.BoxGeometry(0.36, 0.34, 0.04)), deskMat);
    back.position.set(0, -0.04, 0.6);
    seat.add(chair, back);
    seat.position.set(1.25, 0.0, -0.35);
    seat.rotation.y = -0.35;
    this.root.add(seat);
    this.parts.seat = seat;
    // the links: glowing tubes that draw themselves from the pen to the tablet, the tablet to the seat
    const linkMat = this.own(new THREE.MeshStandardMaterial({ color: hex('accent'), emissive: hex('accent'), emissiveIntensity: 1.6, toneMapped: false }));
    const mk = (a: THREE.Vector3, b: THREE.Vector3, at: string) => {
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.22, 0.1));
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const geo = this.own(new THREE.TubeGeometry(curve, 80, 0.006, 8, false));
      const mesh = new THREE.Mesh(geo, linkMat);
      geo.setDrawRange(0, 0);
      this.root.add(mesh);
      this.links.push({ mesh, count: geo.index!.count, at });
    };
    mk(new THREE.Vector3(-0.85, 0.12, 0.2), new THREE.Vector3(-0.45, 0.1, -0.05), 'paired');
    mk(new THREE.Vector3(0.45, 0.1, -0.1), new THREE.Vector3(1.0, 0.06, -0.3), 'seat');
  }

  private buildBooklet() {
    const g = new THREE.Group();
    const pages = new THREE.Mesh(this.own(new THREE.BoxGeometry(1.0, 1.4, 0.06)), this.own(new THREE.MeshStandardMaterial({ color: 0xf2f3f8, roughness: 0.8 })));
    pages.position.z = -0.031;
    g.add(pages);
    this.screenCv = document.createElement('canvas');
    this.screenCv.width = 1000;
    this.screenCv.height = 1400;
    this.screenTex = this.own(new THREE.CanvasTexture(this.screenCv));
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screenTex.anisotropy = 8;
    const cover = new THREE.Mesh(this.own(new THREE.PlaneGeometry(1.0, 1.4)), this.own(new THREE.MeshStandardMaterial({ map: this.screenTex, roughness: 0.75 })));
    cover.position.z = 0.0005;
    g.add(cover);
    g.rotation.set(-0.95, 0, 0.18);
    g.position.set(-0.55, -0.05, 0);
    this.root.add(g);
    this.parts.booklet = g;
    const desk = new THREE.Mesh(this.own(new THREE.PlaneGeometry(10, 8)), this.own(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#151933'), roughness: 0.4, clearcoat: 0.4 })));
    desk.rotation.x = -0.95;
    desk.position.set(0, -0.08, -0.07);
    this.root.add(desk);
    this.drawCover(0);
  }

  /** The booklet's cover: a header with a name and a roll number, answers in blue ink; the name becomes "Booklet 12". */
  private drawCover(st: number) {
    const cv = this.screenCv!;
    const anon = Math.round(this.ap('booklet', 0.7) * 24), tick = Math.round(this.ap('person', 0.5, 0.5) * 12);
    const key = `${anon}|${tick}`;
    if (key === this.screenKey) return;
    this.screenKey = key;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#fbfbfe';
    g.fillRect(0, 0, 1000, 1400);
    g.fillStyle = '#c9d6ec';
    for (let i = 0; i < 18; i++) g.fillRect(70, 360 + i * 56, 860, 3);
    g.fillStyle = '#e9a8a8';
    g.fillRect(120, 300, 3, 1100);
    g.font = font(F.ui(700), 40);
    g.fillStyle = '#4d526b';
    g.fillText('ANSWER BOOKLET', 70, 90);
    g.font = font(F.ui(500), 34);
    g.fillText('Name', 70, 175);
    g.fillText('Roll no.', 70, 245);
    const a = anon / 24;
    // the name and roll number, fading to nothing as the number lands over them
    g.globalAlpha = 1 - a;
    g.fillStyle = '#272c44';
    g.beginPath();
    g.roundRect(240, 145, 470, 42, 8);
    g.roundRect(240, 215, 300, 42, 8);
    g.fill();
    g.globalAlpha = 1;
    if (a > 0) {
      g.save();
      g.translate(520, 200);
      g.rotate(-0.05);
      const s = 0.8 + 0.2 * a;
      g.scale(s, s);
      g.globalAlpha = a;
      g.fillStyle = '#1e027f';
      g.beginPath();
      g.roundRect(-300, -70, 600, 140, 22);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = font(F.ui(800), 84);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('Booklet 12', 0, 6);
      g.restore();
    }
    // the answers, in blue ink
    g.strokeStyle = '#1b3a9a';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (let r = 0; r < 7; r++) {
      g.beginPath();
      const y = 400 + r * 112;
      for (let x = 0; x < 700 - (r % 3) * 140; x += 9) {
        const yy = y - 12 * Math.sin(x * 0.09 + r) - (x % 27 < 9 ? 9 : 0);
        x ? g.lineTo(150 + x, yy) : g.moveTo(150 + x, yy);
      }
      g.stroke();
    }
    if (tick) {
      g.strokeStyle = '#c0392b';
      g.lineWidth = 12;
      g.beginPath();
      const k = tick / 12;
      g.moveTo(820, 470);
      g.lineTo(820 + 40 * Math.min(1, k * 2), 470 + 45 * Math.min(1, k * 2));
      if (k > 0.5) g.lineTo(860 + 90 * (k - 0.5) * 2, 515 - 120 * (k - 0.5) * 2);
      g.stroke();
    }
    this.screenTex!.needsUpdate = true;
  }

  // ------------------------------------------------------------------ per frame

  protected update(f: Frame) {
    this.st = f.lt;
    const st = this.st;
    // the studio's softboxes sweep slowly across the gloss
    this.stage.scene.environmentRotation.set(0.15, Math.PI + 0.5 * Math.sin(f.t * 0.13) + 0.25 * st / 6, 0);
    for (let i = 0; i < 26; i++) {
      const s = this.parts[`bokeh${i}`] as THREE.Sprite | undefined;
      if (!s) break;
      const home = s.userData.home as THREE.Vector3;
      s.position.set(home.x + 0.15 * Math.sin(f.t * 0.2 + s.userData.phase), home.y + 0.1 * Math.cos(f.t * 0.17 + s.userData.phase), home.z);
    }
    const kind = this.p<string>('kind', 'tablet');
    let focus: THREE.Vector3 | undefined;
    if (kind === 'tablet') focus = this.updateTablet(st);
    else if (kind === 'hall') focus = this.updateHall(st);
    else if (kind === 'chain') focus = this.updateChain(st);
    else focus = this.updateBooklet(st);
    this.placeCamera(f);
    this.drawFlat(kind, st);
    return focus;
  }

  private updateTablet(st: number) {
    const t = this.parts.tablet!;
    const pose = this.p<{ rx?: number; ry?: number; rz?: number }>('pose', {});
    const d = THREE.MathUtils.degToRad;
    t.rotation.set(d(pose.rx ?? -6), d(pose.ry ?? -14), d(pose.rz ?? 0));
    t.position.y = 0.012 * Math.sin(st * 0.8);
    this.drawScreen(st);
    // the camera's light
    const led = this.parts.led as THREE.Sprite;
    if (this.p('camLed', false)) {
      const cyc = this.since('three') >= 0 ? (this.since('three') * 5) % 15 : 99;
      const always = this.ap('stays', 0.5);
      const on = (cyc < 3 ? 1 : 0) * (1 - always) + always;
      (led.material as THREE.SpriteMaterial).opacity = 0.95 * on;
    }
    // a light sweep across the glass on entry
    const band = this.parts.band as THREE.Mesh;
    const k = clamp((st - 0.3) / 1.6);
    band.position.x = lerp(-1.6, 1.6, inOut(k));
    (band.material as THREE.MeshBasicMaterial).opacity = 0.16 * Math.sin(Math.PI * k);
    band.visible = k > 0 && k < 1;
    return t.localToWorld(new THREE.Vector3(0, 0, 0));
  }

  private updateHall(st: number) {
    const phones = this.p('phones', false);
    const listen = phones ? 0 : this.since('listen');
    this.rings.forEach((r) => {
      const m = r.material as THREE.MeshBasicMaterial;
      const gm = (r.userData.glow as THREE.Sprite).material as THREE.SpriteMaterial;
      if (listen < 0) { m.opacity = 0; gm.opacity = 0; return; }
      const ph = ((listen + r.userData.phase) % 2.2) / 2.2;
      const s = 0.06 + ph * 0.32;
      r.scale.set(s, s, s);
      m.opacity = 0.55 * (1 - ph) * clamp(listen / 0.6);
      gm.opacity = 0.45 * Math.pow(1 - ph, 2) * clamp(listen / 0.6);
    });
    const buds = this.parts.buds!, halo = this.parts.halo as THREE.Sprite;
    const ek = phones ? 1 : this.ap('earbuds', 0.4);
    buds.visible = ek > 0;
    buds.scale.setScalar(Math.max(0.001, ek));
    (halo.material as THREE.SpriteMaterial).opacity = phones ? 0 : 0.5 * this.ap('stay', 0.6) * (0.75 + 0.25 * Math.sin(st * 4));
    const phone = this.parts.phone!, ph = this.parts.phoneHalo as THREE.Sprite;
    const one = phones ? this.ap('phonenear', 0.35) : 0;
    phone.visible = one > 0;
    phone.scale.setScalar(Math.max(0.001, one * (1 + 0.25 * Math.sin(Math.PI * clamp(this.since('phonenear') / 0.35)))));
    (ph.material as THREE.SpriteMaterial).opacity = 0.75 * one * (0.75 + 0.25 * Math.sin(st * 5));
    for (let k = 0; k < 2; k++) {
      const p = this.parts[`inv${k}`]!;
      const ik = phones ? this.ap('invigilators', 0.5) : 0;
      p.visible = ik > 0;
      const t = this.since('invigilators') + k * 2.3;
      const lane = k ? 0.93 : -0.31;
      p.position.set(-2 + ((t * 0.28 + k * 0.5) % 1) * 4, 0.0, lane);
    }
    for (const [o, m] of this.mirrorPairs) {
      m.visible = o.visible;
      m.position.copy(o.position);
      m.scale.copy(o.scale);
    }
    if (phones) return (phone.visible ? phone.position.clone() : new THREE.Vector3(0, 0, 0));
    return buds.visible ? buds.position.clone() : new THREE.Vector3(0, 0, 0);
  }

  private updateChain(st: number) {
    this.drawScreen(st);
    const pen = this.parts.pen!, h0 = this.parts.half0!, h1 = this.parts.half1!;
    const crack = this.ap('accidentally', 0.35);
    const away = inOut((this.since('wanders') - 0.1) / 1.3);
    const jig = crack > 0 && crack < 1 ? 0.02 * Math.sin(st * 70) * (1 - crack) : 0;
    h0.position.set(-0.02 * crack, jig, 0);
    h0.rotation.z = 0.12 * crack;
    h1.position.set(0.02 * crack, -jig, 0);
    h1.rotation.z = -0.12 * crack;
    pen.position.set(-1.25 - 0.2 * away, 0.05 - 1.4 * away + 0.015 * Math.sin(st * 1.3), 0.25 + 0.5 * away);
    pen.visible = this.ap('every', 0.4) > 0 && away < 0.999;
    pen.scale.setScalar(Math.max(0.001, this.ap('every', 0.5)));
    for (const l of this.links) {
      const k = this.ap(l.at, 0.8);
      l.mesh.geometry.setDrawRange(0, Math.floor(l.count * k / 3) * 3);
    }
    const tab = this.parts.tablet!;
    tab.scale.setScalar(Math.max(0.001, this.ap('every', 0.5, 0.15)));
    const seat = this.parts.seat!;
    seat.scale.setScalar(Math.max(0.001, this.ap('seat', 0.5)));
    const edge = this.mats.edge as unknown as THREE.MeshStandardMaterial;
    edge.emissiveIntensity = 3 * this.ap('exactly', 0.5);
    const ex = this.ap('exactly', 0.8);
    return new THREE.Vector3(lerp(-0.4, 1.1, ex), 0.05, lerp(0.05, -0.3, ex));
  }

  private updateBooklet(st: number) {
    this.drawCover(st);
    const b = this.parts.booklet!;
    b.rotation.z = 0.18 + 0.03 * Math.sin(st * 0.4);
    return b.localToWorld(new THREE.Vector3(0, 0.2, 0));
  }

  // ------------------------------------------------------------------ the flat layer: labels on 3D points

  private toScreen(p: THREE.Vector3): XY {
    const v = p.clone().project(this.stage.camera);
    return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
  }

  private pill(c: CanvasRenderingContext2D, text: string, x: number, y: number, a: number, o: { size?: number; accent?: boolean; strike?: number; italic?: boolean } = {}) {
    if (a <= 0) return;
    const u = this.u, size = (o.size ?? 34) * u, h = size * 1.9;
    c.save();
    c.font = (o.italic ? 'italic ' : '') + font(F.ui(700), size);
    const tw = c.measureText(text).width, w = tw + size * 1.5;
    const s = 0.9 + 0.1 * a;
    c.globalAlpha = a;
    c.translate(x, y + (1 - a) * 10 * u);
    c.scale(s, s);
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 30 * u;
    c.shadowOffsetY = 10 * u;
    c.fillStyle = o.accent ? rgba('accent', 1) : 'rgba(22,26,46,0.82)';
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, h / 2);
    c.fill();
    c.shadowColor = 'transparent';
    if (!o.accent) {
      c.strokeStyle = 'rgba(175,188,255,0.28)';
      c.lineWidth = 1.5 * u;
      c.stroke();
    }
    c.fillStyle = o.accent ? rgba('bg', 1) : rgba('fg', 1);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 0, 1 * u);
    if (o.strike !== undefined && o.strike > 0) {
      c.strokeStyle = rgba('accent2', 1);
      c.lineWidth = 5 * u;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-tw / 2 - 8 * u, 0);
      c.lineTo(-tw / 2 - 8 * u + (tw + 16 * u) * outC(o.strike), 0);
      c.stroke();
    }
    c.restore();
  }

  private drawFlat(kind: string, st: number) {
    const c = this.flatLayer().ctx;
    const shown = (from?: number, to?: number) => (from === undefined ? 0 : clamp((st - from) / 0.35) * (to === undefined ? 1 : clamp((to - st) / 0.3)));
    if (kind === 'tablet') {
      const t = this.parts.tablet!;
      const onScreen = (x: number, y: number) => t.localToWorld(new THREE.Vector3((x / SHOT_W - 0.5) * TW, (0.5 - y / SHOT_H) * TH, 0.01));
      for (const l of this.p<{ at: XY; text: string; from?: number; to?: number }[]>('labels', [])) {
        const a = shown(l.from, l.to);
        if (a <= 0) continue;
        const [x, y] = this.toScreen(onScreen(l.at[0], l.at[1]));
        this.pill(c, l.text, x, y, a, { size: 36 });
      }
      for (const ch of this.p<{ text: string; at: XY; from?: number; strike?: number; accent?: boolean }[]>('chips', [])) {
        const a = shown(ch.from);
        this.pill(c, ch.text, ch.at[0] * W, ch.at[1] * H, a, { size: 38, accent: ch.accent, strike: ch.strike === undefined ? 0 : clamp((st - ch.strike) / 0.3) });
      }
    } else if (kind === 'chain') {
      const pt = (o: THREE.Object3D, dx = 0, dy = 0) => this.toScreen(o.localToWorld(new THREE.Vector3(dx, dy, 0)));
      const [px, py] = this.toScreen(new THREE.Vector3(-0.65, -0.05, 0.1));
      this.pill(c, 'paired', px, py + 44 * this.u, this.ap('paired', 0.5, 0.4), { size: 34 });
      const [sx, sy] = this.toScreen(new THREE.Vector3(0.72, -0.1, -0.2));
      this.pill(c, 'signed in', sx, sy + 44 * this.u, this.ap('seat', 0.5, 0.4), { size: 34 });
      const [qx, qy] = pt(this.parts.pen!, 0, 0.18);
      this.pill(c, '“accidentally”', qx, qy - 40 * this.u, this.ap('accidentally', 0.4) * (1 - this.ap('wanders', 0.3)), { size: 36, italic: true });
      const [ex, ey] = pt(this.parts.seat!, 0, 0.32);
      this.pill(c, 'Seat C-14', ex, ey, this.ap('seat', 0.5, 0.3), { size: 36, accent: true });
    } else if (kind === 'hall') {
      if (!this.p('phones', false) && this.ap('earbuds', 0.4) > 0) {
        const [x, y] = this.toScreen((this.parts.buds as THREE.Object3D).position.clone().add(new THREE.Vector3(0, 0.25, 0)));
        this.pill(c, 'C4', x, y, this.ap('stay', 0.5), { size: 36, accent: true });
      }
    }
    void glow;
  }
}
