# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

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
[0.1.1]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.1.1
[0.1.0]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.1.0
