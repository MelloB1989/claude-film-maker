// The camera over one screenshot: wide, a zoom to each highlighted control as the voice names it, a hold, back out.
// Pure (no engine imports): the scene and the camera-path export both use it.
import { clamp, ease, lerp } from '../../../app/src/engine/util';

export type XY = [number, number];
export interface Ring { at: XY; w?: number; h?: number; r?: number; from?: number; to?: number; tap?: boolean }
export const SHOT_W = 2560, SHOT_H = 1600;

/** The rings of a visual, sorted, each ending where the next begins (one highlight at a time), times resolved. */
export function ringsOf(rings: Ring[] | undefined, from: number, to: number): (Ring & { from: number; to: number })[] {
  return [...(rings ?? [])].sort((a, b) => (a.from ?? 0) - (b.from ?? 0)).map((r, k, all) => ({ ...r, from: r.from ?? from, to: Math.min(r.to ?? to, all[k + 1]?.from ?? 1e9, to) }));
}

export interface KF { t: number; at: XY; zoom: number }
export const MID: XY = [SHOT_W / 2, SHOT_H / 2];

/** The camera over one screenshot: wide, a zoom to each highlighted control as the voice names it, a hold, back out. */
export function plan(rings: Ring[], from: number, to: number): KF[] {
  const kf: KF[] = [{ t: -1e9, at: MID, zoom: 1 }];
  let cur: KF = kf[0]!;
  rings.forEach((r, i) => {
    const rf = r.from ?? from;
    const w = r.w ?? (r.r ?? 60) * 2;
    const zoom = clamp((SHOT_W * 0.42) / Math.max(w, 1), 1.6, 2.2);
    // start moving 0.7 s before the voice names the control, so the push-in lands as it does
    const tin = Math.max(cur.t, rf - 0.7);
    kf.push({ ...cur, t: tin });
    const arrive: KF = { t: tin + 0.7, at: r.at, zoom };
    kf.push(arrive);
    // hold at least 1.5 s after the voice names it
    const tout = Math.max(arrive.t, rf + 1.5, Math.min(r.to ?? to, to) - 0.6);
    cur = { ...arrive, t: tout };
    kf.push(cur);
    // back to the whole screen, unless the next control is close: then pan straight to it
    const next = rings[i + 1];
    if (!next || (next.from ?? from) - 0.7 > tout + 0.6 + 0.3) {
      cur = { t: tout + 0.6, at: MID, zoom: 1 };
      kf.push(cur);
    }
  });
  return kf;
}

export function camAt(kf: KF[], t: number): { at: XY; zoom: number } {
  let a = kf[0]!;
  for (let i = 1; i < kf.length; i++) {
    const b = kf[i]!;
    if (t >= b.t) {
      a = b;
      continue;
    }
    const k = ease.inOutCubic(clamp((t - a.t) / (b.t - a.t)));
    return { at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k)], zoom: lerp(a.zoom, b.zoom, k) };
  }
  return { at: a.at, zoom: a.zoom };
}

/** The window of the screenshot the camera shows at `t`: centre clamped so the window stays inside the picture. */
export function focusAt(kf: KF[], t: number): { at: XY; zoom: number } {
  const c = camAt(kf, t);
  const vw = SHOT_W / c.zoom, vh = SHOT_H / c.zoom;
  return { at: [clamp(c.at[0], vw / 2, SHOT_W - vw / 2), clamp(c.at[1], vh / 2, SHOT_H - vh / 2)], zoom: c.zoom };
}
