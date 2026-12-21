> DRAFT, do not post. r/SaaS is strict about self-promotion; lead with the useful part.

**Title:** Interactive demos on your landing page without a $500/mo plan: how I do it now

Interactive demos convert well on landing pages, but the tools price them for sales teams: per seat, watermark on free, HTML export on the top tiers.

What I do now: record the flow with Clicktour (free, open source Chrome extension I built), blur customer data, export a single HTML file and embed it with a plain iframe. No third-party script on the landing page, no seat count, and it loads fast because it's just a few WebP images and an 8 KB player.

Example on a landing page: https://mohammed-h-faruki.github.io/clicktour/
Repo (MIT): https://github.com/Mohammed-H-Faruki/clicktour

Honest limits for v0.1: Chrome only, no analytics on who viewed the demo (by design), no video steps yet.
