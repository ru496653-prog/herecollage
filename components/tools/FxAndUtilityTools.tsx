'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Activity,
  Award,
  Copy,
  Download,
  Grid,
  ImagePlus,
  Loader2,
  Palette,
  Scissors,
  Shield,
  Sparkles,
  Stamp,
} from 'lucide-react';
import { PhotoAsset } from '@/lib/types';
import {
  CreativeFxMode,
  ExtractedSwatch,
  ScopeMetrics,
  SeamlessPatternId,
  VectorBadgeFrame,
  analyzeImageScope,
  buildPatternSvg,
  buildVectorCraftSvg,
  extractDominantPalette,
  getWcagContrastRatio,
  renderCreativeFxCanvas,
} from '@/lib/pro-tools-engine';

export interface SharedFxToolProps {
  toolId:
    | 'palette-extractor'
    | 'pattern-lab'
    | 'glitch-halftone'
    | 'carousel-slicer'
    | 'watermark-stamp'
    | 'color-scope'
    | 'vector-craft';
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onLoadSamples: () => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onSaveSvgAsMedia: (svg: string, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load error'));
    img.src = src;
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function FxAndUtilityTools({
  toolId,
  photos,
  selectedPhoto,
  onSelectPhoto,
  onLoadSamples,
  onSaveCanvasAsPhoto,
  onSaveSvgAsMedia,
  onToast,
}: SharedFxToolProps) {
  if (toolId === 'palette-extractor') {
    return (
      <PaletteExtractorPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onLoadSamples={onLoadSamples}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'pattern-lab') {
    return (
      <PatternLabPanel
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onSaveSvgAsMedia={onSaveSvgAsMedia}
      />
    );
  }
  if (toolId === 'glitch-halftone') {
    return (
      <GlitchHalftonePanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onLoadSamples={onLoadSamples}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
      />
    );
  }
  if (toolId === 'carousel-slicer') {
    return (
      <CarouselSlicerPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onLoadSamples={onLoadSamples}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'watermark-stamp') {
    return (
      <WatermarkStampPanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onLoadSamples={onLoadSamples}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  if (toolId === 'color-scope') {
    return (
      <ColorScopePanel
        photos={photos}
        selectedPhoto={selectedPhoto}
        onSelectPhoto={onSelectPhoto}
        onLoadSamples={onLoadSamples}
        onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
        onToast={onToast}
      />
    );
  }
  return (
    <VectorCraftPanel
      onSaveCanvasAsPhoto={onSaveCanvasAsPhoto}
      onSaveSvgAsMedia={onSaveSvgAsMedia}
    />
  );
}

/* ===========================
   7. PALETTE & BRAND KIT EXTRACTOR
=========================== */
function PaletteExtractorPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onLoadSamples,
  onSaveCanvasAsPhoto,
  onToast,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onLoadSamples: () => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [swatches, setSwatches] = useState<ExtractedSwatch[]>([]);
  const cardCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    let cancelled = false;
    void loadImg(selectedPhoto.originalUrl).then((img) => {
      if (cancelled) return;
      const extracted = extractDominantPalette(img, 6);
      setSwatches(extracted);

      const c = cardCanvasRef.current;
      if (c) {
        c.width = 1200;
        c.height = 750;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, 1200, 750);
        const s = Math.max(700 / img.naturalWidth, 480 / img.naturalHeight);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(40, 40, 700, 480, 28);
        ctx.clip();
        ctx.drawImage(img, 390 - (img.naturalWidth * s) / 2, 280 - (img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
        ctx.restore();

        ctx.fillStyle = '#0F172A';
        ctx.font = '800 32px Outfit, sans-serif';
        ctx.fillText('BRAND PALETTE CARD', 780, 86);
        ctx.fillStyle = '#64748B';
        ctx.font = '500 18px "JetBrains Mono", monospace';
        ctx.fillText(selectedPhoto.name.slice(0, 26), 780, 118);

        extracted.forEach((sw, idx) => {
          const y = 156 + idx * 92;
          ctx.fillStyle = sw.hex;
          ctx.beginPath();
          ctx.roundRect(780, y, 76, 68, 16);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.font = '700 22px "JetBrains Mono", monospace';
          ctx.fillText(sw.hex, 876, y + 32);
          ctx.fillStyle = '#64748B';
          ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(`${sw.name} · ${sw.percentage}%`, 876, y + 58);
        });
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedPhoto]);

  return (
    <div className="hc-panel border rounded-[24px] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
          <Palette className="w-5 h-5 hc-accent-text" />
          <span>Dominant Color Palette &amp; Contrast Extractor</span>
        </div>
        {selectedPhoto ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const json = JSON.stringify(swatches, null, 2);
                downloadBlob(new Blob([json], { type: 'application/json' }), 'brand-palette.json');
                onToast('Downloaded brand-palette.json.');
              }}
              className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                if (cardCanvasRef.current) void onSaveCanvasAsPhoto(cardCanvasRef.current, 'Brand_Palette_Card.png');
              }}
              className="m3-morph-btn hc-accent-bg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Save Palette Card
            </button>
          </div>
        ) : (
          <button type="button" onClick={onLoadSamples} className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold cursor-pointer">
            Load Sample Photos
          </button>
        )}
      </div>

      {selectedPhoto && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {swatches.map((sw) => {
              const vsWhite = getWcagContrastRatio(sw.rgb, [255, 255, 255]).toFixed(1);
              return (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(sw.hex);
                    onToast(`Copied ${sw.hex} to clipboard.`);
                  }}
                  className="m3-morph-tile hc-soft border p-2.5 rounded-2xl text-left cursor-pointer group"
                >
                  <div className="h-20 rounded-xl border border-black/10 flex items-end p-2" style={{ backgroundColor: sw.hex }}>
                    <Copy className="w-3.5 h-3.5 text-white drop-shadow opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
                  </div>
                  <p className="font-mono text-xs font-bold mt-2 text-slate-900 dark:text-white">{sw.hex}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{sw.name}</p>
                  <p className="text-[10px] font-mono text-slate-500 tabular-nums">{sw.percentage}% · WCAG {vsWhite}:1</p>
                </button>
              );
            })}
          </div>

          <canvas ref={cardCanvasRef} className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 block" />

          <div className="flex flex-wrap gap-1.5">
            {photos.slice(0, 12).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPhoto(p.id)}
                className={`w-11 h-11 rounded-xl overflow-hidden border-2 cursor-pointer ${
                  selectedPhoto.id === p.id ? 'border-blue-500' : 'border-transparent'
                }`}
              >
                <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ===========================
   8. SEAMLESS PATTERN & TEXTURE LAB
=========================== */
const PATTERNS: { id: SeamlessPatternId; label: string }[] = [
  { id: 'terrazzo', label: 'Terrazzo Stone' },
  { id: 'bauhaus', label: 'Bauhaus Geo' },
  { id: 'topo', label: 'Topo Contour' },
  { id: 'isometric', label: 'Isometric Cubes' },
  { id: 'memphis', label: 'Memphis Pop' },
  { id: 'polka', label: 'Retro Dots' },
  { id: 'stripes', label: 'Editorial Stripes' },
  { id: 'mesh', label: 'Soft Aura Mesh' },
];

function PatternLabPanel({
  onSaveCanvasAsPhoto,
  onSaveSvgAsMedia,
}: {
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onSaveSvgAsMedia: (svg: string, name: string) => Promise<void>;
}) {
  const [pattern, setPattern] = useState<SeamlessPatternId>('terrazzo');
  const [bg, setBg] = useState('#F8FAFC');
  const [fgA, setFgA] = useState('#2563EB');
  const [fgB, setFgB] = useState('#F59E0B');
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  const svgMarkup = useMemo(
    () => buildPatternSvg(pattern, bg, fgA, fgB, scale, rotation),
    [pattern, bg, fgA, fgB, scale, rotation]
  );

  const svgDataUrl = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`, [svgMarkup]);

  const exportAsPngAndCallback = async (saveToLibrary: boolean) => {
    const img = await loadImg(svgDataUrl);
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 960;
    c.getContext('2d')?.drawImage(img, 0, 0, 960, 960);
    if (saveToLibrary) {
      await onSaveCanvasAsPhoto(c, `Pattern_${pattern}.png`);
    } else {
      c.toBlob((b) => b && downloadBlob(b, `pattern-${pattern}.png`), 'image/png');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-7 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <Grid className="w-4 h-4 hc-accent-text" />
            <span>Seamless Vector Pattern &amp; Texture Lab</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void onSaveSvgAsMedia(svgMarkup, `Pattern_${pattern}.svg`)}
              className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Add SVG Media
            </button>
            <button
              type="button"
              onClick={() => void exportAsPngAndCallback(true)}
              className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Add PNG to Collage
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([svgMarkup], { type: 'image/svg+xml' }), `pattern-${pattern}.svg`)}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export SVG</span>
            </button>
          </div>
        </div>
        <img src={svgDataUrl} alt="Seamless vector pattern preview" className="w-full max-w-[440px] mx-auto aspect-square rounded-2xl border border-slate-200 dark:border-slate-800 block" />
      </div>

      <div className="xl:col-span-5 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-2">
          {PATTERNS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPattern(p.id)}
              className={`m3-morph-btn py-2 px-3 border font-semibold cursor-pointer ${
                pattern === p.id ? 'hc-accent-soft' : 'hc-soft'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label className="hc-soft p-2.5 rounded-xl border flex flex-col gap-1 items-center">
            <span className="font-semibold">Backdrop</span>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-10 h-7 rounded cursor-pointer" />
          </label>
          <label className="hc-soft p-2.5 rounded-xl border flex flex-col gap-1 items-center">
            <span className="font-semibold">Ink A</span>
            <input type="color" value={fgA} onChange={(e) => setFgA(e.target.value)} className="w-10 h-7 rounded cursor-pointer" />
          </label>
          <label className="hc-soft p-2.5 rounded-xl border flex flex-col gap-1 items-center">
            <span className="font-semibold">Ink B</span>
            <input type="color" value={fgB} onChange={(e) => setFgB(e.target.value)} className="w-10 h-7 rounded cursor-pointer" />
          </label>
        </div>
        <div>
          <div className="flex justify-between font-medium mb-1">
            <span>Tile Scale</span>
            <span className="font-mono tabular-nums">{scale.toFixed(1)}×</span>
          </div>
          <input type="range" min={0.5} max={2.5} step={0.1} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full studio-slider" />
        </div>
        <div>
          <div className="flex justify-between font-medium mb-1">
            <span>Pattern Angle</span>
            <span className="font-mono tabular-nums">{rotation}°</span>
          </div>
          <input type="range" min={0} max={180} step={5} value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full studio-slider" />
        </div>
      </div>
    </div>
  );
}

/* ===========================
   9. GLITCH, HALFTONE & DUOTONE FX LAB
=========================== */
function GlitchHalftonePanel({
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
}) {
  const [fxMode, setFxMode] = useState<CreativeFxMode>('halftone');
  const [intensity, setIntensity] = useState(48);
  const [colorA, setColorA] = useState('#1E1B4B');
  const [colorB, setColorB] = useState('#FDE047');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    let cancelled = false;
    void loadImg(selectedPhoto.originalUrl).then((img) => {
      if (cancelled) return;
      const out = renderCreativeFxCanvas(img, fxMode, intensity, colorA, colorB, 960);
      const c = canvasRef.current;
      if (c) {
        c.width = out.width;
        c.height = out.height;
        c.getContext('2d')?.drawImage(out, 0, 0);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedPhoto, fxMode, intensity, colorA, colorB]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <Sparkles className="w-4 h-4 hc-accent-text" />
            <span>Glitch, Halftone &amp; Duotone Pixel FX</span>
          </div>
          {selectedPhoto ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `FX_${fxMode}.png`);
                }}
                className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Save to Library
              </button>
              <button
                type="button"
                onClick={() => {
                  canvasRef.current?.toBlob((b) => b && downloadBlob(b, `fx-${fxMode}.png`), 'image/png');
                }}
                className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          ) : (
            <button type="button" onClick={onLoadSamples} className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold cursor-pointer">
              Load Samples
            </button>
          )}
        </div>
        {selectedPhoto && (
          <div className="rounded-2xl bg-slate-950 p-3 flex items-center justify-center min-h-[280px]">
            <canvas ref={canvasRef} className="max-w-full max-h-[420px] rounded-xl block" />
          </div>
        )}
      </div>

      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'halftone', label: 'Pop Halftone' },
            { id: 'glitch', label: 'RGB Glitch Split' },
            { id: 'duotone', label: 'Duotone Gradient' },
            { id: 'vhs', label: 'VHS Scanlines' },
            { id: 'pixelate', label: '8-Bit Mosaic' },
            { id: 'threshold', label: 'Stencil Ink' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setFxMode(m.id as CreativeFxMode)}
              className={`m3-morph-btn py-2 px-3 border font-semibold cursor-pointer ${
                fxMode === m.id ? 'hc-accent-soft' : 'hc-soft'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between font-medium mb-1">
            <span>Effect Intensity</span>
            <span className="font-mono tabular-nums">{intensity}%</span>
          </div>
          <input type="range" min={10} max={100} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full studio-slider" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="hc-soft px-3 py-2 rounded-xl border flex items-center justify-between">
            <span className="font-semibold">Shadow / Dot</span>
            <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
          </label>
          <label className="hc-soft px-3 py-2 rounded-xl border flex items-center justify-between">
            <span className="font-semibold">Highlight</span>
            <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
          </label>
        </div>

        {photos.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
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
        )}
      </div>
    </div>
  );
}

/* ===========================
   10. SOCIAL CAROUSEL & GRID SLICER (ZIP EXPORT)
=========================== */
function CarouselSlicerPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onLoadSamples,
  onToast,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onLoadSamples: () => void;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(1);
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    let cancelled = false;
    void loadImg(selectedPhoto.originalUrl).then((img) => {
      if (cancelled) return;
      const c = canvasRef.current;
      if (!c) return;
      c.width = 900;
      c.height = Math.round(900 * (rows / cols));
      const ctx = c.getContext('2d')!;
      const scale = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
      ctx.drawImage(img, c.width / 2 - (img.naturalWidth * scale) / 2, c.height / 2 - (img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      for (let i = 1; i < cols; i++) {
        const x = (c.width / cols) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, c.height);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const y = (c.height / rows) * j;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(c.width, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedPhoto, cols, rows]);

  const handleDownloadZip = async () => {
    if (!selectedPhoto) return;
    setExporting(true);
    try {
      const img = await loadImg(selectedPhoto.originalUrl);
      const tileSize = 1080;
      const fullW = tileSize * cols;
      const fullH = tileSize * rows;
      const master = document.createElement('canvas');
      master.width = fullW;
      master.height = fullH;
      const mCtx = master.getContext('2d')!;
      const scale = Math.max(fullW / img.naturalWidth, fullH / img.naturalHeight);
      mCtx.drawImage(img, fullW / 2 - (img.naturalWidth * scale) / 2, fullH / 2 - (img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);

      const zip = new JSZip();
      let idx = 1;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const tile = document.createElement('canvas');
          tile.width = tileSize;
          tile.height = tileSize;
          tile.getContext('2d')?.drawImage(master, col * tileSize, r * tileSize, tileSize, tileSize, 0, 0, tileSize, tileSize);
          const blob = await new Promise<Blob | null>((res) => tile.toBlob(res, 'image/png'));
          if (blob) zip.file(`slide_${String(idx).padStart(2, '0')}.png`, blob);
          idx++;
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `carousel-${cols}x${rows}-1080px.zip`);
      onToast(`Exported ${cols * rows} crisp 1080×1080 slides in ZIP!`);
    } catch {
      onToast('Failed to export sliced carousel ZIP.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="hc-panel border rounded-[24px] p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
          <Scissors className="w-5 h-5 hc-accent-text" />
          <span>Social Carousel &amp; IG Grid Slicer ({cols}×{rows} = {cols * rows} Tiles)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: '3-Slide Carousel', c: 3, r: 1 },
            { label: '4-Slide Carousel', c: 4, r: 1 },
            { label: '5-Slide Carousel', c: 5, r: 1 },
            { label: '3×2 IG Grid', c: 3, r: 2 },
            { label: '3×3 IG Grid', c: 3, r: 3 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setCols(preset.c);
                setRows(preset.r);
              }}
              className={`m3-morph-btn px-3 py-1.5 border text-xs font-semibold cursor-pointer ${
                cols === preset.c && rows === preset.r ? 'hc-accent-soft' : 'hc-soft'
              }`}
            >
              {preset.label}
            </button>
          ))}
          {selectedPhoto ? (
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleDownloadZip()}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Download ZIP ({cols * rows} PNGs)</span>
            </button>
          ) : (
            <button type="button" onClick={onLoadSamples} className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold cursor-pointer">
              Load Samples
            </button>
          )}
        </div>
      </div>

      {selectedPhoto && (
        <>
          <canvas ref={canvasRef} className="max-w-full max-h-[380px] mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 block" />
          <div className="flex flex-wrap gap-1.5">
            {photos.slice(0, 12).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPhoto(p.id)}
                className={`w-11 h-11 rounded-xl overflow-hidden border-2 cursor-pointer ${
                  selectedPhoto.id === p.id ? 'border-blue-500' : 'border-transparent'
                }`}
              >
                <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ===========================
   11. WATERMARK & BATCH STAMP STUDIO
=========================== */
function WatermarkStampPanel({
  photos,
  selectedPhoto,
  onSelectPhoto,
  onLoadSamples,
  onSaveCanvasAsPhoto,
  onToast,
}: {
  photos: PhotoAsset[];
  selectedPhoto: PhotoAsset | null;
  onSelectPhoto: (id: string) => void;
  onLoadSamples: () => void;
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [text, setText] = useState('© HERECOLLAGE STUDIO');
  const [mode, setMode] = useState<'tiled' | 'corner'>('tiled');
  const [opacity, setOpacity] = useState(0.32);
  const [angle, setAngle] = useState(-28);
  const [color, setColor] = useState('#FFFFFF');
  const [batchBusy, setBatchBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const stampOntoCanvas = async (photo: PhotoAsset, maxDim = 1200): Promise<HTMLCanvasElement> => {
    const img = await loadImg(photo.originalUrl);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, w, h);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    const fSize = Math.max(18, Math.round(Math.min(w, h) * 0.042));
    ctx.font = `700 ${fSize}px Outfit, sans-serif`;

    if (mode === 'corner') {
      ctx.textAlign = 'right';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 8;
      ctx.fillText(text, w - 28, h - 28);
    } else {
      ctx.translate(w / 2, h / 2);
      ctx.rotate((angle * Math.PI) / 180);
      const stepX = Math.max(220, text.length * fSize * 0.78);
      const stepY = Math.max(110, fSize * 3.4);
      for (let y = -h; y < h; y += stepY) {
        for (let x = -w; x < w; x += stepX) {
          ctx.fillText(text, x, y);
        }
      }
    }
    ctx.restore();
    return c;
  };

  useEffect(() => {
    if (!selectedPhoto) return;
    let cancelled = false;
    const run = async () => {
      const img = await loadImg(selectedPhoto.originalUrl);
      if (cancelled) return;
      const scale = Math.min(1, 960 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const c = canvasRef.current;
      if (!c) return;
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      const fSize = Math.max(18, Math.round(Math.min(w, h) * 0.042));
      ctx.font = `700 ${fSize}px Outfit, sans-serif`;

      if (mode === 'corner') {
        ctx.textAlign = 'right';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 8;
        ctx.fillText(text, w - 28, h - 28);
      } else {
        ctx.translate(w / 2, h / 2);
        ctx.rotate((angle * Math.PI) / 180);
        const stepX = Math.max(220, text.length * fSize * 0.78);
        const stepY = Math.max(110, fSize * 3.4);
        for (let y = -h; y < h; y += stepY) {
          for (let x = -w; x < w; x += stepX) {
            ctx.fillText(text, x, y);
          }
        }
      }
      ctx.restore();
    };
    void run().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedPhoto, text, mode, opacity, angle, color]);

  const handleBatchZip = async () => {
    if (photos.length === 0) return;
    setBatchBusy(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < photos.length; i++) {
        const stamped = await stampOntoCanvas(photos[i], 1600);
        const blob = await new Promise<Blob | null>((r) => stamped.toBlob(r, 'image/jpeg', 0.92));
        if (blob) zip.file(`watermarked_${i + 1}_${photos[i].name.replace(/\.[^.]+$/, '')}.jpg`, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `watermarked-batch-${photos.length}.zip`);
      onToast(`Batch-stamped ${photos.length} photos into ZIP!`);
    } finally {
      setBatchBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <Stamp className="w-4 h-4 hc-accent-text" />
            <span>Watermark &amp; Batch Copyright Stamp</span>
          </div>
          {selectedPhoto ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (canvasRef.current) void onSaveCanvasAsPhoto(canvasRef.current, `Stamped_${selectedPhoto.name}`);
                }}
                className="m3-morph-btn hc-accent-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Save Copy
              </button>
              <button
                type="button"
                disabled={batchBusy || photos.length === 0}
                onClick={() => void handleBatchZip()}
                className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {batchBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>Batch Stamp All ({photos.length}) ZIP</span>
              </button>
            </div>
          ) : (
            <button type="button" onClick={onLoadSamples} className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold cursor-pointer">
              Load Samples
            </button>
          )}
        </div>
        {selectedPhoto && (
          <div className="rounded-2xl bg-slate-950 p-3 flex items-center justify-center min-h-[260px]">
            <canvas ref={canvasRef} className="max-w-full max-h-[410px] rounded-xl block" />
          </div>
        )}
      </div>

      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">Watermark Text</span>
          <input value={text} onChange={(e) => setText(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-semibold" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(['tiled', 'corner'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`m3-morph-btn py-2 border font-semibold capitalize cursor-pointer ${
                mode === m ? 'hc-accent-soft' : 'hc-soft'
              }`}
            >
              {m === 'tiled' ? 'Tiled Grid' : 'Corner Badge'}
            </button>
          ))}
        </div>
        <div>
          <div className="flex justify-between font-medium mb-1">
            <span>Opacity</span>
            <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
          </div>
          <input type="range" min={0.08} max={0.95} step={0.02} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full studio-slider" />
        </div>
        {mode === 'tiled' && (
          <div>
            <div className="flex justify-between font-medium mb-1">
              <span>Rotation Angle</span>
              <span className="font-mono tabular-nums">{angle}°</span>
            </div>
            <input type="range" min={-60} max={60} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full studio-slider" />
          </div>
        )}
        <label className="flex items-center justify-between">
          <span className="font-semibold">Ink Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-9 h-7 rounded cursor-pointer" />
        </label>
        {photos.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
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
        )}
      </div>
    </div>
  );
}

/* ===========================
   12. HISTOGRAM & COLOR SCOPE ANALYZER
=========================== */
function ColorScopePanel({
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
  const [metrics, setMetrics] = useState<ScopeMetrics | null>(null);
  const [autoFix, setAutoFix] = useState(false);
  const histRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    let cancelled = false;
    void loadImg(selectedPhoto.originalUrl).then((img) => {
      if (cancelled) return;
      const scope = analyzeImageScope(img);
      setMetrics(scope);

      // Draw RGB histogram
      const hc = histRef.current;
      if (hc) {
        hc.width = 512;
        hc.height = 180;
        const hctx = hc.getContext('2d')!;
        hctx.fillStyle = '#090D16';
        hctx.fillRect(0, 0, 512, 180);

        const maxBin = Math.max(1, ...scope.rBins, ...scope.gBins, ...scope.bBins);
        const drawCurve = (bins: number[], stroke: string, fill: string) => {
          hctx.beginPath();
          hctx.moveTo(0, 180);
          bins.forEach((v, idx) => {
            const x = (idx / 63) * 512;
            const y = 180 - Math.min(172, (v / maxBin) * 168);
            hctx.lineTo(x, y);
          });
          hctx.lineTo(512, 180);
          hctx.closePath();
          hctx.fillStyle = fill;
          hctx.fill();
          hctx.strokeStyle = stroke;
          hctx.lineWidth = 2;
          hctx.stroke();
        };

        hctx.globalCompositeOperation = 'screen';
        drawCurve(scope.rBins, '#EF4444', 'rgba(239,68,68,0.28)');
        drawCurve(scope.gBins, '#22C55E', 'rgba(34,197,94,0.28)');
        drawCurve(scope.bBins, '#3B82F6', 'rgba(59,130,246,0.28)');
        hctx.globalCompositeOperation = 'source-over';
      }

      // Draw photo preview with optional Auto-Levels Contrast fix
      const pc = previewRef.current;
      if (pc) {
        const s = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
        pc.width = Math.round(img.naturalWidth * s);
        pc.height = Math.round(img.naturalHeight * s);
        const pctx = pc.getContext('2d')!;
        pctx.filter = autoFix ? 'contrast(114%) brightness(104%) saturate(110%)' : 'none';
        pctx.drawImage(img, 0, 0, pc.width, pc.height);
        pctx.filter = 'none';
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedPhoto, autoFix]);

  return (
    <div className="hc-panel border rounded-[24px] p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
          <Activity className="w-5 h-5 hc-accent-text" />
          <span>Histogram, Dynamic Range &amp; Color Scope</span>
        </div>
        {selectedPhoto ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoFix((v) => !v)}
              className={`m3-morph-btn border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                autoFix ? 'hc-accent-bg' : 'hc-soft'
              }`}
            >
              {autoFix ? 'Auto-Balance Active' : '1-Click Auto Levels'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (previewRef.current) void onSaveCanvasAsPhoto(previewRef.current, `Balanced_${selectedPhoto.name}`);
              }}
              className="m3-morph-btn hc-accent-soft border px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Save Balanced Photo
            </button>
          </div>
        ) : (
          <button type="button" onClick={onLoadSamples} className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold cursor-pointer">
            Load Samples
          </button>
        )}
      </div>

      {selectedPhoto && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6">
            <canvas ref={previewRef} className="w-full max-h-[340px] object-contain rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 block" />
          </div>
          <div className="lg:col-span-6 space-y-3">
            <canvas ref={histRef} className="w-full h-44 rounded-2xl border border-slate-800 block" />
            {metrics && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="hc-soft border p-3 rounded-2xl">
                  <p className="text-[11px] text-slate-500">Mean Luma</p>
                  <p className="font-mono text-base font-bold tabular-nums">{metrics.meanLuma}%</p>
                </div>
                <div className="hc-soft border p-3 rounded-2xl">
                  <p className="text-[11px] text-slate-500">Saturation</p>
                  <p className="font-mono text-base font-bold tabular-nums">{metrics.saturationPct}%</p>
                </div>
                <div className="hc-soft border p-3 rounded-2xl">
                  <p className="text-[11px] text-slate-500">Highlight Clip</p>
                  <p className="font-mono text-base font-bold tabular-nums text-amber-500">{metrics.highlightClipPct}%</p>
                </div>
                <div className="hc-soft border p-3 rounded-2xl">
                  <p className="text-[11px] text-slate-500">Shadow Clip</p>
                  <p className="font-mono text-base font-bold tabular-nums text-blue-500">{metrics.shadowClipPct}%</p>
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {photos.slice(0, 12).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(p.id)}
                  className={`w-10 h-10 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    selectedPhoto.id === p.id ? 'border-blue-500' : 'border-transparent'
                  }`}
                >
                  <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===========================
   13. VECTOR STENCIL & SEAL CRAFT
=========================== */
function VectorCraftPanel({
  onSaveCanvasAsPhoto,
  onSaveSvgAsMedia,
}: {
  onSaveCanvasAsPhoto: (canvas: HTMLCanvasElement, name: string) => Promise<void>;
  onSaveSvgAsMedia: (svg: string, name: string) => Promise<void>;
}) {
  const [frame, setFrame] = useState<VectorBadgeFrame>('seal');
  const [topText, setTopText] = useState('HERECOLLAGE STUDIO');
  const [centerMonogram, setCenterMonogram] = useState('HC');
  const [bottomText, setBottomText] = useState('EST · 2026');
  const [primaryColor, setPrimaryColor] = useState('#1D4ED8');
  const [secondaryColor, setSecondaryColor] = useState('#0F172A');
  const [bgColor, setBgColor] = useState('#EFF6FF');
  const [strokeWidth, setStrokeWidth] = useState(12);

  const svgMarkup = useMemo(
    () =>
      buildVectorCraftSvg({
        frame,
        topText,
        centerMonogram,
        bottomText,
        primaryColor,
        secondaryColor,
        bgColor,
        strokeWidth,
      }),
    [frame, topText, centerMonogram, bottomText, primaryColor, secondaryColor, bgColor, strokeWidth]
  );

  const svgDataUrl = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`, [svgMarkup]);

  const handleSavePng = async () => {
    const img = await loadImg(svgDataUrl);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    c.getContext('2d')?.drawImage(img, 0, 0, 512, 512);
    await onSaveCanvasAsPhoto(c, `Vector_Badge_${centerMonogram || 'HC'}.png`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-7 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            <Award className="w-4 h-4 hc-accent-text" />
            <span>Vector Seal, Shield &amp; Badge Craft</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void onSaveSvgAsMedia(svgMarkup, `Badge_${centerMonogram}.svg`)}
              className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Add SVG Media
            </button>
            <button
              type="button"
              onClick={() => void handleSavePng()}
              className="m3-morph-btn hc-accent-soft border inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 hc-accent-text" />
              <span>Add PNG Sticker</span>
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([svgMarkup], { type: 'image/svg+xml' }), `vector-badge-${frame}.svg`)}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download SVG</span>
            </button>
          </div>
        </div>
        <div className="checkerboard-bg rounded-2xl p-6 flex items-center justify-center border border-slate-200 dark:border-slate-800">
          <img src={svgDataUrl} alt="Vector badge craft preview" className="w-64 h-64 sm:w-80 sm:h-80 object-contain" />
        </div>
      </div>

      <div className="xl:col-span-5 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3.5 text-xs">
        <div className="grid grid-cols-3 gap-1.5">
          {(['seal', 'shield', 'hexagon', 'starburst', 'squircle', 'ribbon'] as VectorBadgeFrame[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFrame(f)}
              className={`m3-morph-btn py-2 px-2 border font-semibold capitalize cursor-pointer inline-flex items-center justify-center gap-1 ${
                frame === f ? 'hc-accent-soft' : 'hc-soft'
              }`}
            >
              <Shield className="w-3 h-3" />
              <span>{f}</span>
            </button>
          ))}
        </div>
        <label className="block space-y-1">
          <span className="font-semibold">Top Curved Text</span>
          <input value={topText} onChange={(e) => setTopText(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-semibold" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Center Monogram / Year</span>
          <input value={centerMonogram} maxLength={5} onChange={(e) => setCenterMonogram(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-bold text-base" />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Bottom Curved / Ribbon Text</span>
          <input value={bottomText} onChange={(e) => setBottomText(e.target.value)} className="w-full px-3 py-2 rounded-xl hc-soft border font-semibold" />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label className="hc-soft p-2 rounded-xl border flex flex-col gap-1 items-center">
            <span>Frame</span>
            <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-9 h-6 rounded cursor-pointer" />
          </label>
          <label className="hc-soft p-2 rounded-xl border flex flex-col gap-1 items-center">
            <span>Monogram</span>
            <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="w-9 h-6 rounded cursor-pointer" />
          </label>
          <label className="hc-soft p-2 rounded-xl border flex flex-col gap-1 items-center">
            <span>Fill</span>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-9 h-6 rounded cursor-pointer" />
          </label>
        </div>
        <div>
          <div className="flex justify-between font-medium mb-1">
            <span>Outline Stroke</span>
            <span className="font-mono tabular-nums">{strokeWidth}px</span>
          </div>
          <input type="range" min={2} max={24} value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-full studio-slider" />
        </div>
      </div>
    </div>
  );
}
