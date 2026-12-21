// Editable project files (.clicktour.json): back up a demo or move it to another browser.
// Imports are untrusted input, so every field is checked before it is stored.
import { clamp, clamp01, clampDot, clampZoom, cleanTransition } from './geometry';
import { DEFAULT_ACCENT } from './model';
import { clampOpacity, type TipPos } from './tooltip';
import type { Annotation, Demo, Point, Rect, Step } from './types';

const TIP_POSITIONS: TipPos[] = ['auto', 'above', 'below', 'left', 'right', 'custom'];

export const PROJECT_FORMAT = 'clicktour-project';
export const PROJECT_VERSION = 1;

export function serializeProject(demo: Demo): string {
  return JSON.stringify({ format: PROJECT_FORMAT, version: PROJECT_VERSION, demo });
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const num = (v: unknown, name: string) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Invalid ${name}`);
  return v;
};
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

function point(v: unknown): Point | null {
  if (v === null || v === undefined) return null;
  if (!isObj(v)) throw new Error('Invalid hotspot');
  return { x: clamp01(num(v.x, 'hotspot')), y: clamp01(num(v.y, 'hotspot')) };
}

function rect(v: unknown): Rect {
  if (!isObj(v)) throw new Error('Invalid rectangle');
  return {
    x: clamp01(num(v.x, 'rectangle')),
    y: clamp01(num(v.y, 'rectangle')),
    w: clamp01(num(v.w, 'rectangle')),
    h: clamp01(num(v.h, 'rectangle')),
  };
}

const color = (v: unknown) =>
  typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : '#ef4444';

function annotation(v: unknown): Annotation {
  if (!isObj(v)) throw new Error('Invalid drawing');
  if (v.kind === 'rect' || v.kind === 'ellipse')
    return { kind: v.kind, ...rect(v), color: color(v.color) };
  if (v.kind === 'text') {
    const p = point(v) ?? { x: 0, y: 0 };
    return {
      kind: 'text',
      ...p,
      text: str(v.text, 200),
      color: color(v.color),
      size:
        typeof v.size === 'number' && Number.isFinite(v.size) ? clamp(v.size, 0.01, 0.2) : 0.035,
    };
  }
  if (v.kind === 'pen' && Array.isArray(v.points)) {
    return {
      kind: 'pen',
      points: v.points.slice(0, 5000).map((p) => point(p) ?? { x: 0, y: 0 }),
      color: color(v.color),
    };
  }
  throw new Error('Invalid drawing');
}

function step(v: unknown, i: number): Step {
  if (!isObj(v)) throw new Error(`Step ${i + 1} is not valid`);
  if (typeof v.image !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(v.image)) {
    throw new Error(`Step ${i + 1} has no valid screenshot`);
  }
  const width = num(v.width, 'width');
  const height = num(v.height, 'height');
  if (width <= 0 || height <= 0) throw new Error(`Step ${i + 1} has an invalid size`);
  return {
    id: crypto.randomUUID(),
    image: v.image,
    width,
    height,
    click: point(v.click),
    target: v.target ? rect(v.target) : null,
    tooltip: str(v.tooltip, 1000),
    zoom: clampZoom(typeof v.zoom === 'number' ? v.zoom : 1),
    blurs: Array.isArray(v.blurs) ? v.blurs.map(rect) : [],
    url: str(v.url, 2000),
    pageTitle: str(v.pageTitle, 300),
    createdAt: typeof v.createdAt === 'number' ? v.createdAt : 0,
    suggestedBlurs: Array.isArray(v.suggestedBlurs) ? v.suggestedBlurs.map(rect) : [],
    dotSize: clampDot(v.dotSize),
    hideDot: v.hideDot === true,
    transition: cleanTransition(v.transition),
    tipPos: TIP_POSITIONS.includes(v.tipPos as TipPos) ? (v.tipPos as TipPos) : 'auto',
    tipAt: v.tipAt ? (point(v.tipAt) ?? undefined) : undefined,
    tipOpacity: clampOpacity(v.tipOpacity),
    seconds:
      typeof v.seconds === 'number' && Number.isFinite(v.seconds)
        ? clamp(v.seconds, 0.5, 60)
        : undefined,
    annotations: Array.isArray(v.annotations) ? v.annotations.slice(0, 200).map(annotation) : [],
  };
}

/** Parses a project file into a new demo (fresh ids, so it never overwrites an existing one). */
export function parseProject(text: string, now = Date.now()): Demo {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This is not a Clicktour project file.');
  }
  if (!isObj(data) || data.format !== PROJECT_FORMAT || !isObj(data.demo)) {
    throw new Error('This is not a Clicktour project file.');
  }
  if (typeof data.version !== 'number' || data.version > PROJECT_VERSION) {
    throw new Error('This project was made with a newer Clicktour. Update the extension.');
  }
  const d = data.demo;
  if (!Array.isArray(d.steps)) throw new Error('The project has no steps.');
  const accent =
    typeof d.accent === 'string' && /^#[0-9a-f]{3,8}$/i.test(d.accent) ? d.accent : DEFAULT_ACCENT;
  return {
    id: crypto.randomUUID(),
    title: str(d.title, 200) || 'Imported demo',
    accent,
    createdAt: now,
    updatedAt: now,
    steps: d.steps.map(step),
  };
}
