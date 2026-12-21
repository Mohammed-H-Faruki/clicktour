<div align="center">

<img src="docs/logo.png" width="96" height="96" alt="Clicktour logo">

# Clicktour

**Free, open-source alternative to Arcade, Supademo and Storylane. No seats, no watermark.**

Record interactive product demos, export one HTML file, host anywhere. No watermark, no seats, no servers.

[![License: MIT](https://img.shields.io/badge/license-MIT-6d5efc.svg)](LICENSE)
[![CI](https://github.com/Mohammed-H-Faruki/clicktour/actions/workflows/ci.yml/badge.svg)](https://github.com/Mohammed-H-Faruki/clicktour/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Mohammed-H-Faruki/clicktour?color=6d5efc)](https://github.com/Mohammed-H-Faruki/clicktour/releases/latest)
[![Stars](https://img.shields.io/github/stars/Mohammed-H-Faruki/clicktour?style=flat&color=6d5efc)](https://github.com/Mohammed-H-Faruki/clicktour/stargazers)

<img src="docs/demo.gif" width="800" alt="Recording a demo of a CRM app with Clicktour, blurring an email and phone number, then exporting one HTML file that plays the demo">

<sub>Recorded on the <a href="https://mohammed-h-faruki.github.io/clicktour/sandbox/">Pipewise sandbox</a>, then edited and exported with Clicktour itself. <a href="docs/demo.mp4">Watch as video</a>.</sub>

</div>

## Install

1. Download `clicktour-v0.1.0.zip` from the [latest release](https://github.com/Mohammed-H-Faruki/clicktour/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder. Pin Clicktour to your toolbar.

**[Try recording a tour on our sandbox →](https://mohammed-h-faruki.github.io/clicktour/sandbox/)** Pipewise is a fictional CRM made for practice: hash-routed screens, a modal form, and fake contact details to blur.

**[▶ Try the live demo, no install](https://mohammed-h-faruki.github.io/clicktour/)**: click through a demo made with Clicktour, right in your browser.

## Why this exists

Arcade charges $50 per seat per month just to remove its watermark, and Supademo and Storylane only export real HTML demos on $350–625/mo plans. An interactive demo is a set of screenshots, a few hotspots and some text, so you should be able to make one for free, keep it on your own machine, and host it anywhere.

## Features

- **Record by clicking.** Press Start, use your product like a user would. Every click becomes a step, paired with a screenshot taken _before_ the click.
- **Edit in place.** Drag hotspots (resize them, or hide the dot and keep just the tooltip), write tooltips, reorder or duplicate steps, zoom 1–3× on the action, pick an accent color, undo deletes. Zoom the canvas in, out, or to fit.
- **Tooltips that stay out of the way.** Auto places each tooltip beside the button it points to, never over it. Or pick a side, drag it anywhere, or make it translucent.
- **Draw on steps.** Boxes, circles, text labels and freehand lines, burned into the export. Drag any drawing or blur to move it.
- **Transitions.** Fade, slide, zoom or none on each step, with an adjustable length (or apply one to all steps).
- **Redact for real.** Draw boxes over emails, names or keys. They are pixelated into the image pixels on export, not hidden with CSS.
- **One HTML file.** Export a single self-contained file (images, an ~8 KB player and styles inline). Open it, email it, or drop it on any static host.
- **Export video.** Record the demo to MP4 (WebM where MP4 isn't available) right in the browser: the same length for every slide, or a timer per slide.
- **Embed anywhere.** Copy a responsive `<iframe>` snippet for your landing page, docs or help center. No framework, no script tag.
- **Keep editing later.** Save a `.clicktour.json` project file and import it back on any machine.
- **Clean recordings.** Repeated clicks merge into one step, form-field clicks collapse into the next step (optional), dropdown tooltips read like "Choose stage: Qualified", and Clicktour offers to blur anything that looks like an email or phone number.
- **Works on real apps.** Single-page apps, multi-page flows, scrolling pages, same- and cross-origin iframes, and high-DPI screens. Shortcut: <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>.

## Clicktour vs paid tools

|               | **Clicktour**               | Arcade               | Supademo                        | Storylane                     |
| ------------- | --------------------------- | -------------------- | ------------------------------- | ----------------------------- |
| Price         | **Free (MIT)**              | $50/seat/mo (Growth) | $38–50/creator/mo               | $40/mo, HTML from $500/mo     |
| Seats         | **Unlimited**               | Per seat             | Per creator                     | Per seat                      |
| Watermark     | **Never**                   | On free plan         | On free plan                    | On free plan                  |
| Hosting       | **Anywhere: one HTML file** | Their cloud          | Their cloud (HTML on Business+) | Their cloud (HTML on Growth+) |
| Data location | **Your browser only**       | Their servers        | Their servers                   | Their servers                 |

Prices from the vendors' public pricing pages as of December 2026. They change; check before you quote them.

## What leaves your computer

Nothing, unless you ask. Clicktour has no servers, no accounts, no analytics and no telemetry. Recordings live in your browser's extension storage until you delete them.

- **Check for updates** (popup → ⚙) is the only network request Clicktour makes, and only when you click it: it asks GitHub's public API for the latest release. Nothing about you or your demos is sent.

- **Permissions.** Clicktour asks for access to all sites (`<all_urls>`) because Chrome requires it to screenshot a tab and to re-attach the recorder after you navigate to another page or domain. The recording script is only injected into the one tab you are recording, only while you record, and is removed when you finish.
- **What the recorder reads.** Click positions and the visible label of the element you clicked (for example "Save"). It never reads what you type into fields.
- **What an export contains.** Screenshots with your redactions burned in, hotspot positions, your tooltip text, the title and accent color. Page URLs, page titles, element positions and the original unredacted screenshots are left out.

The exported file only contains what you see in Preview. Check it there before you share.

## FAQ

**Does it work in Firefox or Safari?**
Not yet. v0.1 is Chrome and Chromium browsers (Edge, Brave, Arc). Firefox is on the roadmap.

**Can I export a video?**
Yes: **Export video** in the editor. It records in real time in your browser, so keep the tab visible until it finishes. GIF export is on the roadmap.

**How do I update?**
Until Clicktour is on the Chrome Web Store, Chrome can't update an unpacked extension by itself. Open the popup → ⚙ → **Check for updates**, download the zip, unzip it over your Clicktour folder, then click **Reload Clicktour**. Your demos stay saved.

**How big are exported files?**
Screenshots are scaled to 1600 px wide and saved as WebP, so a step is roughly 35–50 KB for a typical app screen (the 5-step demo above is 185 KB in total). Busy, photo-heavy screens are larger.

**Can I edit a demo after exporting it?**
Exported HTML is for viewers. To keep editing, keep the demo in Clicktour or save the `.clicktour.json` project file and import it later.

**Is it really free?**
Yes. MIT licensed, no paid tier, no "pro" features, no watermark.

**How does it compare to other open-source tools?**
[Fable](https://github.com/sharefable/app) is a full platform that needs a backend with Auth0 and ships analytics. [Stepshots](https://github.com/hauju/stepshots) is a CLI that records scripted selectors for a hosted service. [OpenShowcase](https://github.com/rustrak/openshowcase) plays demos through a React or Vue component. [Frameway](https://github.com/NicholasMicali/frameway) is the closest and adds video steps; its exports keep the full original recording and it has no redaction. Clicktour focuses on one thing: a small, private, single-file export you can put anywhere.

## Roadmap

- GIF export
- Typing steps (show text being entered)
- Chrome Web Store listing
- Firefox support
- Branching and chapters
- Custom fonts and themes

Ideas and bugs: [open an issue](https://github.com/Mohammed-H-Faruki/clicktour/issues).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and pick a [good first issue](https://github.com/Mohammed-H-Faruki/clicktour/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). See [TESTING.md](TESTING.md) for what is tested and how.

## License

[MIT](LICENSE) © Mohammed H. Faruki and Clicktour contributors.

[![Star History Chart](https://api.star-history.com/svg?repos=Mohammed-H-Faruki/clicktour&type=Date)](https://star-history.com/#Mohammed-H-Faruki/clicktour&Date)
