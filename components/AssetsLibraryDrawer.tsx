'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Film,
  FolderPlus,
  Image as ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ASSET_CATEGORIES,
  AssetCategoryId,
  PREMADE_BACKGROUND_PRESETS,
  PREMADE_SVG_ASSETS,
  PremadeBackgroundPreset,
  PremadeSvgAsset,
  svgMarkupToDataUrl,
} from '@/lib/assets-catalog';
import { AssetFolder, CanvasBackground, MediaAsset } from '@/lib/types';
import { AiRequestError, buildOfflineProceduralSvg, postAiJson } from '@/lib/ai-client';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface AssetsLibraryDrawerProps {
  mediaAssets: MediaAsset[];
  folders: AssetFolder[];
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onAssignAssetFolder: (assetId: string, folderId: string | undefined) => void;
  onUploadMediaFiles: (files: File[], folderId?: string) => Promise<void>;
  onUploadCustomFont: (file: File) => Promise<void>;
  onDeleteMediaAsset: (id: string) => void;
  onAddSvgToCanvas: (asset: { title: string; url: string }) => void;
  onApplyBackgroundPreset: (bg: Partial<CanvasBackground>) => void;
  onAddMediaToCanvas: (asset: MediaAsset) => void;
  onAddAiGeneratedMedia?: (asset: MediaAsset) => void;
  t?: TranslationStrings;
}

