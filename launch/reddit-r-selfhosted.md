> DRAFT, do not post. Check r/selfhosted rules (self-promo ratio, flair) before posting.

**Title:** Clicktour: a local-only, open-source alternative to Arcade/Supademo for interactive product demos (exports one HTML file)

I wanted click-through product demos for our docs without sending screenshots of internal dashboards to a SaaS, so I built a Chrome extension that does it locally.

- Record by clicking through your app; every click becomes a step
- Edit hotspots, tooltips, zoom, and blur sensitive data (pixelated into the image on export)
- Export **one self-contained HTML file**: put it on your own nginx, Gitea pages, S3, or an internal wiki
- No server, no account, no telemetry. Recordings stay in browser storage
- MIT licensed

Live demo (made with it): https://mohammed-h-faruki.github.io/clicktour/
Repo: https://github.com/Mohammed-H-Faruki/clicktour

v0.1 is "load unpacked" from the release zip. Feedback on what breaks on your apps is very welcome.
