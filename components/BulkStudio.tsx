'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { M3_SPRING_FAST_SPATIAL } from '@/lib/m3-expressive';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eraser,
  FileArchive,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DpiSetting, MAX_PHOTOS, PhotoAsset } from '@/lib/types';
import {
  BulkProcessedItem,
  BulkSettings,
  DEFAULT_BULK_SETTINGS,
  packageBulkZip,
  processSingleBulkImage,
} from '@/lib/bulk-processor';
import { formatBytes } from '@/lib/dpi-metadata';
import { EXPORT_FORMATS, supportsAvifExport } from '@/lib/image-codecs';
import { LocalBgRemoveMode } from '@/lib/photo-enhancer';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface BulkStudioProps {
  photos: PhotoAsset[];
  onFilesSelected: (files: File[]) => void;
  onRemovePhoto: (id: string) => void;
  onLoadSamples: () => void;
  onSwitchToCollage: () => void;
  t?: TranslationStrings;
}

export default function BulkStudio({
  photos,
  onFilesSelected,
  onRemovePhoto,
  onLoadSamples,
  onSwitchToCollage,
  t,
}: BulkStudioProps) {
  const tr = t || getTranslations('en');
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);

  const [settings, setSettings] = useState<BulkSettings>(DEFAULT_BULK_SETTINGS);
  const [results, setResults] = useState<BulkProcessedItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mobileTab, setMobileTab] = useState<'queue' | 'settings'>('queue');
  const resultsRef = useRef<BulkProcessedItem[]>([]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      resultsRef.current.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    };
  }, []);

  const availableFormats = EXPORT_FORMATS.filter(
    (f) => f.id !== 'avif' || supportsAvifExport()
  );
  const activeFormatInfo =
    availableFormats.find((f) => f.id === settings.format) || availableFormats[0];

  const updateSetting = <K extends keyof BulkSettings>(key: K, value: BulkSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleRunBatch = async () => {
    if (photos.length === 0) return;
    setIsProcessing(true);
    setBatchError(null);
    setProgress({ done: 0, total: photos.length });

    results.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    const processed: BulkProcessedItem[] = [];
    let firstErr: string | null = null;

    for (let i = 0; i < photos.length; i++) {
      try {
        const item = await processSingleBulkImage(photos[i], i, settings);
        processed.push(item);
      } catch (err) {
        if (!firstErr) {
          firstErr = err instanceof Error ? err.message : 'Batch processing error.';
        }
      }
      setProgress({ done: i + 1, total: photos.length });
      if (i % 2 === 1) await new Promise((r) => setTimeout(r, 0));
    }

    if (firstErr) setBatchError(firstErr);
    setResults(processed);
    setIsProcessing(false);
    setProgress(null);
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

  const handleDownloadZip = async () => {
    if (results.length === 0) return;
    const zipBlob = await packageBulkZip(results);
    triggerDownload(zipBlob, `HereCollage_Bulk_${results.length}_Images.zip`);
  };

  const totalInputBytes = photos.reduce((acc, p) => acc + p.size, 0);
  const totalOutputBytes = results.reduce((acc, r) => acc + r.outputSize, 0);

  return (
    <div className="hc-stage flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Mobile/Tablet View Toggle (<lg) */}
      <div className="hc-panel lg:hidden shrink-0 px-3 py-2 border-b">
        <div className="m3-nav-track grid grid-cols-2 gap-1 p-1">
          <button
            type="button"
            onClick={() => setMobileTab('queue')}
            className={`relative py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
              mobileTab === 'queue'
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {mobileTab === 'queue' && (
              <motion.span
                layoutId="bulk-mobile-tab"
                transition={M3_SPRING_FAST_SPATIAL}
                className="hc-neu-card absolute inset-0 rounded-full border"
              />
            )}
            <span className="relative z-10">{tr.tabPhotos} ({photos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('settings')}
            className={`relative py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
              mobileTab === 'settings'
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {mobileTab === 'settings' && (
              <motion.span
                layoutId="bulk-mobile-tab"
                transition={M3_SPRING_FAST_SPATIAL}
                className="hc-neu-card absolute inset-0 rounded-full border"
              />
            )}
            <span className="relative z-10">{tr.settings}</span>
          </button>
        </div>
      </div>

      {/* Left Settings Panel */}
      <aside
        className={`hc-panel ${
          mobileTab === 'settings' ? 'flex-1 flex flex-col' : 'hidden'
        } lg:flex lg:flex-col w-full lg:w-72 xl:w-84 shrink-0 lg:border-r overflow-y-auto p-3.5 sm:p-5 space-y-5`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {tr.bulkTitle}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {tr.bulkSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToCollage}
            className="hc-accent-text text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap"
          >
            {tr.toCollage}
          </button>
        </div>

        {/* 1. Resize */}
        <section className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {tr.bulkResizeSection}
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['original', 'Original'],
                ['dimensions', 'Exact px'],
                ['percent', 'Scale %'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => updateSetting('resizeMode', m)}
                className={`m3-morph-btn py-1.5 text-[11px] font-semibold border cursor-pointer ${
                  settings.resizeMode === m
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {settings.resizeMode === 'dimensions' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-600 dark:text-slate-300">
                  Width (px)
                  <input
                    type="number"
                    min={16}
                    max={12000}
                    value={settings.targetWidth}
                    onChange={(e) =>
                      updateSetting('targetWidth', Math.max(16, Number(e.target.value) || 16))
                    }
                    className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                </label>
                <label className="text-[11px] text-slate-600 dark:text-slate-300">
                  Height (px)
                  <input
                    type="number"
                    min={16}
                    max={12000}
                    value={settings.targetHeight}
                    onChange={(e) =>
                      updateSetting('targetHeight', Math.max(16, Number(e.target.value) || 16))
                    }
                    className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['contain', 'Fit Ratio'],
                    ['cover', 'Fill Crop'],
                    ['stretch', 'Exact'],
                  ] as const
                ).map(([fm, label]) => (
                  <button
                    key={fm}
                    type="button"
                    onClick={() => updateSetting('fitMode', fm)}
                    className={`py-1 text-[11px] rounded border cursor-pointer ${
                      settings.fitMode === fm
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {settings.resizeMode === 'percent' && (
            <label className="block text-xs text-slate-600 dark:text-slate-300">
              Scale ({settings.scalePercent}%)
              <input
                type="range"
                min={10}
                max={200}
                value={settings.scalePercent}
                onChange={(e) => updateSetting('scalePercent', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
          )}

          <label className="block text-xs text-slate-600 dark:text-slate-300">
            {tr.aspectRatioLabel}
            <select
              value={settings.cropRatio}
              onChange={(e) => updateSetting('cropRatio', e.target.value as BulkSettings['cropRatio'])}
              className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="original">Keep Original Aspect Ratio</option>
              <option value="1:1">Square (1:1)</option>
              <option value="4:5">Portrait (4:5)</option>
              <option value="3:4">Portrait (3:4)</option>
              <option value="4:3">Landscape (4:3)</option>
              <option value="16:9">Widescreen (16:9)</option>
            </select>
          </label>
        </section>

        {/* 2. Format, Quality, DPI, Rename */}
        <section className="space-y-2.5 pt-3 border-t border-slate-200/70 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {tr.bulkFormatSection}
          </p>

          <div className="grid grid-cols-4 gap-1">
            {availableFormats.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => updateSetting('format', fmt.id)}
                className={`py-1.5 text-[11px] font-bold uppercase rounded-lg border cursor-pointer ${
                  settings.format === fmt.id
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
                title={fmt.note}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {activeFormatInfo.supportsQuality && (
            <label className="block text-xs text-slate-600 dark:text-slate-300">
              Compression Quality ({settings.quality}%)
              <input
                type="range"
                min={10}
                max={100}
                value={settings.quality}
                onChange={(e) => updateSetting('quality', Number(e.target.value))}
                className="studio-slider w-full mt-1"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              DPI Metadata
              <select
                value={settings.dpi}
                onChange={(e) => updateSetting('dpi', Number(e.target.value) as DpiSetting)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {[72, 150, 200, 300, 600].map((d) => (
                  <option key={d} value={d}>
                    {d} DPI
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Rename Pattern
              <input
                type="text"
                value={settings.renamePattern}
                onChange={(e) => updateSetting('renamePattern', e.target.value)}
                placeholder="{name}_{index}"
                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
              />
            </label>
          </div>
          <p className="text-[10px] text-slate-500">
            Tokens: <code className="font-mono">{'{name}'}</code>,{' '}
            <code className="font-mono">{'{index}'}</code>,{' '}
            <code className="font-mono">{'{w}'}</code>,{' '}
            <code className="font-mono">{'{h}'}</code>
          </p>
        </section>

        {/* 3. Background Removal (Local & Online) + Photo Enhancer */}
        <section className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {tr.bulkEffectsSection}
          </p>

          {/* BG Removal Engine */}
          <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
              <Eraser className="w-3.5 h-3.5 text-blue-600" />
              <span>Background Remover</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['none', 'Off'],
                  ['local', 'Local'],
                  ['online', 'Online AI'],
                ] as const
              ).map(([eng, label]) => (
                <button
                  key={eng}
                  type="button"
                  onClick={() => updateSetting('bgRemoveEngine', eng)}
                  className={`py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                    settings.bgRemoveEngine === eng
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {settings.bgRemoveEngine === 'local' && (
              <div className="space-y-2 pt-1">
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
                      onClick={() => updateSetting('localBgMode', m)}
                      className={`py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                        settings.localBgMode === m
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-600'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex-1 text-[11px] text-slate-600 dark:text-slate-300">
                    Tolerance ({settings.bgTolerance})
                    <input
                      type="range"
                      min={8}
                      max={95}
                      value={settings.bgTolerance}
                      onChange={(e) => updateSetting('bgTolerance', Number(e.target.value))}
                      className="studio-slider w-full mt-0.5"
                    />
                  </label>
                  {settings.localBgMode === 'chroma-key' && (
                    <input
                      type="color"
                      value={settings.chromaColor}
                      onChange={(e) => updateSetting('chromaColor', e.target.value)}
                      className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Photo Enhancer Toggles */}
          <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Photo Enhancer</span>
            </div>
            <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <span>Local Auto-Tone &amp; Contrast</span>
              <input
                type="checkbox"
                checked={settings.autoEnhance}
                onChange={(e) => {
                  updateSetting('autoEnhance', e.target.checked);
                  if (e.target.checked) updateSetting('enhanceOnline', false);
                }}
                className="rounded border-slate-300 text-blue-600"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <span>Online AI Calibration</span>
              <input
                type="checkbox"
                checked={settings.enhanceOnline}
                onChange={(e) => {
                  updateSetting('enhanceOnline', e.target.checked);
                  if (e.target.checked) updateSetting('autoEnhance', false);
                }}
                className="rounded border-slate-300 text-blue-600"
              />
            </label>
          </div>

          {/* Detailed Sliders */}
          <div className="space-y-2">
            {(
              [
                ['brightness', 'Brightness', 50, 150],
                ['contrast', 'Contrast', 50, 150],
                ['saturation', 'Saturation', 0, 200],
                ['vibrance', 'Vibrance', -50, 100],
                ['clarity', 'Clarity', 0, 100],
                ['warmth', 'Warmth', -50, 50],
                ['sharpness', 'Sharpness', 0, 100],
                ['denoise', 'Denoise', 0, 100],
                ['grayscale', 'Grayscale', 0, 100],
                ['sepia', 'Sepia', 0, 100],
              ] as [keyof BulkSettings, string, number, number][]
            ).map(([k, label, min, max]) => (
              <label key={k} className="block text-[11px] text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span>{label}</span>
                  <span className="font-mono tabular-nums">{String(settings[k])}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={Number(settings[k])}
                  onChange={(e) => updateSetting(k, Number(e.target.value) as never)}
                  className="studio-slider w-full mt-0.5"
                />
              </label>
            ))}
          </div>
        </section>

        <button
          type="button"
          disabled={photos.length === 0 || isProcessing}
          onClick={handleRunBatch}
          className="m3-morph-btn hc-accent-bg w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer shadow-sm"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                Processing {progress?.done}/{progress?.total}...
              </span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>{tr.processImages} ({photos.length})</span>
            </>
          )}
        </button>
      </aside>

      {/* Right Workspace: Input Queue + Output Grid */}
      <main
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length) onFilesSelected(files);
        }}
        className={`${
          mobileTab === 'queue' ? 'flex-1' : 'hidden'
        } lg:block lg:flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 transition-colors ${
          isDragging ? 'hc-accent-soft' : ''
        }`}
      >
        {/* Top Action Bar */}
        <div className="hc-neu-card m3-surface-card flex flex-wrap items-center justify-between gap-4 p-4 border">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{tr.selectFiles} ({photos.length}/{MAX_PHOTOS})</span>
            </button>
            <button
              type="button"
              onClick={() => folderRef.current?.click()}
              className="m3-morph-btn hc-soft border inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{tr.folder}</span>
            </button>
            {photos.length === 0 && (
              <button
                type="button"
                onClick={onLoadSamples}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {tr.trySamplePhotos}
              </button>
            )}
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
          </div>

          {results.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                {formatBytes(totalInputBytes)} → {formatBytes(totalOutputBytes)}
              </div>
              <button
                type="button"
                onClick={handleDownloadZip}
                className="m3-morph-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer shadow-sm"
              >
                <FileArchive className="w-4 h-4" />
                <span>{tr.downloadAllZip} ({results.length})</span>
              </button>
            </div>
          )}
        </div>

        {batchError && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{batchError}</span>
          </div>
        )}

        {/* Processed Results Section */}
        {results.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Processed Output ({results.length} files ready)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {results.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl overflow-hidden bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col"
                >
                  <div className="aspect-[4/3] checkerboard-bg overflow-hidden flex items-center justify-center p-2">
                    <img
                      src={item.previewUrl}
                      alt={item.outputName}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="p-3 space-y-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {item.outputName}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.width}×{item.height} · {formatBytes(item.outputSize)}
                    </p>
                    {item.note && (
                      <p className="text-[10px] text-blue-600 dark:text-blue-400 truncate">
                        {item.note}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => triggerDownload(item.blob, item.outputName)}
                      className="w-full py-1.5 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Source Queue */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Source Queue ({photos.length} photos)
          </h2>

          {photos.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827]">
              <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Drag and drop up to 100 images here
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Convert to TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG, ICO · Set 300/600 DPI · Remove backgrounds (Local &amp; Online AI) · Export as ZIP.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 gap-3">
              {photos.map((p) => (
                <div
                  key={p.id}
                  className="group relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
                >
                  <div className="aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={p.thumbUrl}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-1.5">
                    <p className="text-[10px] font-medium truncate text-slate-800 dark:text-slate-200">
                      {p.name}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 tabular-nums">
                      {p.width}×{p.height}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(p.id)}
                    title="Remove"
                    className="absolute top-1 right-1 p-1 rounded bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
