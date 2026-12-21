import { useRef, useState } from 'preact/hooks';
import { clamp01, normalizeRect, zoomViewport } from '../../core/geometry';
import { isUsableRect } from '../../core/model';
import type { Point, Rect, Step } from '../../core/types';

export type Tool = 'hotspot' | 'blur';

interface Props {
  step: Step;
  tool: Tool;
  accent: string;
  onChange: (patch: Partial<Step>) => void;
  /** Editor view zoom: 1 = fit the canvas area. */
  view?: number;
}

const pct = (n: number) => `${n * 100}%`;
const rectStyle = (r: Rect) => ({
  left: pct(r.x),
  top: pct(r.y),
  width: pct(r.w),
  height: pct(r.h),
});

export function StepCanvas({ step, tool, accent, onChange, view: viewZoom = 1 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<{ from: Point; to: Point } | null>(null);
  const [dragging, setDragging] = useState(false);

  const toPoint = (e: PointerEvent): Point => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return {
      x: clamp01((e.clientX - r.left) / r.width),
      y: clamp01((e.clientY - r.top) / r.height),
    };
  };

  function down(e: PointerEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.blur-remove')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = toPoint(e);
    if (tool === 'hotspot') {
      setDragging(true);
      onChange({ click: p });
    } else {
      setDraft({ from: p, to: p });
    }
  }

  function move(e: PointerEvent) {
    if (tool === 'hotspot' && dragging) onChange({ click: toPoint(e) });
    else if (draft) setDraft({ ...draft, to: toPoint(e) });
  }

  function up() {
    setDragging(false);
    if (!draft) return;
    const r = normalizeRect(draft.from, draft.to);
    setDraft(null);
    if (isUsableRect(r)) onChange({ blurs: [...step.blurs, r] });
  }

  const view = step.zoom > 1 ? zoomViewport(step.click, step.zoom) : null;

  return (
    <div
      class="stage-wrap"
      style={viewZoom === 1 ? undefined : { width: `${viewZoom * 100}%`, maxWidth: 'none' }}
    >
      <div
        ref={box}
        class={`stage tool-${tool}`}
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
        {draft && <div class="blur draft" style={rectStyle(normalizeRect(draft.from, draft.to))} />}
        {step.click && (
          <div
            class="hotspot"
            style={{ left: pct(step.click.x), top: pct(step.click.y) }}
            aria-hidden="true"
          />
        )}
      </div>
      <p class="hint">
        {tool === 'hotspot'
          ? 'Click or drag on the screenshot to move the hotspot.'
          : 'Drag over anything sensitive. It is pixelated in the exported file.'}
      </p>
    </div>
  );
}
