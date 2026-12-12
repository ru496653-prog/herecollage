import JSZip from 'jszip';
import {
  CanvasBackground,
  CollageCell,
  CollagePage,
  PhotoAsset,
  PhotoEffects,
  StickerOverlay,
} from './types';
import {
  applyCmykSoftProofToCanvas,
  encodeCanvasesToPdfBlob,
  encodeCanvasToFormat,
  ExportFormat,
} from './image-codecs';
import { convertMmToPixels } from './dpi-metadata';
import { traceCellShape, traceRoundedRect } from './shapes';

const imageCache = new Map<string, HTMLImageElement>();

export async function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function buildCssFilterString(effects: PhotoEffects): string {
  const brightness = effects.brightness / 100;
  const contrast = (effects.contrast + effects.film * 0.12) / 100;
  const saturate = (effects.saturation + (effects.vibrance || 0) * 0.6 - effects.vintage * 0.25) / 100;
  const sepia = Math.min(1, (effects.sepia + effects.vintage * 0.45) / 100);
  const grayscale = Math.min(1, effects.grayscale / 100);
  const hue = effects.warmth < 0 ? effects.warmth * 0.35 : effects.warmth * 0.15;

  const parts: string[] = [];
  if (brightness !== 1) parts.push(`brightness(${brightness.toFixed(2)})`);
  if (contrast !== 1) parts.push(`contrast(${contrast.toFixed(2)})`);
  if (saturate !== 1) parts.push(`saturate(${Math.max(0, saturate).toFixed(2)})`);
  if (sepia > 0) parts.push(`sepia(${sepia.toFixed(2)})`);
  if (grayscale > 0) parts.push(`grayscale(${grayscale.toFixed(2)})`);
  if (hue !== 0) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function applySharpnessConvolution(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  if (amount <= 0 || width <= 2 || height <= 2) return;
  const strength = (amount / 100) * 0.75;
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = src[idx + c];
        const neighbors =
          src[((y - 1) * width + x) * 4 + c] +
          src[((y + 1) * width + x) * 4 + c] +
          src[(y * width + (x - 1)) * 4 + c] +
          src[(y * width + (x + 1)) * 4 + c];
        out[idx + c] = center + strength * (4 * center - neighbors);
      }
    }
  }
  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}

async function renderBackground(
  ctx: CanvasRenderingContext2D,
  bg: CanvasBackground,
  w: number,
  h: number,
  scaleFactor: number
) {
  if (bg.type === 'transparent') {
    ctx.clearRect(0, 0, w, h);
    return;
  }

  if (bg.type === 'solid') {
    ctx.fillStyle = bg.color1 || '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (bg.type === 'gradient2' || bg.type === 'gradient3') {
    const rad = ((bg.gradientAngle || 135) * Math.PI) / 180;
    const cx = w / 2;
    const cy = h / 2;
    const len = Math.sqrt(w * w + h * h) / 2;
    const x1 = cx - Math.cos(rad) * len;
    const y1 = cy - Math.sin(rad) * len;
    const x2 = cx + Math.cos(rad) * len;
    const y2 = cy + Math.sin(rad) * len;
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, bg.color1 || '#FFFFFF');
    if (bg.type === 'gradient3') {
      grad.addColorStop(0.5, bg.color2 || '#E2E8F0');
      grad.addColorStop(1, bg.color3 || '#CBD5E1');
    } else {
      grad.addColorStop(1, bg.color2 || '#CBD5E1');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (bg.type === 'pattern') {
    ctx.fillStyle = bg.color1 || '#F8FAFC';
    ctx.fillRect(0, 0, w, h);
    const step = Math.max(12, Math.round(28 * scaleFactor));
    ctx.fillStyle = bg.color2 || '#CBD5E1';
    ctx.strokeStyle = bg.color2 || '#CBD5E1';
    ctx.lineWidth = Math.max(1, 1.5 * scaleFactor);

    if (bg.patternType === 'dots') {
      const r = Math.max(1.5, 3 * scaleFactor);
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (bg.patternType === 'grid') {
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (bg.patternType === 'diagonal' || bg.patternType === 'stripes') {
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        if (bg.patternType === 'diagonal') {
          ctx.moveTo(i, 0);
          ctx.lineTo(i + h, h);
        } else {
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
        }
        ctx.stroke();
      }
    } else if (bg.patternType === 'checker') {
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          if ((Math.floor(x / step) + Math.floor(y / step)) % 2 === 0) {
            ctx.globalAlpha = 0.25;
            ctx.fillRect(x, y, step, step);
          }
        }
      }
      ctx.globalAlpha = 1;
    } else {
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.moveTo(i + h, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
    }
    return;
  }

  if (bg.type === 'texture') {
    ctx.fillStyle = bg.color1 || '#F5F5F4';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (bg.textureType === 'linen') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
      ctx.lineWidth = Math.max(1, scaleFactor);
      const step = Math.max(4, Math.round(6 * scaleFactor));
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (bg.textureType === 'terrazzo') {
      const count = 240;
      const palette = ['#CBD5E1', '#94A3B8', '#E2E8F0', '#FDE68A', '#FECACA'];
      for (let i = 0; i < count; i++) {
        const px = ((i * 7919) % 1000) / 1000 * w;
        const py = ((i * 6271) % 1000) / 1000 * h;
        const size = (4 + (i % 10)) * scaleFactor;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + size, py + size * 0.4);
        ctx.lineTo(px + size * 0.3, py + size);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const speckleCount = Math.min(6000, Math.round((w * h) / 450));
      for (let i = 0; i < speckleCount; i++) {
        const px = ((i * 9301 + 49297) % 233280) / 233280 * w;
        const py = ((i * 4517 + 18233) % 233280) / 233280 * h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(px, py, Math.max(1, 2 * scaleFactor), Math.max(1, 2 * scaleFactor));
      }
    }
    ctx.restore();
    return;
  }

  if (bg.type === 'image' && bg.imageUrl) {
    try {
      const bgImg = await loadHtmlImage(bg.imageUrl);
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, (bg.imageOpacity ?? 100) / 100));
      if (bg.imageBlur > 0) {
        ctx.filter = `blur(${Math.round(bg.imageBlur * scaleFactor)}px)`;
      }
      const baseScale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
      const userScale = Math.max(0.4, bg.imageScale ?? 1);
      const dw = bgImg.naturalWidth * baseScale * userScale;
      const dh = bgImg.naturalHeight * baseScale * userScale;
      const cx = w / 2 + (bg.imageOffsetX ?? 0) * (w * 0.5);
      const cy = h / 2 + (bg.imageOffsetY ?? 0) * (h * 0.5);
      ctx.translate(cx, cy);
      if (bg.imageRotation) {
        ctx.rotate((bg.imageRotation * Math.PI) / 180);
      }
      ctx.drawImage(bgImg, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } catch {
      ctx.fillStyle = bg.color1 || '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
  }
}

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = '';
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = w;
      }
    }
    lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

