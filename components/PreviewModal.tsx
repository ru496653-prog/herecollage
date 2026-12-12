'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { M3_SPRING_FAST_SPATIAL, m3DialogOverlay, m3DialogSurface } from '@/lib/m3-expressive';
import { Loader2, X } from 'lucide-react';
import { CollagePage, DEFAULT_EFFECTS, PhotoAsset } from '@/lib/types';
import { formatBytes } from '@/lib/dpi-metadata';
import { renderCollageToCanvas } from '@/lib/canvas-renderer';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  page: CollagePage;
  photos: PhotoAsset[];
  t?: TranslationStrings;
}

export default function PreviewModal({
  isOpen,
  onClose,
  page,
  photos,
  t,
}: PreviewModalProps) {
  const tr = t || getTranslations('en');
  const [tab, setTab] = useState<'compare' | 'metadata'>('compare');
  const [splitPct, setSplitPct] = useState(50);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const renderCompare = async () => {
      setLoading(true);
      try {
        const scale = Math.min(1, 1000 / Math.max(1, page.canvas.pixelWidth, page.canvas.pixelHeight));
        const w = Math.max(200, Math.round(page.canvas.pixelWidth * scale));
        const h = Math.max(200, Math.round(page.canvas.pixelHeight * scale));

        const afterCanvas = await renderCollageToCanvas(page, photos, {
          targetWidth: w,
          targetHeight: h,
          useHighResOriginals: false,
        });

        // Build "Before" unstyled baseline page
        const rawPage: CollagePage = {
          ...page,
          gap: 4,
          padding: 8,
          background: { ...page.background, type: 'solid', color1: '#FFFFFF' },
          texts: [],
          stickers: [],
          cells: page.cells.map((c) => ({
            ...c,
            rotation: 0,
            cornerStyle: 'square',
            cornerRadius: 0,
            borderThickness: 0,
            frameStyle: 'none',
            effects: { ...DEFAULT_EFFECTS },
          })),
        };
        const beforeCanvas = await renderCollageToCanvas(rawPage, photos, {
          targetWidth: w,
          targetHeight: h,
          useHighResOriginals: false,
        });

        if (cancelled) return;
        setAfterUrl(afterCanvas.toDataURL('image/png'));
        setBeforeUrl(beforeCanvas.toDataURL('image/png'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    renderCompare();
    return () => {
      cancelled = true;
    };
  }, [isOpen, page, photos]);

  if (!isOpen) return null;

  return (
    <motion.div
      {...m3DialogOverlay}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <motion.div
        {...m3DialogSurface}
        onClick={(e) => e.stopPropagation()}
        className="hc-panel m3-modal-surface w-full max-w-5xl max-h-[90vh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {tr.previewTitle}
            </h2>
            <div className="m3-nav-track flex items-center p-0.5">
              <button
                type="button"
                onClick={() => setTab('compare')}
                className={`relative px-3.5 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                  tab === 'compare'
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab === 'compare' && (
                  <motion.span
                    layoutId="preview-modal-tab"
                    transition={M3_SPRING_FAST_SPATIAL}
                    className="hc-accent-bg absolute inset-0 rounded-full shadow-xs"
                  />
                )}
                <span className="relative z-10">{tr.preview}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('metadata')}
                className={`relative px-3.5 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                  tab === 'metadata'
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab === 'metadata' && (
                  <motion.span
                    layoutId="preview-modal-tab"
                    transition={M3_SPRING_FAST_SPATIAL}
                    className="hc-accent-bg absolute inset-0 rounded-full shadow-xs"
                  />
                )}
                <span className="relative z-10">Metadata ({photos.length})</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'compare' ? (
            <div className="flex flex-col items-center gap-4">
              {loading ? (
                <div className="h-96 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  <span>Generating comparison render...</span>
                </div>
              ) : (
                <>
                  <div className="relative max-w-full max-h-[60vh] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 checkerboard-bg select-none">
                    {afterUrl && (
                      <img
                        src={afterUrl}
                        alt="Styled Collage"
                        className="max-h-[60vh] w-auto object-contain block"
                      />
                    )}
                    {beforeUrl && (
                      <div
                        style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                        className="absolute inset-0"
                      >
                        <img
                          src={beforeUrl}
                          alt="Unstyled Baseline"
                          className="w-full h-full object-contain block"
                        />
                      </div>
                    )}
                    <div
                      style={{ left: `${splitPct}%` }}
                      className="absolute inset-y-0 w-0.5 bg-blue-600 pointer-events-none"
                    />
                  </div>

                  <div className="w-full max-w-md flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-medium whitespace-nowrap">Unstyled Raw</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={splitPct}
                      onChange={(e) => setSplitPct(Number(e.target.value))}
                      className="studio-slider flex-1"
                    />
                    <span className="font-medium whitespace-nowrap">Styled Collage</span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              {photos.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-12">
                  No photos loaded in this project yet.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 font-semibold">Preview</th>
                      <th className="py-2.5 px-3 font-semibold">File Name</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Dimensions</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Megapixels</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Size</th>
                      <th className="py-2.5 px-3 font-semibold">Format</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {photos.map((p) => {
                      const mp = ((p.width * p.height) / 1_000_000).toFixed(2);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3">
                            <img
                              src={p.thumbUrl}
                              alt={p.name}
                              className="w-10 h-10 object-cover rounded border border-slate-200 dark:border-slate-700"
                            />
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900 dark:text-white max-w-xs truncate">
                            {p.name}
                          </td>
                          <td className="py-2 px-3 font-mono text-right tabular-nums">
                            {p.width} × {p.height}
                          </td>
                          <td className="py-2 px-3 font-mono text-right tabular-nums">{mp} MP</td>
                          <td className="py-2 px-3 font-mono text-right tabular-nums">
                            {formatBytes(p.size)}
                          </td>
                          <td className="py-2 px-3 font-mono uppercase text-slate-500">
                            {p.type.replace('image/', '')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
