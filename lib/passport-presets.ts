import { DpiSetting, PhotoAsset, UnitType } from './types';
import { convertFromPixels, convertToPixels } from './dpi-metadata';
import { loadHtmlImage } from './canvas-renderer';

export type PassportRegion = 'Popular' | 'Asia' | 'Americas' | 'Europe & Gulf';

export interface PassportTemplate {
  id: string;
  label: string;
  country: string;
  region: PassportRegion;
  width: number;
  height: number;
  unit: UnitType;
  defaultBg: string;
  headPercentMin: number;
  headPercentMax: number;
  note: string;
}

export const PASSPORT_TEMPLATES: PassportTemplate[] = [
  {
    id: 'us-2x2',
    label: 'USA Passport / Visa',
    country: 'United States',
    region: 'Americas',
    width: 2,
    height: 2,
    unit: 'in',
    defaultBg: '#FFFFFF',
    headPercentMin: 50,
    headPercentMax: 69,
    note: '2 × 2 in (51 × 51 mm) · White BG',
  },
  {
    id: 'india-35x45',
    label: 'India Passport / PAN / Visa',
    country: 'India',
    region: 'Asia',
    width: 35,
    height: 45,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 55,
    headPercentMax: 75,
    note: '35 × 45 mm · White BG',
  },
  {
    id: 'nepal-mrp',
    label: 'Nepal e-Passport / MRP',
    country: 'Nepal',
    region: 'Asia',
    width: 35,
    height: 45,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 60,
    headPercentMax: 78,
    note: '35 × 45 mm · Plain Light/White BG',
  },
  {
    id: 'nepal-pp',
    label: 'Nepal Citizenship / Auto PP',
    country: 'Nepal',
    region: 'Asia',
    width: 30,
    height: 35,
    unit: 'mm',
    defaultBg: '#F8FAFC',
    headPercentMin: 58,
    headPercentMax: 75,
    note: '30 × 35 mm · Standard Nepali PP',
  },
  {
    id: 'uk-schengen',
    label: 'UK / Europe / Schengen Visa',
    country: 'UK & EU',
    region: 'Europe & Gulf',
    width: 35,
    height: 45,
    unit: 'mm',
    defaultBg: '#F1F5F9',
    headPercentMin: 62,
    headPercentMax: 78,
    note: '35 × 45 mm · Light Grey / Off-White',
  },
  {
    id: 'canada-50x70',
    label: 'Canada Passport / PR Card',
    country: 'Canada',
    region: 'Americas',
    width: 50,
    height: 70,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 44,
    headPercentMax: 51,
    note: '50 × 70 mm · Strict White BG',
  },
  {
    id: 'australia-35x45',
    label: 'Australia Passport',
    country: 'Australia',
    region: 'Popular',
    width: 35,
    height: 45,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 65,
    headPercentMax: 80,
    note: '35 × 45 mm · Neutral Light BG',
  },
  {
    id: 'uae-gulf',
    label: 'UAE / Saudi / Gulf Visa',
    country: 'Middle East',
    region: 'Europe & Gulf',
    width: 40,
    height: 60,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 55,
    headPercentMax: 72,
    note: '40 × 60 mm · Pure White BG',
  },
  {
    id: 'india-stamp',
    label: 'Stamp / Driving / Exam Form',
    country: 'India',
    region: 'Asia',
    width: 25,
    height: 35,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 58,
    headPercentMax: 75,
    note: '25 × 35 mm · Compact ID Stamp',
  },
  {
    id: 'china-33x48',
    label: 'China Visa / Passport',
    country: 'China',
    region: 'Asia',
    width: 33,
    height: 48,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 58,
    headPercentMax: 70,
    note: '33 × 48 mm · White BG',
  },
  {
    id: 'japan-45x45',
    label: 'Japan Visa / My Number',
    country: 'Japan',
    region: 'Asia',
    width: 45,
    height: 45,
    unit: 'mm',
    defaultBg: '#FFFFFF',
    headPercentMin: 56,
    headPercentMax: 72,
    note: '45 × 45 mm · Square Visa ID',
  },
  {
    id: 'malaysia-sg',
    label: 'Singapore / Malaysia ID',
    country: 'SEA',
    region: 'Asia',
    width: 35,
    height: 50,
    unit: 'mm',
    defaultBg: '#DBEAFE',
    headPercentMin: 55,
    headPercentMax: 72,
    note: '35 × 50 mm · Blue or White BG',
  },
  {
    id: 'sq-2x2',
    label: '2 × 2 in Square ID Badge',
    country: 'Universal',
    region: 'Popular',
    width: 2,
    height: 2,
    unit: 'in',
    defaultBg: '#F8FAFC',
    headPercentMin: 52,
    headPercentMax: 70,
    note: '2 × 2 in · Universal ID Badge',
  },
];

