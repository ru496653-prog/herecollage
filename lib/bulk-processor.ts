import JSZip from 'jszip';
import { DpiSetting, PhotoAsset } from './types';
import { loadHtmlImage } from './canvas-renderer';
import { encodeCanvasToFormat, ExportFormat } from './image-codecs';
import {
  applyPhotoEnhancements,
  applyPolygonMask,
  LocalBgRemoveMode,
  removeBackgroundLocal,
} from './photo-enhancer';

export interface BulkSettings {
  resizeMode: 'original' | 'dimensions' | 'percent';
  targetWidth: number;
  targetHeight: number;
  scalePercent: number;
  fitMode: 'contain' | 'cover' | 'stretch';
  cropRatio: 'original' | '1:1' | '4:3' | '3:4' | '16:9' | '4:5';
  format: ExportFormat;
  quality: number;
  dpi: DpiSetting;
  renamePattern: string;
  bgRemoveEngine: 'none' | 'local' | 'online';
  localBgMode: LocalBgRemoveMode;
  bgTolerance: number;
  chromaColor: string;
  autoEnhance: boolean;
  enhanceOnline: boolean;
  brightness: number;
  contrast: number;
  saturation: number;
  vibrance: number;
  clarity: number;
  warmth: number;
  sharpness: number;
  denoise: number;
  grayscale: number;
  sepia: number;
}

export const DEFAULT_BULK_SETTINGS: BulkSettings = {
  resizeMode: 'original',
  targetWidth: 1920,
  targetHeight: 1080,
  scalePercent: 100,
  fitMode: 'contain',
  cropRatio: 'original',
  format: 'jpeg',
  quality: 90,
  dpi: 300,
  renamePattern: '{name}_herecollage',
  bgRemoveEngine: 'none',
  localBgMode: 'edge-flood',
  bgTolerance: 32,
  chromaColor: '#00FF00',
  autoEnhance: false,
  enhanceOnline: false,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  vibrance: 0,
  clarity: 0,
  warmth: 0,
  sharpness: 0,
  denoise: 0,
  grayscale: 0,
  sepia: 0,
};

export interface BulkProcessedItem {
  id: string;
  sourceId: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
  previewUrl: string;
  blob: Blob;
  note?: string;
}

function getRatioValue(ratio: BulkSettings['cropRatio']): number | null {
  switch (ratio) {
    case '1:1':
      return 1;
    case '4:3':
      return 4 / 3;
    case '3:4':
      return 3 / 4;
    case '16:9':
      return 16 / 9;
    case '4:5':
      return 4 / 5;
    default:
      return null;
  }
}

export function formatBulkOutputName(
  pattern: string,
  originalName: string,
  index: number,
  w: number,
  h: number,
  format: ExportFormat
): string {
  const baseName = originalName.replace(/\.[^.]+$/, '');
  const ext = format === 'jpeg' ? 'jpg' : format;
  const resolved = (pattern || '{name}')
    .replaceAll('{name}', baseName)
    .replaceAll('{index}', String(index + 1).padStart(2, '0'))
    .replaceAll('{w}', String(w))
    .replaceAll('{h}', String(h));
  return `${resolved}.${ext}`;
}

