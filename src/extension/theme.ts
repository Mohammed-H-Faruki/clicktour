// Applies the light/dark theme to an extension page and keeps it in sync with the setting and OS.
import { resolveTheme } from '../core/settings';
import { loadSettings } from './storage';

export function followTheme() {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const apply = async () => {
    const { theme } = await loadSettings();
    document.documentElement.dataset.theme = resolveTheme(theme, media.matches);
  };
  apply();
  media.addEventListener('change', apply);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) apply();
  });
}
