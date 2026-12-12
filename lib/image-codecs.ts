import { injectJpegDpi, injectPngDpi } from './dpi-metadata';

export type ExportFormat =
  | 'png'
  | 'jpeg'
  | 'pdf'
  | 'webp'
  | 'tiff'
  | 'bmp'
  | 'ico'
  | 'svg'
  | 'avif';

export interface FormatOption {
  id: ExportFormat;
  label: string;
  ext: string;
  mime: string;
  supportsAlpha: boolean;
  supportsQuality: boolean;
  note: string;
}

export const EXPORT_FORMATS: FormatOption[] = [
  { id: 'png', label: 'PNG', ext: 'png', mime: 'image/png', supportsAlpha: true, supportsQuality: false, note: 'Lossless · Transparency' },
  { id: 'jpeg', label: 'JPEG', ext: 'jpg', mime: 'image/jpeg', supportsAlpha: false, supportsQuality: true, note: 'Compact · Print DPI' },
  { id: 'pdf', label: 'PDF', ext: 'pdf', mime: 'application/pdf', supportsAlpha: false, supportsQuality: true, note: 'Print Ready · Physical Size' },
  { id: 'webp', label: 'WebP', ext: 'webp', mime: 'image/webp', supportsAlpha: true, supportsQuality: true, note: 'Modern Web · Alpha' },
  { id: 'tiff', label: 'TIFF', ext: 'tiff', mime: 'image/tiff', supportsAlpha: true, supportsQuality: false, note: 'Uncompressed · Print Lab' },
  { id: 'avif', label: 'AVIF', ext: 'avif', mime: 'image/avif', supportsAlpha: true, supportsQuality: true, note: 'Next-Gen Compression' },
  { id: 'bmp', label: 'BMP', ext: 'bmp', mime: 'image/bmp', supportsAlpha: true, supportsQuality: false, note: 'Raw 32-bit Bitmap' },
  { id: 'svg', label: 'SVG', ext: 'svg', mime: 'image/svg+xml', supportsAlpha: true, supportsQuality: false, note: 'Scalable Vector Container' },
  { id: 'ico', label: 'ICO', ext: 'ico', mime: 'image/x-icon', supportsAlpha: true, supportsQuality: false, note: '256×256 Icon Package' },
];

let cachedAvifSupport: boolean | null = null;
export function supportsAvifExport(): boolean {
  if (cachedAvifSupport !== null) return cachedAvifSupport;
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    cachedAvifSupport = c.toDataURL('image/avif').startsWith('data:image/avif');
  } catch {
    cachedAvifSupport = false;
  }
  return cachedAvifSupport;
}

/**
 * Simulates SWOP/ISO CMYK print gamut compression + black generation in-place on a canvas.
 */
export function applyCmykSoftProofToCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;

    const k = 1 - Math.max(r, g, b);
    const invK = 1 - k;
    let c = invK > 0.0001 ? (1 - r - k) / invK : 0;
    let m = invK > 0.0001 ? (1 - g - k) / invK : 0;
    let y = invK > 0.0001 ? (1 - b - k) / invK : 0;

    // Soft-clamp neon RGB primaries to realistic CMYK paper ink gamut + dot gain
    c = Math.min(1, c * 0.94 + 0.02);
    m = Math.min(1, m * 0.91 + 0.015);
    y = Math.min(1, y * 0.93 + 0.015);
    const kProof = Math.min(0.95, k * 0.92 + 0.01);

    const nr = (1 - c) * (1 - kProof) * 255;
    const ng = (1 - m) * (1 - kProof) * 255;
    const nb = (1 - y) * (1 - kProof) * 255;

    d[i] = Math.max(0, Math.min(255, nr));
    d[i + 1] = Math.max(0, Math.min(255, ng));
    d[i + 2] = Math.max(0, Math.min(255, nb));
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Encodes an HTMLCanvasElement to a standard Baseline Uncompressed RGBA TIFF
 * with real XResolution / YResolution DPI rational tags.
 */