export type SheetPresetId =
  | 'single'
  | '4x6'
  | '5x7'
  | '6x8'
  | 'a4'
  | 'letter'
  | 'custom';

export interface PassportSheetPreset {
  id: SheetPresetId;
  label: string;
  width: number;
  height: number;
  unit: UnitType;
  note: string;
}

export const PASSPORT_SHEET_PRESETS: PassportSheetPreset[] = [
  { id: 'single', label: 'Single Photo', width: 2, height: 2, unit: 'in', note: '1 photo at exact print size' },
  { id: '4x6', label: '4 × 6 in Sheet', width: 6, height: 4, unit: 'in', note: '6×4 landscape lab print' },
  { id: '5x7', label: '5 × 7 in Sheet', width: 7, height: 5, unit: 'in', note: '7×5 studio print' },
  { id: '6x8', label: '6 × 8 in Sheet', width: 8, height: 6, unit: 'in', note: '8×6 double lab sheet' },
  { id: 'a4', label: 'A4 Sheet (210×297 mm)', width: 210, height: 297, unit: 'mm', note: 'Full A4 home/office print' },
  { id: 'letter', label: 'US Letter (8.5×11 in)', width: 8.5, height: 11, unit: 'in', note: 'Standard North America paper' },
  { id: 'custom', label: 'Custom Sheet Size', width: 6, height: 4, unit: 'in', note: 'Enter custom paper size' },
];

export const PASSPORT_BG_SWATCHES: { label: string; hex: string }[] = [
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Soft Off-White', hex: '#F8FAFC' },
  { label: 'Light Studio Gray', hex: '#E2E8F0' },
  { label: 'Sky Blue', hex: '#DBEAFE' },
  { label: 'Passport Blue', hex: '#3B82F6' },
  { label: 'Royal Blue', hex: '#1D4ED8' },
  { label: 'Classic Red', hex: '#DC2626' },
];

export interface PassportPhotoConfig {
  photoWidth: number;
  photoHeight: number;
  photoUnit: UnitType;
  dpi: DpiSetting;
  bgColor: string;
  zoom: number; // 0.5..3.5
  panX: number; // -1..1
  panY: number; // -1..1
  rotation: number; // degrees
  flipX: boolean;
  brightness: number; // 50..150
  contrast: number; // 50..150
  saturation: number; // 0..200
  warmth: number; // -50..50
  showNameStrip: boolean;
  nameStripText: string;
  outlineBorder: boolean;
  outlineColor: string;
}

export interface PassportSheetConfig {
  presetId: SheetPresetId;
  sheetWidth: number;
  sheetHeight: number;
  sheetUnit: UnitType;
  gapMm: number;
  marginMm: number;
  autoCopies: boolean;
  copies: number;
  showCutMarks: boolean;
  sheetBgColor: string;
}

export interface SheetPackResult {
  sheetPxW: number;
  sheetPxH: number;
  photoPxW: number;
  photoPxH: number;
  cols: number;
  rows: number;
  maxCapacity: number;
  placedCount: number;
  positions: { x: number; y: number; w: number; h: number }[];
}

