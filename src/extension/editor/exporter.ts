import { buildStandaloneHtml, embedSnippet, slugify, toPlayerDemo } from '../../core/export';
import type { Demo, PlayerDemo } from '../../core/types';
import { bakeStep } from './bake';

export async function bakeDemo(demo: Demo): Promise<PlayerDemo> {
  const images = await Promise.all(demo.steps.map((s) => bakeStep(s)));
  return toPlayerDemo(demo, images);
}

export async function exportHtml(demo: Demo): Promise<string> {
  const playerJs = await (await fetch(chrome.runtime.getURL('player.js'))).text();
  const html = buildStandaloneHtml(await bakeDemo(demo), playerJs);
  const name = `${slugify(demo.title)}.html`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return name;
}

export function embedCode(demo: Demo): string {
  const first = demo.steps[0];
  return embedSnippet(
    `${slugify(demo.title)}.html`,
    first?.width ?? 16,
    first?.height ?? 10,
    demo.title,
  );
}
