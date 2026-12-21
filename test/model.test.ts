import { describe, expect, it } from 'vitest';
import {
  cleanLabel,
  createDemo,
  defaultTooltip,
  isUsableRect,
  moveStep,
  removeStep,
  stepFromCapture,
  updateStep,
} from '../src/core/model';
import type { Capture } from '../src/core/types';

const capture = (over: Partial<Capture> = {}): Capture => ({
  image: 'data:image/jpeg;base64,AAAA',
  width: 2560,
  height: 1600,
  clientX: 640,
  clientY: 200,
  viewportWidth: 1280,
  viewportHeight: 800,
  targetRect: { left: 600, top: 180, width: 80, height: 40 },
  label: 'Save changes',
  url: 'https://app.example.com/settings',
  pageTitle: 'Settings',
  ...over,
});

describe('createDemo', () => {
  it('starts empty with an accent and timestamps', () => {
    const d = createDemo('Onboarding', 42);
    expect(d).toMatchObject({ title: 'Onboarding', createdAt: 42, updatedAt: 42, steps: [] });
    expect(d.accent).toMatch(/^#/);
    expect(d.id).not.toBe(createDemo().id);
  });
});

describe('labels and tooltips', () => {
  it('collapses whitespace and truncates', () => {
    expect(cleanLabel('  Save\n\n  changes ')).toBe('Save changes');
    expect(cleanLabel('x'.repeat(60))).toHaveLength(40);
    expect(cleanLabel('x'.repeat(60)).endsWith('…')).toBe(true);
    expect(cleanLabel(undefined)).toBe('');
  });

  it('writes a helpful default tooltip', () => {
    expect(defaultTooltip('Save')).toBe('Click “Save”');
    expect(defaultTooltip('   ')).toBe('Click here');
  });
});

describe('stepFromCapture', () => {
  it('stores the click and target as fractions of the viewport', () => {
    const s = stepFromCapture(capture(), 7);
    expect(s.click).toEqual({ x: 0.5, y: 0.25 });
    expect(s.target).toEqual({ x: 600 / 1280, y: 180 / 800, w: 80 / 1280, h: 40 / 800 });
    expect(s).toMatchObject({ tooltip: 'Click “Save changes”', zoom: 1, blurs: [], createdAt: 7 });
  });

  it('clamps clicks outside the viewport and handles a missing target', () => {
    const s = stepFromCapture(capture({ clientX: -5, clientY: 9999, targetRect: null }));
    expect(s.click).toEqual({ x: 0, y: 1 });
    expect(s.target).toBeNull();
  });

  it('survives a zero-size viewport', () => {
    const s = stepFromCapture(capture({ viewportWidth: 0, viewportHeight: 0 }));
    expect(s.click).toEqual({ x: 1, y: 1 });
  });
});

describe('step list edits', () => {
  const steps = ['a', 'b', 'c', 'd'].map((id) => ({ ...stepFromCapture(capture()), id }));
  const ids = (xs: { id: string }[]) => xs.map((s) => s.id).join('');

  it('moves steps forward and back without mutating', () => {
    expect(ids(moveStep(steps, 0, 2))).toBe('bcad');
    expect(ids(moveStep(steps, 3, 0))).toBe('dabc');
    expect(ids(steps)).toBe('abcd');
  });

  it('ignores out-of-range moves', () => {
    expect(ids(moveStep(steps, 0, 9))).toBe('abcd');
    expect(ids(moveStep(steps, -1, 0))).toBe('abcd');
  });

  it('removes and updates by id, clamping zoom', () => {
    expect(ids(removeStep(steps, 'b'))).toBe('acd');
    const updated = updateStep(steps, 'c', { tooltip: 'Hi', zoom: 10 });
    expect(updated[2]).toMatchObject({ tooltip: 'Hi', zoom: 3 });
    expect(updated[0]).toBe(steps[0]);
  });
});

describe('isUsableRect', () => {
  it('rejects accidental tiny drags', () => {
    expect(isUsableRect({ x: 0, y: 0, w: 0.001, h: 0.2 })).toBe(false);
    expect(isUsableRect({ x: 0, y: 0, w: 0.1, h: 0.05 })).toBe(true);
  });
});
