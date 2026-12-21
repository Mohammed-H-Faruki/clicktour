import { describe, expect, it } from 'vitest';
import { easeOut, frameAt, videoTimeline } from '../src/core/video';

const steps = [
  { seconds: 1 },
  { seconds: 5, transition: { type: 'slide' as const, ms: 500 } },
  { transition: { type: 'none' as const, ms: 300 } },
];

describe('videoTimeline', () => {
  it('uses the same length for every slide by default', () => {
    const { segments, totalMs } = videoTimeline(steps, { defaultSeconds: 2, perStep: false });
    expect(segments.map((s) => [s.startMs, s.endMs])).toEqual([
      [0, 2000],
      [2000, 4000],
      [4000, 6000],
    ]);
    expect(totalMs).toBe(6000);
  });

  it("uses each step's own timer when asked, falling back to the default", () => {
    const { segments, totalMs } = videoTimeline(steps, { defaultSeconds: 2, perStep: true });
    expect(segments.map((s) => s.endMs - s.startMs)).toEqual([1000, 5000, 2000]);
    expect(totalMs).toBe(8000);
  });

  it('clamps silly lengths and never lets a transition outlast its slide', () => {
    const { segments } = videoTimeline(
      [{ seconds: 0.01, transition: { type: 'fade', ms: 2000 } }],
      {
        defaultSeconds: 3,
        perStep: true,
      },
    );
    expect(segments[0].endMs).toBe(500);
    expect(segments[0].transition.ms).toBe(500);
  });
});

describe('frameAt', () => {
  const { segments } = videoTimeline(steps, { defaultSeconds: 2, perStep: true });

  it('finds the slide and transition progress for a time', () => {
    expect(frameAt(segments, 0)).toEqual({ index: 0, progress: 1 });
    expect(frameAt(segments, 1000)).toEqual({ index: 1, progress: 0 });
    expect(frameAt(segments, 1250)).toEqual({ index: 1, progress: 0.5 });
    expect(frameAt(segments, 3000)).toEqual({ index: 1, progress: 1 });
    expect(frameAt(segments, 6100)).toEqual({ index: 2, progress: 1 });
  });

  it('holds the last slide past the end and handles an empty demo', () => {
    expect(frameAt(segments, 99999).index).toBe(2);
    expect(frameAt([], 0).index).toBe(-1);
  });
});

describe('easeOut', () => {
  it('starts at 0, ends at 1, and is ahead of linear in between', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
});
