// Injected only into the tab being recorded, only while recording. Reads click positions and
// element labels; never reads what the user types into fields.
import { offsetIntoParent } from '../core/model';
import { findPii } from '../core/pii';
import { isFormField } from '../core/settings';
import { labelFor, tooltipFor } from './labels';
import type { ClickMessage, Message } from './messages';

declare global {
  interface Window {
    __clicktour?: { detach(): void };
  }
}

const INTERACTIVE =
  'a,button,input,select,textarea,label,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=switch],[onclick],[tabindex]';

const send = (m: Message) => chrome.runtime.sendMessage(m).catch(() => {});

/** Stable enough to tell "same element again" from "a different element". */
function keyFor(el: Element, r: DOMRect) {
  const id = el.id || el.getAttribute('name') || '';
  return `${el.tagName}#${id}@${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)}`;
}

/** Boxes of visible text (and field values) that look like emails or phone numbers. */
function piiBoxes() {
  const boxes: { left: number; top: number; width: number; height: number }[] = [];
  const visible = (r: DOMRect) =>
    r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const add = (r: DOMRect) => {
    if (visible(r) && boxes.length < 50)
      boxes.push({ left: r.left - 3, top: r.top - 2, width: r.width + 6, height: r.height + 4 });
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    for (const [s, e] of findPii(n.textContent ?? '')) {
      const range = document.createRange();
      range.setStart(n, s);
      range.setEnd(n, e);
      for (const r of range.getClientRects()) add(r);
    }
  }
  for (const f of document.querySelectorAll<HTMLInputElement>('input:not([type=password])')) {
    if (findPii(f.value).length) add(f.getBoundingClientRect());
  }
  return boxes;
}

const isTop = window.top === window;
let layoutChangedAt = 0;

/** Clicks inside iframes travel up frame by frame, gaining each frame's offset on the way. */
function deliver(msg: ClickMessage) {
  if (isTop) send({ ...msg, viewportWidth: window.innerWidth, viewportHeight: window.innerHeight });
  else window.parent.postMessage({ __clicktour: msg }, '*');
}

if (!window.__clicktour) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const layout = () => {
    layoutChangedAt = Date.now();
    dirty();
  };
  const onFrameMessage = (e: MessageEvent) => {
    const msg = e.data?.__clicktour as ClickMessage | undefined;
    if (msg?.type !== 'ct:click') return;
    // Only accept clicks from a real child frame of this document.
    const frame = [...document.querySelectorAll('iframe, frame')].find(
      (f) => (f as HTMLIFrameElement).contentWindow === e.source,
    ) as HTMLIFrameElement | undefined;
    if (!frame) return;
    const r = frame.getBoundingClientRect();
    deliver({
      ...offsetIntoParent(msg, { left: r.left + frame.clientLeft, top: r.top + frame.clientTop }),
      layoutChangedAt: Math.max(msg.layoutChangedAt, layoutChangedAt),
    });
  };
  const dirty = () => {
    clearTimeout(timer);
    timer = setTimeout(() => send({ type: 'ct:dirty' }), 220);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!e.isTrusted || e.button !== 0) return;
    const hit = e.target instanceof Element ? e.target : null;
    const target = hit?.closest(INTERACTIVE) ?? hit;
    const r = target?.getBoundingClientRect();
    const msg: ClickMessage = {
      type: 'ct:click',
      clientX: e.clientX,
      clientY: e.clientY,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      targetRect: r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null,
      label: target ? labelFor(target) : '',
      tooltip: target ? tooltipFor(target) : undefined,
      pii: isTop ? piiBoxes() : [],
      url: location.href,
      pageTitle: (window.top === window ? document : null)?.title ?? '',
      layoutChangedAt,
      targetKey: target && r ? keyFor(target, r) : undefined,
      field: target
        ? isFormField(
            target.tagName,
            target.getAttribute('type') ?? '',
            (target as HTMLElement).isContentEditable,
          )
        : false,
    };
    if (target instanceof HTMLSelectElement) {
      // The native list may cover the page: hold screenshots, and record the click once a
      // choice is made so the tooltip names the chosen option.
      send({ type: 'ct:hold', on: true });
      const done = () => {
        target.removeEventListener('change', done);
        target.removeEventListener('blur', done);
        send({ type: 'ct:hold', on: false });
        deliver({ ...msg, tooltip: tooltipFor(target) });
      };
      target.addEventListener('change', done);
      target.addEventListener('blur', done);
      return;
    }
    deliver(msg);
  };

  const observer = new MutationObserver(dirty);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true,
  });
  document.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('scroll', layout, { capture: true, passive: true });
  window.addEventListener('resize', layout);
  window.addEventListener('message', onFrameMessage);

  const onMessage = (m: Message) => {
    if (m.type === 'ct:detach') window.__clicktour?.detach();
  };
  chrome.runtime.onMessage.addListener(onMessage);

  window.__clicktour = {
    detach() {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('scroll', layout, true);
      window.removeEventListener('resize', layout);
      window.removeEventListener('message', onFrameMessage);
      chrome.runtime.onMessage.removeListener(onMessage);
      delete window.__clicktour;
    },
  };
  dirty();
}
