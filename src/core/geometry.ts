import type { Point, Rect } from './types';

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const clamp01 = (n: number) => clamp(n, 0, 1);

/** Normalizes a rectangle drawn in any direction and keeps it inside the image. */
export function normalizeRect(a: Point, b: Point): Rect {
  const x1 = clamp01(Math.min(a.x, b.x));
  const y1 = clamp01(Math.min(a.y, b.y));
  const x2 = clamp01(Math.max(a.x, b.x));
  const y2 = clamp01(Math.max(a.y, b.y));
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

/** Converts a fractional rect to whole pixels that cover it completely. */
// Epsilon keeps float noise like 150.00000000000003 from adding a pixel.
const ceil = (n: number) => Math.ceil(n - 1e-9);
const floor = (n: number) => Math.floor(n + 1e-9);

export function rectToPixels(r: Rect, width: number, height: number) {
  const x = floor(r.x * width);
  const y = floor(r.y * height);
  return {
    x,
    y,
    w: Math.min(width, ceil((r.x + r.w) * width)) - x,
    h: Math.min(height, ceil((r.y + r.h) * height)) - y,
  };
}

/**
 * Pixel block size used to redact a region. Blocks at least half the region's height
 * (and never under 12px) leave no readable text, unlike a light blur.
 */
export function redactionBlockSize(regionHeightPx: number) {
  return Math.max(12, Math.round(regionHeightPx / 2));
}

export type Placement = 'above' | 'below' | 'center';

/** Where the tooltip sits relative to the hotspot: below unless the hotspot is low on screen. */
export function tooltipPlacement(click: Point | null): Placement {
  if (!click) return 'center';
  return click.y > 0.6 ? 'above' : 'below';
}

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 3;
export const clampZoom = (z: number) => clamp(Number.isFinite(z) ? z : 1, ZOOM_MIN, ZOOM_MAX);

/** The part of the screenshot (as a fractional rect) still visible when zoomed around `click`. */
export function zoomViewport(click: Point | null, zoom: number): Rect {
  const z = clampZoom(zoom);
  const o = click ?? { x: 0.5, y: 0.5 };
  return { x: o.x * (1 - 1 / z), y: o.y * (1 - 1 / z), w: 1 / z, h: 1 / z };
}

/** Adds a freehand point unless it is too close to the last one (keeps strokes small). */
export function appendPoint(points: Point[], p: Point, minDistance = 0.002): Point[] {
  const last = points.at(-1);
  if (last && Math.hypot(p.x - last.x, p.y - last.y) < minDistance) return points;
  return [...points, { x: clamp01(p.x), y: clamp01(p.y) }];
}

export const DOT_SIZE = 30;
export const clampDot = (n: unknown) =>
  typeof n === 'number' && Number.isFinite(n) ? clamp(Math.round(n), 12, 72) : DOT_SIZE;

export const DEFAULT_TRANSITION = { type: 'fade', ms: 350 } as const;
const TRANSITION_TYPES = ['none', 'fade', 'slide', 'zoom'];

/** A valid transition from anything (old projects have none). Length is 0–2000 ms. */
export function cleanTransition(t: unknown): {
  type: 'none' | 'fade' | 'slide' | 'zoom';
  ms: number;
} {
  const v = (typeof t === 'object' && t !== null ? t : {}) as Record<string, unknown>;
  const type = TRANSITION_TYPES.includes(v.type as string)
    ? (v.type as 'fade')
    : DEFAULT_TRANSITION.type;
  const ms =
    typeof v.ms === 'number' && Number.isFinite(v.ms)
      ? clamp(Math.round(v.ms), 0, 2000)
      : DEFAULT_TRANSITION.ms;
  return { type, ms };
}
