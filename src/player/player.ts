import { clampDot, cleanTransition, tooltipPlacement } from '../core/geometry';
import type { PlayerDemo } from '../core/types';
import css from './player.css';

export interface PlayerHandle {
  go(index: number): void;
  next(): void;
  prev(): void;
  destroy(): void;
  readonly index: number;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  parent?.appendChild(node);
  return node;
}

function injectCss(doc: Document) {
  if (doc.getElementById('ct-player-css')) return;
  const style = doc.createElement('style');
  style.id = 'ct-player-css';
  style.textContent = css;
  doc.head.appendChild(style);
}

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/** Renders an interactive demo into `root`. All text is set with textContent, never as HTML. */
export function mountPlayer(root: HTMLElement, demo: PlayerDemo): PlayerHandle {
  injectCss(root.ownerDocument);
  const steps = demo.steps;
  const player = el('div', 'ct', root);
  player.tabIndex = 0;
  player.setAttribute('role', 'region');
  player.setAttribute('aria-label', `Interactive demo: ${demo.title}`);
  if (demo.accent) player.style.setProperty('--ct-accent', demo.accent);

  const stage = el('div', 'ct-stage', player);
  const progress = el('div', 'ct-progress-bar', el('div', 'ct-progress', player));

  if (!steps.length) {
    stage.style.aspectRatio = '16 / 10';
    el('div', 'ct-empty', stage).textContent = 'This demo has no steps yet.';
    return { go() {}, next() {}, prev() {}, destroy: () => player.remove(), index: 0 };
  }

  // Preload every screenshot so steps switch instantly.
  for (const s of steps) new Image().src = s.image;

  const canvas = el('div', 'ct-canvas', stage);
  const img = el('img', 'ct-img', canvas);
  img.alt = '';
  img.draggable = false;
  const hotspot = el('button', 'ct-hotspot', stage);
  hotspot.type = 'button';
  const tip = el('div', 'ct-tip', stage);
  const text = el('p', 'ct-text', tip);
  text.setAttribute('aria-live', 'polite');
  const nav = el('div', 'ct-nav', tip);
  const count = el('span', 'ct-count', nav);
  const back = el('button', 'ct-btn', nav);
  back.type = 'button';
  back.textContent = 'Back';
  const forward = el('button', 'ct-btn ct-btn-primary', nav);
  forward.type = 'button';
  const end = el('div', 'ct-end', stage);
  end.hidden = true;
  el('p', 'ct-end-title', end).textContent = demo.title || 'That’s the tour';
  const replay = el('button', 'ct-btn ct-btn-primary', end);
  replay.type = 'button';
  replay.textContent = '↺ Replay';

  let index = 0;

  function render() {
    const s = steps[index];
    const last = index === steps.length - 1;
    end.hidden = true;
    stage.style.aspectRatio = `${s.width} / ${s.height}`;
    if (img.getAttribute('src') !== s.image) {
      img.src = s.image;
      const t = cleanTransition(s.transition);
      img.className = 'ct-img';
      img.style.animationDuration = `${t.ms}ms`;
      void img.offsetWidth; // restart the fade-in animation
      if (t.type !== 'none' && t.ms > 0) img.classList.add(`ct-in-${t.type}`);
    }
    const c = s.click;
    canvas.style.transformOrigin = c ? `${pct(c.x)} ${pct(c.y)}` : '50% 50%';
    canvas.style.transform = `scale(${s.zoom || 1})`;

    hotspot.hidden = !c || !!s.hideDot;
    const dot = clampDot(s.dotSize);
    hotspot.style.width = hotspot.style.height = `${dot}px`;
    hotspot.style.margin = `${-dot / 2}px 0 0 ${-dot / 2}px`;
    player.style.setProperty('--ct-dot', `${dot}px`);
    if (c) {
      hotspot.style.left = pct(c.x);
      hotspot.style.top = pct(c.y);
      hotspot.setAttribute('aria-label', `${s.tooltip || 'Continue'} (step ${index + 1})`);
    }

    // Anchor the tooltip at the hotspot and shift it by the same fraction, so it never overflows.
    const place = tooltipPlacement(c);
    tip.className = `ct-tip ct-${place}`;
    const ax = c ? c.x : 0.5;
    tip.style.left = pct(ax);
    tip.style.transform = `translateX(${pct(-ax)})`;
    tip.style.setProperty('--ct-arrow', pct(ax));
    tip.style.top = place === 'below' && c ? pct(c.y) : '';
    tip.style.bottom = place === 'above' && c ? pct(1 - c.y) : place === 'center' ? '16px' : '';
    tip.style.animation = 'none';
    void tip.offsetWidth;
    tip.style.animation = '';

    text.textContent = s.tooltip;
    text.hidden = !s.tooltip;
    count.textContent = `${index + 1} / ${steps.length}`;
    back.hidden = index === 0;
    forward.textContent = last ? 'Finish' : 'Next';
    progress.style.width = pct((index + 1) / steps.length);
  }

  function finish() {
    end.hidden = false;
    progress.style.width = '100%';
    replay.focus({ preventScroll: true });
  }

  const go = (i: number) => {
    index = Math.max(0, Math.min(steps.length - 1, i));
    render();
  };
  const next = () => (index === steps.length - 1 ? finish() : go(index + 1));
  const prev = () => go(index - 1);

  hotspot.addEventListener('click', next);
  forward.addEventListener('click', next);
  back.addEventListener('click', prev);
  replay.addEventListener('click', () => {
    go(0);
    player.focus({ preventScroll: true });
  });
  player.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') next();
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === 'Home') go(0);
    else return;
    e.preventDefault();
  });

  render();
  return {
    go,
    next,
    prev,
    destroy: () => player.remove(),
    get index() {
      return index;
    },
  };
}
