import { CellShape } from './shapes';

export type UnitType = 'px' | 'in' | 'ft' | 'cm' | 'mm';
export type DpiSetting = 72 | 150 | 200 | 300 | 600;

export type StudioThemeId =
  | 'studio-light'
  | 'pastel-rose'
  | 'pastel-mint'
  | 'pastel-lavender'
  | 'pastel-peach'
  | 'pastel-sky'
  | 'pastel-butter'
  | 'warm-paper'
  | 'sage-minimal'
  | 'obsidian-dark'
  | 'midnight-indigo';

export interface StudioThemeDef {
  id: StudioThemeId;
  label: string;
  isDark: boolean;
  isPastel?: boolean;
  swatch: string;
  canvasBg: string;
  panelBg: string;
  railBg: string;
  borderColor: string;
  accentHex: string;
}

export const STUDIO_THEMES: StudioThemeDef[] = [
  { id: 'studio-light', label: 'Studio Crisp', isDark: false, swatch: '#F8FAFC', canvasBg: '#EAEFF6', panelBg: '#F4F7FB', railBg: '#EDF2F8', borderColor: '#DCE3EE', accentHex: '#2563EB' },
  { id: 'pastel-rose', label: 'Pastel Rose Clay', isDark: false, isPastel: true, swatch: '#FCE7F3', canvasBg: '#F7E1EC', panelBg: '#FDF2F8', railBg: '#FCE7F3', borderColor: '#F3C6DE', accentHex: '#DB2777' },
  { id: 'pastel-mint', label: 'Pastel Mint Dew', isDark: false, isPastel: true, swatch: '#DCFCE7', canvasBg: '#D8EFE3', panelBg: '#F0FDF6', railBg: '#E2F8EC', borderColor: '#BCE7D1', accentHex: '#059669' },
  { id: 'pastel-lavender', label: 'Pastel Lavender', isDark: false, isPastel: true, swatch: '#EDE9FE', canvasBg: '#E3DDFB', panelBg: '#F5F3FF', railBg: '#EDE9FE', borderColor: '#D6CCFA', accentHex: '#7C3AED' },
  { id: 'pastel-peach', label: 'Pastel Peach Cream', isDark: false, isPastel: true, swatch: '#FFEDD5', canvasBg: '#FBE3CB', panelBg: '#FFF7ED', railBg: '#FFEDD5', borderColor: '#F6CCA4', accentHex: '#EA580C' },
  { id: 'pastel-sky', label: 'Pastel Sky Mist', isDark: false, isPastel: true, swatch: '#E0F2FE', canvasBg: '#D6ECF8', panelBg: '#F0F9FF', railBg: '#E0F2FE', borderColor: '#BADDF4', accentHex: '#0284C7' },
  { id: 'pastel-butter', label: 'Pastel Buttercup', isDark: false, isPastel: true, swatch: '#FEF3C7', canvasBg: '#F7EAC0', panelBg: '#FEFCE8', railBg: '#FEF9C3', borderColor: '#F0DC93', accentHex: '#D97706' },
  { id: 'warm-paper', label: 'Warm Editorial', isDark: false, swatch: '#FAF7F2', canvasBg: '#EFEAE0', panelBg: '#FAF7F2', railBg: '#F3EDE3', borderColor: '#E5DDD0', accentHex: '#B45309' },
  { id: 'sage-minimal', label: 'Sage Gallery', isDark: false, swatch: '#F3F6F4', canvasBg: '#E4ECE7', panelBg: '#F3F7F4', railBg: '#EAF1ED', borderColor: '#D1DFD6', accentHex: '#0F766E' },
  { id: 'obsidian-dark', label: 'Obsidian Dark', isDark: true, swatch: '#0B0F19', canvasBg: '#090D16', panelBg: '#111827', railBg: '#0F172A', borderColor: '#1E293B', accentHex: '#3B82F6' },
  { id: 'midnight-indigo', label: 'Midnight Slate', isDark: true, swatch: '#0F172A', canvasBg: '#0A1020', panelBg: '#121B31', railBg: '#0E1528', borderColor: '#233152', accentHex: '#6366F1' },
];

export type LayoutStyle =
  | 'smart-grid'
  | 'equal-grid'
  | 'magazine'
  | 'masonry'
  | 'pinterest'
  | 'wedding'
  | 'wedding-invitation'
  | 'birthday'
  | 'family'
  | 'travel'
  | 'portfolio'
  | 'polaroid'
  | 'filmstrip'
  | 'random-artistic'
  | 'overlapping'
  | 'heart-mosaic'
  | 'diamond-grid'
  | 'arch-gallery'
  | 'hexagon-hive'
  | 'circle-mandala'
  | 'starburst-mosaic'
  | 'event-timeline'
  | 'event-poster'
  | 'business-showcase'
  | 'locket-gallery'
  | 'scrapbook'
  | 'panoramic-strip'
  | 'editorial-cover'
  | 'diagonal-split'
  | 'custom-manual';

