# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-21

### Added

- **Smarter tooltip placement.** Auto now puts the tooltip beside the clicked element, on whichever side has room, and never on top of it.
- **Tooltip position** per step: Auto, Above, Below, Left or Right, or drag the tooltip anywhere on the screenshot in the editor. Apply to all.
- **Tooltip opacity** (35–100%) with a light blur behind it, so the screenshot shows through. Apply to all.
- The editor shows the real tooltip on the canvas, so you see exactly where it lands.
- Slightly more compact tooltips.
- Video export uses the same placement and opacity.

### Fixed

- If the recorded tab wasn't in front when recording started, the first step could show the page after the click. Clicktour now takes a fresh screenshot when that tab comes to the front.

## [0.2.2] - 2026-12-21

### Added

- **Dark mode** for the editor, library and popup. Follows your system by default; switch with the ☾/☀ button in the editor or System / Light / Dark in popup settings.
- **Merge repeated clicks** setting (on by default). Turn it off to keep a second click on the same element as its own step.
- **Apply to all** for showing or hiding the dot.

### Changed

- The tool menu has three buttons: **Hotspot**, **Blur** and **Draw**. Draw opens Box, Circle, Text and Freehand. The separate Move tool is gone; drag any drawing or blur to move it while Blur or Draw is selected.

## [0.2.1] - 2026-12-21

### Added

- Drag boxes, circles, text labels, freehand drawings and blur areas to move them. Works with any drawing tool, or use the new **✥ Move** tool. They stay inside the screenshot.
- **Apply to all** for dot size.

## [0.2.0] - 2026-12-21

### Added

- **Video export**: render a demo to MP4 (or WebM) in the browser, with one length for every slide or a timer per slide.
- **Drawing tools**: boxes, circles, text labels and freehand lines on any step, burned into exported images and video.
- **Transitions** per step: fade, slide, zoom or none, with adjustable length and "Apply to all".
- **Duplicate step**.
- **Hotspot size** slider, and **Hide the dot** to keep only the tooltip pointing at the spot.
- **Canvas zoom** in the editor: zoom in, zoom out, fit.
- **Settings** in the popup (⚙): Collapse form fields, plus **Check for updates** from GitHub releases with step-by-step update instructions and a Reload button. The check only runs when you click it.

### Fixed

- Video export falls back to WebM when the browser has no working MP4 encoder.

## [0.1.1] - 2026-12-21

Fixes from a real recording on the Pipewise sandbox.

### Added

- **Collapse form fields** option in the popup (on by default): clicks into text fields and dropdowns are skipped, and the next step's screenshot shows the filled-in form.
- "Blur sensitive info?" suggestion in the editor when a step shows text that looks like an email address or phone number. One click blurs them all.

### Fixed

- Clicking the same element twice no longer creates two identical steps. A click whose screenshot matches the previous step is merged too.
- Dropdown tooltips used the whole option list ("Stage Lead Qualified Proposal Won"). They now read "Choose stage: Qualified", and text fields read "Fill in “Company”", using the label, `aria-label`, `aria-labelledby` or placeholder.
- An open native dropdown could appear in the next screenshot. Screenshots now pause while a dropdown is open, and the step is recorded once a choice is made.

## [0.1.0] - 2026-12-21

### Added

- Chrome MV3 recorder: each click becomes a step with a screenshot taken before the click.
- Recording across page loads, single-page apps, scrolling pages, same- and cross-origin iframes and high-DPI screens.
- Editor: hotspots, tooltips, drag-and-drop reordering, zoom (1–3×), accent color, preview, undo for deleted steps.
- Redaction: blur boxes pixelated into the image on export.
- Export to one self-contained HTML file, plus a responsive iframe embed snippet.
- Project backup: export and import `.clicktour.json` files.
- Keyboard shortcut <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> to start or finish recording.
- Unit tests, a Playwright end-to-end script, and CI for lint, tests, build and release zips.

[Unreleased]: https://github.com/Mohammed-H-Faruki/clicktour/compare/v0.1.0...HEAD
[0.3.0]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.3.0
[0.2.2]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.2.2
[0.2.1]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.2.1
[0.2.0]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.2.0
[0.1.1]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.1.1
[0.1.0]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.1.0
