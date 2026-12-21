# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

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
[0.1.0]: https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.1.0