export type CornerStyle = 'rounded' | 'square' | 'circle' | 'custom';
export type FrameStyle =
  | 'none'
  | 'white'
  | 'black'
  | 'polaroid'
  | 'polaroid-tape'
  | 'gold-leaf'
  | 'vintage'
  | 'film';
export type FitMode = 'fill' | 'fit';

export const BORDER_STYLE_PRESETS: {
  id: FrameStyle;
  label: string;
  swatchCss: string;
  defaultBorderColor?: string;
  defaultBorderThickness?: number;
}[] = [
  { id: 'none', label: 'No Frame', swatchCss: 'linear-gradient(135deg, #E2E8F0, #CBD5E1)' },
  { id: 'polaroid', label: 'Polaroid', swatchCss: '#FFFFFF', defaultBorderColor: '#E2E8F0', defaultBorderThickness: 2 },
  { id: 'polaroid-tape', label: 'Polaroid + Tape', swatchCss: 'linear-gradient(135deg, #FFFDF9 72%, #FDE68A 100%)', defaultBorderColor: '#E7E5E4', defaultBorderThickness: 2 },
  { id: 'gold-leaf', label: 'Gold Leaf', swatchCss: 'linear-gradient(135deg, #FEF08A, #D97706, #F59E0B, #92400E)', defaultBorderColor: '#D97706', defaultBorderThickness: 4 },
  { id: 'white', label: 'Gallery White', swatchCss: '#F8FAFC', defaultBorderColor: '#E2E8F0', defaultBorderThickness: 2 },
  { id: 'black', label: 'Studio Black', swatchCss: '#111827', defaultBorderColor: '#1E293B', defaultBorderThickness: 2 },
  { id: 'vintage', label: 'Vintage Cream', swatchCss: '#F5EFE6', defaultBorderColor: '#D6CFC2', defaultBorderThickness: 2 },
  { id: 'film', label: '35mm Film', swatchCss: 'repeating-linear-gradient(90deg, #111827 0 10px, #F8FAFC 10px 13px)', defaultBorderColor: '#0F172A', defaultBorderThickness: 0 },
];

export type BackgroundType =
  | 'solid'
  | 'gradient2'
  | 'gradient3'
  | 'transparent'
  | 'pattern'
  | 'texture'
  | 'image';

export type PatternType =
  | 'dots'
  | 'grid'
  | 'diagonal'
  | 'checker'
  | 'stripes'
  | 'crosshatch';

export type TextureType =
  | 'linen'
  | 'paper'
  | 'grain'
  | 'concrete'
  | 'terrazzo';

export type PhotoStylePreset =
  | 'natural'
  | 'vivid-hdr'
  | 'portrait-glow'
  | 'cinematic-teal'
  | 'kodak-portra'
  | 'matte-pastel'
  | 'noir-pro'
  | 'golden-hour';

export interface PhotoEffects {
  shadow: number; // 0-100
  glow: number; // 0-100
  softEdges: number; // 0-100
  brightness: number; // 50-150 (100 default)
  contrast: number; // 50-150 (100 default)
  saturation: number; // 0-200 (100 default)
  vibrance: number; // -50 to 100 (0 default)
  clarity: number; // 0 to 100 (0 default)
  warmth: number; // -50 to 50 (0 default)
  sharpness: number; // 0-100 (0 default)
  vignette: number; // 0-100 (0 default)
  sepia: number; // 0-100
  grayscale: number; // 0-100
  vintage: number; // 0-100
  film: number; // 0-100
  opacity: number; // 10-100 (100 default)
  stylePreset?: PhotoStylePreset;
}