export function encodeCanvasToTiffBlob(canvas: HTMLCanvasElement, dpi: number): Blob {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable for TIFF encoding.');
  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const pixelBytes = imgData.data; // RGBA

  const headerSize = 8;
  const numTags = 13;
  const ifdSize = 2 + numTags * 12 + 4;
  const extraDataOffset = headerSize + ifdSize;

  // Extra data: BitsPerSample (4 x uint16 = 8 bytes), XRes (2 x uint32 = 8 bytes), YRes (2 x uint32 = 8 bytes)
  const bitsPerSampleOffset = extraDataOffset;
  const xResOffset = bitsPerSampleOffset + 8;
  const yResOffset = xResOffset + 8;
  const stripOffset = yResOffset + 8;
  const stripByteCount = pixelBytes.length;

  const totalSize = stripOffset + stripByteCount;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  // TIFF Header: Little-endian ("II"), Magic 42, First IFD at offset 8
  view.setUint8(0, 0x49); // 'I'
  view.setUint8(1, 0x49); // 'I'
  view.setUint16(2, 42, true);
  view.setUint32(4, headerSize, true);

  let pos = headerSize;
  view.setUint16(pos, numTags, true);
  pos += 2;

  const writeTag = (tag: number, type: number, count: number, valueOrOffset: number) => {
    view.setUint16(pos, tag, true);
    view.setUint16(pos + 2, type, true);
    view.setUint32(pos + 4, count, true);
    if (type === 3 && count === 1) {
      view.setUint16(pos + 8, valueOrOffset, true);
      view.setUint16(pos + 10, 0, true);
    } else {
      view.setUint32(pos + 8, valueOrOffset, true);
    }
    pos += 12;
  };

  // Tags MUST be sorted in ascending tag ID order
  writeTag(256, 4, 1, width); // ImageWidth (LONG)
  writeTag(257, 4, 1, height); // ImageLength (LONG)
  writeTag(258, 3, 4, bitsPerSampleOffset); // BitsPerSample (SHORT x 4)
  writeTag(259, 3, 1, 1); // Compression = 1 (Uncompressed)
  writeTag(262, 3, 1, 2); // PhotometricInterpretation = 2 (RGB)
  writeTag(273, 4, 1, stripOffset); // StripOffsets
  writeTag(277, 3, 1, 4); // SamplesPerPixel = 4 (RGBA)
  writeTag(278, 4, 1, height); // RowsPerStrip
  writeTag(279, 4, 1, stripByteCount); // StripByteCounts
  writeTag(282, 5, 1, xResOffset); // XResolution (RATIONAL)
  writeTag(283, 5, 1, yResOffset); // YResolution (RATIONAL)
  writeTag(296, 3, 1, 2); // ResolutionUnit = 2 (inch)
  writeTag(338, 3, 1, 2); // ExtraSamples = 2 (Unassociated alpha)

  // Next IFD = 0
  view.setUint32(pos, 0, true);

  // BitsPerSample [8, 8, 8, 8]
  view.setUint16(bitsPerSampleOffset, 8, true);
  view.setUint16(bitsPerSampleOffset + 2, 8, true);
  view.setUint16(bitsPerSampleOffset + 4, 8, true);
  view.setUint16(bitsPerSampleOffset + 6, 8, true);

  // XResolution & YResolution (dpi / 1)
  view.setUint32(xResOffset, Math.round(dpi), true);
  view.setUint32(xResOffset + 4, 1, true);
  view.setUint32(yResOffset, Math.round(dpi), true);
  view.setUint32(yResOffset + 4, 1, true);

  // Copy RGBA strip
  out.set(pixelBytes, stripOffset);

  return new Blob([buffer], { type: 'image/tiff' });
}

/**
 * Decodes an uncompressed Baseline RGB/RGBA/Grayscale TIFF file into a Blob URL.
 */
