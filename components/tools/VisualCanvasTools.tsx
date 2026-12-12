'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  QrCode,
  Quote,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Shuffle,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { PhotoAsset } from '@/lib/types';
import {
  CoreEditParams,
  DEFAULT_CORE_EDIT,
  renderCoreEditCanvas,
} from '@/lib/pro-tools-engine';
import { generateCustomQrDataUrl } from '@/lib/qr-helper';

export interface SharedVisualToolProps {
  toolId:
    | 'magic-banner'
    | 'core-edit'
    | 'thumbnails-blast'
    | 'mockup-3d'
    | 'quote-meme'
    | 'qr-ticket';
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onUploadPhotoFiles: (files: File[]) => void;
  onLoadSamples: () => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string, mime: 'image/png' | 'image/jpeg' = 'image/png') {
  const a = document.createElement('a');
  a.href = canvas.toDataURL(mime, 0.95);
  a.download = filename;
  a.click();
}

export default function VisualCanvasTools({
  toolId,
  photos,
  selectedPhoto,
  onSelectPhoto,
  onUploadPhotoFiles,
  onLoadSamples,
  onSaveCanvasAsPhoto,
  onToast,
}: SharedVisualToolProps) {
  if (toolId === 'magic-banner') {
    return (
      <MagicBannerPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'core-edit') {
    return (
      <CoreEditPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onUploadPhotoFiles={onUploadPhotoFiles}
        onLoadSamples={onLoadSamples}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'thumbnails-blast') {
    return (
      <ThumbnailsBlastPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'mockup-3d') {
    return (
      <Mockup3DPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onLoadSamples={onLoadSamples}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'quote-meme') {
    return (
      <QuoteMemePanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  return <QrTicketPanel onSaveCanvasAsPhoto={onSaveCanvasAsPhoto} onToast={onToast} />;
}

/* ===========================
   1. MAGIC BANNER STUDIO
=========================== */
const BANNER_FORMATS = [
  { id: 'hero', label: 'Web Hero (1920×600)', w: 1920, h: 600 },
  { id: 'linkedin', label: 'LinkedIn Cover (1584×396)', w: 1584, h: 396 },
  { id: 'youtube', label: 'YouTube Banner (2048×1152)', w: 2048, h: 1152 },
  { id: 'promo', label: 'Promo Strip (1200×400)', w: 1200, h: 400 },
  { id: 'leaderboard', label: 'Leaderboard Ad (1456×180)', w: 1456, h: 180 },
  { id: 'email', label: 'Email Header (1200×400)', w: 1200, h: 400 },
];

const BANNER_THEMES = [
  { bg1: '#0F172A', bg2: '#1D4ED8', accent: '#38BDF8', text: '#FFFFFF' },
  { bg1: '#3B0764', bg2: '#DB2777', accent: '#FDE047', text: '#FFFFFF' },
  { bg1: '#064E3B', bg2: '#059669', accent: '#A7F3D0', text: '#FFFFFF' },
  { bg1: '#FAF7F2', bg2: '#EFEAE0', accent: '#EA580C', text: '#0F172A' },
  { bg1: '#18181B', bg2: '#27272A', accent: '#F59E0B', text: '#FAFAFA' },
];

function MagicBannerPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onSaveCanvasAsPhoto,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [formatId, setFormatId] = useState('hero');
  const [layout, setLayout] = useState<'split' | 'ribbon' | 'diagonal' | 'editorial'>('split');
  const [themeIdx, setThemeIdx] = useState(0);
  const [kicker, setKicker] = useState('NEW COLLECTION · 2026');
  const [headline, setHeadline] = useState('Design & Print Studio Reimagined');
  const [subtitle, setSubtitle] = useState('Zero lag editing · 300 DPI ready · Instant presets');
  const [ctaText, setCtaText] = useState('Launch Now');
  const [usePhoto, setUsePhoto] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const fmt = BANNER_FORMATS.find((f) => f.id === formatId) || BANNER_FORMATS[0];
  const theme = BANNER_THEMES[themeIdx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = fmt.w;
    canvas.height = fmt.h;
    const ctx = canvas.getContext('2d')!;

    let cancelled = false;
    const draw = async () => {
      const grad = ctx.createLinearGradient(0, 0, fmt.w, fmt.h);
      grad.addColorStop(0, theme.bg1);
      grad.addColorStop(1, theme.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, fmt.w, fmt.h);

      // Decorative geometric circles
      ctx.save();
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.arc(fmt.w * 0.86, fmt.h * 0.18, fmt.h * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fmt.w * 0.12, fmt.h * 0.92, fmt.h * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (usePhoto && selectedPhoto) {
        try {
          const img = await loadImg(selectedPhoto.originalUrl);
          if (cancelled) return;
          ctx.save();
          if (layout === 'diagonal') {
            ctx.beginPath();
            ctx.moveTo(fmt.w * 0.54, 0);
            ctx.lineTo(fmt.w, 0);
            ctx.lineTo(fmt.w, fmt.h);
            ctx.lineTo(fmt.w * 0.44, fmt.h);
            ctx.closePath();
            ctx.clip();
            const scale = Math.max((fmt.w * 0.56) / img.naturalWidth, fmt.h / img.naturalHeight);
            ctx.drawImage(img, fmt.w * 0.72 - (img.naturalWidth * scale) / 2, fmt.h / 2 - (img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
          } else if (layout === 'split') {
            const boxX = fmt.w * 0.62;
            const boxY = fmt.h * 0.12;
            const boxW = fmt.w * 0.34;
            const boxH = fmt.h * 0.76;
            ctx.beginPath();
            ctx.roundRect(boxX, boxY, boxW, boxH, Math.min(28, boxH * 0.12));
            ctx.clip();
            const scale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
            ctx.drawImage(img, boxX + boxW / 2 - (img.naturalWidth * scale) / 2, boxY + boxH / 2 - (img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
          } else {
            ctx.globalAlpha = 0.24;
            const scale = Math.max(fmt.w / img.naturalWidth, fmt.h / img.naturalHeight);
            ctx.drawImage(img, fmt.w / 2 - (img.naturalWidth * scale) / 2, fmt.h / 2 - (img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
          }
          ctx.restore();
        } catch {
          // Ignore image errors gracefully
        }
      }

      const compactH = fmt.h <= 220;
      const padX = fmt.w * 0.055;
      const textMaxW = layout === 'split' || layout === 'diagonal' ? fmt.w * 0.52 : fmt.w * 0.85;
      const titleSize = compactH ? Math.round(fmt.h * 0.26) : Math.round(Math.min(fmt.h * 0.145, fmt.w * 0.044));

      if (!compactH) {
        ctx.fillStyle = theme.accent;
        ctx.font = `700 ${Math.max(14, Math.round(titleSize * 0.32))}px Outfit, sans-serif`;
        ctx.fillText(kicker.toUpperCase(), padX, fmt.h * 0.28);
      }

      ctx.fillStyle = theme.text;
      ctx.font = `800 ${titleSize}px Outfit, sans-serif`;
      const headlineY = compactH ? fmt.h * 0.45 : fmt.h * 0.48;
      ctx.fillText(headline, padX, headlineY, textMaxW);

      if (!compactH) {
        ctx.fillStyle = theme.text;
        ctx.globalAlpha = 0.82;
        ctx.font = `500 ${Math.max(16, Math.round(titleSize * 0.38))}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(subtitle, padX, headlineY + titleSize * 0.9, textMaxW);
        ctx.globalAlpha = 1;
      }

      // CTA Pill
      if (ctaText.trim()) {
        const btnH = compactH ? Math.round(fmt.h * 0.42) : Math.max(42, Math.round(titleSize * 0.9));
        const btnW = Math.max(150, Math.round(ctaText.length * btnH * 0.34 + 60));
        const btnX = compactH ? fmt.w - btnW - padX : padX;
        const btnY = compactH ? (fmt.h - btnH) / 2 : fmt.h * 0.7;
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnW, btnH, btnH / 2);
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${Math.max(14, Math.round(btnH * 0.4))}px Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ctaText, btnX + btnW / 2, btnY + btnH / 2);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [fmt, theme, layout, kicker, headline, subtitle, ctaText, usePhoto, selectedPhoto]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Magic Banner Preview ({fmt.w}×{fmt.h})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Crisp multi-format marketing &amp; social banners rendered on canvas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setThemeIdx((i) => (i + 1) % BANNER_THEMES.length)}
              className="m3-morph-btn hc-soft border inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle Colors</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `Banner_${fmt.id}.png`);
              }}
              className="m3-morph-btn hc-accent-soft border inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 hc-accent-text" />
              <span>Add to Studio</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) downloadCanvas(canvasRef.current, `magic-banner-${fmt.id}.png`);
              }}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PNG</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center min-h-[260px]">
          <canvas ref={canvasRef} className="max-w-full max-h-[380px] rounded-xl shadow-lg object-contain" />
        </div>
      </div>

      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Banner Size Format</span>
          <select
            value={formatId}
            onChange={(e) => setFormatId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl hc-soft border font-medium"
          >
            {BANNER_FORMATS.map((b) => (
              <option key={b.id} value={b.id}>{b.label}</option>
            ))}
          </select>
        </label>

        <div>
          <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Layout Style</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(['split', 'diagonal', 'ribbon', 'editorial'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLayout(l)}
                className={`m3-morph-btn py-2 px-2.5 border text-xs font-semibold capitalize cursor-pointer ${
                  layout === l ? 'hc-accent-soft' : 'hc-soft'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Top Tag / Kicker</span>
          <input value={kicker} onChange={(e) => setKicker(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Main Headline</span>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-semibold" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Subtitle</span>
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300">CTA Button Text</span>
          <input value={ctaText} onChange={(e) => setCtaText(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border" />
        </label>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="font-semibold">Include Feature Photo</span>
          <input type="checkbox" checked={usePhoto} onChange={(e) => setUsePhoto(e.target.checked)} className="accent-blue-600" />
        </label>

        {photos.length > 0 && usePhoto && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {photos.slice(0, 8).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPhoto(p.id)}
                className={`w-11 h-11 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                  selectedPhoto?.id === p.id ? 'border-blue-500' : 'border-transparent'
                }`}
              >
                <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ===========================
   2. CORE EDIT LAB
=========================== */
const CORE_PRESETS: { id: string; label: string; patch: Partial<CoreEditParams> }[] = [
  { id: 'clean', label: 'Studio Clean', patch: { exposure: 8, contrast: 12, clarity: 22, vibrance: 10 } },
  { id: 'golden', label: 'Golden Hour', patch: { temperature: 28, exposure: 6, highlights: -15, shadows: 18, vibrance: 18 } },
  { id: 'matte', label: 'Matte Film', patch: { fade: 45, grain: 25, contrast: 10, vignette: 24, vibrance: -10 } },
  { id: 'bw', label: 'Crisp B&W', patch: { vibrance: -100, contrast: 28, clarity: 35, vignette: 20 } },
  { id: 'nordic', label: 'Cool Nordic', patch: { temperature: -24, tint: 6, shadows: 14, fade: 18 } },
];

function CoreEditPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onUploadPhotoFiles,
  onLoadSamples,
  onSaveCanvasAsPhoto,
  onToast,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onUploadPhotoFiles: (files: File[]) => void;
  onLoadSamples: () => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [params, setParams] = useState<CoreEditParams>(DEFAULT_CORE_EDIT);
  const [compareSplit, setCompareSplit] = useState<number>(100);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const origCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    let cancelled = false;
    void loadImg(selectedPhoto.originalUrl).then((img) => {
      if (cancelled) return;
      const rendered = renderCoreEditCanvas(img, params, 1080);
      const c = canvasRef.current;
      if (c) {
        c.width = rendered.width;
        c.height = rendered.height;
        c.getContext('2d')?.drawImage(rendered, 0, 0);
      }
      const origOnly = renderCoreEditCanvas(img, {
        ...DEFAULT_CORE_EDIT,
        rotate90Count: params.rotate90Count,
        flipH: params.flipH,
        flipV: params.flipV,
        aspectRatio: params.aspectRatio,
        straightenDeg: params.straightenDeg,
      }, 1080);
      const oc = origCanvasRef.current;
      if (oc) {
        oc.width = origOnly.width;
        oc.height = origOnly.height;
        oc.getContext('2d')?.drawImage(origOnly, 0, 0);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedPhoto, params]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Core Edit Precision Studio
            </h3>
            <button
              type="button"
              onClick={() => setCompareSplit((s) => (s < 100 ? 100 : 50))}
              className="m3-morph-btn hc-soft border inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{compareSplit < 100 ? 'Exit Split' : 'Before/After'}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length) onUploadPhotoFiles(files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Upload Photo
            </button>
            <button
              type="button"
              disabled={!selectedPhoto}
              onClick={() => {
                if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `${selectedPhoto?.name.replace(/\.[^.]+$/, '') || 'photo'}_core.png`);
              }}
              className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Save to Library
            </button>
            <button
              type="button"
              disabled={!selectedPhoto}
              onClick={() => {
                if (canvasRef.current) downloadCanvas(canvasRef.current, 'core-edit.png');
              }}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {!selectedPhoto ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Load or upload a photo to launch Core Edit
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={onLoadSamples}
                className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Load Sample Photos
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="m3-morph-btn hc-soft border px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Upload Photo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center min-h-[300px] max-h-[430px] p-2">
              <div className="relative inline-block max-w-full max-h-[410px]">
                <canvas ref={origCanvasRef} className="max-w-full max-h-[410px] rounded-xl block" />
                <canvas
                  ref={canvasRef}
                  style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                  className="max-w-full max-h-[410px] rounded-xl absolute inset-0 w-full h-full object-contain"
                />
              </div>
            </div>

            {compareSplit < 100 && (
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-slate-500">Original</span>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={compareSplit}
                  onChange={(e) => setCompareSplit(Number(e.target.value))}
                  className="flex-1 studio-slider"
                />
                <span className="font-semibold hc-accent-text">Edited</span>
              </div>
            )}

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {photos.slice(0, 14).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(p.id)}
                  className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    selectedPhoto?.id === p.id ? 'border-blue-500 scale-105' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs max-h-[650px] overflow-y-auto">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-900 dark:text-white">Quick Presets</span>
          <button
            type="button"
            onClick={() => {
              setParams(DEFAULT_CORE_EDIT);
              onToast('Reset Core Edit sliders.');
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CORE_PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => setParams({ ...DEFAULT_CORE_EDIT, ...pr.patch })}
              className="m3-morph-btn hc-soft border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            >
              {pr.label}
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">Transform &amp; Aspect</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setParams((p) => ({ ...p, rotate90Count: (p.rotate90Count + 1) % 4 }))}
                className="p-1.5 rounded-lg hc-soft border cursor-pointer"
                title="Rotate 90°"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setParams((p) => ({ ...p, flipH: !p.flipH }))}
                className="p-1.5 rounded-lg hc-soft border cursor-pointer"
                title="Flip Horizontal"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setParams((p) => ({ ...p, flipV: !p.flipV }))}
                className="p-1.5 rounded-lg hc-soft border cursor-pointer"
                title="Flip Vertical"
              >
                <FlipVertical2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {(['free', '1:1', '16:9', '4:5', '3:2'] as const).map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => setParams((p) => ({ ...p, aspectRatio: ar }))}
                className={`py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  params.aspectRatio === ar ? 'hc-accent-soft' : 'hc-soft'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>
        </div>

        {[
          { k: 'exposure' as const, label: 'Exposure', min: -100, max: 100 },
          { k: 'contrast' as const, label: 'Contrast', min: -100, max: 100 },
          { k: 'highlights' as const, label: 'Highlights', min: -100, max: 100 },
          { k: 'shadows' as const, label: 'Shadows', min: -100, max: 100 },
          { k: 'vibrance' as const, label: 'Vibrance', min: -100, max: 100 },
          { k: 'temperature' as const, label: 'Temperature', min: -100, max: 100 },
          { k: 'tint' as const, label: 'Tint', min: -100, max: 100 },
          { k: 'clarity' as const, label: 'Clarity', min: 0, max: 100 },
          { k: 'vignette' as const, label: 'Vignette', min: 0, max: 100 },
          { k: 'grain' as const, label: 'Film Grain', min: 0, max: 100 },
          { k: 'fade' as const, label: 'Matte Fade', min: 0, max: 100 },
          { k: 'straightenDeg' as const, label: 'Straighten Angle', min: -45, max: 45 },
        ].map((ctrl) => (
          <div key={ctrl.k}>
            <div className="flex justify-between font-medium mb-0.5">
              <span>{ctrl.label}</span>
              <span className="font-mono tabular-nums">{params[ctrl.k]}</span>
            </div>
            <input
              type="range"
              min={ctrl.min}
              max={ctrl.max}
              value={params[ctrl.k]}
              onChange={(e) => setParams((p) => ({ ...p, [ctrl.k]: Number(e.target.value) }))}
              className="w-full studio-slider"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===========================
   3. THUMBNAILS BLAST (1280x720 + 3-Variant Batch)
=========================== */
const BLAST_STYLES = [
  { id: 'shock', label: 'Impact Blast', bg1: '#090D16', bg2: '#DC2626', tagBg: '#FACC15', tagText: '#0F172A' },
  { id: 'tech', label: 'Clean Tech', bg1: '#0F172A', bg2: '#2563EB', tagBg: '#22D3EE', tagText: '#0F172A' },
  { id: 'creator', label: 'Creator Glow', bg1: '#2E1065', bg2: '#7C3AED', tagBg: '#F472B6', tagText: '#FFFFFF' },
];

function ThumbnailsBlastPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onSaveCanvasAsPhoto,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [topLine, setTopLine] = useState('HOW WE BUILT IT');
  const [bottomLine, setBottomLine] = useState('IN 60 SECONDS!');
  const [badge, setBadge] = useState('NEW 2026');
  const [activeVariant, setActiveVariant] = useState(0);
  const [showBurstRays, setShowBurstRays] = useState(true);
  const [showArrow, setShowArrow] = useState(true);

  const mainRef = useRef<HTMLCanvasElement>(null);
  const variantRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    let cancelled = false;
    const renderVariant = async (canvas: HTMLCanvasElement | null, styleIdx: number) => {
      if (!canvas) return;
      const w = 1280;
      const h = 720;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      const st = BLAST_STYLES[styleIdx];

      const g = ctx.createRadialGradient(w * 0.72, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.78);
      g.addColorStop(0, st.bg2);
      g.addColorStop(1, st.bg1);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      if (showBurstRays) {
        ctx.save();
        ctx.translate(w * 0.72, h * 0.5);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        for (let i = 0; i < 16; i++) {
          ctx.rotate((Math.PI * 2) / 16);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(950, -34);
          ctx.lineTo(950, 34);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (selectedPhoto) {
        try {
          const img = await loadImg(selectedPhoto.originalUrl);
          if (cancelled) return;
          const cardX = w * 0.54;
          const cardY = 64;
          const cardW = w * 0.41;
          const cardH = h - 128;

          ctx.save();
          ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
          ctx.rotate(0.04);
          ctx.shadowColor = st.tagBg;
          ctx.shadowBlur = 32;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(-cardW / 2 - 8, -cardH / 2 - 8, cardW + 16, cardH + 16, 34);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.beginPath();
          ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 28);
          ctx.clip();
          const scale = Math.max(cardW / img.naturalWidth, cardH / img.naturalHeight);
          ctx.drawImage(img, -(img.naturalWidth * scale) / 2, -(img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
          ctx.restore();
        } catch {
          // Skip missing photo
        }
      }

      // Badge
      if (badge.trim()) {
        ctx.save();
        ctx.translate(76, 86);
        ctx.rotate(-0.04);
        ctx.fillStyle = st.tagBg;
        ctx.beginPath();
        ctx.roundRect(0, 0, Math.max(190, badge.length * 24 + 48), 58, 14);
        ctx.fill();
        ctx.fillStyle = st.tagText;
        ctx.font = '900 30px Outfit, sans-serif';
        ctx.fillText(badge.toUpperCase(), 24, 40);
        ctx.restore();
      }

      // Giant high-CTR text
      ctx.save();
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#000000';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 94px "Bebas Neue", Outfit, sans-serif';
      ctx.strokeText(topLine.toUpperCase(), 72, 290, 620);
      ctx.fillText(topLine.toUpperCase(), 72, 290, 620);

      // Slanted highlight box behind line 2
      ctx.save();
      ctx.translate(64, 332);
      ctx.rotate(-0.025);
      ctx.fillStyle = st.tagBg;
      ctx.beginPath();
      ctx.roundRect(0, 0, 590, 128, 18);
      ctx.fill();
      ctx.fillStyle = st.tagText;
      ctx.font = '900 96px "Bebas Neue", Outfit, sans-serif';
      ctx.fillText(bottomLine.toUpperCase(), 24, 98, 540);
      ctx.restore();

      if (showArrow) {
        ctx.strokeStyle = st.tagBg;
        ctx.fillStyle = st.tagBg;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(460, 560);
        ctx.quadraticCurveTo(560, 580, 645, 495);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(655, 485);
        ctx.lineTo(612, 488);
        ctx.lineTo(648, 530);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    void renderVariant(mainRef.current, activeVariant);
    BLAST_STYLES.forEach((_, i) => {
      void renderVariant(variantRefs.current[i], i);
    });

    return () => {
      cancelled = true;
    };
  }, [topLine, bottomLine, badge, activeVariant, showBurstRays, showArrow, selectedPhoto]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 space-y-4">
        <div className="hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Thumbnails Blast · 1280×720 HD</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                High-CTR YouTube &amp; Video covers with 3 simultaneous style variants
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (mainRef.current) void onSaveCanvasAsPhoto(mainRef.current, `Thumbnail_${BLAST_STYLES[activeVariant].id}.png`);
                }}
                className="m3-morph-btn hc-accent-soft border px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Add to Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mainRef.current) downloadCanvas(mainRef.current, 'thumbnail-blast-1280x720.png');
                }}
                className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download HD</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
            <canvas ref={mainRef} className="w-full aspect-video block" />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {BLAST_STYLES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveVariant(idx)}
                className={`p-1.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  activeVariant === idx ? 'border-blue-500 bg-blue-500/10' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <canvas
                  ref={(el) => {
                    variantRefs.current[idx] = el;
                  }}
                  className="w-full aspect-video rounded-xl block"
                />
                <p className="text-[11px] font-bold mt-1.5 px-1 text-slate-800 dark:text-slate-100">{st.label}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">Top Line</span>
          <input value={topLine} onChange={(e) => setTopLine(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-bold" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Highlight Punchline</span>
          <input value={bottomLine} onChange={(e) => setBottomLine(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-bold" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Sticker Badge</span>
          <input value={badge} onChange={(e) => setBadge(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border" />
        </label>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="font-semibold">Speedlines Burst Backdrop</span>
          <input type="checkbox" checked={showBurstRays} onChange={(e) => setShowBurstRays(e.target.checked)} className="accent-blue-600" />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="font-semibold">Pointer Accent Arrow</span>
          <input type="checkbox" checked={showArrow} onChange={(e) => setShowArrow(e.target.checked)} className="accent-blue-600" />
        </label>

        {photos.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <span className="font-semibold block">Subject Photo</span>
            <div className="flex flex-wrap gap-1.5">
              {photos.slice(0, 12).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(p.id)}
                  className={`w-11 h-11 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    selectedPhoto?.id === p.id ? 'border-blue-500' : 'border-transparent'
                  }`}
                >
                  <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ===========================
   4. 3D PERSPECTIVE MOCKUP STUDIO
=========================== */
function Mockup3DPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onLoadSamples,
  onSaveCanvasAsPhoto,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onLoadSamples: () => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [device, setDevice] = useState<'phone' | 'laptop' | 'poster' | 'card'>('phone');
  const [tilt, setTilt] = useState(14);
  const [bgColor, setBgColor] = useState('#E2E8F0');
  const [glare, setGlare] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 1200;
    const h = 900;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    let cancelled = false;

    const draw = async () => {
      const grad = ctx.createRadialGradient(w / 2, h * 0.4, 80, w / 2, h / 2, w * 0.72);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(1, bgColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Floor contact shadow
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.filter = 'blur(28px)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.84, device === 'laptop' ? 380 : 210, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const img = selectedPhoto ? await loadImg(selectedPhoto.originalUrl).catch(() => null) : null;
      if (cancelled) return;

      ctx.save();
      ctx.translate(w / 2, h * 0.48);
      const skewY = (tilt / 100) * 0.25;
      const scaleX = 1 - Math.abs(tilt) * 0.004;
      ctx.transform(scaleX, skewY * 0.35, -skewY * 0.12, 1, 0, 0);

      const frameW = device === 'phone' ? 320 : device === 'laptop' ? 660 : device === 'poster' ? 460 : 540;
      const frameH = device === 'phone' ? 640 : device === 'laptop' ? 420 : device === 'poster' ? 620 : 340;
      const pad = device === 'poster' ? 28 : 16;
      const radius = device === 'phone' ? 48 : device === 'poster' ? 8 : 24;

      // Chassis 3D side thickness
      ctx.fillStyle = device === 'poster' ? '#334155' : '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-frameW / 2 - (tilt >= 0 ? 12 : -12), -frameH / 2 + 8, frameW, frameH, radius);
      ctx.fill();

      // Main bezel
      ctx.fillStyle = device === 'poster' ? '#FFFFFF' : '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-frameW / 2, -frameH / 2, frameW, frameH, radius);
      ctx.fill();

      // Screen/art area
      const sw = frameW - pad * 2;
      const sh = frameH - pad * 2;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-sw / 2, -sh / 2, sw, sh, Math.max(4, radius - 10));
      ctx.clip();
      if (img) {
        const s = Math.max(sw / img.naturalWidth, sh / img.naturalHeight);
        ctx.drawImage(img, -(img.naturalWidth * s) / 2, -(img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      } else {
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      }

      if (glare) {
        const gGrad = ctx.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2);
        gGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
        gGrad.addColorStop(0.45, 'rgba(255,255,255,0.03)');
        gGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gGrad;
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      }
      ctx.restore();

      if (device === 'phone') {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.roundRect(-42, -frameH / 2 + 22, 84, 18, 9);
        ctx.fill();
      }
      if (device === 'laptop') {
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.roundRect(-frameW * 0.58, frameH / 2 - 4, frameW * 1.16, 22, 10);
        ctx.fill();
      }
      ctx.restore();
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [device, tilt, bgColor, glare, selectedPhoto]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <Smartphone className="w-4 h-4 hc-accent-text" />
            <span>3D Perspective Device &amp; Print Mockups</span>
          </div>
          <div className="flex items-center gap-2">
            {!selectedPhoto && (
              <button type="button" onClick={onLoadSamples} className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer">
                Load Samples
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `Mockup_${device}.png`);
              }}
              className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Add to Studio
            </button>
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) downloadCanvas(canvasRef.current, `mockup-${device}.png`);
              }}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PNG</span>
            </button>
          </div>
        </div>
        <canvas ref={canvasRef} className="w-full max-h-[440px] object-contain rounded-2xl border border-slate-200 dark:border-slate-800 block" />
      </div>

      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4 text-xs">
        <div>
          <span className="font-semibold block mb-1.5">Mockup Frame</span>
          <div className="grid grid-cols-2 gap-2">
            {(['phone', 'laptop', 'poster', 'card'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDevice(d)}
                className={`m3-morph-btn py-2 px-3 border font-semibold capitalize cursor-pointer ${
                  device === d ? 'hc-accent-soft' : 'hc-soft'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between font-medium mb-1">
            <span>3D Perspective Tilt</span>
            <span className="font-mono tabular-nums">{tilt}°</span>
          </div>
          <input type="range" min={-30} max={30} value={tilt} onChange={(e) => setTilt(Number(e.target.value))} className="w-full studio-slider" />
        </div>

        <label className="flex items-center justify-between">
          <span className="font-semibold">Backdrop Stage Color</span>
          <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-9 h-7 rounded cursor-pointer" />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="font-semibold">Glass Screen Reflection</span>
          <input type="checkbox" checked={glare} onChange={(e) => setGlare(e.target.checked)} className="accent-blue-600" />
        </label>

        {photos.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <span className="font-semibold block mb-1.5">Screen Artwork</span>
            <div className="flex flex-wrap gap-1.5">
              {photos.slice(0, 12).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(p.id)}
                  className={`w-11 h-11 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    selectedPhoto?.id === p.id ? 'border-blue-500' : 'border-transparent'
                  }`}
                >
                  <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ===========================
   5. QUOTE & MEME FORGE
=========================== */
function QuoteMemePanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onSaveCanvasAsPhoto,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [style, setStyle] = useState<'editorial' | 'meme' | 'social' | 'devanagari'>('editorial');
  const [mainQuote, setMainQuote] = useState('Creativity is intelligence having fun.');
  const [author, setAuthor] = useState('@herecollage · Studio Notes');
  const [accentHex, setAccentHex] = useState('#2563EB');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d')!;
    let cancelled = false;

    const draw = async () => {
      ctx.fillStyle = style === 'editorial' ? '#FAF7F2' : style === 'devanagari' ? '#FFFBEB' : '#0F172A';
      ctx.fillRect(0, 0, 1080, 1080);

      if (selectedPhoto && (style === 'meme' || style === 'social' || style === 'editorial')) {
        try {
          const img = await loadImg(selectedPhoto.originalUrl);
          if (cancelled) return;
          ctx.save();
          ctx.globalAlpha = style === 'meme' ? 1 : 0.24;
          const s = Math.max(1080 / img.naturalWidth, 1080 / img.naturalHeight);
          ctx.drawImage(img, 540 - (img.naturalWidth * s) / 2, 540 - (img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
          ctx.restore();
        } catch {
          // Ignore
        }
      }

      if (style === 'meme') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 14;
        ctx.textAlign = 'center';
        ctx.font = '900 76px "Bebas Neue", Outfit, sans-serif';
        ctx.strokeText(mainQuote.toUpperCase(), 540, 118, 980);
        ctx.fillText(mainQuote.toUpperCase(), 540, 118, 980);
        ctx.strokeText(author.toUpperCase(), 540, 1012, 980);
        ctx.fillText(author.toUpperCase(), 540, 1012, 980);
        ctx.textAlign = 'left';
        return;
      }

      if (style === 'social') {
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.shadowColor = 'rgba(0,0,0,0.28)';
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.roundRect(110, 260, 860, 560, 44);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(198, 355, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 30px Outfit, sans-serif';
        ctx.fillText(author, 256, 366, 640);
      } else {
        ctx.fillStyle = accentHex;
        ctx.fillRect(110, 290, 88, 10);
      }

      ctx.fillStyle = style === 'social' || style === 'editorial' || style === 'devanagari' ? '#0F172A' : '#FFFFFF';
      const fontName = style === 'devanagari' ? '"Noto Sans Devanagari", sans-serif' : '"Playfair Display", Georgia, serif';
      ctx.font = `700 58px ${fontName}`;
      const words = mainQuote.split(' ');
      let line = '';
      let y = style === 'social' ? 470 : 410;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 820) {
          ctx.fillText(line, 110, y);
          line = w;
          y += 78;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 110, y);

      if (style !== 'social') {
        ctx.fillStyle = accentHex;
        ctx.font = '600 28px Outfit, sans-serif';
        ctx.fillText(author, 110, 930);
      }
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [style, mainQuote, author, accentHex, selectedPhoto]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-7 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <Quote className="w-4 h-4 hc-accent-text" />
            <span>Typography Quote &amp; Meme Forge</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `Quote_${style}.png`);
              }}
              className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Add to Studio
            </button>
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) downloadCanvas(canvasRef.current, `quote-${style}.png`);
              }}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Square PNG</span>
            </button>
          </div>
        </div>
        <canvas ref={canvasRef} className="w-full max-w-[440px] mx-auto aspect-square rounded-2xl border border-slate-200 dark:border-slate-800 block" />
      </div>

      <div className="xl:col-span-5 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs">
        <div>
          <span className="font-semibold block mb-1.5">Card Format</span>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'editorial', label: 'Editorial Quote' },
              { id: 'meme', label: 'Classic Meme' },
              { id: 'social', label: 'Social Post Card' },
              { id: 'devanagari', label: 'नेपाली / Hindi Card' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  const next = s.id as typeof style;
                  setStyle(next);
                  if (next === 'devanagari' && mainQuote === 'Creativity is intelligence having fun.') {
                    setMainQuote('सपना त्यही हो जसले तिमीलाई निदाउन दिँदैन।');
                  }
                }}
                className={`m3-morph-btn py-2 px-3 border font-semibold cursor-pointer ${
                  style === s.id ? 'hc-accent-soft' : 'hc-soft'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold">Quote / Top Caption</span>
          <textarea
            rows={3}
            value={mainQuote}
            onChange={(e) => setMainQuote(e.target.value)}
            className="w-full px-3 py-2 rounded-xl hc-soft border"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Attribution / Bottom Caption</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border" />
        </label>

        <label className="flex items-center justify-between">
          <span className="font-semibold">Accent Color</span>
          <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} className="w-9 h-7 rounded cursor-pointer" />
        </label>

        {photos.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <span className="font-semibold block mb-1.5">Background Photo</span>
            <div className="flex flex-wrap gap-1.5">
              {photos.slice(0, 10).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(p.id)}
                  className={`w-11 h-11 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    selectedPhoto?.id === p.id ? 'border-blue-500' : 'border-transparent'
                  }`}
                >
                  <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ===========================
   6. QR & EVENT TICKET STUDIO
=========================== */
function QrTicketPanel({
  onSaveCanvasAsPhoto,
  onToast,
}: {
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [qrValue, setQrValue] = useState('https://herecollage.studio/vip-pass');
  const [title, setTitle] = useState('VIP CREATOR SUMMIT');
  const [subtitle, setSubtitle] = useState('KATHMANDU · DEC 2026 · ROW A · SEAT 14');
  const [fgColor, setFgColor] = useState('#0F172A');
  const [ticketColor, setTicketColor] = useState('#2563EB');
  const [triggerTick, setTriggerTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const run = async () => {
      try {
        const qrDataUrl = await generateCustomQrDataUrl({
          value: qrValue,
          fgColor,
          bgColor: '#FFFFFF',
          size: 340,
        });
        const qrImg = await loadImg(qrDataUrl);
        if (cancelled) return;
        canvas.width = 1200;
        canvas.height = 520;
        const ctx = canvas.getContext('2d')!;

        ctx.clearRect(0, 0, 1200, 520);
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.roundRect(20, 20, 1160, 480, 36);
        ctx.fill();

        ctx.fillStyle = ticketColor;
        ctx.beginPath();
        ctx.roundRect(20, 20, 760, 480, [36, 0, 0, 36]);
        ctx.fill();

        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(780, 40);
        ctx.lineTo(780, 480);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillText('ADMIT ONE · DIGITAL PASS', 72, 112);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 58px Outfit, sans-serif';
        ctx.fillText(title, 72, 224, 650);

        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = '600 24px "JetBrains Mono", monospace';
        ctx.fillText(subtitle, 72, 310, 650);

        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.roundRect(72, 370, 340, 62, 31);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 20px "JetBrains Mono", monospace';
        ctx.fillText('SCAN QR TO VERIFY', 102, 408);

        ctx.drawImage(qrImg, 825, 90, 300, 300);
        ctx.fillStyle = '#475569';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('VERIFIED ENTRY', 975, 434);
        ctx.textAlign = 'left';
      } catch {
        onToast('Could not generate QR ticket.', 'error');
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [qrValue, title, subtitle, fgColor, ticketColor, triggerTick, onToast]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <QrCode className="w-4 h-4 hc-accent-text" />
            <span>QR Pass &amp; Event Ticket Studio</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `QR_Ticket.png`);
              }}
              className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Add to Studio
            </button>
            <button
              type="button"
              onClick={() => {
                if (canvasRef.current) downloadCanvas(canvasRef.current, 'qr-event-ticket.png');
              }}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Pass PNG</span>
            </button>
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/5 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
          <canvas ref={canvasRef} className="max-w-full rounded-xl shadow-md" />
        </div>
      </div>

      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">QR Link / Wi-Fi / Text</span>
          <input value={qrValue} onChange={(e) => setQrValue(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-mono text-[11px]" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Pass Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-bold" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Event / Seat Details</span>
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center justify-between hc-soft px-3 py-2 rounded-xl border">
            <span className="font-semibold">Pass Color</span>
            <input type="color" value={ticketColor} onChange={(e) => setTicketColor(e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
          </label>
          <label className="flex items-center justify-between hc-soft px-3 py-2 rounded-xl border">
            <span className="font-semibold">QR Ink</span>
            <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
          </label>
        </div>
        <button
          type="button"
          onClick={() => setTriggerTick((n) => n + 1)}
          className="m3-morph-btn hc-soft border w-full py-2 font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Ticket</span>
        </button>
      </div>
    </div>
  );
}
