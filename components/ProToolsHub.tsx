'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AudioWaveform,
  Award,
  Grid,
  LayoutGrid,
  Menu,
  Palette,
  QrCode,
  Quote,
  Scissors,
  Search,
  Sliders,
  Smartphone,
  Sparkles,
  Stamp,
  X,
  Zap,
} from 'lucide-react';
import { MediaAsset, PhotoAsset } from '@/lib/types';
import { uid } from '@/lib/collage-engine';
import { M3_EASE_EFFECTS } from '@/lib/m3-expressive';
import AudioToolPanel from './tools/AudioToolPanel';
import VisualCanvasTools from './tools/VisualCanvasTools';
import FxAndUtilityTools from './tools/FxAndUtilityTools';

export type ProToolId =
  | 'full-audio'
  | 'magic-banner'
  | 'core-edit'
  | 'thumbnails-blast'
  | 'palette-extractor'
  | 'qr-ticket'
  | 'mockup-3d'
  | 'pattern-lab'
  | 'glitch-halftone'
  | 'carousel-slicer'
  | 'watermark-stamp'
  | 'color-scope'
  | 'quote-meme'
  | 'vector-craft';

export interface ProToolMeta {
  id: ProToolId;
  title: string;
  tagline: string;
  category: 'Audio' | 'Design' | 'Photo' | 'Batch' | 'Vector';
  icon: React.ComponentType<{ className?: string }>;
  toneClass: string;
}

