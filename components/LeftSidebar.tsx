'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarHeart,
  Copy,
  Crop,
  Eraser,
  Eye,
  EyeOff,
  FolderOpen,
  Frame,
  Grid,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Loader2,
  Lock,
  Palette,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Unlock,
  Upload,
  UserSquare2,
  Wand2,
} from 'lucide-react';
import {
  AssetFolder,
  BLEND_MODE_OPTIONS,
  BlendMode,
  BORDER_STYLE_PRESETS,
  CanvasBackground,
  CollageCell,
  CollagePage,
  CustomFontEntry,
  DEFAULT_EFFECTS,
  FrameStyle,
  LAYOUT_OPTIONS,
  LayoutStyle,
  MAX_PHOTOS,
  MediaAsset,
  PHOTO_STYLE_PRESETS,
  PatternType,
  PhotoAsset,
  PhotoEffects,
  StickerOverlay,
  StickerShape,
  TextOverlay,
  TextureType,
} from '@/lib/types';
import { CELL_SHAPES, CellShape, getShapeSvgPath100 } from '@/lib/shapes';
import { LocalBgRemoveMode } from '@/lib/photo-enhancer';
import { formatBytes } from '@/lib/dpi-metadata';
import { uid } from '@/lib/collage-engine';
import { getTranslations, TranslationStrings } from '@/lib/i18n';
import { generateCustomQrDataUrl, normalizeHexColor } from '@/lib/qr-helper';
import { PREMADE_BACKGROUND_PRESETS } from '@/lib/assets-catalog';
import { M3_SPRING_FAST_SPATIAL, m3PanelSwap } from '@/lib/m3-expressive';
import AssetsLibraryDrawer from './AssetsLibraryDrawer';
import MultilingualTextTool, { applyPhoneticOnChange, PhoneticTypingMode } from './MultilingualTextTool';
import RgbHexColorControl from './RgbHexColorControl';

export type LeftTab =
  | 'photos'
  | 'assets'
  | 'templates'
  | 'layouts'
  | 'backgrounds'
  | 'frames'
  | 'effects'
  | 'ai'
  | 'text'
  | 'stickers'
  | 'layers'
  | 'passport'
  | 'bulk';

interface LeftSidebarProps {
  activeTab: LeftTab;
  onTabChange: (tab: LeftTab) => void;
  photos: PhotoAsset[];
  onFilesSelected: (files: File[]) => void;
  onLoadSamples: () => void;
  onRemovePhoto: (id: string) => void;
  onAssignPhotoToSelectedCell: (photoId: string) => void;
  onAutoDistributePhotos: () => void;
  page: CollagePage;
  selectedCell: CollageCell | null;
  selectedText: TextOverlay | null;
  selectedSticker: StickerOverlay | null;
  onSelectCell: (id: string) => void;
  onSelectText: (id: string | null) => void;
  onSelectSticker: (id: string | null) => void;
  onSelectLayout: (style: LayoutStyle) => void;
  onShuffleLayout: () => void;
  onUpdateGridDimensions: (cols: number, rows: number) => void;
  onAddManualCell: () => void;
  onResetLayout: () => void;
  onUpdateBackground: (patch: Partial<CanvasBackground>) => void;
  onUpdateCell: (cellId: string, patch: Partial<CollageCell>) => void;
  onApplyFrameToAll: (frameStyle: FrameStyle) => void;
  onApplyShapeToAll: (shape: CellShape) => void;
  onUpdateCellEffects: (cellId: string, patch: Partial<PhotoEffects>) => void;
  onApplyEffectsToAll: (effects: PhotoEffects) => void;
  onRemovePhotoBg: (photoId: string, engine: 'local' | 'online', localMode: LocalBgRemoveMode, tolerance: number, chromaHex: string) => Promise<void>;
  onEnhancePhoto: (photoId: string, engine: 'local' | 'online') => Promise<void>;
  isProcessingPhoto: boolean;
  allFonts: CustomFontEntry[];
  onUploadCustomFont: (file: File) => Promise<void>;
  onAddGoogleFont: (fontName: string) => Promise<void>;
  onAddText: (text: TextOverlay) => void;
  onUpdateText: (id: string, patch: Partial<TextOverlay>) => void;
  onDuplicateText: (id: string) => void;
  onDeleteText: (id: string) => void;
  onAddSticker: (sticker: StickerOverlay) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerOverlay>) => void;
  onDuplicateSticker: (id: string) => void;
  onDeleteSticker: (id: string) => void;
  onDuplicateCell: (id: string) => void;
  onDeleteCell: (id: string) => void;
  onReorderLayer: (kind: 'cell' | 'text' | 'sticker', id: string, direction: 'up' | 'down') => void;
  onShowAllLayers: () => void;
  onOpenPassportStudio: () => void;
  onOpenBulkStudio: () => void;
  onOpenEventsStudio?: () => void;
  onOpenCropModal?: () => void;
  uploadProgress: { done: number; total: number } | null;
  defaultAiEngine?: 'local' | 'online';
  onPromptEditPhoto?: (photoId: string, prompt: string) => Promise<void>;
  onGenerateAiArtwork?: (prompt: string) => Promise<void>;
  aiStatusError?: { msg: string; hint?: string } | null;
  aiProgressLabel?: string | null;
  onRetryLastAi?: () => void;
  mediaAssets?: MediaAsset[];
  assetFolders?: AssetFolder[];
  onCreateAssetFolder?: (name: string) => void;
  onDeleteAssetFolder?: (folderId: string) => void;
  onAssignAssetFolder?: (assetId: string, folderId: string | undefined) => void;
  onUploadMediaFiles?: (files: File[], folderId?: string) => Promise<void>;
  onDeleteMediaAsset?: (id: string) => void;
  onAddSvgToCanvas?: (asset: { title: string; url: string }) => void;
  onAddMediaToCanvas?: (asset: MediaAsset) => void;
  onAddAiGeneratedMedia?: (asset: MediaAsset) => void;
  t?: TranslationStrings;
}

const AI_EDIT_PRESETS = [
  { label: 'Golden Hour Glow', prompt: 'Warm golden hour sunlight, vibrant warm colors, soft vignette' },
  { label: 'Remove Background', prompt: 'Remove background cleanly and isolate the main subject' },
  { label: 'Noir Cinema B&W', prompt: 'High-contrast dramatic black and white cinema film look with subtle vignette' },
  { label: 'Crisp HDR', prompt: 'Boost clarity, sharpness, recover shadows and highlights for crisp HDR look' },
  { label: 'Warm Vintage', prompt: 'Retro warm sepia film tone, gentle fade and soft edges' },
];

const AI_ART_PRESETS = [
  { label: 'Mountain Sunrise', prompt: 'Himalayan mountain sunrise minimalist poster with warm orange and gold sky' },
  { label: 'Minimalist Floral', prompt: 'Botanical minimalist floral illustration on warm cream backdrop' },
  { label: 'Geometric Abstract', prompt: 'Modern geometric bauhaus abstract shapes in navy, coral, and gold' },
  { label: 'Golden Mandala', prompt: 'Symmetrical golden lotus mandala emblem on deep indigo background' },
];

const BG_PRESETS: { label: string; bg: Partial<CanvasBackground> }[] = [
  { label: 'Studio White', bg: { type: 'solid', color1: '#FFFFFF' } },
  { label: 'Warm Paper', bg: { type: 'solid', color1: '#FAF7F2' } },
  { label: 'Pastel Rose', bg: { type: 'gradient2', color1: '#FFF1F6', color2: '#FCE7F3', gradientAngle: 145 } },
  { label: 'Pastel Mint', bg: { type: 'gradient2', color1: '#F0FDF4', color2: '#DCFCE7', gradientAngle: 135 } },
  { label: 'Pastel Lavender', bg: { type: 'gradient2', color1: '#F5F3FF', color2: '#EDE9FE', gradientAngle: 135 } },
  { label: 'Pastel Peach', bg: { type: 'gradient2', color1: '#FFF7ED', color2: '#FFEDD5', gradientAngle: 135 } },
  { label: 'Pastel Sky', bg: { type: 'gradient2', color1: '#F0F9FF', color2: '#E0F2FE', gradientAngle: 135 } },
  { label: 'Buttercup', bg: { type: 'gradient2', color1: '#FEFCE8', color2: '#FEF3C7', gradientAngle: 120 } },
  { label: 'Slate Dark', bg: { type: 'solid', color1: '#0F172A' } },
  { label: 'Golden Sand', bg: { type: 'gradient3', color1: '#FFFBEB', color2: '#FEF3C7', color3: '#FDE68A', gradientAngle: 120 } },
  { label: 'Linen Grain', bg: { type: 'texture', textureType: 'linen', color1: '#F5F5F4' } },
  { label: 'Transparent', bg: { type: 'transparent' } },
];

