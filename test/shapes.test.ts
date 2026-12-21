import { describe, expect, it } from 'vitest';
import { bounds, hitTest, moveAnnotation, moveRect } from '../src/core/shapes';
import type { Annotation } from '../src/core/types';

const box: Annotation = { kind: 'rect', x: 0.1, y: 0.1, w: 0.2, h: 0.2, color: '#f00' };
const circle: Annotation = { kind: 'ellipse', x: 0.2, y: 0.2, w: 0.2, h: 0.2, color: '#f00' };
const label: Annotation = {
  kind: 'text',
  x: 0.6,
  y: 0.6,
  text: 'Hello',
  color: '#000',
  size: 0.04,
};
const pen: Annotation = {
  kind: 'pen',
  points: [
    { x: 0.7, y: 0.1 },
    { x: 0.8, y: 0.2 },
  ],
  color: '#00f',
};
const blur = { x: 0.5, y: 0.8, w: 0.1, h: 0.1 };
const ASPECT = 16 / 9;

describe('hitTest', () => {
  it('finds the topmost drawing under the pointer', () => {
    expect(hitTest([box, circle], [], { x: 0.25, y: 0.25 }, ASPECT)).toEqual({
      kind: 'annotation',
      index: 1,
    });
    expect(hitTest([box, circle], [], { x: 0.12, y: 0.12 }, ASPECT)).toEqual({
      kind: 'annotation',
      index: 0,
    });
  });

  it('finds text, freehand strokes and blurs, and misses empty space', () => {
    expect(hitTest([label], [], { x: 0.62, y: 0.62 }, ASPECT)?.index).toBe(0);
    expect(hitTest([pen], [], { x: 0.75, y: 0.15 }, ASPECT)?.index).toBe(0);
    expect(hitTest([], [blur], { x: 0.55, y: 0.85 }, ASPECT)).toEqual({ kind: 'blur', index: 0 });
    expect(hitTest([box], [blur], { x: 0.95, y: 0.5 }, ASPECT)).toBeNull();
  });

  it('puts drawings above blurs', () => {
    const over: Annotation = { ...box, x: 0.5, y: 0.8 };
    expect(hitTest([over], [blur], { x: 0.55, y: 0.85 }, ASPECT)?.kind).toBe('annotation');
  });
});

describe('moving', () => {
  it('moves boxes and keeps them inside the image', () => {
    const m = moveRect(blur, 0.1, -0.2);
    expect(m.x).toBeCloseTo(0.6);
    expect(m.y).toBeCloseTo(0.6);
    expect(moveRect(blur, 5, 5)).toEqual({ x: 0.9, y: 0.9, w: 0.1, h: 0.1 });
    expect(moveRect(blur, -5, -5)).toMatchObject({ x: 0, y: 0 });
  });

  it('moves every kind of drawing', () => {
    expect(moveAnnotation(box, 0.1, 0.1, ASPECT)).toMatchObject({ x: 0.2, y: 0.2 });
    expect(moveAnnotation(label, -0.1, 0, ASPECT)).toMatchObject({ x: 0.5, y: 0.6, text: 'Hello' });
    const moved = moveAnnotation(pen, 0.1, 0.1, ASPECT);
    expect(moved.kind === 'pen' && moved.points[0].x).toBeCloseTo(0.8);
    expect(moved.kind === 'pen' && moved.points[1].y).toBeCloseTo(0.3);
  });

  it('stops drawings at the edges', () => {
    const b = bounds(moveAnnotation(circle, 9, 9, ASPECT), ASPECT);
    expect(b.x + b.w).toBeCloseTo(1);
    expect(b.y + b.h).toBeCloseTo(1);
    expect(moveAnnotation(pen, -9, 0, ASPECT).kind === 'pen').toBe(true);
    const p = moveAnnotation(pen, -9, 0, ASPECT);
    expect(p.kind === 'pen' && p.points[0].x).toBe(0);
  });
});
