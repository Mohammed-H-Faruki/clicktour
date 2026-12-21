// Dogfooding: drives the real Clicktour extension in Chromium to record, edit and export the demo
// shown in the README (docs/demo/index.html), then renders docs/demo.gif from that export and
// screenshots for the Chrome Web Store listing. Also works as an end-to-end smoke test.
//
//   npm run build && node scripts/record-readme-demo.mjs
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import gifenc from 'gifenc';
import { chromium } from 'playwright';

const { GIFEncoder, applyPalette, quantize } = gifenc;

const EXT = resolve('dist/extension');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('›', ...a);

// 1. Serve the sample app.
const server = createServer((_req, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  createReadStream('examples/acme/index.html').pipe(res);
}).listen(0);
const appUrl = `http://localhost:${server.address().port}/`;

// 2. Launch Chromium with the unpacked extension.
let tooltipCount = 0;
const profile = await mkdtemp(join(tmpdir(), 'clicktour-'));
const context = await chromium.launchPersistentContext(profile, {
  channel: 'chromium',
  headless: !process.env.HEADFUL,
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  acceptDownloads: true,
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
context.setDefaultTimeout(20_000);
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const extId = new URL(worker.url()).host;
const extUrl = (p) => `chrome-extension://${extId}/${p}`;
log('extension', extId);

try {
  // 3. Record.
  const app = context.pages()[0] ?? (await context.newPage());
  await app.goto(appUrl);
  const ownerBox = await app.locator('.owner').boundingBox();
  const control = await context.newPage();
  await control.goto(extUrl('popup.html'));
  const send = (msg) => control.evaluate((m) => chrome.runtime.sendMessage(m), msg);
  const tabId = await control.evaluate(
    async (url) => (await chrome.tabs.query({ url })).at(0)?.id,
    appUrl,
  );
  const started = await send({ type: 'ct:start', tabId });
  if (!started?.ok) throw new Error(`start failed: ${JSON.stringify(started)}`);
  await app.bringToFront();
  await sleep(1500);

  const click = async (selector) => {
    await app.click(selector);
    await sleep(1400); // let the recorder grab a fresh screenshot
  };
  await click('#new');
  await click('#name');
  await app.keyboard.type('Q3 growth review', { delay: 30 });
  await sleep(1200);
  await click('.opts button:nth-child(2)');
  await click('#create');
  await click('#toast');

  const status = await send({ type: 'ct:status' });
  log('recorded steps:', status?.steps);
  if (status?.steps !== 5) throw new Error(`expected 5 steps, got ${status?.steps}`);

  // 4. Finish: the extension opens the editor in a new tab.
  const editorOpened = context.waitForEvent('page');
  await control.evaluate(() => {
    chrome.runtime.sendMessage({ type: 'ct:stop' });
  });
  const editor = await editorOpened;
  await editor.waitForLoadState();
  await editor.setViewportSize({ width: 1440, height: 900 });
  await editor.waitForSelector('.stage img');
  log('editor', editor.url());

  // 5. Edit through the UI, like a user would.
  tooltipCount = 5;
  const tooltips = [
    'Start here: create a new report from the dashboard.',
    'Give the report a name your team will recognize.',
    'Pick a chart. Bars work well for weekly numbers.',
    'Create the report. That’s it.',
    'Done! Your report is live and ready to share.',
  ];
  await editor.fill('.title-input', 'Create a report in Acme Analytics');
  const vw = 1280;
  const vh = 800;
  const blur = {
    x1: (ownerBox.x - 4) / vw,
    y1: (ownerBox.y - 3) / vh,
    x2: (ownerBox.x + ownerBox.width + 4) / vw,
    y2: (ownerBox.y + ownerBox.height + 3) / vh,
  };
  for (let i = 0; i < tooltips.length; i++) {
    await editor.locator('.step-select').nth(i).click();
    await editor.fill('.panel textarea', tooltips[i]);
    // Redact the signed-in user's email on every step.
    await editor.click('.segmented button:nth-child(2)');
    const stage = await editor.locator('.stage').boundingBox();
    await editor.mouse.move(stage.x + blur.x1 * stage.width, stage.y + blur.y1 * stage.height);
    await editor.mouse.down();
    await editor.mouse.move(stage.x + blur.x2 * stage.width, stage.y + blur.y2 * stage.height, {
      steps: 6,
    });
    await editor.mouse.up();
    await editor.click('.segmented button:nth-child(1)');
    if (i === 2) await editor.fill('.panel input[type=range]', '1.5');
    if (i === 4) await editor.click('.toggle input');
  }
  await editor.locator('.step-select').nth(0).click();
  await editor.waitForSelector('text=Saved locally');
  await sleep(600);

  await mkdir('launch/chrome-web-store', { recursive: true });
  await editor.setViewportSize({ width: 1280, height: 800 });
  await sleep(300);
  await editor.screenshot({ path: 'launch/chrome-web-store/screenshot-1-editor.png' });
  await editor.locator('.step-select').nth(1).click();
  await editor.click('.segmented button:nth-child(2)');
  await sleep(300);
  await editor.screenshot({ path: 'launch/chrome-web-store/screenshot-2-redact.png' });
  await editor.click('.segmented button:nth-child(1)');

  // 6. Export through the real button.
  const download = editor.waitForEvent('download');
  await editor.click('text=Export HTML');
  await mkdir('docs/demo', { recursive: true });
  await (await download).saveAs('docs/demo/index.html');
  const html = await readFile('docs/demo/index.html', 'utf8');
  if (html.includes('jane.cooper') || html.includes('localhost')) {
    throw new Error('Export leaked private data');
  }
  log(`exported docs/demo/index.html (${Math.round(html.length / 1024)} KB)`);

  // 7. Play the export back: screenshots for the store, frames for the README GIF.
  const viewer = await context.newPage();
  await viewer.setViewportSize({ width: 1280, height: 800 });
  await viewer.goto(`file://${resolve('docs/demo/index.html')}`);
  await viewer.waitForSelector('.ct-hotspot');
  await sleep(500);
  await viewer.screenshot({ path: 'launch/chrome-web-store/screenshot-3-player.png' });

  // 8. Popup screenshot for the store listing.
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 320, height: 330 });
  await popup.goto(extUrl('popup.html'));
  await sleep(400);
  await popup.screenshot({ path: '.tmp-popup.png' });
} finally {
  await context.close();
  server.close();
  await rm(profile, { recursive: true, force: true });
}

