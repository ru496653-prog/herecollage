import { PhotoAsset } from './types';
import { loadHtmlImage } from './canvas-renderer';

export type LocalBgRemoveMode = 'edge-flood' | 'chroma-key' | 'subject-contrast';

export interface EnhanceParams {
  autoTone: boolean;
  brightness: number; // 50..150
  contrast: number; // 50..150
  saturation: number; // 0..200
  vibrance: number; // -50..100
  highlights: number; // -50..50
  shadows: number; // -50..50
  clarity: number; // 0..100
  warmth: number; // -50..50
  sharpness: number; // 0..100
  denoise: number; // 0..100
  vignette: number; // 0..100
  sepia?: number; // 0..100
  grayscale?: number; // 0..100
  tintHex?: string;
  tintOpacity?: number; // 0..45
}

export const DEFAULT_ENHANCE_PARAMS: EnhanceParams = {
  autoTone: false,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  vibrance: 0,
  highlights: 0,
  shadows: 0,
  clarity: 0,
  warmth: 0,
  sharpness: 0,
  denoise: 0,
  vignette: 0,
  sepia: 0,
  grayscale: 0,
  tintHex: '#FFFFFF',
  tintOpacity: 0,
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Local Background Removal Engine (works 100% offline in browser).
 */
export function removeBackgroundLocal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: LocalBgRemoveMode,
  tolerance: number, // 5..100
  chromaHex = '#00FF00'
) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  if (mode === 'edge-flood') {
    const sampleOffsets = [
      0,
      (width - 1) * 4,
      (height - 1) * width * 4,
      ((height - 1) * width + (width - 1)) * 4,
      Math.floor(width / 2) * 4,
      (Math.floor(height / 2) * width) * 4,
    ];
    let refR = 0;
    let refG = 0;
    let refB = 0;
    for (const off of sampleOffsets) {
      refR += data[off];
      refG += data[off + 1];
      refB += data[off + 2];
    }
    refR /= sampleOffsets.length;
    refG /= sampleOffsets.length;
    refB /= sampleOffsets.length;

    const maxDist = tolerance * 2.4;
    const softDist = maxDist * 1.38;
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;

    const push = (x: number, y: number) => {
      const idx = y * width + x;
      if (visited[idx]) return;
      const p = idx * 4;
      const dist = Math.hypot(data[p] - refR, data[p + 1] - refG, data[p + 2] - refB);
      if (dist <= softDist) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < width; x++) {
      push(x, 0);
      push(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      push(0, y);
      push(width - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % width;
      const y = (idx - x) / width;
      const p = idx * 4;
      const dist = Math.hypot(data[p] - refR, data[p + 1] - refG, data[p + 2] - refB);

      if (dist <= maxDist) {
        data[p + 3] = 0;
      } else {
        const alphaScale = (dist - maxDist) / Math.max(1, softDist - maxDist);
        data[p + 3] = Math.round(data[p + 3] * alphaScale);
      }

      if (x > 0) push(x - 1, y);
      if (x < width - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < height - 1) push(x, y + 1);
    }
  } else if (mode === 'chroma-key') {
    const [kr, kg, kb] = hexToRgb(chromaHex);
    const maxDist = tolerance * 2.6;
    const softDist = maxDist * 1.35;

    for (let i = 0; i < data.length; i += 4) {
      const dist = Math.hypot(data[i] - kr, data[i + 1] - kg, data[i + 2] - kb);
      if (dist <= maxDist) {
        data[i + 3] = 0;
      } else if (dist <= softDist) {
        const f = (dist - maxDist) / (softDist - maxDist);
        data[i + 3] = Math.round(data[i + 3] * f);
      }
    }
  } else {
    // Subject Contrast Separation: estimates edge background palette + center foreground bias
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let count = 0;
    for (let x = 0; x < width; x += 4) {
      const top = x * 4;
      const bot = ((height - 1) * width + x) * 4;
      bgR += data[top] + data[bot];
      bgG += data[top + 1] + data[bot + 1];
      bgB += data[top + 2] + data[bot + 2];
      count += 2;
    }
    bgR /= Math.max(1, count);
    bgG /= Math.max(1, count);
    bgB /= Math.max(1, count);

    const cx = width / 2;
    const cy = height / 2;
    const maxRad = Math.hypot(cx, cy);
    const thresh = tolerance * 2.2;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = (y * width + x) * 4;
        const colorDist = Math.hypot(data[p] - bgR, data[p + 1] - bgG, data[p + 2] - bgB);
        const radialBias = (Math.hypot(x - cx, y - cy) / maxRad) * 45;
        const score = colorDist - radialBias;
        if (score < thresh * 0.65) {
          data[p + 3] = 0;
        } else if (score < thresh) {
          const f = (score - thresh * 0.65) / (thresh * 0.35);
          data[p + 3] = Math.round(data[p + 3] * f);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Applies an AI-detected subject polygon mask with soft anti-aliased edge feathering.
 */
export function applyPolygonMask(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  polygon: { x: number; y: number }[],
  featherPx = 4
) {
  if (polygon.length < 3) return;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return;

  mctx.clearRect(0, 0, width, height);
  if (featherPx > 0) {
    mctx.filter = `blur(${featherPx}px)`;
  }
  mctx.fillStyle = '#FFFFFF';
  mctx.beginPath();
  polygon.forEach((pt, idx) => {
    const px = Math.max(0, Math.min(1, pt.x)) * width;
    const py = Math.max(0, Math.min(1, pt.y)) * height;
    if (idx === 0) mctx.moveTo(px, py);
    else mctx.lineTo(px, py);
  });
  mctx.closePath();
  mctx.fill();
  mctx.filter = 'none';

  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(maskCanvas, 0, 0);
  ctx.restore();
}

/**
 * Pixel-accurate local Photo Enhancer pipeline (Auto-Tone, Highlights/Shadows, Vibrance, Clarity, Sharpen, Denoise, Vignette).
 */
export function applyPhotoEnhancements(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: EnhanceParams
) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  // 1. Optional Auto-Tone histogram stretch (1st to 99th percentile luminance)
  let minLum = 0;
  let maxLum = 255;
  if (params.autoTone) {
    const hist = new Uint32Array(256);
    const totalPixels = width * height;
    for (let i = 0; i < d.length; i += 4) {
      const l = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      hist[l]++;
    }
    let acc = 0;
    const lowTarget = totalPixels * 0.012;
    const highTarget = totalPixels * 0.988;
    for (let i = 0; i < 256; i++) {
      acc += hist[i];
      if (acc >= lowTarget) {
        minLum = i;
        break;
      }
    }
    acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += hist[i];
      if (acc >= highTarget) {
        maxLum = i;
        break;
      }
    }
    if (maxLum - minLum < 30) {
      minLum = 0;
      maxLum = 255;
    }
  }

  const stretchScale = 255 / Math.max(1, maxLum - minLum);
  const brightFactor = params.brightness / 100;
  const contrastFactor = Math.pow(params.contrast / 100, 1.15);
  const satFactor = params.saturation / 100;
  const vibFactor = params.vibrance / 100;
  const shadowBoost = params.shadows / 100;
  const highlightBoost = params.highlights / 100;
  const warmth = params.warmth * 0.9;
  const sepiaMix = Math.max(0, Math.min(1, (params.sepia ?? 0) / 100));
  const grayMix = Math.max(0, Math.min(1, (params.grayscale ?? 0) / 100));
  const tintAlpha = Math.max(0, Math.min(0.45, (params.tintOpacity ?? 0) / 100));
  const [tintR, tintG, tintB] = params.tintHex ? hexToRgb(params.tintHex) : [255, 255, 255];

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (params.autoTone) {
      r = (r - minLum) * stretchScale;
      g = (g - minLum) * stretchScale;
      b = (b - minLum) * stretchScale;
    }

    // Brightness & Contrast
    r = (r * brightFactor - 128) * contrastFactor + 128;
    g = (g * brightFactor - 128) * contrastFactor + 128;
    b = (b * brightFactor - 128) * contrastFactor + 128;

    // Highlights & Shadows recovery
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (shadowBoost !== 0 && lum < 0.5) {
      const w = Math.pow(1 - lum * 2, 1.5) * shadowBoost * 55;
      r += w;
      g += w;
      b += w;
    }
    if (highlightBoost !== 0 && lum > 0.5) {
      const w = Math.pow((lum - 0.5) * 2, 1.5) * highlightBoost * 55;
      r += w;
      g += w;
      b += w;
    }

    // Warmth
    if (warmth !== 0) {
      r += warmth;
      b -= warmth;
    }

    // Saturation + Vibrance (protects already saturated pixels)
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const curSat = (maxC - minC) / 255;
    const effSat = satFactor + vibFactor * (1 - curSat);
    r = gray + (r - gray) * effSat;
    g = gray + (g - gray) * effSat;
    b = gray + (b - gray) * effSat;

    // Sepia tone blend
    if (sepiaMix > 0) {
      const sr = 0.393 * r + 0.769 * g + 0.189 * b;
      const sg = 0.349 * r + 0.686 * g + 0.168 * b;
      const sb = 0.272 * r + 0.534 * g + 0.131 * b;
      r = r * (1 - sepiaMix) + sr * sepiaMix;
      g = g * (1 - sepiaMix) + sg * sepiaMix;
      b = b * (1 - sepiaMix) + sb * sepiaMix;
    }

    // Grayscale / Monochrome blend
    if (grayMix > 0) {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      r = r * (1 - grayMix) + luma * grayMix;
      g = g * (1 - grayMix) + luma * grayMix;
      b = b * (1 - grayMix) + luma * grayMix;
    }

    // Subtle mood tint wash
    if (tintAlpha > 0) {
      r = r * (1 - tintAlpha) + tintR * tintAlpha;
      g = g * (1 - tintAlpha) + tintG * tintAlpha;
      b = b * (1 - tintAlpha) + tintB * tintAlpha;
    }

    d[i] = Math.max(0, Math.min(255, r));
    d[i + 1] = Math.max(0, Math.min(255, g));
    d[i + 2] = Math.max(0, Math.min(255, b));
  }

  // 2. Denoise (3x3 edge-preserving smooth)
  if (params.denoise > 0 && width > 2 && height > 2) {
    const mix = (params.denoise / 100) * 0.65;
    const copy = new Uint8ClampedArray(d);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) {
          const avg =
            (copy[((y - 1) * width + x) * 4 + c] +
              copy[((y + 1) * width + x) * 4 + c] +
              copy[(y * width + (x - 1)) * 4 + c] +
              copy[(y * width + (x + 1)) * 4 + c] +
              copy[idx + c]) /
            5;
          d[idx + c] = copy[idx + c] * (1 - mix) + avg * mix;
        }
      }
    }
  }

  // 3. Clarity & Sharpness (3x3 unsharp kernel)
  const totalSharp = params.sharpness + params.clarity * 0.65;
  if (totalSharp > 0 && width > 2 && height > 2) {
    const strength = (totalSharp / 100) * 0.6;
    const copy = new Uint8ClampedArray(d);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) {
          const center = copy[idx + c];
          const neighbors =
            copy[((y - 1) * width + x) * 4 + c] +
            copy[((y + 1) * width + x) * 4 + c] +
            copy[(y * width + (x - 1)) * 4 + c] +
            copy[(y * width + (x + 1)) * 4 + c];
          d[idx + c] = Math.max(0, Math.min(255, center + strength * (4 * center - neighbors)));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 4. Vignette
  if (params.vignette > 0) {
    const str = (params.vignette / 100) * 0.65;
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.3,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${str})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
}

