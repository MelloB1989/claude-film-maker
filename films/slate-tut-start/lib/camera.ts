// The camera of a tablet scene as a pure function of scene time: which control the voice names, and where the view is
// (focus point in screen px, zoom 1 = the whole screen / tablet in frame). Used by the flat 2D look and by the camera
// path exported for the 3D render. Rings are {at, w, h, r, from, to} in screen px (2560 x 1600), times in scene seconds.
export type XY = [number, number];
export interface RingIn { at: XY; w?: number; h?: number; cw?: number; ch?: number; r?: number; from?: number; to?: number; src?: string }
export interface Ring extends RingIn { from: number; end: number }
export interface Cam { cx: number; cy: number; z: number }

export const SHOT_W = 2560, SHOT_H = 1600;
export const WHOLE: Cam = { cx: SHOT_W / 2, cy: SHOT_H / 2, z: 1 };
const MOVE = 0.7, BACK = 0.6, LEAD = 0.3, HOLD = 1.5;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const boxOf = (r: RingIn) => ({ w: r.w ?? 2 * (r.r ?? 80), h: r.h ?? 2 * (r.r ?? 80) });

function bbox(g: RingIn[]) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const r of g) {
    const { w, h } = boxOf(r);
    x0 = Math.min(x0, r.at[0] - w / 2); x1 = Math.max(x1, r.at[0] + w / 2);
    y0 = Math.min(y0, r.at[1] - h / 2); y1 = Math.max(y1, r.at[1] + h / 2);
  }
  return { x0, y0, x1, y1 };
}
const fits = (g: RingIn[]) => {
  const b = bbox(g);
  return b.x1 - b.x0 < (0.8 * SHOT_W) / 1.6 && b.y1 - b.y0 < (0.8 * SHOT_H) / 1.6;
};

export function planCamera(rawRings: RingIn[], dur: number) {
  const raw = rawRings.map((r) => ({ ...r, from: r.from ?? 0 })).sort((a, b) => a.from - b.from);
  // one highlight at a time: each runs to its `to`, at least HOLD s, and stops where the next begins
  const rings: Ring[] = raw.map((r, i) => {
    const next = raw[i + 1];
    // an explicit short window (the app's screen changes at its end) is kept as it is
    const want = r.to !== undefined && r.to - r.from < HOLD ? r.to : Math.max(r.to ?? dur, r.from + HOLD);
    return { ...r, end: Math.min(want, next ? next.from : dur, dur) };
  });
  const groups: Ring[][] = [];
  for (const r of rings) {
    const g = groups.at(-1);
    if (g && r.from - g.at(-1)!.from < 2.6 && fits([...g, r])) g.push(r);
    else groups.push([r]);
  }
  const focus = (g: Ring[]): Cam => {
    const b = bbox(g);
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, z: clamp((0.72 * SHOT_W) / Math.max(bw, bh * 1.6), 1.2, 2.2) };
  };
  const keys: { t: number; cam: Cam }[] = [{ t: 0, cam: WHOLE }];
  let cur = WHOLE, free = 0;
  for (const g of groups) {
    const f = focus(g);
    const ts = Math.max(g[0]!.from - LEAD, 0);
    if (cur !== WHOLE && ts > free + BACK + 0.05) {
      keys.push({ t: free, cam: cur }, { t: free + BACK, cam: WHOLE });
      cur = WHOLE;
    }
    const t0 = Math.max(ts, cur === WHOLE ? ts : free);
    keys.push({ t: t0, cam: cur }, { t: t0 + MOVE, cam: f });
    cur = f;
    free = Math.max(g.at(-1)!.end, t0 + MOVE);
  }
  if (cur !== WHOLE && free + BACK < dur) keys.push({ t: free, cam: cur }, { t: free + BACK, cam: WHOLE });
  keys.sort((a, b) => a.t - b.t);
  // STATIC: one fixed front-on framing, no zooms or push-ins anywhere (operator decision): the camera never moves; attention comes
  // from the highlight boxes alone. The push-in plan above is kept only as data (keys).
  const cam = (_st: number): Cam => WHOLE;
  const camPlanned = (st: number): Cam => {
    let a = keys[0]!, b = keys[0]!;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i]!.t <= st) { a = keys[i]!; b = keys[i + 1] ?? keys[i]!; } else break;
    }
    const k = b.t > a.t ? inOutCubic(clamp((st - a.t) / (b.t - a.t))) : 1;
    const z = a.cam.z + (b.cam.z - a.cam.z) * k;
    const hw = SHOT_W / (2 * z), hh = SHOT_H / (2 * z);
    return { z, cx: clamp(a.cam.cx + (b.cam.cx - a.cam.cx) * k, hw, SHOT_W - hw), cy: clamp(a.cam.cy + (b.cam.cy - a.cam.cy) * k, hh, SHOT_H - hh) };
  };
  void camPlanned;
  const ringAt = (st: number) => rings.find((r) => st >= r.from && st < r.end) ?? null;
  return { rings, keys, cam, ringAt };
}
