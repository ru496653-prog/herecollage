'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  CalendarHeart,
  ChevronDown,
  ChevronUp,
  Copy,
  Crop,
  FlipHorizontal,
  FlipVertical,
  Lock,
  QrCode,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import {
  CollageCell,
  CustomFontEntry,
  StickerOverlay,
  TextOverlay,
} from '@/lib/types';
import { CELL_SHAPES } from '@/lib/shapes';
import { getTranslations, TranslationStrings } from '@/lib/i18n';
import { normalizeHexColor } from '@/lib/qr-helper';
import { M3_SPRING_FAST_SPATIAL } from '@/lib/m3-expressive';

interface TopQuickEditorBarProps {
  selectedText: TextOverlay | null;
  selectedSticker: StickerOverlay | null;
  selectedCell: CollageCell | null;
  allFonts: CustomFontEntry[];
  topBarDocked: boolean;
  onToggleTopBarDocked: () => void;
  onAddQuickText: () => void;
  onOpenShapesTab: () => void;
  onOpenEventsStudio: () => void;
  onOpenQrTab: () => void;
  onOpenCropModal: () => void;
  onUpdateText: (id: string, patch: Partial<TextOverlay>) => void;
  onDuplicateText: (id: string) => void;
  onDeleteText: (id: string) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerOverlay>) => void;
  onDuplicateSticker: (id: string) => void;
  onDeleteSticker: (id: string) => void;
  onUpdateCell: (cellId: string, patch: Partial<CollageCell>) => void;
  t?: TranslationStrings;
}