export function computePassportPack(
  photoCfg: PassportPhotoConfig,
  sheetCfg: PassportSheetConfig
): SheetPackResult {
  const photoPxW = Math.max(40, convertToPixels(photoCfg.photoWidth, photoCfg.photoUnit, photoCfg.dpi));
  const photoPxH = Math.max(40, convertToPixels(photoCfg.photoHeight, photoCfg.photoUnit, photoCfg.dpi));

  if (sheetCfg.presetId === 'single') {
    return {
      sheetPxW: photoPxW,
      sheetPxH: photoPxH,
      photoPxW,
      photoPxH,
      cols: 1,
      rows: 1,
      maxCapacity: 1,
      placedCount: 1,
      positions: [{ x: 0, y: 0, w: photoPxW, h: photoPxH }],
    };
  }

  const sheetPxW = Math.max(100, convertToPixels(sheetCfg.sheetWidth, sheetCfg.sheetUnit, photoCfg.dpi));
  const sheetPxH = Math.max(100, convertToPixels(sheetCfg.sheetHeight, sheetCfg.sheetUnit, photoCfg.dpi));
  const marginPx = Math.max(0, convertToPixels(sheetCfg.marginMm, 'mm', photoCfg.dpi));
  const gapPx = Math.max(0, convertToPixels(sheetCfg.gapMm, 'mm', photoCfg.dpi));

  const availW = Math.max(photoPxW, sheetPxW - marginPx * 2);
  const availH = Math.max(photoPxH, sheetPxH - marginPx * 2);

  const cols = Math.max(1, Math.floor((availW + gapPx) / (photoPxW + gapPx)));
  const rows = Math.max(1, Math.floor((availH + gapPx) / (photoPxH + gapPx)));
  const maxCapacity = cols * rows;
  const placedCount = sheetCfg.autoCopies
    ? maxCapacity
    : Math.max(1, Math.min(maxCapacity, sheetCfg.copies));

  const usedRows = Math.ceil(placedCount / cols);
  const usedCols = Math.min(cols, placedCount);
  const gridW = usedCols * photoPxW + Math.max(0, usedCols - 1) * gapPx;
  const gridH = usedRows * photoPxH + Math.max(0, usedRows - 1) * gapPx;

  const startX = Math.max(marginPx, Math.round((sheetPxW - gridW) / 2));
  const startY = Math.max(marginPx, Math.round((sheetPxH - gridH) / 2));

  const positions: { x: number; y: number; w: number; h: number }[] = [];
  for (let i = 0; i < placedCount; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    positions.push({
      x: startX + c * (photoPxW + gapPx),
      y: startY + r * (photoPxH + gapPx),
      w: photoPxW,
      h: photoPxH,
    });
  }

  return {
    sheetPxW,
    sheetPxH,
    photoPxW,
    photoPxH,
    cols,
    rows,
    maxCapacity,
    placedCount,
    positions,
  };
}

export function formatPhysicalDims(w: number, h: number, unit: UnitType, dpi: DpiSetting): string {
  const pxW = convertToPixels(w, unit, dpi);
  const pxH = convertToPixels(h, unit, dpi);
  const mmW = convertFromPixels(pxW, 'mm', dpi);
  const mmH = convertFromPixels(pxH, 'mm', dpi);
  return `${mmW} × ${mmH} mm · ${pxW} × ${pxH} px`;
}