/**
 * Generates an updated PhotoAsset from an edited canvas (used after BG removal or Enhancer).
 */
export async function createEditedPhotoAsset(
  source: PhotoAsset,
  canvas: HTMLCanvasElement,
  suffix: string
): Promise<PhotoAsset> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode edited photo'))), 'image/png');
  });
  const url = URL.createObjectURL(blob);
  const baseName = source.name.replace(/\.[^.]+$/, '');
  return {
    ...source,
    name: `${baseName}_${suffix}.png`,
    size: blob.size,
    type: 'image/png',
    width: canvas.width,
    height: canvas.height,
    originalUrl: url,
    thumbUrl: url,
    blob,
  };
}

export async function renderPhotoToTempCanvas(
  photo: PhotoAsset,
  maxDim?: number
): Promise<HTMLCanvasElement> {
  const img = await loadHtmlImage(photo.originalUrl);
  const scale = maxDim ? Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight)) : 1;
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  ctx.drawImage(img, 0, 0, w, h);
  return c;
}

/**
 * Safely rasterizes an AI-generated SVG composition into a high-resolution PNG PhotoAsset.
 */
export async function svgMarkupToPhotoAsset(
  id: string,
  title: string,
  svgMarkup: string
): Promise<PhotoAsset> {
  const sanitized = svgMarkup
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '');

  const svgStart = sanitized.indexOf('<svg');
  const svgEnd = sanitized.lastIndexOf('</svg>');
  if (svgStart === -1 || svgEnd === -1) {
    throw new Error('Invalid AI vector graphic output.');
  }
  let cleanSvg = sanitized.slice(svgStart, svgEnd + 6);
  if (!/\bxmlns\s*=/.test(cleanSvg)) {
    cleanSvg = cleanSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const svgBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await loadHtmlImage(svgUrl);
    const size = 1000;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(img, 0, 0, size, size);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to rasterize AI artwork'))),
        'image/png'
      );
    });
    const url = URL.createObjectURL(pngBlob);
    const safeName = (title || 'ai_artwork')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    return {
      id,
      name: `${safeName || 'ai_artwork'}.png`,
      size: pngBlob.size,
      type: 'image/png',
      width: size,
      height: size,
      originalUrl: url,
      thumbUrl: url,
      blob: pngBlob,
      lastModified: Date.now(),
    };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export interface CurvePoint {
  x: number; // 0..255
  y: number; // 0..255
}