export async function decodeTiffToObjectUrl(
  file: File
): Promise<{ url: string; width: number; height: number } | null> {
  const buf = await file.arrayBuffer();
  if (buf.byteLength < 16) return null;
  const view = new DataView(buf);
  const endian = view.getUint16(0, false);
  const le = endian === 0x4949;
  if (!le && endian !== 0x4d4d) return null;
  if (view.getUint16(2, le) !== 42) return null;

  const ifdOffset = view.getUint32(4, le);
  if (ifdOffset + 2 > buf.byteLength) return null;
  const numTags = view.getUint16(ifdOffset, le);

  let width = 0;
  let height = 0;
  let compression = 1;
  let samplesPerPixel = 3;
  let photometric = 2;
  let stripOffsets: number[] = [];
  let stripByteCounts: number[] = [];

  const readValues = (type: number, count: number, valOffset: number): number[] => {
    const sizeMap: Record<number, number> = { 1: 1, 3: 2, 4: 4 };
    const unitSize = sizeMap[type] || 4;
    const totalBytes = unitSize * count;
    const base = totalBytes <= 4 ? valOffset : view.getUint32(valOffset, le);
    const vals: number[] = [];
    for (let i = 0; i < count; i++) {
      const off = base + i * unitSize;
      if (off + unitSize > buf.byteLength) break;
      if (type === 1) vals.push(view.getUint8(off));
      else if (type === 3) vals.push(view.getUint16(off, le));
      else vals.push(view.getUint32(off, le));
    }
    return vals;
  };

  for (let i = 0; i < numTags; i++) {
    const entry = ifdOffset + 2 + i * 12;
    if (entry + 12 > buf.byteLength) break;
    const tag = view.getUint16(entry, le);
    const type = view.getUint16(entry + 2, le);
    const count = view.getUint32(entry + 4, le);
    const valOff = entry + 8;

    const vals = readValues(type, count, valOff);
    if (tag === 256) width = vals[0] || 0;
    else if (tag === 257) height = vals[0] || 0;
    else if (tag === 259) compression = vals[0] || 1;
    else if (tag === 262) photometric = vals[0] ?? 2;
    else if (tag === 273) stripOffsets = vals;
    else if (tag === 277) samplesPerPixel = vals[0] || 3;
    else if (tag === 279) stripByteCounts = vals;
  }

  // Only decode uncompressed baseline RGB/RGBA/Grayscale safely
  if (width <= 0 || height <= 0 || compression !== 1 || stripOffsets.length === 0) {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(width, height);
  const dst = imgData.data;
  const srcBytes = new Uint8Array(buf);

  let dstIdx = 0;
  for (let s = 0; s < stripOffsets.length; s++) {
    const start = stripOffsets[s];
    const len = stripByteCounts[s] || srcBytes.length - start;
    const end = Math.min(srcBytes.length, start + len);
    for (let p = start; p + samplesPerPixel - 1 < end && dstIdx + 3 < dst.length; p += samplesPerPixel) {
      if (samplesPerPixel === 1) {
        const g = photometric === 0 ? 255 - srcBytes[p] : srcBytes[p];
        dst[dstIdx++] = g;
        dst[dstIdx++] = g;
        dst[dstIdx++] = g;
        dst[dstIdx++] = 255;
      } else if (samplesPerPixel === 3) {
        dst[dstIdx++] = srcBytes[p];
        dst[dstIdx++] = srcBytes[p + 1];
        dst[dstIdx++] = srcBytes[p + 2];
        dst[dstIdx++] = 255;
      } else {
        dst[dstIdx++] = srcBytes[p];
        dst[dstIdx++] = srcBytes[p + 1];
        dst[dstIdx++] = srcBytes[p + 2];
        dst[dstIdx++] = srcBytes[p + 3];
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) return null;
  return { url: URL.createObjectURL(blob), width, height };
}

/**
 * Encodes an HTMLCanvasElement to a 32-bit BGRA Windows BMP Blob.
 */
export function encodeCanvasToBmpBlob(canvas: HTMLCanvasElement): Blob {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable for BMP encoding.');
  const w = canvas.width;
  const h = canvas.height;
  const rgba = ctx.getImageData(0, 0, w, h).data;

  const headerSize = 54;
  const imageSize = w * h * 4;
  const buffer = new ArrayBuffer(headerSize + imageSize);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, headerSize + imageSize, true);
  view.setUint32(6, 0, true);
  view.setUint32(10, headerSize, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, w, true);
  view.setInt32(22, -h, true); // top-down DIB
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 32, true); // 32-bit BGRA
  view.setUint32(30, 0, true); // BI_RGB
  view.setUint32(34, imageSize, true);

  for (let i = 0; i < rgba.length; i += 4) {
    const o = headerSize + i;
    out[o] = rgba[i + 2]; // B
    out[o + 1] = rgba[i + 1]; // G
    out[o + 2] = rgba[i]; // R
    out[o + 3] = rgba[i + 3]; // A
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/**
 * Encodes an HTMLCanvasElement to a PNG-embedded ICO file (up to 256×256).
 */
export async function encodeCanvasToIcoBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const size = 256;
  const icoCanvas = document.createElement('canvas');
  icoCanvas.width = size;
  icoCanvas.height = size;
  const ctx = icoCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable for ICO.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const scale = Math.min(size / canvas.width, size / canvas.height);
  const dw = canvas.width * scale;
  const dh = canvas.height * scale;
  ctx.drawImage(canvas, (size - dw) / 2, (size - dh) / 2, dw, dh);

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    icoCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('ICO PNG encode failed'))), 'image/png');
  });
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  const headerSize = 6 + 16;
  const buffer = new ArrayBuffer(headerSize + pngBytes.length);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type = 1 (icon)
  view.setUint16(4, 1, true); // count = 1

  view.setUint8(6, 0); // width 0 = 256
  view.setUint8(7, 0); // height 0 = 256
  view.setUint8(8, 0); // color count
  view.setUint8(9, 0); // reserved
  view.setUint16(10, 1, true); // color planes
  view.setUint16(12, 32, true); // bpp
  view.setUint32(14, pngBytes.length, true);
  view.setUint32(18, headerSize, true);

  out.set(pngBytes, headerSize);
  return new Blob([buffer], { type: 'image/x-icon' });
}

/**
 * Wraps the high-res rendered canvas inside a standalone lossless SVG document.
 */
