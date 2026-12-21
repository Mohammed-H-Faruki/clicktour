# Testing

This file says what has been tested and how. It is honest about what has not been tested yet.

## Automated unit tests (Vitest)

Run with `npm test`. They run in CI on every push.

| File                          | Covers                                                                                                                                                                                                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test/model.test.ts`          | Creating demos, turning a click into a step (fractions of the viewport, clamping clicks outside it, zero-size viewports, high-DPI screenshots bigger than the viewport), labels and default tooltips, reordering, deleting and updating steps, ignoring accidental tiny blur drags |
| `test/geometry.test.ts`       | Normalizing rectangles drawn in any direction, rounding redactions outward so no edge pixel is left uncovered, redaction block size, tooltip placement, zoom limits, the visible area when zoomed                                                                                  |
| `test/export.test.ts`         | Exports drop private fields (page URLs, page titles, original screenshots, blur rects), JSON cannot close the `<script>` tag, player code containing `</script>` is escaped, the file has no external scripts or stylesheets, slugs, iframe snippet escaping                       |
| `test/player.test.ts` (jsdom) | First step rendering, hotspot click to advance, zoom around the hotspot, tooltip above low hotspots, steps without a hotspot, finish and replay, keyboard (arrows, Home), tooltip and title text never parsed as HTML, empty demos, cleanup                                        |

Additional tests for project import validation and recorder edge cases live next to these files.

## End-to-end run (Playwright)

`scripts/record-readme-demo.mjs` drives the real extension, the same way the README demo was made:

- Headless Chromium 161 (Playwright's build), viewport 1280×800, device scale factor 2.
- Loads the built extension unpacked, serves the fictional app in `examples/acme`.
- Starts recording, clicks through 5 actions (open a modal, focus a field, type, pick an option, submit, click a toast) and checks that exactly 5 steps were recorded.
- Finishes, then edits through the editor UI: title, tooltips, a redaction box over the signed-in email on every step, zoom on one step, hotspot off on the last step.
- Exports through the **Export HTML** button and checks the file contains neither the email (`jane.cooper`) nor `localhost`.
- Plays the export back, renders `docs/demo.gif`, and takes the Chrome Web Store screenshots.

## Standard manual test target: the Pipewise sandbox

Run manual tests against **[Pipewise](https://mohammed-h-faruki.github.io/clicktour/sandbox/)** (source in `sandbox/`). It's a fictional sales CRM with no backend; refreshing resets it. To run it locally: `npx serve sandbox`.

It covers the cases a recorder has to handle:

| Flow                                             | What it checks                                            |
| ------------------------------------------------ | --------------------------------------------------------- |
| Sidebar: Dashboard → Deals → Settings            | Hash-based SPA navigation (no page loads)                 |
| Deals → **+ New deal** → fill in → **Save deal** | Modal, typing, select field, toast, new card on the board |
| Deal card → deal detail                          | Contact email and phone to blur (`.pii`)                  |
| Detail → **Move to next stage**                  | In-page state change between steps                        |
| Settings → Profile / Team / Billing tabs         | Tabs, form fields with a fake email                       |

Its animations are all 200 ms or shorter, so screenshots taken after a click aren't caught mid-transition. Record at 1280×720.

## v0.2.0 checks (automated, Chromium for Testing 161, headless)

Recorded Pipewise with the real extension, then through the editor: drew a box, a text label and a freehand line, set a slide transition and a 50 px dot, duplicated the step, exported HTML and video, and ran Check for updates against GitHub. No page errors. The exported WebM (1280×720) was played back and a frame checked: drawings, dot and tooltip all render.

**Not covered:** this Chromium build has no H.264 decoder, so the **MP4** output was only checked to be non-empty, not played. Play an MP4 export from real Chrome before launch.

## Manual checklist

> **Not yet run by a human. Run this before launch** and tick each line in a pull request.

- [ ] Real Chrome stable (not Chromium for Testing), installed from the release zip with Load unpacked
- [ ] Full Pipewise run: Dashboard → Deals → New deal → Save → open the card → blur email and phone → export, and the exported file contains neither
- [ ] Export video in real Chrome: MP4 plays in a normal video player, per-slide timers and transitions look right
- [ ] Update flow: install an older zip, Check for updates, unzip the new one over it, Reload Clicktour, demos still there
- [ ] Multi-page flow on one site (full page loads between clicks)
- [ ] Cross-origin navigation mid-recording (for example from a marketing site to an app subdomain)
- [ ] Single-page app (for example a React or Vue app with client-side routing)
- [ ] Long page: scroll, then click immediately; hotspot must line up with the element
- [ ] Clicks inside a same-origin iframe and a cross-origin iframe; hotspot must line up
- [ ] A 1× (DPR 1) monitor and a 2× (Retina / 200%) monitor
- [ ] Browser zoom at 125%
- [ ] Restricted pages (`chrome://extensions`, the Chrome Web Store): clear error, no crash
- [ ] Service worker restart mid-recording (`chrome://serviceworker-internals` → Stop), then keep clicking
- [ ] Large demo (40 steps): export works, note file size
- [ ] Exported file embedded with the iframe snippet on GitHub Pages and on Netlify
- [ ] Keyboard only: popup, editor and player usable without a mouse
- [ ] Screen reader (NVDA or VoiceOver) on the player: hotspot and tooltip are announced
