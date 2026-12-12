'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { M3_SPRING_FAST_SPATIAL, m3MenuSurface } from '@/lib/m3-expressive';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Clipboard,
  Columns3,
  Copy,
  Crop,
  EyeOff,
  Grid,
  Group,
  Hand,
  Lock,
  Maximize,
  Maximize2,
  Minimize2,
  Move,
  Replace,
  RotateCw,
  Rows3,
  Ruler,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  blendModeToCss,
  CanvasBackground,
  CollageCell,
  CollagePage,
  DrawStroke,
  PhotoAsset,
  PhotoEffects,
  StickerOverlay,
  StickerShape,
  TextOverlay,
} from '@/lib/types';
import { CELL_SHAPES, getShapeSvgPath100 } from '@/lib/shapes';
import { recolorSvgDataUrl } from '@/lib/assets-catalog';
import { convertMmToPixels } from '@/lib/dpi-metadata';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

export type StudioDrawTool = 'select' | 'pen' | 'marker' | 'highlighter' | 'neon' | 'eraser';

interface StudioCanvasProps {
  page: CollagePage;
  photos: PhotoAsset[];
  canvasStageBg?: string;
  selectedCellIds: string[];
  selectedTextId: string | null;
  selectedStickerId: string | null;
  onSelectCells: (ids: string[]) => void;
  onSelectText: (id: string | null) => void;
  onSelectSticker: (id: string | null) => void;
  onUpdateCell: (cellId: string, patch: Partial<CollageCell>) => void;
  onUpdateText: (id: string, patch: Partial<TextOverlay>) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerOverlay>) => void;
  onMoveGroupDelta?: (groupId: string, dx: number, dy: number) => void;
  onSwapCells: (sourceId: string, targetId: string) => void;
  onAssignPhotoToCell: (cellId: string, photoId: string) => void;
  onDropExternalFilesOnCell: (cellId: string | null, files: File[]) => void;
  onBringForward: (cellId: string) => void;
  onSendBackward: (cellId: string) => void;
  onBringStickerForward?: (id: string) => void;
  onSendStickerBackward?: (id: string) => void;
  onBringTextForward?: (id: string) => void;
  onSendTextBackward?: (id: string) => void;
  onDeleteSelected: () => void;
  onDeleteText?: (id: string) => void;
  onDuplicateSelected?: () => void;
  onCopySelected?: () => void;
  onPasteClipboard?: () => void;
  hasClipboard?: boolean;
  onOpenPhotoEditor?: (cellId?: string) => void;
  onAlignCells: (mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onDistributeCells: (axis: 'horizontal' | 'vertical') => void;
  onToggleGroupSelected: () => void;
  isGroupedSelected?: boolean;
  onShuffleLayout: () => void;
  onDeleteSticker: (id: string) => void;
  onDropShapeOnStage?: (shape: StickerShape, x: number, y: number) => void;
  onDropAssetOnStage?: (
    asset: { mediaId?: string; title: string; url: string; kind: string },
    x: number,
    y: number
  ) => void;
  onDropBgOnStage?: (bg: Partial<CanvasBackground>) => void;
  onOpenCropModal?: () => void;
  userZoom?: number;
  onUserZoomChange?: (zoom: number) => void;
  defaultDragMode?: 'swap' | 'freeform';
  drawTool?: StudioDrawTool;
  drawColor?: string;
  drawWidth?: number;
  drawOpacity?: number;
  onAddDrawStroke?: (stroke: DrawStroke) => void;
  onRemoveDrawStroke?: (id: string) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  t?: TranslationStrings;
}

function getBackgroundCss(bg: CanvasBackground): React.CSSProperties {
  if (bg.type === 'transparent') return {};
  if (bg.type === 'solid') return { backgroundColor: bg.color1 };
  if (bg.type === 'gradient2') {
    return {
      background: `linear-gradient(${bg.gradientAngle}deg, ${bg.color1}, ${bg.color2})`,
    };
  }
  if (bg.type === 'gradient3') {
    return {
      background: `linear-gradient(${bg.gradientAngle}deg, ${bg.color1}, ${bg.color2}, ${bg.color3})`,
    };
  }
  if (bg.type === 'pattern') {
    const c1 = bg.color1 || '#F8FAFC';
    const c2 = bg.color2 || '#CBD5E1';
    if (bg.patternType === 'dots') {
      return {
        backgroundColor: c1,
        backgroundImage: `radial-gradient(${c2} 2px, transparent 2px)`,
        backgroundSize: '20px 20px',
      };
    }
    if (bg.patternType === 'grid') {
      return {
        backgroundColor: c1,
        backgroundImage: `linear-gradient(${c2} 1px, transparent 1px), linear-gradient(90deg, ${c2} 1px, transparent 1px)`,
        backgroundSize: '22px 22px',
      };
    }
    if (bg.patternType === 'diagonal') {
      return {
        backgroundColor: c1,
        backgroundImage: `repeating-linear-gradient(45deg, ${c2} 0, ${c2} 1px, transparent 1px, transparent 16px)`,
      };
    }
    if (bg.patternType === 'stripes') {
      return {
        backgroundColor: c1,
        backgroundImage: `repeating-linear-gradient(90deg, ${c2} 0, ${c2} 2px, transparent 2px, transparent 18px)`,
      };
    }
    if (bg.patternType === 'checker') {
      return {
        backgroundColor: c1,
        backgroundImage: `conic-gradient(${c2}44 90deg, transparent 90deg 180deg, ${c2}44 180deg 270deg, transparent 270deg)`,
        backgroundSize: '24px 24px',
      };
    }
    return {
      backgroundColor: c1,
      backgroundImage: `repeating-linear-gradient(45deg, ${c2} 0, ${c2} 1px, transparent 1px, transparent 14px), repeating-linear-gradient(-45deg, ${c2} 0, ${c2} 1px, transparent 1px, transparent 14px)`,
    };
  }
  if (bg.type === 'texture') {
    const c1 = bg.color1 || '#F5F5F4';
    if (bg.textureType === 'linen') {
      return {
        backgroundColor: c1,
        backgroundImage:
          'linear-gradient(rgba(15,23,42,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.04) 1px, transparent 1px)',
        backgroundSize: '6px 6px',
      };
    }
    return {
      backgroundColor: c1,
      backgroundImage:
        'radial-gradient(rgba(15,23,42,0.05) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.25) 1px, transparent 0)',
      backgroundSize: '14px 14px',
      backgroundPosition: '0 0, 7px 7px',
    };
  }
  return { backgroundColor: bg.color1 || '#FFFFFF' };
}

