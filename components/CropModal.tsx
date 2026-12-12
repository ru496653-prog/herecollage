'use client';

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { m3DialogOverlay, m3DialogSurface } from '@/lib/m3-expressive';
import {
  ArrowLeftRight,
  Check,
  Crop,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { CollageCell, PhotoAsset } from '@/lib/types';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

export interface CropRatioPreset {
  id: string;
  label: string;
  ratio: number | null; // width / height; null = free
}

const CROP_RATIOS: CropRatioPreset[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '2:3', label: '2:3', ratio: 2 / 3 },
  { id: '5:7', label: '5:7', ratio: 5 / 7 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '21:9', label: '21:9', ratio: 21 / 9 },
  { id: 'custom', label: 'Custom', ratio: null },
];

interface CropModalProps {
  isOpen: boolean;
  onClose: () => void;
  cell: CollageCell;
  photo: PhotoAsset;
  onApplyCroppedAsset: (
    croppedBlob: Blob,
    croppedUrl: string,
    outWidth: number,
    outHeight: number,
    resizeCellToRatio: boolean,
    targetAspectRatio: number
  ) => void;
  t?: TranslationStrings;
}

export default function CropModal({
  isOpen,
  onClose,
  cell,
  photo,
  onApplyCroppedAsset,
  t,
}: CropModalProps) {
  const tr = t || getTranslations('en');
  const stageRef = useRef<HTMLDivElement>(null);
  const [ratioId, setRatioId] = useState<string>('free');
  const [customW, setCustomW] = useState<number>(4);
  const [customH, setCustomH] = useState<number>(5);
  const [rotation, setRotation] = useState<number>(cell.rotation || 0);
  const [flipX, setFlipX] = useState<boolean>(cell.flipX);
  const [flipY, setFlipY] = useState<boolean>(cell.flipY);
  const [resizeCellToRatio, setResizeCellToRatio] = useState<boolean>(true);
  const [isApplying, setIsApplying] = useState(false);

  // Normalized crop rectangle within the displayed source image box (0..1)
  const [cropRect, setCropRect] = useState({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });

  const imgRatio = photo.width / Math.max(1, photo.height);

  const activeNumericRatio: number | null =
    ratioId === 'custom'
      ? Math.max(0.1, customW) / Math.max(0.1, customH)
      : CROP_RATIOS.find((r) => r.id === ratioId)?.ratio ?? null;

  // Enforce selected ratio on normalized cropRect relative to photo pixel ratio
  const fitCropToRatio = (targetAspect: number | null) => {
    if (!targetAspect) return;
    // Normalized w/h in [0..1] must satisfy: (nw * photo.width) / (nh * photo.height) = targetAspect
    // => nw / nh = targetAspect / imgRatio
    const normRatio = targetAspect / imgRatio;
    let w = 0.88;
    let h = w / normRatio;
    if (h > 0.88) {
      h = 0.88;
      w = h * normRatio;
    }
    setCropRect({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  if (!isOpen) return null;

  const startDrag = (
    e: React.MouseEvent,
    action: 'move' | 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const orig = { ...cropRect };
    const normAspect = activeNumericRatio ? activeNumericRatio / imgRatio : null;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - sx) / box.width;
      const dy = (ev.clientY - sy) / box.height;

      if (action === 'move') {
        setCropRect({
          x: Math.max(0, Math.min(1 - orig.w, orig.x + dx)),
          y: Math.max(0, Math.min(1 - orig.h, orig.y + dy)),
          w: orig.w,
          h: orig.h,
        });
        return;
      }

      let nx = orig.x;
      let ny = orig.y;
      let nw = orig.w;
      let nh = orig.h;

      if (action === 'se') {
        nw = Math.max(0.1, Math.min(1 - orig.x, orig.w + dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(1 - orig.y, orig.h + dy));
        if (orig.y + nh > 1) {
          nh = 1 - orig.y;
          if (normAspect) nw = nh * normAspect;
        }
      } else if (action === 'nw') {
        nw = Math.max(0.1, Math.min(orig.x + orig.w, orig.w - dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(orig.y + orig.h, orig.h - dy));
        nx = orig.x + orig.w - nw;
        ny = orig.y + orig.h - nh;
        if (nx < 0 || ny < 0) return;
      } else if (action === 'ne') {
        nw = Math.max(0.1, Math.min(1 - orig.x, orig.w + dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(orig.y + orig.h, orig.h - dy));
        ny = orig.y + orig.h - nh;
        if (ny < 0) return;
      } else if (action === 'sw') {
        nw = Math.max(0.1, Math.min(orig.x + orig.w, orig.w - dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(1 - orig.y, orig.h + dy));
        nx = orig.x + orig.w - nw;
        if (nx < 0 || orig.y + nh > 1) return;
      }

      setCropRect({ x: nx, y: ny, w: nw, h: nh });
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startTouchDrag = (
    e: React.TouchEvent,
    action: 'move' | 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    if (e.touches.length !== 1) return;
    e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    const sx = e.touches[0].clientX;
    const sy = e.touches[0].clientY;
    const orig = { ...cropRect };
    const normAspect = activeNumericRatio ? activeNumericRatio / imgRatio : null;

    const onMove = (ev: TouchEvent) => {
      if (ev.touches.length !== 1) return;
      const dx = (ev.touches[0].clientX - sx) / box.width;
      const dy = (ev.touches[0].clientY - sy) / box.height;

      if (action === 'move') {
        setCropRect({
          x: Math.max(0, Math.min(1 - orig.w, orig.x + dx)),
          y: Math.max(0, Math.min(1 - orig.h, orig.y + dy)),
          w: orig.w,
          h: orig.h,
        });
        return;
      }

      let nx = orig.x;
      let ny = orig.y;
      let nw = orig.w;
      let nh = orig.h;

      if (action === 'se') {
        nw = Math.max(0.1, Math.min(1 - orig.x, orig.w + dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(1 - orig.y, orig.h + dy));
        if (orig.y + nh > 1) {
          nh = 1 - orig.y;
          if (normAspect) nw = nh * normAspect;
        }
      } else if (action === 'nw') {
        nw = Math.max(0.1, Math.min(orig.x + orig.w, orig.w - dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(orig.y + orig.h, orig.h - dy));
        nx = orig.x + orig.w - nw;
        ny = orig.y + orig.h - nh;
        if (nx < 0 || ny < 0) return;
      } else if (action === 'ne') {
        nw = Math.max(0.1, Math.min(1 - orig.x, orig.w + dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(orig.y + orig.h, orig.h - dy));
        ny = orig.y + orig.h - nh;
        if (ny < 0) return;
      } else if (action === 'sw') {
        nw = Math.max(0.1, Math.min(orig.x + orig.w, orig.w - dx));
        nh = normAspect ? nw / normAspect : Math.max(0.1, Math.min(1 - orig.y, orig.h + dy));
        nx = orig.x + orig.w - nw;
        if (nx < 0 || orig.y + nh > 1) return;
      }

      setCropRect({ x: nx, y: ny, w: nw, h: nh });
    };

    const onEnd = () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
  };

  const handleConfirmCrop = async () => {
    setIsApplying(true);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = photo.originalUrl;
      });

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      // Render transformed full image first if rotated or flipped
      const rad = (rotation * Math.PI) / 180;
      const sin = Math.abs(Math.sin(rad));
      const cos = Math.abs(Math.cos(rad));
      const rotW = Math.round(iw * cos + ih * sin);
      const rotH = Math.round(iw * sin + ih * cos);

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = iw;
      srcCanvas.height = ih;
      const sctx = srcCanvas.getContext('2d');
      if (!sctx) throw new Error('Canvas unavailable');

      sctx.save();
      sctx.translate(iw / 2, ih / 2);
      if (rotation !== 0) sctx.rotate(rad);
      sctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      const fitScale = Math.max(iw / rotW, ih / rotH);
      sctx.drawImage(img, (-iw * fitScale) / 2, (-ih * fitScale) / 2, iw * fitScale, ih * fitScale);
      sctx.restore();

      const sx = Math.max(0, Math.round(cropRect.x * iw));
      const sy = Math.max(0, Math.round(cropRect.y * ih));
      const sw = Math.max(16, Math.round(cropRect.w * iw));
      const sh = Math.max(16, Math.round(cropRect.h * ih));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = sw;
      outCanvas.height = sh;
      const octx = outCanvas.getContext('2d');
      if (!octx) throw new Error('Crop canvas unavailable');
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob>((resolve, reject) => {
        outCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/png');
      });
      const url = URL.createObjectURL(blob);
      onApplyCroppedAsset(blob, url, sw, sh, resizeCellToRatio, sw / Math.max(1, sh));
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const cropPixelW = Math.round(cropRect.w * photo.width);
  const cropPixelH = Math.round(cropRect.h * photo.height);

  return (
    <motion.div
      {...m3DialogOverlay}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <motion.div
        {...m3DialogSurface}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[94dvh] hc-panel m3-modal-surface border rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 hc-accent-text" />
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {tr.cropModalTitle}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {cropPixelW} × {cropPixelH} px
            </span>
            <button
              type="button"
              onClick={onClose}
              className="m3-morph-btn p-1.5 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_270px] overflow-hidden">
          {/* Interactive Image Crop Stage */}
          <div className="flex items-center justify-center p-4 sm:p-6 bg-slate-100/90 dark:bg-[#090D16] overflow-auto">
            <div
              ref={stageRef}
              style={{
                aspectRatio: `${photo.width} / ${photo.height}`,
                maxHeight: '58dvh',
                maxWidth: '100%',
              }}
              className="relative select-none shadow-xl overflow-hidden bg-slate-900 rounded-lg"
            >
              <img
                src={photo.originalUrl}
                alt={photo.name}
                draggable={false}
                referrerPolicy="no-referrer"
                style={{
                  transform: `rotate(${rotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
                }}
                className="w-full h-full object-contain pointer-events-none"
              />

              {/* Dimmed Backdrop outside Crop Box via huge outline */}
              <div
                onMouseDown={(e) => startDrag(e, 'move')}
                onTouchStart={(e) => startTouchDrag(e, 'move')}
                style={{
                  left: `${cropRect.x * 100}%`,
                  top: `${cropRect.y * 100}%`,
                  width: `${cropRect.w * 100}%`,
                  height: `${cropRect.h * 100}%`,
                  boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
                }}
                className="absolute border-2 border-white cursor-move touch-none"
              >
                {/* Rule of Thirds Grid */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
                    backgroundSize: '33.333% 33.333%',
                  }}
                />
                {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                  <div
                    key={corner}
                    onMouseDown={(e) => startDrag(e, corner)}
                    onTouchStart={(e) => startTouchDrag(e, corner)}
                    className={`absolute w-4 h-4 sm:w-3.5 sm:h-3.5 bg-white border-2 border-blue-600 rounded-xs touch-none ${
                      corner === 'nw'
                        ? '-top-2 -left-2 cursor-nwse-resize'
                        : corner === 'ne'
                        ? '-top-2 -right-2 cursor-nesw-resize'
                        : corner === 'sw'
                        ? '-bottom-2 -left-2 cursor-nesw-resize'
                        : '-bottom-2 -right-2 cursor-nwse-resize'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Crop Controls Sidebar */}
          <div className="p-4 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-slate-800 overflow-y-auto space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {tr.aspectRatioLabel}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {CROP_RATIOS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setRatioId(preset.id);
                      if (preset.ratio) {
                        fitCropToRatio(preset.ratio);
                      } else if (preset.id === 'custom') {
                        fitCropToRatio(Math.max(0.1, customW) / Math.max(0.1, customH));
                      }
                    }}
                    className={`m3-morph-btn py-1.5 px-2 text-xs font-semibold border cursor-pointer ${
                      ratioId === preset.id
                        ? 'hc-accent-bg'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:opacity-80'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {ratioId === 'custom' && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Custom Crop Ratio (W : H)
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={customW}
                      onChange={(e) => {
                        const nw = Math.max(1, Number(e.target.value) || 1);
                        setCustomW(nw);
                        fitCropToRatio(nw / Math.max(1, customH));
                      }}
                      className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <span className="font-bold text-slate-400">:</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={customH}
                      onChange={(e) => {
                        const nh = Math.max(1, Number(e.target.value) || 1);
                        setCustomH(nh);
                        fitCropToRatio(Math.max(1, customW) / nh);
                      }}
                      className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nw = customH;
                        const nh = customW;
                        setCustomW(nw);
                        setCustomH(nh);
                        fitCropToRatio(Math.max(1, nw) / Math.max(1, nh));
                      }}
                      title="Swap Orientation"
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-200/80 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Straighten &amp; Orientation
              </p>
              <label className="block text-xs text-slate-600 dark:text-slate-300">
                <div className="flex justify-between mb-1">
                  <span>{tr.rotationLabel}</span>
                  <span className="font-mono tabular-nums">{rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={rotation}
                  onChange={(e) => setRotation(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotation((r) => r - 90)}
                  className="m3-morph-btn py-1.5 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                  title="Rotate Left 90°"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => r + 90)}
                  className="m3-morph-btn py-1.5 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                  title="Rotate Right 90°"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipX((v) => !v)}
                  className={`m3-morph-btn py-1.5 border flex items-center justify-center cursor-pointer ${
                    flipX ? 'hc-accent-soft hc-accent-text' : 'border-slate-200 dark:border-slate-700'
                  }`}
                  title="Flip Horizontal"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipY((v) => !v)}
                  className={`m3-morph-btn py-1.5 border flex items-center justify-center cursor-pointer ${
                    flipY ? 'hc-accent-soft hc-accent-text' : 'border-slate-200 dark:border-slate-700'
                  }`}
                  title="Flip Vertical"
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={resizeCellToRatio}
                onChange={(e) => setResizeCellToRatio(e.target.checked)}
                className="mt-0.5"
              />
              <span>Resize collage cell box to match new crop ratio</span>
            </label>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                disabled={isApplying}
                onClick={handleConfirmCrop}
                className="m3-morph-btn hc-accent-bg w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-sm"
              >
                <Check className="w-4 h-4" />
                <span>{isApplying ? 'Cropping...' : tr.cropApplyBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRatioId('free');
                  setCropRect({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
                  setRotation(0);
                  setFlipX(false);
                  setFlipY(false);
                }}
                className="m3-morph-btn w-full py-2 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {tr.resetLabel}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
