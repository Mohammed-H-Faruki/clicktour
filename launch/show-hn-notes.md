# Show HN: notes only (write the post yourself)

Bullet notes, not a finished post. HN rejects polished marketing; write it in your own words.

## Title options (keep under 80 chars, start with "Show HN:")

- Show HN: Clicktour – open-source Arcade alternative, exports one HTML file
- Show HN: Record interactive product demos as a single self-contained HTML file
- Show HN: A local-only Chrome extension for click-through product demos

## Link

- Post the live demo, not the repo: https://mohammed-h-faruki.github.io/clicktour/ (try it in 10 seconds, no install, no signup)
- Repo goes in the first comment.

## What to emphasize

- The problem in one line: Arcade is $50/seat/mo to drop the watermark; HTML export on Supademo/Storylane sits on $350–625/mo plans.
- The output is one file: screenshots + ~8 KB player inline. Host it anywhere, works offline, no third-party script on your landing page.
- Privacy: no server at all. Redaction is burned into pixels on export; exports drop URLs/page titles.
- Technical bits HN likes: screenshot is taken *before* the click (keeps a fresh frame, refreshed on DOM mutation/scroll, throttled to Chrome's 2 captures/sec); click coords stored as fractions so high-DPI just works; iframes handled by forwarding clicks up through each frame; JSON escaped so tooltip text can't break out of `<script>`.
- The README demo was made with the tool (dogfooding), and a Playwright script re-records it end to end.
- MIT, no paid tier planned.

## Anticipated questions

- "Why not just a video/GIF?" → interactive = viewer controls pace, text is real text, smaller than video, hotspots show where to click.
- "Why `<all_urls>`?" → Chrome needs it for captureVisibleTab and to re-inject after navigation; script only runs in the recorded tab while recording. Be ready to show the code (src/extension/background.ts).
- "Firefox?" → roadmap; MV3 differences in captureVisibleTab permissions.
- "How is this different from Frameway / OpenShowcase?" → be generous: Frameway has video steps; Clicktour focuses on redaction + one small file + no framework.
- "Business model?" → none. It's a tool I wanted; applying to Claude for Open Source is fine to mention if asked, don't lead with it.
- "File size?" → WebP at 1600px, ~37 KB/step measured on the sample app (5 steps = 185 KB).
- "Not on the Web Store?" → v0.1 is load-unpacked; store listing submitted/pending.

## What not to say

- No "revolutionary", "game-changer", superlatives, or star asks.
- Don't bash Arcade/Supademo; they're good products, just priced for teams.
- Don't claim things TESTING.md hasn't verified (manual checklist must be done first).
- Don't post on a weekend evening; aim for a weekday morning US Eastern. Stay in the thread for the first 2–3 hours.
