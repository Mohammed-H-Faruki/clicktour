import { describe, expect, it } from 'vitest';
import {
  buildStandaloneHtml,
  embedSnippet,
  escapeHtml,
  safeJsonForScript,
  slugify,
  toPlayerDemo,
} from '../src/core/export';
import { createDemo, stepFromCapture } from '../src/core/model';

const demoWithStep = () => {
  const d = createDemo('Q3 <Report> & “more”');
  d.steps.push(
    stepFromCapture({
      image: 'data:original',
      width: 100,
      height: 50,
      clientX: 10,
      clientY: 10,
      viewportWidth: 100,
      viewportHeight: 50,
      targetRect: null,
      label: 'Go',
      url: 'https://secret.internal/admin?token=abc',
      pageTitle: 'Admin',
    }),
  );
  d.steps[0].blurs.push({ x: 0, y: 0, w: 0.5, h: 0.5 });
  return d;
};

describe('toPlayerDemo', () => {
  it('drops private fields and uses the redacted images', () => {
    const p = toPlayerDemo(demoWithStep(), ['data:redacted']);
    const json = JSON.stringify(p);
    expect(p.steps[0].image).toBe('data:redacted');
    expect(json).not.toContain('secret.internal');
    expect(json).not.toContain('data:original');
    expect(json).not.toContain('blurs');
    expect(Object.keys(p.steps[0]).sort()).toEqual([
      'click',
      'dotSize',
      'height',
      'hideDot',
      'image',
      'target',
      'tipAt',
      'tipOpacity',
      'tipPos',
      'tooltip',
      'transition',
      'width',
      'zoom',
    ]);
  });
});

describe('safeJsonForScript', () => {
  it('cannot close the script tag and round-trips', () => {
    const value = { t: '</script><script>alert(1)</script> & \u2028' };
    const out = safeJsonForScript(value);
    expect(out).not.toMatch(/<|>/);
    expect(JSON.parse(out)).toEqual(value);
  });
});

describe('buildStandaloneHtml', () => {
  const player = toPlayerDemo(demoWithStep(), ['data:redacted']);

  it('produces one self-contained file', () => {
    const html = buildStandaloneHtml(player, 'console.log("player")');
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<title>Q3 &lt;Report&gt; &amp; “more”</title>');
    expect(html).toContain('id="clicktour-data"');
    expect(html).toContain('console.log("player")');
    expect(html).not.toMatch(/<script[^>]+src=/);
    expect(html).not.toMatch(/<link[^>]+href=/);
  });

  it('escapes a closing script tag inside the player code', () => {
    const html = buildStandaloneHtml(player, 'const s = "</script>";');
    expect(html).toContain('const s = "<\\/script>";');
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });

  it('keeps the data parseable', () => {
    const html = buildStandaloneHtml(player, '');
    const json = html.match(/id="clicktour-data">(.*?)<\/script>/s)?.[1] ?? '';
    expect(JSON.parse(json)).toEqual(player);
  });
});

describe('slugify', () => {
  it('makes file-name-safe slugs', () => {
    expect(slugify('Create a Q3 Report!')).toBe('create-a-q3-report');
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu');
    expect(slugify('***')).toBe('demo');
    expect(slugify('a'.repeat(100))).toHaveLength(60);
  });
});

describe('embedSnippet', () => {
  it('builds a responsive, escaped iframe', () => {
    const s = embedSnippet('my "demo".html', 1600, 1000);
    expect(s).toContain('src="my &quot;demo&quot;.html"');
    expect(s).toContain('aspect-ratio:1600 / 1032');
    expect(s).toContain('loading="lazy"');
  });
});

describe('escapeHtml', () => {
  it('escapes all five special characters', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