export function encodeCanvasToSvgBlob(canvas: HTMLCanvasElement): Blob {
  const dataUrl = canvas.toDataURL('image/png');
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">
  <image href="${dataUrl}" width="${canvas.width}" height="${canvas.height}" preserveAspectRatio="none" />
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
}

/**
 * Zero-dependency pure binary PDF 1.4 writer supporting single and multi-page
 * print-ready exports with exact physical MediaBox/TrimBox dimensions in 72pt/inch.
 */
export async function encodeCanvasesToPdfBlob(
  canvases: HTMLCanvasElement[],
  dpi: number,
  quality = 0.94
): Promise<Blob> {
  if (canvases.length === 0) {
    throw new Error('At least one canvas is required to generate PDF.');
  }
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let cursor = 0;
  const offsets: number[] = [0]; // 1-based PDF object offsets

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Flatten transparent PNG canvases onto white PDF background before DCTDecode JPEG
  const pageData = await Promise.all(
    canvases.map(async (srcCanvas) => {
      const flat = document.createElement('canvas');
      flat.width = srcCanvas.width;
      flat.height = srcCanvas.height;
      const fctx = flat.getContext('2d');
      if (fctx) {
        fctx.fillStyle = '#FFFFFF';
        fctx.fillRect(0, 0, flat.width, flat.height);
        fctx.drawImage(srcCanvas, 0, 0);
      }
      const jpegBlob = await new Promise<Blob>((resolve, reject) => {
        flat.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('PDF JPEG stream encoding failed'))),
          'image/jpeg',
          Math.max(0.5, Math.min(1, quality))
        );
      });
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const ptW = Number(((srcCanvas.width / Math.max(72, dpi)) * 72).toFixed(2));
      const ptH = Number(((srcCanvas.height / Math.max(72, dpi)) * 72).toFixed(2));
      return {
        pxW: srcCanvas.width,
        pxH: srcCanvas.height,
        ptW,
        ptH,
        jpegBytes,
      };
    })
  );

  // Object numbering:
  // 1 = Catalog
  // 2 = Pages
  // For page i (0-based):
  //   pageObj = 3 + i * 3
  //   contentObj = 4 + i * 3
  //   imageObj = 5 + i * 3
  const pageRefs = pageData.map((_, i) => `${3 + i * 3} 0 R`).join(' ');

  // Obj 1: Catalog
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets[2] = cursor;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs} ] /Count ${pageData.length} >>\nendobj\n`);

  pageData.forEach((p, i) => {
    const pageId = 3 + i * 3;
    const contentId = 4 + i * 3;
    const imgId = 5 + i * 3;

    offsets[pageId] = cursor;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.ptW} ${p.ptH}] /TrimBox [0 0 ${p.ptW} ${p.ptH}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    const streamBody = `q ${p.ptW} 0 0 ${p.ptH} 0 0 cm /Im0 Do Q\n`;
    offsets[contentId] = cursor;
    pushStr(`${contentId} 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}endstream\nendobj\n`);

    offsets[imgId] = cursor;
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const xrefStart = cursor;
  const totalObjs = 2 + pageData.length * 3 + 1;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < totalObjs; id++) {
    const off = String(offsets[id] || 0).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  const blobParts: BlobPart[] = chunks.map((c) => new Uint8Array(c).buffer);
  return new Blob(blobParts, { type: 'application/pdf' });
}

export async function encodeCanvasToPdfBlob(
  canvas: HTMLCanvasElement,
  dpi: number,
  quality = 0.94
): Promise<Blob> {
  return encodeCanvasesToPdfBlob([canvas], dpi, quality);
}

/**
 * Unified format exporter supporting PNG, JPEG, PDF, WebP, TIFF, AVIF, BMP, SVG, and ICO.
 */
export async function encodeCanvasToFormat(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number, // 0.1..1
  dpi: number
): Promise<Blob> {
  if (format === 'pdf') {
    return encodeCanvasToPdfBlob(canvas, dpi, quality);
  }
  if (format === 'tiff') {
    return encodeCanvasToTiffBlob(canvas, dpi);
  }
  if (format === 'bmp') {
    return encodeCanvasToBmpBlob(canvas);
  }
  if (format === 'ico') {
    return encodeCanvasToIcoBlob(canvas);
  }
  if (format === 'svg') {
    return encodeCanvasToSvgBlob(canvas);
  }

  const mime =
    format === 'png'
      ? 'image/png'
      : format === 'webp'
      ? 'image/webp'
      : format === 'avif'
      ? 'image/avif'
      : 'image/jpeg';

  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Browser could not encode ${format.toUpperCase()}.`))),
      mime,
      format === 'png' ? undefined : quality
    );
  });

  if (format === 'png') return injectPngDpi(rawBlob, dpi);
  if (format === 'jpeg') return injectJpegDpi(rawBlob, dpi);
  return rawBlob;
}
