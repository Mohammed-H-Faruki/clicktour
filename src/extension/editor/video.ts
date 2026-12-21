// Renders a demo to a video in the browser: draws each slide on a canvas and records it with
// MediaRecorder in real time. Nothing is uploaded.
import { clampDot } from '../../core/geometry';
import { clampOpacity, placementFor } from '../../core/tooltip';
import type { PlayerDemo, PlayerStep } from '../../core/types';
import { easeOut, frameAt, type VideoTiming, videoTimeline } from '../../core/video';

const TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

export const videoFormats = () => TYPES.filter((t) => MediaRecorder.isTypeSupported(t));

const load = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Could not read a screenshot.'));
    i.src = src;
  });

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > max && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

function drawSlide(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  s: PlayerStep,
  W: number,
  H: number,
  alpha = 1,
  offsetX = 0,
  scale = 1,
) {
  const c = s.click;
  const z = s.zoom || 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(offsetX, 0);
  // Zoom around the hotspot, like the player does.
  const ox = (c?.x ?? 0.5) * W;
  const oy = (c?.y ?? 0.5) * H;
  ctx.translate(ox, oy);
  ctx.scale(z * scale, z * scale);
  ctx.translate(-ox, -oy);
  ctx.drawImage(img, 0, 0, W, H);
  ctx.restore();
}

function drawOverlay(
  ctx: CanvasRenderingContext2D,
  s: PlayerStep,
  accent: string,
  W: number,
  H: number,
  t: number,
) {
  const u = W / 1280; // UI scale relative to a 1280px-wide frame
  const c = s.click;
  if (c && !s.hideDot) {
    const r = (clampDot(s.dotSize) / 2) * u;
    const pulse = (t % 1800) / 1800;
    ctx.beginPath();
    ctx.arc(c.x * W, c.y * H, r * (1 + pulse * 1.4), 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.7 * (1 - pulse);
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(c.x * W, c.y * H, r, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.lineWidth = 3 * u;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }
  if (!s.tooltip) return;
  ctx.font = `600 ${16 * u}px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif`;
  const pad = 14 * u;
  const lines = wrap(ctx, s.tooltip, 300 * u);
  const lh = 22 * u;
  const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
  const bh = lines.length * lh + pad * 2;
  // Same placement rules as the player.
  const place = placementFor(s);
  const cx = c?.x ?? 0.5;
  const cy = c?.y ?? 0.5;
  const gap = ((s.hideDot ? 0 : clampDot(s.dotSize)) / 2 + 12) * u;
  let x = cx * W - bw * cx;
  let y = H - bh - 16 * u;
  if (place === 'below') y = cy * H + gap;
  else if (place === 'above') y = cy * H - gap - bh;
  else if (place === 'right' || place === 'left') {
    x = place === 'right' ? cx * W + gap : cx * W - gap - bw;
    y = cy * H - bh * cy;
  } else if (place === 'custom' && s.tipAt) {
    x = s.tipAt.x * W - bw * s.tipAt.x;
    y = s.tipAt.y * H - bh * s.tipAt.y;
  } else if (place === 'center') x = (W - bw) / 2;
  x = Math.min(Math.max(x, 8 * u), W - bw - 8 * u);
  y = Math.min(Math.max(y, 8 * u), H - bh - 8 * u);
  ctx.fillStyle = `rgba(15, 18, 34, ${clampOpacity(s.tipOpacity)})`;
  ctx.shadowColor = 'rgba(15,18,34,.45)';
  ctx.shadowBlur = 24 * u;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 12 * u);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => {
    ctx.fillText(l, x + pad, y + pad + i * lh + 2 * u);
  });
}

/**
 * Records with the best format Chrome offers. Some builds claim MP4 support but produce an empty
 * file (no H.264 encoder), so an empty result falls back to the next format.
 */
export async function recordVideo(
  demo: PlayerDemo,
  steps: readonly { seconds?: number }[],
  timing: VideoTiming,
  onProgress: (p: number) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; ext: string }> {
  for (const type of videoFormats()) {
    const out = await recordWith(type, demo, steps, timing, onProgress, signal);
    if (out.blob.size > 0) return out;
  }
  throw new Error('This browser could not encode a video.');
}

async function recordWith(
  type: string,
  demo: PlayerDemo,
  steps: readonly { seconds?: number }[],
  timing: VideoTiming,
  onProgress: (p: number) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; ext: string }> {
  const imgs = await Promise.all(demo.steps.map((s) => load(s.image)));
  const W = imgs[0].naturalWidth - (imgs[0].naturalWidth % 2);
  const H = imgs[0].naturalHeight - (imgs[0].naturalHeight % 2); // encoders want even sizes
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  const merged = demo.steps.map((s, i) => ({ ...s, seconds: steps[i]?.seconds }));
  const { segments, totalMs } = videoTimeline(merged, timing);

  const rec = new MediaRecorder(canvas.captureStream(30), {
    mimeType: type,
    videoBitsPerSecond: 8_000_000,
  });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((r) => {
    rec.onstop = () => r();
  });

  const draw = (ms: number) => {
    const { index, progress } = frameAt(segments, ms);
    const s = demo.steps[index];
    const e = easeOut(progress);
    const tr = segments[index].transition.type;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    if (progress < 1 && index > 0) drawSlide(ctx, imgs[index - 1], demo.steps[index - 1], W, H);
    if (tr === 'slide' && progress < 1)
      drawSlide(ctx, imgs[index], s, W, H, 0.4 + 0.6 * e, (1 - e) * W * 0.06);
    else if (tr === 'zoom' && progress < 1)
      drawSlide(ctx, imgs[index], s, W, H, e, 0, 1.06 - 0.06 * e);
    else drawSlide(ctx, imgs[index], s, W, H, tr === 'fade' ? e : 1);
    if (progress >= 1) drawOverlay(ctx, s, demo.accent, W, H, ms - segments[index].startMs);
  };

  draw(0);
  rec.start(250);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const ms = performance.now() - t0;
      if (signal.aborted || ms >= totalMs) return resolve();
      draw(ms);
      onProgress(ms / totalMs);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  if (signal.aborted) throw new Error('Video export cancelled.');
  onProgress(1);
  return { blob: new Blob(chunks, { type }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
}
