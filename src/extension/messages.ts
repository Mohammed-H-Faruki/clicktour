import type { Capture } from '../core/types';

/** Sent by the content script on every left click in the recorded tab. */
export type ClickMessage = { type: 'ct:click'; layoutChangedAt: number; field: boolean } & Omit<
  Capture,
  'image' | 'width' | 'height'
>;

export type Message =
  | ClickMessage
  /** The page changed (DOM, scroll, resize): the background should refresh its screenshot. */
  | { type: 'ct:dirty' }
  /** A native popup (e.g. an open <select>) is showing: pause screenshots until it closes. */
  | { type: 'ct:hold'; on: boolean }
  | { type: 'ct:start'; tabId: number }
  | { type: 'ct:stop'; discard?: boolean }
  | { type: 'ct:status' }
  | { type: 'ct:detach' };

export interface RecordingState {
  tabId: number;
  windowId: number;
  demoId: string;
  steps: number;
}

export type StartResult = { ok: true } | { ok: false; error: string };