export const PHOTO_STYLE_PRESETS: {
  id: PhotoStylePreset;
  label: string;
  patch: Partial<PhotoEffects>;
}[] = [
  { id: 'natural', label: 'Natural', patch: { brightness: 100, contrast: 100, saturation: 100, vibrance: 0, clarity: 0, warmth: 0, sepia: 0, grayscale: 0, vintage: 0, film: 0, vignette: 0 } },
  { id: 'vivid-hdr', label: 'Vivid HDR', patch: { brightness: 104, contrast: 116, saturation: 118, vibrance: 32, clarity: 28, sharpness: 18, sepia: 0, grayscale: 0, vintage: 0, film: 0 } },
  { id: 'portrait-glow', label: 'Portrait Glow', patch: { brightness: 106, contrast: 96, saturation: 104, vibrance: 18, warmth: 10, softEdges: 16, sepia: 0, grayscale: 0 } },
  { id: 'cinematic-teal', label: 'Cinematic', patch: { brightness: 98, contrast: 118, saturation: 92, warmth: -14, film: 45, vignette: 24, grayscale: 0, sepia: 0 } },
  { id: 'kodak-portra', label: 'Analog Warm', patch: { brightness: 103, contrast: 106, saturation: 108, warmth: 16, film: 28, vintage: 18, grayscale: 0 } },
  { id: 'matte-pastel', label: 'Matte Soft', patch: { brightness: 107, contrast: 88, saturation: 84, vintage: 22, softEdges: 10, grayscale: 0 } },
  { id: 'noir-pro', label: 'Noir B&W', patch: { brightness: 100, contrast: 128, grayscale: 100, clarity: 30, vignette: 30, sepia: 0 } },
  { id: 'golden-hour', label: 'Golden Hour', patch: { brightness: 105, contrast: 108, saturation: 114, warmth: 26, sepia: 14, vignette: 14, grayscale: 0 } },
];

export interface PhotoAsset {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  width: number;
  height: number;
  originalUrl: string;
  thumbUrl: string;
  blob?: Blob;
}

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const BLEND_MODE_OPTIONS: {
  id: BlendMode;
  css: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity';
  label: string;
}[] = [
  { id: 'source-over', css: 'normal', label: 'Normal' },
  { id: 'multiply', css: 'multiply', label: 'Multiply' },
  { id: 'screen', css: 'screen', label: 'Screen' },
  { id: 'overlay', css: 'overlay', label: 'Overlay' },
  { id: 'darken', css: 'darken', label: 'Darken' },
  { id: 'lighten', css: 'lighten', label: 'Lighten' },
  { id: 'color-dodge', css: 'color-dodge', label: 'Color Dodge' },
  { id: 'color-burn', css: 'color-burn', label: 'Color Burn' },
  { id: 'hard-light', css: 'hard-light', label: 'Hard Light' },
  { id: 'soft-light', css: 'soft-light', label: 'Soft Light' },
  { id: 'difference', css: 'difference', label: 'Difference' },
  { id: 'exclusion', css: 'exclusion', label: 'Exclusion' },
  { id: 'hue', css: 'hue', label: 'Hue' },
  { id: 'saturation', css: 'saturation', label: 'Saturation' },
  { id: 'color', css: 'color', label: 'Color' },
  { id: 'luminosity', css: 'luminosity', label: 'Luminosity' },
];

export function blendModeToCss(mode?: BlendMode) {
  if (!mode || mode === 'source-over') return 'normal' as const;
  return mode;
}

export interface CornerRadii {
  tl: number;
  tr: number;
  br: number;
  bl: number;
}

export interface CollageCell {
  id: string;
  name?: string;
  photoId: string | null;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  groupId?: string | null;
  locked: boolean;
  visible?: boolean;
  blendMode?: BlendMode;
  fitMode: FitMode;
  zoom: number;
  panX: number;
  panY: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  margin: number;
  cellShape: CellShape;
  cornerStyle: CornerStyle;
  cornerRadius: number;
  individualCorners: CornerRadii;
  borderThickness: number;
  borderColor: string;
  frameStyle: FrameStyle;
  caption?: string;
  shapeText?: string;
  shapeTextColor?: string;
  shapeTextSize?: number;
  shapeTextFont?: string;
  shapeTextPos?: 'top' | 'center' | 'bottom';
  shapeTextBold?: boolean;
  shapeTextItalic?: boolean;
  shapeTextBgColor?: string;
  shapeTextBgOpacity?: number;
  effects: PhotoEffects;
}

export interface CanvasBackground {
  type: BackgroundType;
  color1: string;
  color2: string;
  color3: string;
  gradientAngle: number;
  patternType: PatternType;
  textureType: TextureType;
  imageUrl?: string;
  imageBlur: number;
  imageScale?: number; // 0.5..3
  imageOffsetX?: number; // -1..1
  imageOffsetY?: number; // -1..1
  imageRotation?: number; // -180..180
  imageOpacity?: number; // 0..100
}

export interface CanvasDimensions {
  width: number;
  height: number;
  unit: UnitType;
  dpi: DpiSetting;
  pixelWidth: number;
  pixelHeight: number;
  presetId: string;
}

