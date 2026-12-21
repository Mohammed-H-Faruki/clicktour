// Burns redactions into the pixels and shrinks screenshots for export. The original image never
// leaves the browser; only this baked copy goes into the HTML file.
import { drawAnnotation } from '../../core/draw';
import { rectToPixels, redactionBlockSize } from '../../core/geometry';
import type { Step } from '../../core/types';

export const EXPORT_MAX_WIDTH = 1600;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read a screenshot.'));
    img.src = src;
  });
}

function pixelate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  if (w <= 0 || h <= 0) return;
  const block = redactionBlockSize(h);
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.ceil(w / block));
  small.height = Math.max(1, Math.ceil(h / block));
  small.getContext('2d')?.drawImage(ctx.canvas, x, y, w, h, 0, 0, small.width, small.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, h);
  ctx.imageSmoothingEnabled = true;
}

export async function bakeStep(step: Step, maxWidth = EXPORT_MAX_WIDTH): Promise<string> {
  const img = await loadImage(step.image);
  const scale = Math.min(1, maxWidth / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const r of step.blurs) {
    const p = rectToPixels(r, canvas.width, canvas.height);
    pixelate(ctx, p.x, p.y, p.w, p.h);
  }
  for (const a of step.annotations ?? []) drawAnnotation(ctx, a, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.86);
}
