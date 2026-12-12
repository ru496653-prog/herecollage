import { DpiSetting, UnitType } from './types';

export function convertToPixels(value: number, unit: UnitType, dpi: DpiSetting): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  switch (unit) {
    case 'px':
      return Math.round(value);
    case 'in':
      return Math.round(value * dpi);
    case 'ft':
      return Math.round(value * 12 * dpi);
    case 'cm':
      return Math.round((value / 2.54) * dpi);
    case 'mm':
      return Math.round((value / 25.4) * dpi);
  }
}

export function convertFromPixels(pixels: number, unit: UnitType, dpi: DpiSetting): number {
  switch (unit) {
    case 'px':
      return Math.round(pixels);
    case 'in':
      return Number((pixels / dpi).toFixed(2));
    case 'ft':
      return Number((pixels / (dpi * 12)).toFixed(2));
    case 'cm':
      return Number(((pixels / dpi) * 2.54).toFixed(2));
    case 'mm':
      return Number(((pixels / dpi) * 25.4).toFixed(1));
  }
}

export function convertMmToPixels(mm: number, dpi: number): number {
  if (!Number.isFinite(mm) || mm <= 0) return 0;
  return Math.round((mm / 25.4) * dpi);
}

export interface CanvasCapabilityCheck {
  supported: boolean;
  warning: string | null;
  requiresTiling: boolean;
  recommendedTileGrid: number; // e.g., 2 means 2x2 tiles
  estimatedMemoryMB: number;
  maxSafePixels: number;
}

/**
 * Evaluates whether the current browser can safely allocate and export
 * an HTML5 canvas at the requested width and height.
 */
export function evaluateExportCapability(width: number, height: number): CanvasCapabilityCheck {
  const totalPixels = width * height;
  // Raw RGBA buffer + compositing overhead (~2.5x buffer for filters/temp layers)
  const estimatedMemoryMB = Math.round((totalPixels * 4 * 2.2) / (1024 * 1024));
  const maxDim = Math.max(width, height);

  // Conservative browser HTML5 Canvas limits:
  // Most desktop Chromium/Firefox/Safari cap max dimension at 16,384px (or 32,767px)
  // and safe total pixel area around ~100M - 180M pixels before OOM.
  const MAX_SINGLE_DIM = 14000;
  const MAX_SAFE_PIXELS = 95_000_000; // ~95 MP single-pass safe cap (e.g. 12K = 12288x6912 = 84.9MP)

  if (maxDim > MAX_SINGLE_DIM || totalPixels > MAX_SAFE_PIXELS) {
    const grid = totalPixels > 220_000_000 || maxDim > 24000 ? 3 : 2;
    return {
      supported: false,
      requiresTiling: true,
      recommendedTileGrid: grid,
      estimatedMemoryMB,
      maxSafePixels: MAX_SAFE_PIXELS,
      warning: `Requested size (${width.toLocaleString()} × ${height.toLocaleString()} px, ~${estimatedMemoryMB} MB buffer) exceeds safe single-canvas browser memory. Use Tiled ZIP Export (${grid}×${grid} seamless full-res tiles) or choose a scaled resolution.`,
    };
  }

  // Test actual 1x1 or target canvas allocation capability heuristically for large sizes (> 45 MP)
  if (totalPixels > 45_000_000) {
    return {
      supported: true,
      requiresTiling: false,
      recommendedTileGrid: 2,
      estimatedMemoryMB,
      maxSafePixels: MAX_SAFE_PIXELS,
      warning: `High-resolution render (${width.toLocaleString()} × ${height.toLocaleString()} px, ~${estimatedMemoryMB} MB RAM). Keep this tab active during rendering; if your device runs low on memory, use Tiled Export.`,
    };
  }

  return {
    supported: true,
    requiresTiling: false,
    recommendedTileGrid: 1,
    estimatedMemoryMB,
    maxSafePixels: MAX_SAFE_PIXELS,
    warning: null,
  };
}

/**
 * Injects real pHYs DPI metadata chunk into a PNG Blob.
 */
export async function injectPngDpi(blob: Blob, dpi: number): Promise<Blob> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Verify PNG signature
  if (
    bytes.length < 33 ||
    bytes[0] !== 137 ||
    bytes[1] !== 80 ||
    bytes[2] !== 78 ||
    bytes[3] !== 71
  ) {
    return blob;
  }

  const ppm = Math.round(dpi / 0.0254); // pixels per meter
  const physData = new Uint8Array(9);
  const view = new DataView(physData.buffer);
  view.setUint32(0, ppm, false);
  view.setUint32(4, ppm, false);
  physData[8] = 1; // unit: meter

  const chunk = createPngChunk('pHYs', physData);

  // Insert right after IHDR (8-byte sig + 25-byte IHDR = 33)
  const insertPos = 33;
  const out = new Uint8Array(bytes.length + chunk.length);
  out.set(bytes.slice(0, insertPos), 0);
  out.set(chunk, insertPos);
  out.set(bytes.slice(insertPos), insertPos + chunk.length);

  return new Blob([out], { type: 'image/png' });
}

function createPngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.slice(4, 8 + data.length));
  view.setUint32(8 + data.length, crc >>> 0, false);
  return chunk;
}

let crcTable: Uint32Array | null = null;
function crc32(buf: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      crcTable[n] = c;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return crc ^ 0xffffffff;
}

/**
 * Injects real JFIF APP0 DPI density bytes into a JPEG Blob.
 */
export async function injectJpegDpi(blob: Blob, dpi: number): Promise<Blob> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Verify JPEG SOI + APP0 JFIF
  if (bytes.length < 20 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return blob;
  }

  // If APP0 JFIF exists at offset 2
  if (
    bytes[2] === 0xff &&
    bytes[3] === 0xe0 &&
    bytes[6] === 0x4a &&
    bytes[7] === 0x46 &&
    bytes[8] === 0x49 &&
    bytes[9] === 0x46
  ) {
    const out = new Uint8Array(bytes);
    const view = new DataView(out.buffer);
    out[13] = 1; // units = pixels per inch
    view.setUint16(14, dpi, false);
    view.setUint16(16, dpi, false);
    return new Blob([out], { type: 'image/jpeg' });
  }

  return blob;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
