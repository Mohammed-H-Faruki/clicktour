import { clamp, cleanTransition } from './geometry';
import type { Transition } from './types';

export interface VideoTiming {
  /** Seconds each slide stays on screen when it has no timer of its own (or perStep is off). */
  defaultSeconds: number;
  /** Use each step's own `seconds` when set. */
  perStep: boolean;
}

export interface Segment {
  index: number;
  startMs: number;
  endMs: number;
  transition: { type: Transition['type']; ms: number };
}

export const clampSeconds = (s: number) => clamp(Number.isFinite(s) ? s : 3, 0.5, 60);

/** When each slide starts and ends in the video. */
export function videoTimeline(
  steps: readonly { seconds?: number; transition?: Transition }[],
  timing: VideoTiming,
): { segments: Segment[]; totalMs: number } {
  let t = 0;
  const segments = steps.map((s, index) => {
    const own = timing.perStep && typeof s.seconds === 'number' ? s.seconds : timing.defaultSeconds;
    const ms = Math.round(clampSeconds(own) * 1000);
    const tr = cleanTransition(s.transition);
    const seg = {
      index,
      startMs: t,
      endMs: t + ms,
      transition: { ...tr, ms: Math.min(tr.ms, ms) },
    };
    t += ms;
    return seg;
  });
  return { segments, totalMs: t };
}

/** Which slide shows at `ms`, and how far its entrance transition is (0 = just started, 1 = done). */
export function frameAt(
  segments: readonly Segment[],
  ms: number,
): { index: number; progress: number } {
  if (!segments.length) return { index: -1, progress: 1 };
  const seg = segments.find((s) => ms < s.endMs) ?? segments[segments.length - 1];
  const tr = seg.transition;
  const into = ms - seg.startMs;
  const progress =
    seg.index === 0 || tr.type === 'none' || tr.ms === 0 ? 1 : clamp(into / tr.ms, 0, 1);
  return { index: seg.index, progress };
}

/** Ease-out cubic, matching the player's CSS feel. */
export const easeOut = (p: number) => 1 - (1 - p) ** 3;
