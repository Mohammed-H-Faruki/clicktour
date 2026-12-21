import { describe, expect, it } from 'vitest';
import { autoPlacement, clampOpacity, placementFor, tipStyle } from '../src/core/tooltip';

describe('autoPlacement', () => {
  it('puts the tooltip beside a top-right button, not below it over the content', () => {
    // "View deals" in the screenshot: top right corner.
    expect(autoPlacement({ x: 0.9, y: 0.08 }, { x: 0.83, y: 0.05, w: 0.14, h: 0.06 })).toBe('left');
  });

  it('picks the roomier side for a button on the left', () => {
    expect(autoPlacement({ x: 0.1, y: 0.5 }, { x: 0.05, y: 0.48, w: 0.1, h: 0.04 })).toBe('right');
  });

  it('falls back to below or above for full-width elements', () => {
    const wide = { x: 0.02, y: 0.1, w: 0.96, h: 0.05 };
    expect(autoPlacement({ x: 0.5, y: 0.12 }, wide)).toBe('below');
    expect(autoPlacement({ x: 0.5, y: 0.92 }, { ...wide, y: 0.9 })).toBe('above');
  });

  it('works without a target box and with no click', () => {
    expect(['left', 'right']).toContain(autoPlacement({ x: 0.5, y: 0.5 }, null));
    expect(autoPlacement(null, null)).toBe('center');
  });

  it('never covers the clicked element even when nothing fits well', () => {
    const huge = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    expect(['below', 'above', 'left', 'right']).toContain(autoPlacement({ x: 0.5, y: 0.5 }, huge));
  });
});

describe('placementFor', () => {
  const click = { x: 0.5, y: 0.5 };
  it('honours a chosen side, a custom spot, and auto', () => {
    expect(placementFor({ click, tipPos: 'above' })).toBe('above');
    expect(placementFor({ click, tipPos: 'custom', tipAt: { x: 0.2, y: 0.2 } })).toBe('custom');
    expect(placementFor({ click, tipPos: 'custom' })).not.toBe('custom'); // no spot yet: auto
    expect(placementFor({ click: null })).toBe('center');
    expect(placementFor({ click: null, tipPos: 'custom', tipAt: { x: 0.1, y: 0.9 } })).toBe(
      'custom',
    );
  });
});

describe('tipStyle', () => {
  it('anchors a side tooltip at the hotspot height', () => {
    const { style, arrow } = tipStyle({ click: { x: 0.8, y: 0.25 } }, 'left');
    expect(style).toMatchObject({
      right: '20.000%',
      top: '25.000%',
      transform: 'translateY(-25.000%)',
    });
    expect(arrow).toBe('25.000%');
  });

  it('keeps a custom tooltip inside the stage', () => {
    const { style } = tipStyle({ click: null, tipPos: 'custom', tipAt: { x: 1.4, y: 0.3 } });
    expect(style).toMatchObject({
      left: '100.000%',
      top: '30.000%',
      transform: 'translate(-100.000%, -30.000%)',
    });
  });
});

describe('clampOpacity', () => {
  it('defaults to solid and never goes fully clear', () => {
    expect(clampOpacity(undefined)).toBe(1);
    expect(clampOpacity(0)).toBe(0.35);
    expect(clampOpacity(0.7)).toBe(0.7);
  });
});