export default function TopQuickEditorBar({
  selectedText,
  selectedSticker,
  selectedCell,
  allFonts,
  topBarDocked,
  onToggleTopBarDocked,
  onAddQuickText,
  onOpenShapesTab,
  onOpenEventsStudio,
  onOpenQrTab,
  onOpenCropModal,
  onUpdateText,
  onDuplicateText,
  onDeleteText,
  onUpdateSticker,
  onDuplicateSticker,
  onDeleteSticker,
  onUpdateCell,
  t,
}: TopQuickEditorBarProps) {
  const tr = t || getTranslations('en');
  const [textHexDraft, setTextHexDraft] = useState<string | null>(null);
  const [shapeHexDraft, setShapeHexDraft] = useState<string | null>(null);

  return (
    <div className="hc-panel border-b px-2.5 sm:px-3.5 py-1.5 flex flex-col gap-1.5 shrink-0 relative z-20">
      <div className="h-7 flex items-center justify-between gap-2 min-w-0">
      {/* Left: Instant Top Quick Tools (strictly single-line so canvas stage never reflows) */}
      <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar min-w-0 flex-1">
        <button
          type="button"
          onClick={onAddQuickText}
          className="m3-morph-btn hc-neu-btn inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
          title="Add & edit text directly from top bar"
        >
          <Type className="w-3.5 h-3.5 hc-accent-text" />
          <span>+ {tr.addTextBtn}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCropModal}
          disabled={!selectedCell}
          className="m3-morph-btn hc-neu-btn inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-500 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
          title={tr.cropModalTitle}
        >
          <Crop className="w-3.5 h-3.5 hc-accent-text" />
          <span>{tr.cropApplyBtn}</span>
        </button>

        <button
          type="button"
          onClick={onOpenShapesTab}
          className="m3-morph-btn hc-neu-btn inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
          title={tr.tabShapes}
        >
          <Shapes className="w-3.5 h-3.5 hc-accent-text" />
          <span>{tr.tabShapes}</span>
        </button>

        <button
          type="button"
          onClick={onOpenEventsStudio}
          className="m3-morph-btn hc-neu-btn inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-pink-50/90 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-800/60 text-pink-700 dark:text-pink-300 hover:border-pink-400 cursor-pointer whitespace-nowrap shrink-0"
          title={tr.eventsModalTitle}
        >
          <CalendarHeart className="w-3.5 h-3.5" />
          <span>{tr.eventsWeddingTemplates}</span>
        </button>

        <button
          type="button"
          onClick={onOpenQrTab}
          className="m3-morph-btn hc-neu-btn inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
          title={tr.customQrLabel}
        >
          <QrCode className="w-3.5 h-3.5 hc-accent-text" />
          <span>QR</span>
        </button>
      </div>

      {/* Right: Dock Toggle */}
      <button
        type="button"
        onClick={onToggleTopBarDocked}
        className="m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
        title={tr.quickInspectorTitle}
      >
        <Sparkles className="w-3 h-3 hc-accent-text" />
        <span className="hidden md:inline">{tr.quickInspectorTitle}</span>
        {topBarDocked ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
      </div>

      {/* Contextual Live Top Editing Strip when Expanded (single-row no-wrap to prevent canvas jump) */}
      <AnimatePresence mode="wait">
      {topBarDocked && selectedText && (
        <motion.div
          key="quick-text-strip"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={M3_SPRING_FAST_SPATIAL}
          className="w-full h-8 pt-1 border-t border-slate-200/70 dark:border-slate-800 flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 sm:gap-2 [&>*]:shrink-0"
        >
          <input
            type="text"
            value={selectedText.text}
            onChange={(e) => onUpdateText(selectedText.id, { text: e.target.value })}
            placeholder="Edit text..."
            className="w-40 sm:w-52 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />

          <select
            value={selectedText.fontFamily}
            onChange={(e) => onUpdateText(selectedText.id, { fontFamily: e.target.value })}
            className="w-36 sm:w-44 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {allFonts.map((f) => (
              <option key={f.id} value={f.family}>
                {f.label}
              </option>
            ))}
          </select>

          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
            <button
              type="button"
              onClick={() =>
                onUpdateText(selectedText.id, { fontSize: Math.max(12, selectedText.fontSize - 4) })
              }
              className="px-2 py-1 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              -
            </button>
            <input
              type="number"
              min={10}
              max={280}
              value={selectedText.fontSize}
              onChange={(e) =>
                onUpdateText(selectedText.id, {
                  fontSize: Math.max(10, Math.min(280, Number(e.target.value) || 24)),
                })
              }
              className="w-11 text-center text-xs font-mono bg-transparent focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                onUpdateText(selectedText.id, { fontSize: Math.min(280, selectedText.fontSize + 4) })
              }
              className="px-2 py-1 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onUpdateText(selectedText.id, { bold: !selectedText.bold })}
              className={`px-2 py-1 text-xs font-bold rounded border cursor-pointer ${
                selectedText.bold
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              B
            </button>
            <button
              type="button"
              onClick={() => onUpdateText(selectedText.id, { italic: !selectedText.italic })}
              className={`px-2 py-1 text-xs italic rounded border cursor-pointer ${
                selectedText.italic
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              I
            </button>
            <button
              type="button"
              onClick={() => onUpdateText(selectedText.id, { underline: !selectedText.underline })}
              className={`px-2 py-1 text-xs underline rounded border cursor-pointer ${
                selectedText.underline
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              U
            </button>
          </div>

          <div className="flex items-center gap-1">
            <input
              type="color"
              value={normalizeHexColor(selectedText.color, '#0F172A')}
              onChange={(e) => {
                setTextHexDraft(null);
                onUpdateText(selectedText.id, { color: e.target.value });
              }}
              className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              title="Text Color"
            />
            <input
              type="text"
              value={textHexDraft ?? selectedText.color}
              onChange={(e) => {
                const v = e.target.value;
                setTextHexDraft(v);
                if (/^#?[0-9A-Fa-f]{6}$/.test(v.trim())) {
                  onUpdateText(selectedText.id, { color: normalizeHexColor(v) });
                }
              }}
              onBlur={() => setTextHexDraft(null)}
              className="w-18 px-1.5 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              placeholder="#HEX"
            />
          </div>

          <div className="flex items-center gap-0.5">
            {(['left', 'center', 'right'] as const).map((al) => {
              const Icon = al === 'left' ? AlignLeft : al === 'center' ? AlignCenter : AlignRight;
              return (
                <button
                  key={al}
                  type="button"
                  onClick={() => onUpdateText(selectedText.id, { align: al })}
                  className={`p-1.5 rounded border cursor-pointer ${
                    selectedText.align === al
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-600'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateText(selectedText.id, {
                bgOpacity: (selectedText.bgOpacity || 0) > 0 ? 0 : 85,
              })
            }
            className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
              (selectedText.bgOpacity || 0) > 0
                ? 'border-blue-600 bg-blue-50 text-blue-600'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            Plate
          </button>

          <button
            type="button"
            onClick={() => onUpdateText(selectedText.id, { locked: !selectedText.locked })}
            className={`m3-morph-btn p-1.5 border cursor-pointer ${
              selectedText.locked
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-600'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
            title={selectedText.locked ? tr.unlockLabel : tr.lockLabel}
          >
            {selectedText.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onDuplicateText(selectedText.id)}
            className="m3-morph-btn p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 cursor-pointer"
            title="Duplicate Text"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteText(selectedText.id)}
            className="m3-morph-btn p-1.5 border border-red-200 dark:border-red-900/50 text-red-600 hover:bg-red-50 cursor-pointer"
            title="Delete Text"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}

      {/* Contextual Top Bar for ANY Vector Shape, SVG Asset, Logo, or QR */}
      {topBarDocked && selectedSticker && (
        <motion.div
          key="quick-sticker-strip"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={M3_SPRING_FAST_SPATIAL}
          className="w-full h-8 pt-1 border-t border-slate-200/70 dark:border-slate-800 flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 sm:gap-2 [&>*]:shrink-0"
        >
          <button
            type="button"
            onClick={() => onUpdateSticker(selectedSticker.id, { flipX: !selectedSticker.flipX })}
            className={`m3-morph-btn p-1.5 border cursor-pointer ${
              selectedSticker.flipX ? 'hc-accent-bg' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
            title={tr.flipHorizontal}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdateSticker(selectedSticker.id, { flipY: !selectedSticker.flipY })}
            className={`m3-morph-btn p-1.5 border cursor-pointer ${
              selectedSticker.flipY ? 'hc-accent-bg' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
            title={tr.flipVertical}
          >
            <FlipVertical className="w-3.5 h-3.5" />
          </button>

          <input
            type="text"
            value={selectedSticker.text || ''}
            onChange={(e) => onUpdateSticker(selectedSticker.id, { text: e.target.value })}
            placeholder={tr.textOnElementLabel}
            className="w-40 sm:w-48 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />

          <select
            value={selectedSticker.fontFamily || allFonts[0]?.family || 'sans-serif'}
            onChange={(e) => onUpdateSticker(selectedSticker.id, { fontFamily: e.target.value })}
            className="w-32 sm:w-40 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {allFonts.map((f) => (
              <option key={f.id} value={f.family}>
                {f.label}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={10}
            max={140}
            value={selectedSticker.fontSize ?? 24}
            onChange={(e) =>
              onUpdateSticker(selectedSticker.id, {
                fontSize: Math.max(10, Math.min(140, Number(e.target.value) || 24)),
              })
            }
            className="w-12 px-1.5 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            title={tr.fontSizeLabel}
          />

          <button
            type="button"
            onClick={() =>
              onUpdateSticker(selectedSticker.id, { bold: selectedSticker.bold === false })
            }
            className={`m3-morph-btn px-2.5 py-1 text-xs font-bold border cursor-pointer ${
              selectedSticker.bold !== false
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            B
          </button>

          {selectedSticker.shape === 'qr' || selectedSticker.shape === 'logo' ? (
            <label className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <span>Tint</span>
              <input
                type="checkbox"
                checked={Boolean(selectedSticker.tintEnabled)}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, {
                    tintEnabled: e.target.checked,
                    tintColor: selectedSticker.tintColor || '#2563EB',
                  })
                }
              />
              {selectedSticker.tintEnabled && (
                <input
                  type="color"
                  value={normalizeHexColor(selectedSticker.tintColor || '#2563EB', '#2563EB')}
                  onChange={(e) => onUpdateSticker(selectedSticker.id, { tintColor: e.target.value })}
                  className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                />
              )}
            </label>
          ) : (
            <label className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <span>{tr.fillColorLabel}</span>
              <input
                type="color"
                value={normalizeHexColor(selectedSticker.color, '#2563EB')}
                onChange={(e) => {
                  setShapeHexDraft(null);
                  onUpdateSticker(selectedSticker.id, { color: e.target.value });
                }}
                className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
              />
              <input
                type="text"
                value={shapeHexDraft ?? selectedSticker.color}
                onChange={(e) => {
                  const v = e.target.value;
                  setShapeHexDraft(v);
                  if (/^#?[0-9A-Fa-f]{6}$/.test(v.trim())) {
                    onUpdateSticker(selectedSticker.id, { color: normalizeHexColor(v) });
                  }
                }}
                onBlur={() => setShapeHexDraft(null)}
                className="w-16 px-1 py-0.5 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </label>
          )}

          <label className="inline-flex items-center gap-1 text-[10px] text-slate-500">
            <span>{tr.tabText}</span>
            <input
              type="color"
              value={normalizeHexColor(selectedSticker.textColor || '#FFFFFF', '#FFFFFF')}
              onChange={(e) => onUpdateSticker(selectedSticker.id, { textColor: e.target.value })}
              className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
            />
          </label>

          <label className="inline-flex items-center gap-1 text-[10px] text-slate-500">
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
              className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={() => onUpdateSticker(selectedSticker.id, { locked: !selectedSticker.locked })}
            className={`m3-morph-btn p-1.5 border cursor-pointer ${
              selectedSticker.locked
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-600'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
            title={selectedSticker.locked ? tr.unlockLabel : tr.lockLabel}
          >
            {selectedSticker.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onDuplicateSticker(selectedSticker.id)}
            className="m3-morph-btn p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
            title={tr.duplicate}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteSticker(selectedSticker.id)}
            className="m3-morph-btn p-1.5 border border-red-200 text-red-600 cursor-pointer"
            title={tr.deleteBtn}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}

      {/* Contextual Top Bar for Selected Photo Cell (Shape Mask + Write on Photo + Quick Crop/Fit) */}
      {topBarDocked && selectedCell && !selectedText && !selectedSticker && (
        <motion.div
          key="quick-cell-strip"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={M3_SPRING_FAST_SPATIAL}
          className="w-full h-8 pt-1 border-t border-slate-200/70 dark:border-slate-800 flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 sm:gap-2 [&>*]:shrink-0"
        >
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
            className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            title="Photo Cell Shape"
          >
            {CELL_SHAPES.map((sh) => (
              <option key={sh.id} value={sh.id}>
                Shape: {sh.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={selectedCell.shapeText || ''}
            onChange={(e) => onUpdateCell(selectedCell.id, { shapeText: e.target.value })}
            placeholder="Write caption on photo shape..."
            className="w-40 sm:w-48 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />

          <select
            value={selectedCell.shapeTextPos || 'bottom'}
            onChange={(e) =>
              onUpdateCell(selectedCell.id, {
                shapeTextPos: e.target.value as 'top' | 'center' | 'bottom',
              })
            }
            className="px-1.5 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="top">Top</option>
            <option value="center">Center</option>
            <option value="bottom">Bottom</option>
          </select>

          <button
            type="button"
            onClick={() =>
              onUpdateCell(selectedCell.id, {
                fitMode: selectedCell.fitMode === 'fill' ? 'fit' : 'fill',
              })
            }
            className="m3-morph-btn px-2.5 py-1 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
          >
            {selectedCell.fitMode === 'fill' ? 'Mode: Fill' : 'Mode: Fit'}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateCell(selectedCell.id, { rotation: (selectedCell.rotation + 90) % 360 })
            }
            className="m3-morph-btn px-2.5 py-1 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
          >
            Rotate 90°
          </button>

          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span>Zoom</span>
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={selectedCell.zoom}
              onChange={(e) => onUpdateCell(selectedCell.id, { zoom: Number(e.target.value) })}
              className="studio-slider w-20"
            />
          </label>

          <button
            type="button"
            onClick={() => onUpdateCell(selectedCell.id, { locked: !selectedCell.locked })}
            title={selectedCell.locked ? tr.unlockLabel : tr.lockLabel}
            className={`m3-morph-btn px-2.5 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
              selectedCell.locked
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {selectedCell.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            <span>{selectedCell.locked ? 'Locked' : 'Lock'}</span>
          </button>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
