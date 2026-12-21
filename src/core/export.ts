import type { Demo, PlayerDemo } from './types';

export const REPO_URL = 'https://github.com/Mohammed-H-Faruki/clicktour';

/**
 * Keeps only what the player needs. Page URLs, page titles, element boxes and blur rects
 * stay on the user's machine; `images` must already have blurs burned in.
 */
export function toPlayerDemo(demo: Demo, images: string[]): PlayerDemo {
  return {
    title: demo.title,
    accent: demo.accent,
    steps: demo.steps.map((s, i) => ({
      image: images[i] ?? s.image,
      width: s.width,
      height: s.height,
      click: s.click,
      tooltip: s.tooltip,
      zoom: s.zoom,
      dotSize: s.dotSize,
      hideDot: s.hideDot,
      transition: s.transition,
      target: s.target,
      tipPos: s.tipPos,
      tipAt: s.tipAt,
      tipOpacity: s.tipOpacity,
    })),
  };
}

/** JSON that is safe inside a <script> element: nothing in it can close the tag. */
export function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return slug || 'demo';
}

/** One self-contained HTML file: screenshots, player code and styles all inline. */
export function buildStandaloneHtml(demo: PlayerDemo, playerJs: string): string {
  const title = escapeHtml(demo.title || 'Interactive demo');
  const js = playerJs.replace(/<\/(script)/gi, '<\\/$1');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Clicktour">
<title>${title}</title>
<!-- Made with Clicktour, the free, open-source interactive demo builder: ${REPO_URL} -->
<style>
html,body{margin:0;min-height:100%;background:#f4f5fa}
body{display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box}
#clicktour{width:100%;max-width:1200px}
html.ct-embedded,html.ct-embedded body{background:transparent}
html.ct-embedded body{display:block;min-height:0;padding:2px 2px 4px}
html.ct-embedded #clicktour{max-width:none}
</style>
</head>
<body>
<div id="clicktour"></div>
<script type="application/json" id="clicktour-data">${safeJsonForScript(demo)}</script>
<script>${js}</script>
</body>
</html>
`;
}

/** Iframe snippet for embedding an exported file that the user hosts next to their page. */
export function embedSnippet(
  fileName: string,
  width: number,
  height: number,
  title = 'Interactive demo',
): string {
  // Extra height covers the progress bar under the screenshot.
  const ratio = `${width} / ${Math.round(height + width * 0.02)}`;
  return `<iframe src="${escapeHtml(fileName)}" title="${escapeHtml(title)}" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:${ratio};border:0;color-scheme:normal"></iframe>`;
}