export default function LeftSidebar({
  activeTab,
  onTabChange,
  photos,
  onFilesSelected,
  onLoadSamples,
  onRemovePhoto,
  onAssignPhotoToSelectedCell,
  onAutoDistributePhotos,
  page,
  selectedCell,
  selectedText,
  selectedSticker,
  onSelectCell,
  onSelectText,
  onSelectSticker,
  onSelectLayout,
  onShuffleLayout,
  onUpdateGridDimensions,
  onAddManualCell,
  onResetLayout,
  onUpdateBackground,
  onUpdateCell,
  onApplyFrameToAll,
  onApplyShapeToAll,
  onUpdateCellEffects,
  onApplyEffectsToAll,
  onRemovePhotoBg,
  onEnhancePhoto,
  isProcessingPhoto,
  allFonts,
  onUploadCustomFont,
  onAddGoogleFont,
  onAddText,
  onUpdateText,
  onDuplicateText,
  onDeleteText,
  onAddSticker,
  onUpdateSticker,
  onDuplicateSticker,
  onDeleteSticker,
  onDuplicateCell,
  onDeleteCell,
  onReorderLayer,
  onShowAllLayers,
  onOpenPassportStudio,
  onOpenBulkStudio,
  onOpenEventsStudio,
  onOpenCropModal,
  uploadProgress,
  defaultAiEngine = 'local',
  onPromptEditPhoto,
  onGenerateAiArtwork,
  aiStatusError,
  aiProgressLabel,
  onRetryLastAi,
  mediaAssets = [],
  assetFolders = [],
  onCreateAssetFolder,
  onDeleteAssetFolder,
  onAssignAssetFolder,
  onUploadMediaFiles,
  onDeleteMediaAsset,
  onAddSvgToCanvas,
  onAddMediaToCanvas,
  onAddAiGeneratedMedia,
  t,
}: LeftSidebarProps) {
  const tr = t || getTranslations('en');
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const bgImgRef = useRef<HTMLInputElement>(null);
  const logoImgRef = useRef<HTMLInputElement>(null);
  const qrCenterImgRef = useRef<HTMLInputElement>(null);
  const qrCustomFileRef = useRef<HTMLInputElement>(null);
  const fontFileRef = useRef<HTMLInputElement>(null);

  const [newTextInput, setNewTextInput] = useState('HereCollage Studio');
  const [phoneticMode, setPhoneticMode] = useState<PhoneticTypingMode>('off');
  const [googleFontInput, setGoogleFontInput] = useState('');
  const [fontCategory, setFontCategory] = useState<'All' | 'Sans' | 'Serif' | 'Display' | 'Script' | 'Devanagari' | 'Mono' | 'Custom'>('All');
  const [defaultFontFamily, setDefaultFontFamily] = useState(allFonts[0]?.family || 'var(--font-display), Outfit, sans-serif');
  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [qrInput, setQrInput] = useState('https://herecollage.studio');
  const [qrColor, setQrColor] = useState('#0F172A');
  const [qrBgColor, setQrBgColor] = useState('#FFFFFF');
  const [qrCenterImageUrl, setQrCenterImageUrl] = useState<string>('');
  const [stickerColor, setStickerColor] = useState('#2563EB');

  const [bgLocalMode, setBgLocalMode] = useState<LocalBgRemoveMode>('edge-flood');
  const [bgTolerance, setBgTolerance] = useState(32);
  const [chromaHex, setChromaHex] = useState('#00FF00');
  const [layoutFilter, setLayoutFilter] = useState<'All' | 'Auto' | 'Theme' | 'Artistic'>('All');
  const [aiEditPrompt, setAiEditPrompt] = useState('');
  const [aiArtPrompt, setAiArtPrompt] = useState('');

  const navItems: { id: LeftTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'photos', label: tr.tabPhotos, icon: Upload },
    { id: 'assets', label: tr.tabAssets, icon: FolderOpen },
    { id: 'templates', label: tr.tabThemes, icon: LayoutTemplate },
    { id: 'layouts', label: tr.tabLayouts, icon: Grid },
    { id: 'backgrounds', label: tr.tabBackdrop, icon: Palette },
    { id: 'frames', label: tr.tabShapes, icon: Frame },
    { id: 'effects', label: tr.tabEnhance, icon: Sliders },
    { id: 'ai', label: tr.tabAiEdit, icon: Sparkles },
    { id: 'text', label: tr.tabText, icon: Type },
    { id: 'stickers', label: tr.tabStickers, icon: Sticker },
    { id: 'layers', label: tr.tabLayers, icon: Layers },
    { id: 'passport', label: tr.tabPassport, icon: UserSquare2 },
    { id: 'bulk', label: tr.tabBulk, icon: Wand2 },
  ];

  const activeEffects: PhotoEffects = selectedCell?.effects || page.cells[0]?.effects || DEFAULT_EFFECTS;
  const targetPhotoId = selectedCell?.photoId || photos[0]?.id || null;
  const targetPhoto = targetPhotoId ? photos.find((p) => p.id === targetPhotoId) || null : null;

  const handleGenerateQr = async () => {
    if (!qrInput.trim()) return;
    try {
      const dataUrl = await generateCustomQrDataUrl({
        value: qrInput.trim(),
        fgColor: normalizeHexColor(qrColor, '#0F172A'),
        bgColor: normalizeHexColor(qrBgColor, '#FFFFFF'),
        centerImageUrl: qrCenterImageUrl || undefined,
        size: 560,
      });
      onAddSticker({
        id: uid('sticker'),
        shape: 'qr',
        x: 0.84,
        y: 0.84,
        size: 0.16,
        color: normalizeHexColor(qrColor, '#0F172A'),
        opacity: 100,
        rotation: 0,
        imageUrl: dataUrl,
        qrValue: qrInput.trim(),
        label: qrCenterImageUrl ? 'Branded QR' : 'QR Code',
        visible: true,
        blendMode: 'source-over',
      });
    } catch {
      // Ignore
    }
  };

  const handleUploadCustomQrImage = (file: File) => {
    const url = URL.createObjectURL(file);
    onAddSticker({
      id: uid('qr'),
      shape: 'qr',
      x: 0.84,
      y: 0.84,
      size: 0.16,
      color: '#0F172A',
      opacity: 100,
      rotation: 0,
      imageUrl: url,
      label: file.name,
      visible: true,
      blendMode: 'source-over',
    });
  };

  const handleUploadLogo = (file: File) => {
    const url = URL.createObjectURL(file);
    onAddSticker({
      id: uid('logo'),
      shape: 'logo',
      x: 0.5,
      y: 0.88,
      size: 0.22,
      color: '#FFFFFF',
      opacity: 92,
      rotation: 0,
      imageUrl: url,
      label: file.name,
      visible: true,
      blendMode: 'source-over',
    });
  };

  const handleAddTextOverlay = (
    presetText?: string,
    fontFamily = defaultFontFamily,
    extra?: Partial<TextOverlay>
  ) => {
    const content = presetText ?? (newTextInput.trim() || 'Your Title Here');
    onAddText({
      id: uid('txt'),
      text: content,
      x: 0.5,
      y: 0.5,
      fontFamily,
      fontSize: 58,
      color: page.background.color1 === '#0F172A' || page.background.color1 === '#090D16' ? '#FFFFFF' : '#0F172A',
      gradientEnabled: false,
      gradientColor2: '#2563EB',
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 4,
      shadowColor: 'rgba(0,0,0,0.28)',
      shadowOffsetX: 0,
      shadowOffsetY: 2,
      bold: true,
      italic: false,
      underline: false,
      strikethrough: false,
      textTransform: 'none',
      align: 'center',
      letterSpacing: 0,
      lineHeight: 1.25,
      bgColor: '#FFFFFF',
      bgOpacity: 0,
      bgPadding: 14,
      bgRadius: 8,
      rotation: 0,
      opacity: 100,
      visible: true,
      locked: false,
      blendMode: 'source-over',
      ...extra,
    });
  };

  return (
    <aside className="hc-panel flex h-full bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 shrink-0">
      {/* Vertical Icon Rail */}
      <nav className="hc-rail w-14 sm:w-16 flex flex-col items-center py-2 gap-1 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] overflow-y-auto shrink-0">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'bulk') {
                  onOpenBulkStudio();
                } else if (item.id === 'passport') {
                  onOpenPassportStudio();
                } else {
                  onTabChange(item.id);
                }
              }}
              className={`m3-morph-tile relative w-12 sm:w-13 py-2 px-1 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="hc-sidebar-rail"
                  transition={M3_SPRING_FAST_SPATIAL}
                  className="hc-accent-bg absolute inset-0 rounded-2xl"
                />
              )}
              <Icon className="w-4 h-4 shrink-0 relative z-10" />
              <span className="text-[10px] font-medium leading-none truncate max-w-full relative z-10">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active Tool Drawer with smooth transition */}
      <div className="w-[min(calc(100vw-3.5rem),280px)] lg:w-56 xl:w-68 2xl:w-76 h-full overflow-y-auto p-3 sm:p-3.5 xl:p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            {...m3PanelSwap}
            className="space-y-4"
          >
            {activeTab === 'assets' && (
              <AssetsLibraryDrawer
                mediaAssets={mediaAssets}
                folders={assetFolders}
                onCreateFolder={(name) => onCreateAssetFolder?.(name)}
                onDeleteFolder={(fid) => onDeleteAssetFolder?.(fid)}
                onAssignAssetFolder={(aid, fid) => onAssignAssetFolder?.(aid, fid)}
                onUploadMediaFiles={async (files, fid) => {
                  if (onUploadMediaFiles) await onUploadMediaFiles(files, fid);
                }}
                onUploadCustomFont={onUploadCustomFont}
                onDeleteMediaAsset={(id) => onDeleteMediaAsset?.(id)}
                onAddSvgToCanvas={(asset) => onAddSvgToCanvas?.(asset)}
                onApplyBackgroundPreset={(bg) => onUpdateBackground(bg)}
                onAddMediaToCanvas={(asset) => onAddMediaToCanvas?.(asset)}
                onAddAiGeneratedMedia={onAddAiGeneratedMedia}
                t={tr}
              />
            )}

            {activeTab === 'photos' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {tr.tabPhotos}
                  </h2>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {photos.length}/{MAX_PHOTOS}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="hc-accent-bg inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold hover:opacity-90 rounded-lg transition-opacity cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{tr.selectFiles}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => folderRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>{tr.folder}</span>
                  </button>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept="image/*,.tif,.tiff"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length) onFilesSelected(files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={folderRef}
                  type="file"
                  multiple
                  {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length) onFilesSelected(files);
                    e.target.value = '';
                  }}
                />

                {uploadProgress && (
                  <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-300">
                    Processing {uploadProgress.done} / {uploadProgress.total} photos locally...
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onAutoDistributePhotos}
                    disabled={photos.length === 0}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Auto Fill Collage</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLoadSamples}
                    className="px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    + Samples
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Drag onto any cell, paste with Ctrl+V, or click a thumbnail to place into the selected cell. Supports JPG, PNG, WebP, TIFF, AVIF, GIF.
                </p>

                {photos.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                    <ImageIcon className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      No photos uploaded yet
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/herecollage-photo', photo.id);
                        }}
                        className="group relative aspect-square rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-grab active:cursor-grabbing"
                        title={`${photo.name} (${photo.width}×${photo.height} · ${formatBytes(photo.size)})`}
                      >
                        <img
                          src={photo.thumbUrl}
                          alt={photo.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onClick={() => onAssignPhotoToSelectedCell(photo.id)}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemovePhoto(photo.id);
                          }}
                          title="Remove photo"
                          className="absolute top-1 right-1 p-1 rounded bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'templates' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {tr.themes}
                  </h2>
                  <button
                    type="button"
                    onClick={onShuffleLayout}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{tr.shuffleLayout}</span>
                  </button>
                </div>

                {onOpenEventsStudio && (
                  <button
                    type="button"
                    onClick={onOpenEventsStudio}
                    className="hc-neu-card w-full p-3 rounded-xl border border-pink-200 dark:border-pink-800/60 bg-gradient-to-br from-pink-50 to-amber-50 dark:from-pink-950/40 dark:to-amber-950/20 text-left cursor-pointer hover:border-pink-400 transition-all"
                  >
                    <div className="flex items-center gap-2 font-bold text-xs text-pink-700 dark:text-pink-300">
                      <CalendarHeart className="w-4 h-4 shrink-0" />
                      <span>{tr.eventsWeddingTemplates}</span>
                    </div>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                      Premade cards &amp; full custom edits with Nepali/English typography, shaped badges &amp; QR.
                    </p>
                  </button>
                )}

                <div className="space-y-2">
                  {LAYOUT_OPTIONS.filter((l) => l.category === 'Theme' || l.category === 'Artistic').map((opt) => {
                    const active = page.layoutStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectLayout(opt.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {opt.label}
                          </p>
                          <span className="text-[10px] font-mono text-slate-400">{opt.category}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'layouts' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {tr.tabLayouts} ({LAYOUT_OPTIONS.length})
                  </h2>
                  <button
                    type="button"
                    onClick={onShuffleLayout}
                    className="hc-accent-bg inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold hover:opacity-90 rounded-lg transition-opacity cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{tr.shuffleLayout}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['All', 'Auto', 'Theme', 'Artistic'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLayoutFilter(cat)}
                      className={`flex-1 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                        layoutFilter === cat
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {cat === 'All' ? tr.allCategories : cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {LAYOUT_OPTIONS.filter(
                    (opt) => layoutFilter === 'All' || opt.category === layoutFilter
                  ).map((opt) => {
                    const active = page.layoutStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectLayout(opt.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {opt.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{opt.category}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Manual Grid &amp; Cell Controls
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">
                      Columns ({page.columns})
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={page.columns}
                        onChange={(e) => onUpdateGridDimensions(Number(e.target.value), page.rows)}
                        className="studio-slider w-full mt-1"
                      />
                    </label>
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">
                      Rows ({page.rows})
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={page.rows}
                        onChange={(e) => onUpdateGridDimensions(page.columns, Number(e.target.value))}
                        className="studio-slider w-full mt-1"
                      />
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onAddManualCell}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Cell</span>
                    </button>
                    <button
                      type="button"
                      onClick={onResetLayout}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{tr.resetLabel}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'backgrounds' && (
              <div className="space-y-4">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {tr.designBgTitle}
                </h2>

                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['solid', 'Solid'],
                      ['gradient2', '2-Gradient'],
                      ['gradient3', '3-Gradient'],
                      ['pattern', 'Pattern'],
                      ['texture', 'Texture'],
                      ['transparent', 'Transparent'],
                      ['image', 'Custom Img'],
                    ] as const
                  ).map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onUpdateBackground({ type })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                        page.background.type === type
                          ? 'hc-accent-bg'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {page.background.type !== 'transparent' && page.background.type !== 'image' && (
                  <div className="space-y-3 pt-1">
                    <RgbHexColorControl
                      label="Primary HEX / RGB"
                      value={page.background.color1}
                      onChange={(hex) => onUpdateBackground({ color1: hex })}
                    />

                    {(page.background.type === 'gradient2' ||
                      page.background.type === 'gradient3' ||
                      page.background.type === 'pattern') && (
                      <RgbHexColorControl
                        label="Secondary HEX / RGB"
                        value={page.background.color2}
                        onChange={(hex) => onUpdateBackground({ color2: hex })}
                      />
                    )}

                    {page.background.type === 'gradient3' && (
                      <RgbHexColorControl
                        label="Third HEX / RGB"
                        value={page.background.color3}
                        onChange={(hex) => onUpdateBackground({ color3: hex })}
                      />
                    )}

                    {(page.background.type === 'gradient2' || page.background.type === 'gradient3') && (
                      <label className="block text-xs text-slate-600 dark:text-slate-300">
                        Gradient Angle ({page.background.gradientAngle}°)
                        <input
                          type="range"
                          min={0}
                          max={360}
                          value={page.background.gradientAngle}
                          onChange={(e) => onUpdateBackground({ gradientAngle: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    )}

                    {page.background.type === 'pattern' && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['dots', 'grid', 'diagonal', 'checker', 'stripes', 'crosshatch'] as PatternType[]).map(
                          (pt) => (
                            <button
                              key={pt}
                              type="button"
                              onClick={() => onUpdateBackground({ patternType: pt })}
                              className={`px-2 py-1 text-[11px] capitalize rounded border cursor-pointer ${
                                page.background.patternType === pt
                                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                                  : 'border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {pt}
                            </button>
                          )
                        )}
                      </div>
                    )}

                    {page.background.type === 'texture' && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['linen', 'paper', 'grain', 'concrete', 'terrazzo'] as TextureType[]).map(
                          (tt) => (
                            <button
                              key={tt}
                              type="button"
                              onClick={() => onUpdateBackground({ textureType: tt })}
                              className={`px-2 py-1 text-[11px] capitalize rounded border cursor-pointer ${
                                page.background.textureType === tt
                                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                                  : 'border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {tt}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}

                {page.background.type === 'image' && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => bgImgRef.current?.click()}
                      className="hc-accent-bg w-full px-3 py-2 text-xs font-semibold hover:opacity-90 rounded-lg cursor-pointer"
                    >
                      Upload Background Image
                    </button>
                    <input
                      ref={bgImgRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onUpdateBackground({ type: 'image', imageUrl: URL.createObjectURL(file) });
                        }
                        e.target.value = '';
                      }}
                    />
                    <label className="block text-xs text-slate-600 dark:text-slate-300">
                      {tr.bgBlurLabel} ({page.background.imageBlur}px)
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={page.background.imageBlur}
                        onChange={(e) => onUpdateBackground({ imageBlur: Number(e.target.value) })}
                        className="studio-slider w-full mt-1"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        {tr.bgZoomLabel} ({(page.background.imageScale ?? 1).toFixed(2)}×)
                        <input
                          type="range"
                          min={0.5}
                          max={2.5}
                          step={0.05}
                          value={page.background.imageScale ?? 1}
                          onChange={(e) => onUpdateBackground({ imageScale: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        {tr.bgRotateLabel} ({page.background.imageRotation ?? 0}°)
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={page.background.imageRotation ?? 0}
                          onChange={(e) => onUpdateBackground({ imageRotation: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        {tr.bgPanXLabel} ({Math.round((page.background.imageOffsetX ?? 0) * 100)}%)
                        <input
                          type="range"
                          min={-1}
                          max={1}
                          step={0.05}
                          value={page.background.imageOffsetX ?? 0}
                          onChange={(e) => onUpdateBackground({ imageOffsetX: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        {tr.bgPanYLabel} ({Math.round((page.background.imageOffsetY ?? 0) * 100)}%)
                        <input
                          type="range"
                          min={-1}
                          max={1}
                          step={0.05}
                          value={page.background.imageOffsetY ?? 0}
                          onChange={(e) => onUpdateBackground({ imageOffsetY: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    </div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300">
                      {tr.opacityLabel} ({page.background.imageOpacity ?? 100}%)
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={page.background.imageOpacity ?? 100}
                        onChange={(e) => onUpdateBackground({ imageOpacity: Number(e.target.value) })}
                        className="studio-slider w-full mt-1"
                      />
                    </label>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Background Presets
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {BG_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => onUpdateBackground(preset.bg)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left cursor-pointer"
                      >
                        <div
                          className={`h-6 w-full rounded mb-1 border border-slate-200 dark:border-slate-700 ${
                            preset.bg.type === 'transparent' ? 'checkerboard-bg' : ''
                          }`}
                          style={
                            preset.bg.type === 'solid'
                              ? { backgroundColor: preset.bg.color1 }
                              : preset.bg.type === 'gradient2'
                              ? { background: `linear-gradient(${preset.bg.gradientAngle}deg, ${preset.bg.color1}, ${preset.bg.color2})` }
                              : preset.bg.type === 'gradient3'
                              ? { background: `linear-gradient(${preset.bg.gradientAngle}deg, ${preset.bg.color1}, ${preset.bg.color2}, ${preset.bg.color3})` }
                              : undefined
                          }
                        />
                        <span className="block text-[10px] font-medium truncate text-slate-700 dark:text-slate-300">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 pt-2">
                    Ready-Made Poster, Wedding &amp; Biz Backdrops
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PREMADE_BACKGROUND_PRESETS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => onUpdateBackground(bg.background)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left space-y-1 cursor-pointer"
                      >
                        <div
                          className="h-7 w-full rounded border border-slate-200 dark:border-slate-700"
                          style={{ background: bg.previewCss }}
                        />
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium truncate">{bg.title}</span>
                          <span className="text-[9px] text-slate-400">{bg.useCase}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'frames' && (
              <div className="space-y-5">
                {/* All 18 Cell Shapes */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {tr.shapeMaskLabel} (18)
                    </h2>
                    {selectedCell && (
                      <button
                        type="button"
                        onClick={() => onApplyShapeToAll(selectedCell.cellShape)}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Apply All
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CELL_SHAPES.map((sh) => {
                      const active = selectedCell?.cellShape === sh.id;
                      const svgPath = getShapeSvgPath100(sh.id);
                      return (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => {
                            if (selectedCell) {
                              onUpdateCell(selectedCell.id, {
                                cellShape: sh.id,
                                cornerStyle:
                                  sh.id === 'circle'
                                    ? 'circle'
                                    : sh.id === 'rectangle'
                                    ? 'square'
                                    : 'rounded',
                              });
                            } else {
                              onApplyShapeToAll(sh.id);
                            }
                          }}
                          className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-600'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          <svg viewBox="0 0 100 100" className="w-6 h-6 fill-current opacity-85">
                            {svgPath ? (
                              <path d={svgPath} />
                            ) : sh.id === 'circle' ? (
                              <circle cx="50" cy="50" r="45" />
                            ) : sh.id === 'oval' ? (
                              <ellipse cx="50" cy="50" rx="46" ry="34" />
                            ) : sh.id === 'pill' ? (
                              <rect x="6" y="20" width="88" height="60" rx="30" />
                            ) : sh.id === 'rounded' ? (
                              <rect x="8" y="8" width="84" height="84" rx="18" />
                            ) : (
                              <rect x="8" y="8" width="84" height="84" rx="0" />
                            )}
                          </svg>
                          <span className="text-[10px] font-medium truncate max-w-full">
                            {sh.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Write Text Inside Shaped Photo & Crop Shortcut */}
                  {selectedCell && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5 mt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Write on Shaped Photo
                        </span>
                        {onOpenCropModal && selectedCell.photoId && (
                          <button
                            type="button"
                            onClick={onOpenCropModal}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 cursor-pointer"
                          >
                            <Crop className="w-3 h-3" />
                            <span>Crop Ratio</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={selectedCell.shapeText || ''}
                        onChange={(e) => onUpdateCell(selectedCell.id, { shapeText: e.target.value })}
                        placeholder="Write caption on this photo..."
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <div className="grid grid-cols-3 gap-1">
                        {(['top', 'center', 'bottom'] as const).map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => onUpdateCell(selectedCell.id, { shapeTextPos: pos })}
                            className={`py-1 text-[10px] font-semibold capitalize rounded border cursor-pointer ${
                              (selectedCell.shapeTextPos || 'bottom') === pos
                                ? 'hc-accent-bg'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                            }`}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span>Text Color</span>
                        <input
                          type="color"
                          value={normalizeHexColor(selectedCell.shapeTextColor || '#FFFFFF', '#FFFFFF')}
                          onChange={(e) =>
                            onUpdateCell(selectedCell.id, { shapeTextColor: e.target.value })
                          }
                          className="w-7 h-6 rounded border border-slate-200 cursor-pointer"
                        />
                        <span>Size</span>
                        <input
                          type="number"
                          min={10}
                          max={96}
                          value={selectedCell.shapeTextSize ?? 24}
                          onChange={(e) =>
                            onUpdateCell(selectedCell.id, {
                              shapeTextSize: Math.max(10, Math.min(96, Number(e.target.value) || 24)),
                            })
                          }
                          className="w-12 px-1.5 py-0.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Photo Frames */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {tr.borderFrameStyle}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {BORDER_STYLE_PRESETS.map((preset) => {
                      const isCurrent = selectedCell?.frameStyle === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (selectedCell) {
                              onUpdateCell(selectedCell.id, {
                                frameStyle: preset.id,
                                ...(preset.defaultBorderColor
                                  ? { borderColor: preset.defaultBorderColor }
                                  : {}),
                                ...(preset.id !== 'none' &&
                                preset.defaultBorderThickness !== undefined &&
                                selectedCell.borderThickness < preset.defaultBorderThickness
                                  ? { borderThickness: preset.defaultBorderThickness }
                                  : {}),
                              });
                            } else {
                              onApplyFrameToAll(preset.id);
                            }
                          }}
                          className={`p-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                            isCurrent
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded border border-slate-300 dark:border-slate-600 shrink-0"
                            style={{ background: preset.swatchCss }}
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                              {preset.label}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {selectedCell && (selectedCell.frameStyle === 'polaroid' || selectedCell.frameStyle === 'polaroid-tape') && (
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {tr.polaroidCaption}
                      <input
                        type="text"
                        value={selectedCell.caption || ''}
                        onChange={(e) => onUpdateCell(selectedCell.id, { caption: e.target.value })}
                        placeholder="Write caption (English / नेपाली)..."
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                      />
                    </label>
                  )}

                  {selectedCell && (
                    <button
                      type="button"
                      onClick={() => onApplyFrameToAll(selectedCell.frameStyle)}
                      className="hc-accent-soft hc-accent-text w-full py-2 px-3 text-xs font-semibold border rounded-lg hover:opacity-90 cursor-pointer"
                    >
                      Apply Frame to All Photos
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'effects' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {tr.tabEnhance}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedCell) onUpdateCellEffects(selectedCell.id, { ...DEFAULT_EFFECTS });
                      else onApplyEffectsToAll({ ...DEFAULT_EFFECTS });
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {tr.resetLabel}
                  </button>
                </div>

                {/* Photo Enhancer Local & Online */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Photo Enhancer</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!targetPhotoId || isProcessingPhoto}
                      onClick={() => targetPhotoId && onEnhancePhoto(targetPhotoId, 'local')}
                      className="hc-accent-bg py-1.5 px-2 text-[11px] font-semibold hover:opacity-90 disabled:opacity-45 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {isProcessingPhoto ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                      <span>Local Auto</span>
                    </button>
                    <button
                      type="button"
                      disabled={!targetPhotoId || isProcessingPhoto}
                      onClick={() => targetPhotoId && onEnhancePhoto(targetPhotoId, 'online')}
                      className="py-1.5 px-2 text-[11px] font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 disabled:opacity-45 rounded-lg cursor-pointer"
                    >
                      Online AI
                    </button>
                  </div>
                </div>

                {/* Background Remover Local & Online */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <Eraser className="w-3.5 h-3.5 text-blue-600" />
                    <span>Background Remover</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['edge-flood', 'Studio'],
                        ['chroma-key', 'Color Key'],
                        ['subject-contrast', 'Subject'],
                      ] as [LocalBgRemoveMode, string][]
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBgLocalMode(m)}
                        className={`py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                          bgLocalMode === m
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-600'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 text-[10px] text-slate-500">
                      Tolerance ({bgTolerance})
                      <input
                        type="range"
                        min={8}
                        max={95}
                        value={bgTolerance}
                        onChange={(e) => setBgTolerance(Number(e.target.value))}
                        className="studio-slider w-full mt-1"
                      />
                    </label>
                    {bgLocalMode === 'chroma-key' && (
                      <input
                        type="color"
                        value={chromaHex}
                        onChange={(e) => setChromaHex(e.target.value)}
                        title="Pick Color to Remove"
                        className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!targetPhotoId || isProcessingPhoto}
                      onClick={() =>
                        targetPhotoId &&
                        onRemovePhotoBg(targetPhotoId, 'local', bgLocalMode, bgTolerance, chromaHex)
                      }
                      className="py-1.5 px-2 text-[11px] font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:opacity-90 disabled:opacity-45 rounded-lg cursor-pointer"
                    >
                      Remove Local
                    </button>
                    <button
                      type="button"
                      disabled={!targetPhotoId || isProcessingPhoto}
                      onClick={() =>
                        targetPhotoId &&
                        onRemovePhotoBg(targetPhotoId, 'online', bgLocalMode, bgTolerance, chromaHex)
                      }
                      className="py-1.5 px-2 text-[11px] font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 disabled:opacity-45 rounded-lg cursor-pointer"
                    >
                      Remove Online
                    </button>
                  </div>
                </div>

                {/* Style Presets */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Style Presets
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PHOTO_STYLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const merged = { ...activeEffects, ...preset.patch, stylePreset: preset.id };
                          if (selectedCell) onUpdateCellEffects(selectedCell.id, merged);
                          else onApplyEffectsToAll(merged);
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-left cursor-pointer ${
                          activeEffects.stylePreset === preset.id
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fine Sliders */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  {(
                    [
                      ['shadow', 'Drop Shadow', 0, 100],
                      ['glow', 'Outer Glow', 0, 100],
                      ['softEdges', 'Soft Edges', 0, 100],
                      ['brightness', 'Brightness', 50, 150],
                      ['contrast', 'Contrast', 50, 150],
                      ['saturation', 'Saturation', 0, 200],
                      ['vibrance', 'Vibrance', -50, 100],
                      ['clarity', 'Clarity', 0, 100],
                      ['warmth', 'Warmth', -50, 50],
                      ['sharpness', 'Sharpness', 0, 100],
                      ['vignette', 'Vignette', 0, 100],
                      ['vintage', 'Vintage', 0, 100],
                      ['film', 'Film', 0, 100],
                      ['sepia', 'Sepia', 0, 100],
                      ['grayscale', 'Black & White', 0, 100],
                      ['opacity', 'Opacity', 10, 100],
                    ] as [keyof PhotoEffects, string, number, number][]
                  ).map(([key, label, min, max]) => (
                    <label key={key} className="block text-xs text-slate-700 dark:text-slate-300">
                      <div className="flex justify-between mb-1">
                        <span>{label}</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {Number(activeEffects[key] ?? 0)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={Number(activeEffects[key] ?? 0)}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (selectedCell) {
                            onUpdateCellEffects(selectedCell.id, { [key]: val });
                          } else {
                            onApplyEffectsToAll({ ...activeEffects, [key]: val });
                          }
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onApplyEffectsToAll(activeEffects)}
                  className="hc-accent-bg w-full py-2 px-3 text-xs font-semibold hover:opacity-90 rounded-lg transition-opacity cursor-pointer"
                >
                  Apply Effects to All Photos
                </button>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-5">
                {/* 1. AI Prompt Photo Editor */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>{tr.aiPromptEditTitle}</span>
                    </h2>
                  </div>

                  {targetPhoto ? (
                    <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <img
                        src={targetPhoto.thumbUrl}
                        alt={targetPhoto.name}
                        className="w-10 h-10 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                          {targetPhoto.name}
                        </p>
                        <p className="text-[10px] font-mono text-slate-500">
                          {targetPhoto.width}×{targetPhoto.height} px
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-500">
                      Upload or select a photo cell to apply AI prompt edits.
                    </div>
                  )}

                  <textarea
                    rows={3}
                    value={aiEditPrompt}
                    onChange={(e) => setAiEditPrompt(e.target.value)}
                    placeholder={tr.aiPromptPlaceholder}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {AI_EDIT_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setAiEditPrompt(preset.prompt)}
                        className="px-2 py-1 text-[10px] font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={!targetPhotoId || isProcessingPhoto || !aiEditPrompt.trim() || !onPromptEditPhoto}
                    onClick={async () => {
                      if (!targetPhotoId || !aiEditPrompt.trim() || !onPromptEditPhoto) return;
                      await onPromptEditPhoto(targetPhotoId, aiEditPrompt.trim());
                    }}
                    className="hc-accent-bg w-full py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold hover:opacity-90 disabled:opacity-45 rounded-lg cursor-pointer"
                  >
                    {isProcessingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{tr.applyAiEdit}</span>
                  </button>

                  {/* Quick 1-click BG Removal & Enhance */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={!targetPhotoId || isProcessingPhoto}
                      onClick={() =>
                        targetPhotoId &&
                        onRemovePhotoBg(targetPhotoId, defaultAiEngine, bgLocalMode, bgTolerance, chromaHex)
                      }
                      className="py-1.5 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eraser className="w-3 h-3 text-blue-600" />
                      <span>Remove BG</span>
                    </button>
                    <button
                      type="button"
                      disabled={!targetPhotoId || isProcessingPhoto}
                      onClick={() => targetPhotoId && onEnhancePhoto(targetPhotoId, defaultAiEngine)}
                      className="py-1.5 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3 text-blue-600" />
                      <span>Auto Enhance</span>
                    </button>
                  </div>
                </div>

                {/* 2. Create AI Vector Artwork */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {tr.generateAiArt}
                  </h3>
                  <textarea
                    rows={2}
                    value={aiArtPrompt}
                    onChange={(e) => setAiArtPrompt(e.target.value)}
                    placeholder={tr.aiArtPlaceholder}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {AI_ART_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setAiArtPrompt(preset.prompt)}
                        className="px-2 py-1 text-[10px] font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={isProcessingPhoto || !aiArtPrompt.trim() || !onGenerateAiArtwork}
                    onClick={async () => {
                      if (!aiArtPrompt.trim() || !onGenerateAiArtwork) return;
                      await onGenerateAiArtwork(aiArtPrompt.trim());
                      setAiArtPrompt('');
                    }}
                    className="w-full py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 rounded-lg cursor-pointer"
                  >
                    {isProcessingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Palette className="w-3.5 h-3.5 text-blue-600" />}
                    <span>{tr.generateAiArt}</span>
                  </button>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {tr.aiModelInfo}
                  </p>
                </div>

                {aiProgressLabel && (
                  <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-700 dark:text-blue-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{aiProgressLabel}</span>
                  </div>
                )}

                {aiStatusError && (
                  <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300 space-y-1.5">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold">{aiStatusError.msg}</p>
                        {aiStatusError.hint && <p className="text-[10px] opacity-90 mt-0.5">{aiStatusError.hint}</p>}
                      </div>
                    </div>
                    {onRetryLastAi && (
                      <button
                        type="button"
                        onClick={onRetryLastAi}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry AI Request</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'text' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {tr.tabText} &amp; {tr.fontFamilyLabel}
                  </h2>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {allFonts.length}
                  </span>
                </div>

                {/* Text Content, Multilingual Phonetic Typing & Translation */}
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={selectedText ? selectedText.text : newTextInput}
                    onChange={(e) => {
                      const nextVal = applyPhoneticOnChange(e.target.value, phoneticMode);
                      if (selectedText) {
                        onUpdateText(selectedText.id, { text: nextVal });
                      } else {
                        setNewTextInput(nextVal);
                      }
                    }}
                    placeholder={
                      phoneticMode === 'off'
                        ? 'Type text (English, नेपाली, हिन्दी)...'
                        : 'Type phonetically (e.g. mero nepal + space → मेरो नेपाल)...'
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />

                  <MultilingualTextTool
                    value={selectedText ? selectedText.text : newTextInput}
                    onChange={(val) => {
                      if (selectedText) {
                        onUpdateText(selectedText.id, { text: val });
                      } else {
                        setNewTextInput(val);
                      }
                    }}
                    typingMode={phoneticMode}
                    onTypingModeChange={setPhoneticMode}
                    compact
                    t={tr}
                  />

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddTextOverlay()}
                      className="hc-accent-bg flex-1 py-2 px-3 text-xs font-semibold hover:opacity-90 rounded-lg cursor-pointer"
                    >
                      + {tr.addTextBtn}
                    </button>
                    {selectedText && (
                      <button
                        type="button"
                        onClick={() => onDuplicateText(selectedText.id)}
                        title={tr.duplicate}
                        className="px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Curated Typography Presets */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Quick Typography Presets
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      {
                        label: 'Editorial Hero',
                        sample: 'SUMMER JOURNAL',
                        font: 'var(--font-serif), "Playfair Display", Georgia, serif',
                        patch: { fontSize: 72, bold: true, italic: true, letterSpacing: 2, color: '#0F172A', bgOpacity: 0, strokeWidth: 0 },
                      },
                      {
                        label: 'Bold Poster',
                        sample: 'MEMORIES 2026',
                        font: 'var(--font-bebas), "Bebas Neue", sans-serif',
                        patch: { fontSize: 88, bold: false, italic: false, textTransform: 'uppercase' as const, letterSpacing: 4, gradientEnabled: true, color: '#2563EB', gradientColor2: '#7C3AED' },
                      },
                      {
                        label: 'Wedding Script',
                        sample: 'Forever & Always',
                        font: 'var(--font-dancing), "Dancing Script", cursive',
                        patch: { fontSize: 68, bold: true, italic: false, letterSpacing: 0, color: '#831843', bgOpacity: 0 },
                      },
                      {
                        label: 'Clean Tag Pill',
                        sample: 'KATHMANDU · NEPAL',
                        font: 'var(--font-montserrat), Montserrat, sans-serif',
                        patch: { fontSize: 34, bold: true, textTransform: 'uppercase' as const, letterSpacing: 3, color: '#FFFFFF', bgColor: '#0F172A', bgOpacity: 88, bgPadding: 18, bgRadius: 24 },
                      },
                    ].map((pr) => (
                      <button
                        key={pr.label}
                        type="button"
                        onClick={() => {
                          if (selectedText) {
                            onUpdateText(selectedText.id, { fontFamily: pr.font, ...pr.patch });
                          } else {
                            handleAddTextOverlay(pr.sample, pr.font, pr.patch);
                          }
                        }}
                        className="px-2.5 py-2 text-left rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                      >
                        <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                          {pr.label}
                        </p>
                        <p
                          style={{ fontFamily: pr.font }}
                          className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5"
                        >
                          {pr.sample}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Inbuilt Font Library Picker */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Inbuilt Fonts Library
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {(['All', 'Sans', 'Serif', 'Display', 'Script', 'Devanagari', 'Mono', 'Custom'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFontCategory(cat)}
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded border cursor-pointer ${
                          fontCategory === cat
                            ? 'hc-accent-bg'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                    {allFonts
                      .filter((f) => {
                        if (fontCategory === 'All') return true;
                        if (fontCategory === 'Custom') return f.source !== 'builtin';
                        return f.category === fontCategory;
                      })
                      .map((f) => {
                        const isCur = selectedText
                          ? selectedText.fontFamily === f.family
                          : defaultFontFamily === f.family;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setDefaultFontFamily(f.family);
                              if (selectedText) {
                                onUpdateText(selectedText.id, { fontFamily: f.family });
                              }
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-left cursor-pointer ${
                              isCur
                                ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <span
                              style={{ fontFamily: f.family }}
                              className="text-xs font-medium truncate text-slate-900 dark:text-white"
                            >
                              {f.label}
                            </span>
                            <span
                              style={{ fontFamily: f.family }}
                              className="text-sm font-semibold text-slate-500 dark:text-slate-400 shrink-0"
                            >
                              {f.category === 'Devanagari' ? 'अ आ' : 'Aa'}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Custom Fonts Upload & Google Font Loader */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Upload Custom / Load Google Font
                  </p>
                  <button
                    type="button"
                    onClick={() => fontFileRef.current?.click()}
                    className="w-full py-1.5 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-lg cursor-pointer"
                  >
                    Upload .ttf / .otf / .woff2
                  </button>
                  <input
                    ref={fontFileRef}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) await onUploadCustomFont(file);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={googleFontInput}
                      onChange={(e) => setGoogleFontInput(e.target.value)}
                      placeholder="Any Google Font (e.g. Lobster)"
                      className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!googleFontInput.trim()) return;
                        await onAddGoogleFont(googleFontInput.trim());
                        setGoogleFontInput('');
                      }}
                      className="hc-accent-bg px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Nepali &amp; Hindi Unicode Stamps
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {['शुभ विवाह', 'जन्मदिनको शुभकामना', 'मेरो परिवार', 'सुन्दर नेपाल', 'सदा खुसी रहनुहोस्'].map((np) => (
                      <button
                        key={np}
                        type="button"
                        onClick={() => handleAddTextOverlay(np, 'var(--font-nepali), "Noto Sans Devanagari", sans-serif')}
                        className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                      >
                        {np}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Text Full Customizer */}
                {selectedText && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Text Layer Style
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateText(selectedText.id, {
                              visible: selectedText.visible === false ? true : false,
                            })
                          }
                          title={selectedText.visible === false ? tr.showLayer : tr.hideLayer}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {selectedText.visible === false ? (
                            <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateText(selectedText.id, { locked: !selectedText.locked })
                          }
                          title="Lock / Unlock Text"
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {selectedText.locked ? (
                            <Lock className="w-3.5 h-3.5 text-amber-500" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteText(selectedText.id)}
                          className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded cursor-pointer"
                          title="Delete Text"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Formatting & Case Buttons */}
                    <div className="grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateText(selectedText.id, { bold: !selectedText.bold })}
                        className={`py-1.5 text-xs font-bold rounded border cursor-pointer ${
                          selectedText.bold ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateText(selectedText.id, { italic: !selectedText.italic })}
                        className={`py-1.5 text-xs italic rounded border cursor-pointer ${
                          selectedText.italic ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateText(selectedText.id, { underline: !selectedText.underline })}
                        className={`py-1.5 text-xs underline rounded border cursor-pointer ${
                          selectedText.underline ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        U
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateText(selectedText.id, { strikethrough: !selectedText.strikethrough })}
                        className={`py-1.5 text-xs line-through rounded border cursor-pointer ${
                          selectedText.strikethrough ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        S
                      </button>
                    </div>

                    {/* Alignment & Case */}
                    <div className="grid grid-cols-7 gap-1">
                      {(['left', 'center', 'right'] as const).map((al) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => onUpdateText(selectedText.id, { align: al })}
                          className={`py-1 text-[10px] font-semibold uppercase rounded border cursor-pointer ${
                            selectedText.align === al ? 'hc-accent-bg' : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {al[0]}
                        </button>
                      ))}
                      {(
                        [
                          ['none', 'As-is'],
                          ['uppercase', 'AA'],
                          ['lowercase', 'aa'],
                          ['capitalize', 'Aa'],
                        ] as const
                      ).map(([tf, lbl]) => (
                        <button
                          key={tf}
                          type="button"
                          onClick={() => onUpdateText(selectedText.id, { textTransform: tf })}
                          className={`py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                            (selectedText.textTransform || 'none') === tf
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    {/* Size, Letter Spacing, Line Height, Opacity, Rotation */}
                    <label className="block text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between">
                        <span>Font Size</span>
                        <span className="font-mono tabular-nums">{selectedText.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={14}
                        max={240}
                        value={selectedText.fontSize}
                        onChange={(e) => onUpdateText(selectedText.id, { fontSize: Number(e.target.value) })}
                        className="studio-slider w-full mt-1"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Spacing ({selectedText.letterSpacing}px)
                        <input
                          type="range"
                          min={-4}
                          max={24}
                          value={selectedText.letterSpacing}
                          onChange={(e) =>
                            onUpdateText(selectedText.id, { letterSpacing: Number(e.target.value) })
                          }
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Line Height ({selectedText.lineHeight})
                        <input
                          type="range"
                          min={0.85}
                          max={2.4}
                          step={0.05}
                          value={selectedText.lineHeight}
                          onChange={(e) =>
                            onUpdateText(selectedText.id, { lineHeight: Number(e.target.value) })
                          }
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    </div>

                    {/* Curved Text Arc */}
                    <label className="block text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between">
                        <span>Curved Text Arc</span>
                        <span className="font-mono tabular-nums">{selectedText.curveAngle ?? 0}°</span>
                      </div>
                      <input
                        type="range"
                        min={-150}
                        max={150}
                        value={selectedText.curveAngle ?? 0}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, { curveAngle: Number(e.target.value) })
                        }
                        className="studio-slider w-full mt-1"
                      />
                    </label>

                    {/* Fill Color / Gradient + RGB & HEX */}
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          Text Fill, RGB &amp; Gradient
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-[10px] font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedText.gradientEnabled)}
                            onChange={(e) =>
                              onUpdateText(selectedText.id, {
                                gradientEnabled: e.target.checked,
                                gradientColor2: selectedText.gradientColor2 || '#3B82F6',
                              })
                            }
                          />
                          <span>2-Color Gradient</span>
                        </label>
                      </div>
                      <RgbHexColorControl
                        label="Text Color"
                        value={selectedText.color}
                        onChange={(hex) => onUpdateText(selectedText.id, { color: hex })}
                      />
                      {selectedText.gradientEnabled ? (
                        <RgbHexColorControl
                          label="Gradient End"
                          value={selectedText.gradientColor2 || '#3B82F6'}
                          onChange={(hex) => onUpdateText(selectedText.id, { gradientColor2: hex })}
                        />
                      ) : (
                        <RgbHexColorControl
                          label="Outline Color"
                          value={selectedText.strokeColor}
                          onChange={(hex) => onUpdateText(selectedText.id, { strokeColor: hex })}
                        />
                      )}
                      <RgbHexColorControl
                        label="Plate Backdrop"
                        value={selectedText.bgColor || '#FFFFFF'}
                        onChange={(hex) => onUpdateText(selectedText.id, { bgColor: hex })}
                      />
                    </div>

                    {/* Outline & Shadow */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Outline ({selectedText.strokeWidth}px)
                        <input
                          type="range"
                          min={0}
                          max={14}
                          value={selectedText.strokeWidth}
                          onChange={(e) => onUpdateText(selectedText.id, { strokeWidth: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Shadow Blur ({selectedText.shadowBlur}px)
                        <input
                          type="range"
                          min={0}
                          max={32}
                          value={selectedText.shadowBlur}
                          onChange={(e) => onUpdateText(selectedText.id, { shadowBlur: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Shadow X ({selectedText.shadowOffsetX ?? 0}px)
                        <input
                          type="range"
                          min={-20}
                          max={20}
                          value={selectedText.shadowOffsetX ?? 0}
                          onChange={(e) => onUpdateText(selectedText.id, { shadowOffsetX: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Shadow Y ({selectedText.shadowOffsetY ?? 2}px)
                        <input
                          type="range"
                          min={-20}
                          max={20}
                          value={selectedText.shadowOffsetY ?? 2}
                          onChange={(e) => onUpdateText(selectedText.id, { shadowOffsetY: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    </div>

                    {/* Backdrop Controls */}
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-[10px] text-slate-600 dark:text-slate-300">
                        Bg Opacity ({selectedText.bgOpacity ?? 0}%)
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selectedText.bgOpacity ?? 0}
                          onChange={(e) => onUpdateText(selectedText.id, { bgOpacity: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[10px] text-slate-600 dark:text-slate-300">
                        Bg Pad ({selectedText.bgPadding ?? 14}px)
                        <input
                          type="range"
                          min={4}
                          max={44}
                          value={selectedText.bgPadding ?? 14}
                          onChange={(e) => onUpdateText(selectedText.id, { bgPadding: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[10px] text-slate-600 dark:text-slate-300">
                        Radius ({selectedText.bgRadius ?? 8}px)
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={selectedText.bgRadius ?? 8}
                          onChange={(e) => onUpdateText(selectedText.id, { bgRadius: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    </div>

                    {/* Blend Mode, Opacity & Rotation */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Opacity ({selectedText.opacity}%)
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={selectedText.opacity}
                          onChange={(e) => onUpdateText(selectedText.id, { opacity: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Rotation ({selectedText.rotation}°)
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedText.rotation}
                          onChange={(e) => onUpdateText(selectedText.id, { rotation: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    </div>

                    <label className="block text-xs text-slate-600 dark:text-slate-300">
                      {tr.blendModeLabel}
                      <select
                        value={selectedText.blendMode || 'source-over'}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, { blendMode: e.target.value as BlendMode })
                        }
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        {BLEND_MODE_OPTIONS.map((bm) => (
                          <option key={bm.id} value={bm.id}>
                            {bm.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'stickers' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {tr.addShapeBtn} (24)
                    </h2>
                    <span className="text-[10px] text-slate-400">Drag / Click</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs text-slate-600 dark:text-slate-300">{tr.fillColorLabel}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={normalizeHexColor(stickerColor, '#2563EB')}
                        onChange={(e) => setStickerColor(e.target.value)}
                        className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={stickerColor}
                        onChange={(e) => {
                          const v = e.target.value;
                          setStickerColor(
                            /^#?[0-9A-Fa-f]{6}$/.test(v.trim()) ? normalizeHexColor(v) : v
                          );
                        }}
                        className="w-18 px-1.5 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                        placeholder="#HEX"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['heart', 'Heart'],
                        ['star', 'Star'],
                        ['circle', 'Circle'],
                        ['oval', 'Oval'],
                        ['pill', 'Pill'],
                        ['rectangle', 'Box'],
                        ['triangle', 'Triangle'],
                        ['diamond', 'Diamond'],
                        ['pentagon', 'Pentagon'],
                        ['hexagon', 'Hexagon'],
                        ['octagon', 'Octagon'],
                        ['arch', 'Arch'],
                        ['shield', 'Shield'],
                        ['banner', 'Banner'],
                        ['cloud', 'Cloud'],
                        ['badge', 'Seal'],
                        ['burst', 'Burst'],
                        ['spark', 'Spark'],
                        ['crown', 'Crown'],
                        ['pin', 'Pin'],
                        ['bubble', 'Bubble'],
                        ['arrow', 'Arrow'],
                        ['ribbon', 'Ribbon'],
                        ['frame-corner', 'Corner'],
                      ] as [StickerShape, string][]
                    ).map(([shape, label]) => (
                      <button
                        key={shape}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/herecollage-shape', shape);
                        }}
                        onClick={() =>
                          onAddSticker({
                            id: uid('st'),
                            shape,
                            label,
                            x: 0.5,
                            y: 0.5,
                            size: 0.16,
                            widthScale: shape === 'banner' || shape === 'ribbon' || shape === 'pill' ? 1.4 : 1,
                            heightScale: shape === 'banner' || shape === 'ribbon' || shape === 'pill' ? 0.7 : 1,
                            color: normalizeHexColor(stickerColor, '#2563EB'),
                            strokeColor: '#FFFFFF',
                            strokeWidth: 0,
                            shadowBlur: 6,
                            opacity: 95,
                            rotation: 0,
                            text: '',
                            textColor: '#FFFFFF',
                            fontFamily: defaultFontFamily,
                            fontSize: 24,
                            bold: true,
                          })
                        }
                        className="px-2 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-center cursor-pointer truncate"
                      >
                        + {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Vector Shape Text & Style Editor */}
                {selectedSticker &&
                  selectedSticker.shape !== 'qr' &&
                  selectedSticker.shape !== 'logo' && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Edit Selected Shape &amp; Text
                        </span>
                        <span className="text-[10px] capitalize text-blue-600 font-semibold">
                          {selectedSticker.shape}
                        </span>
                      </div>
                      <textarea
                        rows={2}
                        value={selectedSticker.text || ''}
                        onChange={(e) =>
                          onUpdateSticker(selectedSticker.id, { text: e.target.value })
                        }
                        placeholder="Write anything inside this shape..."
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <select
                        value={selectedSticker.fontFamily || defaultFontFamily}
                        onChange={(e) =>
                          onUpdateSticker(selectedSticker.id, { fontFamily: e.target.value })
                        }
                        className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        {allFonts.map((f) => (
                          <option key={f.id} value={f.family}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex items-center justify-between">
                          <span>Text Color</span>
                          <input
                            type="color"
                            value={normalizeHexColor(selectedSticker.textColor || '#FFFFFF', '#FFFFFF')}
                            onChange={(e) =>
                              onUpdateSticker(selectedSticker.id, { textColor: e.target.value })
                            }
                            className="w-6 h-6 rounded border cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between">
                          <span>Gradient 2</span>
                          <input
                            type="color"
                            value={normalizeHexColor(
                              selectedSticker.fillGradient2 || selectedSticker.color,
                              '#1D4ED8'
                            )}
                            onChange={(e) =>
                              onUpdateSticker(selectedSticker.id, { fillGradient2: e.target.value })
                            }
                            className="w-6 h-6 rounded border cursor-pointer"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label>
                          Width ({(selectedSticker.widthScale ?? 1).toFixed(1)}×)
                          <input
                            type="range"
                            min={0.5}
                            max={3}
                            step={0.05}
                            value={selectedSticker.widthScale ?? 1}
                            onChange={(e) =>
                              onUpdateSticker(selectedSticker.id, {
                                widthScale: Number(e.target.value),
                              })
                            }
                            className="studio-slider w-full mt-1"
                          />
                        </label>
                        <label>
                          Height ({(selectedSticker.heightScale ?? 1).toFixed(1)}×)
                          <input
                            type="range"
                            min={0.5}
                            max={3}
                            step={0.05}
                            value={selectedSticker.heightScale ?? 1}
                            onChange={(e) =>
                              onUpdateSticker(selectedSticker.id, {
                                heightScale: Number(e.target.value),
                              })
                            }
                            className="studio-slider w-full mt-1"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                {/* Custom Branded QR Code Generator & Image Upload */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <QrCode className="w-4 h-4 text-blue-600" />
                    <span>{tr.customQrLabel}</span>
                  </div>
                  <input
                    type="text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="URL or text for QR code..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[10px] text-slate-600 dark:text-slate-300 space-y-1">
                      <span>QR Ink HEX</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={normalizeHexColor(qrColor, '#0F172A')}
                          onChange={(e) => setQrColor(e.target.value)}
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={qrColor}
                          onChange={(e) => setQrColor(e.target.value)}
                          className="w-full min-w-0 px-1.5 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </div>
                    </label>
                    <label className="text-[10px] text-slate-600 dark:text-slate-300 space-y-1">
                      <span>QR BG HEX</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={normalizeHexColor(qrBgColor, '#FFFFFF')}
                          onChange={(e) => setQrBgColor(e.target.value)}
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={qrBgColor}
                          onChange={(e) => setQrBgColor(e.target.value)}
                          className="w-full min-w-0 px-1.5 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </div>
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => qrCenterImgRef.current?.click()}
                      className="flex-1 py-1.5 px-2 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer truncate"
                    >
                      {qrCenterImageUrl ? 'Change QR Center Logo' : 'Embed Center Logo / Photo'}
                    </button>
                    {qrCenterImageUrl && (
                      <button
                        type="button"
                        onClick={() => setQrCenterImageUrl('')}
                        className="px-2 py-1.5 text-[10px] font-semibold text-red-600 border border-red-200 rounded-lg cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                    <input
                      ref={qrCenterImgRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setQrCenterImageUrl(URL.createObjectURL(file));
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={handleGenerateQr}
                      className="hc-accent-bg w-full py-1.5 px-3 text-xs font-semibold hover:opacity-90 rounded-lg cursor-pointer"
                    >
                      Insert Custom QR Code
                    </button>
                    <button
                      type="button"
                      onClick={() => qrCustomFileRef.current?.click()}
                      className="w-full py-1.5 px-3 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                    >
                      Upload Existing QR Code Image
                    </button>
                    <input
                      ref={qrCustomFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadCustomQrImage(file);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>

                {/* Optional User Logo / Watermark */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Custom Logo / Watermark
                  </p>
                  <button
                    type="button"
                    onClick={() => logoImgRef.current?.click()}
                    className="w-full py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                  >
                    Upload Logo / Signature
                  </button>
                  <input
                    ref={logoImgRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadLogo(file);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            )}

            {activeTab === 'layers' && (() => {
              const hasHidden =
                page.cells.some((c) => c.visible === false) ||
                page.texts.some((tx) => tx.visible === false) ||
                page.stickers.some((st) => st.visible === false);
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {tr.tabLayers}
                    </h2>
                    <div className="flex items-center gap-2">
                      {hasHidden && (
                        <button
                          type="button"
                          onClick={onShowAllLayers}
                          className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          {tr.showAllLayers}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenBulkStudio}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        <span>{tr.shortBulk}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Text Layers */}
                  {page.texts.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Text Layers ({page.texts.length})
                      </p>
                      {page.texts.map((txt) => {
                        const isHidden = txt.visible === false;
                        const active = selectedText?.id === txt.id;
                        return (
                          <div
                            key={txt.id}
                            onClick={() => onSelectText(txt.id)}
                            className={`p-2 rounded-lg border cursor-pointer text-xs space-y-2 transition-colors ${
                              active
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-700'
                            } ${isHidden ? 'opacity-55' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-[10px] shrink-0">
                                  T
                                </span>
                                {renamingLayerId === txt.id ? (
                                  <input
                                    autoFocus
                                    value={renameDraft}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => setRenameDraft(e.target.value)}
                                    onBlur={() => {
                                      onUpdateText(txt.id, { name: renameDraft.trim() || undefined });
                                      setRenamingLayerId(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        onUpdateText(txt.id, { name: renameDraft.trim() || undefined });
                                        setRenamingLayerId(null);
                                      }
                                    }}
                                    className="w-full px-1.5 py-0.5 text-xs rounded border border-blue-500 bg-white dark:bg-slate-900"
                                  />
                                ) : (
                                  <span
                                    onDoubleClick={(e) => {
                                      e.stopPropagation();
                                      setRenamingLayerId(txt.id);
                                      setRenameDraft(txt.name || txt.text);
                                    }}
                                    className="truncate font-medium"
                                  >
                                    {txt.name || txt.text}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onUpdateText(txt.id, { visible: isHidden ? true : false });
                                  }}
                                  title={isHidden ? tr.showLayer : tr.hideLayer}
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  {isHidden ? <EyeOff className="w-3 h-3 text-amber-500" /> : <Eye className="w-3 h-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onUpdateText(txt.id, { locked: !txt.locked });
                                  }}
                                  title="Lock / Unlock"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  {txt.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onReorderLayer('text', txt.id, 'up');
                                  }}
                                  title="Bring Forward"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onReorderLayer('text', txt.id, 'down');
                                  }}
                                  title="Send Backward"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDuplicateText(txt.id);
                                  }}
                                  title="Duplicate"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteText(txt.id);
                                  }}
                                  title="Delete"
                                  className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {active && (
                              <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-2">
                                  <select
                                    value={txt.blendMode || 'source-over'}
                                    onChange={(e) =>
                                      onUpdateText(txt.id, { blendMode: e.target.value as BlendMode })
                                    }
                                    className="flex-1 px-2 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  >
                                    {BLEND_MODE_OPTIONS.map((bm) => (
                                      <option key={bm.id} value={bm.id}>
                                        Blend: {bm.label}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => onTabChange('text')}
                                    className="px-2 py-1 text-[10px] font-semibold text-blue-600 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded cursor-pointer"
                                  >
                                    Edit Text
                                  </button>
                                </div>
                                <label className="block text-[10px] text-slate-500">
                                  Opacity ({txt.opacity}%)
                                  <input
                                    type="range"
                                    min={10}
                                    max={100}
                                    value={txt.opacity}
                                    onChange={(e) => onUpdateText(txt.id, { opacity: Number(e.target.value) })}
                                    className="studio-slider w-full mt-0.5"
                                  />
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Stickers & QR */}
                  {page.stickers.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Stickers &amp; QR ({page.stickers.length})
                      </p>
                      {page.stickers.map((st) => {
                        const isHidden = st.visible === false;
                        const active = selectedSticker?.id === st.id;
                        return (
                          <div
                            key={st.id}
                            onClick={() => onSelectSticker(st.id)}
                            className={`p-2 rounded-lg border cursor-pointer text-xs space-y-2 transition-colors ${
                              active
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-700'
                            } ${isHidden ? 'opacity-55' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="capitalize font-medium truncate">
                                {st.text ? `${st.shape}: ${st.text}` : st.label || st.shape}
                              </span>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onUpdateSticker(st.id, { visible: isHidden ? true : false });
                                  }}
                                  title={isHidden ? tr.showLayer : tr.hideLayer}
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  {isHidden ? <EyeOff className="w-3 h-3 text-amber-500" /> : <Eye className="w-3 h-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onUpdateSticker(st.id, { locked: !st.locked });
                                  }}
                                  title="Lock / Unlock"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  {st.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onReorderLayer('sticker', st.id, 'up');
                                  }}
                                  title="Bring Forward"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onReorderLayer('sticker', st.id, 'down');
                                  }}
                                  title="Send Backward"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDuplicateSticker(st.id);
                                  }}
                                  title="Duplicate"
                                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteSticker(st.id);
                                  }}
                                  title="Delete"
                                  className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {active && (
                              <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2" onClick={(e) => e.stopPropagation()}>
                                <select
                                  value={st.blendMode || 'source-over'}
                                  onChange={(e) =>
                                    onUpdateSticker(st.id, { blendMode: e.target.value as BlendMode })
                                  }
                                  className="w-full px-2 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  {BLEND_MODE_OPTIONS.map((bm) => (
                                    <option key={bm.id} value={bm.id}>
                                      Blend: {bm.label}
                                    </option>
                                  ))}
                                </select>
                                <label className="block text-[10px] text-slate-500">
                                  Opacity ({st.opacity}%)
                                  <input
                                    type="range"
                                    min={10}
                                    max={100}
                                    value={st.opacity}
                                    onChange={(e) => onUpdateSticker(st.id, { opacity: Number(e.target.value) })}
                                    className="studio-slider w-full mt-0.5"
                                  />
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Photo Cells */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Photo Cells ({page.cells.length})
                    </p>
                    {page.cells.map((c, idx) => {
                      const p = c.photoId ? photos.find((x) => x.id === c.photoId) : null;
                      const active = selectedCell?.id === c.id;
                      const isHidden = c.visible === false;
                      const label = c.name || (p ? p.name : `Cell #${idx + 1}`);
                      return (
                        <div
                          key={c.id}
                          onClick={() => onSelectCell(c.id)}
                          className={`p-2 rounded-lg border cursor-pointer text-xs space-y-2 transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                              : 'border-slate-200 dark:border-slate-700'
                          } ${isHidden ? 'opacity-55' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {p ? (
                                <img
                                  src={p.thumbUrl}
                                  alt={label}
                                  className="w-6 h-6 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                              ) : (
                                <span className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-mono text-[10px] text-slate-400 shrink-0">
                                  #{idx + 1}
                                </span>
                              )}
                              {renamingLayerId === c.id ? (
                                <input
                                  autoFocus
                                  value={renameDraft}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => setRenameDraft(e.target.value)}
                                  onBlur={() => {
                                    onUpdateCell(c.id, { name: renameDraft.trim() || undefined });
                                    setRenamingLayerId(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      onUpdateCell(c.id, { name: renameDraft.trim() || undefined });
                                      setRenamingLayerId(null);
                                    }
                                  }}
                                  className="w-full px-1.5 py-0.5 text-xs rounded border border-blue-500 bg-white dark:bg-slate-900"
                                />
                              ) : (
                                <span
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    setRenamingLayerId(c.id);
                                    setRenameDraft(label);
                                  }}
                                  className="truncate font-medium"
                                >
                                  {label}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRenamingLayerId(c.id);
                                  setRenameDraft(label);
                                }}
                                title="Rename Layer"
                                className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateCell(c.id, { visible: isHidden ? true : false });
                                }}
                                title={isHidden ? tr.showLayer : tr.hideLayer}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {isHidden ? <EyeOff className="w-3 h-3 text-amber-500" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateCell(c.id, { locked: !c.locked });
                                }}
                                title="Lock / Unlock"
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {c.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onReorderLayer('cell', c.id, 'up');
                                }}
                                title="Bring Forward"
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onReorderLayer('cell', c.id, 'down');
                                }}
                                title="Send Backward"
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateCell(c.id);
                                }}
                                title="Duplicate"
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteCell(c.id);
                                }}
                                title="Delete"
                                className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {active && (
                            <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-semibold text-slate-500">
                                  {tr.blendModeLabel}
                                </span>
                                <select
                                  value={c.blendMode || 'source-over'}
                                  onChange={(e) =>
                                    onUpdateCell(c.id, { blendMode: e.target.value as BlendMode })
                                  }
                                  className="flex-1 px-2 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  {BLEND_MODE_OPTIONS.map((bm) => (
                                    <option key={bm.id} value={bm.id}>
                                      {bm.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <label className="block text-[10px] text-slate-500">
                                Opacity ({c.effects.opacity}%)
                                <input
                                  type="range"
                                  min={10}
                                  max={100}
                                  value={c.effects.opacity}
                                  onChange={(e) =>
                                    onUpdateCellEffects(c.id, { opacity: Number(e.target.value) })
                                  }
                                  className="studio-slider w-full mt-0.5"
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </motion.div>
        </AnimatePresence>
      </div>
    </aside>
  );
}