export interface ProPhotoAdjustments extends EnhanceParams {
  exposure: number; // -100..100
  hueShift: number; // -180..180
  blur: number; // 0..25
  levelsBlack: number; // 0..120
  levelsGamma: number; // 0.3..2.5
  levelsWhite: number; // 135..255
  balanceShadows: [number, number, number]; // R/C, G/M, B/Y -50..50
  balanceMidtones: [number, number, number];
  balanceHighlights: [number, number, number];
  curveRgb: CurvePoint[];
  skinRetouch: number; // 0..100
  photoRestore: number; // 0..100
}

export const DEFAULT_PRO_ADJUSTMENTS: ProPhotoAdjustments = {
  ...DEFAULT_ENHANCE_PARAMS,
  exposure: 0,
  hueShift: 0,
  blur: 0,
  levelsBlack: 0,
  levelsGamma: 1,
  levelsWhite: 255,
  balanceShadows: [0, 0, 0],
  balanceMidtones: [0, 0, 0],
  balanceHighlights: [0, 0, 0],
  curveRgb: [
    { x: 0, y: 0 },
    { x: 128, y: 128 },
    { x: 255, y: 255 },
  ],
  skinRetouch: 0,
  photoRestore: 0,
};

export function buildCurveLut(points: CurvePoint[]): Uint8Array {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  if (sorted.length < 2) {
    const id = new Uint8Array(256);
    for (let i = 0; i < 256; i++) id[i] = i;
    return id;
  }
  const lut = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    if (i <= sorted[0].x) {
      lut[i] = Math.max(0, Math.min(255, Math.round(sorted[0].y)));
      continue;
    }
    if (i >= sorted[sorted.length - 1].x) {
      lut[i] = Math.max(0, Math.min(255, Math.round(sorted[sorted.length - 1].y)));
      continue;
    }
    let idx = 0;
    while (idx < sorted.length - 2 && i > sorted[idx + 1].x) idx++;
    const p0 = sorted[Math.max(0, idx - 1)];
    const p1 = sorted[idx];
    const p2 = sorted[idx + 1];
    const p3 = sorted[Math.min(sorted.length - 1, idx + 2)];
    const span = Math.max(1, p2.x - p1.x);
    const t = (i - p1.x) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    // Smooth Catmull-Rom interpolation clamped 0..255
    const val =
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
    lut[i] = Math.max(0, Math.min(255, Math.round(val)));
  }
  return lut;
}

