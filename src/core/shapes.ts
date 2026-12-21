// Finding and moving drawings and blur areas on a step (all coordinates are fractions).
import { clamp } from './geometry';
import type { Annotation, Point, Rect } from './types';

export type Hit = { kind: 'annotation' | 'blur'; index: number };

/** Rough box around a text label: average glyph ≈ 0.58em wide. `aspect` = width / height. */
function textBox(a: Extract<Annotation, { kind: 'text' }>, aspect: number): Rect {
  return { x: a.x, y: a.y, w: ((a.text.length || 1) * a.size * 0.58) / aspect, h: a.size * 1.2 };
}

export function bounds(a: Annotation, aspect: number): Rect {
  if (a.kind === 'text') return textBox(a, aspect);
  if (a.kind === 'pen') {
    const xs = a.points.map((p) => p.x);
    const ys = a.points.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  return { x: a.x, y: a.y, w: a.w, h: a.h };
}

const inside = (r: Rect, p: Point, pad: number) =>
  p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

/** The topmost item under `p`: drawings sit above blurs, later items above earlier ones. */
export function hitTest(
  annotations: readonly Annotation[],
  blurs: readonly Rect[],
  p: Point,
  aspect: number,
  pad = 0.008,
): Hit | null {
  for (let i = annotations.length - 1; i >= 0; i--) {
    if (inside(bounds(annotations[i], aspect), p, pad)) return { kind: 'annotation', index: i };
  }
  for (let i = blurs.length - 1; i >= 0; i--) {
    if (inside(blurs[i], p, 0)) return { kind: 'blur', index: i };
  }
  return null;
}

/** Moves a box by (dx, dy), keeping it fully inside the image. */
export function moveRect<T extends Rect>(r: T, dx: number, dy: number): T {
  return { ...r, x: clamp(r.x + dx, 0, 1 - r.w), y: clamp(r.y + dy, 0, 1 - r.h) };
}

/** Moves any drawing by (dx, dy), keeping it inside the image. */
export function moveAnnotation(a: Annotation, dx: number, dy: number, aspect: number): Annotation {
  const b = bounds(a, aspect);
  const mx = clamp(dx, -b.x, 1 - b.x - Math.min(b.w, 1));
  const my = clamp(dy, -b.y, 1 - b.y - Math.min(b.h, 1));
  if (a.kind === 'pen')
    return { ...a, points: a.points.map((p) => ({ x: p.x + mx, y: p.y + my })) };
  return { ...a, x: a.x + mx, y: a.y + my };
}
