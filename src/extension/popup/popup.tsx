import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { DEFAULT_SETTINGS, type Settings } from '../../core/settings';
import { compareVersions, parseRelease, RELEASES_API, type UpdateInfo } from '../../core/updates';
import type { Message, RecordingState, StartResult } from '../messages';
import { loadSettings, saveSettings } from '../storage';
import { followTheme } from '../theme';

followTheme();

const send = <T,>(m: Message) => chrome.runtime.sendMessage<Message, T>(m);
const openLibrary = () => chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
const VERSION = chrome.runtime.getManifest().version;

type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'latest' }
  | { kind: 'available'; info: UpdateInfo }
  | { kind: 'error'; message: string };

function SettingsPanel({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
}) {
  const [update, setUpdate] = useState<UpdateState>({ kind: 'idle' });

  // Only runs when the user clicks: the one request Clicktour ever makes on its own behalf.
  async function check() {
    setUpdate({ kind: 'checking' });
    try {
      const res = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' } });
      const info = parseRelease(await res.json());
      if (!info) throw new Error('GitHub did not return a release. Try again later.');
      setUpdate(
        compareVersions(info.version, VERSION) > 0
          ? { kind: 'available', info }
          : { kind: 'latest' },
      );
    } catch (e) {
      setUpdate({ kind: 'error', message: (e as Error).message });
    }
  }

  return (
    <div class="settings">
      <label class="option">
        <input
          type="checkbox"
          checked={settings.collapseFields}
          onChange={(e) => onChange({ ...settings, collapseFields: e.currentTarget.checked })}
        />
        <span>
          <b>Collapse form fields</b>
          Skip clicks into inputs; the next step shows the filled-in form.
        </span>
      </label>

      <label class="option">
        <input
          type="checkbox"
          checked={settings.mergeRepeats}
          onChange={(e) => onChange({ ...settings, mergeRepeats: e.currentTarget.checked })}
        />
        <span>
          <b>Merge repeated clicks</b>
          Clicking the same thing twice makes one step. Turn off to keep every click as its own
          step.
        </span>
      </label>

      <fieldset class="theme-pick">
        <legend>Theme</legend>
        {(['system', 'light', 'dark'] as const).map((t) => (
          <label key={t}>
            <input
              type="radio"
              name="theme"
              checked={settings.theme === t}
              onChange={() => onChange({ ...settings, theme: t })}
            />
            {t === 'system' ? 'System' : t === 'light' ? 'Light' : 'Dark'}
          </label>
        ))}
      </fieldset>

      <div class="update">
        <div class="row">
          <span>
            <b>Version {VERSION}</b>
          </span>
          <button
            type="button"
            class="btn small"
            disabled={update.kind === 'checking'}
            onClick={check}
          >
            {update.kind === 'checking' ? 'Checking…' : 'Check for updates'}
          </button>
        </div>
        {update.kind === 'latest' && <p class="ok">You have the latest version.</p>}
        {update.kind === 'error' && <p class="error">{update.message}</p>}
        {update.kind === 'available' && (
          <div class="news">
            <b>Version {update.info.version} is available.</b>
            <ol>
              <li>
                <a
                  href={update.info.zipUrl ?? update.info.pageUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Download the zip
                </a>{' '}
                (
                <a href={update.info.pageUrl} target="_blank" rel="noreferrer">
                  what's new
                </a>
                )
              </li>
              <li>Unzip it over your current Clicktour folder, replacing the files.</li>
              <li>
                Click{' '}
                <button type="button" class="link" onClick={() => chrome.runtime.reload()}>
                  Reload Clicktour
                </button>
                . Your demos stay saved.
              </li>
            </ol>
          </div>
        )}
        <p class="muted small-print">
          Checking asks GitHub for the latest release. Nothing about you or your demos is sent.
        </p>
      </div>
    </div>
  );
}

function Popup() {
  const [tab, setTab] = useState<chrome.tabs.Tab>();
  const [rec, setRec] = useState<RecordingState | null>();
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);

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

  const changeSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  return (
    <div class="popup">
      <div class="brand">
        <img src="icons/icon-48.png" alt="" />
        Clicktour
        <span class="tag">100% local</span>
        <button
          type="button"
          class={`gear${showSettings ? ' on' : ''}`}
          aria-label={showSettings ? 'Close settings' : 'Settings'}
          aria-expanded={showSettings}
          title="Settings"
          onClick={() => setShowSettings(!showSettings)}
        >
          {showSettings ? '✕' : '⚙'}
        </button>
      </div>

      {showSettings ? (
        <SettingsPanel settings={settings} onChange={changeSettings} />
      ) : rec ? (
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
            export as one HTML file or a video.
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