export function applyProPhotoPipeline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  adj: ProPhotoAdjustments
): void {
  // First run base photo enhancements (autoTone, brightness, contrast, highlights/shadows, warmth, saturation, vibrance, sepia, grayscale, denoise, clarity, sharpen)
  applyPhotoEnhancements(ctx, width, height, {
    ...adj,
    vignette: 0, // Apply vignette at the end
  });

  const needsProPass =
    adj.exposure !== 0 ||
    adj.hueShift !== 0 ||
    adj.levelsBlack !== 0 ||
    adj.levelsWhite !== 255 ||
    Math.abs(adj.levelsGamma - 1) > 0.01 ||
    adj.balanceShadows.some((v) => v !== 0) ||
    adj.balanceMidtones.some((v) => v !== 0) ||
    adj.balanceHighlights.some((v) => v !== 0) ||
    adj.skinRetouch > 0 ||
    adj.photoRestore > 0 ||
    adj.curveRgb.some((pt) => Math.abs(pt.x - pt.y) > 1);

  if (needsProPass) {
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;

    // Photo restore: despeckle dust/scratches & neutralize yellow paper cast
    if (adj.photoRestore > 0 && width > 2 && height > 2) {
      const mix = adj.photoRestore / 100;
      const copy = new Uint8ClampedArray(d);
      // 3x3 outlier median suppression + blue-channel white-point restore
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) {
            const p0 = copy[((y - 1) * width + x) * 4 + c];
            const p1 = copy[((y + 1) * width + x) * 4 + c];
            const p2 = copy[(y * width + (x - 1)) * 4 + c];
            const p3 = copy[(y * width + (x + 1)) * 4 + c];
            const avg = (p0 + p1 + p2 + p3) * 0.25;
            const cur = copy[idx + c];
            if (Math.abs(cur - avg) > 28) {
              d[idx + c] = Math.round(cur * (1 - mix * 0.85) + avg * (mix * 0.85));
            }
          }
          // Subtle de-yellowing + punch
          d[idx + 2] = Math.min(255, Math.round(d[idx + 2] + mix * 8));
        }
      }
    }

    // Frequency-preserving skin retouch (targets warm skin-tone pixels without softening hair/eyes/edges)
    if (adj.skinRetouch > 0 && width > 4 && height > 4) {
      const strength = (adj.skinRetouch / 100) * 0.72;
      const copy = new Uint8ClampedArray(d);
      for (let y = 2; y < height - 2; y++) {
        for (let x = 2; x < width - 2; x++) {
          const idx = (y * width + x) * 4;
          const r = copy[idx];
          const g = copy[idx + 1];
          const b = copy[idx + 2];
          // Quick skin chromaticity heuristic
          const isSkin = r > 80 && g > 38 && b > 20 && r > g && r - b > 14;
          if (!isSkin) continue;
          let sumR = 0;
          let sumG = 0;
          let sumB = 0;
          let wSum = 0;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nIdx = ((y + dy) * width + (x + dx)) * 4;
              const diff = Math.abs(copy[nIdx] - r) + Math.abs(copy[nIdx + 1] - g) + Math.abs(copy[nIdx + 2] - b);
              if (diff < 65) {
                sumR += copy[nIdx];
                sumG += copy[nIdx + 1];
                sumB += copy[nIdx + 2];
                wSum++;
              }
            }
          }
          if (wSum > 0) {
            d[idx] = Math.round(r * (1 - strength) + (sumR / wSum) * strength);
            d[idx + 1] = Math.round(g * (1 - strength) + (sumG / wSum) * strength);
            d[idx + 2] = Math.round(b * (1 - strength) + (sumB / wSum) * strength);
          }
        }
      }
    }

    const expMult = Math.pow(2, adj.exposure / 65);
    const levelsSpan = Math.max(10, adj.levelsWhite - adj.levelsBlack);
    const invGamma = 1 / Math.max(0.25, adj.levelsGamma);
    const curveLut = buildCurveLut(adj.curveRgb);
    const hueRad = (adj.hueShift * Math.PI) / 180;
    const cosH = Math.cos(hueRad);
    const sinH = Math.sin(hueRad);
    const doHue = Math.abs(adj.hueShift) > 0.5;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = d[i] * expMult;
      let g = d[i + 1] * expMult;
      let b = d[i + 2] * expMult;

      // Levels LUT mapping
      const mapLvl = (v: number) => {
        const norm = Math.max(0, Math.min(1, (v - adj.levelsBlack) / levelsSpan));
        return Math.round(Math.pow(norm, invGamma) * 255);
      };
      r = curveLut[mapLvl(r)];
      g = curveLut[mapLvl(g)];
      b = curveLut[mapLvl(b)];

      // Color balance across tonal zones
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const wShad = Math.max(0, 1 - lum * 2.5);
      const wHigh = Math.max(0, (lum - 0.6) * 2.5);
      const wMid = Math.max(0, 1 - Math.abs(lum - 0.5) * 2);
      r += adj.balanceShadows[0] * wShad + adj.balanceMidtones[0] * wMid + adj.balanceHighlights[0] * wHigh;
      g += adj.balanceShadows[1] * wShad + adj.balanceMidtones[1] * wMid + adj.balanceHighlights[1] * wHigh;
      b += adj.balanceShadows[2] * wShad + adj.balanceMidtones[2] * wMid + adj.balanceHighlights[2] * wHigh;

      // Orthogonal RGB hue rotation matrix
      if (doHue) {
        const m00 = 0.213 + cosH * 0.787 - sinH * 0.213;
        const m01 = 0.715 - cosH * 0.715 - sinH * 0.715;
        const m02 = 0.072 - cosH * 0.072 + sinH * 0.928;
        const m10 = 0.213 - cosH * 0.213 + sinH * 0.143;
        const m11 = 0.715 + cosH * 0.285 + sinH * 0.14;
        const m12 = 0.072 - cosH * 0.072 - sinH * 0.283;
        const m20 = 0.213 - cosH * 0.213 - sinH * 0.787;
        const m21 = 0.715 - cosH * 0.715 + sinH * 0.715;
        const m22 = 0.072 + cosH * 0.928 + sinH * 0.072;
        const nr = r * m00 + g * m01 + b * m02;
        const ng = r * m10 + g * m11 + b * m12;
        const nb = r * m20 + g * m21 + b * m22;
        r = nr;
        g = ng;
        b = nb;
      }

      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // Gaussian Blur pass via offscreen filter if requested
  if (adj.blur > 0) {
    const tmp = document.createElement('canvas');
    tmp.width = width;
    tmp.height = height;
    const tctx = tmp.getContext('2d');
    if (tctx) {
      tctx.filter = `blur(${adj.blur}px)`;
      tctx.drawImage(ctx.canvas, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(tmp, 0, 0);
    }
  }

  if (adj.vignette > 0) {
    const str = (adj.vignette / 100) * 0.65;
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.3,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${str})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
}