export interface TextOverlay {
  id: string;
  name?: string;
  groupId?: string | null;
  text: string;
  x: number;
  y: number;
  widthPct?: number; // optional normalized width (0.1..0.96) for resize handles & wrapping
  fontFamily: string;
  fontSize: number;
  color: string;
  gradientEnabled?: boolean;
  gradientColor2?: string;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  shadowColor: string;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  bold: boolean;
  italic: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  align: 'left' | 'center' | 'right';
  letterSpacing: number;
  lineHeight: number;
  bgColor: string;
  bgOpacity: number; // 0..100
  bgPadding: number;
  bgRadius?: number;
  bgBlur?: number;
  curveAngle?: number; // -180..180 for curved arc typography
  rotation: number;
  opacity: number;
  visible?: boolean;
  locked?: boolean;
  blendMode?: BlendMode;
  flipX?: boolean;
  flipY?: boolean;
  cornerRadius?: number;
  tintEnabled?: boolean;
  tintColor?: string;
}

export type StickerShape =
  | 'heart'
  | 'star'
  | 'circle'
  | 'oval'
  | 'pill'
  | 'rectangle'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'arch'
  | 'shield'
  | 'banner'
  | 'cloud'
  | 'badge'
  | 'arrow'
  | 'ribbon'
  | 'frame-corner'
  | 'burst'
  | 'spark'
  | 'crown'
  | 'pin'
  | 'bubble'
  | 'qr'
  | 'logo';

export interface StickerOverlay {
  id: string;
  groupId?: string | null;
  shape: StickerShape;
  x: number;
  y: number;
  size: number;
  widthScale?: number;
  heightScale?: number;
  color: string;
  fillGradient2?: string;
  strokeColor?: string;
  strokeWidth?: number;
  shadowBlur?: number;
  opacity: number;
  rotation: number;
  text?: string;
  textColor?: string;
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  imageUrl?: string;
  qrValue?: string;
  label?: string;
  visible?: boolean;
  locked?: boolean;
  blendMode?: BlendMode;
  flipX?: boolean;
  flipY?: boolean;
  cornerRadius?: number;
  tintEnabled?: boolean;
  tintColor?: string;
  shadowColor?: string;
}

export interface CustomFontEntry {
  id: string;
  label: string;
  family: string;
  category?: 'Sans' | 'Serif' | 'Display' | 'Script' | 'Devanagari' | 'Mono' | 'Custom';
  source: 'builtin' | 'google' | 'upload';
  dataUrl?: string;
}

export interface DrawStroke {
  id: string;
  tool: 'pen' | 'marker' | 'highlighter' | 'neon';
  color: string;
  width: number; // px relative to 1000 canvas width
  opacity: number; // 10..100
  points: { x: number; y: number }[]; // normalized 0..1 coordinates
  visible?: boolean;
}

export interface PrintPrepSettings {
  bleedMm?: number; // e.g., 3mm
  safeMarginMm?: number; // e.g., 6mm
  showBleed?: boolean;
  showCropMarks?: boolean;
  showSafeMargin?: boolean;
  cmykSoftProof?: boolean;
  showRulers?: boolean;
  showGrid?: boolean;
}

export interface CollagePage {
  id: string;
  name: string;
  canvas: CanvasDimensions;
  layoutStyle: LayoutStyle;
  columns: number;
  rows: number;
  seed: number;
  gap: number;
  padding: number;
  background: CanvasBackground;
  cells: CollageCell[];
  texts: TextOverlay[];
  stickers: StickerOverlay[];
  drawStrokes?: DrawStroke[];
  printPrep?: PrintPrepSettings;
}

export interface AssetFolder {
  id: string;
  name: string;
  color?: string;
}

export type MediaAssetKind = 'image' | 'video' | 'audio' | 'svg';

export interface MediaAsset {
  id: string;
  name: string;
  kind: MediaAssetKind;
  mimeType: string;
  size: number;
  url: string;
  thumbUrl: string;
  width?: number;
  height?: number;
  durationSec?: number;
  folderId?: string;
  blob?: Blob;
}

export type VideoTrackType = 'video' | 'overlay' | 'text' | 'audio';
export type VideoTransitionType =
  | 'none'
  | 'fade'
  | 'cross-dissolve'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'wipe';
export type VideoMotionPreset =
  | 'static'
  | 'ken-burns-in'
  | 'ken-burns-out'
  | 'pan-left'
  | 'pan-right';
export type VideoFilterPreset =
  | 'none'
  | 'vivid'
  | 'cinematic'
  | 'warm'
  | 'noir'
  | 'vintage'
  | 'pastel';
export type VideoAspectRatio = '16:9' | '9:16' | '1:1' | '4:5';
export type VideoResolution = '720p' | '1080p' | '4k';

export interface VideoKeyframe {
  id: string;
  timeOffsetSec: number;
  x: number; // 0..1 center
  y: number; // 0..1 center
  scale: number; // 0.2..3
  rotation: number; // -180..180
  opacity: number; // 0..100
}

