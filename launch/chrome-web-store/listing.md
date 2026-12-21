# Chrome Web Store listing (for later submission)

## Name
Clicktour: interactive demo recorder

## Short description (≤132 chars)
Record interactive product demos and export one HTML file. Free, open source, 100% local. No watermark, no account.

## Category
Productivity

## Language
English

## Detailed description
Clicktour turns a click-through of your product into an interactive demo that anyone can play in a browser.

• Record: press Start and use your product. Every click becomes a step with a screenshot.
• Edit: write tooltips, drag hotspots, reorder steps, zoom in on the action, pick your accent color.
• Redact: draw boxes over emails, names or keys. They are pixelated into the image when you export.
• Export: one self-contained HTML file. Host it anywhere, email it, or embed it with an iframe.

Free and open source (MIT). No account, no watermark, no seats. Clicktour has no servers: your recordings stay in your browser and nothing is sent anywhere.

Source code: https://github.com/Mohammed-H-Faruki/clicktour

## Single purpose
Clicktour records clicks and screenshots in a tab the user chooses and turns them into an interactive demo file the user can edit and export.

## Permission justifications

- **activeTab**: lets the user start a recording on the current tab from the toolbar button or keyboard shortcut.
- **scripting**: injects the click recorder into the tab being recorded, only while recording.
- **storage**: saves recordings and edits locally in the browser.
- **unlimitedStorage**: recordings contain screenshots and can exceed the default storage quota.
- **Host permission `<all_urls>`**: required by Chrome to take screenshots of the recorded tab (`tabs.captureVisibleTab`) and to re-attach the recorder after the user navigates to another page or domain during a recording. The recorder never runs on tabs the user is not recording.

## Remote code
No. All code is packaged in the extension.

## Data usage / privacy practices
Clicktour does not collect or transmit any user data. Nothing is sent to the developer or third parties. Certify: does not sell data, does not use data for unrelated purposes, does not use data for creditworthiness.

Privacy policy URL: https://github.com/Mohammed-H-Faruki/clicktour#what-leaves-your-computer

## Image assets in this folder

| File | Size | Use |
|---|---|---|
| `screenshot-1-editor.png` | 1280×800 | Screenshot |
| `screenshot-2-redact.png` | 1280×800 | Screenshot |
| `screenshot-3-player.png` | 1280×800 | Screenshot |
| `promo-small-440x280.png` | 440×280 | Small promo tile |
| `marquee-1400x560.png` | 1400×560 | Marquee promo tile |
| `src/extension/static/icons/icon-128.png` | 128×128 | Store icon |
