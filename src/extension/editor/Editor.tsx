import { useEffect, useRef, useState } from 'preact/hooks';
import { slugify } from '../../core/export';
import { clampDot, cleanTransition } from '../../core/geometry';
import { duplicateStep, moveStep, removeStep, updateStep } from '../../core/model';
import { clampOpacity, type TipPos } from '../../core/tooltip';
import type { Demo, Step, TransitionType } from '../../core/types';
import { clampSeconds } from '../../core/video';
import { mountPlayer } from '../../player/player';
import { loadDemo, saveDemo } from '../storage';
import { bakeDemo, embedCode, exportHtml, exportProject } from './exporter';
import { StepCanvas, type Tool } from './StepCanvas';
import { ThemeToggle } from './ThemeToggle';
import { recordVideo } from './video';

const SHAPES: [Tool, string][] = [
  ['rect', '▢ Box'],
  ['ellipse', '◯ Circle'],
  ['text', 'T Text'],
  ['pen', '✎ Freehand'],
];
const DRAW_TOOLS: Tool[] = ['rect', 'ellipse', 'text', 'pen'];
const KIND_NAMES = { rect: 'Box', ellipse: 'Circle', text: 'Text', pen: 'Drawing' } as const;

type Toast = { text: string; undo?: () => void } | null;

