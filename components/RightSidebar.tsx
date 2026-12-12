'use client';

import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Copy,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Loader2,
  Lock,
  Replace,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  BLEND_MODE_OPTIONS,
  BORDER_STYLE_PRESETS,
  BlendMode,
  BUILTIN_FONTS,
  CANVAS_PRESETS,
  CollageCell,
  CollagePage,
  CornerStyle,
  CustomFontEntry,
  DpiSetting,
  PhotoAsset,
  StickerOverlay,
  UnitType,
} from '@/lib/types';
import { CELL_SHAPES } from '@/lib/shapes';
import { convertFromPixels, formatBytes } from '@/lib/dpi-metadata';
import { LocalBgRemoveMode } from '@/lib/photo-enhancer';
import { getTranslations, TranslationStrings } from '@/lib/i18n';
import { normalizeHexColor } from '@/lib/qr-helper';

interface RightSidebarProps {
  page: CollagePage;
  selectedCell: CollageCell | null;
  selectedPhoto: PhotoAsset | null;
  selectedSticker: StickerOverlay | null;
  onUpdateCanvas: (
    width: number,
    height: number,
    unit: UnitType,
    dpi: DpiSetting,
    presetId?: string
  ) => void;
  onUpdatePageSpacing: (gap: number, padding: number) => void;
  onUpdateCell: (cellId: string, patch: Partial<CollageCell>) => void;
  onDuplicateCell: (cellId: string) => void;
  onDeleteCell: (cellId: string) => void;
  onReplaceCellPhoto: (cellId: string, file: File) => void;
  onApplyCellStyleToAll: (cell: CollageCell) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerOverlay>) => void;
  onDuplicateSticker?: (id: string) => void;
  onReorderSticker?: (id: string, dir: 'up' | 'down') => void;
  onDeleteSticker: (id: string) => void;
  allFonts?: CustomFontEntry[];
  onRemovePhotoBg: (
    photoId: string,
    engine: 'local' | 'online',
    localMode: LocalBgRemoveMode,
    tolerance: number,
    chromaHex: string
  ) => Promise<void>;
  onEnhancePhoto: (photoId: string, engine: 'local' | 'online') => Promise<void>;
  isProcessingPhoto: boolean;
  onOpenExport: () => void;
  onOpenCropModal?: () => void;
  defaultAiEngine?: 'local' | 'online';
  onPromptEditPhoto?: (photoId: string, prompt: string) => Promise<void>;
  onOpenAiEditor?: () => void;
  t?: TranslationStrings;
}

