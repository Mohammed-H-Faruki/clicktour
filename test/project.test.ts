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
