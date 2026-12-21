import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { DEFAULT_SETTINGS, type Settings } from '../../core/settings';
import type { Message, RecordingState, StartResult } from '../messages';
import { loadSettings, saveSettings } from '../storage';

const send = <T,>(m: Message) => chrome.runtime.sendMessage<Message, T>(m);
const openLibrary = () => chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });

function Popup() {
  const [tab, setTab] = useState<chrome.tabs.Tab>();
  const [rec, setRec] = useState<RecordingState | null>();
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => setTab(t));
    send<RecordingState | undefined>({ type: 'ct:status' }).then((s) => setRec(s ?? null));
    loadSettings().then(setSettings);
  }, []);

  if (rec === undefined) return null;
  const recordable = /^(https?|file):/.test(tab?.url ?? '');

  async function start() {
    if (tab?.id === undefined) return;
    const res = await send<StartResult>({ type: 'ct:start', tabId: tab.id });
    if (res.ok) window.close();
    else setError(res.error);
  }

  async function stop(discard: boolean) {
    await send({ type: 'ct:stop', discard });
    window.close();
  }

  return (
    <div class="popup">
      <div class="brand">
        <img src="icons/icon-48.png" alt="" />
        Clicktour
        <span class="tag">100% local</span>
      </div>

      {rec ? (
        <>
          <div class="live">
            <span class="dot" />
            {rec.tabId === tab?.id ? 'Recording this tab' : 'Recording another tab'} · {rec.steps}{' '}
            {rec.steps === 1 ? 'step' : 'steps'}
          </div>
          <p>Click through your product like a user would. Every click becomes a step.</p>
          <button type="button" class="btn btn-primary" onClick={() => stop(false)}>
            Finish &amp; edit
          </button>
          <button type="button" class="btn" onClick={() => stop(true)}>
            Discard recording
          </button>
        </>
      ) : (
        <>
          <h1>Record an interactive demo of this tab</h1>
          <p>
            Click through your product. Clicktour turns each click into a step you can edit and
            export as one HTML file.
          </p>
          {error && <div class="error">{error}</div>}
          <button
            type="button"
            class="btn btn-primary btn-rec"
            disabled={!recordable}
            onClick={start}
          >
            Start recording
          </button>
          {!recordable && <p>Open a website to record. Chrome blocks extensions on this page.</p>}
        </>
      )}

      <label class="option">
        <input
          type="checkbox"
          checked={settings.collapseFields}
          onChange={(e) => {
            const next = { ...settings, collapseFields: e.currentTarget.checked };
            setSettings(next);
            saveSettings(next);
          }}
        />
        <span>
          <b>Collapse form fields</b>
          Skip clicks into inputs; the next step shows the filled-in form.
        </span>
      </label>

      <div class="foot">
        <button type="button" class="link" onClick={openLibrary}>
          Your demos →
        </button>
        <span>
          <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>
        </span>
      </div>
    </div>
  );
}

const root = document.getElementById('app');
if (root) render(<Popup />, root);
