import { describe, expect, it } from 'vitest';
import {
  appendPoint,
  clampZoom,
  cleanTransition,
  normalizeRect,
  rectToPixels,
  redactionBlockSize,
  tooltipPlacement,
  zoomViewport,
} from '../src/core/geometry';

describe('normalizeRect', () => {
  it('handles drags in any direction and clamps to the image', () => {
    expect(normalizeRect({ x: 0.5, y: 0.6 }, { x: 0.2, y: 0.1 })).toEqual({
      x: 0.2,
      y: 0.1,
      w: 0.3,
      h: 0.5,
    });
    expect(normalizeRect({ x: -1, y: 0.5 }, { x: 2, y: 0.5 })).toEqual({
      x: 0,
      y: 0.5,
      w: 1,
      h: 0,
    });
  });
});

describe('rectToPixels', () => {
  it('rounds outward so a redaction never leaves an edge uncovered', () => {
    expect(rectToPixels({ x: 0.101, y: 0.2, w: 0.3, h: 0.1 }, 1000, 500)).toEqual({
      x: 101,
      y: 100,
      w: 300,
      h: 50,
    });
    expect(rectToPixels({ x: 0.0005, y: 0, w: 0.0001, h: 1 }, 1000, 500)).toEqual({
      x: 0,
      y: 0,
      w: 1,
      h: 500,
    });
  });

  it('never exceeds the image', () => {
    const r = rectToPixels({ x: 0.9, y: 0.9, w: 0.5, h: 0.5 }, 100, 100);
    expect(r.x + r.w).toBe(100);
    expect(r.y + r.h).toBe(100);
  });
});

describe('redactionBlockSize', () => {
  it('uses big blocks so text is unreadable', () => {
    expect(redactionBlockSize(10)).toBe(12);
    expect(redactionBlockSize(60)).toBe(30);
  });
});

describe('tooltipPlacement', () => {
  it('goes below unless the hotspot is low', () => {
    expect(tooltipPlacement({ x: 0.5, y: 0.2 })).toBe('below');
    expect(tooltipPlacement({ x: 0.5, y: 0.8 })).toBe('above');
    expect(tooltipPlacement(null)).toBe('center');
  });
});

describe('clampZoom', () => {
  it('keeps zoom between 1x and 3x', () => {
    expect(clampZoom(0.2)).toBe(1);
    expect(clampZoom(5)).toBe(3);
    expect(clampZoom(Number.NaN)).toBe(1);
    expect(clampZoom(1.5)).toBe(1.5);
  });
});

describe('zoomViewport', () => {
  it('shows the whole image at 1x', () => {
    expect(zoomViewport({ x: 0.3, y: 0.7 }, 1)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it('keeps the hotspot at the same relative spot and stays inside the image', () => {
    const v = zoomViewport({ x: 0.8, y: 0.2 }, 2);
    expect(v).toEqual({ x: 0.4, y: 0.1, w: 0.5, h: 0.5 });
    expect(v.x + v.w).toBeLessThanOrEqual(1);
    expect((0.8 - v.x) / v.w).toBeCloseTo(0.8);
  });

  it('zooms on the center when there is no hotspot', () => {
    expect(zoomViewport(null, 2)).toEqual({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
  });
});

describe('appendPoint', () => {
  it('skips points too close to the last one and clamps', () => {
    let pts = appendPoint([], { x: 0.1, y: 0.1 });
    pts = appendPoint(pts, { x: 0.1005, y: 0.1 });
    expect(pts).toHaveLength(1);
    pts = appendPoint(pts, { x: 1.4, y: 0.2 });
    expect(pts).toEqual([
      { x: 0.1, y: 0.1 },
      { x: 1, y: 0.2 },
    ]);
  });
});

describe('cleanTransition', () => {
  it('defaults to a short fade and clamps the length', () => {
    expect(cleanTransition(undefined)).toEqual({ type: 'fade', ms: 350 });
    expect(cleanTransition({ type: 'zoom', ms: 99999 })).toEqual({ type: 'zoom', ms: 2000 });
    expect(cleanTransition({ type: 'spin', ms: -5 })).toEqual({ type: 'fade', ms: 0 });
  });
});