export const PRO_TOOLS_CATALOG: ProToolMeta[] = [
  {
    id: 'full-audio',
    title: 'Full Audio Studio',
    tagline: 'Synth tracks, mic recorder, 3-band EQ, echo, trim & WAV master',
    category: 'Audio',
    icon: AudioWaveform,
    toneClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  {
    id: 'magic-banner',
    title: 'Magic Banner Studio',
    tagline: 'Multi-size YouTube, LinkedIn, Hero & promo banners with shuffle',
    category: 'Design',
    icon: LayoutGrid,
    toneClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  },
  {
    id: 'core-edit',
    title: 'Core Edit Lab',
    tagline: 'Exposure, highlights, shadows, vibrance, clarity, grain & wipe compare',
    category: 'Photo',
    icon: Sliders,
    toneClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'thumbnails-blast',
    title: 'Thumbnails Blast',
    tagline: 'High-CTR 1280×720 YouTube covers with 3 simultaneous variants',
    category: 'Design',
    icon: Zap,
    toneClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  {
    id: 'mockup-3d',
    title: '3D Perspective Mockups',
    tagline: 'Tilt phones, laptops, framed posters & cards with floor shadow',
    category: 'Design',
    icon: Smartphone,
    toneClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'palette-extractor',
    title: 'Palette & Contrast Lab',
    tagline: 'Extract 6 dominant HEX colors + WCAG contrast + Brand Card PNG',
    category: 'Photo',
    icon: Palette,
    toneClass: 'bg-pink-500/15 text-pink-600 dark:text-pink-400',
  },
  {
    id: 'pattern-lab',
    title: 'Seamless Pattern Lab',
    tagline: 'Terrazzo, Bauhaus, Topo & Isometric SVG/PNG tile generator',
    category: 'Vector',
    icon: Grid,
    toneClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
  },
  {
    id: 'glitch-halftone',
    title: 'Glitch & Halftone FX',
    tagline: 'CMYK Pop dots, RGB chromatic split, VHS scanlines & Duotone',
    category: 'Photo',
    icon: Sparkles,
    toneClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  },
  {
    id: 'carousel-slicer',
    title: 'Carousel & IG Slicer',
    tagline: 'Slice panoramas into 3–5 carousel slides or 3×3 grids into ZIP',
    category: 'Batch',
    icon: Scissors,
    toneClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
  },
  {
    id: 'watermark-stamp',
    title: 'Watermark Batch Stamp',
    tagline: 'Tiled diagonal or corner watermark across 1 or all photos (ZIP)',
    category: 'Batch',
    icon: Stamp,
    toneClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  },
  {
    id: 'color-scope',
    title: 'Histogram & Color Scope',
    tagline: 'Live RGB histogram, highlight/shadow clip metrics & auto-levels',
    category: 'Photo',
    icon: Activity,
    toneClass: 'bg-lime-500/15 text-lime-600 dark:text-lime-400',
  },
  {
    id: 'quote-meme',
    title: 'Quote & Meme Forge',
    tagline: 'Editorial quotes, Nepali/Hindi cards, social cards & classic memes',
    category: 'Design',
    icon: Quote,
    toneClass: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400',
  },
  {
    id: 'qr-ticket',
    title: 'QR & Event Ticket Studio',
    tagline: 'Perforated VIP digital event passes with scannable custom QR',
    category: 'Batch',
    icon: QrCode,
    toneClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  },
  {
    id: 'vector-craft',
    title: 'Vector Seal & Badge Craft',
    tagline: 'Curved arc text badges, shields, hexagons & starbursts in SVG/PNG',
    category: 'Vector',
    icon: Award,
    toneClass: 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-500',
  },
];

interface ProToolsHubProps {
  activeTool: ProToolId;
  onSelectTool: (id: ProToolId) => void;
  photos: PhotoAsset[];
  mediaAssets: MediaAsset[];
  onUploadPhotoFiles: (files: File[]) => void;
  onLoadSamples: () => void;
  onAddPhotoAsset: (asset: PhotoAsset) => void;
  onAddMediaAsset: (asset: MediaAsset) => void;
  onToast: (msg: string, type?: 'info' | 'error') => void;
  studioBgCss: string;
}

export default function ProToolsHub({
  activeTool,
  onSelectTool,
  photos,
  mediaAssets,
  onUploadPhotoFiles,
  onLoadSamples,
  onAddPhotoAsset,
  onAddMediaAsset,
  onToast,
  studioBgCss,
}: ProToolsHubProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProToolMeta['category']>('All');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>(photos[0]?.id || '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectedPhoto = useMemo(
    () => photos.find((p) => p.id === selectedPhotoId) || photos[0] || null,
    [photos, selectedPhotoId]
  );

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRO_TOOLS_CATALOG.filter((tool) => {
      const catMatch = categoryFilter === 'All' || tool.category === categoryFilter;
      const qMatch =
        !q ||
        tool.title.toLowerCase().includes(q) ||
        tool.tagline.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [search, categoryFilter]);

  const currentMeta =
    PRO_TOOLS_CATALOG.find((t) => t.id === activeTool) || PRO_TOOLS_CATALOG[0];

  const handleSaveCanvasAsPhoto = async (canvas: HTMLCanvasElement, name: string) => {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) {
      onToast('Could not capture image buffer.', 'error');
      return;
    }
    const url = URL.createObjectURL(blob);
    const asset: PhotoAsset = {
      id: uid('tool_img'),
      name,
      size: blob.size,
      type: 'image/png',
      lastModified: Date.now(),
      width: canvas.width,
      height: canvas.height,
      originalUrl: url,
      thumbUrl: url,
      blob,
    };
    onAddPhotoAsset(asset);
    setSelectedPhotoId(asset.id);
    onToast(`Saved "${name}" (${canvas.width}×${canvas.height}) to Project Library!`);
  };

  const handleSaveSvgAsMedia = async (svg: string, name: string) => {
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    onAddMediaAsset({
      id: uid('tool_svg'),
      name,
      kind: 'svg',
      mimeType: 'image/svg+xml',
      size: blob.size,
      url,
      thumbUrl: url,
      blob,
    });
    onToast(`Added vector "${name}" to Studio Media Assets!`);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-3.5 border-b border-slate-200/70 dark:border-slate-800 space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 14 creative tools..."
            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl hc-soft border focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {(['All', 'Audio', 'Design', 'Photo', 'Batch', 'Vector'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'hc-accent-bg'
                  : 'hc-soft text-slate-600 dark:text-slate-300 hover:opacity-90'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {filteredTools.map((tool) => {
          const Icon = tool.icon;
          const active = tool.id === activeTool;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                onSelectTool(tool.id);
                setMobileMenuOpen(false);
              }}
              className={`m3-morph-btn w-full p-2.5 text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                active
                  ? 'hc-accent-soft border'
                  : 'hover:bg-black/5 dark:hover:bg-white/5 border border-transparent'
              }`}
            >
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${tool.toneClass}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {tool.title}
                  </p>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{tool.category}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                  {tool.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden" style={{ background: studioBgCss }}>
      {/* Desktop Left Tools Rail */}
      <aside className="hidden lg:flex w-72 xl:w-80 hc-panel border-r flex-col shrink-0">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer for Tools List */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-80 max-w-[85vw] h-full hc-panel border-r flex flex-col"
            >
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <span className="font-display font-bold text-sm">Pro Tools (14)</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-full cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">{renderSidebarContent()}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Active Tool Viewport */}
      <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 space-y-4">
        {/* Top Tool Header + Quick Pill Switcher */}
        <div className="hc-panel border rounded-[24px] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden m3-morph-btn hc-soft border p-2 cursor-pointer shrink-0"
              aria-label="Open tool list"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${currentMeta.toneClass}`}>
              <currentMeta.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {currentMeta.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {currentMeta.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {PRO_TOOLS_CATALOG.slice(0, 6).map((tItem) => (
              <button
                key={tItem.id}
                type="button"
                onClick={() => onSelectTool(tItem.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  activeTool === tItem.id
                    ? 'hc-accent-bg border-transparent'
                    : 'hc-soft text-slate-700 dark:text-slate-200 hover:opacity-90'
                }`}
              >
                {tItem.title}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTool}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: M3_EASE_EFFECTS }}
          >
            {activeTool === 'full-audio' ? (
              <AudioToolPanel
                mediaAssets={mediaAssets}
                onAddMediaAsset={onAddMediaAsset}
                onToast={onToast}
              />
            ) : activeTool === 'magic-banner' ||
              activeTool === 'core-edit' ||
              activeTool === 'thumbnails-blast' ||
              activeTool === 'mockup-3d' ||
              activeTool === 'quote-meme' ||
              activeTool === 'qr-ticket' ? (
              <VisualCanvasTools
                toolId={activeTool}
                photos={photos}
                selectedPhoto={selectedPhoto}
                onSelectPhoto={setSelectedPhotoId}
                onUploadPhotoFiles={onUploadPhotoFiles}
                onLoadSamples={onLoadSamples}
                onSaveCanvasAsPhoto={handleSaveCanvasAsPhoto}
                onToast={onToast}
              />
            ) : (
              <FxAndUtilityTools
                toolId={activeTool}
                photos={photos}
                selectedPhoto={selectedPhoto}
                onSelectPhoto={setSelectedPhotoId}
                onLoadSamples={onLoadSamples}
                onSaveCanvasAsPhoto={handleSaveCanvasAsPhoto}
                onSaveSvgAsMedia={handleSaveSvgAsMedia}
                onToast={onToast}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
