import { clamp01, clampZoom } from './geometry';
import type { Capture, Demo, Rect, Step } from './types';

export const DEFAULT_ACCENT = '#6d5efc';

const newId = () => crypto.randomUUID();

export function createDemo(title = 'Untitled demo', now = Date.now()): Demo {
  return { id: newId(), title, accent: DEFAULT_ACCENT, createdAt: now, updatedAt: now, steps: [] };
}

/** Collapses whitespace and shortens a clicked element's label for use in a tooltip. */
export function cleanLabel(text: string | null | undefined, max = 40): string {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export function defaultTooltip(label: string): string {
  const l = cleanLabel(label);
  return l ? `Click “${l}”` : 'Click here';
}

export function stepFromCapture(c: Capture, now = Date.now()): Step {
  const vw = c.viewportWidth || 1;
  const vh = c.viewportHeight || 1;
  const t = c.targetRect;
  return {
    id: newId(),
    image: c.image,
    width: c.width,
    height: c.height,
    click: { x: clamp01(c.clientX / vw), y: clamp01(c.clientY / vh) },
    target: t
      ? {
          x: clamp01(t.left / vw),
          y: clamp01(t.top / vh),
          w: clamp01(t.width / vw),
          h: clamp01(t.height / vh),
        }
      : null,
    tooltip: c.tooltip || defaultTooltip(c.label),
    zoom: 1,
    blurs: [],
    url: c.url,
    pageTitle: c.pageTitle,
    createdAt: now,
    targetKey: c.targetKey,
    suggestedBlurs: (c.pii ?? []).map((p) => ({
      x: clamp01(p.left / vw),
      y: clamp01(p.top / vh),
      w: clamp01(p.width / vw),
      h: clamp01(p.height / vh),
    })),
  };
}

/** Returns a copy of `steps` with the item at `from` moved to index `to`. */
export function moveStep<T>(steps: readonly T[], from: number, to: number): T[] {
  const out = steps.slice();
  if (from < 0 || from >= out.length || to < 0 || to >= out.length || from === to) return out;
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

export const removeStep = (steps: readonly Step[], id: string) => steps.filter((s) => s.id !== id);

export function updateStep(steps: readonly Step[], id: string, patch: Partial<Step>): Step[] {
  return steps.map((s) =>
    s.id === id ? { ...s, ...patch, zoom: clampZoom(patch.zoom ?? s.zoom) } : s,
  );
}

/** Ignores accidental tiny drags so a stray click does not create a blur. */
export function isUsableRect(r: Rect, min = 0.005) {
  return r.w >= min && r.h >= min;
}

/**
 * A cached screenshot can be used for a click only if it was taken after the page last scrolled
 * or resized; otherwise the hotspot would land on the wrong spot.
 */
export const isFrameFresh = (frameTakenAt: number, layoutChangedAt: number) =>
  frameTakenAt >= layoutChangedAt;

/** Adds the offset of an iframe (its box in the parent's viewport) to a click inside it. */
export function offsetIntoParent<
  T extends { clientX: number; clientY: number; targetRect: Capture['targetRect'] },
>(click: T, frame: { left: number; top: number }): T {
  const t = click.targetRect;
  return {
    ...click,
    clientX: click.clientX + frame.left,
    clientY: click.clientY + frame.top,
    targetRect: t ? { ...t, left: t.left + frame.left, top: t.top + frame.top } : null,
  };
}

/**
 * A click that adds nothing: the same element clicked again on the same page, or a screenshot
 * identical to the previous step's. Such clicks are merged into the previous step.
 */
export function isRepeatClick(
  prev: Step | undefined,
  next: Pick<Capture, 'image' | 'url' | 'targetKey'>,
) {
  if (!prev) return false;
  if (prev.image === next.image) return true;
  return !!next.targetKey && prev.targetKey === next.targetKey && prev.url === next.url;
}

/** Inserts a copy of the step right after it, with its own id. Returns the new list and copy index. */
export function duplicateStep(
  steps: readonly Step[],
  id: string,
): { steps: Step[]; index: number } {
  const i = steps.findIndex((s) => s.id === id);
  if (i < 0) return { steps: steps.slice(), index: -1 };
  const copy: Step = structuredClone({ ...steps[i], id: newId(), createdAt: Date.now() });
  return { steps: [...steps.slice(0, i + 1), copy, ...steps.slice(i + 1)], index: i + 1 };
}