export interface VideoClip {
  id: string;
  name: string;
  track: VideoTrackType;
  mediaId?: string;
  mediaKind?: MediaAssetKind;
  mediaUrl?: string;
  bgGradient?: { color1: string; color2: string; angle: number };
  startSec: number;
  durationSec: number;
  trimStartSec: number;
  speed: number; // 0.25..4
  volume: number; // 0..100
  muted?: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  x: number; // 0..1 center
  y: number; // 0..1 center
  widthPct: number; // 0.1..1
  heightPct: number; // 0.1..1
  rotation: number;
  opacity: number; // 0..100
  transitionIn: VideoTransitionType;
  transitionDurationSec: number;
  motionPreset: VideoMotionPreset;
  filterPreset: VideoFilterPreset;
  brightness: number; // 50..150
  contrast: number; // 50..150
  saturation: number; // 0..200
  chromaKeyEnabled?: boolean;
  chromaKeyColor?: string;
  chromaKeyTolerance?: number; // 10..120
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  textBgColor?: string;
  textBgOpacity?: number;
  textStrokeColor?: string;
  textStrokeWidth?: number;
  textAnimation?: 'none' | 'fade' | 'slide-up' | 'pop' | 'typewriter';
  keyframes: VideoKeyframe[];
  locked?: boolean;
  mutedLayer?: boolean;
}

export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  lang: 'en' | 'ne' | 'hi';
}

export interface VideoProjectState {
  aspectRatio: VideoAspectRatio;
  fps: 24 | 30 | 60;
  resolution: VideoResolution;
  backgroundColor: string;
  clips: VideoClip[];
  subtitles: SubtitleCue[];
}

export interface ProjectState {
  id: string;
  name: string;
  updatedAt: number;
  pages: CollagePage[];
  activePageId: string;
  designPage?: CollagePage;
  designPages?: CollagePage[];
  activeDesignPageId?: string;
  customFonts?: CustomFontEntry[];
  assetFolders?: AssetFolder[];
  videoTimeline?: VideoProjectState;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
  pageCount: number;
  designPageCount: number;
  photoCount: number;
}

export interface CanvasPreset {
  id: string;
  label: string;
  category: 'Print' | 'Social' | 'Banner' | 'Standard';
  width: number;
  height: number;
  unit: UnitType;
  dpi: DpiSetting;
}

export const DEFAULT_EFFECTS: PhotoEffects = {
  shadow: 0,
  glow: 0,
  softEdges: 0,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  vibrance: 0,
  clarity: 0,
  warmth: 0,
  sharpness: 0,
  vignette: 0,
  sepia: 0,
  grayscale: 0,
  vintage: 0,
  film: 0,
  opacity: 100,
  stylePreset: 'natural',
};

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: 'ig-post', label: 'Square Post (1:1)', category: 'Social', width: 1080, height: 1080, unit: 'px', dpi: 150 },
  { id: 'ig-story', label: 'Portrait Story (9:16)', category: 'Social', width: 1080, height: 1920, unit: 'px', dpi: 150 },
  { id: 'fb-cover', label: 'Facebook Cover', category: 'Social', width: 1640, height: 624, unit: 'px', dpi: 150 },
  { id: 'yt-thumb', label: 'Landscape HD (16:9)', category: 'Social', width: 1920, height: 1080, unit: 'px', dpi: 150 },
  { id: 'print-4x6', label: '4 × 6 in Print', category: 'Print', width: 4, height: 6, unit: 'in', dpi: 300 },
  { id: 'print-5x7', label: '5 × 7 in Print', category: 'Print', width: 5, height: 7, unit: 'in', dpi: 300 },
  { id: 'print-8x10', label: '8 × 10 in Print', category: 'Print', width: 8, height: 10, unit: 'in', dpi: 300 },
  { id: 'print-10x12', label: '10 × 12 in Print', category: 'Print', width: 10, height: 12, unit: 'in', dpi: 300 },
  { id: 'print-12x18', label: '12 × 18 in Poster (300 DPI)', category: 'Print', width: 12, height: 18, unit: 'in', dpi: 300 },
  { id: 'print-18x24', label: '18 × 24 in Large Poster (300 DPI)', category: 'Print', width: 18, height: 24, unit: 'in', dpi: 300 },
  { id: 'a4-portrait', label: 'A4 Portrait (210 × 297 mm)', category: 'Print', width: 210, height: 297, unit: 'mm', dpi: 300 },
  { id: 'a3-landscape', label: 'A3 Landscape (420 × 297 mm)', category: 'Print', width: 420, height: 297, unit: 'mm', dpi: 300 },
  { id: 'landscape-4k', label: '4K Landscape (16:9)', category: 'Standard', width: 3840, height: 2160, unit: 'px', dpi: 150 },
  { id: 'portrait-hd', label: 'Portrait Gallery (3:4)', category: 'Standard', width: 2400, height: 3200, unit: 'px', dpi: 150 },
  { id: 'square-pro', label: 'Square Print (2000 × 2000 px)', category: 'Standard', width: 2000, height: 2000, unit: 'px', dpi: 300 },
  { id: 'banner-2x3ft', label: 'Banner 2 × 3 ft (Portrait)', category: 'Banner', width: 2, height: 3, unit: 'ft', dpi: 150 },
  { id: 'banner-3x4ft', label: 'Banner 3 × 4 ft', category: 'Banner', width: 3, height: 4, unit: 'ft', dpi: 150 },
  { id: 'banner-4x6ft', label: 'Banner 4 × 6 ft', category: 'Banner', width: 4, height: 6, unit: 'ft', dpi: 150 },
  { id: 'flex-banner', label: 'Flex Banner (6 × 3 ft Wide)', category: 'Banner', width: 6, height: 3, unit: 'ft', dpi: 150 },
];