export function Editor({ id }: { id: string }) {
  const [demo, setDemo] = useState<Demo | null>();
  const [selected, setSelected] = useState(0);
  const [tool, setTool] = useState<Tool>('hotspot');
  const [view, setView] = useState(1);
  const [ink, setInk] = useState('#ef4444');
  const [shape, setShape] = useState<Tool>('rect');
  const zoomView = (d: number) =>
    setView((v) => Math.min(3, Math.max(0.5, Math.round((v + d) * 4) / 4)));
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState<Toast>(null);
  const [preview, setPreview] = useState(false);
  const [video, setVideo] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const first = useRef(true);

  useEffect(() => {
    loadDemo(id).then((d) => setDemo(d ?? null));
  }, [id]);

  // Autosave shortly after each change.
  useEffect(() => {
    if (!demo) return;
    document.title = `${demo.title} · Clicktour`;
    if (first.current) {
      first.current = false;
      return;
    }
    setSaved(false);
    const t = setTimeout(() => saveDemo(demo).then(() => setSaved(true)), 400);
    return () => clearTimeout(t);
  }, [demo]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  if (demo === undefined) return null;
  if (demo === null) {
    return (
      <div class="missing">
        <p>This demo no longer exists.</p>
        <a href="editor.html">← Back to your demos</a>
      </div>
    );
  }

  const steps = demo.steps;
  const index = Math.min(selected, steps.length - 1);
  const step: Step | undefined = steps[index];
  const set = (patch: Partial<Demo>) => setDemo({ ...demo, ...patch });
  const patchStep = (patch: Partial<Step>) =>
    step && set({ steps: updateStep(steps, step.id, patch) });

  function reorder(from: number, to: number) {
    set({ steps: moveStep(steps, from, to) });
    setSelected(to);
  }

  function duplicate() {
    if (!step) return;
    const out = duplicateStep(steps, step.id);
    set({ steps: out.steps });
    setSelected(out.index);
    setToast({ text: `Step duplicated as step ${out.index + 1}` });
  }

  function deleteStep() {
    if (!step || !demo) return;
    const before = demo;
    set({ steps: removeStep(steps, step.id) });
    setSelected(Math.max(0, index - 1));
    setToast({ text: 'Step deleted', undo: () => setDemo(before) });
  }

  async function run(label: string, task: () => Promise<void>) {
    setBusy(label);
    try {
      await task();
    } catch (e) {
      setToast({ text: `Something went wrong: ${(e as Error).message}` });
    } finally {
      setBusy('');
    }
  }

  const doExport = () =>
    run('Exporting…', async () => {
      const name = await exportHtml(demo);
      setToast({ text: `Saved ${name}. Upload it anywhere and open it, or embed it.` });
    });

  const copyEmbed = () =>
    run('Copying…', async () => {
      await navigator.clipboard.writeText(embedCode(demo));
      setToast({ text: 'Embed code copied. Put the exported HTML file next to your page.' });
    });

  return (
    <div class="editor">
      <header class="topbar">
        <a class="back" href="editor.html" aria-label="Back to your demos" title="Your demos">
          <img src="icons/icon-48.png" alt="" />
        </a>
        <input
          class="title-input"
          value={demo.title}
          aria-label="Demo title"
          onInput={(e) => set({ title: e.currentTarget.value })}
        />
        <span class="save-state">{saved ? 'Saved locally' : 'Saving…'}</span>
        <div class="actions">
          <ThemeToggle />
          <label class="accent" title="Accent color">
            <input
              type="color"
              value={demo.accent}
              aria-label="Accent color"
              onInput={(e) => set({ accent: e.currentTarget.value })}
            />
          </label>
          <button
            type="button"
            class="btn"
            disabled={!steps.length}
            onClick={() => setPreview(true)}
          >
            ▶ Preview
          </button>
          <button
            type="button"
            class="btn"
            title="Editable backup (.clicktour.json). Contains unredacted screenshots."
            onClick={() =>
              setToast({ text: `Saved ${exportProject(demo)}. Import it from Your demos.` })
            }
          >
            Save project
          </button>
          <button type="button" class="btn" disabled={!steps.length || !!busy} onClick={copyEmbed}>
            Copy embed code
          </button>
          <button
            type="button"
            class="btn"
            disabled={!steps.length || !!busy}
            onClick={() => setVideo(true)}
          >
            ⏺ Export video
          </button>
          <button
            type="button"
            class="btn btn-primary"
            disabled={!steps.length || !!busy}
            onClick={doExport}
          >
            {busy || 'Export HTML'}
          </button>
        </div>
      </header>

      <aside class="steps" aria-label="Steps">
        <div class="steps-head">
          {steps.length} {steps.length === 1 ? 'step' : 'steps'}
          <span>Drag to reorder</span>
        </div>
        <ol>
          {steps.map((s, i) => (
            <li
              key={s.id}
              class={`step-item${i === index ? ' active' : ''}${dragFrom === i ? ' dragging' : ''}`}
              draggable
              onDragStart={() => setDragFrom(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dragFrom !== null && reorder(dragFrom, i)}
              onDragEnd={() => setDragFrom(null)}
            >
              <button
                type="button"
                class="step-select"
                aria-current={i === index}
                onClick={() => setSelected(i)}
              >
                <span class="step-num">{i + 1}</span>
                <img src={s.image} alt="" />
                <span class="step-text">{s.tooltip || 'No tooltip'}</span>
              </button>
            </li>
          ))}
        </ol>
      </aside>

      <main class="canvas-area">
        {step ? (
          <StepCanvas
            step={step}
            tool={tool}
            accent={demo.accent}
            ink={ink}
            onChange={patchStep}
            view={view}
          />
        ) : (
          <div class="missing">
            <p>All steps were deleted.</p>
          </div>
        )}
        {step && (
          <fieldset class="view-zoom" aria-label="Canvas zoom">
            <button
              type="button"
              class="icon-btn"
              aria-label="Zoom out"
              onClick={() => zoomView(-0.25)}
            >
              −
            </button>
            <span>{Math.round(view * 100)}%</span>
            <button
              type="button"
              class="icon-btn"
              aria-label="Zoom in"
              onClick={() => zoomView(0.25)}
            >
              +
            </button>
            <button type="button" class="link" onClick={() => setView(1)}>
              Fit
            </button>
          </fieldset>
        )}
      </main>

      {step && (
        <aside class="panel" aria-label="Step settings">
          <div class="panel-head">
            Step {index + 1} of {steps.length}
            <div class="move">
              <button
                type="button"
                class="icon-btn"
                aria-label="Move step up"
                disabled={index === 0}
                onClick={() => reorder(index, index - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                class="icon-btn"
                aria-label="Move step down"
                disabled={index === steps.length - 1}
                onClick={() => reorder(index, index + 1)}
              >
                ↓
              </button>
            </div>
          </div>

          {!!step.suggestedBlurs?.length && (
            <div class="suggest" role="status">
              <b>Blur sensitive info?</b>
              This screenshot seems to show{' '}
              {step.suggestedBlurs.length === 1
                ? 'an email or phone number'
                : `${step.suggestedBlurs.length} emails or phone numbers`}
              .
              <div class="row">
                <button
                  type="button"
                  class="btn btn-primary"
                  onClick={() =>
                    patchStep({
                      blurs: [...step.blurs, ...(step.suggestedBlurs ?? [])],
                      suggestedBlurs: [],
                    })
                  }
                >
                  Blur them
                </button>
                <button
                  type="button"
                  class="link"
                  onClick={() => patchStep({ suggestedBlurs: [] })}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <label class="field">
            <span>Tooltip</span>
            <textarea
              rows={3}
              maxLength={280}
              value={step.tooltip}
              onInput={(e) => patchStep({ tooltip: e.currentTarget.value })}
            />
          </label>

          <div class="field">
            <span class="row">
              <span>Tooltip position</span>
              <button
                type="button"
                class="link"
                onClick={() => {
                  set({
                    steps: steps.map((s) => ({ ...s, tipPos: step.tipPos, tipAt: step.tipAt })),
                  });
                  setToast({ text: 'Tooltip position applied to every step' });
                }}
              >
                Apply to all
              </button>
            </span>
            <select
              aria-label="Tooltip position"
              value={step.tipPos === 'custom' && step.tipAt ? 'custom' : (step.tipPos ?? 'auto')}
              onChange={(e) => patchStep({ tipPos: e.currentTarget.value as TipPos })}
            >
              <option value="auto">Auto (beside, never over the button)</option>
              <option value="above">Above the dot</option>
              <option value="below">Below the dot</option>
              <option value="left">Left of the dot</option>
              <option value="right">Right of the dot</option>
              <option value="custom" disabled={!step.tipAt}>
                Where I dragged it
              </option>
            </select>
            <span class="muted hint-small">Or drag the tooltip on the screenshot.</span>
          </div>

          <label class="field">
            <span class="row">
              <span>
                Tooltip opacity <b>{Math.round(clampOpacity(step.tipOpacity) * 100)}%</b>
              </span>
              <button
                type="button"
                class="link"
                onClick={(ev) => {
                  ev.preventDefault();
                  const tipOpacity = clampOpacity(step.tipOpacity);
                  set({ steps: steps.map((s) => ({ ...s, tipOpacity })) });
                  setToast({
                    text: `Opacity ${Math.round(tipOpacity * 100)}% applied to every step`,
                  });
                }}
              >
                Apply to all
              </button>
            </span>
            <input
              type="range"
              min={35}
              max={100}
              step={5}
              value={Math.round(clampOpacity(step.tipOpacity) * 100)}
              onInput={(e) => patchStep({ tipOpacity: Number(e.currentTarget.value) / 100 })}
            />
          </label>

          <div class="field">
            <span>Tool</span>
            <div class="segmented tools">
              <button
                type="button"
                aria-pressed={tool === 'hotspot'}
                onClick={() => setTool('hotspot')}
              >
                ◎ Hotspot
              </button>
              <button type="button" aria-pressed={tool === 'blur'} onClick={() => setTool('blur')}>
                ▦ Blur
              </button>
              <button
                type="button"
                aria-pressed={DRAW_TOOLS.includes(tool)}
                onClick={() => setTool(shape)}
              >
                ✎ Draw
              </button>
            </div>
            {DRAW_TOOLS.includes(tool) && (
              <fieldset class="shapes" aria-label="Shape">
                {SHAPES.map(([t, label]) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tool === t}
                    onClick={() => {
                      setShape(t);
                      setTool(t);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </fieldset>
            )}
            {DRAW_TOOLS.includes(tool) && (
              <label class="row ink">
                <span class="muted">Drawing color</span>
                <input
                  type="color"
                  value={ink}
                  aria-label="Drawing color"
                  onInput={(e) => setInk(e.currentTarget.value)}
                />
              </label>
            )}
          </div>

          {!!step.annotations?.length && (
            <div class="field">
              <span>Drawings</span>
              <ul class="drawings-list">
                {step.annotations.map((a, i) => (
                  <li key={i}>
                    <span class="swatch" style={{ background: a.color }} />
                    {a.kind === 'text' ? (
                      <input
                        value={a.text}
                        aria-label="Label text"
                        maxLength={200}
                        onInput={(e) =>
                          patchStep({
                            annotations: step.annotations?.map((x, j) =>
                              j === i && x.kind === 'text'
                                ? { ...x, text: e.currentTarget.value }
                                : x,
                            ),
                          })
                        }
                      />
                    ) : (
                      <span class="grow">{KIND_NAMES[a.kind]}</span>
                    )}
                    <button
                      type="button"
                      class="icon-btn"
                      aria-label={`Delete ${KIND_NAMES[a.kind]}`}
                      onClick={() =>
                        patchStep({ annotations: step.annotations?.filter((_, j) => j !== i) })
                      }
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <label class="toggle">
            <input
              type="checkbox"
              checked={!!step.click}
              onChange={(e) =>
                patchStep({ click: e.currentTarget.checked ? { x: 0.5, y: 0.5 } : null })
              }
            />
            Show hotspot (off = viewer uses Next)
          </label>

          {step.click && (
            <>
              <label class="field">
                <span class="row">
                  <span>
                    Dot size <b>{clampDot(step.dotSize)}px</b>
                  </span>
                  <button
                    type="button"
                    class="link"
                    onClick={(ev) => {
                      ev.preventDefault();
                      const dotSize = clampDot(step.dotSize);
                      set({ steps: steps.map((s) => ({ ...s, dotSize })) });
                      setToast({ text: `Dot size ${dotSize}px applied to every step` });
                    }}
                  >
                    Apply to all
                  </button>
                </span>
                <input
                  type="range"
                  min={12}
                  max={72}
                  step={2}
                  value={clampDot(step.dotSize)}
                  disabled={step.hideDot}
                  onInput={(e) => patchStep({ dotSize: Number(e.currentTarget.value) })}
                />
              </label>
              <label class="toggle">
                <input
                  type="checkbox"
                  checked={!!step.hideDot}
                  onChange={(e) => patchStep({ hideDot: e.currentTarget.checked })}
                />
                Hide the dot (tooltip still points here)
              </label>
              <button
                type="button"
                class="link left"
                onClick={() => {
                  const hideDot = !!step.hideDot;
                  set({ steps: steps.map((s) => ({ ...s, hideDot })) });
                  setToast({
                    text: hideDot ? 'Dot hidden on every step' : 'Dot shown on every step',
                  });
                }}
              >
                Apply “{step.hideDot ? 'hide' : 'show'} the dot” to all steps
              </button>
            </>
          )}

          <div class="field">
            <span>
              Transition <b>{cleanTransition(step.transition).ms} ms</b>
            </span>
            <div class="row gap">
              <select
                aria-label="Transition"
                value={cleanTransition(step.transition).type}
                onChange={(e) =>
                  patchStep({
                    transition: {
                      ...cleanTransition(step.transition),
                      type: e.currentTarget.value as TransitionType,
                    },
                  })
                }
              >
                <option value="none">None</option>
                <option value="fade">Fade</option>
                <option value="slide">Slide</option>
                <option value="zoom">Zoom in</option>
              </select>
              <button
                type="button"
                class="link"
                onClick={() => {
                  set({
                    steps: steps.map((s) => ({
                      ...s,
                      transition: cleanTransition(step.transition),
                    })),
                  });
                  setToast({ text: 'Transition applied to every step' });
                }}
              >
                Apply to all
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={2000}
              step={50}
              aria-label="Transition length in milliseconds"
              value={cleanTransition(step.transition).ms}
              disabled={cleanTransition(step.transition).type === 'none'}
              onInput={(e) =>
                patchStep({
                  transition: {
                    ...cleanTransition(step.transition),
                    ms: Number(e.currentTarget.value),
                  },
                })
              }
            />
          </div>

          <label class="field">
            <span>
              Zoom <b>{step.zoom}×</b>
            </span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.25}
              value={step.zoom}
              onInput={(e) => patchStep({ zoom: Number(e.currentTarget.value) })}
            />
          </label>

          <label class="field">
            <span>Video: seconds on screen</span>
            <input
              type="number"
              class="num"
              min={0.5}
              max={60}
              step={0.5}
              placeholder="Use the video's default"
              value={step.seconds ?? ''}
              onInput={(e) => {
                const v = e.currentTarget.value;
                patchStep({ seconds: v === '' ? undefined : clampSeconds(Number(v)) });
              }}
            />
          </label>

          <div class="field">
            <span>Redactions</span>
            <div class="row">
              <span class="muted">
                {step.blurs.length ? `${step.blurs.length} blurred area(s)` : 'None'}
              </span>
              {step.blurs.length > 0 && (
                <button type="button" class="link" onClick={() => patchStep({ blurs: [] })}>
                  Clear
                </button>
              )}
            </div>
          </div>

          {step.url && (
            <div class="field">
              <span>Recorded on</span>
              <span class="muted url" title={step.url}>
                {step.url}
              </span>
            </div>
          )}

          <div class="step-actions">
            <button type="button" class="btn" onClick={duplicate}>
              ⧉ Duplicate step
            </button>
            <button type="button" class="btn btn-danger" onClick={deleteStep}>
              Delete step
            </button>
          </div>
        </aside>
      )}

      {preview && <Preview demo={demo} onClose={() => setPreview(false)} />}
      {video && <VideoDialog demo={demo} onClose={() => setVideo(false)} />}

      {toast && (
        <div class="toast" role="status">
          {toast.text}
          {toast.undo && (
            <button
              type="button"
              class="link"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Shows exactly what viewers get: the baked (redacted) images in the real player. */
function Preview({ demo, onClose }: { demo: Demo; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let player: ReturnType<typeof mountPlayer> | undefined;
    let cancelled = false;
    bakeDemo(demo).then((p) => {
      if (cancelled || !host.current) return;
      player = mountPlayer(host.current, p);
      host.current.querySelector<HTMLElement>('.ct')?.focus();
    });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      player?.destroy();
      window.removeEventListener('keydown', onKey);
    };
  }, [demo, onClose]);

  return (
    <div class="modal" role="dialog" aria-modal="true" aria-label="Preview">
      <div class="modal-bar">
        <span>Preview · exactly what viewers see</span>
        <button type="button" class="btn" onClick={onClose}>
          Close (Esc)
        </button>
      </div>
      <div class="modal-body" ref={host} />
    </div>
  );
}

function VideoDialog({ demo, onClose }: { demo: Demo; onClose: () => void }) {
  const [seconds, setSeconds] = useState(3);
  const [perStep, setPerStep] = useState(demo.steps.some((s) => s.seconds !== undefined));
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  const total = demo.steps.reduce(
    (t, s) => t + clampSeconds(perStep && s.seconds !== undefined ? s.seconds : seconds),
    0,
  );

  async function start() {
    setError('');
    setProgress(0);
    abort.current = new AbortController();
    try {
      const { blob, ext } = await recordVideo(
        await bakeDemo(demo),
        demo.steps,
        { defaultSeconds: seconds, perStep },
        setProgress,
        abort.current.signal,
      );
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), {
        href: url,
        download: `${slugify(demo.title)}.${ext}`,
      }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setProgress(null);
    }
  }

  return (
    <div class="modal" role="dialog" aria-modal="true" aria-label="Export video">
      <div class="dialog">
        <h2>Export video</h2>
        <label class="field">
          <span>Seconds per slide</span>
          <input
            type="number"
            class="num"
            min={0.5}
            max={60}
            step={0.5}
            value={seconds}
            disabled={progress !== null}
            onInput={(e) => setSeconds(clampSeconds(Number(e.currentTarget.value)))}
          />
        </label>
        <label class="toggle">
          <input
            type="checkbox"
            checked={perStep}
            disabled={progress !== null}
            onChange={(e) => setPerStep(e.currentTarget.checked)}
          />
          Use each step's own timer where set (step panel → Video)
        </label>
        <p class="muted">
          {demo.steps.length} slides · about {Math.round(total)} s. The video records in real time,
          so keep this tab open and visible until it finishes.
        </p>
        {progress !== null && (
          <div
            class="bar"
            role="progressbar"
            aria-valuenow={Math.round(progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {error && <p class="error-text">{error}</p>}
        <div class="row gap end">
          <button
            type="button"
            class="btn"
            onClick={() => (progress !== null ? abort.current?.abort() : onClose())}
          >
            Cancel
          </button>
          <button
            type="button"
            class="btn btn-primary"
            disabled={progress !== null}
            onClick={start}
          >
            {progress === null ? 'Record video' : `Recording… ${Math.round(progress * 100)}%`}
          </button>
        </div>
      </div>
    </div>
  );
}