export async function renderPassportSingleCanvas(
  photo: PhotoAsset | null,
  cfg: PassportPhotoConfig,
  targetW?: number,
  targetH?: number
): Promise<HTMLCanvasElement> {
  const w = targetW ?? Math.max(40, convertToPixels(cfg.photoWidth, cfg.photoUnit, cfg.dpi));
  const h = targetH ?? Math.max(40, convertToPixels(cfg.photoHeight, cfg.photoUnit, cfg.dpi));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = cfg.bgColor || '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  const stripH = cfg.showNameStrip && cfg.nameStripText.trim() ? Math.round(h * 0.14) : 0;
  const imgAreaH = Math.max(20, h - stripH);

  if (photo) {
    const img = await loadHtmlImage(photo.originalUrl || photo.thumbUrl);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, imgAreaH);
    ctx.clip();

    const baseScale = Math.max(w / img.naturalWidth, imgAreaH / img.naturalHeight);
    const drawW = img.naturalWidth * baseScale * cfg.zoom;
    const drawH = img.naturalHeight * baseScale * cfg.zoom;
    const cx = w / 2 + cfg.panX * w * 0.45;
    const cy = imgAreaH / 2 + cfg.panY * imgAreaH * 0.45;

    ctx.translate(cx, cy);
    if (cfg.rotation !== 0) ctx.rotate((cfg.rotation * Math.PI) / 180);
    if (cfg.flipX) ctx.scale(-1, 1);

    const hueDeg = cfg.warmth < 0 ? cfg.warmth * 0.35 : cfg.warmth * 0.15;
    ctx.filter = `brightness(${cfg.brightness}%) contrast(${cfg.contrast}%) saturate(${cfg.saturation}%) hue-rotate(${hueDeg}deg)`;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.filter = 'none';

    if (cfg.warmth !== 0) {
      ctx.fillStyle =
        cfg.warmth > 0
          ? `rgba(245, 158, 11, ${(cfg.warmth / 50) * 0.12})`
          : `rgba(59, 130, 246, ${(Math.abs(cfg.warmth) / 50) * 0.12})`;
      ctx.fillRect(-drawW, -drawH, drawW * 2, drawH * 2);
    }
    ctx.restore();
  }

  if (stripH > 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, imgAreaH, w, stripH);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = Math.max(1, Math.round(h * 0.003));
    ctx.beginPath();
    ctx.moveTo(0, imgAreaH);
    ctx.lineTo(w, imgAreaH);
    ctx.stroke();

    const fontSize = Math.max(10, Math.round(stripH * 0.46));
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.nameStripText.trim(), w / 2, imgAreaH + stripH / 2, w * 0.92);
  }

  if (cfg.outlineBorder) {
    const bw = Math.max(1, Math.round(Math.min(w, h) * 0.004));
    ctx.strokeStyle = cfg.outlineColor || '#CBD5E1';
    ctx.lineWidth = bw;
    ctx.strokeRect(bw / 2, bw / 2, w - bw, h - bw);
  }

  return canvas;
}

export async function renderPassportSheetCanvas(
  photo: PhotoAsset | null,
  photoCfg: PassportPhotoConfig,
  sheetCfg: PassportSheetConfig,
  maxPreviewDim?: number
): Promise<HTMLCanvasElement> {
  const pack = computePassportPack(photoCfg, sheetCfg);
  if (sheetCfg.presetId === 'single') {
    const scale = maxPreviewDim ? Math.min(1, maxPreviewDim / Math.max(pack.photoPxW, pack.photoPxH)) : 1;
    return renderPassportSingleCanvas(
      photo,
      photoCfg,
      Math.max(40, Math.round(pack.photoPxW * scale)),
      Math.max(40, Math.round(pack.photoPxH * scale))
    );
  }

  const scale = maxPreviewDim ? Math.min(1, maxPreviewDim / Math.max(pack.sheetPxW, pack.sheetPxH)) : 1;
  const outW = Math.max(100, Math.round(pack.sheetPxW * scale));
  const outH = Math.max(100, Math.round(pack.sheetPxH * scale));
  const tileW = Math.max(24, Math.round(pack.photoPxW * scale));
  const tileH = Math.max(24, Math.round(pack.photoPxH * scale));

  const singleTile = await renderPassportSingleCanvas(photo, photoCfg, tileW, tileH);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = sheetCfg.sheetBgColor || '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);

  for (const pos of pack.positions) {
    const dx = Math.round(pos.x * scale);
    const dy = Math.round(pos.y * scale);
    ctx.drawImage(singleTile, dx, dy, tileW, tileH);

    if (sheetCfg.showCutMarks) {
      const mark = Math.max(4, Math.round(Math.min(tileW, tileH) * 0.05));
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1, Math.round(scale * 1.5));
      ctx.beginPath();
      // Top-left L mark
      ctx.moveTo(dx - mark, dy);
      ctx.lineTo(dx, dy);
      ctx.lineTo(dx, dy - mark);
      // Top-right
      ctx.moveTo(dx + tileW + mark, dy);
      ctx.lineTo(dx + tileW, dy);
      ctx.lineTo(dx + tileW, dy - mark);
      // Bottom-left
      ctx.moveTo(dx - mark, dy + tileH);
      ctx.lineTo(dx, dy + tileH);
      ctx.lineTo(dx, dy + tileH + mark);
      // Bottom-right
      ctx.moveTo(dx + tileW + mark, dy + tileH);
      ctx.lineTo(dx + tileW, dy + tileH);
      ctx.lineTo(dx + tileW, dy + tileH + mark);
      ctx.stroke();
    }
  }

  return canvas;
}