async function canvasToSmallBase64(canvas: HTMLCanvasElement, maxDim = 900): Promise<string> {
  const scale = Math.min(1, maxDim / Math.max(canvas.width, canvas.height));
  const w = Math.max(32, Math.round(canvas.width * scale));
  const h = Math.max(32, Math.round(canvas.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx?.drawImage(canvas, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.85);
}

export async function processSingleBulkImage(
  photo: PhotoAsset,
  index: number,
  settings: BulkSettings
): Promise<BulkProcessedItem> {
  const img = await loadHtmlImage(photo.originalUrl);
  const srcW = img.naturalWidth || photo.width;
  const srcH = img.naturalHeight || photo.height;

  let cropX = 0;
  let cropY = 0;
  let cropW = srcW;
  let cropH = srcH;
  const desiredRatio = getRatioValue(settings.cropRatio);
  if (desiredRatio) {
    const currentRatio = srcW / srcH;
    if (currentRatio > desiredRatio) {
      cropW = Math.round(srcH * desiredRatio);
      cropX = Math.round((srcW - cropW) / 2);
    } else {
      cropH = Math.round(srcW / desiredRatio);
      cropY = Math.round((srcH - cropH) / 2);
    }
  }

  let outW = cropW;
  let outH = cropH;
  if (settings.resizeMode === 'percent') {
    const f = Math.max(0.05, settings.scalePercent / 100);
    outW = Math.max(1, Math.round(cropW * f));
    outH = Math.max(1, Math.round(cropH * f));
  } else if (settings.resizeMode === 'dimensions') {
    const tw = Math.max(1, settings.targetWidth);
    const th = Math.max(1, settings.targetHeight);
    if (settings.fitMode === 'contain') {
      const s = Math.min(tw / cropW, th / cropH);
      outW = Math.max(1, Math.round(cropW * s));
      outH = Math.max(1, Math.round(cropH * s));
    } else {
      outW = tw;
      outH = th;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const needsAlpha = settings.bgRemoveEngine !== 'none';
  const effFormat: ExportFormat =
    needsAlpha && settings.format === 'jpeg' ? 'png' : settings.format;

  if (effFormat === 'jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);
  }

  ctx.filter = `grayscale(${settings.grayscale}%) sepia(${settings.sepia}%)`;
  if (settings.resizeMode === 'dimensions' && settings.fitMode === 'cover') {
    const scale = Math.max(outW / cropW, outH / cropH);
    const dw = cropW * scale;
    const dh = cropH * scale;
    ctx.drawImage(img, cropX, cropY, cropW, cropH, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
  } else {
    ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);
  }
  ctx.filter = 'none';

  let note: string | undefined;

  // Online AI Enhancement (with seamless offline local fallback)
  if (settings.enhanceOnline) {
    let usedOnline = false;
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      try {
        const b64 = await canvasToSmallBase64(canvas);
        const res = await fetch('/api/ai-photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'enhance', imageBase64: b64, mimeType: 'image/jpeg' }),
        });
        const data = await res.json();
        if (res.ok) {
          applyPhotoEnhancements(ctx, outW, outH, {
            autoTone: Boolean(data.autoTone),
            brightness: data.brightness ?? 100,
            contrast: data.contrast ?? 100,
            saturation: data.saturation ?? 100,
            vibrance: data.vibrance ?? 0,
            highlights: data.highlights ?? 0,
            shadows: data.shadows ?? 0,
            clarity: data.clarity ?? 0,
            warmth: data.warmth ?? 0,
            sharpness: data.sharpness ?? 0,
            denoise: data.denoise ?? 0,
            vignette: data.vignette ?? 0,
          });
          note = data.summary;
          usedOnline = true;
        }
      } catch {
        usedOnline = false;
      }
    }
    if (!usedOnline) {
      applyPhotoEnhancements(ctx, outW, outH, {
        autoTone: true,
        brightness: 103,
        contrast: 108,
        saturation: 105,
        vibrance: 18,
        highlights: -6,
        shadows: 12,
        clarity: 16,
        warmth: 2,
        sharpness: 12,
        denoise: 8,
        vignette: 0,
      });
      note = 'Offline local enhancer';
    }
  } else if (
    settings.autoEnhance ||
    settings.brightness !== 100 ||
    settings.contrast !== 100 ||
    settings.saturation !== 100 ||
    settings.vibrance !== 0 ||
    settings.clarity !== 0 ||
    settings.warmth !== 0 ||
    settings.sharpness !== 0 ||
    settings.denoise !== 0
  ) {
    applyPhotoEnhancements(ctx, outW, outH, {
      autoTone: settings.autoEnhance,
      brightness: settings.brightness,
      contrast: settings.contrast,
      saturation: settings.saturation,
      vibrance: settings.vibrance,
      highlights: 0,
      shadows: settings.autoEnhance ? 12 : 0,
      clarity: settings.clarity,
      warmth: settings.warmth,
      sharpness: settings.sharpness,
      denoise: settings.denoise,
      vignette: 0,
    });
  }

  // Background removal (Local or Online with offline fallback)
  if (settings.bgRemoveEngine === 'local') {
    removeBackgroundLocal(ctx, outW, outH, settings.localBgMode, settings.bgTolerance, settings.chromaColor);
  } else if (settings.bgRemoveEngine === 'online') {
    let usedOnlineBg = false;
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      try {
        const b64 = await canvasToSmallBase64(canvas);
        const res = await fetch('/api/ai-photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'remove-bg', imageBase64: b64, mimeType: 'image/jpeg' }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.contour) && data.contour.length >= 3) {
          applyPolygonMask(ctx, outW, outH, data.contour, data.featherPx ?? 4);
          note = data.subjectLabel ? `Isolated: ${data.subjectLabel}` : note;
          usedOnlineBg = true;
        }
      } catch {
        usedOnlineBg = false;
      }
    }
    if (!usedOnlineBg) {
      removeBackgroundLocal(ctx, outW, outH, settings.localBgMode, settings.bgTolerance, settings.chromaColor);
      note = note ? `${note} · Offline local BG` : 'Offline local BG';
    }
  }

  const blob = await encodeCanvasToFormat(canvas, effFormat, settings.quality / 100, settings.dpi);

  const outputName = formatBulkOutputName(
    settings.renamePattern,
    photo.name,
    index,
    outW,
    outH,
    effFormat
  );

  // Use PNG preview URL if output is TIFF/BMP/ICO so <img> tag always renders preview cleanly
  let previewBlob = blob;
  if (effFormat === 'tiff' || effFormat === 'bmp' || effFormat === 'ico') {
    previewBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b || blob), 'image/png'));
  }

  return {
    id: `bulk_${photo.id}`,
    sourceId: photo.id,
    originalName: photo.name,
    outputName,
    originalSize: photo.size,
    outputSize: blob.size,
    width: outW,
    height: outH,
    previewUrl: URL.createObjectURL(previewBlob),
    blob,
    note,
  };
}

export async function packageBulkZip(items: BulkProcessedItem[]): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Set<string>();
  for (const item of items) {
    let name = item.outputName;
    let counter = 2;
    while (usedNames.has(name)) {
      const dot = item.outputName.lastIndexOf('.');
      const base = dot > -1 ? item.outputName.slice(0, dot) : item.outputName;
      const ext = dot > -1 ? item.outputName.slice(dot) : '';
      name = `${base}_${counter}${ext}`;
      counter++;
    }
    usedNames.add(name);
    zip.file(name, item.blob);
  }
  return zip.generateAsync({ type: 'blob' });
}