function getEffectsFilterCss(ef: PhotoEffects): string {
  const b = ef.brightness / 100;
  const c = (ef.contrast + ef.film * 0.12 + (ef.clarity || 0) * 0.15) / 100;
  const s = Math.max(0, (ef.saturation + (ef.vibrance || 0) * 0.6 - ef.vintage * 0.25) / 100);
  const sep = Math.min(1, (ef.sepia + ef.vintage * 0.45) / 100);
  const gray = Math.min(1, ef.grayscale / 100);
  const hue = ef.warmth < 0 ? ef.warmth * 0.35 : ef.warmth * 0.15;
  return `brightness(${b}) contrast(${c}) saturate(${s}) sepia(${sep}) grayscale(${gray}) hue-rotate(${hue}deg)`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`;
}

function StickerVectorSvg({
  sticker,
  scaleFrom1000,
}: {
  sticker: StickerOverlay;
  scaleFrom1000: number;
}) {
  const { shape, color, fillGradient2, strokeColor, strokeWidth, shadowBlur, shadowColor, cornerRadius, flipX, flipY } = sticker;
  const gradId = `stk-grad-${sticker.id}`;
  const fillVal = fillGradient2 ? `url(#${gradId})` : color;
  const strokeProps =
    (strokeWidth || 0) > 0 && strokeColor && shape !== 'frame-corner'
      ? {
          stroke: strokeColor,
          strokeWidth: Math.max(1.5, ((strokeWidth || 0) * scaleFrom1000 * 100) / Math.max(30, sticker.size * 500)),
          strokeLinejoin: 'round' as const,
        }
      : {};
  const svgRx = typeof cornerRadius === 'number' ? Math.min(35, Math.max(0, cornerRadius * 0.6)) : null;

  const renderShapeEl = () => {
    if (shape === 'circle') return <circle cx="0" cy="0" r="46" fill={fillVal} {...strokeProps} />;
    if (shape === 'oval') return <ellipse cx="0" cy="0" rx="46" ry="34" fill={fillVal} {...strokeProps} />;
    if (shape === 'pill') return <rect x="-46" y="-26" width="92" height="52" rx={svgRx ?? 26} fill={fillVal} {...strokeProps} />;
    if (shape === 'rectangle') return <rect x="-46" y="-36" width="92" height="72" rx={svgRx ?? 8} fill={fillVal} {...strokeProps} />;
    if (shape === 'triangle') return <polygon points="0,-45 46,42 -46,42" fill={fillVal} {...strokeProps} />;
    if (shape === 'diamond') return <polygon points="0,-48 48,0 0,48 -48,0" fill={fillVal} {...strokeProps} />;
    if (shape === 'pentagon') {
      const pts: string[] = [];
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        pts.push(`${(Math.cos(a) * 46).toFixed(1)},${(Math.sin(a) * 46).toFixed(1)}`);
      }
      return <polygon points={pts.join(' ')} fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'hexagon') {
      return <polygon points="0,-48 42,-24 42,24 0,48 -42,24 -42,-24" fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'octagon') {
      const pts: string[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 8;
        pts.push(`${(Math.cos(a) * 46).toFixed(1)},${(Math.sin(a) * 46).toFixed(1)}`);
      }
      return <polygon points={pts.join(' ')} fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'arch') {
      return (
        <path
          d="M -44 46 L -44 -4 A 44 42 0 0 1 44 -4 L 44 46 Z"
          fill={fillVal}
          {...strokeProps}
        />
      );
    }
    if (shape === 'shield') {
      return (
        <path
          d="M -40 -44 L 40 -44 L 40 4 Q 36 34 0 48 Q -36 34 -40 4 Z"
          fill={fillVal}
          {...strokeProps}
        />
      );
    }
    if (shape === 'banner') {
      return <polygon points="-48,-24 48,-24 42,0 48,24 -48,24 -42,0" fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'cloud') {
      return (
        <path
          d="M -26 32 C -42 32 -48 20 -48 6 C -48 -6 -38 -14 -27 -16 C -24 -34 -8 -42 6 -38 C 18 -36 28 -26 32 -14 C 43 -12 48 0 48 10 C 48 24 39 32 26 32 Z"
          fill={fillVal}
          {...strokeProps}
        />
      );
    }
    if (shape === 'heart') {
      return (
        <path
          d="M 0 38 C -55 2, -45 -42, 0 -12 C 45 -42, 55 2, 0 38 Z"
          fill={fillVal}
          {...strokeProps}
        />
      );
    }
    if (shape === 'star') {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 48 : 21;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
      }
      return <polygon points={pts.join(' ')} fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'burst' || shape === 'badge') {
      const teeth = shape === 'burst' ? 16 : 12;
      const inner = shape === 'burst' ? 34 : 42;
      const pts: string[] = [];
      for (let i = 0; i < teeth * 2; i++) {
        const r = i % 2 === 0 ? 48 : inner;
        const a = (i * Math.PI) / teeth;
        pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
      }
      return <polygon points={pts.join(' ')} fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'spark') {
      return <path d="M 0 -48 Q 0 0 48 0 Q 0 0 0 48 Q 0 0 -48 0 Q 0 0 0 -48 Z" fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'crown') {
      return <polygon points="-44,32 -48,-22 -18,4 0,-36 18,4 48,-22 44,32" fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'pin') {
      return <path d="M -30 -12 A 30 30 0 1 1 30 -12 L 0 46 Z" fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'bubble') {
      return (
        <>
          <rect x="-46" y="-38" width="92" height="62" rx="14" fill={fillVal} {...strokeProps} />
          <polygon points="-18,22 -28,44 2,22" fill={fillVal} {...strokeProps} />
        </>
      );
    }
    if (shape === 'arrow') {
      return <polygon points="-45,-16 10,-16 10,-36 48,0 10,36 10,16 -45,16" fill={fillVal} {...strokeProps} />;
    }
    if (shape === 'ribbon') {
      return <polygon points="-48,-22 48,-22 38,0 48,22 -48,22 -38,0" fill={fillVal} {...strokeProps} />;
    }
    return <path d="M -40 20 L -40 -40 L 20 -40" fill="none" stroke={color} strokeWidth="9" strokeLinecap="square" />;
  };

  return (
    <svg
      viewBox="-52 -52 104 104"
      preserveAspectRatio="none"
      style={{
        transform: `scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
        filter:
          (shadowBlur || 0) > 0
            ? `drop-shadow(0 ${Math.max(2, (shadowBlur || 0) * 0.25 * scaleFrom1000)}px ${(shadowBlur || 0) * scaleFrom1000}px ${shadowColor || 'rgba(15,23,42,0.28)'})`
            : undefined,
      }}
      className="w-full h-full pointer-events-none overflow-visible"
    >
      {fillGradient2 && (
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={fillGradient2} />
          </linearGradient>
        </defs>
      )}
      {renderShapeEl()}
    </svg>
  );
}

export default function StudioCanvas({
  page,
  photos,
  canvasStageBg,
  selectedCellIds,
  selectedTextId,
  selectedStickerId,
  onSelectCells,
  onSelectText,
  onSelectSticker,
  onUpdateCell,
  onUpdateText,
  onUpdateSticker,
  onMoveGroupDelta,
  onSwapCells,
  onAssignPhotoToCell,
  onDropExternalFilesOnCell,
  onBringForward,
  onSendBackward,
  onBringStickerForward,
  onSendStickerBackward,
  onBringTextForward,
  onSendTextBackward,
  onDeleteSelected,
  onDeleteText,
  onDuplicateSelected,
  onCopySelected,
  onPasteClipboard,
  hasClipboard = false,
  onOpenPhotoEditor,
  onAlignCells,
  onDistributeCells,
  onToggleGroupSelected,
  isGroupedSelected = false,
  onShuffleLayout,
  onDeleteSticker,
  onDropShapeOnStage,
  onDropAssetOnStage,
  onDropBgOnStage,
  onOpenCropModal,
  userZoom: controlledZoom,
  onUserZoomChange,
  defaultDragMode = 'swap',
  drawTool = 'select',
  drawColor = '#2563EB',
  drawWidth = 8,
  drawOpacity = 100,
  onAddDrawStroke,
  onRemoveDrawStroke,
  isFullscreen = false,
  onToggleFullscreen,
  t,
}: StudioCanvasProps) {
  const tr = t || getTranslations('en');
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.5);
  const [internalZoom, setInternalZoom] = useState(1);
  const userZoom = controlledZoom ?? internalZoom;
  const setUserZoom = (updater: number | ((z: number) => number)) => {
    const next = typeof updater === 'function' ? updater(userZoom) : updater;
    setInternalZoom(next);
    onUserZoomChange?.(next);
  };
  const [showGrid, setShowGrid] = useState(false);
  const [showRulers, setShowRulers] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [panMode, setPanMode] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);
  const [snapLines, setSnapLines] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [dragMode, setDragMode] = useState<'swap' | 'freeform'>(defaultDragMode);
  const [dragHoverCellId, setDragHoverCellId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingStickerId, setEditingStickerId] = useState<string | null>(null);
  const [liveStrokePoints, setLiveStrokePoints] = useState<{ x: number; y: number }[] | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    target: 'cell' | 'text' | 'sticker' | 'stage';
    id?: string;
  } | null>(null);
  const isDrawingRef = useRef(false);
  const didDragRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const inInput = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (e.code === 'Space' && !inInput) {
        setSpacePressed(true);
      }
      if (e.key === 'Escape') {
        setContextMenu(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const isPanActive = panMode || spacePressed;

  const getNormPoint = (clientX: number, clientY: number) => {
    const rect = canvasBoxRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const eraseAtPoint = (pt: { x: number; y: number }) => {
    if (!onRemoveDrawStroke || !page.drawStrokes) return;
    const hit = page.drawStrokes.find((st) =>
      st.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 0.03)
    );
    if (hit) onRemoveDrawStroke(hit.id);
  };

  const photoMap = new Map<string, PhotoAsset>(photos.map((p) => [p.id, p]));

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rulerAllowance = showRulers ? 22 : 0;
      const padX = (rect.width < 640 ? 22 : 56) + rulerAllowance;
      const padY = (rect.height < 640 ? 24 : 56) + rulerAllowance;
      const availW = Math.max(160, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      const baseScale = Math.min(
        availW / Math.max(1, page.canvas.pixelWidth),
        availH / Math.max(1, page.canvas.pixelHeight)
      );
      setFitScale(baseScale);
    };
    updateScale();
    const obs = new ResizeObserver(updateScale);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [page.canvas.pixelWidth, page.canvas.pixelHeight, showRulers]);

  const effectiveScale = fitScale * userZoom;
  const displayW = Math.round(page.canvas.pixelWidth * effectiveScale);
  const displayH = Math.round(page.canvas.pixelHeight * effectiveScale);
  const scaleFrom1000 = displayW / 1000;

  const padPx = page.padding * scaleFrom1000;
  const gapPx = page.gap * scaleFrom1000;
  const innerW = Math.max(10, displayW - padPx * 2);
  const innerH = Math.max(10, displayH - padPx * 2);

  const startStagePan = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = containerRef.current.scrollLeft;
    const origTop = containerRef.current.scrollTop;
    const onMove = (ev: MouseEvent) => {
      if (!containerRef.current) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 2) didDragRef.current = true;
      containerRef.current.scrollLeft = origLeft - (ev.clientX - startX);
      containerRef.current.scrollTop = origTop - (ev.clientY - startY);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startCellDrag = (
    e: React.MouseEvent,
    cell: CollageCell,
    action: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w'
  ) => {
    if (cell.locked || isPanActive || e.button === 2) return;
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: cell.x, y: cell.y, w: cell.w, h: cell.h };
    let prevStepX = orig.x;
    let prevStepY = orig.y;

    const onMove = (ev: MouseEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 2) didDragRef.current = true;
      const dx = (ev.clientX - startX) / innerW;
      const dy = (ev.clientY - startY) / innerH;
      if (action === 'move') {
        let nx = Math.max(-orig.w * 0.4, Math.min(1 - orig.w * 0.6, orig.x + dx));
        let ny = Math.max(-orig.h * 0.4, Math.min(1 - orig.h * 0.6, orig.y + dy));
        if (snapEnabled) {
          const thresh = 0.012;
          const otherAnchorsX = [
            ...page.cells.filter((c) => c.id !== cell.id && c.groupId !== cell.groupId).flatMap((c) => [c.x, c.x + c.w / 2, c.x + c.w]),
            ...page.texts.filter((tx) => tx.groupId !== cell.groupId).map((tx) => tx.x),
            ...page.stickers.filter((st) => st.groupId !== cell.groupId).map((st) => st.x),
          ];
          const otherAnchorsY = [
            ...page.cells.filter((c) => c.id !== cell.id && c.groupId !== cell.groupId).flatMap((c) => [c.y, c.y + c.h / 2, c.y + c.h]),
            ...page.texts.filter((tx) => tx.groupId !== cell.groupId).map((tx) => tx.y),
            ...page.stickers.filter((st) => st.groupId !== cell.groupId).map((st) => st.y),
          ];
          const targetXs = [0, 0.05, 0.5, 0.95, 1, ...otherAnchorsX];
          const targetYs = [0, 0.05, 0.5, 0.95, 1, ...otherAnchorsY];
          let gx: number | null = null;
          let gy: number | null = null;
          for (const tx of targetXs) {
            if (Math.abs(nx + orig.w / 2 - tx) < thresh) {
              nx = tx - orig.w / 2;
              gx = tx;
              break;
            }
            if (Math.abs(nx - tx) < thresh) {
              nx = tx;
              gx = tx;
              break;
            }
            if (Math.abs(nx + orig.w - tx) < thresh) {
              nx = tx - orig.w;
              gx = tx;
              break;
            }
          }
          for (const ty of targetYs) {
            if (Math.abs(ny + orig.h / 2 - ty) < thresh) {
              ny = ty - orig.h / 2;
              gy = ty;
              break;
            }
            if (Math.abs(ny - ty) < thresh) {
              ny = ty;
              gy = ty;
              break;
            }
            if (Math.abs(ny + orig.h - ty) < thresh) {
              ny = ty - orig.h;
              gy = ty;
              break;
            }
          }
          setSnapLines({ x: gx, y: gy });
        }
        if (cell.groupId && onMoveGroupDelta) {
          const stepDx = nx - prevStepX;
          const stepDy = ny - prevStepY;
          if (Math.abs(stepDx) > 0.0001 || Math.abs(stepDy) > 0.0001) {
            onMoveGroupDelta(cell.groupId, stepDx, stepDy);
            prevStepX = nx;
            prevStepY = ny;
          }
        } else {
          onUpdateCell(cell.id, { x: nx, y: ny });
        }
      } else if (action === 'se') {
        onUpdateCell(cell.id, {
          w: Math.max(0.04, Math.min(1.5 - orig.x, orig.w + dx)),
          h: Math.max(0.04, Math.min(1.5 - orig.y, orig.h + dy)),
        });
      } else if (action === 'nw') {
        const nx = Math.max(-0.3, Math.min(orig.x + orig.w - 0.04, orig.x + dx));
        const ny = Math.max(-0.3, Math.min(orig.y + orig.h - 0.04, orig.y + dy));
        onUpdateCell(cell.id, {
          x: nx,
          y: ny,
          w: orig.w + (orig.x - nx),
          h: orig.h + (orig.y - ny),
        });
      } else if (action === 'ne') {
        const ny = Math.max(-0.3, Math.min(orig.y + orig.h - 0.04, orig.y + dy));
        onUpdateCell(cell.id, {
          y: ny,
          w: Math.max(0.04, Math.min(1.5 - orig.x, orig.w + dx)),
          h: orig.h + (orig.y - ny),
        });
      } else if (action === 'sw') {
        const nx = Math.max(-0.3, Math.min(orig.x + orig.w - 0.04, orig.x + dx));
        onUpdateCell(cell.id, {
          x: nx,
          w: orig.w + (orig.x - nx),
          h: Math.max(0.04, Math.min(1.5 - orig.y, orig.h + dy)),
        });
      } else if (action === 'n') {
        const ny = Math.max(-0.3, Math.min(orig.y + orig.h - 0.04, orig.y + dy));
        onUpdateCell(cell.id, { y: ny, h: orig.h + (orig.y - ny) });
      } else if (action === 's') {
        onUpdateCell(cell.id, { h: Math.max(0.04, Math.min(1.5 - orig.y, orig.h + dy)) });
      } else if (action === 'w') {
        const nx = Math.max(-0.3, Math.min(orig.x + orig.w - 0.04, orig.x + dx));
        onUpdateCell(cell.id, { x: nx, w: orig.w + (orig.x - nx) });
      } else if (action === 'e') {
        onUpdateCell(cell.id, { w: Math.max(0.04, Math.min(1.5 - orig.x, orig.w + dx)) });
      }
    };

    const onUp = () => {
      setSnapLines({ x: null, y: null });
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startCellRotate = (ev: React.MouseEvent | React.TouchEvent, cell: CollageCell) => {
    if (cell.locked || !canvasBoxRef.current) return;
    ev.stopPropagation();
    if ('preventDefault' in ev && !('touches' in ev)) ev.preventDefault();
    const rect = canvasBoxRef.current.getBoundingClientRect();
    const cx = rect.left + padPx + (cell.x + cell.w / 2) * innerW;
    const cy = rect.top + padPx + (cell.y + cell.h / 2) * innerH;

    const applyAngle = (px: number, py: number) => {
      didDragRef.current = true;
      const rad = Math.atan2(py - cy, px - cx);
      let deg = Math.round((rad * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;
      onUpdateCell(cell.id, { rotation: deg });
    };
    const onMove = (m: MouseEvent) => applyAngle(m.clientX, m.clientY);
    const onTouchMove = (tEv: TouchEvent) => {
      if (tEv.touches.length === 1) applyAngle(tEv.touches[0].clientX, tEv.touches[0].clientY);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onUp);
  };

  const startCellTouchDrag = (
    e: React.TouchEvent,
    cell: CollageCell,
    action: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w' = 'move'
  ) => {
    if (cell.locked || isPanActive || e.touches.length !== 1) return;
    e.stopPropagation();
    const startX = e.touches[0].clientX;
    const startY = e.touches[0].clientY;
    const orig = { x: cell.x, y: cell.y, w: cell.w, h: cell.h };
    let prevStepX = orig.x;
    let prevStepY = orig.y;

    const onMove = (ev: TouchEvent) => {
      if (ev.touches.length !== 1) return;
      didDragRef.current = true;
      const dx = (ev.touches[0].clientX - startX) / innerW;
      const dy = (ev.touches[0].clientY - startY) / innerH;
      if (action === 'move') {
        const nx = Math.max(-orig.w * 0.4, Math.min(1 - orig.w * 0.6, orig.x + dx));
        const ny = Math.max(-orig.h * 0.4, Math.min(1 - orig.h * 0.6, orig.y + dy));
        if (cell.groupId && onMoveGroupDelta) {
          const stepDx = nx - prevStepX;
          const stepDy = ny - prevStepY;
          onMoveGroupDelta(cell.groupId, stepDx, stepDy);
          prevStepX = nx;
          prevStepY = ny;
        } else {
          onUpdateCell(cell.id, { x: nx, y: ny });
        }
      } else if (action === 'se') {
        onUpdateCell(cell.id, {
          w: Math.max(0.04, Math.min(1.5 - orig.x, orig.w + dx)),
          h: Math.max(0.04, Math.min(1.5 - orig.y, orig.h + dy)),
        });
      } else if (action === 'nw') {
        const nx = Math.max(-0.3, Math.min(orig.x + orig.w - 0.04, orig.x + dx));
        const ny = Math.max(-0.3, Math.min(orig.y + orig.h - 0.04, orig.y + dy));
        onUpdateCell(cell.id, {
          x: nx,
          y: ny,
          w: orig.w + (orig.x - nx),
          h: orig.h + (orig.y - ny),
        });
      } else if (action === 'ne') {
        const ny = Math.max(-0.3, Math.min(orig.y + orig.h - 0.04, orig.y + dy));
        onUpdateCell(cell.id, {
          y: ny,
          w: Math.max(0.04, Math.min(1.5 - orig.x, orig.w + dx)),
          h: orig.h + (orig.y - ny),
        });
      } else if (action === 'sw') {
        const nx = Math.max(-0.3, Math.min(orig.x + orig.w - 0.04, orig.x + dx));
        onUpdateCell(cell.id, {
          x: nx,
          w: orig.w + (orig.x - nx),
          h: Math.max(0.04, Math.min(1.5 - orig.y, orig.h + dy)),
        });
      } else if (action === 'n') {
        const ny = Math.max(-0.3, Math.min(orig.y + orig.h - 0.04, orig.y + dy));
        onUpdateCell(cell.id, { y: ny, h: orig.h + (orig.y - ny) });
      } else if (action === 's') {
        onUpdateCell(cell.id, { h: Math.max(0.04, Math.min(1.5 - orig.y, orig.h + dy)) });
      } else if (action === 'w') {
        const nx = Math.max(-0.3, Math.min(orig.x + orig.w - 0.04, orig.x + dx));
        onUpdateCell(cell.id, { x: nx, w: orig.w + (orig.x - nx) });
      } else if (action === 'e') {
        onUpdateCell(cell.id, { w: Math.max(0.04, Math.min(1.5 - orig.x, orig.w + dx)) });
      }
    };
    const onEnd = () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
  };

  const startOverlayDrag = (
    e: React.MouseEvent,
    type: 'text' | 'sticker',
    item: TextOverlay | StickerOverlay
  ) => {
    if (item.locked || isPanActive || e.button === 2) return;
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x;
    const origY = item.y;
    let prevStepX = origX;
    let prevStepY = origY;

    const onMove = (ev: MouseEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 2) didDragRef.current = true;
      const dx = (ev.clientX - startX) / displayW;
      const dy = (ev.clientY - startY) / displayH;
      let nx = Math.max(0.01, Math.min(0.99, origX + dx));
      let ny = Math.max(0.01, Math.min(0.99, origY + dy));
      if (snapEnabled) {
        const thresh = 0.013;
        const cellAnchorsX = page.cells.filter((c) => c.groupId !== item.groupId).flatMap((c) => [c.x, c.x + c.w / 2, c.x + c.w]);
        const cellAnchorsY = page.cells.filter((c) => c.groupId !== item.groupId).flatMap((c) => [c.y, c.y + c.h / 2, c.y + c.h]);
        const anchorsX = [0.05, 0.25, 0.5, 0.75, 0.95, ...cellAnchorsX];
        const anchorsY = [0.05, 0.25, 0.5, 0.75, 0.95, ...cellAnchorsY];
        let gx: number | null = null;
        let gy: number | null = null;
        for (const a of anchorsX) {
          if (Math.abs(nx - a) < thresh) {
            nx = a;
            gx = a;
            break;
          }
        }
        for (const a of anchorsY) {
          if (Math.abs(ny - a) < thresh) {
            ny = a;
            gy = a;
            break;
          }
        }
        setSnapLines({ x: gx, y: gy });
      }
      if (item.groupId && onMoveGroupDelta) {
        const stepDx = nx - prevStepX;
        const stepDy = ny - prevStepY;
        if (Math.abs(stepDx) > 0.0001 || Math.abs(stepDy) > 0.0001) {
          onMoveGroupDelta(item.groupId, stepDx, stepDy);
          prevStepX = nx;
          prevStepY = ny;
        }
      } else {
        if (type === 'text') onUpdateText(item.id, { x: nx, y: ny });
        else onUpdateSticker(item.id, { x: nx, y: ny });
      }
    };

    const onUp = () => {
      setSnapLines({ x: null, y: null });
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startOverlayTouchDrag = (
    e: React.TouchEvent,
    type: 'text' | 'sticker',
    item: TextOverlay | StickerOverlay
  ) => {
    if (item.locked || isPanActive || e.touches.length !== 1) return;
    e.stopPropagation();
    const startX = e.touches[0].clientX;
    const startY = e.touches[0].clientY;
    const origX = item.x;
    const origY = item.y;
    let prevStepX = origX;
    let prevStepY = origY;

    const onMove = (ev: TouchEvent) => {
      if (ev.touches.length !== 1) return;
      didDragRef.current = true;
      const dx = (ev.touches[0].clientX - startX) / displayW;
      const dy = (ev.touches[0].clientY - startY) / displayH;
      const nx = Math.max(0.01, Math.min(0.99, origX + dx));
      const ny = Math.max(0.01, Math.min(0.99, origY + dy));
      if (item.groupId && onMoveGroupDelta) {
        const stepDx = nx - prevStepX;
        const stepDy = ny - prevStepY;
        onMoveGroupDelta(item.groupId, stepDx, stepDy);
        prevStepX = nx;
        prevStepY = ny;
      } else {
        if (type === 'text') onUpdateText(item.id, { x: nx, y: ny });
        else onUpdateSticker(item.id, { x: nx, y: ny });
      }
    };
    const onEnd = () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
  };

  const singleSelectedCell =
    selectedCellIds.length === 1
      ? page.cells.find((c) => c.id === selectedCellIds[0]) || null
      : null;

  return (
    <div
      style={canvasStageBg ? { backgroundColor: canvasStageBg } : undefined}
      className="flex-1 flex flex-col min-w-0 bg-[#F1F5F9] dark:bg-[#090D16] relative overflow-hidden transition-colors duration-200"
    >
      {/* Shared SVG ClipPath Defs for all 18 Cell Shapes */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          {CELL_SHAPES.map((sh) => {
            const path100 = getShapeSvgPath100(sh.id);
            if (!path100) return null;
            return (
              <clipPath key={sh.id} id={`hc-shape-${sh.id}`} clipPathUnits="objectBoundingBox">
                <path d={path100} transform="scale(0.01, 0.01)" />
              </clipPath>
            );
          })}
        </defs>
      </svg>

      {/* Canvas Sub-Toolbar */}
      <div className="h-10 sm:h-11 shrink-0 px-2 sm:px-3 bg-white/90 dark:bg-[#111827]/90 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="m3-nav-track flex items-center p-0.5">
            <button
              type="button"
              onClick={() => setDragMode('swap')}
              className={`relative inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                dragMode === 'swap'
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="Drag a photo onto another cell to swap"
            >
              {dragMode === 'swap' && (
                <motion.span
                  layoutId="canvas-drag-pill"
                  transition={M3_SPRING_FAST_SPATIAL}
                  className="absolute inset-0 rounded-full bg-white dark:bg-slate-900 shadow-xs"
                />
              )}
              <Replace className="w-3 h-3 relative z-10" />
              <span className="relative z-10">{tr.swapDrag}</span>
            </button>
            <button
              type="button"
              onClick={() => setDragMode('freeform')}
              className={`relative inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                dragMode === 'freeform'
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="Move & resize individual cells freely"
            >
              {dragMode === 'freeform' && (
                <motion.span
                  layoutId="canvas-drag-pill"
                  transition={M3_SPRING_FAST_SPATIAL}
                  className="absolute inset-0 rounded-full bg-white dark:bg-slate-900 shadow-xs"
                />
              )}
              <Move className="w-3 h-3 relative z-10" />
              <span className="relative z-10">{tr.freeMoveResize}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onShuffleLayout}
            className="m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3 h-3" />
            <span>{tr.shuffleLayout}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((s) => !s)}
            className={`m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
              showGrid
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>{tr.guides}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRulers((r) => !r)}
            className={`m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
              showRulers
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Toggle Canvas Rulers"
          >
            <Ruler className="w-3 h-3" />
            <span>Rulers</span>
          </button>

          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            className={`m3-morph-btn hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
              snapEnabled
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Smart Magnetic Snapping"
          >
            <span>Snap</span>
          </button>

          <button
            type="button"
            onClick={() => setPanMode((p) => !p)}
            className={`m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
              isPanActive
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Hand Pan Tool (or hold Space)"
          >
            <Hand className="w-3 h-3" />
            <span className="hidden md:inline">Pan</span>
          </button>
        </div>

        {/* Selection Alignment & Layer Toolbar */}
        {(selectedCellIds.length > 0 || isGroupedSelected) && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onAlignCells('left')}
              title="Align Left"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <AlignStartVertical className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignCells('center')}
              title="Align Center"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <AlignCenterVertical className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignCells('right')}
              title="Align Right"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <AlignEndVertical className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignCells('top')}
              title="Align Top"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <AlignStartHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignCells('middle')}
              title="Align Middle"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <AlignCenterHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAlignCells('bottom')}
              title="Align Bottom"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <AlignEndHorizontal className="w-3.5 h-3.5" />
            </button>

            {(selectedCellIds.length >= 2 || isGroupedSelected) && (
              <>
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />
                {selectedCellIds.length >= 2 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onDistributeCells('horizontal')}
                      title="Distribute Horizontally"
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Columns3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDistributeCells('vertical')}
                      title="Distribute Vertically"
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Rows3 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onToggleGroupSelected}
                  title="Group / Ungroup Selected (Ctrl+G)"
                  className={`p-1 rounded cursor-pointer ${
                    isGroupedSelected || singleSelectedCell?.groupId
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isGroupedSelected || singleSelectedCell?.groupId ? (
                    <Ungroup className="w-3.5 h-3.5" />
                  ) : (
                    <Group className="w-3.5 h-3.5" />
                  )}
                </button>
              </>
            )}

            {singleSelectedCell && (
              <>
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />
                <button
                  type="button"
                  onClick={() => onBringForward(singleSelectedCell.id)}
                  title="Bring Forward"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSendBackward(singleSelectedCell.id)}
                  title="Send Backward"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCell(singleSelectedCell.id, { locked: !singleSelectedCell.locked })
                  }
                  title="Lock / Unlock Position"
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {singleSelectedCell.locked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
              </>
            )}

            {selectedCellIds.length > 0 && (
              <button
                type="button"
                onClick={onDeleteSelected}
                title="Delete Selected (Del)"
                className="p-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Zoom Controls */}
        <div className="m3-nav-track flex items-center gap-0.5 px-1 py-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setUserZoom((z) => Math.max(0.25, Number((z - 0.15).toFixed(2))))}
            title="Zoom Out"
            className="m3-morph-btn p-1 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] w-11 text-center tabular-nums">
            {Math.round(userZoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setUserZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
            title="Zoom In"
            className="m3-morph-btn p-1 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setUserZoom(1)}
            title="Fit to Screen"
            className="m3-morph-btn inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
          >
            <Maximize className="w-3 h-3" />
            <span>{tr.fit}</span>
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Canvas'}
              className={`m3-morph-btn p-1 cursor-pointer ${
                isFullscreen
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600'
                  : 'hover:bg-white dark:hover:bg-slate-900'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Central Scrollable Canvas Stage */}
      <div
        ref={containerRef}
        onMouseDown={(e) => {
          if (isPanActive || e.button === 1) {
            startStagePan(e);
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenu({ x: e.clientX, y: e.clientY, target: 'stage' });
        }}
        onClick={() => {
          setContextMenu(null);
          if (didDragRef.current) {
            didDragRef.current = false;
            return;
          }
          if (isPanActive) return;
          onSelectCells([]);
          onSelectText(null);
          onSelectSticker(null);
          setEditingTextId(null);
          setEditingStickerId(null);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          setDragHoverCellId(null);
          const droppedBg = e.dataTransfer.getData('text/herecollage-bg');
          if (droppedBg && onDropBgOnStage) {
            try {
              onDropBgOnStage(JSON.parse(droppedBg) as Partial<CanvasBackground>);
            } catch {
              // Ignore
            }
            return;
          }
          const droppedAsset = e.dataTransfer.getData('text/herecollage-asset');
          if (droppedAsset && canvasBoxRef.current && onDropAssetOnStage) {
            try {
              const parsed = JSON.parse(droppedAsset) as { mediaId?: string; title: string; url: string; kind: string };
              const rect = canvasBoxRef.current.getBoundingClientRect();
              const nx = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / Math.max(1, rect.width)));
              const ny = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / Math.max(1, rect.height)));
              onDropAssetOnStage(parsed, nx, ny);
            } catch {
              // Ignore
            }
            return;
          }
          const droppedShape = e.dataTransfer.getData('text/herecollage-shape') as StickerShape;
          if (droppedShape && canvasBoxRef.current && onDropShapeOnStage) {
            const rect = canvasBoxRef.current.getBoundingClientRect();
            const nx = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const ny = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / Math.max(1, rect.height)));
            onDropShapeOnStage(droppedShape, nx, ny);
            return;
          }
          const files = Array.from(e.dataTransfer.files);
          if (files.length > 0) {
            onDropExternalFilesOnCell(null, files);
          }
        }}
        className={`flex-1 overflow-auto flex p-2.5 sm:p-5 lg:p-6 ${isPanActive ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        <div className="m-auto relative shrink-0" style={{ paddingTop: showRulers ? 18 : 0, paddingLeft: showRulers ? 20 : 0 }}>
          {/* Top Horizontal Pixel Ruler */}
          {showRulers && (
            <div
              style={{ width: `${displayW}px`, left: 20, top: 0, height: 18 }}
              className="absolute bg-white/90 dark:bg-slate-900/90 border-b border-slate-300 dark:border-slate-700 flex items-end overflow-hidden pointer-events-none select-none z-20"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                <div
                  key={frac}
                  style={{ left: `${frac * 100}%` }}
                  className="absolute bottom-0 flex flex-col items-start -translate-x-1/2"
                >
                  <span className="text-[8px] font-mono text-slate-500 dark:text-slate-400 tabular-nums leading-none mb-0.5">
                    {Math.round(frac * page.canvas.pixelWidth)}
                  </span>
                  <span className="w-px h-1.5 bg-slate-400" />
                </div>
              ))}
            </div>
          )}

          {/* Left Vertical Pixel Ruler */}
          {showRulers && (
            <div
              style={{ height: `${displayH}px`, top: 18, left: 0, width: 20 }}
              className="absolute bg-white/90 dark:bg-slate-900/90 border-r border-slate-300 dark:border-slate-700 overflow-hidden pointer-events-none select-none z-20"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                <div
                  key={frac}
                  style={{ top: `${frac * 100}%` }}
                  className="absolute right-0 flex items-center -translate-y-1/2"
                >
                  <span className="text-[8px] font-mono text-slate-500 dark:text-slate-400 tabular-nums -rotate-90 origin-center">
                    {Math.round(frac * page.canvas.pixelHeight)}
                  </span>
                  <span className="h-px w-1.5 bg-slate-400" />
                </div>
              ))}
            </div>
          )}

        <div
          ref={canvasBoxRef}
          style={{
            width: `${displayW}px`,
            height: `${displayH}px`,
            isolation: 'isolate',
            filter: page.printPrep?.cmykSoftProof ? 'saturate(0.88) contrast(0.95) brightness(1.01)' : undefined,
            ...getBackgroundCss(page.background),
          }}
          className={`relative shrink-0 shadow-xl ring-1 ring-slate-900/10 dark:ring-white/10 overflow-hidden select-none transition-[width,height] duration-150 ${
            page.background.type === 'transparent' ? 'checkerboard-bg' : ''
          }`}
        >
          {/* Custom Transformed Background Image */}
          {page.background.type === 'image' && page.background.imageUrl && (
            <img
              src={page.background.imageUrl}
              alt="Canvas Background"
              referrerPolicy="no-referrer"
              style={{
                opacity: Math.max(0.05, Math.min(1, (page.background.imageOpacity ?? 100) / 100)),
                filter:
                  page.background.imageBlur > 0
                    ? `blur(${page.background.imageBlur * scaleFrom1000}px)`
                    : undefined,
                transform: `translate(${(page.background.imageOffsetX ?? 0) * 50}%, ${(page.background.imageOffsetY ?? 0) * 50}%) scale(${page.background.imageScale ?? 1}) rotate(${page.background.imageRotation ?? 0}deg)`,
              }}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
          )}

          {/* Magnetic Alignment Snap Guides */}
          {snapLines.x !== null && (
            <div
              style={{ left: `${snapLines.x * 100}%` }}
              className="absolute inset-y-0 w-px bg-rose-500 pointer-events-none z-50"
            />
          )}
          {snapLines.y !== null && (
            <div
              style={{ top: `${snapLines.y * 100}%` }}
              className="absolute inset-x-0 h-px bg-rose-500 pointer-events-none z-50"
            />
          )}

          {/* Grid Guide Overlay */}
          {showGrid && (
            <div
              className="absolute inset-0 pointer-events-none z-30"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(37,99,235,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.18) 1px, transparent 1px)',
                backgroundSize: `${innerW / Math.max(1, page.columns)}px ${innerH / Math.max(1, page.rows)}px`,
                backgroundPosition: `${padPx}px ${padPx}px`,
              }}
            />
          )}

          {/* Photo Cells */}
          {page.cells.map((cell) => {
            if (cell.visible === false) return null;
            const isSelected = selectedCellIds.includes(cell.id);
            const photo = cell.photoId ? photoMap.get(cell.photoId) : null;
            const inset = gapPx / 2 + cell.margin * scaleFrom1000;
            const left = padPx + cell.x * innerW + inset;
            const top = padPx + cell.y * innerH + inset;
            const width = Math.max(8, cell.w * innerW - inset * 2);
            const height = Math.max(8, cell.h * innerH - inset * 2);

            const effectiveShape =
              cell.cellShape && cell.cellShape !== 'rounded' && cell.cellShape !== 'rectangle'
                ? cell.cellShape
                : cell.cornerStyle === 'circle'
                ? 'circle'
                : cell.cornerStyle === 'square'
                ? 'rectangle'
                : cell.cellShape || 'rounded';

            const svgPath100 = getShapeSvgPath100(effectiveShape);
            const isCircleShape = effectiveShape === 'circle';
            const isOvalOrPill = effectiveShape === 'oval' || effectiveShape === 'pill';

            const borderRadiusCss =
              isCircleShape || effectiveShape === 'oval'
                ? '50%'
                : effectiveShape === 'pill'
                ? '9999px'
                : effectiveShape === 'rectangle'
                ? '0px'
                : cell.cornerStyle === 'custom'
                ? `${cell.individualCorners.tl * scaleFrom1000}px ${cell.individualCorners.tr * scaleFrom1000}px ${cell.individualCorners.br * scaleFrom1000}px ${cell.individualCorners.bl * scaleFrom1000}px`
                : `${cell.cornerRadius * scaleFrom1000}px`;

            const isPolaroid =
              cell.frameStyle === 'polaroid' || cell.frameStyle === 'polaroid-tape';
            const isPolaroidTape = cell.frameStyle === 'polaroid-tape';
            const isGoldLeaf = cell.frameStyle === 'gold-leaf';
            const isFilm = cell.frameStyle === 'film';
            const framePad =
              cell.frameStyle === 'white' ||
              cell.frameStyle === 'black' ||
              cell.frameStyle === 'vintage'
                ? Math.max(4, Math.min(width, height) * 0.045)
                : isGoldLeaf
                ? Math.max(6, Math.min(width, height) * 0.065)
                : isPolaroid
                ? Math.max(5, Math.min(width, height) * 0.055)
                : isFilm
                ? Math.max(6, Math.min(width, height) * 0.06)
                : 0;
            const bottomExtra = isPolaroid ? Math.max(12, height * 0.15) : 0;

            const boxShadowCss =
              !svgPath100 && cell.effects.shadow > 0
                ? `0 ${cell.effects.shadow * 0.22 * scaleFrom1000}px ${cell.effects.shadow * 0.65 * scaleFrom1000}px rgba(15,23,42,0.32)`
                : !svgPath100 && cell.effects.glow > 0
                ? `0 0 ${cell.effects.glow * 0.75 * scaleFrom1000}px rgba(59,130,246,0.45)`
                : undefined;

            const dropFilterCss = svgPath100
              ? cell.effects.shadow > 0
                ? `drop-shadow(0 ${cell.effects.shadow * 0.22 * scaleFrom1000}px ${cell.effects.shadow * 0.45 * scaleFrom1000}px rgba(15,23,42,0.35))`
                : cell.effects.glow > 0
                ? `drop-shadow(0 0 ${cell.effects.glow * 0.5 * scaleFrom1000}px rgba(59,130,246,0.5))`
                : undefined
              : undefined;

            // Circle shape enforces square box if needed visually or 50% ellipse matching canvas-renderer
            const boxW = isCircleShape ? Math.min(width, height) : width;
            const boxH = isCircleShape ? Math.min(width, height) : height;
            const boxLeft = isCircleShape ? left + (width - boxW) / 2 : left;
            const boxTop = isCircleShape ? top + (height - boxH) / 2 : top;

            return (
              <div
                key={cell.id}
                draggable={dragMode === 'swap' && !cell.locked}
                onDragStart={(e) => {
                  if (dragMode !== 'swap') return;
                  e.dataTransfer.setData('text/herecollage-cell', cell.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragHoverCellId(cell.id);
                }}
                onDragLeave={() => setDragHoverCellId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragHoverCellId(null);
                  const srcCellId = e.dataTransfer.getData('text/herecollage-cell');
                  const srcPhotoId = e.dataTransfer.getData('text/herecollage-photo');
                  if (srcCellId && srcCellId !== cell.id) {
                    onSwapCells(srcCellId, cell.id);
                    return;
                  }
                  if (srcPhotoId) {
                    onAssignPhotoToCell(cell.id, srcPhotoId);
                    return;
                  }
                  const files = Array.from(e.dataTransfer.files);
                  if (files.length > 0) {
                    onDropExternalFilesOnCell(cell.id, files);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isSelected) onSelectCells([cell.id]);
                  onSelectText(null);
                  onSelectSticker(null);
                  setContextMenu({ x: e.clientX, y: e.clientY, target: 'cell', id: cell.id });
                }}
                onMouseDown={(e) => {
                  if (dragMode === 'freeform') {
                    startCellDrag(e, cell, 'move');
                  }
                }}
                onTouchStart={(e) => {
                  if (dragMode === 'freeform') {
                    startCellTouchDrag(e, cell);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setContextMenu(null);
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  onSelectText(null);
                  onSelectSticker(null);
                  setEditingTextId(null);
                  setEditingStickerId(null);
                  if (e.shiftKey) {
                    onSelectCells(
                      isSelected
                        ? selectedCellIds.filter((id) => id !== cell.id)
                        : [...selectedCellIds, cell.id]
                    );
                  } else {
                    onSelectCells([cell.id]);
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onSelectCells([cell.id]);
                  if (photo && onOpenCropModal) {
                    onOpenCropModal();
                  }
                }}
                style={{
                  left: `${boxLeft}px`,
                  top: `${boxTop}px`,
                  width: `${boxW}px`,
                  height: `${boxH}px`,
                  zIndex: cell.zIndex,
                  opacity: cell.effects.opacity / 100,
                  mixBlendMode: blendModeToCss(cell.blendMode),
                  isolation: 'isolate',
                  transform: cell.rotation ? `rotate(${cell.rotation}deg)` : undefined,
                  borderRadius: svgPath100 ? undefined : borderRadiusCss,
                  boxShadow: boxShadowCss,
                  filter: dropFilterCss,
                }}
                className={`absolute transition-[box-shadow] ${
                  dragMode === 'freeform' ? 'cursor-move' : 'cursor-pointer'
                } ${
                  isSelected
                    ? 'ring-2 ring-blue-600 ring-offset-1'
                    : dragHoverCellId === cell.id
                    ? 'ring-2 ring-emerald-500'
                    : 'hover:ring-1 hover:ring-blue-400/70'
                }`}
              >
                {/* Clipped Shape Container */}
                <div
                  style={{
                    clipPath: svgPath100 ? `url(#hc-shape-${effectiveShape})` : undefined,
                    borderRadius: svgPath100 ? undefined : borderRadiusCss,
                    border:
                      !svgPath100 && cell.borderThickness > 0
                        ? `${Math.max(1, cell.borderThickness * scaleFrom1000)}px solid ${cell.borderColor}`
                        : undefined,
                    backgroundColor:
                      cell.frameStyle === 'black' || isFilm
                        ? '#111827'
                        : cell.frameStyle === 'vintage' || isPolaroidTape
                        ? '#FAF6EE'
                        : cell.frameStyle === 'white' || isPolaroid
                        ? '#FFFFFF'
                        : undefined,
                    backgroundImage: isGoldLeaf
                      ? 'linear-gradient(135deg, #FEF08A 0%, #D97706 32%, #FDE68A 58%, #B45309 84%, #F59E0B 100%)'
                      : undefined,
                    boxShadow: isGoldLeaf
                      ? 'inset 0 0 0 1px rgba(120, 53, 15, 0.48)'
                      : undefined,
                    padding: framePad
                      ? `${framePad}px ${framePad}px ${framePad + bottomExtra}px ${framePad}px`
                      : undefined,
                  }}
                  className="relative w-full h-full overflow-hidden"
                >
                  <div
                    style={{
                      clipPath:
                        framePad > 0 && svgPath100 ? `url(#hc-shape-${effectiveShape})` : undefined,
                      borderRadius: svgPath100
                        ? undefined
                        : framePad > 0 && !isCircleShape && !isOvalOrPill
                        ? '2px'
                        : borderRadiusCss,
                    }}
                    className="relative w-full h-full overflow-hidden bg-slate-200 dark:bg-slate-800 flex items-center justify-center"
                  >
                    {photo ? (
                      <img
                        src={photo.thumbUrl}
                        alt={photo.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        style={{
                          filter: getEffectsFilterCss(cell.effects),
                          objectFit: cell.fitMode === 'fit' ? 'contain' : 'cover',
                          objectPosition: `${50 - cell.panX * 40}% ${50 - cell.panY * 40}%`,
                          transform: `scale(${cell.zoom}) scaleX(${cell.flipX ? -1 : 1}) scaleY(${cell.flipY ? -1 : 1})`,
                        }}
                        className="w-full h-full pointer-events-none"
                      />
                    ) : (
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 px-2 text-center">
                        {tr.dropPhoto}
                      </span>
                    )}

                    {/* Warmth tint */}
                    {cell.effects.warmth !== 0 && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor:
                            cell.effects.warmth > 0
                              ? `rgba(245, 158, 11, ${(cell.effects.warmth / 50) * 0.14})`
                              : `rgba(59, 130, 246, ${(Math.abs(cell.effects.warmth) / 50) * 0.14})`,
                        }}
                      />
                    )}

                    {/* Vignette Overlay */}
                    {(cell.effects.vignette || 0) > 0 && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: `radial-gradient(circle, rgba(0,0,0,0) 32%, rgba(0,0,0,${
                            ((cell.effects.vignette || 0) / 100) * 0.65
                          }) 100%)`,
                        }}
                      />
                    )}

                    {/* Soft Edges Overlay */}
                    {cell.effects.softEdges > 0 && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          boxShadow: `inset 0 0 ${cell.effects.softEdges * 0.45}px ${cell.effects.softEdges * 0.16}px ${
                            page.background.type === 'solid' ? page.background.color1 : '#ffffff'
                          }`,
                        }}
                      />
                    )}

                    {/* Text Written Inside Shaped Photo */}
                    {cell.shapeText && cell.shapeText.trim() && (
                      <div
                        style={{
                          backgroundColor:
                            (cell.shapeTextBgOpacity ?? 55) > 0
                              ? hexToRgba(
                                  cell.shapeTextBgColor || '#0F172A',
                                  (cell.shapeTextBgOpacity ?? 55) / 100
                                )
                              : undefined,
                          color: cell.shapeTextColor || '#FFFFFF',
                          fontFamily:
                            cell.shapeTextFont ||
                            'var(--font-display), Outfit, "Noto Sans Devanagari", sans-serif',
                          fontSize: `${Math.max(9, (cell.shapeTextSize || 24) * scaleFrom1000)}px`,
                          fontWeight: cell.shapeTextBold !== false ? 700 : 400,
                          fontStyle: cell.shapeTextItalic ? 'italic' : 'normal',
                        }}
                        className={`absolute left-[8%] right-[8%] px-2 py-1 rounded-md text-center leading-tight pointer-events-none whitespace-pre-wrap z-10 ${
                          cell.shapeTextPos === 'top'
                            ? 'top-[6%]'
                            : cell.shapeTextPos === 'center'
                            ? 'top-1/2 -translate-y-1/2'
                            : 'bottom-[6%]'
                        }`}
                      >
                        {cell.shapeText}
                      </div>
                    )}
                  </div>
                </div>

                {/* SVG Border Stroke Overlay for Custom Polygon/Curve Shapes */}
                {svgPath100 && cell.borderThickness > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none z-20"
                  >
                    <path
                      d={svgPath100}
                      fill="none"
                      stroke={cell.borderColor || '#FFFFFF'}
                      strokeWidth={Math.max(1, cell.borderThickness * scaleFrom1000 * 1.8)}
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                )}

                {/* Filmstrip Perforation Indicator */}
                {isFilm && (
                  <div className="absolute inset-x-1 top-0.5 h-1 flex justify-around pointer-events-none">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <span key={i} className="w-1.5 h-1 bg-slate-100 rounded-[1px]" />
                    ))}
                  </div>
                )}

                {/* Gold Leaf Corner Filigree Accents */}
                {isGoldLeaf && (
                  <>
                    <span className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-amber-50/90 ring-1 ring-amber-800/50 pointer-events-none z-20" />
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-50/90 ring-1 ring-amber-800/50 pointer-events-none z-20" />
                    <span className="absolute bottom-1 left-1 w-1.5 h-1.5 rounded-full bg-amber-50/90 ring-1 ring-amber-800/50 pointer-events-none z-20" />
                    <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-50/90 ring-1 ring-amber-800/50 pointer-events-none z-20" />
                  </>
                )}

                {/* Polaroid Decorative Masking Tape Strips */}
                {isPolaroidTape && (
                  <>
                    <div
                      style={{ width: `${Math.max(20, boxW * 0.24)}px`, height: `${Math.max(8, boxH * 0.075)}px` }}
                      className="absolute -top-1 left-[2%] -rotate-[26deg] bg-amber-200/75 border border-amber-500/35 shadow-xs pointer-events-none z-20"
                    />
                    <div
                      style={{ width: `${Math.max(20, boxW * 0.24)}px`, height: `${Math.max(8, boxH * 0.075)}px` }}
                      className="absolute -top-1 right-[2%] rotate-[26deg] bg-amber-200/75 border border-amber-500/35 shadow-xs pointer-events-none z-20"
                    />
                  </>
                )}

                {/* Polaroid Caption */}
                {isPolaroid && cell.caption && (
                  <div
                    style={{ height: `${bottomExtra}px` }}
                    className="absolute inset-x-1 bottom-0.5 flex items-center justify-center pointer-events-none"
                  >
                    <span className="text-[10px] font-medium text-slate-700 truncate">
                      {cell.caption}
                    </span>
                  </div>
                )}

                {/* Lock Indicator */}
                {cell.locked && (
                  <div className="absolute top-1 left-1 p-0.5 rounded bg-slate-900/70 text-white pointer-events-none z-20">
                    <Lock className="w-2.5 h-2.5" />
                  </div>
                )}

                {/* Freeform 8-Direction Resize + Rotation Handles */}
                {isSelected && dragMode === 'freeform' && !cell.locked && (
                  <>
                    <button
                      type="button"
                      onMouseDown={(e) => startCellRotate(e, cell)}
                      onTouchStart={(e) => startCellRotate(e, cell)}
                      title="Drag to rotate frame"
                      className="absolute -top-6 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-blue-600 text-white shadow flex items-center justify-center cursor-grab active:cursor-grabbing z-40 touch-none"
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <div
                        key={corner}
                        onMouseDown={(e) => startCellDrag(e, cell, corner)}
                        onTouchStart={(e) => startCellTouchDrag(e, cell, corner)}
                        className={`absolute w-4 h-4 sm:w-2.5 sm:h-2.5 bg-white border-2 border-blue-600 rounded-xs z-40 touch-none ${
                          corner === 'nw'
                            ? '-top-2 -left-2 sm:-top-1.5 sm:-left-1.5 cursor-nwse-resize'
                            : corner === 'ne'
                            ? '-top-2 -right-2 sm:-top-1.5 sm:-right-1.5 cursor-nesw-resize'
                            : corner === 'sw'
                            ? '-bottom-2 -left-2 sm:-bottom-1.5 sm:-left-1.5 cursor-nesw-resize'
                            : '-bottom-2 -right-2 sm:-bottom-1.5 sm:-right-1.5 cursor-nwse-resize'
                        }`}
                      />
                    ))}
                    <div
                      onMouseDown={(e) => startCellDrag(e, cell, 'n')}
                      onTouchStart={(e) => startCellTouchDrag(e, cell, 'n')}
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-2 bg-white border border-blue-600 rounded-xs cursor-ns-resize z-40 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startCellDrag(e, cell, 's')}
                      onTouchStart={(e) => startCellTouchDrag(e, cell, 's')}
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-2 bg-white border border-blue-600 rounded-xs cursor-ns-resize z-40 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startCellDrag(e, cell, 'w')}
                      onTouchStart={(e) => startCellTouchDrag(e, cell, 'w')}
                      className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2 h-5 bg-white border border-blue-600 rounded-xs cursor-ew-resize z-40 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startCellDrag(e, cell, 'e')}
                      onTouchStart={(e) => startCellTouchDrag(e, cell, 'e')}
                      className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2 h-5 bg-white border border-blue-600 rounded-xs cursor-ew-resize z-40 touch-none"
                    />
                  </>
                )}
              </div>
            );
          })}

          {/* Sticker, SVG Asset & Editable Shape Overlays */}
          {page.stickers.map((st) => {
            if (st.visible === false) return null;
            const isSel = selectedStickerId === st.id;
            const isEditingShapeText = editingStickerId === st.id;
            const sw = st.size * displayW * (st.widthScale ?? 1);
            const sh = st.size * displayW * (st.heightScale ?? 1);
            const isMediaSticker = (st.shape === 'qr' || st.shape === 'logo') && Boolean(st.imageUrl);
            const shapeFontPx = Math.max(9, (st.fontSize || 24) * scaleFrom1000);
            const displayMediaUrl =
              isMediaSticker && st.imageUrl
                ? st.tintEnabled && st.tintColor && st.imageUrl.startsWith('data:image/svg+xml')
                  ? recolorSvgDataUrl(st.imageUrl, st.tintColor)
                  : st.imageUrl
                : '';

            const startStickerResize = (
              ev: React.MouseEvent | React.TouchEvent,
              mode: 'uniform' | 'width' | 'height'
            ) => {
              if (st.locked) return;
              ev.stopPropagation();
              if ('preventDefault' in ev && !('touches' in ev)) ev.preventDefault();
              const pt = 'touches' in ev ? ev.touches[0] : ev;
              if (!pt) return;
              const sx = pt.clientX;
              const sy = pt.clientY;
              const origSize = st.size;
              const origW = st.widthScale ?? 1;
              const origH = st.heightScale ?? 1;

              const applyDelta = (cx: number, cy: number) => {
                const dx = (cx - sx) / Math.max(100, displayW);
                const dy = (cy - sy) / Math.max(100, displayW);
                if (mode === 'uniform') {
                  onUpdateSticker(st.id, {
                    size: Math.max(0.05, Math.min(0.85, Number((origSize + (dx + dy) * 0.8).toFixed(3)))),
                  });
                } else if (mode === 'width') {
                  onUpdateSticker(st.id, {
                    widthScale: Math.max(0.4, Math.min(3.5, Number((origW + dx * 4).toFixed(2)))),
                  });
                } else {
                  onUpdateSticker(st.id, {
                    heightScale: Math.max(0.4, Math.min(3.5, Number((origH + dy * 4).toFixed(2)))),
                  });
                }
              };

              const onMove = (m: MouseEvent) => applyDelta(m.clientX, m.clientY);
              const onTouchMove = (tEv: TouchEvent) => {
                if (tEv.touches.length === 1) {
                  applyDelta(tEv.touches[0].clientX, tEv.touches[0].clientY);
                }
              };
              const onUp = () => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                window.removeEventListener('touchmove', onTouchMove);
                window.removeEventListener('touchend', onUp);
              };
              window.addEventListener('mousemove', onMove);
              window.addEventListener('mouseup', onUp);
              window.addEventListener('touchmove', onTouchMove, { passive: true });
              window.addEventListener('touchend', onUp);
            };

            const startStickerRotate = (ev: React.MouseEvent | React.TouchEvent) => {
              if (st.locked || !canvasBoxRef.current) return;
              ev.stopPropagation();
              if ('preventDefault' in ev && !('touches' in ev)) ev.preventDefault();
              const rect = canvasBoxRef.current.getBoundingClientRect();
              const cx = rect.left + st.x * displayW;
              const cy = rect.top + st.y * displayH;

              const applyAngle = (px: number, py: number) => {
                const rad = Math.atan2(py - cy, px - cx);
                let deg = Math.round((rad * 180) / Math.PI + 90);
                if (deg > 180) deg -= 360;
                if (deg < -180) deg += 360;
                onUpdateSticker(st.id, { rotation: deg });
              };
              const onMove = (m: MouseEvent) => applyAngle(m.clientX, m.clientY);
              const onTouchMove = (tEv: TouchEvent) => {
                if (tEv.touches.length === 1) {
                  applyAngle(tEv.touches[0].clientX, tEv.touches[0].clientY);
                }
              };
              const onUp = () => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                window.removeEventListener('touchmove', onTouchMove);
                window.removeEventListener('touchend', onUp);
              };
              window.addEventListener('mousemove', onMove);
              window.addEventListener('mouseup', onUp);
              window.addEventListener('touchmove', onTouchMove, { passive: true });
              window.addEventListener('touchend', onUp);
            };

            const crPx = (st.cornerRadius || 0) * scaleFrom1000;
            const strokePx = (st.strokeWidth || 0) * scaleFrom1000;

            return (
              <div
                key={st.id}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectSticker(st.id);
                  onSelectCells([]);
                  onSelectText(null);
                  setContextMenu({ x: e.clientX, y: e.clientY, target: 'sticker', id: st.id });
                }}
                onMouseDown={(e) => {
                  if (isEditingShapeText) return;
                  onSelectSticker(st.id);
                  onSelectCells([]);
                  onSelectText(null);
                  setEditingTextId(null);
                  if (!st.locked) startOverlayDrag(e, 'sticker', st);
                }}
                onTouchStart={(e) => {
                  if (isEditingShapeText) return;
                  onSelectSticker(st.id);
                  onSelectCells([]);
                  onSelectText(null);
                  setEditingTextId(null);
                  if (!st.locked) startOverlayTouchDrag(e, 'sticker', st);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (!st.locked) {
                    onSelectSticker(st.id);
                    setEditingStickerId(st.id);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setContextMenu(null);
                  didDragRef.current = false;
                }}
                style={{
                  left: `${st.x * displayW}px`,
                  top: `${st.y * displayH}px`,
                  width: `${sw}px`,
                  height: isMediaSticker ? (st.shape === 'qr' ? `${sh}px` : 'auto') : `${sh}px`,
                  transform: `translate(-50%, -50%) rotate(${st.rotation}deg)`,
                  opacity: st.opacity / 100,
                  mixBlendMode: blendModeToCss(st.blendMode),
                  isolation: 'isolate',
                }}
                className={`absolute z-40 ${st.locked ? 'cursor-default' : 'cursor-move'} ${
                  isSel ? 'ring-2 ring-blue-600 rounded' : ''
                }`}
              >
                <div className="relative w-full h-full flex items-center justify-center">
                  {isMediaSticker ? (
                    <div
                      style={{
                        borderRadius: crPx > 0 ? `${crPx}px` : undefined,
                        border:
                          strokePx > 0 && st.strokeColor
                            ? `${strokePx}px solid ${st.strokeColor}`
                            : undefined,
                        boxShadow:
                          (st.shadowBlur || 0) > 0
                            ? `0 ${Math.max(2, (st.shadowBlur || 0) * 0.25 * scaleFrom1000)}px ${(st.shadowBlur || 0) * scaleFrom1000}px ${st.shadowColor || 'rgba(15,23,42,0.28)'}`
                            : undefined,
                        overflow: crPx > 0 ? 'hidden' : undefined,
                        transform: `scaleX(${st.flipX ? -1 : 1}) scaleY(${st.flipY ? -1 : 1})`,
                      }}
                      className="w-full h-full flex items-center justify-center pointer-events-none"
                    >
                      <img
                        src={displayMediaUrl}
                        alt={st.label || 'Overlay'}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        style={{
                          transform:
                            (st.heightScale ?? 1) !== 1 && st.shape === 'logo'
                              ? `scaleY(${(st.heightScale ?? 1) / Math.max(0.2, st.widthScale ?? 1)})`
                              : undefined,
                        }}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    </div>
                  ) : (
                    <StickerVectorSvg sticker={st} scaleFrom1000={scaleFrom1000} />
                  )}

                  {/* Editable Text Inside / On Any Shape or Asset */}
                  {(isEditingShapeText || (st.text && st.text.trim())) && (
                    <div
                      style={{
                        transform: st.shape === 'bubble' ? 'translateY(-7%)' : undefined,
                        fontFamily:
                          st.fontFamily ||
                          'var(--font-display), Outfit, "Noto Sans Devanagari", sans-serif',
                        fontSize: `${shapeFontPx}px`,
                        color: st.textColor || '#FFFFFF',
                        fontWeight: st.bold !== false ? 700 : 400,
                        fontStyle: st.italic ? 'italic' : 'normal',
                        textDecoration: st.underline ? 'underline' : undefined,
                        textAlign: st.align || 'center',
                        lineHeight: 1.18,
                      }}
                      className="absolute inset-0 px-[12%] flex items-center justify-center pointer-events-none"
                    >
                      {isEditingShapeText ? (
                        <textarea
                          autoFocus
                          value={st.text || ''}
                          onChange={(e) => onUpdateSticker(st.id, { text: e.target.value })}
                          onBlur={() => setEditingStickerId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') setEditingStickerId(null);
                          }}
                          rows={Math.max(1, (st.text || '').split('\n').length)}
                          className="w-full bg-transparent outline-none resize-none pointer-events-auto text-center"
                          style={{
                            font: 'inherit',
                            color: 'inherit',
                            textAlign: st.align || 'center',
                            lineHeight: 'inherit',
                          }}
                        />
                      ) : (
                        <span className="whitespace-pre-wrap break-words w-full">{st.text}</span>
                      )}
                    </div>
                  )}
                </div>

                {st.locked && (
                  <div className="absolute -top-2 -left-2 p-0.5 rounded bg-slate-900/75 text-white pointer-events-none">
                    <Lock className="w-2.5 h-2.5" />
                  </div>
                )}

                {isSel && !st.locked && (
                  <>
                    {/* Top-Center Rotation Handle */}
                    <button
                      type="button"
                      onMouseDown={startStickerRotate}
                      onTouchStart={startStickerRotate}
                      title="Drag to rotate"
                      className="absolute -top-6 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-blue-600 text-white shadow flex items-center justify-center cursor-grab active:cursor-grabbing z-10 touch-none"
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSticker(st.id);
                      }}
                      className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] cursor-pointer z-10"
                      title="Delete"
                    >
                      ×
                    </button>
                    <div
                      onMouseDown={(e) => startStickerResize(e, 'uniform')}
                      onTouchStart={(e) => startStickerResize(e, 'uniform')}
                      title="Drag to scale size"
                      className="absolute -bottom-2 -right-2 w-4 h-4 sm:w-3 sm:h-3 rounded-xs bg-white border-2 border-blue-600 cursor-nwse-resize z-10 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startStickerResize(e, 'width')}
                      onTouchStart={(e) => startStickerResize(e, 'width')}
                      title="Drag to stretch width"
                      className="absolute top-1/2 -right-2 -translate-y-1/2 w-2.5 h-5 sm:w-2 sm:h-4 rounded-xs bg-white border border-blue-600 cursor-ew-resize z-10 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startStickerResize(e, 'height')}
                      onTouchStart={(e) => startStickerResize(e, 'height')}
                      title="Drag to stretch height"
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-2.5 sm:w-4 sm:h-2 rounded-xs bg-white border border-blue-600 cursor-ns-resize z-10 touch-none"
                    />
                  </>
                )}
              </div>
            );
          })}

          {/* Freehand Draw Strokes Overlay */}
          {((page.drawStrokes && page.drawStrokes.length > 0) || liveStrokePoints || drawTool !== 'select') && (
            <svg
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              onPointerDown={(e) => {
                if (!drawTool || drawTool === 'select') return;
                e.stopPropagation();
                (e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId);
                isDrawingRef.current = true;
                const pt = getNormPoint(e.clientX, e.clientY);
                if (drawTool === 'eraser') {
                  eraseAtPoint(pt);
                } else {
                  setLiveStrokePoints([pt]);
                }
              }}
              onPointerMove={(e) => {
                if (!isDrawingRef.current || !drawTool || drawTool === 'select') return;
                const pt = getNormPoint(e.clientX, e.clientY);
                if (drawTool === 'eraser') {
                  eraseAtPoint(pt);
                } else {
                  setLiveStrokePoints((prev) => {
                    if (!prev) return [pt];
                    const last = prev[prev.length - 1];
                    if (last && Math.hypot(last.x - pt.x, last.y - pt.y) < 0.004) return prev;
                    return [...prev, pt];
                  });
                }
              }}
              onPointerUp={() => {
                if (!isDrawingRef.current) return;
                isDrawingRef.current = false;
                if (drawTool && drawTool !== 'select' && drawTool !== 'eraser' && liveStrokePoints && liveStrokePoints.length >= 1 && onAddDrawStroke) {
                  const pts =
                    liveStrokePoints.length === 1
                      ? [liveStrokePoints[0], { x: liveStrokePoints[0].x + 0.002, y: liveStrokePoints[0].y + 0.002 }]
                      : liveStrokePoints;
                  onAddDrawStroke({
                    id: `str-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    tool: drawTool,
                    color: drawColor,
                    width: drawWidth,
                    opacity: drawOpacity,
                    points: pts,
                    visible: true,
                  });
                }
                setLiveStrokePoints(null);
              }}
              onPointerCancel={() => {
                isDrawingRef.current = false;
                setLiveStrokePoints(null);
              }}
              className={`absolute inset-0 w-full h-full overflow-visible ${
                drawTool && drawTool !== 'select'
                  ? 'z-[60] pointer-events-auto cursor-crosshair touch-none'
                  : 'z-40 pointer-events-none'
              }`}
            >
              {(page.drawStrokes || []).map((st) => {
                if (st.visible === false || st.points.length === 0) return null;
                const d =
                  st.points.length === 1
                    ? `M ${st.points[0].x * 1000} ${st.points[0].y * 1000} L ${st.points[0].x * 1000 + 0.1} ${st.points[0].y * 1000}`
                    : st.points.reduce((acc, pt, idx, arr) => {
                        if (idx === 0) return `M ${pt.x * 1000} ${pt.y * 1000}`;
                        const prev = arr[idx - 1];
                        const midX = ((prev.x + pt.x) / 2) * 1000;
                        const midY = ((prev.y + pt.y) / 2) * 1000;
                        return `${acc} Q ${prev.x * 1000} ${prev.y * 1000} ${midX} ${midY}`;
                      }, '');
                const lastPt = st.points[st.points.length - 1];
                const fullD = st.points.length > 1 ? `${d} L ${lastPt.x * 1000} ${lastPt.y * 1000}` : d;
                const strokeWidth =
                  st.width * (st.tool === 'highlighter' ? 1.85 : st.tool === 'marker' ? 1.3 : 1);
                const rawAlpha = st.opacity > 1 ? st.opacity / 100 : st.opacity;
                const strokeOpacity =
                  rawAlpha * (st.tool === 'highlighter' ? 0.42 : st.tool === 'marker' ? 0.85 : 1);
                return (
                  <g key={st.id} opacity={strokeOpacity}>
                    {st.tool === 'neon' && (
                      <path
                        d={fullD}
                        fill="none"
                        stroke={st.color}
                        strokeWidth={strokeWidth * 2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={0.35}
                      />
                    )}
                    <path
                      d={fullD}
                      fill="none"
                      stroke={st.tool === 'neon' ? '#FFFFFF' : st.color}
                      strokeWidth={st.tool === 'neon' ? strokeWidth * 0.72 : strokeWidth}
                      strokeLinecap={st.tool === 'highlighter' ? 'square' : 'round'}
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
              {liveStrokePoints && liveStrokePoints.length > 0 && (
                <path
                  d={liveStrokePoints
                    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x * 1000} ${pt.y * 1000}`)
                    .join(' ')}
                  fill="none"
                  stroke={drawColor}
                  strokeWidth={drawWidth * (drawTool === 'highlighter' ? 1.85 : drawTool === 'marker' ? 1.3 : 1)}
                  strokeOpacity={
                    (drawOpacity / 100) * (drawTool === 'highlighter' ? 0.42 : drawTool === 'marker' ? 0.85 : 1)
                  }
                  strokeLinecap={drawTool === 'highlighter' ? 'square' : 'round'}
                  strokeLinejoin="round"
                />
              )}
            </svg>
          )}

          {/* Text Overlays (independent positioning, fixed-anchor inline edit, width/scale/rotate handles) */}
          {page.texts.map((txt) => {
            if (txt.visible === false) return null;
            const isSel = selectedTextId === txt.id;
            const isEditing = editingTextId === txt.id;
            const fontPx = Math.max(10, txt.fontSize * scaleFrom1000);
            const hasBackdrop = (txt.bgOpacity || 0) > 0;
            const backdropPad = hasBackdrop ? (txt.bgPadding ?? 14) * scaleFrom1000 : 4;
            const decorations: string[] = [];
            if (txt.underline) decorations.push('underline');
            if (txt.strikethrough) decorations.push('line-through');
            const hasShadow =
              (txt.shadowBlur || 0) > 0 ||
              (txt.shadowOffsetX || 0) !== 0 ||
              (txt.shadowOffsetY || 0) !== 0;
            const useGradient = Boolean(txt.gradientEnabled && txt.gradientColor2 && !isEditing);

            const startTextScale = (ev: React.MouseEvent | React.TouchEvent, mode: 'scale' | 'width-e' | 'width-w') => {
              if (txt.locked) return;
              ev.stopPropagation();
              if ('preventDefault' in ev && !('touches' in ev)) ev.preventDefault();
              const pt = 'touches' in ev ? ev.touches[0] : ev;
              if (!pt) return;
              const sx = pt.clientX;
              const sy = pt.clientY;
              const origSize = txt.fontSize;
              const origWidthPct = txt.widthPct ?? 0.55;

              const applyDelta = (cx: number, cy: number) => {
                didDragRef.current = true;
                if (mode === 'scale') {
                  const dy = cy - sy;
                  const dx = cx - sx;
                  const delta = Math.round((dx + dy) * 0.25);
                  onUpdateText(txt.id, {
                    fontSize: Math.max(10, Math.min(320, origSize + delta)),
                  });
                } else {
                  const dxFrac = ((cx - sx) / Math.max(120, displayW)) * (mode === 'width-w' ? -2 : 2);
                  onUpdateText(txt.id, {
                    widthPct: Math.max(0.14, Math.min(0.95, Number((origWidthPct + dxFrac).toFixed(3)))),
                  });
                }
              };
              const onMove = (m: MouseEvent) => applyDelta(m.clientX, m.clientY);
              const onTouchMove = (tEv: TouchEvent) => {
                if (tEv.touches.length === 1) applyDelta(tEv.touches[0].clientX, tEv.touches[0].clientY);
              };
              const onUp = () => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                window.removeEventListener('touchmove', onTouchMove);
                window.removeEventListener('touchend', onUp);
              };
              window.addEventListener('mousemove', onMove);
              window.addEventListener('mouseup', onUp);
              window.addEventListener('touchmove', onTouchMove, { passive: true });
              window.addEventListener('touchend', onUp);
            };

            const startTextRotate = (ev: React.MouseEvent | React.TouchEvent) => {
              if (txt.locked || !canvasBoxRef.current) return;
              ev.stopPropagation();
              if ('preventDefault' in ev && !('touches' in ev)) ev.preventDefault();
              const rect = canvasBoxRef.current.getBoundingClientRect();
              const cx = rect.left + txt.x * displayW;
              const cy = rect.top + txt.y * displayH;
              const applyAngle = (px: number, py: number) => {
                didDragRef.current = true;
                const rad = Math.atan2(py - cy, px - cx);
                let deg = Math.round((rad * 180) / Math.PI + 90);
                if (deg > 180) deg -= 360;
                if (deg < -180) deg += 360;
                onUpdateText(txt.id, { rotation: deg });
              };
              const onMove = (m: MouseEvent) => applyAngle(m.clientX, m.clientY);
              const onTouchMove = (tEv: TouchEvent) => {
                if (tEv.touches.length === 1) applyAngle(tEv.touches[0].clientX, tEv.touches[0].clientY);
              };
              const onUp = () => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                window.removeEventListener('touchmove', onTouchMove);
                window.removeEventListener('touchend', onUp);
              };
              window.addEventListener('mousemove', onMove);
              window.addEventListener('mouseup', onUp);
              window.addEventListener('touchmove', onTouchMove, { passive: true });
              window.addEventListener('touchend', onUp);
            };

            return (
              <div
                key={txt.id}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectText(txt.id);
                  onSelectCells([]);
                  onSelectSticker(null);
                  setContextMenu({ x: e.clientX, y: e.clientY, target: 'text', id: txt.id });
                }}
                onMouseDown={(e) => {
                  if (isEditing) return;
                  onSelectText(txt.id);
                  onSelectCells([]);
                  onSelectSticker(null);
                  if (!txt.locked) startOverlayDrag(e, 'text', txt);
                }}
                onTouchStart={(e) => {
                  if (isEditing) return;
                  onSelectText(txt.id);
                  onSelectCells([]);
                  onSelectSticker(null);
                  if (!txt.locked) startOverlayTouchDrag(e, 'text', txt);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onSelectText(txt.id);
                  if (!txt.locked) setEditingTextId(txt.id);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setContextMenu(null);
                  didDragRef.current = false;
                }}
                style={{
                  left: `${txt.x * displayW}px`,
                  top: `${txt.y * displayH}px`,
                  width: txt.widthPct ? `${txt.widthPct * displayW}px` : undefined,
                  maxWidth: txt.widthPct ? `${txt.widthPct * displayW}px` : `${displayW * 0.92}px`,
                  transform: `translate(-50%, -50%) rotate(${txt.rotation}deg)`,
                  fontFamily: txt.fontFamily,
                  fontSize: `${fontPx}px`,
                  letterSpacing:
                    typeof txt.letterSpacing === 'number' && txt.letterSpacing !== 0
                      ? `${txt.letterSpacing * scaleFrom1000}px`
                      : undefined,
                  lineHeight: txt.lineHeight || 1.25,
                  color: txt.color,
                  fontWeight: txt.bold ? 700 : 400,
                  fontStyle: txt.italic ? 'italic' : 'normal',
                  textDecoration: decorations.length > 0 ? decorations.join(' ') : undefined,
                  textTransform: txt.textTransform || 'none',
                  textAlign: txt.align,
                  opacity: txt.opacity / 100,
                  mixBlendMode: blendModeToCss(txt.blendMode),
                  isolation: 'isolate',
                  contain: 'layout style',
                  backgroundColor: hasBackdrop
                    ? hexToRgba(txt.bgColor || '#FFFFFF', (txt.bgOpacity || 0) / 100)
                    : undefined,
                  padding: `${backdropPad * 0.6}px ${backdropPad}px`,
                  borderRadius: hasBackdrop
                    ? `${(txt.bgRadius ?? 8) * scaleFrom1000}px`
                    : undefined,
                  WebkitTextStroke:
                    txt.strokeWidth > 0
                      ? `${txt.strokeWidth * scaleFrom1000}px ${txt.strokeColor}`
                      : undefined,
                  textShadow: hasShadow
                    ? `${(txt.shadowOffsetX ?? 0) * scaleFrom1000}px ${(txt.shadowOffsetY ?? 2) * scaleFrom1000}px ${(txt.shadowBlur || 0) * scaleFrom1000}px ${txt.shadowColor}`
                    : undefined,
                }}
                className={`absolute z-50 whitespace-pre-wrap break-words ${
                  txt.locked ? 'cursor-default' : isEditing ? 'cursor-text' : 'cursor-move'
                } ${isSel ? 'ring-2 ring-blue-600 rounded' : ''}`}
              >
                {txt.locked && isSel && (
                  <div className="absolute -top-2.5 -left-2.5 p-0.5 rounded bg-slate-900/75 text-white pointer-events-none">
                    <Lock className="w-2.5 h-2.5" />
                  </div>
                )}

                {isSel && !txt.locked && !isEditing && (
                  <>
                    <button
                      type="button"
                      onMouseDown={startTextRotate}
                      onTouchStart={startTextRotate}
                      title="Drag to rotate text"
                      className="absolute -top-6 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-blue-600 text-white shadow flex items-center justify-center cursor-grab active:cursor-grabbing z-10 touch-none"
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                    {onDeleteText && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteText(txt.id);
                        }}
                        className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] cursor-pointer z-10"
                        title="Delete Text"
                      >
                        ×
                      </button>
                    )}
                    <div
                      onMouseDown={(e) => startTextScale(e, 'scale')}
                      onTouchStart={(e) => startTextScale(e, 'scale')}
                      title="Drag to resize font"
                      className="absolute -bottom-2 -right-2 w-4 h-4 sm:w-3 sm:h-3 rounded-xs bg-white border-2 border-blue-600 cursor-nwse-resize z-10 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startTextScale(e, 'width-e')}
                      onTouchStart={(e) => startTextScale(e, 'width-e')}
                      title="Drag to resize text box width"
                      className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2 h-5 bg-white border border-blue-600 rounded-xs cursor-ew-resize z-10 touch-none"
                    />
                    <div
                      onMouseDown={(e) => startTextScale(e, 'width-w')}
                      onTouchStart={(e) => startTextScale(e, 'width-w')}
                      title="Drag to resize text box width"
                      className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2 h-5 bg-white border border-blue-600 rounded-xs cursor-ew-resize z-10 touch-none"
                    />
                  </>
                )}

                {isEditing ? (
                  <textarea
                    autoFocus
                    value={txt.text}
                    onMouseDown={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateText(txt.id, { text: e.target.value })}
                    onBlur={() => setEditingTextId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setEditingTextId(null);
                    }}
                    rows={Math.max(1, txt.text.split('\n').length)}
                    className="w-full bg-transparent outline-none resize-none"
                    style={{
                      font: 'inherit',
                      color: 'inherit',
                      letterSpacing: 'inherit',
                      lineHeight: 'inherit',
                      textAlign: txt.align,
                      textTransform: txt.textTransform || 'none',
                    }}
                  />
                ) : Math.abs(txt.curveAngle || 0) > 2 ? (
                  (() => {
                    const deg = txt.curveAngle || 0;
                    const dir = deg >= 0 ? 1 : -1;
                    const svgW = Math.max(240, displayW * 0.72);
                    const svgH = Math.max(120, fontPx * 3.8);
                    const pathId = `hc-curve-${txt.id}`;
                    const midY = svgH / 2;
                    const sag = Math.min(svgH * 0.42, (Math.abs(deg) / 180) * svgH * 0.65) * dir;
                    const dAttr = `M 20 ${midY + sag * 0.5} Q ${svgW / 2} ${midY - sag} ${svgW - 20} ${midY + sag * 0.5}`;
                    return (
                      <svg
                        width={svgW}
                        height={svgH}
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="overflow-visible pointer-events-none"
                      >
                        <defs>
                          <path id={pathId} d={dAttr} fill="none" />
                        </defs>
                        <text
                          fill={txt.color}
                          fontFamily={txt.fontFamily}
                          fontSize={fontPx}
                          fontWeight={txt.bold ? 700 : 400}
                          fontStyle={txt.italic ? 'italic' : 'normal'}
                          stroke={txt.strokeWidth > 0 ? txt.strokeColor : undefined}
                          strokeWidth={txt.strokeWidth > 0 ? txt.strokeWidth * scaleFrom1000 : undefined}
                          textAnchor="middle"
                        >
                          <textPath href={`#${pathId}`} startOffset="50%">
                            {txt.text}
                          </textPath>
                        </text>
                      </svg>
                    );
                  })()
                ) : useGradient ? (
                  <span
                    style={{
                      backgroundImage: `linear-gradient(90deg, ${txt.color}, ${txt.gradientColor2})`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {txt.text}
                  </span>
                ) : (
                  txt.text
                )}
              </div>
            );
          })}

          {/* Print Preparation Overlays: Bleed, Safe Margin, Crop Marks */}
          {(() => {
            const pp = page.printPrep;
            if (!pp) return null;
            const bleedMmVal = pp.bleedMm ?? 3;
            const safeMmVal = pp.safeMarginMm ?? 6;
            const bleedX = pp.showBleed && bleedMmVal > 0
              ? (convertMmToPixels(bleedMmVal, page.canvas.dpi) / Math.max(1, page.canvas.pixelWidth)) * displayW
              : 0;
            const bleedY = pp.showBleed && bleedMmVal > 0
              ? (convertMmToPixels(bleedMmVal, page.canvas.dpi) / Math.max(1, page.canvas.pixelHeight)) * displayH
              : 0;
            const safeX = pp.showSafeMargin && safeMmVal > 0
              ? (convertMmToPixels(safeMmVal, page.canvas.dpi) / Math.max(1, page.canvas.pixelWidth)) * displayW
              : 0;
            const safeY = pp.showSafeMargin && safeMmVal > 0
              ? (convertMmToPixels(safeMmVal, page.canvas.dpi) / Math.max(1, page.canvas.pixelHeight)) * displayH
              : 0;
            const trimX = bleedX || (pp.showCropMarks ? Math.max(6, Math.round(displayW * 0.015)) : 0);
            const trimY = bleedY || (pp.showCropMarks ? Math.max(6, Math.round(displayH * 0.015)) : 0);
            return (
              <>
                {bleedX > 0 && (
                  <div
                    style={{ left: bleedX, right: bleedX, top: bleedY, bottom: bleedY }}
                    className="absolute border border-dashed border-cyan-500/80 pointer-events-none z-[55]"
                  />
                )}
                {safeX > 0 && (
                  <div
                    style={{ left: safeX, right: safeX, top: safeY, bottom: safeY }}
                    className="absolute border border-dashed border-emerald-500/80 pointer-events-none z-[55]"
                  />
                )}
                {pp.showCropMarks && trimX > 0 && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-[56]" viewBox={`0 0 ${displayW} ${displayH}`}>
                    {/* Top-Left */}
                    <line x1={trimX} y1={0} x2={trimX} y2={Math.max(4, trimY - 2)} stroke="#0F172A" strokeWidth="1" />
                    <line x1={0} y1={trimY} x2={Math.max(4, trimX - 2)} y2={trimY} stroke="#0F172A" strokeWidth="1" />
                    {/* Top-Right */}
                    <line x1={displayW - trimX} y1={0} x2={displayW - trimX} y2={Math.max(4, trimY - 2)} stroke="#0F172A" strokeWidth="1" />
                    <line x1={displayW} y1={trimY} x2={displayW - Math.max(4, trimX - 2)} y2={trimY} stroke="#0F172A" strokeWidth="1" />
                    {/* Bottom-Left */}
                    <line x1={trimX} y1={displayH} x2={trimX} y2={displayH - Math.max(4, trimY - 2)} stroke="#0F172A" strokeWidth="1" />
                    <line x1={0} y1={displayH - trimY} x2={Math.max(4, trimX - 2)} y2={displayH - trimY} stroke="#0F172A" strokeWidth="1" />
                    {/* Bottom-Right */}
                    <line x1={displayW - trimX} y1={displayH} x2={displayW - trimX} y2={displayH - Math.max(4, trimY - 2)} stroke="#0F172A" strokeWidth="1" />
                    <line x1={displayW} y1={displayH - trimY} x2={displayW - Math.max(4, trimX - 2)} y2={displayH - trimY} stroke="#0F172A" strokeWidth="1" />
                  </svg>
                )}
              </>
            );
          })()}
        </div>
        </div>
      </div>

      {/* Right-Click Context Menu */}
      <AnimatePresence>
      {contextMenu && (
        <motion.div
          key={`${contextMenu.target}-${contextMenu.id || 'stage'}`}
          {...m3MenuSurface}
          style={{
            left: Math.min(typeof window !== 'undefined' ? window.innerWidth - 210 : contextMenu.x, contextMenu.x),
            top: Math.min(typeof window !== 'undefined' ? window.innerHeight - 320 : contextMenu.y, contextMenu.y),
          }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-[120] w-52 p-1.5 rounded-[22px] bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-2xl text-xs"
        >
          {contextMenu.target === 'text' && contextMenu.id && (
            <button
              type="button"
              onClick={() => {
                setEditingTextId(contextMenu.id!);
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
            >
              <Type className="w-3.5 h-3.5 text-blue-600" />
              <span>Edit Text Inline</span>
            </button>
          )}
          {contextMenu.target === 'cell' && contextMenu.id && (
            <>
              {onOpenCropModal && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCells([contextMenu.id!]);
                    onOpenCropModal();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5 text-blue-600" />
                  <span>Crop & Frame</span>
                </button>
              )}
              {onOpenPhotoEditor && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCells([contextMenu.id!]);
                    onOpenPhotoEditor(contextMenu.id!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                  <span>Open Photo Studio</span>
                </button>
              )}
            </>
          )}
          {contextMenu.target !== 'stage' && onCopySelected && (
            <button
              type="button"
              onClick={() => {
                onCopySelected();
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">Ctrl+C</span>
            </button>
          )}
          {hasClipboard && onPasteClipboard && (
            <button
              type="button"
              onClick={() => {
                onPasteClipboard();
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Clipboard className="w-3.5 h-3.5" />
                <span>Paste</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">Ctrl+V</span>
            </button>
          )}
          {contextMenu.target !== 'stage' && onDuplicateSelected && (
            <button
              type="button"
              onClick={() => {
                onDuplicateSelected();
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Copy className="w-3.5 h-3.5 text-blue-600" />
                <span>Duplicate</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">Ctrl+D</span>
            </button>
          )}
          {contextMenu.target !== 'stage' && contextMenu.id && (
            <>
              <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.target === 'cell') onBringForward(contextMenu.id!);
                  else if (contextMenu.target === 'sticker') onBringStickerForward?.(contextMenu.id!);
                  else if (contextMenu.target === 'text') onBringTextForward?.(contextMenu.id!);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Bring Forward</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.target === 'cell') onSendBackward(contextMenu.id!);
                  else if (contextMenu.target === 'sticker') onSendStickerBackward?.(contextMenu.id!);
                  else if (contextMenu.target === 'text') onSendTextBackward?.(contextMenu.id!);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Send Backward</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.target === 'cell') {
                    const c = page.cells.find((x) => x.id === contextMenu.id);
                    if (c) onUpdateCell(c.id, { locked: !c.locked });
                  } else if (contextMenu.target === 'text') {
                    const tx = page.texts.find((x) => x.id === contextMenu.id);
                    if (tx) onUpdateText(tx.id, { locked: !tx.locked });
                  } else if (contextMenu.target === 'sticker') {
                    const st = page.stickers.find((x) => x.id === contextMenu.id);
                    if (st) onUpdateSticker(st.id, { locked: !st.locked });
                  }
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>Lock / Unlock</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.target === 'cell') onUpdateCell(contextMenu.id!, { visible: false });
                  else if (contextMenu.target === 'text') onUpdateText(contextMenu.id!, { visible: false });
                  else if (contextMenu.target === 'sticker') onUpdateSticker(contextMenu.id!, { visible: false });
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide Layer</span>
              </button>
              {(selectedCellIds.length >= 2 || isGroupedSelected) && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleGroupSelected();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <Group className="w-3.5 h-3.5" />
                  <span>{isGroupedSelected ? 'Ungroup' : 'Group'}</span>
                </button>
              )}
              <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.target === 'cell') onDeleteSelected();
                  else if (contextMenu.target === 'sticker') onDeleteSticker(contextMenu.id!);
                  else if (contextMenu.target === 'text') onDeleteText?.(contextMenu.id!);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center justify-between text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </span>
                <span className="text-[10px] font-mono">Del</span>
              </button>
            </>
          )}
          {contextMenu.target === 'stage' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setUserZoom(1);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
              >
                <Maximize className="w-3.5 h-3.5" />
                <span>Fit Canvas to Screen</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowGrid((g) => !g);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Toggle Grid Guides</span>
              </button>
            </>
          )}
        </motion.div>
      )}
      </AnimatePresence>

      {/* Quiet Bottom Info Bar */}
      <div className="h-7 sm:h-8 shrink-0 px-3 sm:px-4 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
        <span className="font-mono tabular-nums truncate">
          {page.canvas.pixelWidth} × {page.canvas.pixelHeight} px · {page.canvas.dpi} DPI ·{' '}
          {page.cells.length} cell(s)
          {page.printPrep?.cmykSoftProof ? ' · CMYK Soft-Proof' : ''}
        </span>
        <span className="hidden sm:inline">
          Right-click any layer · Double-click text · Space+Drag to pan · ? Shortcuts
        </span>
      </div>
    </div>
  );
}