export default function AssetsLibraryDrawer({
  mediaAssets,
  folders,
  onCreateFolder,
  onDeleteFolder,
  onAssignAssetFolder,
  onUploadMediaFiles,
  onUploadCustomFont,
  onDeleteMediaAsset,
  onAddSvgToCanvas,
  onApplyBackgroundPreset,
  onAddMediaToCanvas,
  onAddAiGeneratedMedia,
  t,
}: AssetsLibraryDrawerProps) {
  const tr = t || getTranslations('en');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AssetCategoryId | 'uploads'>('all');
  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [newFolderName, setNewFolderName] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<{ msg: string; hint?: string } | null>(null);
  const [showAllAssets, setShowAllAssets] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  const query = search.trim().toLowerCase();

  const filteredSvgAssets = useMemo(() => {
    if (category === 'backgrounds' || category === 'uploads') return [];
    return PREMADE_SVG_ASSETS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.tags.some((tg) => tg.includes(query))
      );
    });
  }, [category, query]);

  const filteredBgPresets = useMemo(() => {
    if (category !== 'all' && category !== 'backgrounds') return [];
    return PREMADE_BACKGROUND_PRESETS.filter((bg) => {
      if (!query) return true;
      return (
        bg.title.toLowerCase().includes(query) ||
        bg.useCase.toLowerCase().includes(query) ||
        bg.tags.some((tg) => tg.includes(query))
      );
    });
  }, [category, query]);

  const filteredUploads = useMemo(() => {
    if (category !== 'all' && category !== 'uploads') return [];
    return mediaAssets.filter((m) => {
      if (activeFolderId !== 'all' && (m.folderId || 'unfiled') !== activeFolderId) return false;
      if (!query) return true;
      return m.name.toLowerCase().includes(query) || m.kind.includes(query);
    });
  }, [mediaAssets, category, activeFolderId, query]);

  const handleGenerateAiAsset = async () => {
    if (!aiPrompt.trim()) return;
    setAiBusy(true);
    setAiError(null);
    try {
      let res: { title: string; svg: string };
      try {
        res = await postAiJson<{ title: string; svg: string }>('/api/ai', {
          action: 'ai-svg-asset',
          prompt: aiPrompt.trim(),
          category: category === 'backgrounds' ? 'background' : 'sticker',
        });
      } catch (aiErr) {
        if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
          res = buildOfflineProceduralSvg(aiPrompt.trim());
        } else {
          throw aiErr;
        }
      }
      const url = svgMarkupToDataUrl(res.svg);
      if (category === 'backgrounds') {
        onApplyBackgroundPreset({ type: 'image', imageUrl: url, imageBlur: 0 });
      } else {
        onAddSvgToCanvas({ title: res.title, url });
      }
      if (onAddAiGeneratedMedia) {
        const blob = new Blob([res.svg], { type: 'image/svg+xml;charset=utf-8' });
        onAddAiGeneratedMedia({
          id: `ai-asset-${Date.now()}`,
          name: `${res.title || 'AI Graphic'}.svg`,
          kind: 'svg',
          mimeType: 'image/svg+xml',
          size: blob.size,
          url,
          thumbUrl: url,
          width: 1000,
          height: 1000,
          folderId: activeFolderId !== 'all' && activeFolderId !== 'unfiled' ? activeFolderId : undefined,
          blob,
        });
      }
      setAiPrompt('');
    } catch (err) {
      if (err instanceof AiRequestError) {
        setAiError({ msg: err.message, hint: err.actionHint });
      } else {
        setAiError({ msg: err instanceof Error ? err.message : 'Asset generation failed.' });
      }
    } finally {
      setAiBusy(false);
    }
  };

  const handleDragSvgAsset = (e: React.DragEvent, asset: PremadeSvgAsset) => {
    const url = svgMarkupToDataUrl(asset.svg);
    e.dataTransfer.setData(
      'text/herecollage-asset',
      JSON.stringify({ title: asset.title, url, kind: 'svg', category: asset.category })
    );
  };

  const handleDragBgPreset = (e: React.DragEvent, bg: PremadeBackgroundPreset) => {
    e.dataTransfer.setData('text/herecollage-bg', JSON.stringify(bg.background));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            {tr.assetsLibraryTitle}
          </h2>
          <span className="hc-accent-soft hc-accent-text px-1.5 py-0.5 text-[9px] font-bold rounded border tabular-nums">
            {PREMADE_SVG_ASSETS.length + PREMADE_BACKGROUND_PRESETS.length}+
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-400 tabular-nums hidden sm:inline">
          Drag / Click
        </span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr.searchAssetsPlaceholder}
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
        />
      </div>

      {/* Custom Import Buttons */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="hc-accent-bg inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[11px] font-semibold hover:opacity-90 rounded-lg cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{tr.uploadCustomAsset}</span>
        </button>
        <button
          type="button"
          onClick={() => fontInputRef.current?.click()}
          className="hc-soft inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:opacity-90 rounded-lg cursor-pointer"
        >
          <Type className="w-3.5 h-3.5 hc-accent-text shrink-0" />
          <span className="truncate">{tr.uploadFontBtn}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.svg,.gif,.webp,.tif,.tiff,video/mp4,video/quicktime,video/webm,audio/*"
          className="hidden"
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            if (files.length > 0) {
              await onUploadMediaFiles(
                files,
                activeFolderId !== 'all' && activeFolderId !== 'unfiled' ? activeFolderId : undefined
              );
              setCategory('uploads');
            }
            e.target.value = '';
          }}
        />
        <input
          ref={fontInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) await onUploadCustomFont(f);
            e.target.value = '';
          }}
        />
      </div>

      {/* Category Filter */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1 pb-0.5">
        {(
          [
            ['all', `${tr.allCategories} (${PREMADE_SVG_ASSETS.length})`],
            ['uploads', `${tr.tabAssets} (${mediaAssets.length})`],
            ...ASSET_CATEGORIES.map((c) => [
              c.id,
              `${c.label} (${PREMADE_SVG_ASSETS.filter((a) => a.category === c.id).length})`,
            ]),
            ['backgrounds', `${tr.tabBackdrop} (${PREMADE_BACKGROUND_PRESETS.length})`],
          ] as [AssetCategoryId | 'uploads', string][]
        ).map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setCategory(id);
              setShowAllAssets(id !== 'all');
            }}
            className={`px-2 py-0.5 text-[10px] font-semibold rounded border cursor-pointer shrink-0 transition-colors ${
              category === id
                ? 'hc-accent-bg'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:opacity-80'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* AI Graphic Generator */}
      <div className="hc-soft p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100">
          <Sparkles className="w-3.5 h-3.5 hc-accent-text" />
          <span>{tr.generateAiAssetBtn}</span>
        </div>
        <div className="flex gap-1">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="e.g. Gold floral corner or neon frame..."
            className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <button
            type="button"
            disabled={aiBusy || !aiPrompt.trim()}
            onClick={() => void handleGenerateAiAsset()}
            className="hc-accent-bg px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 disabled:opacity-45 rounded cursor-pointer inline-flex items-center gap-1 shrink-0"
          >
            {aiBusy && <Loader2 className="w-3 h-3 animate-spin" />}
            <span>Create</span>
          </button>
        </div>
        {aiError && (
          <div className="p-1.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[10px] text-red-700 dark:text-red-300 flex items-start gap-1.5">
            <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{aiError.msg}</p>
              {aiError.hint && <p className="opacity-85">{aiError.hint}</p>}
            </div>
            <button
              type="button"
              onClick={() => void handleGenerateAiAsset()}
              className="px-1.5 py-0.5 rounded bg-red-600 text-white font-semibold shrink-0 cursor-pointer inline-flex items-center gap-0.5"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Custom Folders Manager */}
      {(category === 'uploads' || category === 'all') && (
        <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              Collections / Folders
            </span>
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New folder..."
                className="w-24 px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-transparent"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newFolderName.trim()) return;
                  onCreateFolder(newFolderName.trim());
                  setNewFolderName('');
                }}
                className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:opacity-80 cursor-pointer"
                title="Create Folder"
              >
                <FolderPlus className="w-3 h-3 hc-accent-text" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setActiveFolderId('all')}
              className={`px-2 py-0.5 text-[10px] rounded border cursor-pointer ${
                activeFolderId === 'all'
                  ? 'hc-accent-soft hc-accent-text font-semibold'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              All Files
            </button>
            {folders.map((fld) => (
              <span key={fld.id} className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setActiveFolderId(fld.id)}
                  className={`px-2 py-0.5 text-[10px] rounded border cursor-pointer ${
                    activeFolderId === fld.id
                      ? 'hc-accent-soft hc-accent-text font-semibold'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {fld.name}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeFolderId === fld.id) setActiveFolderId('all');
                    onDeleteFolder(fld.id);
                  }}
                  className="text-[10px] text-slate-400 hover:text-red-600 px-0.5 cursor-pointer"
                  title="Delete Folder"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* User Imported Media Grid */}
      {filteredUploads.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Imported Media ({filteredUploads.length})
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {filteredUploads.map((m) => (
              <div
                key={m.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'text/herecollage-asset',
                    JSON.stringify({
                      mediaId: m.id,
                      title: m.name,
                      url: m.url,
                      kind: m.kind,
                      durationSec: m.durationSec || 5,
                    })
                  );
                }}
                className="group relative rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 overflow-hidden p-1.5 space-y-1 cursor-grab"
              >
                <div
                  onClick={() => onAddMediaToCanvas(m)}
                  className="h-16 w-full rounded bg-slate-200/70 dark:bg-slate-900 flex items-center justify-center overflow-hidden cursor-pointer"
                  title="Click to insert or drag onto canvas/timeline"
                >
                  {m.kind === 'image' || m.kind === 'svg' ? (
                    <img src={m.thumbUrl} alt={m.name} className="w-full h-full object-contain" />
                  ) : m.kind === 'video' ? (
                    <div className="flex flex-col items-center text-blue-600">
                      <Film className="w-5 h-5" />
                      <span className="text-[9px] font-mono tabular-nums">
                        {m.durationSec ? `${m.durationSec.toFixed(1)}s` : 'VIDEO'}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-emerald-600">
                      <Music className="w-5 h-5" />
                      <span className="text-[9px] font-mono tabular-nums">
                        {m.durationSec ? `${m.durationSec.toFixed(1)}s` : 'AUDIO'}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-medium truncate text-slate-700 dark:text-slate-200">
                    {m.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteMediaAsset(m.id)}
                    className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    title="Delete asset"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                {folders.length > 0 && (
                  <select
                    value={m.folderId || ''}
                    onChange={(e) => onAssignAssetFolder(m.id, e.target.value || undefined)}
                    className="w-full px-1 py-0.5 text-[9px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">No Folder</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Premade SVG Elements, Frames, Video Overlays */}
      {filteredSvgAssets.length > 0 && (() => {
        const visibleItems =
          category === 'all' && !query && !showAllAssets
            ? filteredSvgAssets.slice(0, 36)
            : filteredSvgAssets;
        return (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Graphics, Frames &amp; Overlays ({filteredSvgAssets.length})
              </p>
              {category === 'all' && !query && filteredSvgAssets.length > 36 && (
                <button
                  type="button"
                  onClick={() => setShowAllAssets((v) => !v)}
                  className="hc-accent-text text-[10px] font-semibold hover:underline cursor-pointer"
                >
                  {showAllAssets ? 'Show Compact' : `Show All ${filteredSvgAssets.length}`}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {visibleItems.map((item) => {
                const url = svgMarkupToDataUrl(item.svg);
                return (
                  <button
                    key={item.id}
                    type="button"
                    draggable
                    onDragStart={(e) => handleDragSvgAsset(e, item)}
                    onClick={() => onAddSvgToCanvas({ title: item.title, url })}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:opacity-90 text-left space-y-1 cursor-grab transition-colors"
                    title="Click to place or drag onto Canvas / Video Timeline"
                  >
                    <div className="h-14 w-full rounded bg-white/80 dark:bg-slate-900/80 flex items-center justify-center p-1 checkerboard-bg">
                      <img src={url} alt={item.title} loading="lazy" className="max-h-full max-w-full object-contain" />
                    </div>
                    <span className="block text-[10px] font-medium truncate text-slate-800 dark:text-slate-200">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
            {category === 'all' && !query && !showAllAssets && filteredSvgAssets.length > 36 && (
              <button
                type="button"
                onClick={() => setShowAllAssets(true)}
                className="hc-accent-soft hc-accent-text w-full py-1.5 text-[11px] font-semibold border hover:opacity-90 rounded-lg cursor-pointer"
              >
                Load All {filteredSvgAssets.length} Vector Assets
              </button>
            )}
          </div>
        );
      })()}

      {/* Ready-Made Poster, Wedding, Business & Social Backgrounds */}
      {filteredBgPresets.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <ImageIcon className="w-3 h-3 text-blue-600" />
            <span>{tr.tabBackdrop} ({filteredBgPresets.length})</span>
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {filteredBgPresets.map((bg) => (
              <button
                key={bg.id}
                type="button"
                draggable
                onDragStart={(e) => handleDragBgPreset(e, bg)}
                onClick={() => onApplyBackgroundPreset(bg.background)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left space-y-1 cursor-grab"
                title="Click to apply or drag onto Canvas / Video Timeline"
              >
                <div
                  className="h-10 w-full rounded border border-slate-200 dark:border-slate-700"
                  style={{ background: bg.previewCss }}
                />
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-semibold truncate text-slate-800 dark:text-slate-200">
                    {bg.title}
                  </span>
                  <span className="text-[9px] text-slate-400 shrink-0">{bg.useCase}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