export const LAYOUT_OPTIONS: {
  id: LayoutStyle;
  label: string;
  description: string;
  category: 'Auto' | 'Theme' | 'Artistic';
}[] = [
  { id: 'smart-grid', label: 'Smart Auto Grid', description: 'Balances portrait & landscape photos automatically', category: 'Auto' },
  { id: 'equal-grid', label: 'Equal Grid', description: 'Uniform symmetrical cells for clean galleries', category: 'Auto' },
  { id: 'magazine', label: 'Magazine Spread', description: 'Hero lead photo paired with editorial columns', category: 'Auto' },
  { id: 'masonry', label: 'Masonry Columns', description: 'Tight vertical columns respecting photo aspect ratios', category: 'Auto' },
  { id: 'pinterest', label: 'Pinterest Flow', description: 'Dynamic staggered cards with breathing room', category: 'Auto' },
  { id: 'panoramic-strip', label: 'Panoramic Strips', description: 'Horizontal widescreen rows for landscape storytelling', category: 'Auto' },
  { id: 'editorial-cover', label: 'Editorial Cover', description: 'Bold center portrait framed by clean border tiles', category: 'Theme' },
  { id: 'wedding', label: 'Wedding Album', description: 'Romantic framed centerpiece & soft borders', category: 'Theme' },
  { id: 'wedding-invitation', label: 'Wedding Invitation', description: 'Elegant arch centerpiece & keepsake strip', category: 'Theme' },
  { id: 'birthday', label: 'Birthday Celebration', description: 'Festive clustered hero & celebratory grid', category: 'Theme' },
  { id: 'event-poster', label: 'Event Highlight Poster', description: 'Bold stage header banner with multi-photo grid', category: 'Theme' },
  { id: 'business-showcase', label: 'Business & Catalog', description: 'Brand hero showcase paired with crisp product tiles', category: 'Theme' },
  { id: 'event-timeline', label: 'Event Story Timeline', description: 'Chronological story rows for weddings & events', category: 'Theme' },
  { id: 'family', label: 'Family Keepsake', description: 'Warm balanced portrait frames for wall prints', category: 'Theme' },
  { id: 'travel', label: 'Travel Journal', description: 'Panoramic vistas mixed with snapshot tiles', category: 'Theme' },
  { id: 'portfolio', label: 'Portfolio Showcase', description: 'Gallery mat spacing with crisp clean edges', category: 'Theme' },
  { id: 'arch-gallery', label: 'Arch Gallery', description: 'Mediterranean arch-masked frames on warm stone', category: 'Artistic' },
  { id: 'hexagon-hive', label: 'Hexagon Hive', description: 'Geometric hexagonal tiles with clean honeycomb spacing', category: 'Artistic' },
  { id: 'diamond-grid', label: 'Diamond Mosaic', description: 'Crisp diamond-cut photo masks in rhythm', category: 'Artistic' },
  { id: 'heart-mosaic', label: 'Heart & Keepsake', description: 'Default 4-5 keepsakes up to 100 photos around a heart hero', category: 'Artistic' },
  { id: 'circle-mandala', label: 'Circle Mandala', description: 'Circular centerpiece ringed by orbital photo medallions', category: 'Artistic' },
  { id: 'starburst-mosaic', label: 'Starburst Mosaic', description: 'Star hero framed by angled diamond & gem tiles', category: 'Artistic' },
  { id: 'locket-gallery', label: 'Twin Locket Keepsake', description: 'Romantic dual heart & oval locket centerpiece', category: 'Artistic' },
  { id: 'diagonal-split', label: 'Diagonal Slant', description: 'Dynamic slanted parallelogram strips', category: 'Artistic' },
  { id: 'scrapbook', label: 'Studio Scrapbook', description: 'Mixed shapes, squircles, and warm tilted prints', category: 'Artistic' },
  { id: 'polaroid', label: 'Polaroid Scatter', description: 'Classic white instant-film frames with captions', category: 'Artistic' },
  { id: 'filmstrip', label: 'Cinema Filmstrip', description: '35mm sprockets & dark analog contact sheet', category: 'Artistic' },
  { id: 'random-artistic', label: 'Artistic Collage', description: 'Asymmetric organic rhythm & varied scales', category: 'Artistic' },
  { id: 'overlapping', label: 'Overlapping Stack', description: 'Layered prints with depth and tilt', category: 'Artistic' },
  { id: 'custom-manual', label: 'Custom Manual Grid', description: 'Define exact rows, columns, and freeform cells', category: 'Auto' },
];