function drawStickerShape(
  ctx: CanvasRenderingContext2D,
  sticker: StickerOverlay,
  w: number,
  h: number,
  scaleFactor: number
) {
  ctx.save();
  ctx.scale(sticker.flipX ? -1 : 1, sticker.flipY ? -1 : 1);
  if ((sticker.shadowBlur || 0) > 0) {
    ctx.shadowColor = sticker.shadowColor || 'rgba(15, 23, 42, 0.28)';
    ctx.shadowBlur = (sticker.shadowBlur || 0) * scaleFactor;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, (sticker.shadowBlur || 0) * 0.2 * scaleFactor);
  }

  if (sticker.fillGradient2) {
    const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, sticker.color || '#2563EB');
    grad.addColorStop(1, sticker.fillGradient2);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = sticker.color || '#2563EB';
  }
  ctx.strokeStyle = sticker.strokeColor || sticker.color || '#FFFFFF';
  const customCr = typeof sticker.cornerRadius === 'number' ? sticker.cornerRadius * scaleFactor : null;

  const tracePath = () => {
    if (sticker.shape === 'circle') {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.closePath();
    } else if (sticker.shape === 'oval') {
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.48, h * 0.36, 0, 0, Math.PI * 2);
      ctx.closePath();
    } else if (sticker.shape === 'pill') {
      const bh = h * 0.54;
      const r = customCr !== null ? Math.min(bh / 2, customCr) : Math.min(w, bh) / 2;
      traceRoundedRect(ctx, -w * 0.48, -bh / 2, w * 0.96, bh, [r, r, r, r]);
    } else if (sticker.shape === 'rectangle') {
      const r = customCr !== null ? Math.min(Math.min(w * 0.46, h * 0.35), customCr) : Math.min(w, h) * 0.08;
      traceRoundedRect(ctx, -w * 0.46, -h * 0.35, w * 0.92, h * 0.7, [r, r, r, r]);
    } else if (sticker.shape === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.45);
      ctx.lineTo(w * 0.46, h * 0.42);
      ctx.lineTo(-w * 0.46, h * 0.42);
      ctx.closePath();
    } else if (sticker.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.48);
      ctx.lineTo(w * 0.48, 0);
      ctx.lineTo(0, h * 0.48);
      ctx.lineTo(-w * 0.48, 0);
      ctx.closePath();
    } else if (sticker.shape === 'pentagon' || sticker.shape === 'hexagon' || sticker.shape === 'octagon') {
      const sides = sticker.shape === 'pentagon' ? 5 : sticker.shape === 'hexagon' ? 6 : 8;
      const off = sticker.shape === 'octagon' ? Math.PI / 8 : -Math.PI / 2;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = off + (i * Math.PI * 2) / sides;
        const px = Math.cos(a) * w * 0.47;
        const py = Math.sin(a) * h * 0.47;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (sticker.shape === 'arch') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, h * 0.46);
      ctx.lineTo(-w * 0.44, -h * 0.04);
      ctx.ellipse(0, -h * 0.04, w * 0.44, h * 0.42, 0, Math.PI, 0, false);
      ctx.lineTo(w * 0.44, h * 0.46);
      ctx.closePath();
    } else if (sticker.shape === 'shield') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, -h * 0.44);
      ctx.lineTo(w * 0.4, -h * 0.44);
      ctx.lineTo(w * 0.4, h * 0.04);
      ctx.quadraticCurveTo(w * 0.36, h * 0.34, 0, h * 0.48);
      ctx.quadraticCurveTo(-w * 0.36, h * 0.34, -w * 0.4, h * 0.04);
      ctx.closePath();
    } else if (sticker.shape === 'banner') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, -h * 0.24);
      ctx.lineTo(w * 0.48, -h * 0.24);
      ctx.lineTo(w * 0.42, 0);
      ctx.lineTo(w * 0.48, h * 0.24);
      ctx.lineTo(-w * 0.48, h * 0.24);
      ctx.lineTo(-w * 0.42, 0);
      ctx.closePath();
    } else if (sticker.shape === 'cloud') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.26, h * 0.32);
      ctx.bezierCurveTo(-w * 0.42, h * 0.32, -w * 0.48, h * 0.2, -w * 0.48, h * 0.06);
      ctx.bezierCurveTo(-w * 0.48, -h * 0.06, -w * 0.38, -h * 0.14, -w * 0.27, -h * 0.16);
      ctx.bezierCurveTo(-w * 0.24, -h * 0.34, -w * 0.08, -h * 0.42, w * 0.06, -h * 0.38);
      ctx.bezierCurveTo(w * 0.18, -h * 0.36, w * 0.28, -h * 0.26, w * 0.32, -h * 0.14);
      ctx.bezierCurveTo(w * 0.43, -h * 0.12, w * 0.48, 0, w * 0.48, h * 0.1);
      ctx.bezierCurveTo(w * 0.48, h * 0.24, w * 0.39, h * 0.32, w * 0.26, h * 0.32);
      ctx.closePath();
    } else if (sticker.shape === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, h * 0.39);
      ctx.bezierCurveTo(-w * 0.55, h * 0.03, -w * 0.45, -h * 0.42, 0, -h * 0.12);
      ctx.bezierCurveTo(w * 0.45, -h * 0.42, w * 0.55, h * 0.03, 0, h * 0.39);
      ctx.closePath();
    } else if (sticker.shape === 'star') {
      const spikes = 5;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const f = i % 2 === 0 ? 0.48 : 0.21;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const sx = Math.cos(angle) * w * f;
        const sy = Math.sin(angle) * h * f;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
    } else if (sticker.shape === 'burst' || sticker.shape === 'badge') {
      const teeth = sticker.shape === 'burst' ? 16 : 12;
      const innerF = sticker.shape === 'burst' ? 0.34 : 0.42;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const f = i % 2 === 0 ? 0.48 : innerF;
        const angle = (i * Math.PI) / teeth;
        const sx = Math.cos(angle) * w * f;
        const sy = Math.sin(angle) * h * f;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
    } else if (sticker.shape === 'spark') {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.48);
      ctx.quadraticCurveTo(0, 0, w * 0.48, 0);
      ctx.quadraticCurveTo(0, 0, 0, h * 0.48);
      ctx.quadraticCurveTo(0, 0, -w * 0.48, 0);
      ctx.quadraticCurveTo(0, 0, 0, -h * 0.48);
      ctx.closePath();
    } else if (sticker.shape === 'crown') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, h * 0.32);
      ctx.lineTo(-w * 0.48, -h * 0.22);
      ctx.lineTo(-w * 0.18, h * 0.04);
      ctx.lineTo(0, -h * 0.36);
      ctx.lineTo(w * 0.18, h * 0.04);
      ctx.lineTo(w * 0.48, -h * 0.22);
      ctx.lineTo(w * 0.44, h * 0.32);
      ctx.closePath();
    } else if (sticker.shape === 'pin') {
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.12, w * 0.3, h * 0.3, 0, Math.PI, 0, false);
      ctx.lineTo(0, h * 0.46);
      ctx.closePath();
    } else if (sticker.shape === 'bubble') {
      traceRoundedRect(ctx, -w * 0.46, -h * 0.38, w * 0.92, h * 0.62, [
        Math.min(w, h) * 0.14,
        Math.min(w, h) * 0.14,
        Math.min(w, h) * 0.14,
        Math.min(w, h) * 0.14,
      ]);
      ctx.fill();
      if ((sticker.strokeWidth || 0) > 0 && sticker.strokeColor) {
        ctx.lineWidth = (sticker.strokeWidth || 0) * scaleFactor;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-w * 0.18, h * 0.22);
      ctx.lineTo(-w * 0.28, h * 0.44);
      ctx.lineTo(w * 0.02, h * 0.22);
      ctx.closePath();
      return;
    } else if (sticker.shape === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, -h * 0.16);
      ctx.lineTo(w * 0.1, -h * 0.16);
      ctx.lineTo(w * 0.1, -h * 0.36);
      ctx.lineTo(w * 0.48, 0);
      ctx.lineTo(w * 0.1, h * 0.36);
      ctx.lineTo(w * 0.1, h * 0.16);
      ctx.lineTo(-w * 0.45, h * 0.16);
      ctx.closePath();
    } else if (sticker.shape === 'ribbon') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, -h * 0.22);
      ctx.lineTo(w * 0.48, -h * 0.22);
      ctx.lineTo(w * 0.38, 0);
      ctx.lineTo(w * 0.48, h * 0.22);
      ctx.lineTo(-w * 0.48, h * 0.22);
      ctx.lineTo(-w * 0.38, 0);
      ctx.closePath();
    } else if (sticker.shape === 'frame-corner') {
      ctx.lineWidth = Math.max(3, Math.min(w, h) * 0.08);
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, h * 0.2);
      ctx.lineTo(-w * 0.4, -h * 0.4);
      ctx.lineTo(w * 0.2, -h * 0.4);
      ctx.stroke();
      return;
    }
  };

  tracePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  if ((sticker.strokeWidth || 0) > 0 && sticker.strokeColor && sticker.shape !== 'frame-corner') {
    ctx.lineWidth = (sticker.strokeWidth || 0) * scaleFactor;
    ctx.strokeStyle = sticker.strokeColor;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Un-flip transform before drawing text so label inside a flipped shape remains readable
  if (sticker.flipX || sticker.flipY) {
    ctx.scale(sticker.flipX ? -1 : 1, sticker.flipY ? -1 : 1);
  }

  // Render editable text inside shape if present
  if (sticker.text && sticker.text.trim()) {
    const fontPx = Math.max(9, Math.round((sticker.fontSize || 24) * scaleFactor));
    const weight = sticker.bold !== false ? '700' : '400';
    const style = sticker.italic ? 'italic' : 'normal';
    const resolvedFont = resolveCanvasFontFamily(
      sticker.fontFamily || 'var(--font-display), Outfit, "Noto Sans Devanagari", sans-serif'
    );
    ctx.font = `${style} ${weight} ${fontPx}px ${resolvedFont}`;
    ctx.fillStyle = sticker.textColor || '#FFFFFF';
    ctx.textAlign = sticker.align || 'center';
    ctx.textBaseline = 'middle';
    const maxW = Math.max(24, w * 0.72);
    const lines = wrapCanvasLines(ctx, sticker.text, maxW);
    const lh = fontPx * 1.18;
    const textOffsetY = sticker.shape === 'bubble' ? -h * 0.07 : 0;
    const startY = textOffsetY - ((lines.length - 1) * lh) / 2;
    const alignX =
      sticker.align === 'left' ? -maxW / 2 : sticker.align === 'right' ? maxW / 2 : 0;
    lines.forEach((line, i) => {
      const ly = startY + i * lh;
      ctx.fillText(line, alignX, ly, maxW);
      if (sticker.underline) {
        const lw = Math.min(maxW, ctx.measureText(line).width);
        const ux = sticker.align === 'left' ? alignX : sticker.align === 'right' ? alignX - lw : -lw / 2;
        ctx.beginPath();
        ctx.strokeStyle = sticker.textColor || '#FFFFFF';
        ctx.lineWidth = Math.max(1.2, fontPx * 0.06);
        ctx.moveTo(ux, ly + fontPx * 0.44);
        ctx.lineTo(ux + lw, ly + fontPx * 0.44);
        ctx.stroke();
      }
    });
  }

  ctx.restore();
}

