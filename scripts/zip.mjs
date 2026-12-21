// Packs dist/extension into release/clicktour-v<version>.zip for "load unpacked" users.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const root = 'dist/extension';

async function walk(dir, files = {}) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path, files);
    else files[relative(root, path).replaceAll('\\', '/')] = await readFile(path);
  }
  return files;
}

const files = await walk(root);
if (!files['manifest.json']) throw new Error('Run `npm run build` first.');
await mkdir('release', { recursive: true });
const name = `release/clicktour-v${pkg.version}.zip`;
await writeFile(name, zipSync(files, { level: 9 }));
console.log(`Wrote ${name} (${Object.keys(files).length} files)`);
