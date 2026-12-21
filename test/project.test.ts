import { describe, expect, it } from 'vitest';
import { createDemo, stepFromCapture } from '../src/core/model';
import { parseProject, serializeProject } from '../src/core/project';

const img = 'data:image/jpeg;base64,AAAA';
const demo = () => {
  const d = createDemo('Backup me');
  d.steps.push(
    stepFromCapture({
      image: img,
      width: 2560,
      height: 1600,
      clientX: 100,
      clientY: 100,
      viewportWidth: 1280,
      viewportHeight: 800,
      targetRect: null,
      label: 'Go',
      url: 'https://x.test',
      pageTitle: 'X',
    }),
  );
  d.steps[0].blurs.push({ x: 0.1, y: 0.1, w: 0.2, h: 0.2 });
  return d;
};
const wrap = (d: unknown) => JSON.stringify({ format: 'clicktour-project', version: 1, demo: d });

describe('project files', () => {
  it('round-trips with fresh ids', () => {
    const d = demo();
    const back = parseProject(serializeProject(d), 9);
    expect(back.id).not.toBe(d.id);
    expect(back.steps[0].id).not.toBe(d.steps[0].id);
    expect(back).toMatchObject({ title: 'Backup me', accent: d.accent, updatedAt: 9 });
    expect(back.steps[0]).toMatchObject({
      image: img,
      click: d.steps[0].click,
      blurs: d.steps[0].blurs,
    });
  });

  it('rejects files that are not projects', () => {
    expect(() => parseProject('nope')).toThrow(/not a Clicktour project/);
    expect(() => parseProject('{"format":"other"}')).toThrow(/not a Clicktour project/);
    expect(() =>
      parseProject(JSON.stringify({ format: 'clicktour-project', version: 99, demo: {} })),
    ).toThrow(/newer Clicktour/);
  });

  it('rejects unsafe or broken steps', () => {
    const bad = (s: Record<string, unknown>) =>
      wrap({ ...demo(), steps: [{ ...demo().steps[0], ...s }] });
    expect(() => parseProject(bad({ image: 'javascript:alert(1)' }))).toThrow(/screenshot/);
    expect(() => parseProject(bad({ image: 'https://evil.test/x.png' }))).toThrow(/screenshot/);
    expect(() => parseProject(bad({ width: -1 }))).toThrow(/size/);
    expect(() => parseProject(bad({ click: { x: 'a', y: 1 } }))).toThrow(/hotspot/);
  });

  it('clamps and defaults sloppy values', () => {
    const d = { ...demo(), accent: 'red; background:url(x)', title: '' };
    d.steps[0] = { ...d.steps[0], zoom: 50, click: { x: 4, y: -2 }, tooltip: 'x'.repeat(5000) };
    const p = parseProject(wrap(d));
    expect(p.accent).toBe('#6d5efc');
    expect(p.title).toBe('Imported demo');
    expect(p.steps[0]).toMatchObject({ zoom: 3, click: { x: 1, y: 0 } });
    expect(p.steps[0].tooltip).toHaveLength(1000);
  });
});

describe('drawings in project files', () => {
  it('keeps valid drawings and sanitizes colors and sizes', () => {
    const d = demo();
    (d.steps[0] as unknown as Record<string, unknown>).annotations = [
      { kind: 'rect', x: 0.1, y: 0.1, w: 0.2, h: 0.1, color: '#22c55e' },
      { kind: 'ellipse', x: 0.5, y: 0.5, w: 2, h: 0.1, color: 'url(javascript:x)' },
      { kind: 'text', x: 0.3, y: 0.3, text: 'Look here', color: '#000', size: 0.04 },
      {
        kind: 'pen',
        points: [
          { x: 0, y: 0 },
          { x: 0.5, y: 0.5 },
        ],
        color: '#00f',
      },
    ];
    const a = parseProject(wrap(d)).steps[0].annotations ?? [];
    expect(a.map((x) => x.kind)).toEqual(['rect', 'ellipse', 'text', 'pen']);
    expect(a[1]).toMatchObject({ w: 1, color: '#ef4444' });
    expect(a[2]).toMatchObject({ text: 'Look here', size: 0.04 });
  });

  it('rejects unknown drawing kinds', () => {
    const d = demo();
    (d.steps[0] as unknown as Record<string, unknown>).annotations = [{ kind: 'script' }];
    expect(() => parseProject(wrap(d))).toThrow(/drawing/);
  });
});
