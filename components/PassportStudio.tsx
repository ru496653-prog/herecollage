'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { M3_SPRING_FAST_SPATIAL } from '@/lib/m3-expressive';
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  Eraser,
  FlipHorizontal,
  Grid,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Upload,
  UserCheck,
  ZoomIn,
} from 'lucide-react';
import { DpiSetting, PhotoAsset, UnitType } from '@/lib/types';
import { convertFromPixels, formatBytes } from '@/lib/dpi-metadata';
import { exportCanvasToBlob } from '@/lib/canvas-renderer';
import { ExportFormat } from '@/lib/image-codecs';
import { LocalBgRemoveMode } from '@/lib/photo-enhancer';
import {
  computePassportPack,
  formatPhysicalDims,
  PASSPORT_BG_SWATCHES,
  PASSPORT_SHEET_PRESETS,
  PASSPORT_TEMPLATES,
  PassportPhotoConfig,
  PassportRegion,
  PassportSheetConfig,
  renderPassportSheetCanvas,
  renderPassportSingleCanvas,
  SheetPresetId,
} from '@/lib/passport-presets';

import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface PassportStudioProps {
  photos: PhotoAsset[];
  onFilesSelected: (files: File[]) => void;
  onLoadSamples: () => void;
  onRemovePhotoBg: (
    photoId: string,
    engine: 'local' | 'online',
    localMode: LocalBgRemoveMode,
    tolerance: number,
    chromaHex: string
  ) => Promise<void>;
  onEnhancePhoto: (photoId: string, engine: 'local' | 'online') => Promise<void>;
  isProcessingPhoto: boolean;
  defaultAiEngine?: 'local' | 'online';
  onSendSheetToCollage: (canvas: HTMLCanvasElement, label: string, openInCollage: boolean) => Promise<void>;
  onSwitchToCollage: () => void;
  studioBgCss?: string;
  t?: TranslationStrings;
}

const DEFAULT_PHOTO_CFG: PassportPhotoConfig = {
  photoWidth: 35,
  photoHeight: 45,
  photoUnit: 'mm',
  dpi: 300,
  bgColor: '#FFFFFF',
  zoom: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
  flipX: false,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  showNameStrip: false,
  nameStripText: 'FULL NAME · DD-MM-YYYY',
  outlineBorder: true,
  outlineColor: '#CBD5E1',
};

const DEFAULT_SHEET_CFG: PassportSheetConfig = {
  presetId: '4x6',
  sheetWidth: 6,
  sheetHeight: 4,
  sheetUnit: 'in',
  gapMm: 3,
  marginMm: 6,
  autoCopies: true,
  copies: 8,
  showCutMarks: true,
  sheetBgColor: '#FFFFFF',
};

