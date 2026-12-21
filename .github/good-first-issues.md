## Add a dark mode to the editor

**Context:** The editor and library are light only. Many people record demos at night and the bright canvas is harsh.

**Where:** `src/extension/static/editor.css` (all colors are CSS variables in `:root`), `src/extension/static/popup.css`.

**Acceptance criteria**

- Editor, library and popup follow `prefers-color-scheme: dark`.
- Text keeps at least 4.5:1 contrast.
- The screenshot canvas and the player preview are unchanged.

**Hints:** Add a `@media (prefers-color-scheme: dark) { :root { ... } }` block and replace any hard-coded colors you find with variables.
---ISSUE---

## Keyboard shortcuts to delete and reorder steps

**Context:** Reordering needs drag and drop or the ↑/↓ buttons. Power users want the keyboard.

**Where:** `src/extension/editor/Editor.tsx` (`reorder`, `deleteStep`).

**Acceptance criteria**

- With a step selected and focus not in a text field: `Alt+↑` / `Alt+↓` move it, `Delete` deletes it (with the existing Undo toast), `↑` / `↓` change the selection.
- Shortcuts do nothing while typing in the title or tooltip fields.
- Shortcuts are listed in a small hint under the step list.

**Hints:** One `keydown` listener in a `useEffect`; check `e.target` is not an `input` or `textarea`.
---ISSUE---

## Add a "Duplicate step" button

**Context:** People often want the same screen twice with different tooltips (for example to explain two parts of a page).

**Where:** `src/core/model.ts` (add `duplicateStep`), `test/model.test.ts`, `src/extension/editor/Editor.tsx` (panel).

**Acceptance criteria**

- A "Duplicate step" button in the step panel inserts a copy right after the current step and selects it.
- The copy has a new `id`; blurs, zoom and hotspot are copied.
- Unit test for `duplicateStep`.

**Hints:** Use `crypto.randomUUID()` like `createDemo` does.
---ISSUE---

## Show the estimated file size before exporting

**Context:** Users can't tell whether a demo will be 500 KB or 20 MB until they export it.

**Where:** `src/extension/editor/exporter.ts`, `src/extension/editor/Editor.tsx` (top bar).

**Acceptance criteria**

- After export, the toast shows the file size (for example "Saved demo.html · 1.4 MB").
- Optional: an estimate next to the Export button, updated when steps change (debounced).
- Sizes formatted with one decimal (KB/MB).

**Hints:** `new Blob([html]).size` gives the exact size. Put a small `formatBytes` helper in `src/core` with a test.
---ISSUE---

## Investigate Firefox support

**Context:** Firefox supports MV3 but differs in a few APIs we use (`tabs.captureVisibleTab` permissions, service worker vs background scripts, `chrome.storage.session`).

**Where:** `src/extension/static/manifest.json`, `src/extension/background.ts`, `scripts/build.mjs`.

**Acceptance criteria**

- A `docs/firefox.md` note listing what works, what breaks, and the smallest changes needed.
- If it is small: a build flag that writes a Firefox manifest (`browser_specific_settings`, `background.scripts`).

**Hints:** Try `web-ext run` with a manifest copy. No code needs to be perfect; the write-up is the deliverable.
---ISSUE---

## Translate player button labels

**Context:** The player shows "Back", "Next", "Finish" and "↺ Replay" in English, even when the demo text is in another language.

**Where:** `src/player/player.ts`, `src/core/types.ts` (`PlayerDemo`), `src/core/export.ts`.

**Acceptance criteria**

- `PlayerDemo` gets an optional `labels` object; missing labels fall back to English.
- The editor lets users set the four labels (a small "Player text" section is enough).
- Player tests cover custom labels.

**Hints:** Keep the player tiny: a plain object merge, no i18n library.
---ISSUE---

## Optional "Start" cover screen in the player

**Context:** On landing pages, a demo that starts on step 1 can be missed. A cover with the title and a big "Start demo" button invites a click.

**Where:** `src/player/player.ts`, `src/player/player.css`, `src/core/types.ts`, editor toggle in `Editor.tsx`.

**Acceptance criteria**

- New demo option `cover: boolean` (default off).
- When on, the first step's screenshot shows dimmed with the title and a "Start demo" button; clicking it shows step 1.
- Keyboard: Enter/Space starts. Covered by a jsdom test.

**Hints:** The end screen (`.ct-end`) is almost exactly this; reuse its styles.
---ISSUE---

## Let users choose the export file name

**Context:** The export file name comes from the demo title (`slugify`). Users want to pick it, for example `index.html` for a folder.

**Where:** `src/extension/editor/exporter.ts`, `src/extension/editor/Editor.tsx`.

**Acceptance criteria**

- An "Export as…" option that asks for a file name, prefilled with the slug.
- The name always ends in `.html` and is passed through `slugify` (keep the extension).
- "Copy embed code" uses the same name.

**Hints:** Store the last used name on the demo (`exportName?: string`) so it is remembered.
---ISSUE---

## Allow **bold** and links in tooltips, safely

**Context:** Tooltips are plain text. People want to bold a key word or link to docs.

**Where:** `src/player/player.ts` (where `text.textContent` is set), `test/player.test.ts`.

**Acceptance criteria**

- `**bold**` renders as `<strong>`; `[label](https://...)` renders as a link with `target="_blank" rel="noopener"`.
- Only `http:` and `https:` links are allowed; everything else stays plain text.
- No `innerHTML`: build nodes with `createElement` and `textContent`. Add tests with malicious input (`javascript:` links, HTML tags).

**Hints:** A tiny tokenizer with two regexes is enough. Security matters more than features here.
---ISSUE---

## Alt text per step for screen readers

**Context:** Screenshots in the player have empty `alt`. Screen reader users only hear the tooltip, not what the screen shows.

**Where:** `src/core/types.ts` (`Step`, `PlayerStep`), `src/core/export.ts` (`toPlayerDemo`), `src/player/player.ts`, `src/extension/editor/Editor.tsx`.

**Acceptance criteria**

- New optional "Describe this screen" field in the step panel.
- The player sets `img.alt` to it (empty string if not set).
- Export and player tests cover it.

**Hints:** Remember to copy the field in `toPlayerDemo`, which strips everything it doesn't know about.
