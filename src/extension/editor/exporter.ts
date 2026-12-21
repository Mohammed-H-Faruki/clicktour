import { buildStandaloneHtml, embedSnippet, slugify, toPlayerDemo } from '../../core/export';
import { serializeProject } from '../../core/project';
import type { Demo, PlayerDemo } from '../../core/types';
import { bakeStep } from './bake';

export async function bakeDemo(demo: Demo): Promise<PlayerDemo> {
  const images = await Promise.all(demo.steps.map((s) => bakeStep(s)));
  return toPlayerDemo(demo, images);
}

export async function exportHtml(demo: Demo): Promise<string> {
  const playerJs = await (await fetch(chrome.runtime.getURL('player.js'))).text();
  const html = buildStandaloneHtml(await bakeDemo(demo), playerJs);
  return download(`${slugify(demo.title)}.html`, html, 'text/html');
}

/** Editable backup. Unlike the HTML export it keeps unredacted screenshots, so share it with care. */
export const exportProject = (demo: Demo) =>
  download(`${slugify(demo.title)}.clicktour.json`, serializeProject(demo), 'application/json');

function download(name: string, text: string, type: string): string {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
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