export default function PassportStudio({
  photos,
  onFilesSelected,
  onLoadSamples,
  onRemovePhotoBg,
  onEnhancePhoto,
  isProcessingPhoto,
  defaultAiEngine = 'local',
  onSendSheetToCollage,
  onSwitchToCollage,
  studioBgCss,
  t,
}: PassportStudioProps) {
  const tr = t || getTranslations('en');
  const uploadRef = useRef<HTMLInputElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [stageBounds, setStageBounds] = useState<{ w: number; h: number }>({ w: 520, h: 480 });
  const [mobilePane, setMobilePane] = useState<'size' | 'stage' | 'style'>('stage');
  const [waitingNewUpload, setWaitingNewUpload] = useState(false);

  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(photos[0]?.id || null);
  const activePhoto = useMemo(() => {
    if (waitingNewUpload && photos.length > 0) {
      return photos[photos.length - 1];
    }
    return photos.find((p) => p.id === selectedPhotoId) || photos[0] || null;
  }, [photos, selectedPhotoId, waitingNewUpload]);

  const [sizeMode, setSizeMode] = useState<'premade' | 'custom'>('premade');
  const [activeTemplateId, setActiveTemplateId] = useState<string>('india-35x45');
  const [regionFilter, setRegionFilter] = useState<'All' | PassportRegion>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [photoCfg, setPhotoCfg] = useState<PassportPhotoConfig>(DEFAULT_PHOTO_CFG);
  const [sheetCfg, setSheetCfg] = useState<PassportSheetConfig>(DEFAULT_SHEET_CFG);

  const [stageView, setStageView] = useState<'crop' | 'sheet'>('crop');
  const [showGuides, setShowGuides] = useState(true);
  const [bgTolerance, setBgTolerance] = useState(32);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('jpeg');
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) {
        setStageBounds({ w: r.width, h: r.height });
      }
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, [mobilePane]);

  const activeTemplate = useMemo(
    () => PASSPORT_TEMPLATES.find((t) => t.id === activeTemplateId) || null,
    [activeTemplateId]
  );

  const pack = useMemo(() => computePassportPack(photoCfg, sheetCfg), [photoCfg, sheetCfg]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PASSPORT_TEMPLATES.filter((t) => {
      if (regionFilter !== 'All' && t.region !== regionFilter) return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.country.toLowerCase().includes(q) ||
        t.note.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  const updatePhotoCfg = <K extends keyof PassportPhotoConfig>(key: K, val: PassportPhotoConfig[K]) => {
    setPhotoCfg((prev) => ({ ...prev, [key]: val }));
  };

  const updateSheetCfg = <K extends keyof PassportSheetConfig>(key: K, val: PassportSheetConfig[K]) => {
    setSheetCfg((prev) => ({ ...prev, [key]: val }));
  };

  const handleSelectTemplate = (templateId: string) => {
    const tpl = PASSPORT_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSizeMode('premade');
    setActiveTemplateId(tpl.id);
    setPhotoCfg((prev) => ({
      ...prev,
      photoWidth: tpl.width,
      photoHeight: tpl.height,
      photoUnit: tpl.unit,
      bgColor: tpl.defaultBg,
    }));
  };

  const handleSelectSheetPreset = (id: SheetPresetId) => {
    const preset = PASSPORT_SHEET_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setSheetCfg((prev) => ({
      ...prev,
      presetId: id,
      sheetWidth: preset.width,
      sheetHeight: preset.height,
      sheetUnit: preset.unit,
    }));
    if (id !== 'single') {
      setStageView('sheet');
    } else {
      setStageView('crop');
    }
  };

  // Render live Sheet Preview whenever sheet view is active or config changes
  useEffect(() => {
    if (stageView !== 'sheet') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const canvas = await renderPassportSheetCanvas(activePhoto, photoCfg, sheetCfg, 900);
        if (cancelled) return;
        const url = canvas.toDataURL('image/png');
        setSheetPreviewUrl(url);
      } catch {
        // Ignore preview glitch
      }
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [stageView, activePhoto, photoCfg, sheetCfg]);

  // Mouse & Touch drag pan inside Single Crop Stage
  const handleStageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activePhoto) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origPanX = photoCfg.panX;
    const origPanY = photoCfg.panY;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) / Math.max(80, box.width);
      const dy = (ev.clientY - startY) / Math.max(80, box.height);
      setPhotoCfg((prev) => ({
        ...prev,
        panX: Math.max(-1, Math.min(1, Number((origPanX + dx * 1.4).toFixed(3)))),
        panY: Math.max(-1, Math.min(1, Number((origPanY + dy * 1.4).toFixed(3)))),
      }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!activePhoto || e.touches.length !== 1) return;
    const box = e.currentTarget.getBoundingClientRect();
    const startX = e.touches[0].clientX;
    const startY = e.touches[0].clientY;
    const origPanX = photoCfg.panX;
    const origPanY = photoCfg.panY;

    const onMove = (ev: TouchEvent) => {
      if (ev.touches.length !== 1) return;
      const dx = (ev.touches[0].clientX - startX) / Math.max(80, box.width);
      const dy = (ev.touches[0].clientY - startY) / Math.max(80, box.height);
      setPhotoCfg((prev) => ({
        ...prev,
        panX: Math.max(-1, Math.min(1, Number((origPanX + dx * 1.4).toFixed(3)))),
        panY: Math.max(-1, Math.min(1, Number((origPanY + dy * 1.4).toFixed(3)))),
      }));
    };
    const onEnd = () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleDownloadPassport = async (kind: 'single' | 'sheet') => {
    if (!activePhoto) return;
    setIsExporting(true);
    setExportNotice(null);
    try {
      const canvas =
        kind === 'single'
          ? await renderPassportSingleCanvas(activePhoto, photoCfg)
          : await renderPassportSheetCanvas(activePhoto, photoCfg, sheetCfg);
      const blob = await exportCanvasToBlob(canvas, exportFormat, 0.95, photoCfg.dpi);
      const ext = exportFormat === 'jpeg' ? 'jpg' : exportFormat;
      const slug = sizeMode === 'premade' && activeTemplate ? activeTemplate.id : 'custom';
      const filename =
        kind === 'single'
          ? `HereCollage_Passport_${slug}_${pack.photoPxW}x${pack.photoPxH}_${photoCfg.dpi}dpi.${ext}`
          : `HereCollage_PassportSheet_${sheetCfg.presetId}_${pack.placedCount}x_${photoCfg.dpi}dpi.${ext}`;
      triggerDownload(blob, filename);
      setExportNotice(
        `Downloaded ${kind === 'single' ? 'single photo' : `${pack.placedCount}-copy sheet`} (${canvas.width} × ${canvas.height} px · ${photoCfg.dpi} DPI · ${formatBytes(blob.size)})`
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendToCollage = async (kind: 'single' | 'sheet', openImmediately: boolean) => {
    if (!activePhoto) return;
    setIsExporting(true);
    try {
      const canvas =
        kind === 'single'
          ? await renderPassportSingleCanvas(activePhoto, photoCfg)
          : await renderPassportSheetCanvas(activePhoto, photoCfg, sheetCfg);
      const label =
        kind === 'single'
          ? `Passport_${photoCfg.photoWidth}x${photoCfg.photoHeight}${photoCfg.photoUnit}`
          : `PassportSheet_${pack.placedCount}x_${sheetCfg.presetId}`;
      await onSendSheetToCollage(canvas, label, openImmediately);
      if (!openImmediately) {
        setExportNotice('Added rendered passport asset to Collage Studio photo library.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const photoAspect = Math.max(0.3, Math.min(3, pack.photoPxW / Math.max(1, pack.photoPxH)));
  const maxAvailW = Math.max(180, stageBounds.w - 48);
  const maxAvailH = Math.max(200, stageBounds.h - 92);
  let clampedFrameW = Math.min(460, maxAvailW);
  let clampedFrameH = Math.round(clampedFrameW / photoAspect);
  if (clampedFrameH > Math.min(500, maxAvailH)) {
    clampedFrameH = Math.min(500, maxAvailH);
    clampedFrameW = Math.round(clampedFrameH * photoAspect);
  }
  const hasNameStrip = Boolean(photoCfg.showNameStrip && photoCfg.nameStripText.trim());
  const stripPreviewH = hasNameStrip ? Math.round(clampedFrameH * 0.14) : 0;
  const imgAreaH = Math.max(40, clampedFrameH - stripPreviewH);
  const natW = Math.max(1, activePhoto?.width || 1000);
  const natH = Math.max(1, activePhoto?.height || 1000);
  const coverScale = Math.max(clampedFrameW / natW, imgAreaH / natH);
  const imgBaseW = Math.round(natW * coverScale);
  const imgBaseH = Math.round(natH * coverScale);

  const hueFilter = photoCfg.warmth < 0 ? photoCfg.warmth * 0.35 : photoCfg.warmth * 0.15;

  return (
    <div
      style={studioBgCss ? { background: studioBgCss } : undefined}
      className="hc-stage flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[#F8FAFC] dark:bg-[#0B0F19]"
    >
      {/* Mobile/Tablet Panel Switcher (<lg) so every panel gets 100% full workspace */}
      <div className="hc-panel lg:hidden shrink-0 px-3 py-2 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800">
        <div className="hc-soft grid grid-cols-3 gap-1 p-0.5 rounded-lg">
          {(
            [
              ['size', `1. ${tr.passportTemplatesTitle}`],
              ['stage', `2. ${tr.passportStageTitle}`],
              ['style', `3. ${tr.exportBtn}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobilePane(id)}
              className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate px-1 ${
                mobilePane === id
                  ? 'hc-accent-bg shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Left Column: Premade Templates, Custom Size, Print Sheet & Source Photo */}
      <aside
        className={`hc-panel ${
          mobilePane === 'size' ? 'flex-1 flex flex-col' : 'hidden'
        } lg:flex lg:flex-col lg:w-72 xl:w-80 lg:h-full overflow-y-auto bg-white dark:bg-[#111827] lg:border-r border-slate-200 dark:border-slate-800 p-4 space-y-5 shrink-0`}
      >
        {/* Size Mode Toggle */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {tr.passportTemplatesTitle}
            </h2>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {pack.photoPxW} × {pack.photoPxH} px
            </span>
          </div>

          <div className="m3-nav-track grid grid-cols-2 gap-1 p-1">
            <button
              type="button"
              onClick={() => setSizeMode('premade')}
              className={`relative py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                sizeMode === 'premade'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {sizeMode === 'premade' && (
                <motion.span
                  layoutId="passport-size-mode"
                  transition={M3_SPRING_FAST_SPATIAL}
                  className="hc-accent-bg absolute inset-0 rounded-full shadow-xs"
                />
              )}
              <span className="relative z-10">{tr.passportPremade}</span>
            </button>
            <button
              type="button"
              onClick={() => setSizeMode('custom')}
              className={`relative py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                sizeMode === 'custom'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {sizeMode === 'custom' && (
                <motion.span
                  layoutId="passport-size-mode"
                  transition={M3_SPRING_FAST_SPATIAL}
                  className="hc-accent-bg absolute inset-0 rounded-full shadow-xs"
                />
              )}
              <span className="relative z-10">{tr.passportCustom}</span>
            </button>
          </div>
        </div>

        {/* Premade Templates vs Custom Dimension Inputs */}
        {sizeMode === 'premade' ? (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country or size (e.g. Nepal, 2x2)..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-full border border-slate-200 dark:border-slate-700 bg-transparent"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['All', 'Popular', 'Asia', 'Americas', 'Europe & Gulf'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`m3-morph-btn px-2.5 py-1 text-[10px] font-semibold border cursor-pointer ${
                    regionFilter === reg
                      ? 'hc-accent-bg'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
              {filteredTemplates.map((tpl) => {
                const active = activeTemplateId === tpl.id && sizeMode === 'premade';
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`m3-morph-tile w-full text-left p-2.5 border transition-colors cursor-pointer ${
                      active
                        ? 'hc-accent-soft'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {tpl.label}
                      </span>
                      <span className="hc-accent-text font-mono text-[10px] shrink-0 tabular-nums">
                        {tpl.width}×{tpl.height} {tpl.unit}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {tpl.country} · {tpl.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Width ({photoCfg.photoUnit})
                <input
                  type="number"
                  min={1}
                  step={photoCfg.photoUnit === 'px' ? 10 : 0.5}
                  value={photoCfg.photoWidth}
                  onChange={(e) =>
                    updatePhotoCfg('photoWidth', Math.max(0.5, Number(e.target.value) || 1))
                  }
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Height ({photoCfg.photoUnit})
                <input
                  type="number"
                  min={1}
                  step={photoCfg.photoUnit === 'px' ? 10 : 0.5}
                  value={photoCfg.photoHeight}
                  onChange={(e) =>
                    updatePhotoCfg('photoHeight', Math.max(0.5, Number(e.target.value) || 1))
                  }
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Unit
                <select
                  value={photoCfg.photoUnit}
                  onChange={(e) => {
                    const nextUnit = e.target.value as UnitType;
                    const nextW = convertFromPixels(pack.photoPxW, nextUnit, photoCfg.dpi);
                    const nextH = convertFromPixels(pack.photoPxH, nextUnit, photoCfg.dpi);
                    setPhotoCfg((prev) => ({
                      ...prev,
                      photoUnit: nextUnit,
                      photoWidth: nextW,
                      photoHeight: nextH,
                    }));
                  }}
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="mm">mm</option>
                  <option value="in">in</option>
                  <option value="cm">cm</option>
                  <option value="px">px</option>
                </select>
              </label>

              <label className="text-xs text-slate-600 dark:text-slate-300">
                DPI
                <select
                  value={photoCfg.dpi}
                  onChange={(e) => updatePhotoCfg('dpi', Number(e.target.value) as DpiSetting)}
                  className="mt-1 w-full px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {[150, 200, 300, 600].map((d) => (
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
                    setPhotoCfg((prev) => ({
                      ...prev,
                      photoWidth: prev.photoHeight,
                      photoHeight: prev.photoWidth,
                    }))
                  }
                  className="w-full py-1.5 px-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Swap</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Print Sheet Packing Options */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr.passportSheetTitle}
            </h3>
            <span className="hc-accent-text font-mono text-[11px] tabular-nums">
              {pack.placedCount} {pack.placedCount === 1 ? 'copy' : 'copies'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PASSPORT_SHEET_PRESETS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => handleSelectSheetPreset(sp.id)}
                className={`px-2 py-1.5 text-[11px] font-semibold rounded-lg border text-left truncate cursor-pointer ${
                  sheetCfg.presetId === sp.id
                    ? 'hc-accent-bg'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
                title={sp.note}
              >
                {sp.label}
              </button>
            ))}
          </div>

          {sheetCfg.presetId === 'custom' && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <label className="text-[11px] text-slate-600 dark:text-slate-400">
                W
                <input
                  type="number"
                  min={1}
                  step={0.5}
                  value={sheetCfg.sheetWidth}
                  onChange={(e) =>
                    updateSheetCfg('sheetWidth', Math.max(1, Number(e.target.value) || 4))
                  }
                  className="mt-0.5 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
                />
              </label>
              <label className="text-[11px] text-slate-600 dark:text-slate-400">
                H
                <input
                  type="number"
                  min={1}
                  step={0.5}
                  value={sheetCfg.sheetHeight}
                  onChange={(e) =>
                    updateSheetCfg('sheetHeight', Math.max(1, Number(e.target.value) || 4))
                  }
                  className="mt-0.5 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
                />
              </label>
              <label className="text-[11px] text-slate-600 dark:text-slate-400">
                Unit
                <select
                  value={sheetCfg.sheetUnit}
                  onChange={(e) => updateSheetCfg('sheetUnit', e.target.value as UnitType)}
                  className="mt-0.5 w-full px-1.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="in">in</option>
                  <option value="mm">mm</option>
                  <option value="cm">cm</option>
                  <option value="px">px</option>
                </select>
              </label>
            </div>
          )}

          {sheetCfg.presetId !== 'single' && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetCfg.autoCopies}
                    onChange={(e) => updateSheetCfg('autoCopies', e.target.checked)}
                  />
                  <span>Auto-fill max copies ({pack.maxCapacity})</span>
                </label>
              </div>

              {!sheetCfg.autoCopies && (
                <label className="block text-xs text-slate-600 dark:text-slate-300">
                  Copies on Sheet ({pack.placedCount} / {pack.maxCapacity})
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, pack.maxCapacity)}
                    value={Math.min(pack.maxCapacity, sheetCfg.copies)}
                    onChange={(e) => updateSheetCfg('copies', Number(e.target.value))}
                    className="studio-slider w-full mt-1"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-600 dark:text-slate-400">
                  Gap ({sheetCfg.gapMm} mm)
                  <input
                    type="range"
                    min={0}
                    max={15}
                    step={0.5}
                    value={sheetCfg.gapMm}
                    onChange={(e) => updateSheetCfg('gapMm', Number(e.target.value))}
                    className="studio-slider w-full mt-1"
                  />
                </label>
                <label className="text-[11px] text-slate-600 dark:text-slate-400">
                  Margin ({sheetCfg.marginMm} mm)
                  <input
                    type="range"
                    min={0}
                    max={25}
                    step={1}
                    value={sheetCfg.marginMm}
                    onChange={(e) => updateSheetCfg('marginMm', Number(e.target.value))}
                    className="studio-slider w-full mt-1"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetCfg.showCutMarks}
                    onChange={(e) => updateSheetCfg('showCutMarks', e.target.checked)}
                  />
                  <Scissors className="w-3 h-3 text-slate-500" />
                  <span>Cut Marks</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoCfg.outlineBorder}
                    onChange={(e) => updatePhotoCfg('outlineBorder', e.target.checked)}
                  />
                  <span>Outline</span>
                </label>
              </div>
            </div>
          )}
        </div>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Portrait Photo Source Picker */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Portrait Source
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLoadSamples}
                className="hc-accent-text text-[11px] font-medium hover:underline cursor-pointer"
              >
                + Samples
              </button>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="hc-accent-bg inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold hover:opacity-90 rounded cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>{tr.selectFiles}</span>
              </button>
            </div>
          </div>

          <input
            ref={uploadRef}
            type="file"
            accept="image/*,.tif,.tiff"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length) {
                setWaitingNewUpload(true);
                onFilesSelected(files);
              }
              e.target.value = '';
            }}
          />

          {photos.length === 0 ? (
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              className="w-full py-6 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center hover:border-blue-500 transition-colors cursor-pointer"
            >
              <ImageIcon className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Upload a portrait photo
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">JPG, PNG, WebP, TIFF</p>
            </button>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
              {photos.map((p) => {
                const selected = activePhoto?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setWaitingNewUpload(false);
                      setSelectedPhotoId(p.id);
                    }}
                    className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                      selected
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                    }`}
                  >
                    <img
                      src={p.thumbUrl}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Center Stage: Interactive Biometric Cropper / Print Sheet Preview */}
      <main
        className={`hc-stage ${
          mobilePane === 'stage' ? 'flex-1 flex flex-col' : 'hidden'
        } lg:flex lg:flex-1 lg:flex-col min-w-0 min-h-0 overflow-hidden`}
      >
        {/* Sub-Toolbar */}
        <div className="hc-panel h-11 shrink-0 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="m3-nav-track flex items-center p-0.5">
              <button
                type="button"
                onClick={() => setStageView('crop')}
                className={`relative inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full cursor-pointer whitespace-nowrap ${
                  stageView === 'crop'
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {stageView === 'crop' && (
                  <motion.span
                    layoutId="passport-stage-view"
                    transition={M3_SPRING_FAST_SPATIAL}
                    className="hc-accent-bg absolute inset-0 rounded-full shadow-xs"
                  />
                )}
                <UserCheck className="w-3 h-3 relative z-10" />
                <span className="relative z-10">{tr.passportSingleView}</span>
              </button>
              <button
                type="button"
                onClick={() => setStageView('sheet')}
                className={`relative inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full cursor-pointer whitespace-nowrap ${
                  stageView === 'sheet'
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {stageView === 'sheet' && (
                  <motion.span
                    layoutId="passport-stage-view"
                    transition={M3_SPRING_FAST_SPATIAL}
                    className="hc-accent-bg absolute inset-0 rounded-full shadow-xs"
                  />
                )}
                <Grid className="w-3 h-3 relative z-10" />
                <span className="relative z-10">{tr.passportSheetView} ({pack.placedCount}×)</span>
              </button>
            </div>

            {stageView === 'crop' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowGuides((v) => !v)}
                  className={`m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                    showGuides
                      ? 'hc-accent-soft hc-accent-text'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span>{tr.guides}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updatePhotoCfg('rotation', photoCfg.rotation - 90)}
                  title="Rotate -90°"
                  className="m3-morph-btn p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updatePhotoCfg('rotation', photoCfg.rotation + 90)}
                  title="Rotate +90°"
                  className="m3-morph-btn p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updatePhotoCfg('flipX', !photoCfg.flipX)}
                  title="Flip Horizontal"
                  className={`m3-morph-btn p-1.5 border cursor-pointer ${
                    photoCfg.flipX
                      ? 'hc-accent-soft hc-accent-text'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {formatPhysicalDims(photoCfg.photoWidth, photoCfg.photoHeight, photoCfg.photoUnit, photoCfg.dpi)} ·{' '}
            {photoCfg.dpi} DPI
          </span>
        </div>

        {/* Center Viewport */}
        <div
          ref={stageContainerRef}
          className="flex-1 overflow-auto flex p-4 sm:p-6"
        >
          <div className="m-auto flex flex-col items-center gap-3 max-w-full">
          {stageView === 'crop' ? (
            <>
              <div
                onMouseDown={handleStageMouseDown}
                onTouchStart={handleStageTouchStart}
                onWheel={(e) => {
                  if (!activePhoto) return;
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 0.08 : -0.08;
                  updatePhotoCfg(
                    'zoom',
                    Math.max(0.5, Math.min(3.5, Number((photoCfg.zoom + delta).toFixed(2))))
                  );
                }}
                style={{
                  width: `${clampedFrameW}px`,
                  height: `${clampedFrameH}px`,
                  backgroundColor: photoCfg.bgColor || '#FFFFFF',
                }}
                className="relative shadow-2xl ring-1 ring-slate-900/15 dark:ring-white/15 overflow-hidden select-none cursor-grab active:cursor-grabbing shrink-0 touch-none"
              >
                {activePhoto ? (
                  <div
                    style={{ height: `${imgAreaH}px` }}
                    className="relative w-full overflow-hidden pointer-events-none"
                  >
                    <img
                      src={activePhoto.originalUrl || activePhoto.thumbUrl}
                      alt={activePhoto.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        width: `${imgBaseW}px`,
                        height: `${imgBaseH}px`,
                        maxWidth: 'none',
                        maxHeight: 'none',
                        transform: `translate(-50%, -50%) translate(${photoCfg.panX * clampedFrameW * 0.45}px, ${
                          photoCfg.panY * imgAreaH * 0.45
                        }px) rotate(${photoCfg.rotation}deg) scale(${photoCfg.zoom}) scaleX(${
                          photoCfg.flipX ? -1 : 1
                        })`,
                        filter: `brightness(${photoCfg.brightness}%) contrast(${photoCfg.contrast}%) saturate(${photoCfg.saturation}%) hue-rotate(${hueFilter}deg)`,
                      }}
                      className="pointer-events-none select-none"
                    />
                    {photoCfg.warmth !== 0 && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor:
                            photoCfg.warmth > 0
                              ? `rgba(245, 158, 11, ${(photoCfg.warmth / 50) * 0.12})`
                              : `rgba(59, 130, 246, ${(Math.abs(photoCfg.warmth) / 50) * 0.12})`,
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-500">
                    <ImageIcon className="w-8 h-8 mb-2 opacity-60" />
                    <p className="text-xs font-semibold">Select or upload a portrait photo</p>
                    <p className="text-[11px] mt-1 opacity-75">
                      Use the Size &amp; Sheet panel to upload a photo or load a sample portrait.
                    </p>
                  </div>
                )}

                {/* Optional Name & Date Bottom Strip */}
                {hasNameStrip && (
                  <div
                    style={{ height: `${stripPreviewH}px` }}
                    className="absolute inset-x-0 bottom-0 bg-white border-t border-slate-200 flex items-center justify-center px-2 pointer-events-none z-20"
                  >
                    <span className="text-xs font-bold tracking-wide text-slate-900 truncate">
                      {photoCfg.nameStripText}
                    </span>
                  </div>
                )}

                {/* Biometric Head & Eye Alignment Guides (visual aid only, not exported) */}
                {showGuides && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none z-30"
                  >
                    {/* Center Vertical Axis */}
                    <line
                      x1="50"
                      y1="0"
                      x2="50"
                      y2="100"
                      stroke="rgba(37,99,235,0.45)"
                      strokeWidth="0.6"
                      strokeDasharray="2 2"
                    />
                    {/* Top Crown Line */}
                    <line
                      x1="12"
                      y1="10"
                      x2="88"
                      y2="10"
                      stroke="rgba(16,185,129,0.75)"
                      strokeWidth="0.7"
                      strokeDasharray="2 1.5"
                    />
                    {/* Eye Band */}
                    <line
                      x1="15"
                      y1="42"
                      x2="85"
                      y2="42"
                      stroke="rgba(37,99,235,0.55)"
                      strokeWidth="0.6"
                      strokeDasharray="1.5 1.5"
                    />
                    {/* Chin Line */}
                    <line
                      x1="20"
                      y1="72"
                      x2="80"
                      y2="72"
                      stroke="rgba(16,185,129,0.75)"
                      strokeWidth="0.7"
                      strokeDasharray="2 1.5"
                    />
                    {/* Head Oval Zone */}
                    <ellipse
                      cx="50"
                      cy="41"
                      rx="23"
                      ry="29"
                      fill="none"
                      stroke="rgba(37,99,235,0.7)"
                      strokeWidth="0.8"
                      strokeDasharray="2.5 2"
                    />
                  </svg>
                )}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Drag photo to center face inside the oval · Scroll wheel to zoom · Head guides are hidden from exports
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 max-w-full">
              {sheetPreviewUrl ? (
                <img
                  src={sheetPreviewUrl}
                  alt="Passport Print Sheet Preview"
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[62dvh] object-contain shadow-2xl ring-1 ring-slate-900/15 dark:ring-white/15 bg-white"
                />
              ) : (
                <div className="h-72 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  <span>Rendering print sheet...</span>
                </div>
              )}
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums text-center">
                {sheetCfg.presetId === 'single'
                  ? `Single Photo · ${pack.photoPxW} × ${pack.photoPxH} px`
                  : `${pack.placedCount} copies (${pack.cols}×${pack.rows}) on ${sheetCfg.sheetWidth}×${sheetCfg.sheetHeight} ${sheetCfg.sheetUnit} · ${pack.sheetPxW}×${pack.sheetPxH} px`}
              </p>
            </div>
          )}
          </div>
        </div>
      </main>

      {/* Right Column: Alignment, Studio Background Color, BG Remover, Portrait Polish & Export */}
      <aside
        className={`hc-panel ${
          mobilePane === 'style' ? 'flex-1 flex flex-col' : 'hidden'
        } lg:flex lg:flex-col lg:w-72 xl:w-80 lg:h-full overflow-y-auto bg-white dark:bg-[#111827] lg:border-l border-slate-200 dark:border-slate-800 p-4 space-y-5 shrink-0`}
      >
        {/* 1. Zoom & Straighten */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Position &amp; Straighten
            </h3>
            <button
              type="button"
              onClick={() =>
                setPhotoCfg((prev) => ({
                  ...prev,
                  zoom: 1,
                  panX: 0,
                  panY: 0,
                  rotation: 0,
                  flipX: false,
                }))
              }
              className="hc-accent-text text-[11px] font-medium hover:underline cursor-pointer"
            >
              {tr.resetLabel}
            </button>
          </div>

          <label className="block text-xs text-slate-700 dark:text-slate-300">
            <div className="flex justify-between mb-1">
              <span className="inline-flex items-center gap-1">
                <ZoomIn className="w-3 h-3" /> {tr.zoomLabel}
              </span>
              <span className="font-mono text-slate-500 tabular-nums">{photoCfg.zoom.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={3.5}
              step={0.02}
              value={photoCfg.zoom}
              onChange={(e) => updatePhotoCfg('zoom', Number(e.target.value))}
              className="studio-slider w-full"
            />
          </label>

          <label className="block text-xs text-slate-700 dark:text-slate-300">
            <div className="flex justify-between mb-1">
              <span>{tr.rotationLabel}</span>
              <span className="font-mono text-slate-500 tabular-nums">{photoCfg.rotation}°</span>
            </div>
            <input
              type="range"
              min={-15}
              max={15}
              step={0.5}
              value={photoCfg.rotation}
              onChange={(e) => updatePhotoCfg('rotation', Number(e.target.value))}
              className="studio-slider w-full"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.panLabel} X ({Math.round(photoCfg.panX * 100)}%)
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={photoCfg.panX}
                onChange={(e) => updatePhotoCfg('panX', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.panLabel} Y ({Math.round(photoCfg.panY * 100)}%)
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={photoCfg.panY}
                onChange={(e) => updatePhotoCfg('panY', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
          </div>
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* 2. Background Color & Background Remover */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Studio Background
            </h3>
            <input
              type="color"
              value={photoCfg.bgColor}
              onChange={(e) => updatePhotoCfg('bgColor', e.target.value)}
              className="w-7 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              title="Custom Background Color"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PASSPORT_BG_SWATCHES.map((sw) => (
              <button
                key={sw.hex}
                type="button"
                onClick={() => updatePhotoCfg('bgColor', sw.hex)}
                title={sw.label}
                style={{ backgroundColor: sw.hex }}
                className={`w-7 h-7 rounded-md border-2 cursor-pointer transition-transform ${
                  photoCfg.bgColor.toUpperCase() === sw.hex
                    ? 'border-blue-600 scale-105'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              />
            ))}
          </div>

          {activePhoto && (
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="block text-[11px] text-slate-600 dark:text-slate-300">
                BG Tolerance ({bgTolerance})
                <input
                  type="range"
                  min={10}
                  max={80}
                  value={bgTolerance}
                  onChange={(e) => setBgTolerance(Number(e.target.value))}
                  className="studio-slider w-full mt-1"
                />
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={isProcessingPhoto}
                  onClick={() =>
                    onRemovePhotoBg(activePhoto.id, 'local', 'edge-flood', bgTolerance, '#00FF00')
                  }
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:opacity-90 rounded cursor-pointer"
                >
                  {isProcessingPhoto ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Eraser className="w-3 h-3 hc-accent-text" />
                  )}
                  <span>{tr.passportRemoveBg}</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessingPhoto}
                  onClick={() =>
                    onRemovePhotoBg(activePhoto.id, 'online', 'edge-flood', bgTolerance, '#00FF00')
                  }
                  className="hc-accent-bg inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold hover:opacity-90 disabled:opacity-50 rounded cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI Cutout</span>
                </button>
              </div>
            </div>
          )}
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* 3. Portrait Tone & Name/Date Strip */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tone &amp; ID Label
            </h3>
            {activePhoto && (
              <button
                type="button"
                disabled={isProcessingPhoto}
                onClick={() => onEnhancePhoto(activePhoto.id, defaultAiEngine)}
                className="hc-accent-text inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{tr.passportEnhance}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.brightnessLabel} ({photoCfg.brightness}%)
              <input
                type="range"
                min={70}
                max={130}
                value={photoCfg.brightness}
                onChange={(e) => updatePhotoCfg('brightness', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.contrastLabel} ({photoCfg.contrast}%)
              <input
                type="range"
                min={70}
                max={135}
                value={photoCfg.contrast}
                onChange={(e) => updatePhotoCfg('contrast', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr.saturationLabel} ({photoCfg.saturation}%)
              <input
                type="range"
                min={50}
                max={150}
                value={photoCfg.saturation}
                onChange={(e) => updatePhotoCfg('saturation', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
            <label className="text-[11px] text-slate-600 dark:text-slate-400">
              Warmth ({photoCfg.warmth})
              <input
                type="range"
                min={-30}
                max={30}
                value={photoCfg.warmth}
                onChange={(e) => updatePhotoCfg('warmth', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={photoCfg.showNameStrip}
                onChange={(e) => updatePhotoCfg('showNameStrip', e.target.checked)}
              />
              <span>Print Name &amp; Date Strip</span>
            </label>
            {photoCfg.showNameStrip && (
              <input
                type="text"
                value={photoCfg.nameStripText}
                onChange={(e) => updatePhotoCfg('nameStripText', e.target.value)}
                placeholder="NAME · DD-MM-YYYY"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
              />
            )}
          </div>
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* 4. Export & Send to Collage */}
        <section className="space-y-2.5 pb-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Print-Ready Export
            </span>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              className="px-2 py-1 text-[11px] font-mono uppercase rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="jpeg">JPEG</option>
              <option value="png">PNG</option>
              <option value="webp">WebP</option>
              <option value="tiff">TIFF</option>
            </select>
          </div>

          {exportNotice && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2 text-[11px] text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{exportNotice}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!activePhoto || isExporting}
            onClick={() => handleDownloadPassport('single')}
            className="m3-morph-btn hc-soft w-full py-2 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90 disabled:opacity-45 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 hc-accent-text" />
            <span>{tr.passportDownloadSingle} ({pack.photoPxW}×{pack.photoPxH})</span>
          </button>

          {sheetCfg.presetId !== 'single' && (
            <button
              type="button"
              disabled={!activePhoto || isExporting}
              onClick={() => handleDownloadPassport('sheet')}
              className="m3-morph-btn hc-accent-bg w-full py-2.5 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer shadow-sm"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{tr.passportDownloadSheet} ({pack.placedCount}×)</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              disabled={!activePhoto || isExporting}
              onClick={() => handleSendToCollage('single', true)}
              className="m3-morph-btn py-1.5 px-2 text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <LayoutGrid className="w-3 h-3 hc-accent-text" />
              <span>{tr.passportSendCollage}</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToCollage}
              className="m3-morph-btn py-1.5 px-2 text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {tr.toCollage}
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
