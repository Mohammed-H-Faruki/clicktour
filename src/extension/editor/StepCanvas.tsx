import { useEffect, useRef, useState } from 'preact/hooks';
import {
  appendPoint,
  clamp,
  clamp01,
  clampDot,
  normalizeRect,
  zoomViewport,
} from '../../core/geometry';
import { isUsableRect } from '../../core/model';
import { type Hit, hitTest, moveAnnotation, moveRect } from '../../core/shapes';
import { clampOpacity, tipStyle } from '../../core/tooltip';
import type { Annotation, Point, Rect, Step } from '../../core/types';
import { injectCss } from '../../player/player';

export type Tool = 'hotspot' | 'blur' | 'rect' | 'ellipse' | 'text' | 'pen';

interface Props {
  step: Step;
  tool: Tool;
  accent: string;
  /** Color for new drawings. */
  ink: string;
  onChange: (patch: Partial<Step>) => void;
  /** Editor view zoom: 1 = fit the canvas area. */
  view?: number;
}

const HINTS: Record<Tool, string> = {
  hotspot: 'Click or drag on the screenshot to move the hotspot.',
  blur: 'Drag over anything sensitive to pixelate it. Drag an existing blur to move it.',
  rect: 'Drag to draw a box. Drag an existing drawing to move it.',
  ellipse: 'Drag to draw a circle or ellipse.',
  text: 'Click where the label should go, then edit its text in the panel.',
  pen: 'Hold and drag to draw freely.',
};

const pct = (n: number) => `${n * 100}%`;
const rectStyle = (r: Rect) => ({
  left: pct(r.x),
  top: pct(r.y),
  width: pct(r.w),
  height: pct(r.h),
});

/** SVG version of an annotation, in a viewBox the size of the screenshot. */
export function AnnotationShape({ a, w, h }: { a: Annotation; w: number; h: number }) {
  const sw = Math.max(2, Math.round(w * 0.0035));
  const common = {
    stroke: a.color,
    'stroke-width': sw,
    fill: 'none',
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  } as const;
  if (a.kind === 'rect')
    return (
      <rect x={a.x * w} y={a.y * h} width={a.w * w} height={a.h * h} rx={sw * 2} {...common} />
    );
  if (a.kind === 'ellipse') {
    return (
      <ellipse
        cx={(a.x + a.w / 2) * w}
        cy={(a.y + a.h / 2) * h}
        rx={(a.w / 2) * w}
        ry={(a.h / 2) * h}
        {...common}
      />
    );
  }
  if (a.kind === 'pen')
    return <polyline points={a.points.map((p) => `${p.x * w},${p.y * h}`).join(' ')} {...common} />;
  const px = a.size * h;
  return (
    <text
      x={a.x * w}
      y={a.y * h}
      dominant-baseline="hanging"
      font-size={px}
      font-weight="700"
      font-family="ui-sans-serif, system-ui, sans-serif"
      fill={a.color}
      stroke="#fff"
      stroke-width={Math.max(3, px / 5)}
      paint-order="stroke"
    >
      {a.text}
    </text>
  );
}

