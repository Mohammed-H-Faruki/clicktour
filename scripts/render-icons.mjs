// Renders src/extension/static/icons/logo.svg to the PNG sizes Chrome needs.
// Dev-only: needs `npx playwright install chromium`.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const svg = await readFile('src/extension/static/icons/logo.svg', 'utf8');
const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128, 256]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>*{margin:0}body{background:transparent}</style><img src="${src}" width="${size}" height="${size}">`,
  );
  const out = size === 256 ? 'docs/logo.png' : `src/extension/static/icons/icon-${size}.png`;
  await page.screenshot({ path: out, omitBackground: true });
  console.log(`Wrote ${out}`);
}
await browser.close();
