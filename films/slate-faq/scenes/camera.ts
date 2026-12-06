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
  let state: KF = kf[0]!;
  let freeAt = from;
  for (const r of rings) {
    const rf = r.from ?? from;
    const w = r.w ?? (r.r ?? 60) * 2;
    const zoom = clamp((SHOT_W * 0.42) / Math.max(w, 1), 1.6, 2.2);
    const tin = Math.max(freeAt, rf - 0.7);
    const tout = Math.max(rf + 1.5, Math.min(r.to ?? to - 0.6, to - 0.6));
    kf.push({ ...state, t: tin });
    state = { t: tin + 0.7, at: r.at, zoom };
    kf.push(state);
    kf.push({ ...state, t: tout });
    state = { t: tout, at: r.at, zoom };
    freeAt = tout;
    kf.push({ t: tout + 0.6, at: MID, zoom: 1 });
    state = kf.at(-1)!;
  }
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
