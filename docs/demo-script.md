# Recording the README GIF

The README GIF must show one real task, last 5–15 seconds, and be under 5 MB.

`docs/demo.gif` is generated automatically by `scripts/record-readme-demo.mjs` (it plays back a demo made with Clicktour). Use this script when you want a hand-made GIF that shows the whole record → edit → export flow.

## Tools

- Windows: [ScreenToGif](https://www.screentogif.com/)
- macOS: [Kap](https://getkap.co/)

## Setup (2 minutes)

1. `npm ci && npm run build`, then load `dist/extension` unpacked (see CONTRIBUTING.md). Pin Clicktour.
2. In a terminal: `npx serve examples/acme` and open the URL it prints.
3. Resize the Chrome window to **1280×800** (ScreenToGif and Kap both show the size). Hide bookmarks and other extensions.
4. Close other tabs. Make sure the library is empty or tidy.

## Shot list (aim for ~12 seconds)

| Time   | Action                                                                                                                                    |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 0–1 s  | Acme dashboard is visible. Click the Clicktour icon, click **Start recording**.                                                           |
| 1–5 s  | Click **+ New report** → click **Report name**, type `Q3 growth review` → click **Bar** → click **Create report**. Move the mouse calmly. |
| 5–6 s  | Click the Clicktour icon → **Finish & edit**. The editor opens.                                                                           |
| 6–9 s  | Select step 1, switch to **Blur**, drag a box over `jane.cooper@acme.test`. Type a new tooltip.                                           |
| 9–12 s | Click **Export HTML**, open the downloaded file, click two hotspots in the player.                                                        |

## Export settings

- ScreenToGif: Editor → File → Save as GIF, encoder **FFmpeg** or **KGySoft**, 15 fps, scale to 960 px wide.
- Kap: export GIF, 15 fps, width 960.
- If the file is over 5 MB: drop to 12 fps, trim pauses, or scale to 800 px.

Save it as `docs/demo.gif` (replaces the generated one) and commit.
