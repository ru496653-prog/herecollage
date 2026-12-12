'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { m3DialogOverlay, m3DialogSurface } from '@/lib/m3-expressive';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Send,
  Share2,
  Unlock,
  X,
} from 'lucide-react';
import { CollagePage, DpiSetting, PhotoAsset } from '@/lib/types';
import {
  convertToPixels,
  evaluateExportCapability,
  formatBytes,
} from '@/lib/dpi-metadata';
import {
  exportCanvasToBlob,
  exportMultiPagePdfBlob,
  exportTiledZip,
  renderCollageToCanvas,
} from '@/lib/canvas-renderer';
import {
  EXPORT_FORMATS,
  ExportFormat,
  supportsAvifExport,
} from '@/lib/image-codecs';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  page: CollagePage;
  allPages?: CollagePage[];
  photos: PhotoAsset[];
  t?: TranslationStrings;
}

type ExportPresetId =
  | 'native'
  | '1080p'
  | '2k'
  | '4k'
  | '8k'
  | '10k'
  | '12k'
  | 'print300'
  | 'print600'
  | 'custom';

export default function ExportModal({
  isOpen,
  onClose,
  page,
  allPages,
  photos,
  t,
}: ExportModalProps) {
  const tr = t || getTranslations('en');
  const aspect = page.canvas.pixelWidth / Math.max(1, page.canvas.pixelHeight);
  const availableFormats = EXPORT_FORMATS.filter(
    (f) => f.id !== 'avif' || supportsAvifExport()
  );

  const [preset, setPreset] = useState<ExportPresetId>('native');
  const [outW, setOutW] = useState(page.canvas.pixelWidth);
  const [outH, setOutH] = useState(page.canvas.pixelHeight);
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState<ExportFormat>(
    page.background.type === 'transparent' ? 'png' : 'jpeg'
  );
  const [quality, setQuality] = useState(92);
  const [dpi, setDpi] = useState<DpiSetting>(page.canvas.dpi);
  const [includeCropMarks, setIncludeCropMarks] = useState(Boolean(page.printPrep?.showCropMarks));
  const [cmykPrintReady, setCmykPrintReady] = useState(Boolean(page.printPrep?.cmykSoftProof));

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [estimatedBytes, setEstimatedBytes] = useState<number | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [lastExported, setLastExported] = useState<{
    blob: Blob;
    filename: string;
  } | null>(null);
  const [copiedImg, setCopiedImg] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const selectedFormatInfo =
    availableFormats.find((f) => f.id === format) || availableFormats[0];

  const applyPreset = (id: ExportPresetId) => {
    setPreset(id);
    const computeLongSide = (longPx: number) => {
      if (aspect >= 1) {
        return { w: longPx, h: Math.max(1, Math.round(longPx / aspect)) };
      }
      return { w: Math.max(1, Math.round(longPx * aspect)), h: longPx };
    };

    if (id === 'native') {
      setOutW(page.canvas.pixelWidth);
      setOutH(page.canvas.pixelHeight);
      setDpi(page.canvas.dpi);
    } else if (id === '1080p') {
      const s = computeLongSide(1920);
      setOutW(s.w);
      setOutH(s.h);
    } else if (id === '2k') {
      const s = computeLongSide(2560);
      setOutW(s.w);
      setOutH(s.h);
    } else if (id === '4k') {
      const s = computeLongSide(3840);
      setOutW(s.w);
      setOutH(s.h);
    } else if (id === '8k') {
      const s = computeLongSide(7680);
      setOutW(s.w);
      setOutH(s.h);
    } else if (id === '10k') {
      const s = computeLongSide(10240);
      setOutW(s.w);
      setOutH(s.h);
    } else if (id === '12k') {
      const s = computeLongSide(12288);
      setOutW(s.w);
      setOutH(s.h);
    } else if (id === 'print300') {
      setDpi(300);
      if (page.canvas.unit === 'px') {
        const s = computeLongSide(3600);
        setOutW(s.w);
        setOutH(s.h);
      } else {
        setOutW(convertToPixels(page.canvas.width, page.canvas.unit, 300));
        setOutH(convertToPixels(page.canvas.height, page.canvas.unit, 300));
      }
    } else if (id === 'print600') {
      setDpi(600);
      if (page.canvas.unit === 'px') {
        const s = computeLongSide(7200);
        setOutW(s.w);
        setOutH(s.h);
      } else {
        setOutW(convertToPixels(page.canvas.width, page.canvas.unit, 600));
        setOutH(convertToPixels(page.canvas.height, page.canvas.unit, 600));
      }
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const runPreview = async () => {
      setIsGeneratingPreview(true);
      try {
        const previewScale = Math.min(1, 720 / Math.max(1, outW, outH));
        const pw = Math.max(60, Math.round(outW * previewScale));
        const ph = Math.max(60, Math.round(outH * previewScale));
        const canvas = await renderCollageToCanvas(page, photos, {
          targetWidth: pw,
          targetHeight: ph,
          useHighResOriginals: false,
          drawCropMarks: includeCropMarks,
          cmykSoftProof: cmykPrintReady,
          bleedMm: page.printPrep?.bleedMm ?? 3,
          dpi,
        });

        const encodedBlob = await exportCanvasToBlob(canvas, format, quality / 100, dpi);
        // Use browser-renderable preview blob when exporting PDF, TIFF, BMP, SVG, or ICO
        const displayBlob =
          format === 'pdf' || format === 'tiff' || format === 'bmp' || format === 'ico' || format === 'svg'
            ? await exportCanvasToBlob(canvas, 'png', 1, dpi)
            : encodedBlob;

        if (cancelled) return;
        const url = URL.createObjectURL(displayBlob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });

        if (format === 'ico') {
          setEstimatedBytes(encodedBlob.size);
        } else if (format === 'tiff' || format === 'bmp') {
          // Exact uncompressed RGBA size + header
          setEstimatedBytes(outW * outH * 4 + 256);
        } else {
          const areaRatio = (outW * outH) / Math.max(1, pw * ph);
          setEstimatedBytes(Math.round(encodedBlob.size * Math.pow(areaRatio, 0.88)));
        }
      } catch {
        // Ignore preview error
      } finally {
        if (!cancelled) setIsGeneratingPreview(false);
      }
    };
    const t = setTimeout(runPreview, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [isOpen, page, photos, outW, outH, format, quality, dpi, includeCropMarks, cmykPrintReady]);

  if (!isOpen) return null;

  const capability = evaluateExportCapability(outW, outH);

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

  const handleSingleExport = async () => {
    setExportError(null);
    setExportSuccess(null);
    setShareNote(null);
    setIsExporting(true);
    try {
      const canvas = await renderCollageToCanvas(page, photos, {
        targetWidth: outW,
        targetHeight: outH,
        useHighResOriginals: true,
        drawCropMarks: includeCropMarks,
        cmykSoftProof: cmykPrintReady,
        bleedMm: page.printPrep?.bleedMm ?? 3,
        dpi,
      });
      const blob = await exportCanvasToBlob(canvas, format, quality / 100, dpi);
      const ext = selectedFormatInfo.ext;
      const filename = `HereCollage_${outW}x${outH}_${dpi}dpi.${ext}`;
      triggerDownload(blob, filename);
      setLastExported({ blob, filename });
      setExportSuccess(
        `Exported ${format.toUpperCase()} · ${outW.toLocaleString()} × ${outH.toLocaleString()} px (${formatBytes(blob.size)})`
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `${err.message} Try Tiled ZIP Export below for ultra-large dimensions.`
          : 'Browser ran out of canvas memory at this resolution. Use Tiled ZIP Export below.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAllPdf = async () => {
    if (!allPages || allPages.length < 2) return;
    setExportError(null);
    setExportSuccess(null);
    setIsExporting(true);
    try {
      const blob = await exportMultiPagePdfBlob(allPages, photos, dpi, quality / 100, {
        drawCropMarks: includeCropMarks,
        cmykSoftProof: cmykPrintReady,
      });
      const filename = `HereCollage_${allPages.length}pages_${dpi}dpi.pdf`;
      triggerDownload(blob, filename);
      setLastExported({ blob, filename });
      setExportSuccess(
        `Exported ${allPages.length}-page Print PDF (${formatBytes(blob.size)})`
      );
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Multi-page PDF export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const getOrRenderShareBlob = async (): Promise<{ blob: Blob; filename: string }> => {
    if (lastExported) return lastExported;
    const shareMax = Math.min(2048, Math.max(outW, outH));
    const scale = shareMax / Math.max(1, outW, outH);
    const sw = Math.max(200, Math.round(outW * scale));
    const sh = Math.max(200, Math.round(outH * scale));
    const canvas = await renderCollageToCanvas(page, photos, {
      targetWidth: sw,
      targetHeight: sh,
      useHighResOriginals: true,
    });
    const shareFmt =
      format === 'pdf' || format === 'tiff' || format === 'bmp' || format === 'ico' || format === 'svg'
        ? 'png'
        : format;
    const blob = await exportCanvasToBlob(canvas, shareFmt, quality / 100, dpi);
    return {
      blob,
      filename: `HereCollage_${sw}x${sh}.${shareFmt === 'jpeg' ? 'jpg' : shareFmt}`,
    };
  };

  const handleSystemShare = async () => {
    setShareNote(null);
    setExportError(null);
    setIsExporting(true);
    try {
      const { blob, filename } = await getOrRenderShareBlob();
      const file = new File([blob], filename, { type: blob.type || 'image/png' });
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const shareData: ShareData = {
          title: 'HereCollage Creation',
          text: 'Created with HereCollage',
          files: [file],
        };
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share(shareData);
          setShareNote('Shared image directly via system share sheet.');
          return;
        }
        await navigator.share({
          title: 'HereCollage Creation',
          text: `HereCollage export (${outW}×${outH} px)`,
        });
        return;
      }
      setShareNote('System Share Sheet is unavailable in this browser—use Copy Image or WhatsApp/Email below.');
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setShareNote('Could not open native share sheet; use Copy Image to paste directly.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    setShareNote(null);
    setExportError(null);
    setIsExporting(true);
    try {
      const shareMax = Math.min(2048, Math.max(outW, outH));
      const scale = shareMax / Math.max(1, outW, outH);
      const sw = Math.max(200, Math.round(outW * scale));
      const sh = Math.max(200, Math.round(outH * scale));
      const canvas = await renderCollageToCanvas(page, photos, {
        targetWidth: sw,
        targetHeight: sh,
        useHighResOriginals: true,
      });
      const pngBlob = await exportCanvasToBlob(canvas, 'png', 1, dpi);
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
        setCopiedImg(true);
        setTimeout(() => setCopiedImg(false), 3000);
      } else {
        setShareNote('Clipboard image copy is not supported in this browser; please download the file.');
      }
    } catch {
      setShareNote('Clipboard write was blocked—download the image and attach it manually.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleTiledExport = async () => {
    setExportError(null);
    setExportSuccess(null);
    setIsExporting(true);
    setExportProgress(0);
    try {
      const grid = Math.max(2, capability.recommendedTileGrid);
      const zipBlob = await exportTiledZip(
        page,
        photos,
        outW,
        outH,
        grid,
        format,
        quality / 100,
        dpi,
        (pct) => setExportProgress(pct)
      );
      triggerDownload(zipBlob, `HereCollage_${outW}x${outH}_${grid}x${grid}_${format}_tiles.zip`);
      setExportSuccess(
        `Exported ${grid}×${grid} seamless full-resolution ${format.toUpperCase()} tiles (${formatBytes(zipBlob.size)})`
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Tiled export failed due to device memory limit.'
      );
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  return (
    <motion.div
      {...m3DialogOverlay}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <motion.div
        {...m3DialogSurface}
        className="hc-panel m3-modal-surface w-full max-w-4xl max-h-[94dvh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {tr.exportModalTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr.exportModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
          {/* Left: Preview */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="aspect-square rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden p-3 checkerboard-bg">
              {isGeneratingPreview ? (
                <div className="flex flex-col items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin hc-accent-text" />
                  <span>Rendering export preview...</span>
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Export Preview"
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain shadow-md"
                />
              ) : null}
            </div>

            <div className="hc-soft p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Output Resolution</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {format === 'ico' ? '256 × 256 px (Icon)' : `${outW.toLocaleString()} × ${outH.toLocaleString()} px`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Print Density</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                  {dpi} DPI ({(outW / dpi).toFixed(2)} × {(outH / dpi).toFixed(2)} in)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Format Codec</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {selectedFormatInfo.label} ({selectedFormatInfo.note})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Estimated File Size</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                  {estimatedBytes ? `~${formatBytes(estimatedBytes)}` : 'Calculating...'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Resolution Presets
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {(
                  [
                    ['native', 'Canvas Native'],
                    ['1080p', '1080p'],
                    ['2k', '2K'],
                    ['4k', '4K'],
                    ['8k', '8K'],
                    ['10k', '10K'],
                    ['12k', '12K'],
                    ['print300', 'Print 300 DPI'],
                    ['print600', 'Print 600 DPI'],
                    ['custom', 'Custom px'],
                  ] as [ExportPresetId, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => applyPreset(id)}
                    className={`m3-morph-btn px-2 py-2 text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      preset === id
                        ? 'hc-accent-bg'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Pixel Inputs */}
            <div className="grid grid-cols-11 gap-2 items-end">
              <label className="col-span-5 text-xs text-slate-600 dark:text-slate-300">
                Width (px)
                <input
                  type="number"
                  min={100}
                  max={32000}
                  value={outW}
                  onChange={(e) => {
                    const w = Math.max(100, Number(e.target.value) || 100);
                    setPreset('custom');
                    setOutW(w);
                    if (lockAspect) setOutH(Math.max(100, Math.round(w / aspect)));
                  }}
                  className="mt-1 w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
                />
              </label>

              <div className="col-span-1 flex justify-center pb-1.5">
                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  title="Lock Original Aspect Ratio"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {lockAspect ? (
                    <Lock className="w-3.5 h-3.5 text-blue-600" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <label className="col-span-5 text-xs text-slate-600 dark:text-slate-300">
                Height (px)
                <input
                  type="number"
                  min={100}
                  max={32000}
                  value={outH}
                  onChange={(e) => {
                    const h = Math.max(100, Number(e.target.value) || 100);
                    setPreset('custom');
                    setOutH(h);
                    if (lockAspect) setOutW(Math.max(100, Math.round(h * aspect)));
                  }}
                  className="mt-1 w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
                />
              </label>
            </div>

            {/* All Supported File Formats */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Export File Format (TIFF, PNG, JPEG, WebP &amp; More)
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {availableFormats.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormat(fmt.id)}
                    className={`m3-morph-tile px-2.5 py-2 border text-left transition-colors cursor-pointer ${
                      format === fmt.id
                        ? 'hc-accent-bg'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase leading-none">{fmt.label}</p>
                    <p
                      className={`text-[9px] mt-1 truncate ${
                        format === fmt.id ? 'opacity-85' : 'text-slate-400'
                      }`}
                    >
                      {fmt.note}
                    </p>
                  </button>
                ))}
              </div>
              {page.background.type === 'transparent' && !selectedFormatInfo.supportsAlpha && (
                <p className="text-[11px] text-amber-600">
                  Switch to PNG, TIFF, WebP, BMP, or SVG to preserve transparent backgrounds.
                </p>
              )}
            </div>

            {/* DPI & Quality */}
            <div className="grid grid-cols-2 gap-4 items-end">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                DPI Metadata
                <select
                  value={dpi}
                  onChange={(e) => setDpi(Number(e.target.value) as DpiSetting)}
                  className="mt-1.5 w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {[72, 150, 200, 300, 600].map((d) => (
                    <option key={d} value={d}>
                      {d} DPI
                    </option>
                  ))}
                </select>
              </label>

              {selectedFormatInfo.supportsQuality ? (
                <label className="block text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex justify-between mb-1.5">
                    <span className="font-semibold">Compression Quality</span>
                    <span className="font-mono tabular-nums">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              ) : (
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedFormatInfo.label} exports losslessly at 100% pixel fidelity.
                </div>
              )}
            </div>

            {/* Print Production Options */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCropMarks}
                  onChange={(e) => setIncludeCropMarks(e.target.checked)}
                />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Include Print Crop &amp; Trim Marks
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmykPrintReady}
                  onChange={(e) => setCmykPrintReady(e.target.checked)}
                />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  CMYK Press Gamut Conversion
                </span>
              </label>
            </div>

            {/* Honest Memory & Capability Warning */}
            {capability.warning && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-semibold">Resolution &amp; Browser Memory Notice</p>
                  <p className="mt-0.5 leading-relaxed">{capability.warning}</p>
                </div>
              </div>
            )}

            {exportError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                {exportError}
              </div>
            )}

            {exportSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{exportSuccess}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              {capability.supported && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleSingleExport}
                  className="m3-morph-btn hc-accent-bg flex-1 min-w-[190px] py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer shadow-sm"
                >
                  {isExporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    Download {format.toUpperCase()} ({format === 'ico' ? '256×256' : `${outW}×${outH}`})
                  </span>
                </button>
              )}

              {allPages && allPages.length > 1 && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportAllPdf}
                  className="m3-morph-btn hc-soft flex-1 min-w-[190px] py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90 disabled:opacity-50 border border-slate-200 dark:border-slate-700 transition-opacity cursor-pointer"
                >
                  <Download className="w-4 h-4 hc-accent-text" />
                  <span>Export All {allPages.length} Canvases (Multi-Page PDF)</span>
                </button>
              )}

              {(capability.requiresTiling || outW * outH > 30_000_000) && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleTiledExport}
                  className="m3-morph-btn hc-soft flex-1 min-w-[190px] py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  <FileArchive className="w-4 h-4 hc-accent-text" />
                  <span>
                    {exportProgress !== null
                      ? `Rendering Tiles (${exportProgress}%)...`
                      : `Export ${Math.max(2, capability.recommendedTileGrid)}×${Math.max(2, capability.recommendedTileGrid)} Tiled ZIP`}
                  </span>
                </button>
              )}
            </div>

            {/* Direct Share Section (always ready, highlighted after export) */}
            <div
              className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                lastExported || exportSuccess
                  ? 'hc-accent-soft'
                  : 'hc-soft border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 hc-accent-text" />
                  <span>{tr.shareDirectTitle}</span>
                </span>
                {lastExported && (
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 truncate max-w-[180px]">
                    {lastExported.filename}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleSystemShare}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:opacity-90 rounded-lg cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 hc-accent-text" />
                  <span>{tr.shareSystemBtn}</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleCopyImage}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:opacity-90 rounded-lg cursor-pointer"
                >
                  {copiedImg ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 hc-accent-text" />
                  )}
                  <span>{copiedImg ? tr.shareCopied : tr.shareCopyImgBtn}</span>
                </button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Check out my collage created with HereCollage (${outW}×${outH} px, ${dpi} DPI)!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{tr.shareWhatsappBtn}</span>
                </a>

                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    `HereCollage Photo Collage (${outW}×${outH})`
                  )}&body=${encodeURIComponent(
                    `Hi,\n\nI created this collage with HereCollage (${outW}×${outH} px, ${dpi} DPI).\nAttach your downloaded file or paste it from the clipboard!\n`
                  )}`}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-lg"
                >
                  <Mail className="w-3.5 h-3.5 text-rose-500" />
                  <span>{tr.shareEmailBtn}</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(
                    typeof window !== 'undefined' ? window.location.origin : 'https://herecollage.app'
                  )}&text=${encodeURIComponent(
                    `Created a ${outW}×${outH} collage with HereCollage!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Telegram</span>
                </a>

                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                    `Created a ${outW}×${outH} photo collage with HereCollage!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] font-semibold bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-lg"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share on X</span>
                </a>
              </div>

              {shareNote ? (
                <p className="text-[11px] text-blue-700 dark:text-blue-300">{shareNote}</p>
              ) : (
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Tip: Click <strong>Copy Image</strong> to paste directly into WhatsApp Web, Email, or Discord—or use <strong>System Share</strong> on mobile &amp; desktop to send the exported file directly.
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