/**
 * Applies projective keystone + horizontal/vertical perspective warp to a canvas.
 */
export function applyPerspectiveWarp(
  srcCanvas: HTMLCanvasElement,
  hSkewDeg: number, // -30..30
  vSkewDeg: number, // -30..30
  keystoneV: number, // -40..40 (top/bottom taper %)
  keystoneH: number // -40..40 (left/right taper %)
): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return srcCanvas;

  if (
    Math.abs(hSkewDeg) < 0.2 &&
    Math.abs(vSkewDeg) < 0.2 &&
    Math.abs(keystoneV) < 0.2 &&
    Math.abs(keystoneH) < 0.2
  ) {
    ctx.drawImage(srcCanvas, 0, 0);
    return out;
  }

  // First apply skew transform onto an intermediate canvas
  const skewed = document.createElement('canvas');
  skewed.width = w;
  skewed.height = h;
  const sctx = skewed.getContext('2d');
  if (!sctx) return srcCanvas;
  sctx.save();
  sctx.translate(w / 2, h / 2);
  sctx.transform(
    1,
    Math.tan((vSkewDeg * Math.PI) / 180),
    Math.tan((hSkewDeg * Math.PI) / 180),
    1,
    0,
    0
  );
  sctx.drawImage(srcCanvas, -w / 2, -h / 2);
  sctx.restore();

  // Strip-wise vertical & horizontal trapezoid keystone sampling
  const strips = 64;
  if (Math.abs(keystoneV) >= 0.2) {
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext('2d');
    if (tctx) {
      const kFrac = keystoneV / 100;
      for (let i = 0; i < strips; i++) {
        const y0 = (i / strips) * h;
        const sh = Math.ceil(h / strips) + 1;
        const t = i / (strips - 1);
        const rowScale = 1 + (t - 0.5) * kFrac * 1.1;
        const dw = w * Math.max(0.35, rowScale);
        tctx.drawImage(skewed, 0, y0, w, sh, (w - dw) / 2, y0, dw, sh);
      }
      sctx.clearRect(0, 0, w, h);
      sctx.drawImage(tmp, 0, 0);
    }
  }

  if (Math.abs(keystoneH) >= 0.2) {
    const kFrac = keystoneH / 100;
    for (let i = 0; i < strips; i++) {
      const x0 = (i / strips) * w;
      const sw = Math.ceil(w / strips) + 1;
      const t = i / (strips - 1);
      const colScale = 1 + (t - 0.5) * kFrac * 1.1;
      const dh = h * Math.max(0.35, colScale);
      ctx.drawImage(skewed, x0, 0, sw, h, x0, (h - dh) / 2, sw, dh);
    }
  } else {
    ctx.drawImage(skewed, 0, 0);
  }
  return out;
}

