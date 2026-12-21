// Builds the Chrome extension into dist/extension. `--watch` rebuilds on change.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');
const out = 'dist/extension';
const pkg = JSON.parse(await readFile('package.json', 'utf8'));

await rm('dist', { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp('src/extension/static', out, { recursive: true });

// Keep the manifest version in step with package.json.
const manifest = JSON.parse(await readFile(`${out}/manifest.json`, 'utf8'));
manifest.version = pkg.version;
await writeFile(`${out}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);

const common = {
  bundle: true,
  target: 'chrome110',
  loader: { '.css': 'text' },
  jsx: 'automatic',
  jsxImportSource: 'preact',
  legalComments: 'none',
  logLevel: 'info',
};
const builds = [
  { entryPoints: ['src/extension/background.ts'], outfile: `${out}/background.js`, format: 'esm' },
  { entryPoints: ['src/extension/content.ts'], outfile: `${out}/content.js`, format: 'iife' },
  { entryPoints: ['src/extension/popup/popup.tsx'], outfile: `${out}/popup.js`, format: 'iife' },
  { entryPoints: ['src/extension/editor/main.tsx'], outfile: `${out}/editor.js`, format: 'iife' },
  // Inlined into every exported demo, so keep it small.
  {
    entryPoints: ['src/player/standalone.ts'],
    outfile: `${out}/player.js`,
    format: 'iife',
    minify: true,
  },
];

if (watch) {
  for (const b of builds) await (await esbuild.context({ ...common, ...b })).watch();
} else {
  await Promise.all(builds.map((b) => esbuild.build({ ...common, ...b })));
}