export const BUILTIN_FONTS: CustomFontEntry[] = [
  { id: 'outfit', label: 'Outfit · Modern Display', family: 'var(--font-display), Outfit, sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'jakarta', label: 'Plus Jakarta Sans · Clean', family: 'var(--font-sans), "Plus Jakarta Sans", sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'poppins', label: 'Poppins · Geometric Sans', family: 'var(--font-poppins), Poppins, sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'montserrat', label: 'Montserrat · Studio Caps', family: 'var(--font-montserrat), Montserrat, sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'dmsans', label: 'DM Sans · Crisp UI', family: 'var(--font-dmsans), "DM Sans", sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'playfair', label: 'Playfair Display · Editorial', family: 'var(--font-serif), "Playfair Display", Georgia, serif', category: 'Serif', source: 'builtin' },
  { id: 'cormorant', label: 'Cormorant Garamond · Luxury', family: 'var(--font-cormorant), "Cormorant Garamond", serif', category: 'Serif', source: 'builtin' },
  { id: 'fraunces', label: 'Fraunces · Warm Serif', family: 'var(--font-fraunces), Fraunces, serif', category: 'Serif', source: 'builtin' },
  { id: 'lora', label: 'Lora · Book Serif', family: 'var(--font-lora), Lora, serif', category: 'Serif', source: 'builtin' },
  { id: 'cinzel', label: 'Cinzel · Classic Engraved', family: 'var(--font-cinzel), Cinzel, serif', category: 'Serif', source: 'builtin' },
  { id: 'georgia', label: 'Georgia · Traditional Serif', family: 'Georgia, serif', category: 'Serif', source: 'builtin' },
  { id: 'bebas', label: 'Bebas Neue · Tall Poster', family: 'var(--font-bebas), "Bebas Neue", sans-serif', category: 'Display', source: 'builtin' },
  { id: 'anton', label: 'Anton · Bold Impact', family: 'var(--font-anton), Anton, sans-serif', category: 'Display', source: 'builtin' },
  { id: 'oswald', label: 'Oswald · Condensed Title', family: 'var(--font-oswald), Oswald, sans-serif', category: 'Display', source: 'builtin' },
  { id: 'abril', label: 'Abril Fatface · Magazine', family: 'var(--font-abril), "Abril Fatface", serif', category: 'Display', source: 'builtin' },
  { id: 'righteous', label: 'Righteous · Modern Retro', family: 'var(--font-righteous), Righteous, sans-serif', category: 'Display', source: 'builtin' },
  { id: 'dancing', label: 'Dancing Script · Wedding', family: 'var(--font-dancing), "Dancing Script", cursive', category: 'Script', source: 'builtin' },
  { id: 'pacifico', label: 'Pacifico · Brush Script', family: 'var(--font-pacifico), Pacifico, cursive', category: 'Script', source: 'builtin' },
  { id: 'caveat', label: 'Caveat · Handwritten Note', family: 'var(--font-caveat), Caveat, cursive', category: 'Script', source: 'builtin' },
  { id: 'nepali', label: 'Noto Sans Devanagari · नेपाली/हिन्दी', family: 'var(--font-nepali), "Noto Sans Devanagari", sans-serif', category: 'Devanagari', source: 'builtin' },
  { id: 'noto-serif-devanagari', label: 'Noto Serif Devanagari · क्लासिक नेपाली', family: 'var(--font-noto-serif-devanagari), "Noto Serif Devanagari", serif', category: 'Devanagari', source: 'builtin' },
  { id: 'rozha', label: 'Rozha One · देवनागरी Display', family: 'var(--font-rozha), "Rozha One", serif', category: 'Devanagari', source: 'builtin' },
  { id: 'kalam', label: 'Kalam · Devanagari Handwritten', family: 'var(--font-kalam), Kalam, cursive', category: 'Devanagari', source: 'builtin' },
  { id: 'hind', label: 'Hind · Clean नेपाली / हिन्दी Sans', family: 'var(--font-hind), Hind, sans-serif', category: 'Devanagari', source: 'builtin' },
  { id: 'mukta', label: 'Mukta · Versatile नेपाली / हिन्दी', family: 'var(--font-mukta), Mukta, sans-serif', category: 'Devanagari', source: 'builtin' },
  { id: 'teko', label: 'Teko · Bold Poster देवनागरी', family: 'var(--font-teko), Teko, sans-serif', category: 'Devanagari', source: 'builtin' },
  { id: 'baloo2', label: 'Baloo 2 · Rounded नेपाली / हिन्दी', family: 'var(--font-baloo2), "Baloo 2", sans-serif', category: 'Devanagari', source: 'builtin' },
  { id: 'gotu', label: 'Gotu · Editorial नेपाली / संस्कृत', family: 'var(--font-gotu), Gotu, serif', category: 'Devanagari', source: 'builtin' },
  { id: 'yatra', label: 'Yatra One · Festive देवनागरी', family: 'var(--font-yatra), "Yatra One", display', category: 'Devanagari', source: 'builtin' },
  { id: 'tiro-hindi', label: 'Tiro Devanagari Hindi · हिन्दी बुक', family: 'var(--font-tiro-hindi), "Tiro Devanagari Hindi", serif', category: 'Devanagari', source: 'builtin' },
  { id: 'tiro-sanskrit', label: 'Tiro Devanagari Sanskrit · संस्कृत', family: 'var(--font-tiro-sanskrit), "Tiro Devanagari Sanskrit", serif', category: 'Devanagari', source: 'builtin' },
  { id: 'amita', label: 'Amita · देवनागरी Calligraphy', family: 'var(--font-amita), Amita, cursive', category: 'Devanagari', source: 'builtin' },
  { id: 'modak', label: 'Modak · Bubble देवनागरी', family: 'var(--font-modak), Modak, display', category: 'Devanagari', source: 'builtin' },
  { id: 'martel', label: 'Martel · Crisp Reading देवनागरी', family: 'var(--font-martel), Martel, serif', category: 'Devanagari', source: 'builtin' },
  { id: 'karma', label: 'Karma · Classic Editorial देवनागरी', family: 'var(--font-karma), Karma, serif', category: 'Devanagari', source: 'builtin' },
  { id: 'inter', label: 'Inter · Studio Clean Sans', family: 'var(--font-inter), Inter, sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'raleway', label: 'Raleway · Elegant Geometric', family: 'var(--font-raleway), Raleway, sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'space-grotesk', label: 'Space Grotesk · Modern Tech', family: 'var(--font-space-grotesk), "Space Grotesk", sans-serif', category: 'Sans', source: 'builtin' },
  { id: 'merriweather', label: 'Merriweather · Print Serif', family: 'var(--font-merriweather), Merriweather, serif', category: 'Serif', source: 'builtin' },
  { id: 'bodoni', label: 'Bodoni Moda · High Fashion', family: 'var(--font-bodoni), "Bodoni Moda", serif', category: 'Serif', source: 'builtin' },
  { id: 'syne', label: 'Syne · Experimental Art', family: 'var(--font-syne), Syne, sans-serif', category: 'Display', source: 'builtin' },
  { id: 'bangers', label: 'Bangers · Comic Poster', family: 'var(--font-bangers), Bangers, display', category: 'Display', source: 'builtin' },
  { id: 'great-vibes', label: 'Great Vibes · Royal Wedding', family: 'var(--font-great-vibes), "Great Vibes", cursive', category: 'Script', source: 'builtin' },
  { id: 'sacramento', label: 'Sacramento · Fine Monoline', family: 'var(--font-sacramento), Sacramento, cursive', category: 'Script', source: 'builtin' },
  { id: 'lobster', label: 'Lobster · Bold Retro Script', family: 'var(--font-lobster), Lobster, cursive', category: 'Script', source: 'builtin' },
  { id: 'satisfy', label: 'Satisfy · Casual Signature', family: 'var(--font-satisfy), Satisfy, cursive', category: 'Script', source: 'builtin' },
  { id: 'permanent-marker', label: 'Permanent Marker · Brush Marker', family: 'var(--font-permanent-marker), "Permanent Marker", cursive', category: 'Script', source: 'builtin' },
  { id: 'mono', label: 'JetBrains Mono · Technical', family: 'var(--font-mono), "JetBrains Mono", monospace', category: 'Mono', source: 'builtin' },
  { id: 'fira-code', label: 'Fira Code · Crisp Code Mono', family: 'var(--font-fira-code), "Fira Code", monospace', category: 'Mono', source: 'builtin' },
];

export const MAX_PHOTOS = 100;
