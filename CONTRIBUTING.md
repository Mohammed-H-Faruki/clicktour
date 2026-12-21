# Contributing to Clicktour

Thanks for helping. Clicktour is small on purpose: a Chrome extension with no backend. Please keep it that way. No analytics, no network calls, no accounts.

## Setup

Requires Node.js 20+ and Chrome or Chromium.

```sh
npm ci
npm run dev        # builds to dist/extension and rebuilds on change
```

Load it: open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, select `dist/extension`. After a rebuild, click the reload icon on the Clicktour card.

## Checks

```sh
npm test           # Vitest unit tests
npm run lint       # Biome + TypeScript
npm run build      # production build
npm run zip        # release/clicktour-v<version>.zip
```

CI runs all of these on every push and pull request.

End-to-end (optional, needs `npx playwright install chromium`):

```sh
npm run build && node scripts/record-readme-demo.mjs
```

It records the sample app in `examples/acme`, edits the demo through the editor UI and exports it.

## Project layout

```
src/core/        Pure logic: data model, geometry, HTML export. Fully unit tested.
src/player/      The player inlined into every exported file. Keep it small and dependency-free.
src/extension/   Chrome extension: background.ts (recorder), content.ts (click capture),
                 popup/ (toolbar popup), editor/ (library and editor, Preact), static/ (manifest, HTML, CSS, icons)
test/            Vitest tests
scripts/         Build, zip, icon and demo scripts
examples/acme/   A fictional app to record
```

## Guidelines

- Put logic you can test in `src/core` and add a test in `test/`.
- Text from users or pages goes into the DOM with `textContent`, never `innerHTML`.
- Anything that ends up in an export must be checked in `src/core/export.ts` (escaping, no private fields).
- Keep the player small: it ships inside every demo.

## Commits and pull requests

- Small, focused commits with [Conventional Commit](https://www.conventionalcommits.org/) prefixes: `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`.
- One topic per pull request. Describe what you changed and how you tested it.
- UI changes: include a screenshot.

## Where to start

Look for issues labeled [good first issue](https://github.com/Mohammed-H-Faruki/clicktour/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). Comment on one before you start so nobody duplicates work.

By contributing you agree to the [Code of Conduct](CODE_OF_CONDUCT.md) and that your work is released under the MIT license.