function resolveCanvasFontFamily(fontFamily: string): string {
  if (typeof document === 'undefined' || !fontFamily.includes('var(')) {
    return fontFamily;
  }
  const styles = getComputedStyle(document.documentElement);
  return fontFamily.replace(/var\((--[^)]+)\)/g, (_match, varName: string) => {
    const resolved = styles.getPropertyValue(varName).trim();
    return resolved || 'sans-serif';
  });
}

function applyTextTransform(
  text: string,
  transform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
): string {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') {
    return text.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  }
  return text;
}

export interface RenderOptions {
  targetWidth: number;
  targetHeight: number;
  useHighResOriginals?: boolean;
  tile?: { col: number; row: number; cols: number; rows: number };
  bleedMm?: number;
  drawCropMarks?: boolean;
  cmykSoftProof?: boolean;
  dpi?: number;
}

async function drawCellVisuals(
  ctx: CanvasRenderingContext2D,
  cell: CollageCell,
  photo: PhotoAsset | undefined,
  localX: number,
  localY: number,
  cw: number,
  ch: number,
  scaleFactor: number,
  useHighResOriginals: boolean,
  bg: CanvasBackground
) {
  if (cell.effects.shadow > 0) {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
    ctx.shadowBlur = cell.effects.shadow * 0.65 * scaleFactor;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = cell.effects.shadow * 0.22 * scaleFactor;
  } else if (cell.effects.glow > 0) {
    ctx.shadowColor = 'rgba(59, 130, 246, 0.45)';
    ctx.shadowBlur = cell.effects.glow * 0.75 * scaleFactor;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  let radii: [number, number, number, number] = [0, 0, 0, 0];
  if (cell.cornerStyle === 'rounded') {
    const r = cell.cornerRadius * scaleFactor;
    radii = [r, r, r, r];
  } else if (cell.cornerStyle === 'custom') {
    radii = [
      cell.individualCorners.tl * scaleFactor,
      cell.individualCorners.tr * scaleFactor,
      cell.individualCorners.br * scaleFactor,
      cell.individualCorners.bl * scaleFactor,
    ];
  } else if (cell.cornerStyle === 'circle') {
    const r = Math.min(cw, ch) / 2;
    radii = [r, r, r, r];
  }

  const effectiveShape =
    cell.cellShape && cell.cellShape !== 'rounded' && cell.cellShape !== 'rectangle'
      ? cell.cellShape
      : cell.cornerStyle === 'circle'
      ? 'circle'
      : cell.cornerStyle === 'square'
      ? 'rectangle'
      : cell.cellShape || 'rounded';

  const isPolaroid = cell.frameStyle === 'polaroid' || cell.frameStyle === 'polaroid-tape';
  const isPolaroidTape = cell.frameStyle === 'polaroid-tape';
  const isGoldLeaf = cell.frameStyle === 'gold-leaf';
  const isFilm = cell.frameStyle === 'film';
  const framePad =
    cell.frameStyle === 'white' || cell.frameStyle === 'black' || cell.frameStyle === 'vintage'
      ? Math.max(6, Math.min(cw, ch) * 0.045)
      : isGoldLeaf
      ? Math.max(10, Math.min(cw, ch) * 0.065)
      : isPolaroid
      ? Math.max(8, Math.min(cw, ch) * 0.055)
      : isFilm
      ? Math.max(8, Math.min(cw, ch) * 0.06)
      : 0;
  const bottomExtra = isPolaroid ? Math.max(18, ch * 0.15) : 0;

  if (framePad > 0) {
    if (isGoldLeaf) {
      const goldGrad = ctx.createLinearGradient(localX, localY, localX + cw, localY + ch);
      goldGrad.addColorStop(0, '#FEF08A');
      goldGrad.addColorStop(0.28, '#D97706');
      goldGrad.addColorStop(0.55, '#FDE68A');
      goldGrad.addColorStop(0.82, '#B45309');
      goldGrad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = goldGrad;
    } else {
      ctx.fillStyle =
        cell.frameStyle === 'black' || isFilm
          ? '#111827'
          : cell.frameStyle === 'vintage' || isPolaroidTape
          ? '#FAF6EE'
          : '#FFFFFF';
    }
    traceCellShape(ctx, effectiveShape, localX, localY, cw, ch, radii);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    if (isGoldLeaf) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
      ctx.lineWidth = Math.max(1.5, framePad * 0.12);
      traceCellShape(
        ctx,
        effectiveShape,
        localX + framePad * 0.35,
        localY + framePad * 0.35,
        cw - framePad * 0.7,
        ch - framePad * 0.7,
        radii
      );
      ctx.stroke();

      // Gold leaf corner filigree medallions
      const cr = Math.max(3, framePad * 0.24);
      const corners = [
        [localX + framePad * 0.55, localY + framePad * 0.55],
        [localX + cw - framePad * 0.55, localY + framePad * 0.55],
        [localX + localX * 0 + framePad * 0.55, localY + ch - framePad * 0.55],
        [localX + cw - framePad * 0.55, localY + ch - framePad * 0.55],
      ];
      ctx.fillStyle = '#FFFBEB';
      for (const [gx, gy] of corners) {
        ctx.beginPath();
        ctx.arc(gx, gy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  const imgBoxX = localX + framePad;
  const imgBoxY = localY + framePad;
  const imgBoxW = Math.max(4, cw - framePad * 2);
  const imgBoxH = Math.max(4, ch - framePad * 2 - bottomExtra);

  ctx.save();
  const innerRadii: [number, number, number, number] =
    framePad > 0
      ? [
          Math.max(0, radii[0] - framePad * 0.5),
          Math.max(0, radii[1] - framePad * 0.5),
          Math.max(0, radii[2] - framePad * 0.5),
          Math.max(0, radii[3] - framePad * 0.5),
        ]
      : radii;
  traceCellShape(ctx, effectiveShape, imgBoxX, imgBoxY, imgBoxW, imgBoxH, innerRadii);
  ctx.clip();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  if (photo) {
    try {
      const src = useHighResOriginals ? photo.originalUrl : photo.thumbUrl;
      const img = await loadHtmlImage(src);

      const sharpAmt = cell.effects.sharpness + (cell.effects.clarity || 0) * 0.6;
      if (sharpAmt > 0) {
        const tempW = Math.min(2000, Math.max(16, Math.round(imgBoxW)));
        const tempH = Math.min(2000, Math.max(16, Math.round(imgBoxH)));
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = tempW;
        tempCanvas.height = tempH;
        const tctx = tempCanvas.getContext('2d');
        if (tctx) {
          tctx.filter = buildCssFilterString(cell.effects);
          drawFittedImage(tctx, img, 0, 0, tempW, tempH, cell);
          tctx.filter = 'none';
          applySharpnessConvolution(tctx, tempW, tempH, sharpAmt);
          ctx.drawImage(tempCanvas, imgBoxX, imgBoxY, imgBoxW, imgBoxH);
        }
      } else {
        ctx.filter = buildCssFilterString(cell.effects);
        if (cell.fitMode === 'fit') {
          ctx.fillStyle = '#F1F5F9';
          ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
        }
        drawFittedImage(ctx, img, imgBoxX, imgBoxY, imgBoxW, imgBoxH, cell);
        ctx.filter = 'none';
      }

      if (cell.effects.warmth > 0) {
        ctx.fillStyle = `rgba(245, 158, 11, ${(cell.effects.warmth / 50) * 0.14})`;
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      } else if (cell.effects.warmth < 0) {
        ctx.fillStyle = `rgba(59, 130, 246, ${(Math.abs(cell.effects.warmth) / 50) * 0.14})`;
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      }
      if (cell.effects.film > 0) {
        ctx.fillStyle = `rgba(16, 185, 129, ${(cell.effects.film / 100) * 0.08})`;
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      }

      if ((cell.effects.vignette || 0) > 0) {
        const vigStr = ((cell.effects.vignette || 0) / 100) * 0.65;
        const vGrad = ctx.createRadialGradient(
          imgBoxX + imgBoxW / 2,
          imgBoxY + imgBoxH / 2,
          Math.min(imgBoxW, imgBoxH) * 0.28,
          imgBoxX + imgBoxW / 2,
          imgBoxY + imgBoxH / 2,
          Math.max(imgBoxW, imgBoxH) * 0.72
        );
        vGrad.addColorStop(0, 'rgba(0,0,0,0)');
        vGrad.addColorStop(1, `rgba(0,0,0,${vigStr})`);
        ctx.fillStyle = vGrad;
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      }

      if (cell.effects.softEdges > 0) {
        const edgeStrength = cell.effects.softEdges / 100;
        const radGrad = ctx.createRadialGradient(
          imgBoxX + imgBoxW / 2,
          imgBoxY + imgBoxH / 2,
          Math.min(imgBoxW, imgBoxH) * (0.45 - edgeStrength * 0.25),
          imgBoxX + imgBoxW / 2,
          imgBoxY + imgBoxH / 2,
          Math.max(imgBoxW, imgBoxH) * 0.72
        );
        radGrad.addColorStop(0, 'rgba(255,255,255,0)');
        radGrad.addColorStop(
          1,
          bg.type === 'solid' ? bg.color1 : 'rgba(255,255,255,0.85)'
        );
        ctx.fillStyle = radGrad;
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      }
    } catch {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
    }
  } else {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
  }
  ctx.restore();

  if (isFilm) {
    ctx.fillStyle = '#F8FAFC';
    const holeW = Math.max(4, framePad * 0.65);
    const holeH = Math.max(3, framePad * 0.45);
    const step = holeW * 2.1;
    for (let hx = localX + holeW; hx < localX + cw - holeW; hx += step) {
      ctx.fillRect(hx, localY + framePad * 0.22, holeW, holeH);
      ctx.fillRect(hx, localY + ch - framePad * 0.67, holeW, holeH);
    }
  }

  if (isPolaroid && cell.caption) {
    ctx.fillStyle = '#334155';
    const capSize = Math.max(10, Math.round(bottomExtra * 0.42));
    ctx.font = `500 ${capSize}px ${resolveCanvasFontFamily('var(--font-sans), "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif')}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cell.caption, 0, localY + ch - bottomExtra / 2, cw - framePad * 2);
  }

  if (cell.shapeText && cell.shapeText.trim()) {
    ctx.save();
    traceCellShape(ctx, effectiveShape, imgBoxX, imgBoxY, imgBoxW, imgBoxH, innerRadii);
    ctx.clip();
    const sFontPx = Math.max(10, Math.round((cell.shapeTextSize || 24) * scaleFactor));
    const sWeight = cell.shapeTextBold !== false ? '700' : '400';
    const sStyle = cell.shapeTextItalic ? 'italic' : 'normal';
    const sFont = resolveCanvasFontFamily(
      cell.shapeTextFont || 'var(--font-display), Outfit, "Noto Sans Devanagari", sans-serif'
    );
    ctx.font = `${sStyle} ${sWeight} ${sFontPx}px ${sFont}`;
    const lines = wrapCanvasLines(ctx, cell.shapeText, Math.max(24, imgBoxW * 0.82));
    const lh = sFontPx * 1.18;
    const pos = cell.shapeTextPos || 'bottom';
    const blockH = lines.length * lh + sFontPx * 0.6;
    const cyText =
      pos === 'top'
        ? imgBoxY + blockH / 2 + imgBoxH * 0.05
        : pos === 'center'
        ? imgBoxY + imgBoxH / 2
        : imgBoxY + imgBoxH - blockH / 2 - imgBoxH * 0.05;

    const bgOp = cell.shapeTextBgOpacity ?? 55;
    if (bgOp > 0) {
      ctx.save();
      ctx.globalAlpha *= bgOp / 100;
      ctx.fillStyle = cell.shapeTextBgColor || '#0F172A';
      ctx.fillRect(imgBoxX, cyText - blockH / 2, imgBoxW, blockH);
      ctx.restore();
    }

    ctx.fillStyle = cell.shapeTextColor || '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const firstY = cyText - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, imgBoxX + imgBoxW / 2, firstY + idx * lh, imgBoxW * 0.88);
    });
    ctx.restore();
  }

  if (cell.borderThickness > 0) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.lineWidth = cell.borderThickness * scaleFactor;
    ctx.strokeStyle = cell.borderColor || '#FFFFFF';
    traceCellShape(ctx, effectiveShape, localX, localY, cw, ch, radii);
    ctx.stroke();
  }

  // Decorative Polaroid Washi / Masking Tape Strips on top corners
  if (isPolaroidTape) {
    const tapeW = Math.max(24, cw * 0.24);
    const tapeH = Math.max(9, ch * 0.075);
    const drawTapeStrip = (tx: number, ty: number, angleDeg: number) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.72)';
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
      ctx.lineWidth = Math.max(1, scaleFactor);
      ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
      ctx.strokeRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
      ctx.restore();
    };
    drawTapeStrip(localX + cw * 0.12, localY + framePad * 0.15, -28);
    drawTapeStrip(localX + cw * 0.88, localY + framePad * 0.15, 28);
  }
}

export async function renderCollageToCanvas(
  page: CollagePage,
  photos: PhotoAsset[],
  options: RenderOptions
): Promise<HTMLCanvasElement> {
  const { targetWidth, targetHeight, useHighResOriginals = true, tile } = options;
  const photoMap = new Map<string, PhotoAsset>(photos.map((p) => [p.id, p]));

  const canvas = document.createElement('canvas');
  if (tile) {
    canvas.width = Math.ceil(targetWidth / tile.cols);
    canvas.height = Math.ceil(targetHeight / tile.rows);
  } else {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (tile) {
    const offsetX = -Math.floor((targetWidth / tile.cols) * tile.col);
    const offsetY = -Math.floor((targetHeight / tile.rows) * tile.row);
    ctx.translate(offsetX, offsetY);
  }

  const scaleFactor = targetWidth / 1000;

  await renderBackground(ctx, page.background, targetWidth, targetHeight, scaleFactor);

  const paddingPx = page.padding * scaleFactor;
  const gapPx = page.gap * scaleFactor;
  const innerX = paddingPx;
  const innerY = paddingPx;
  const innerW = Math.max(10, targetWidth - paddingPx * 2);
  const innerH = Math.max(10, targetHeight - paddingPx * 2);

  const sortedCells = [...page.cells]
    .filter((c) => c.visible !== false)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const cell of sortedCells) {
    const rawX = innerX + cell.x * innerW;
    const rawY = innerY + cell.y * innerH;
    const rawW = cell.w * innerW;
    const rawH = cell.h * innerH;

    const inset = gapPx / 2 + cell.margin * scaleFactor;
    const cx = rawX + inset;
    const cy = rawY + inset;
    const cw = Math.max(4, rawW - inset * 2);
    const ch = Math.max(4, rawH - inset * 2);
    const photo = cell.photoId ? photoMap.get(cell.photoId) : undefined;
    const blend = cell.blendMode || 'source-over';
    const alpha = Math.max(0.05, Math.min(1, cell.effects.opacity / 100));

    if (blend !== 'source-over') {
      const marginBuf = Math.ceil(
        Math.max(cell.effects.shadow, cell.effects.glow, cell.borderThickness) * scaleFactor + 8
      );
      const offW = Math.min(4096, Math.max(8, Math.ceil(cw) + marginBuf * 2));
      const offH = Math.min(4096, Math.max(8, Math.ceil(ch) + marginBuf * 2));
      const offCanvas = document.createElement('canvas');
      offCanvas.width = offW;
      offCanvas.height = offH;
      const octx = offCanvas.getContext('2d');
      if (octx) {
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.translate(offW / 2, offH / 2);
        await drawCellVisuals(
          octx,
          cell,
          photo,
          -cw / 2,
          -ch / 2,
          cw,
          ch,
          scaleFactor,
          useHighResOriginals,
          page.background
        );
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = blend;
        ctx.translate(cx + cw / 2, cy + ch / 2);
        if (cell.rotation !== 0) ctx.rotate((cell.rotation * Math.PI) / 180);
        ctx.drawImage(offCanvas, -offW / 2, -offH / 2);
        ctx.restore();
        continue;
      }
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(cx + cw / 2, cy + ch / 2);
    if (cell.rotation !== 0) {
      ctx.rotate((cell.rotation * Math.PI) / 180);
    }
    await drawCellVisuals(
      ctx,
      cell,
      photo,
      -cw / 2,
      -ch / 2,
      cw,
      ch,
      scaleFactor,
      useHighResOriginals,
      page.background
    );
    ctx.restore();
  }

  for (const sticker of page.stickers) {
    if (sticker.visible === false) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, sticker.opacity / 100));
    ctx.globalCompositeOperation = sticker.blendMode || 'source-over';
    const sx = sticker.x * targetWidth;
    const sy = sticker.y * targetHeight;
    const sw = sticker.size * targetWidth * (sticker.widthScale ?? 1);
    const sh = sticker.size * targetWidth * (sticker.heightScale ?? 1);
    ctx.translate(sx, sy);
    if (sticker.rotation) ctx.rotate((sticker.rotation * Math.PI) / 180);

    if ((sticker.shape === 'qr' || sticker.shape === 'logo') && sticker.imageUrl) {
      try {
        const sImg = await loadHtmlImage(sticker.imageUrl);
        const ratio = sImg.naturalWidth / Math.max(1, sImg.naturalHeight);
        const drawH =
          sticker.shape === 'qr'
            ? sh
            : ((sticker.size * targetWidth) / ratio) * (sticker.heightScale ?? 1);

        ctx.save();
        if ((sticker.shadowBlur || 0) > 0) {
          ctx.shadowColor = sticker.shadowColor || 'rgba(15, 23, 42, 0.28)';
          ctx.shadowBlur = (sticker.shadowBlur || 0) * scaleFactor;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = Math.max(1, (sticker.shadowBlur || 0) * 0.2 * scaleFactor);
        }

        const cr = Math.min(Math.min(sw, drawH) / 2, (sticker.cornerRadius || 0) * scaleFactor);
        if (cr > 0) {
          traceRoundedRect(ctx, -sw / 2, -drawH / 2, sw, drawH, [cr, cr, cr, cr]);
          ctx.clip();
        }

        ctx.save();
        ctx.scale(sticker.flipX ? -1 : 1, sticker.flipY ? -1 : 1);
        if (sticker.tintEnabled && sticker.tintColor) {
          const tintC = document.createElement('canvas');
          tintC.width = Math.max(2, Math.round(sw));
          tintC.height = Math.max(2, Math.round(drawH));
          const tctx = tintC.getContext('2d');
          if (tctx) {
            tctx.drawImage(sImg, 0, 0, tintC.width, tintC.height);
            tctx.globalCompositeOperation = 'source-atop';
            tctx.fillStyle = sticker.tintColor;
            tctx.fillRect(0, 0, tintC.width, tintC.height);
            ctx.drawImage(tintC, -sw / 2, -drawH / 2, sw, drawH);
          } else {
            ctx.drawImage(sImg, -sw / 2, -drawH / 2, sw, drawH);
          }
        } else {
          ctx.drawImage(sImg, -sw / 2, -drawH / 2, sw, drawH);
        }
        ctx.restore();

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        if ((sticker.strokeWidth || 0) > 0 && sticker.strokeColor) {
          ctx.lineWidth = (sticker.strokeWidth || 0) * scaleFactor;
          ctx.strokeStyle = sticker.strokeColor;
          traceRoundedRect(ctx, -sw / 2, -drawH / 2, sw, drawH, [cr, cr, cr, cr]);
          ctx.stroke();
        }
        ctx.restore();

        // Render editable text centered over logo/asset if specified
        if (sticker.text && sticker.text.trim()) {
          const fontPx = Math.max(9, Math.round((sticker.fontSize || 24) * scaleFactor));
          const weight = sticker.bold !== false ? '700' : '400';
          const style = sticker.italic ? 'italic' : 'normal';
          const resolvedFont = resolveCanvasFontFamily(
            sticker.fontFamily || 'var(--font-display), Outfit, "Noto Sans Devanagari", sans-serif'
          );
          ctx.font = `${style} ${weight} ${fontPx}px ${resolvedFont}`;
          ctx.fillStyle = sticker.textColor || '#FFFFFF';
          ctx.textAlign = sticker.align || 'center';
          ctx.textBaseline = 'middle';
          const maxW = Math.max(24, sw * 0.8);
          const lines = wrapCanvasLines(ctx, sticker.text, maxW);
          const lh = fontPx * 1.18;
          const startY = -((lines.length - 1) * lh) / 2;
          const alignX =
            sticker.align === 'left' ? -maxW / 2 : sticker.align === 'right' ? maxW / 2 : 0;
          lines.forEach((line, i) => {
            const ly = startY + i * lh;
            ctx.fillText(line, alignX, ly, maxW);
          });
        }
      } catch {
        // Ignore
      }
    } else {
      drawStickerShape(ctx, sticker, sw, sh, scaleFactor);
    }
    ctx.restore();
  }

  for (const txt of page.texts) {
    if (txt.visible === false) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, txt.opacity / 100));
    ctx.globalCompositeOperation = txt.blendMode || 'source-over';
    const tx = txt.x * targetWidth;
    const ty = txt.y * targetHeight;
    ctx.translate(tx, ty);
    if (txt.rotation) ctx.rotate((txt.rotation * Math.PI) / 180);

    const fontPx = Math.max(10, Math.round(txt.fontSize * scaleFactor));
    const weight = txt.bold ? '700' : '400';
    const style = txt.italic ? 'italic' : 'normal';
    const resolvedFont = resolveCanvasFontFamily(txt.fontFamily);
    ctx.font = `${style} ${weight} ${fontPx}px ${resolvedFont}`;
    if ('letterSpacing' in ctx && typeof txt.letterSpacing === 'number') {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${
        txt.letterSpacing * scaleFactor
      }px`;
    }
    ctx.textAlign = txt.align;
    ctx.textBaseline = 'middle';

    const displayText = applyTextTransform(txt.text, txt.textTransform);
    const lines = displayText.split('\n');
    const lineHeight = fontPx * (txt.lineHeight || 1.25);
    const totalH = lines.length * lineHeight;
    const lineWidths = lines.map((l) => Math.max(12, ctx.measureText(l).width));
    const maxLineW = Math.max(...lineWidths, 20);

    // Optional text background plate
    if ((txt.bgOpacity || 0) > 0) {
      const pad = (txt.bgPadding ?? 16) * scaleFactor;
      const boxW = maxLineW + pad * 2;
      const boxH = totalH + pad * 1.2;
      const boxX =
        txt.align === 'left' ? -pad : txt.align === 'right' ? -boxW + pad : -boxW / 2;
      const boxY = -boxH / 2;
      const rad = (txt.bgRadius ?? 8) * scaleFactor;
      ctx.save();
      ctx.globalAlpha *= (txt.bgOpacity || 0) / 100;
      ctx.fillStyle = txt.bgColor || '#FFFFFF';
      traceRoundedRect(ctx, boxX, boxY, boxW, boxH, [rad, rad, rad, rad]);
      ctx.fill();
      ctx.restore();
    }

    if (txt.shadowBlur > 0 || txt.shadowOffsetX || txt.shadowOffsetY) {
      ctx.shadowColor = txt.shadowColor || 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = txt.shadowBlur * scaleFactor;
      ctx.shadowOffsetX = (txt.shadowOffsetX ?? 0) * scaleFactor;
      ctx.shadowOffsetY = (txt.shadowOffsetY ?? 2) * scaleFactor;
    }

    const startY = -((lines.length - 1) * lineHeight) / 2;
    const curveDeg = txt.curveAngle || 0;

    if (Math.abs(curveDeg) > 2) {
      // Curved / arc text rendering along circular path
      const totalSpanRad = (curveDeg * Math.PI) / 180;
      const direction = curveDeg >= 0 ? 1 : -1;
      lines.forEach((line, idx) => {
        const chars = Array.from(line);
        const lineW = Math.max(40, ctx.measureText(line).width);
        const radius = Math.max(fontPx * 1.4, lineW / Math.max(0.25, Math.abs(totalSpanRad)));
        const cyArc = direction * radius + startY + idx * lineHeight;
        let acc = 0;
        const charWidths = chars.map((ch) => Math.max(4, ctx.measureText(ch).width + (txt.letterSpacing || 0) * scaleFactor));
        const sumW = charWidths.reduce((a, b) => a + b, 0);

        chars.forEach((ch, ci) => {
          const cw = charWidths[ci];
          const midOffset = acc + cw / 2 - sumW / 2;
          const theta = (midOffset / radius) * direction;
          ctx.save();
          ctx.translate(0, cyArc);
          ctx.rotate(theta);
          ctx.translate(0, -direction * radius);
          ctx.textAlign = 'center';
          if (txt.strokeWidth > 0) {
            ctx.lineWidth = txt.strokeWidth * scaleFactor;
            ctx.strokeStyle = txt.strokeColor || '#000000';
            ctx.lineJoin = 'round';
            ctx.strokeText(ch, 0, 0);
          }
          ctx.fillStyle = txt.color || '#0F172A';
          ctx.fillText(ch, 0, 0);
          ctx.restore();
          acc += cw;
        });
      });
    } else {
      lines.forEach((line, idx) => {
        const ly = startY + idx * lineHeight;
        const lw = lineWidths[idx];
        if (txt.strokeWidth > 0) {
          ctx.lineWidth = txt.strokeWidth * scaleFactor;
          ctx.strokeStyle = txt.strokeColor || '#000000';
          ctx.lineJoin = 'round';
          ctx.strokeText(line, 0, ly);
        }

        if (txt.gradientEnabled && txt.gradientColor2) {
          const xStart = txt.align === 'left' ? 0 : txt.align === 'right' ? -lw : -lw / 2;
          const grad = ctx.createLinearGradient(xStart, ly - fontPx / 2, xStart + lw, ly + fontPx / 2);
          grad.addColorStop(0, txt.color || '#0F172A');
          grad.addColorStop(1, txt.gradientColor2);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = txt.color || '#0F172A';
        }
        ctx.fillText(line, 0, ly);

        // Underline / Strikethrough
        if (txt.underline || txt.strikethrough) {
          const lineThick = Math.max(1.5, fontPx * 0.065);
          const xStart = txt.align === 'left' ? 0 : txt.align === 'right' ? -lw : -lw / 2;
          ctx.save();
          ctx.strokeStyle = txt.color || '#0F172A';
          ctx.lineWidth = lineThick;
          if (txt.underline) {
            ctx.beginPath();
            ctx.moveTo(xStart, ly + fontPx * 0.44);
            ctx.lineTo(xStart + lw, ly + fontPx * 0.44);
            ctx.stroke();
          }
          if (txt.strikethrough) {
            ctx.beginPath();
            ctx.moveTo(xStart, ly);
            ctx.lineTo(xStart + lw, ly);
            ctx.stroke();
          }
          ctx.restore();
        }
      });
    }

    ctx.restore();
  }

  // Freehand Draw / Brush Strokes (Design Studio layers)
  if (page.drawStrokes && page.drawStrokes.length > 0) {
    for (const stroke of page.drawStrokes) {
      if (stroke.visible === false || stroke.points.length < 2) continue;
      ctx.save();
      ctx.lineCap = stroke.tool === 'marker' ? 'square' : 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stroke.color || '#2563EB';
      ctx.lineWidth = Math.max(1.5, stroke.width * scaleFactor);
      ctx.globalAlpha = Math.max(0.05, Math.min(1, (stroke.opacity ?? 100) / 100));
      if (stroke.tool === 'highlighter') {
        ctx.globalAlpha *= 0.45;
      } else if (stroke.tool === 'neon') {
        ctx.shadowColor = stroke.color || '#2563EB';
        ctx.shadowBlur = Math.max(6, stroke.width * scaleFactor * 1.8);
      }
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * targetWidth, stroke.points[0].y * targetHeight);
      for (let i = 1; i < stroke.points.length; i++) {
        const prev = stroke.points[i - 1];
        const curr = stroke.points[i];
        const mx = ((prev.x + curr.x) / 2) * targetWidth;
        const my = ((prev.y + curr.y) / 2) * targetHeight;
        ctx.quadraticCurveTo(prev.x * targetWidth, prev.y * targetHeight, mx, my);
      }
      const last = stroke.points[stroke.points.length - 1];
      ctx.lineTo(last.x * targetWidth, last.y * targetHeight);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (!tile && options.cmykSoftProof) {
    applyCmykSoftProofToCanvas(canvas);
  }

  if (!tile && options.drawCropMarks) {
    const dpiVal = options.dpi ?? page.canvas.dpi ?? 300;
    const bleedMm = options.bleedMm ?? page.printPrep?.bleedMm ?? 3;
    const trimX = bleedMm > 0
      ? Math.round((convertMmToPixels(bleedMm, dpiVal) / Math.max(1, page.canvas.pixelWidth)) * targetWidth)
      : Math.max(18, Math.round(targetWidth * 0.015));
    const trimY = bleedMm > 0
      ? Math.round((convertMmToPixels(bleedMm, dpiVal) / Math.max(1, page.canvas.pixelHeight)) * targetHeight)
      : Math.max(18, Math.round(targetHeight * 0.015));
    if (trimX > 4 && trimY > 4) {
      const markLenX = Math.max(10, trimX - 4);
      const markLenY = Math.max(10, trimY - 4);
      ctx.save();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(1.5, targetWidth * 0.0012);
      // Top-Left
      ctx.beginPath();
      ctx.moveTo(trimX, 0);
      ctx.lineTo(trimX, markLenY);
      ctx.moveTo(0, trimY);
      ctx.lineTo(markLenX, trimY);
      // Top-Right
      ctx.moveTo(targetWidth - trimX, 0);
      ctx.lineTo(targetWidth - trimX, markLenY);
      ctx.moveTo(targetWidth, trimY);
      ctx.lineTo(targetWidth - markLenX, trimY);
      // Bottom-Left
      ctx.moveTo(trimX, targetHeight);
      ctx.lineTo(trimX, targetHeight - markLenY);
      ctx.moveTo(0, targetHeight - trimY);
      ctx.lineTo(markLenX, targetHeight - trimY);
      // Bottom-Right
      ctx.moveTo(targetWidth - trimX, targetHeight);
      ctx.lineTo(targetWidth - trimX, targetHeight - markLenY);
      ctx.moveTo(targetWidth, targetHeight - trimY);
      ctx.lineTo(targetWidth - markLenX, targetHeight - trimY);
      ctx.stroke();
      ctx.restore();
    }
  }

  return canvas;
}

function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  cell: CollageCell
) {
  const iw = img.naturalWidth || 100;
  const ih = img.naturalHeight || 100;
  const baseScale =
    cell.fitMode === 'fit' ? Math.min(boxW / iw, boxH / ih) : Math.max(boxW / iw, boxH / ih);
  const finalScale = baseScale * Math.max(1, cell.zoom);
  const dw = iw * finalScale;
  const dh = ih * finalScale;

  const maxOffsetX = Math.max(0, (dw - boxW) / 2);
  const maxOffsetY = Math.max(0, (dh - boxH) / 2);
  const cx = boxX + boxW / 2 + cell.panX * maxOffsetX;
  const cy = boxY + boxH / 2 + cell.panY * maxOffsetY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(cell.flipX ? -1 : 1, cell.flipY ? -1 : 1);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

export async function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number,
  dpi: number
): Promise<Blob> {
  return encodeCanvasToFormat(canvas, format, quality, dpi);
}

export async function exportTiledZip(
  page: CollagePage,
  photos: PhotoAsset[],
  targetWidth: number,
  targetHeight: number,
  tileGrid: number,
  format: ExportFormat,
  quality: number,
  dpi: number,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const zip = new JSZip();
  const total = tileGrid * tileGrid;
  let done = 0;

  for (let row = 0; row < tileGrid; row++) {
    for (let col = 0; col < tileGrid; col++) {
      const tileCanvas = await renderCollageToCanvas(page, photos, {
        targetWidth,
        targetHeight,
        useHighResOriginals: true,
        tile: { col, row, cols: tileGrid, rows: tileGrid },
      });
      const blob = await encodeCanvasToFormat(tileCanvas, format, quality, dpi);
      const ext = format === 'jpeg' ? 'jpg' : format;
      zip.file(`HereCollage_tile_r${row + 1}_c${col + 1}.${ext}`, blob);
      done++;
      onProgress?.(Math.round((done / total) * 100));
    }
  }

  return zip.generateAsync({ type: 'blob' });
}

export async function exportMultiPagePdfBlob(
  pages: CollagePage[],
  photos: PhotoAsset[],
  dpi: number,
  quality: number,
  options?: { drawCropMarks?: boolean; cmykSoftProof?: boolean }
): Promise<Blob> {
  const rendered: HTMLCanvasElement[] = [];
  for (const p of pages) {
    // Cap individual PDF page size to safe browser canvas dimensions while honoring aspect ratio
    const maxPx = 4200;
    const scale = Math.min(1, maxPx / Math.max(1, p.canvas.pixelWidth, p.canvas.pixelHeight));
    const tw = Math.max(200, Math.round(p.canvas.pixelWidth * scale));
    const th = Math.max(200, Math.round(p.canvas.pixelHeight * scale));
    const c = await renderCollageToCanvas(p, photos, {
      targetWidth: tw,
      targetHeight: th,
      useHighResOriginals: true,
      dpi,
      bleedMm: p.printPrep?.bleedMm ?? 3,
      drawCropMarks: options?.drawCropMarks ?? p.printPrep?.showCropMarks,
      cmykSoftProof: options?.cmykSoftProof ?? p.printPrep?.cmykSoftProof,
    });
    rendered.push(c);
  }
  return encodeCanvasesToPdfBlob(rendered, dpi, quality);
}