/**
 * Magic Wand pixel selection (contiguous BFS or global color-distance match).
 */
export function magicWandSelectMask(
  imgData: ImageData,
  seedX: number,
  seedY: number,
  tolerance: number, // 5..120
  contiguous = true
): Uint8Array {
  const w = imgData.width;
  const h = imgData.height;
  const d = imgData.data;
  const sx = Math.max(0, Math.min(w - 1, Math.round(seedX)));
  const sy = Math.max(0, Math.min(h - 1, Math.round(seedY)));
  const mask = new Uint8Array(w * h);
  const seedOff = (sy * w + sx) * 4;
  const sr = d[seedOff];
  const sg = d[seedOff + 1];
  const sb = d[seedOff + 2];
  const maxDist = tolerance * 2.15;

  if (!contiguous) {
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      const dist = Math.hypot(d[p] - sr, d[p + 1] - sg, d[p + 2] - sb);
      if (dist <= maxDist) mask[i] = 255;
    }
    return mask;
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const startIdx = sy * w + sx;
  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  while (head < tail) {
    const idx = queue[head++];
    mask[idx] = 255;
    const x = idx % w;
    const y = (idx - x) / w;
    const pushIf = (nx: number, ny: number) => {
      const nIdx = ny * w + nx;
      if (visited[nIdx]) return;
      const p = nIdx * 4;
      const dist = Math.hypot(d[p] - sr, d[p + 1] - sg, d[p + 2] - sb);
      if (dist <= maxDist) {
        visited[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    };
    if (x > 0) pushIf(x - 1, y);
    if (x < w - 1) pushIf(x + 1, y);
    if (y > 0) pushIf(x, y - 1);
    if (y < h - 1) pushIf(x, y + 1);
  }
  return mask;
}

/**
 * Radial weighted Healing Brush: samples surrounding outer ring texture to smoothly remove blemishes/spots.
 */
export function applyHealingBrushAt(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  strength = 0.85
): void {
  const r = Math.max(4, Math.round(radius));
  const x0 = Math.max(0, Math.round(cx - r));
  const y0 = Math.max(0, Math.round(cy - r));
  const x1 = Math.min(width - 1, Math.round(cx + r));
  const y1 = Math.min(height - 1, Math.round(cy + r));
  const rw = x1 - x0 + 1;
  const rh = y1 - y0 + 1;
  if (rw <= 2 || rh <= 2) return;

  // Sample perimeter ring average
  const fullData = ctx.getImageData(0, 0, width, height);
  const d = fullData.data;
  let ringR = 0;
  let ringG = 0;
  let ringB = 0;
  let ringCount = 0;
  const sampleRad = Math.min(Math.max(r + 5, r * 1.35), r + 14);
  for (let a = 0; a < 24; a++) {
    const theta = (a * Math.PI * 2) / 24;
    const sx = Math.max(0, Math.min(width - 1, Math.round(cx + Math.cos(theta) * sampleRad)));
    const sy = Math.max(0, Math.min(height - 1, Math.round(cy + Math.sin(theta) * sampleRad)));
    const p = (sy * width + sx) * 4;
    if (d[p + 3] > 20) {
      ringR += d[p];
      ringG += d[p + 1];
      ringB += d[p + 2];
      ringCount++;
    }
  }
  if (ringCount === 0) return;
  ringR /= ringCount;
  ringG /= ringCount;
  ringB /= ringCount;

  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dist = Math.hypot(px - cx, py - cy);
      if (dist > r) continue;
      const falloff = (1 - dist / r) * strength;
      const p = (py * width + px) * 4;
      d[p] = Math.round(d[p] * (1 - falloff) + ringR * falloff);
      d[p + 1] = Math.round(d[p + 1] * (1 - falloff) + ringG * falloff);
      d[p + 2] = Math.round(d[p + 2] * (1 - falloff) + ringB * falloff);
    }
  }
  ctx.putImageData(fullData, 0, 0);
}

