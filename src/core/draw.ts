// Draws annotations onto a 2D canvas. Used when baking export images, so drawings ship as pixels.
import type { Annotation } from './types';

/** Stroke width in pixels for an image `width` pixels wide. */
export const strokeWidth = (width: number) => Math.max(2, Math.round(width * 0.0035));

export function drawAnnotation(ctx: CanvasRenderingContext2D, a: Annotation, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = a.color;
  ctx.fillStyle = a.color;
  ctx.lineWidth = strokeWidth(w);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (a.kind === 'rect') {
    ctx.roundRect(a.x * w, a.y * h, a.w * w, a.h * h, ctx.lineWidth * 2);
    ctx.stroke();
  } else if (a.kind === 'ellipse') {
    ctx.ellipse(
      (a.x + a.w / 2) * w,
      (a.y + a.h / 2) * h,
      (a.w / 2) * w,
      (a.h / 2) * h,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  } else if (a.kind === 'pen') {
    for (const [i, p] of a.points.entries()) {
      if (i) ctx.lineTo(p.x * w, p.y * h);
      else ctx.moveTo(p.x * w, p.y * h);
    }
    ctx.stroke();
  } else {
    const px = Math.round(a.size * h);
    ctx.font = `700 ${px}px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.textBaseline = 'top';
    // A white halo keeps the label readable on any background.
    ctx.lineWidth = Math.max(3, px / 5);
    ctx.strokeStyle = '#fff';
    ctx.strokeText(a.text, a.x * w, a.y * h);
    ctx.fillText(a.text, a.x * w, a.y * h);
  }
  ctx.restore();
}
