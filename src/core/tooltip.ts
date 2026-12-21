// Where a step's tooltip goes. Shared by the player, the editor preview and the video renderer.
import { clamp } from './geometry';
import type { Point, Rect } from './types';

export type TipPos = 'auto' | 'above' | 'below' | 'left' | 'right' | 'custom';
export type Placement = 'above' | 'below' | 'left' | 'right' | 'center' | 'custom';

/** Rough tooltip size as a fraction of the screenshot, used only to judge whether a side has room. */
const NEED_W = 0.27;
const NEED_H = 0.16;

/**
 * Auto placement: never over the clicked element. Prefers beside it (left or right, whichever has
 * more room) so the content above and below stays visible, then below or above.
 */
export function autoPlacement(click: Point | null, target: Rect | null): Placement {
  if (!click) return 'center';
  const t = target ?? { x: click.x, y: click.y, w: 0, h: 0 };
  const left = t.x;
  const right = 1 - (t.x + t.w);
  const above = t.y;
  const below = 1 - (t.y + t.h);
  const side = right >= left ? 'right' : 'left';
  if (Math.max(left, right) >= NEED_W) return side;
  if (below >= NEED_H) return 'below';
  if (above >= NEED_H) return 'above';
  // Nothing fits cleanly: use whichever side has the most room relative to what it needs.
  const scores: [Placement, number][] = [
    [side, Math.max(left, right) / NEED_W],
    ['below', below / NEED_H],
    ['above', above / NEED_H],
  ];
  return scores.sort((a, b) => b[1] - a[1])[0][0];
}

export interface TipStep {
  click: Point | null;
  target?: Rect | null;
  tipPos?: TipPos;
  tipAt?: Point;
}

export function placementFor(s: TipStep): Placement {
  if (s.tipPos === 'custom' && s.tipAt) return 'custom';
  if (!s.click) return 'center';
  if (s.tipPos && s.tipPos !== 'auto' && s.tipPos !== 'custom') return s.tipPos;
  return autoPlacement(s.click, s.target ?? null);
}

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * CSS for the tooltip box inside a positioned stage. Each box is anchored at a point and shifted by
 * the same fraction of its own size, which keeps it inside the stage near the edges.
 */
export function tipStyle(s: TipStep, placement = placementFor(s)) {
  const c = s.click ?? { x: 0.5, y: 0.5 };
  const style: Record<string, string> = { left: '', top: '', right: '', bottom: '', transform: '' };
  let arrow = '50%';
  if (placement === 'custom' && s.tipAt) {
    const a = { x: clamp(s.tipAt.x, 0, 1), y: clamp(s.tipAt.y, 0, 1) };
    style.left = pct(a.x);
    style.top = pct(a.y);
    style.transform = `translate(${pct(-a.x)}, ${pct(-a.y)})`;
  } else if (placement === 'below' || placement === 'above') {
    style.left = pct(c.x);
    style.transform = `translateX(${pct(-c.x)})`;
    if (placement === 'below') style.top = pct(c.y);
    else style.bottom = pct(1 - c.y);
    arrow = pct(c.x);
  } else if (placement === 'left' || placement === 'right') {
    style.top = pct(c.y);
    style.transform = `translateY(${pct(-c.y)})`;
    if (placement === 'right') style.left = pct(c.x);
    else style.right = pct(1 - c.x);
    arrow = pct(c.y);
  } else {
    style.left = '50%';
    style.bottom = '16px';
    style.transform = 'translateX(-50%)';
  }
  return { placement, style, arrow };
}

export const TIP_OPACITY_MIN = 0.35;
export const clampOpacity = (n: unknown) =>
  typeof n === 'number' && Number.isFinite(n) ? clamp(n, TIP_OPACITY_MIN, 1) : 1;
