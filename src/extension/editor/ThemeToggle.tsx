import { loadSettings, saveSettings } from '../storage';

/** Flips between light and dark (from "system", picks the opposite of what is showing). */
export function ThemeToggle() {
  async function flip() {
    const s = await loadSettings();
    const dark = document.documentElement.dataset.theme === 'dark';
    await saveSettings({ ...s, theme: dark ? 'light' : 'dark' });
  }
  return (
    <button
      type="button"
      class="icon-btn theme-toggle"
      aria-label="Switch light or dark theme"
      title="Light / dark"
      onClick={flip}
    >
      <span class="moon">☾</span>
      <span class="sun">☀</span>
    </button>
  );
}
