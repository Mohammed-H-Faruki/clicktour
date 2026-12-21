// Recorder service worker. Keeps a fresh screenshot of the recorded tab so that each click
// is paired with what the page looked like *before* the click changed it.
import {
  cleanLabel,
  createDemo,
  isFrameFresh,
  isRepeatClick,
  stepFromCapture,
} from '../core/model';
import { shouldRecordClick } from '../core/settings';
import type { Message, RecordingState, StartResult } from './messages';
import { deleteDemo, loadDemo, loadSettings, saveDemo } from './storage';

interface Frame {
  takenAt: number;
  image: string;
  width: number;
  height: number;
}

const CAPTURE_GAP_MS = 520; // Chrome allows about two captureVisibleTab calls per second.
let frame: Frame | null = null;
let lastCaptureAt = 0;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();
let heldUntil = 0; // no screenshots while a native dropdown is open (with a safety timeout)

/** Runs tasks one at a time so captures and step writes never interleave. */
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

const getState = async () =>
  (await chrome.storage.session.get('recording')).recording as RecordingState | undefined;
const setState = (s?: RecordingState) =>
  s ? chrome.storage.session.set({ recording: s }) : chrome.storage.session.remove('recording');

async function setBadge(state?: RecordingState) {
  await chrome.action.setBadgeBackgroundColor({ color: '#e5484d' });
  await chrome.action.setBadgeText({
    text: state ? (state.steps ? String(state.steps) : 'REC') : '',
  });
}

async function captureNow(state: RecordingState): Promise<Frame | null> {
  const wait = lastCaptureAt + CAPTURE_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  try {
    const tab = await chrome.tabs.get(state.tabId);
    if (!tab.active) return null; // never screenshot a different tab
    if (Date.now() < heldUntil) return null;
    const takenAt = Date.now();
    lastCaptureAt = takenAt;
    const image = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'jpeg',
      quality: 92,
    });
    const bitmap = await createImageBitmap(await (await fetch(image)).blob());
    const f = { takenAt, image, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return f;
  } catch {
    return null;
  }
}

function scheduleRefresh(delay: number) {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    enqueue(async () => {
      const state = await getState();
      if (state) frame = (await captureNow(state)) ?? frame;
    });
  }, delay);
}

async function inject(tabId: number) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
  // Also record clicks inside iframes; frames Chrome blocks (e.g. other extensions) are skipped.
  await chrome.scripting
    .executeScript({ target: { tabId, allFrames: true }, files: ['content.js'] })
    .catch(() => {});
}

async function start(tabId: number): Promise<StartResult> {
  if (await getState()) await stop(false);
  const tab = await chrome.tabs.get(tabId);
  try {
    await inject(tabId);
  } catch {
    return { ok: false, error: 'Chrome does not let extensions record this page. Open a website.' };
  }
  const demo = await saveDemo(createDemo(cleanLabel(tab.title, 60) || 'Untitled demo'));
  const state = { tabId, windowId: tab.windowId, demoId: demo.id, steps: 0 };
  frame = null;
  await setState(state);
  await setBadge(state);
  scheduleRefresh(0);
  return { ok: true };
}

async function stop(discard: boolean): Promise<string | null> {
  const state = await getState();
  if (!state) return null;
  clearTimeout(refreshTimer);
  frame = null;
  await setState();
  await setBadge();
  chrome.tabs.sendMessage(state.tabId, { type: 'ct:detach' } satisfies Message).catch(() => {});
  const demo = await loadDemo(state.demoId);
  if (discard || !demo?.steps.length) {
    await deleteDemo(state.demoId);
    return null;
  }
  await chrome.tabs.create({ url: chrome.runtime.getURL(`editor.html#${state.demoId}`) });
  return state.demoId;
}

async function addStep(msg: Extract<Message, { type: 'ct:click' }>) {
  const state = await getState();
  const settings = await loadSettings();
  if (!state || !shouldRecordClick(msg.field, settings)) return;
  // Use the screenshot taken before the click; fall back to one now if none is ready yet.
  const fresh = frame && isFrameFresh(frame.takenAt, msg.layoutChangedAt) ? frame : null;
  const f = fresh ?? (await captureNow(state));
  if (!f) return;
  const demo = await loadDemo(state.demoId);
  if (!demo) return;
  const { type: _, layoutChangedAt: __, field: ___, ...click } = msg;
  if (settings.mergeRepeats && isRepeatClick(demo.steps.at(-1), { ...click, ...f })) return;
  demo.steps.push(stepFromCapture({ ...click, ...f }));
  await saveDemo(demo);
  state.steps = demo.steps.length;
  await setState(state);
  await setBadge(state);
  frame = null; // the click is about to change the page
  scheduleRefresh(650);
}

chrome.runtime.onMessage.addListener((msg: Message, sender, reply) => {
  switch (msg.type) {
    case 'ct:hold':
      heldUntil = msg.on ? Date.now() + 15_000 : 0;
      if (!msg.on) scheduleRefresh(150);
      return false;
    case 'ct:click':
    case 'ct:dirty':
      getState().then((s) => {
        if (!s || sender.tab?.id !== s.tabId) return;
        if (msg.type === 'ct:click') enqueue(() => addStep(msg));
        else scheduleRefresh(120);
      });
      return false;
    case 'ct:start':
      start(msg.tabId).then(reply);
      return true;
    case 'ct:stop':
      stop(!!msg.discard).then(reply);
      return true;
    case 'ct:status':
      getState().then(reply);
      return true;
  }
  return false;
});

// Re-attach the recorder after the recorded tab navigates to a new page.
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== 'complete') return;
  const state = await getState();
  if (state?.tabId === tabId) inject(tabId).catch(() => {});
});

// Coming back to the recorded tab: take a fresh "before" screenshot right away.
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  if ((await getState())?.tabId === tabId) scheduleRefresh(150);
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if ((await getState())?.tabId === tabId) await stop(false);
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'toggle-recording') return;
  if (await getState()) await stop(false);
  else if (tab?.id !== undefined) await start(tab.id);
});

chrome.runtime.onStartup.addListener(() => setState().then(() => setBadge()));
