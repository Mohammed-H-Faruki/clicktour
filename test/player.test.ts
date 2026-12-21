// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { PlayerDemo } from '../src/core/types';
import { mountPlayer } from '../src/player/player';

const demo = (): PlayerDemo => ({
  title: 'Create a report',
  accent: '#ff0066',
  steps: [
    {
      image: 'data:a',
      width: 1600,
      height: 1000,
      click: { x: 0.2, y: 0.3 },
      tooltip: 'One',
      zoom: 1,
    },
    {
      image: 'data:b',
      width: 1600,
      height: 1000,
      click: { x: 0.8, y: 0.9 },
      tooltip: 'Two',
      zoom: 2,
    },
    { image: 'data:c', width: 1600, height: 1000, click: null, tooltip: 'Done!', zoom: 1 },
  ],
});

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const press = (key: string) =>
  $('.ct').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

describe('mountPlayer', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('renders the first step with its tooltip, counter and accent', () => {
    mountPlayer($('#root'), demo());
    expect($('.ct-text').textContent).toBe('One');
    expect($('.ct-count').textContent).toBe('1 / 3');
    expect($<HTMLImageElement>('.ct-img').getAttribute('src')).toBe('data:a');
    expect($('.ct').style.getPropertyValue('--ct-accent')).toBe('#ff0066');
    expect($('.ct-hotspot').style.left).toBe('20%');
    expect($('.ct-tip').className).toContain('ct-right'); // auto: beside the hotspot, room on the right
    expect($<HTMLButtonElement>('.ct-nav .ct-btn').hidden).toBe(true);
  });

  it('advances on hotspot click, zooms around the hotspot, and moves the tip to the roomier side', () => {
    const p = mountPlayer($('#root'), demo());
    $('.ct-hotspot').click();
    expect(p.index).toBe(1);
    expect($('.ct-canvas').style.transform).toBe('scale(2)');
    expect($('.ct-canvas').style.transformOrigin).toBe('80% 90%');
    expect($('.ct-tip').className).toContain('ct-left');
  });

  it('hides the hotspot on steps without a click and finishes with replay', () => {
    const p = mountPlayer($('#root'), demo());
    p.go(2);
    expect($('.ct-hotspot').hidden).toBe(true);
    expect($('.ct-btn-primary').textContent).toBe('Finish');
    $('.ct-btn-primary').click();
    expect($('.ct-end').hidden).toBe(false);
    $<HTMLButtonElement>('.ct-end .ct-btn').click();
    expect(p.index).toBe(0);
    expect($('.ct-end').hidden).toBe(true);
  });

  it('supports the keyboard', () => {
    const p = mountPlayer($('#root'), demo());
    press('ArrowRight');
    press('ArrowRight');
    expect(p.index).toBe(2);
    press('ArrowLeft');
    expect(p.index).toBe(1);
    press('Home');
    expect(p.index).toBe(0);
  });

  it('treats tooltip text as text, not HTML', () => {
    const d = demo();
    d.steps[0].tooltip = '<img src=x onerror="alert(1)">';
    d.title = '<b>x</b>';
    mountPlayer($('#root'), d);
    expect($('.ct-text').textContent).toBe('<img src=x onerror="alert(1)">');
    expect(document.querySelector('.ct-text img')).toBeNull();
    expect(document.querySelector('.ct-end b')).toBeNull();
  });

  it('shows a message for an empty demo and cleans up on destroy', () => {
    const p = mountPlayer($('#root'), { title: 'x', accent: '', steps: [] });
    expect($('.ct-empty').textContent).toContain('no steps');
    p.destroy();
    expect(document.querySelector('.ct')).toBeNull();
  });
});

describe('dot size and hidden dot', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('sizes the dot and keeps it centered', () => {
    const d = demo();
    d.steps[0].dotSize = 48;
    mountPlayer($('#root'), d);
    expect($('.ct-hotspot').style.width).toBe('48px');
    expect($('.ct-hotspot').style.margin).toBe('-24px 0px 0px -24px');
  });

  it('hides the dot but still anchors the tooltip at the spot', () => {
    const d = demo();
    d.steps[0].hideDot = true;
    mountPlayer($('#root'), d);
    expect($('.ct-hotspot').hidden).toBe(true);
    expect($('.ct-tip').className).toContain('ct-right');
    expect($('.ct-tip').style.left).toBe('20%');
    expect($('.ct-tip').style.top).toBe('30%');
    $('.ct-btn-primary').click();
    expect($('.ct-count').textContent).toBe('2 / 3');
  });
});

describe('transitions', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('animates each step with its own transition and length', () => {
    const d = demo();
    d.steps[0].transition = { type: 'slide', ms: 800 };
    d.steps[1].transition = { type: 'none', ms: 300 };
    const p = mountPlayer($('#root'), d);
    const img = $<HTMLImageElement>('.ct-img');
    expect(img.className).toBe('ct-img ct-in-slide');
    expect(img.style.animationDuration).toBe('800ms');
    p.next();
    expect(img.className).toBe('ct-img');
    p.next();
    expect(img.className).toBe('ct-img ct-in-fade');
  });
});

describe('tooltip position and opacity', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('uses a chosen side, a dragged spot, and the opacity', () => {
    const d = demo();
    d.steps[0].tipPos = 'above';
    d.steps[0].tipOpacity = 0.6;
    d.steps[1].tipPos = 'custom';
    d.steps[1].tipAt = { x: 0.25, y: 0.75 };
    const p = mountPlayer($('#root'), d);
    expect($('.ct-tip').className).toContain('ct-above');
    expect($('.ct-tip').style.getPropertyValue('--ct-tip-alpha')).toBe('60%');
    p.next();
    expect($('.ct-tip').className).toContain('ct-custom');
    expect($('.ct-tip').style.left).toBe('25%');
    expect($('.ct-tip').style.top).toBe('75%');
    expect($('.ct-tip').style.getPropertyValue('--ct-tip-alpha')).toBe('100%');
  });

  it('avoids the clicked element when it knows its box', () => {
    const d = demo();
    d.steps[0].click = { x: 0.9, y: 0.08 };
    d.steps[0].target = { x: 0.83, y: 0.05, w: 0.14, h: 0.06 };
    mountPlayer($('#root'), d);
    expect($('.ct-tip').className).toContain('ct-left');
  });
});