/**
 * Interactive Dodge (lighten) & Burn (darken) exposure brush stroke.
 */
export function applyDodgeBurnAt(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  mode: 'dodge' | 'burn',
  exposurePct = 35
): void {
  const r = Math.max(4, Math.round(radius));
  const x0 = Math.max(0, Math.round(cx - r));
  const y0 = Math.max(0, Math.round(cy - r));
  const bw = Math.min(width, Math.round(cx + r)) - x0;
  const bh = Math.min(height, Math.round(cy + r)) - y0;
  if (bw <= 0 || bh <= 0) return;

  const img = ctx.getImageData(x0, y0, bw, bh);
  const d = img.data;
  const amt = (exposurePct / 100) * 0.45;

  for (let ly = 0; ly < bh; ly++) {
    for (let lx = 0; lx < bw; lx++) {
      const gx = x0 + lx;
      const gy = y0 + ly;
      const dist = Math.hypot(gx - cx, gy - cy);
      if (dist > r) continue;
      const w = (1 - dist / r) * amt;
      const p = (ly * bw + lx) * 4;
      const mult = mode === 'dodge' ? 1 + w : 1 - w * 0.7;
      d[p] = Math.max(0, Math.min(255, Math.round(d[p] * mult + (mode === 'dodge' ? w * 18 : 0))));
      d[p + 1] = Math.max(0, Math.min(255, Math.round(d[p + 1] * mult + (mode === 'dodge' ? w * 18 : 0))));
      d[p + 2] = Math.max(0, Math.min(255, Math.round(d[p + 2] * mult + (mode === 'dodge' ? w * 18 : 0))));
    }
  }
  ctx.putImageData(img, x0, y0);
}

export function computeRgbHistogram(imgData: ImageData): {
  l: number[];
  r: number[];
  g: number[];
  b: number[];
} {
  const l = new Array<number>(64).fill(0);
  const r = new Array<number>(64).fill(0);
  const g = new Array<number>(64).fill(0);
  const b = new Array<number>(64).fill(0);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] === 0) continue;
    const rb = d[i] >> 2;
    const gb = d[i + 1] >> 2;
    const bb = d[i + 2] >> 2;
    const lb = Math.min(63, Math.round((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 4));
    r[rb]++;
    g[gb]++;
    b[bb]++;
    l[lb]++;
  }
  return { l, r, g, b };
}
