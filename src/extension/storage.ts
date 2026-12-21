import { DEFAULT_SETTINGS, type Settings } from '../core/settings';
import type { Demo } from '../core/types';

const key = (id: string) => `demo:${id}`;

export async function loadDemo(id: string): Promise<Demo | undefined> {
  const k = key(id);
  return (await chrome.storage.local.get(k))[k] as Demo | undefined;
}

export async function saveDemo(demo: Demo): Promise<Demo> {
  const saved = { ...demo, updatedAt: Date.now() };
  await chrome.storage.local.set({ [key(demo.id)]: saved });
  return saved;
}

export const deleteDemo = (id: string) => chrome.storage.local.remove(key(id));

// shortcut: reads every demo with its screenshots to build the library; add a light index if libraries get large.
export async function listDemos(): Promise<Demo[]> {
  const all = await chrome.storage.local.get(null);
  return Object.entries(all)
    .filter(([k]) => k.startsWith('demo:'))
    .map(([, v]) => v as Demo)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...((await chrome.storage.local.get('settings')).settings ?? {}) };
}

export const saveSettings = (s: Settings) => chrome.storage.local.set({ settings: s });