await renderGif(tooltipCount);

/** Plays the exported file at 1x and writes docs/demo.gif (no image library needed). */
async function renderGif(steps) {
  const browser = await chromium.launch();
  const viewer = await browser.newPage({ viewport: { width: 880, height: 580 } });
  await viewer.goto(`file://${resolve('docs/demo/index.html')}`);
  await viewer.waitForSelector('.ct-hotspot');
  const gif = GIFEncoder();
  const frame = async (delay) => {
    const png = await viewer.screenshot({ type: 'png' });
    const b64 = await viewer.evaluate(
      async (s) => {
        const img = new Image();
        img.src = s;
        await img.decode();
        const c = Object.assign(document.createElement('canvas'), {
          width: img.width,
          height: img.height,
        });
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const px = ctx.getImageData(0, 0, c.width, c.height).data;
        let out = '';
        for (let i = 0; i < px.length; i += 32768)
          out += String.fromCharCode(...px.subarray(i, i + 32768));
        return btoa(out);
      },
      `data:image/png;base64,${png.toString('base64')}`,
    );
    const data = new Uint8Array(Buffer.from(b64, 'base64'));
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), 880, 580, { palette, delay });
  };
  for (let i = 0; i < steps; i++) {
    await sleep(800);
    await frame(1100);
    await sleep(500);
    await frame(900);
    if (i < steps - 1) await viewer.click('.ct-hotspot');
    else await viewer.click('.ct-btn-primary');
  }
  await sleep(600);
  await frame(2000);
  gif.finish();
  await writeFile('docs/demo.gif', gif.bytes());
  await browser.close();
  log(`wrote docs/demo.gif (${Math.round(gif.bytes().length / 1024)} KB)`);
}
