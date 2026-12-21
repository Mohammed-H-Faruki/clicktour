import type { TipPos } from './tooltip';

/** A point as fractions (0..1) of the screenshot's width and height. */
export interface Point {
  x: number;
  y: number;
}

/** A rectangle as fractions (0..1) of the screenshot's width and height. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Drawings on a screenshot. Coordinates are fractions; text size is a fraction of image height. */
export type Annotation =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; color: string }
  | { kind: 'ellipse'; x: number; y: number; w: number; h: number; color: string }
  | { kind: 'text'; x: number; y: number; text: string; color: string; size: number }
  | { kind: 'pen'; points: Point[]; color: string };

export type TransitionType = 'none' | 'fade' | 'slide' | 'zoom';

/** How a step's screenshot appears. `ms` is the animation length. */
export interface Transition {
  type: TransitionType;
  ms: number;
}

export interface Step {
  id: string;
  /** Screenshot as a data URL. Kept unredacted locally; blurs are burned in on export. */
  image: string;
  /** Screenshot size in pixels. */
  width: number;
  height: number;
  /** Where the viewer clicks to continue. `null` means "no hotspot, use Next". */
  click: Point | null;
  /** Bounding box of the clicked element, if known. */
  target: Rect | null;
  tooltip: string;
  /** 1 = no zoom. Zoom is centered on the hotspot. */
  zoom: number;
  /** Regions to redact. */
  blurs: Rect[];
  url: string;
  pageTitle: string;
  createdAt: number;
  targetKey?: string;
  /** Likely emails/phone numbers the editor offers to blur. Cleared once accepted or dismissed. */
  suggestedBlurs?: Rect[];
  annotations?: Annotation[];
  /** Hotspot diameter in CSS px at full size. Default 30. */
  dotSize?: number;
  /** Keep the tooltip pointing at the spot but don't draw the dot; viewers use Next. */
  hideDot?: boolean;
  transition?: Transition;
  /** Seconds this step stays on screen in a video export. Unset = the video's default. */
  seconds?: number;
  /** Tooltip side; 'custom' uses tipAt. Default auto. */
  tipPos?: TipPos;
  /** Where the author dragged the tooltip (fractions). */
  tipAt?: Point;
  /** Tooltip background opacity, 0.35–1. Default 1. */
  tipOpacity?: number;
}

export interface Demo {
  id: string;
  title: string;
  /** Hotspot and button color, any CSS color. */
  accent: string;
  createdAt: number;
  updatedAt: number;
  steps: Step[];
}

/** What a recorded click looks like when it reaches the background worker. */
export interface Capture {
  image: string;
  width: number;
  height: number;
  clientX: number;
  clientY: number;
  viewportWidth: number;
  viewportHeight: number;
  targetRect: { left: number; top: number; width: number; height: number } | null;
  label: string;
  url: string;
  pageTitle: string;
  /** Identifies the clicked element (tag, id/name, position) to spot repeated clicks. */
  targetKey?: string;
  /** Boxes (viewport px) of text that looks like an email or phone number. */
  pii?: { left: number; top: number; width: number; height: number }[];
  /** Overrides the default "Click “label”" tooltip, e.g. "Choose stage: Qualified". */
  tooltip?: string;
}

/** The minimal, already-redacted shape the player needs. This is what ships in exports. */
export interface PlayerStep {
  image: string;
  width: number;
  height: number;
  click: Point | null;
  tooltip: string;
  zoom: number;
  dotSize?: number;
  hideDot?: boolean;
  transition?: Transition;
  /** Box of the clicked element, so auto placement can avoid covering it. */
  target?: Rect | null;
  tipPos?: TipPos;
  tipAt?: Point;
  tipOpacity?: number;
}

export interface PlayerDemo {
  title: string;
  accent: string;
  steps: PlayerStep[];
}
