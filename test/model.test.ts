import { describe, expect, it } from 'vitest';
import {
  cleanLabel,
  createDemo,
  defaultTooltip,
  duplicateStep,
  isFrameFresh,
  isRepeatClick,
  isUsableRect,
  moveStep,
  offsetIntoParent,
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

describe('recording edge cases', () => {
  it('maps clicks correctly on high-DPI screens (screenshot pixels ≠ CSS pixels)', () => {
    const s = stepFromCapture(capture({ width: 3840, height: 2400, clientX: 320, clientY: 600 }));
    expect(s.click).toEqual({ x: 0.25, y: 0.75 });
  });

  it('rejects a cached screenshot taken before the last scroll', () => {
    expect(isFrameFresh(1000, 1200)).toBe(false);
    expect(isFrameFresh(1300, 1200)).toBe(true);
  });

  it('translates clicks inside nested iframes into top-page coordinates', () => {
    const inner = {
      clientX: 10,
      clientY: 20,
      targetRect: { left: 5, top: 15, width: 40, height: 10 },
    };
    const mid = offsetIntoParent(inner, { left: 100, top: 200 });
    const top = offsetIntoParent(mid, { left: 7, top: 3 });
    expect(top).toMatchObject({ clientX: 117, clientY: 223 });
    expect(top.targetRect).toEqual({ left: 112, top: 218, width: 40, height: 10 });
    expect(
      offsetIntoParent({ clientX: 1, clientY: 1, targetRect: null }, { left: 1, top: 1 })
        .targetRect,
    ).toBeNull();
  });
});

describe('isRepeatClick', () => {
  const prev = {
    ...stepFromCapture(capture({ targetKey: 'INPUT#name@10,10,200x40' })),
    image: 'data:a',
  };

  it('merges a second click on the same element on the same page', () => {
    expect(isRepeatClick(prev, { image: 'data:b', url: prev.url, targetKey: prev.targetKey })).toBe(
      true,
    );
  });

  it('merges a click whose screenshot is identical to the previous step', () => {
    expect(
      isRepeatClick(prev, { image: 'data:a', url: prev.url, targetKey: 'BUTTON#x@0,0,1x1' }),
    ).toBe(true);
  });

  it('keeps clicks on other elements, other pages, unknown targets, and the first step', () => {
    expect(
      isRepeatClick(prev, { image: 'data:b', url: prev.url, targetKey: 'BUTTON#save@1,1,1x1' }),
    ).toBe(false);
    expect(
      isRepeatClick(prev, {
        image: 'data:b',
        url: 'https://other.test',
        targetKey: prev.targetKey,
      }),
    ).toBe(false);
    expect(isRepeatClick(prev, { image: 'data:b', url: prev.url, targetKey: undefined })).toBe(
      false,
    );
    expect(isRepeatClick(undefined, { image: 'data:a', url: '', targetKey: 'x' })).toBe(false);
  });
});

describe('tooltip override', () => {
  it('prefers a ready-made tooltip from the recorder', () => {
    expect(stepFromCapture(capture({ tooltip: 'Choose stage: Qualified' })).tooltip).toBe(
      'Choose stage: Qualified',
    );
  });
});

describe('PII suggestions', () => {
  it('turns detected text boxes into suggested blurs as fractions', () => {
    const s = stepFromCapture(capture({ pii: [{ left: 128, top: 80, width: 256, height: 40 }] }));
    expect(s.suggestedBlurs).toEqual([{ x: 0.1, y: 0.1, w: 0.2, h: 0.05 }]);
    expect(stepFromCapture(capture()).suggestedBlurs).toEqual([]);
  });
});

describe('duplicateStep', () => {
  it('inserts an independent copy right after the original', () => {
    const steps = ['a', 'b'].map((id) => ({ ...stepFromCapture(capture()), id }));
    steps[0].blurs.push({ x: 0, y: 0, w: 0.1, h: 0.1 });
    const { steps: out, index } = duplicateStep(steps, 'a');
    expect(index).toBe(1);
    expect(out.map((s) => s.id).slice(0, 1)).toEqual(['a']);
    expect(out[2].id).toBe('b');
    expect(out[1].id).not.toBe('a');
    expect(out[1].tooltip).toBe(steps[0].tooltip);
    out[1].blurs.push({ x: 0.5, y: 0.5, w: 0.1, h: 0.1 });
    expect(steps[0].blurs).toHaveLength(1);
  });

  it('does nothing for an unknown id', () => {
    expect(duplicateStep([], 'x')).toEqual({ steps: [], index: -1 });
  });
});