export function StepCanvas({ step, tool, accent, ink, onChange, view: viewZoom = 1 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<{ from: Point; to: Point } | null>(null);
  const [stroke, setStroke] = useState<Point[] | null>(null);
  const [dragging, setDragging] = useState(false);
  const [grab, setGrab] = useState<{ hit: Hit; last: Point } | null>(null);
  const [hovering, setHovering] = useState(false);
  const [tipDrag, setTipDrag] = useState<{
    x: number;
    y: number;
    left: number;
    top: number;
    bw: number;
    bh: number;
  } | null>(null);
  useEffect(() => injectCss(document), []);

  // Dragging the tooltip pins it to a custom spot. tipAt is the point of the box that stays put
  // (the same fraction of the box as of the stage), so it never leaves the screenshot.
  function tipDown(e: PointerEvent) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const stage = box.current?.getBoundingClientRect();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (!stage) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setTipDrag({
      x: e.clientX,
      y: e.clientY,
      left: (r.left - stage.left) / stage.width,
      top: (r.top - stage.top) / stage.height,
      bw: r.width / stage.width,
      bh: r.height / stage.height,
    });
  }
  function tipMove(e: PointerEvent) {
    const stage = box.current?.getBoundingClientRect();
    if (!tipDrag || !stage) return;
    const left = tipDrag.left + (e.clientX - tipDrag.x) / stage.width;
    const top = tipDrag.top + (e.clientY - tipDrag.y) / stage.height;
    const ax = tipDrag.bw < 1 ? clamp(left / (1 - tipDrag.bw), 0, 1) : 0;
    const ay = tipDrag.bh < 1 ? clamp(top / (1 - tipDrag.bh), 0, 1) : 0;
    onChange({ tipPos: 'custom', tipAt: { x: ax, y: ay } });
  }
  const aspect = step.width / step.height;
  // Every tool except the hotspot can grab and drag an existing drawing or blur.
  const findHit = (p: Point) =>
    tool === 'hotspot' ? null : hitTest(annotations, step.blurs, p, aspect);
  const annotations = step.annotations ?? [];

  const toPoint = (e: PointerEvent): Point => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return {
      x: clamp01((e.clientX - r.left) / r.width),
      y: clamp01((e.clientY - r.top) / r.height),
    };
  };
  const addAnnotation = (a: Annotation) => onChange({ annotations: [...annotations, a] });

  function down(e: PointerEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.blur-remove')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = toPoint(e);
    const hit = findHit(p);
    if (hit) setGrab({ hit, last: p });
    else if (tool === 'hotspot') {
      setDragging(true);
      onChange({ click: p });
    } else if (tool === 'pen') setStroke([p]);
    else if (tool === 'text')
      addAnnotation({ kind: 'text', ...p, text: 'Label', color: ink, size: 0.035 });
    else setDraft({ from: p, to: p });
  }

  function move(e: PointerEvent) {
    if (grab) {
      const p = toPoint(e);
      const dx = p.x - grab.last.x;
      const dy = p.y - grab.last.y;
      const { kind, index } = grab.hit;
      if (kind === 'blur') {
        onChange({ blurs: step.blurs.map((r, i) => (i === index ? moveRect(r, dx, dy) : r)) });
      } else {
        onChange({
          annotations: annotations.map((a, i) =>
            i === index ? moveAnnotation(a, dx, dy, aspect) : a,
          ),
        });
      }
      setGrab({ ...grab, last: p });
      return;
    }
    if (!dragging && !stroke && !draft) setHovering(!!findHit(toPoint(e)));
    if (tool === 'hotspot' && dragging) onChange({ click: toPoint(e) });
    else if (stroke) setStroke(appendPoint(stroke, toPoint(e)));
    else if (draft) setDraft({ ...draft, to: toPoint(e) });
  }

  function up() {
    setDragging(false);
    setGrab(null);
    if (stroke) {
      if (stroke.length > 1) addAnnotation({ kind: 'pen', points: stroke, color: ink });
      setStroke(null);
    }
    if (!draft) return;
    const r = normalizeRect(draft.from, draft.to);
    setDraft(null);
    if (!isUsableRect(r)) return;
    if (tool === 'blur') onChange({ blurs: [...step.blurs, r] });
    else if (tool === 'rect' || tool === 'ellipse') addAnnotation({ kind: tool, ...r, color: ink });
  }

  const view = step.zoom > 1 ? zoomViewport(step.click, step.zoom) : null;
  const draftRect = draft && normalizeRect(draft.from, draft.to);
  const preview: Annotation | null =
    stroke && stroke.length > 1
      ? { kind: 'pen', points: stroke, color: ink }
      : draftRect && (tool === 'rect' || tool === 'ellipse')
        ? { kind: tool, ...draftRect, color: ink }
        : null;

  return (
    <div
      class="stage-wrap"
      style={viewZoom === 1 ? undefined : { width: `${viewZoom * 100}%`, maxWidth: 'none' }}
    >
      <div
        ref={box}
        class={`stage tool-${tool}${grab ? ' grabbing' : hovering ? ' can-grab' : ''}`}
        style={{ aspectRatio: `${step.width} / ${step.height}`, '--accent': accent }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <img
          src={step.image}
          alt={`Screenshot of ${step.pageTitle || 'the page'}`}
          draggable={false}
        />
        <svg
          class="drawings"
          viewBox={`0 0 ${step.width} ${step.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {annotations.map((a, i) => (
            <AnnotationShape key={i} a={a} w={step.width} h={step.height} />
          ))}
          {preview && <AnnotationShape a={preview} w={step.width} h={step.height} />}
        </svg>
        {view && (
          <>
            <div class="zoom-shade" style={rectStyle(view)} />
            <div class="zoom-label" style={{ left: pct(view.x), top: pct(view.y) }}>
              Visible at {step.zoom}×
            </div>
          </>
        )}
        {step.blurs.map((r, i) => (
          <div class="blur" style={rectStyle(r)} key={`${r.x}-${r.y}-${i}`}>
            <button
              type="button"
              class="blur-remove"
              aria-label="Remove blur"
              title="Remove blur"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onChange({ blurs: step.blurs.filter((_, j) => j !== i) })}
            >
              ✕
            </button>
          </div>
        ))}
        {draft && tool === 'blur' && draftRect && (
          <div class="blur draft" style={rectStyle(draftRect)} />
        )}
        {step.tooltip && (
          <div
            class="ct tip-layer"
            style={{ '--ct-dot': `${step.hideDot ? 0 : clampDot(step.dotSize)}px` }}
          >
            {(() => {
              const { placement, style, arrow } = tipStyle(step);
              return (
                <div
                  class={`ct-tip ct-${placement} tip-drag`}
                  style={{
                    ...style,
                    '--ct-arrow': arrow,
                    '--ct-tip-alpha': `${Math.round(clampOpacity(step.tipOpacity) * 100)}%`,
                  }}
                  title="Drag to place the tooltip anywhere"
                  onPointerDown={tipDown}
                  onPointerMove={tipMove}
                  onPointerUp={() => setTipDrag(null)}
                  onPointerCancel={() => setTipDrag(null)}
                >
                  <p class="ct-text">{step.tooltip}</p>
                  <div class="ct-nav">
                    <span class="ct-count">Step</span>
                    <span class="ct-btn ct-btn-primary">Next</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
        {step.click && (
          <div
            class={`hotspot${step.hideDot ? ' ghost' : ''}`}
            style={{
              left: pct(step.click.x),
              top: pct(step.click.y),
              '--dot': `${clampDot(step.dotSize)}px`,
            }}
            aria-hidden="true"
          />
        )}
      </div>
      <p class="hint">{HINTS[tool]}</p>
    </div>
  );
}
