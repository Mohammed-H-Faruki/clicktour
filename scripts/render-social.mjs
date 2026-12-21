// Renders the GitHub social preview and Chrome Web Store promo images from HTML. Dev-only.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const b64 = async (p, type) => `data:${type};base64,${(await readFile(p)).toString('base64')}`;
const logo = await b64('src/extension/static/icons/logo.svg', 'image/svg+xml');
const shotPath = 'launch/chrome-web-store/screenshot-3-player.png';
const shot = existsSync(shotPath) ? await b64(shotPath, 'image/png') : null;

const mock = `<div class="mock"><div class="bar"></div><div class="rows"><i></i><i></i><i></i></div>
  <div class="spot"></div><div class="tip">Click “New report”<span>1 / 5 · Next</span></div></div>`;
const card = (w) =>
  `<div class="card" style="width:${w}px">${shot ? `<img src="${shot}">` : mock}</div>`;

const css = `*{margin:0;box-sizing:border-box}
body{font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#fff;
 background:radial-gradient(circle at 85% 10%,rgba(255,255,255,.18),transparent 45%),linear-gradient(135deg,#8b7dff,#5236f2);
 display:flex;align-items:center;overflow:hidden;-webkit-font-smoothing:antialiased}
.brand{display:flex;align-items:center;gap:14px;font-weight:800;letter-spacing:-.02em}
.brand img{border-radius:22%;box-shadow:0 0 0 3px rgba(255,255,255,.55),0 10px 30px -8px rgba(0,0,0,.4)}
h1{font-weight:800;letter-spacing:-.03em;line-height:1.05}
p{opacity:.88;line-height:1.4}
.card{flex:none;border-radius:16px;overflow:hidden;background:#fff;
 box-shadow:0 0 0 8px rgba(255,255,255,.14),0 40px 80px -30px rgba(10,5,60,.7);transform:rotate(-2deg)}
.card img{display:block;width:100%}
.mock{position:relative;aspect-ratio:16/10;background:#f4f6fb}
.mock .bar{height:12%;background:#0f172a}
.mock .rows{display:grid;gap:8%;padding:7%}.mock i{height:22px;border-radius:6px;background:#dfe3ee}
.mock i:first-child{width:60%}.mock .spot{position:absolute;left:62%;top:40%;width:30px;height:30px;
 border-radius:50%;background:#6d5efc;border:3px solid #fff;box-shadow:0 0 0 10px rgba(109,94,252,.3)}
.mock .tip{position:absolute;left:40%;top:56%;background:#0f1222;color:#fff;padding:10px 14px;border-radius:10px;
 font-size:15px;font-weight:600}.mock .tip span{display:block;font-size:11px;opacity:.6;margin-top:4px}
.pills{display:flex;gap:8px;flex-wrap:wrap}.pills span{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25);
 border-radius:999px;padding:6px 12px;font-weight:600}`;

const designs = [
  {
    out: 'docs/social-preview.png',
    w: 1280,
    h: 640,
    body: `<div style="padding:0 0 0 80px;width:610px;display:grid;gap:26px">
      <div class="brand" style="font-size:34px"><img src="${logo}" width="64" height="64">Clicktour</div>
      <h1 style="font-size:58px">Free, open-source Arcade alternative</h1>
      <p style="font-size:22px">Record interactive demos · Export one HTML file<br>No seats, no watermark, no servers</p></div>
      <div style="margin-left:30px">${card(600)}</div>`,
  },
  {
    out: 'launch/chrome-web-store/promo-small-440x280.png',
    w: 440,
    h: 280,
    body: `<div style="padding:0 34px;display:grid;gap:14px">
      <div class="brand" style="font-size:26px"><img src="${logo}" width="46" height="46">Clicktour</div>
      <h1 style="font-size:25px">Interactive product demos.<br>One HTML file.</h1>
      <p style="font-size:14px">Free &amp; open source · No watermark · 100% local</p></div>`,
  },
  {
    out: 'launch/chrome-web-store/marquee-1400x560.png',
    w: 1400,
    h: 560,
    body: `<div style="padding:0 0 0 90px;width:640px;display:grid;gap:24px">
      <div class="brand" style="font-size:32px"><img src="${logo}" width="60" height="60">Clicktour</div>
      <h1 style="font-size:52px">Record a click-through demo. Ship one HTML file.</h1>
      <div class="pills" style="font-size:16px"><span>No seats</span><span>No watermark</span><span>No servers</span><span>Open source</span></div></div>
      <div style="margin-left:50px">${card(580)}</div>`,
  },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const d of designs) {
  await page.setViewportSize({ width: d.w, height: d.h });
  await page.setContent(`<style>${css} body{width:${d.w}px;height:${d.h}px}</style>${d.body}`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: d.out });
  console.log(`Wrote ${d.out}`);
}
await browser.close();