export default function RightSidebar({
  page,
  selectedCell,
  selectedPhoto,
  selectedSticker,
  onUpdateCanvas,
  onUpdatePageSpacing,
  onUpdateCell,
  onDuplicateCell,
  onDeleteCell,
  onReplaceCellPhoto,
  onApplyCellStyleToAll,
  onUpdateSticker,
  onDuplicateSticker,
  onReorderSticker,
  onDeleteSticker,
  allFonts,
  onRemovePhotoBg,
  onEnhancePhoto,
  isProcessingPhoto,
  onOpenExport,
  onOpenCropModal,
  defaultAiEngine = 'local',
  onPromptEditPhoto,
  onOpenAiEditor,
  t,
}: RightSidebarProps) {
  const tr = t || getTranslations('en');
  const fontsList = allFonts && allFonts.length > 0 ? allFonts : BUILTIN_FONTS;
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [quickPrompt, setQuickPrompt] = useState('');
  const { canvas } = page;

  const handleUnitChange = (newUnit: UnitType) => {
    const w = convertFromPixels(canvas.pixelWidth, newUnit, canvas.dpi);
    const h = convertFromPixels(canvas.pixelHeight, newUnit, canvas.dpi);
    onUpdateCanvas(w, h, newUnit, canvas.dpi, 'custom');
  };

  const handleDpiChange = (newDpi: DpiSetting) => {
    onUpdateCanvas(canvas.width, canvas.height, canvas.unit, newDpi, canvas.presetId);
  };

  return (
    <aside className="hc-panel w-[min(88vw,310px)] lg:w-60 xl:w-72 2xl:w-80 h-full overflow-y-auto border-l p-3 sm:p-3.5 xl:p-4 space-y-5 shrink-0">
      {/* 1. Canvas Size & DPI */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {tr.canvasSettings}
          </h3>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {canvas.pixelWidth} × {canvas.pixelHeight} px
          </span>
        </div>

        <label className="block text-xs text-slate-600 dark:text-slate-300">
          Print &amp; Social Presets
          <select
            value={canvas.presetId}
            onChange={(e) => {
              const p = CANVAS_PRESETS.find((x) => x.id === e.target.value);
              if (p) {
                onUpdateCanvas(p.width, p.height, p.unit, p.dpi, p.id);
              }
            }}
            className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="custom">Custom Dimensions</option>
            {(['Print', 'Social', 'Standard', 'Banner'] as const).map((cat) => (
              <optgroup key={cat} label={`${cat} Sizes`}>
                {CANVAS_PRESETS.filter((p) => p.category === cat).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-600 dark:text-slate-300">
            Width ({canvas.unit})
            <input
              type="number"
              min={1}
              step={canvas.unit === 'px' ? 10 : 0.1}
              value={canvas.width}
              onChange={(e) => {
                const val = Math.max(0.1, Number(e.target.value) || 1);
                onUpdateCanvas(val, canvas.height, canvas.unit, canvas.dpi, 'custom');
              }}
              className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-300">
            Height ({canvas.unit})
            <input
              type="number"
              min={1}
              step={canvas.unit === 'px' ? 10 : 0.1}
              value={canvas.height}
              onChange={(e) => {
                const val = Math.max(0.1, Number(e.target.value) || 1);
                onUpdateCanvas(canvas.width, val, canvas.unit, canvas.dpi, 'custom');
              }}
              className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs text-slate-600 dark:text-slate-300">
            Unit
            <select
              value={canvas.unit}
              onChange={(e) => handleUnitChange(e.target.value as UnitType)}
              className="mt-1 w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="px">px</option>
              <option value="in">in</option>
              <option value="ft">ft</option>
              <option value="cm">cm</option>
              <option value="mm">mm</option>
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-300">
            DPI
            <select
              value={canvas.dpi}
              onChange={(e) => handleDpiChange(Number(e.target.value) as DpiSetting)}
              className="mt-1 w-full px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {[72, 150, 200, 300, 600].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() =>
                onUpdateCanvas(canvas.height, canvas.width, canvas.unit, canvas.dpi, 'custom')
              }
              title="Swap Portrait / Landscape"
              className="m3-morph-btn w-full py-1.5 px-2 text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>
          </div>
        </div>
      </section>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* 2. Spacing & Margins */}
      <section className="space-y-3">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {tr.spacingPadding}
        </h3>
        <label className="block text-xs text-slate-700 dark:text-slate-300">
          <div className="flex justify-between mb-1">
            <span>{tr.photoGap}</span>
            <span className="font-mono text-slate-500 tabular-nums">{page.gap}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            value={page.gap}
            onChange={(e) => onUpdatePageSpacing(Number(e.target.value), page.padding)}
            className="studio-slider w-full"
          />
        </label>

        <label className="block text-xs text-slate-700 dark:text-slate-300">
          <div className="flex justify-between mb-1">
            <span>{tr.outerPadding}</span>
            <span className="font-mono text-slate-500 tabular-nums">{page.padding}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={120}
            value={page.padding}
            onChange={(e) => onUpdatePageSpacing(page.gap, Number(e.target.value))}
            className="studio-slider w-full"
          />
        </label>
      </section>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Full Manual Asset, SVG, Shape & QR Inspector */}
      {selectedSticker ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-1.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {selectedSticker.label || selectedSticker.shape}
            </h3>
            <div className="flex items-center gap-0.5 shrink-0">
              {onReorderSticker && (
                <>
                  <button
                    type="button"
                    onClick={() => onReorderSticker(selectedSticker.id, 'up')}
                    title={tr.bringForward}
                    className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderSticker(selectedSticker.id, 'down')}
                    title={tr.sendBackward}
                    className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              {onDuplicateSticker && (
                <button
                  type="button"
                  onClick={() => onDuplicateSticker(selectedSticker.id)}
                  title={tr.duplicate}
                  className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onUpdateSticker(selectedSticker.id, {
                    visible: selectedSticker.visible === false ? true : false,
                  })
                }
                title={selectedSticker.visible === false ? tr.showLayer : tr.hideLayer}
                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
              >
                {selectedSticker.visible === false ? (
                  <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSticker(selectedSticker.id, { locked: !selectedSticker.locked })
                }
                title={selectedSticker.locked ? tr.unlockLabel : tr.lockLabel}
                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
              >
                {selectedSticker.locked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onDeleteSticker(selectedSticker.id)}
                title={tr.deleteBtn}
                className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Flip & Quick Reset Row */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateSticker(selectedSticker.id, { flipX: !selectedSticker.flipX })}
              className={`m3-morph-btn py-1.5 px-2 text-[11px] font-semibold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                selectedSticker.flipX
                  ? 'hc-accent-bg'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <FlipHorizontal className="w-3 h-3" />
              <span>{tr.flipHorizontal}</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSticker(selectedSticker.id, { flipY: !selectedSticker.flipY })}
              className={`m3-morph-btn py-1.5 px-2 text-[11px] font-semibold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                selectedSticker.flipY
                  ? 'hc-accent-bg'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <FlipVertical className="w-3 h-3" />
              <span>{tr.flipVertical}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSticker(selectedSticker.id, {
                  rotation: 0,
                  flipX: false,
                  flipY: false,
                  widthScale: 1,
                  heightScale: 1,
                  opacity: 100,
                })
              }
              className="m3-morph-btn py-1.5 px-2 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{tr.resetLabel}</span>
            </button>
          </div>

          {/* Exact Position X & Y */}
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.positionXLabel} ({Math.round(selectedSticker.x * 100)}%)
              <input
                type="range"
                min={0.02}
                max={0.98}
                step={0.01}
                value={selectedSticker.x}
                onChange={(e) => onUpdateSticker(selectedSticker.id, { x: Number(e.target.value) })}
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.positionYLabel} ({Math.round(selectedSticker.y * 100)}%)
              <input
                type="range"
                min={0.02}
                max={0.98}
                step={0.01}
                value={selectedSticker.y}
                onChange={(e) => onUpdateSticker(selectedSticker.id, { y: Number(e.target.value) })}
                className="studio-slider w-full mt-1"
              />
            </label>
          </div>

          <label className="block text-xs text-slate-700 dark:text-slate-300">
            {tr.sizeLabel} ({Math.round(selectedSticker.size * 100)}%)
            <input
              type="range"
              min={0.05}
              max={0.85}
              step={0.01}
              value={selectedSticker.size}
              onChange={(e) => onUpdateSticker(selectedSticker.id, { size: Number(e.target.value) })}
              className="studio-slider w-full mt-1"
            />
          </label>

          {/* Width & Height Independent Scaling for ALL Assets & Shapes */}
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.widthScaleLabel} ({(selectedSticker.widthScale ?? 1).toFixed(2)}×)
              <input
                type="range"
                min={0.4}
                max={3.5}
                step={0.05}
                value={selectedSticker.widthScale ?? 1}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { widthScale: Number(e.target.value) })
                }
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.heightScaleLabel} ({(selectedSticker.heightScale ?? 1).toFixed(2)}×)
              <input
                type="range"
                min={0.4}
                max={3.5}
                step={0.05}
                value={selectedSticker.heightScale ?? 1}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { heightScale: Number(e.target.value) })
                }
                className="studio-slider w-full mt-1"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.rotationLabel} ({selectedSticker.rotation}°)
              <input
                type="range"
                min={-180}
                max={180}
                value={selectedSticker.rotation}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { rotation: Number(e.target.value) })
                }
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.opacityLabel} ({selectedSticker.opacity}%)
              <input
                type="range"
                min={5}
                max={100}
                value={selectedSticker.opacity}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { opacity: Number(e.target.value) })
                }
                className="studio-slider w-full mt-1"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.cornerRadiusLabel} ({selectedSticker.cornerRadius || 0}px)
              <input
                type="range"
                min={0}
                max={80}
                value={selectedSticker.cornerRadius || 0}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { cornerRadius: Number(e.target.value) })
                }
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.blendModeLabel}
              <select
                value={selectedSticker.blendMode || 'source-over'}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { blendMode: e.target.value as BlendMode })
                }
                className="mt-1 w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {BLEND_MODE_OPTIONS.map((bm) => (
                  <option key={bm.id} value={bm.id}>
                    {bm.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Colors / Tint / Border / Shadow */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            {selectedSticker.shape === 'qr' || selectedSticker.shape === 'logo' ? (
              <div className="space-y-2">
                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span>{tr.recolorTintLabel}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedSticker.tintEnabled)}
                    onChange={(e) =>
                      onUpdateSticker(selectedSticker.id, {
                        tintEnabled: e.target.checked,
                        tintColor: selectedSticker.tintColor || selectedSticker.color || '#2563EB',
                      })
                    }
                    className="rounded border-slate-300 accent-blue-600"
                  />
                </label>
                {selectedSticker.tintEnabled && (
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <span>{tr.tintColorLabel}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={normalizeHexColor(selectedSticker.tintColor || '#2563EB', '#2563EB')}
                        onChange={(e) =>
                          onUpdateSticker(selectedSticker.id, { tintColor: e.target.value })
                        }
                        className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={selectedSticker.tintColor || '#2563EB'}
                        onChange={(e) =>
                          onUpdateSticker(selectedSticker.id, {
                            tintColor: /^#?[0-9A-Fa-f]{6}$/.test(e.target.value.trim())
                              ? normalizeHexColor(e.target.value)
                              : e.target.value,
                          })
                        }
                        className="w-20 px-1.5 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <span>{tr.fillColorLabel}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={normalizeHexColor(selectedSticker.color, '#2563EB')}
                      onChange={(e) => onUpdateSticker(selectedSticker.id, { color: e.target.value })}
                      className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={selectedSticker.color}
                      onChange={(e) => {
                        const v = e.target.value;
                        onUpdateSticker(selectedSticker.id, {
                          color: /^#?[0-9A-Fa-f]{6}$/.test(v.trim()) ? normalizeHexColor(v) : v,
                        });
                      }}
                      className="w-20 px-1.5 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <span>{tr.gradient2Label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={normalizeHexColor(
                        selectedSticker.fillGradient2 || selectedSticker.color,
                        '#EC4899'
                      )}
                      onChange={(e) =>
                        onUpdateSticker(selectedSticker.id, { fillGradient2: e.target.value })
                      }
                      className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                    {selectedSticker.fillGradient2 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSticker(selectedSticker.id, { fillGradient2: undefined })
                        }
                        className="text-[10px] px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500 cursor-pointer"
                      >
                        Off
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Border Outline Thickness + Color */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span>{tr.borderColorLabel}</span>
                <input
                  type="color"
                  value={normalizeHexColor(selectedSticker.strokeColor || '#FFFFFF', '#FFFFFF')}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, {
                      strokeColor: e.target.value,
                      strokeWidth: selectedSticker.strokeWidth || 3,
                    })
                  }
                  className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                {tr.borderThickness} ({selectedSticker.strokeWidth || 0}px)
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={selectedSticker.strokeWidth || 0}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, {
                      strokeWidth: Number(e.target.value),
                      strokeColor: selectedSticker.strokeColor || '#FFFFFF',
                    })
                  }
                  className="studio-slider w-full mt-1"
                />
              </label>
            </div>

            {/* Shadow Blur & Color */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span>{tr.shadowColorLabel}</span>
                <input
                  type="color"
                  value={normalizeHexColor(selectedSticker.shadowColor || '#0F172A', '#0F172A')}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { shadowColor: e.target.value })
                  }
                  className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                {tr.shadowBlurLabel} ({selectedSticker.shadowBlur || 0}px)
                <input
                  type="range"
                  min={0}
                  max={48}
                  value={selectedSticker.shadowBlur || 0}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { shadowBlur: Number(e.target.value) })
                  }
                  className="studio-slider w-full mt-1"
                />
              </label>
            </div>

            {/* Text Written Inside / Over Any Shape or Asset */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="block text-xs text-slate-700 dark:text-slate-300">
                {tr.textOnElementLabel}
                <textarea
                  rows={2}
                  value={selectedSticker.text || ''}
                  onChange={(e) => onUpdateSticker(selectedSticker.id, { text: e.target.value })}
                  placeholder="Write text on this item..."
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>

              <select
                value={selectedSticker.fontFamily || fontsList[0]?.family || 'sans-serif'}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, { fontFamily: e.target.value })
                }
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {fontsList.map((f) => (
                  <option key={f.id} value={f.family}>
                    {f.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={normalizeHexColor(selectedSticker.textColor || '#FFFFFF', '#FFFFFF')}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { textColor: e.target.value })
                  }
                  className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                />
                <input
                  type="number"
                  min={8}
                  max={140}
                  value={selectedSticker.fontSize ?? 24}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, {
                      fontSize: Math.max(8, Math.min(140, Number(e.target.value) || 24)),
                    })
                  }
                  className="w-14 px-1.5 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.id, { bold: selectedSticker.bold === false })
                  }
                  className={`px-2 py-1 text-xs font-bold rounded border cursor-pointer ${
                    selectedSticker.bold !== false
                      ? 'hc-accent-bg'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.id, { italic: !selectedSticker.italic })
                  }
                  className={`px-2 py-1 text-xs italic rounded border cursor-pointer ${
                    selectedSticker.italic
                      ? 'hc-accent-bg'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.id, { underline: !selectedSticker.underline })
                  }
                  className={`px-2 py-1 text-xs underline rounded border cursor-pointer ${
                    selectedSticker.underline
                      ? 'hc-accent-bg'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  U
                </button>
                <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded overflow-hidden ml-auto">
                  {(['left', 'center', 'right'] as const).map((al) => {
                    const Icon = al === 'left' ? AlignLeft : al === 'center' ? AlignCenter : AlignRight;
                    return (
                      <button
                        key={al}
                        type="button"
                        onClick={() => onUpdateSticker(selectedSticker.id, { align: al })}
                        className={`p-1 cursor-pointer ${
                          (selectedSticker.align || 'center') === al ? 'hc-accent-bg' : ''
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* 3. Selected Photo & Cell Controls */
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {selectedCell ? tr.selectedPhotoCell : tr.selectPhotoCell}
            </h3>
            {selectedCell && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCell(selectedCell.id, {
                      visible: selectedCell.visible === false ? true : false,
                    })
                  }
                  title={selectedCell.visible === false ? tr.showLayer : tr.hideLayer}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer"
                >
                  {selectedCell.visible === false ? (
                    <EyeOff className="w-3 h-3 text-amber-600" />
                  ) : (
                    <Eye className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCell(selectedCell.id, { locked: !selectedCell.locked })}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer"
                >
                  {selectedCell.locked ? (
                    <Lock className="w-3 h-3 text-amber-600" />
                  ) : (
                    <Unlock className="w-3 h-3" />
                  )}
                  <span>{selectedCell.locked ? 'Locked' : 'Lock'}</span>
                </button>
              </div>
            )}
          </div>

          {selectedCell ? (
            <div className="space-y-3">
              {selectedPhoto && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] space-y-2.5">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {selectedPhoto.name}
                    </p>
                    <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {selectedPhoto.width} × {selectedPhoto.height} px · {formatBytes(selectedPhoto.size)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={() =>
                        onRemovePhotoBg(selectedPhoto.id, defaultAiEngine, 'edge-flood', 32, '#00FF00')
                      }
                      className="m3-morph-btn inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[10px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:opacity-90 cursor-pointer"
                    >
                      {isProcessingPhoto ? <Loader2 className="w-3 h-3 animate-spin" /> : <Eraser className="w-3 h-3 hc-accent-text" />}
                      <span>{tr.passportRemoveBg}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={() => onEnhancePhoto(selectedPhoto.id, defaultAiEngine)}
                      className="m3-morph-btn inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[10px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:opacity-90 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 hc-accent-text" />
                      <span>{tr.passportEnhance}</span>
                    </button>
                  </div>

                  {onPromptEditPhoto && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                          {tr.tabAiEdit}
                        </span>
                        {onOpenAiEditor && (
                          <button
                            type="button"
                            onClick={onOpenAiEditor}
                            className="text-[10px] font-semibold hc-accent-text hover:underline cursor-pointer"
                          >
                            {tr.open}
                          </button>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={quickPrompt}
                          onChange={(e) => setQuickPrompt(e.target.value)}
                          placeholder={tr.aiPromptPlaceholder}
                          className="flex-1 min-w-0 px-2 py-1 text-[10px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          disabled={isProcessingPhoto || !quickPrompt.trim()}
                          onClick={async () => {
                            if (!quickPrompt.trim()) return;
                            await onPromptEditPhoto(selectedPhoto.id, quickPrompt.trim());
                            setQuickPrompt('');
                          }}
                          className="m3-morph-btn hc-accent-bg px-2.5 py-1 text-[10px] font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer shrink-0"
                        >
                          AI
                        </button>
                      </div>
                    </div>
                  )}
                  {onOpenCropModal && (
                    <button
                      type="button"
                      onClick={onOpenCropModal}
                      className="m3-morph-btn hc-accent-soft hc-accent-text w-full py-1.5 px-2.5 text-[11px] font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>{tr.cropModalTitle}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Quick Shape Mask Selector */}
              <label className="block text-xs text-slate-600 dark:text-slate-300">
                {tr.shapeMaskLabel}
                <select
                  value={selectedCell.cellShape || 'rounded'}
                  onChange={(e) => {
                    const sh = e.target.value as CollageCell['cellShape'];
                    onUpdateCell(selectedCell.id, {
                      cellShape: sh,
                      cornerStyle:
                        sh === 'circle' ? 'circle' : sh === 'rectangle' ? 'square' : 'rounded',
                    });
                  }}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {CELL_SHAPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              {/* Layer Blend Mode */}
              <label className="block text-xs text-slate-600 dark:text-slate-300">
                {tr.blendModeLabel}
                <select
                  value={selectedCell.blendMode || 'source-over'}
                  onChange={(e) =>
                    onUpdateCell(selectedCell.id, { blendMode: e.target.value as BlendMode })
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

              {/* Fit vs Fill */}
              <div className="grid grid-cols-2 gap-1.5">
                {(['fill', 'fit'] as const).map((fm) => (
                  <button
                    key={fm}
                    type="button"
                    onClick={() => onUpdateCell(selectedCell.id, { fitMode: fm })}
                    className={`m3-morph-btn py-1.5 text-xs font-semibold capitalize border cursor-pointer ${
                      selectedCell.fitMode === fm
                        ? 'hc-accent-bg'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {fm} Mode
                  </button>
                ))}
              </div>

              {/* Zoom & Reposition */}
              <label className="block text-xs text-slate-700 dark:text-slate-300">
                <div className="flex justify-between mb-1">
                  <span>{tr.zoomLabel}</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {selectedCell.zoom.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={0.05}
                  value={selectedCell.zoom}
                  onChange={(e) => onUpdateCell(selectedCell.id, { zoom: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-600 dark:text-slate-400">
                  {tr.panLabel} X ({Math.round(selectedCell.panX * 100)}%)
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={selectedCell.panX}
                    onChange={(e) => onUpdateCell(selectedCell.id, { panX: Number(e.target.value) })}
                    className="studio-slider w-full mt-1"
                  />
                </label>
                <label className="text-[11px] text-slate-600 dark:text-slate-400">
                  {tr.panLabel} Y ({Math.round(selectedCell.panY * 100)}%)
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={selectedCell.panY}
                    onChange={(e) => onUpdateCell(selectedCell.id, { panY: Number(e.target.value) })}
                    className="studio-slider w-full mt-1"
                  />
                </label>
              </div>

              {/* Transform Actions */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCell(selectedCell.id, { rotation: selectedCell.rotation - 90 })
                  }
                  title="Rotate Left 90°"
                  className="m3-morph-btn py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCell(selectedCell.id, { rotation: selectedCell.rotation + 90 })
                  }
                  title="Rotate Right 90°"
                  className="m3-morph-btn py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCell(selectedCell.id, { flipX: !selectedCell.flipX })}
                  title="Flip Horizontal"
                  className={`m3-morph-btn py-1.5 border flex items-center justify-center cursor-pointer ${
                    selectedCell.flipX
                      ? 'hc-accent-soft hc-accent-text'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCell(selectedCell.id, { flipY: !selectedCell.flipY })}
                  title="Flip Vertical"
                  className={`m3-morph-btn py-1.5 border flex items-center justify-center cursor-pointer ${
                    selectedCell.flipY
                      ? 'hc-accent-soft hc-accent-text'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                </button>
              </div>

              <label className="block text-xs text-slate-700 dark:text-slate-300">
                <div className="flex justify-between mb-1">
                  <span>{tr.rotationLabel}</span>
                  <span className="font-mono text-slate-500 tabular-nums">{selectedCell.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selectedCell.rotation}
                  onChange={(e) => onUpdateCell(selectedCell.id, { rotation: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>

              {/* Corners */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {tr.cornerRadiusLabel}
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {(['rounded', 'square', 'circle', 'custom'] as CornerStyle[]).map((cs) => (
                    <button
                      key={cs}
                      type="button"
                      onClick={() =>
                        onUpdateCell(selectedCell.id, {
                          cornerStyle: cs,
                          cellShape: cs === 'circle' ? 'circle' : cs === 'square' ? 'rectangle' : 'rounded',
                        })
                      }
                      className={`py-1 text-[11px] capitalize rounded border cursor-pointer ${
                        selectedCell.cornerStyle === cs
                          ? 'hc-accent-bg'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {cs}
                    </button>
                  ))}
                </div>

                {selectedCell.cornerStyle === 'rounded' && (
                  <label className="block text-xs text-slate-600 dark:text-slate-300">
                    Radius ({selectedCell.cornerRadius}px)
                    <input
                      type="range"
                      min={0}
                      max={120}
                      value={selectedCell.cornerRadius}
                      onChange={(e) =>
                        onUpdateCell(selectedCell.id, { cornerRadius: Number(e.target.value) })
                      }
                      className="studio-slider w-full mt-1"
                    />
                  </label>
                )}

                {selectedCell.cornerStyle === 'custom' && (
                  <div className="grid grid-cols-2 gap-2">
                    {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
                      <label key={corner} className="text-[11px] text-slate-600 dark:text-slate-400">
                        {corner.toUpperCase()} ({selectedCell.individualCorners[corner]}px)
                        <input
                          type="range"
                          min={0}
                          max={120}
                          value={selectedCell.individualCorners[corner]}
                          onChange={(e) =>
                            onUpdateCell(selectedCell.id, {
                              individualCorners: {
                                ...selectedCell.individualCorners,
                                [corner]: Number(e.target.value),
                              },
                            })
                          }
                          className="studio-slider w-full mt-1"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Individual Margin & Border */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex justify-between mb-1">
                    <span>Individual Margin</span>
                    <span className="font-mono text-slate-500 tabular-nums">{selectedCell.margin}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={selectedCell.margin}
                    onChange={(e) => onUpdateCell(selectedCell.id, { margin: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>

                {/* Decorative Border & Frame Style Presets */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {tr.borderFrameStyle}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 capitalize">
                      {selectedCell.frameStyle.replace('-', ' ')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BORDER_STYLE_PRESETS.map((preset) => {
                      const active = selectedCell.frameStyle === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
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
                            })
                          }
                          className={`m3-morph-tile p-1.5 border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'hc-accent-soft border font-semibold'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-600 shrink-0 shadow-2xs"
                            style={{ background: preset.swatchCss }}
                          />
                          <span className="text-[10px] truncate">{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {(selectedCell.frameStyle === 'polaroid' ||
                    selectedCell.frameStyle === 'polaroid-tape') && (
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {tr.polaroidCaption}
                      <input
                        type="text"
                        value={selectedCell.caption || ''}
                        onChange={(e) =>
                          onUpdateCell(selectedCell.id, { caption: e.target.value })
                        }
                        placeholder="Write caption (English / नेपाली)..."
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </label>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex-1 text-xs text-slate-700 dark:text-slate-300">
                      {tr.borderThickness} ({selectedCell.borderThickness}px)
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={selectedCell.borderThickness}
                        onChange={(e) =>
                          onUpdateCell(selectedCell.id, { borderThickness: Number(e.target.value) })
                        }
                        className="studio-slider w-full mt-1"
                      />
                    </label>
                    <div className="flex items-center gap-1 shrink-0 pt-3">
                      <input
                        type="color"
                        value={normalizeHexColor(selectedCell.borderColor, '#FFFFFF')}
                        onChange={(e) => onUpdateCell(selectedCell.id, { borderColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        title={tr.customBorderColors}
                      />
                      <input
                        type="text"
                        value={selectedCell.borderColor}
                        onChange={(e) => {
                          const v = e.target.value;
                          onUpdateCell(selectedCell.id, {
                            borderColor: /^#?[0-9A-Fa-f]{6}$/.test(v.trim())
                              ? normalizeHexColor(v)
                              : v,
                          });
                        }}
                        className="w-16 px-1.5 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                      />
                    </div>
                  </div>

                  {/* Quick Custom Border Color Swatches */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      '#FFFFFF',
                      '#0F172A',
                      '#D97706',
                      '#F59E0B',
                      '#F43F5E',
                      '#2563EB',
                      '#10B981',
                      '#DDD6FE',
                    ].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          onUpdateCell(selectedCell.id, {
                            borderColor: hex,
                            borderThickness:
                              selectedCell.borderThickness === 0 ? 6 : selectedCell.borderThickness,
                          })
                        }
                        className={`w-5 h-5 rounded border cursor-pointer transition-transform hover:scale-110 ${
                          selectedCell.borderColor.toUpperCase() === hex
                            ? 'ring-2 ring-blue-600 border-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        style={{ backgroundColor: hex }}
                        title={`${tr.borderColorLabel} ${hex}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Write Caption Inside Shaped Photo */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {tr.textOnElementLabel}
                  </span>
                  <input
                    type="text"
                    value={selectedCell.shapeText || ''}
                    onChange={(e) => onUpdateCell(selectedCell.id, { shapeText: e.target.value })}
                    placeholder="Write caption on this photo..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Cell Operations */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => replaceInputRef.current?.click()}
                  className="m3-morph-btn inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Replace className="w-3 h-3" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateCell(selectedCell.id)}
                  className="m3-morph-btn inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{tr.duplicate}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCell(selectedCell.id)}
                  className="m3-morph-btn inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{tr.deleteBtn}</span>
                </button>
              </div>
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/*,.tif,.tiff"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && selectedCell) onReplaceCellPhoto(selectedCell.id, file);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => onApplyCellStyleToAll(selectedCell)}
                className="m3-morph-btn hc-accent-soft hc-accent-text w-full py-2 px-3 text-xs font-semibold border cursor-pointer hover:opacity-90"
              >
                Apply Border, Frame, Shape &amp; Fit to All
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any photo cell on the canvas to adjust shape masks, zoom, crop, rotation, corners, and borders.
            </p>
          )}
        </section>
      )}

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* 4. Export CTA */}
      <section className="space-y-2 pb-2">
        <button
          type="button"
          onClick={onOpenExport}
          className="m3-morph-btn hc-accent-bg w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>{tr.highResExport}</span>
        </button>
        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
          Renders from full-resolution originals · Zero watermark
        </p>
      </section>
    </aside>
  );
}
