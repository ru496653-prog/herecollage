'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { M3_SPRING_FAST_SPATIAL, m3DialogOverlay } from '@/lib/m3-expressive';
import {
  Blend,
  Brush,
  Check,
  Columns2,
  Crop,
  Download,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Hand,
  Layers,
  Lasso,
  Loader2,
  MousePointer2,
  PenTool,
  Pipette,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  Sliders,
  Sparkles,
  SquareDashed,
  Stamp,
  SunMedium,
  Trash2,
  Undo2,
  UserCheck,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BLEND_MODE_OPTIONS,
  BlendMode,
  CollageCell,
  PhotoAsset,
} from '@/lib/types';
import { TranslationStrings, getTranslations } from '@/lib/i18n';
import {
  applyDodgeBurnAt,
  applyHealingBrushAt,
  applyPerspectiveWarp,
  applyPolygonMask,
  applyProPhotoPipeline,
  computeRgbHistogram,
  createEditedPhotoAsset,
  CurvePoint,
  DEFAULT_PRO_ADJUSTMENTS,
  LocalBgRemoveMode,
  magicWandSelectMask,
  ProPhotoAdjustments,
  removeBackgroundLocal,
} from '@/lib/photo-enhancer';
import { loadHtmlImage } from '@/lib/canvas-renderer';
import { postAiJson } from '@/lib/ai-client';

export type PhotoToolId =
  | 'move'
  | 'crop'
  | 'brush'
  | 'pen'
  | 'eraser'
  | 'heal'
  | 'clone'
  | 'dodge'
  | 'burn'
  | 'wand'
  | 'marquee'
  | 'lasso'
  | 'eyedropper'
  | 'mask';

type RightPanelTab = 'adjust' | 'color' | 'retouch' | 'fx-ai';
type BgReplaceMode = 'transparent' | 'solid' | 'gradient' | 'photo';

interface PhotoHistorySnapshot {
  width: number;
  height: number;
  base: ImageData;
  paint: ImageData;
  mask: ImageData;
  adj: ProPhotoAdjustments;
}

interface PhotoEditorStudioProps {
  isOpen: boolean;
  onClose: () => void;
  photo: PhotoAsset | null;
  initialCell?: CollageCell | null;
  photos?: PhotoAsset[];
  onSelectPhotoToEdit?: (photoId: string) => void;
  onSaveEditedPhoto: (newAsset: PhotoAsset, replaceOriginalPhotoId?: string) => void;
  t?: TranslationStrings;
}

const MAX_EDIT_DIM = 1600;

export default function PhotoEditorStudio({
  isOpen,
  onClose,
  photo,
  photos = [],
  onSelectPhotoToEdit,
  onSaveEditedPhoto,
  t,
}: PhotoEditorStudioProps) {
  const tr = t || getTranslations('en');

  // Interactive tool & studio tab state
  const [activeTool, setActiveTool] = useState<PhotoToolId>('move');
  const [rightTab, setRightTab] = useState<RightPanelTab>('adjust');

  // Canvas geometry & view transform
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const [resizeInput, setResizeInput] = useState({ width: 800, height: 600 });
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [compareSplit, setCompareSplit] = useState<number | null>(null);

  // Brush / Retouch / Selection parameters
  const [brushSize, setBrushSize] = useState(26);
  const [brushOpacity, setBrushOpacity] = useState(90);
  const [brushHardness, setBrushHardness] = useState(75);
  const [brushColor, setBrushColor] = useState('#2563EB');
  const [maskPaintMode, setMaskPaintMode] = useState<'hide' | 'reveal'>('hide');
  const [wandTolerance, setWandTolerance] = useState(32);
  const [wandContiguous, setWandContiguous] = useState(true);
  const [hasSelection, setHasSelection] = useState(false);

  // Clone Stamp source state (in image pixel coords)
  const [cloneSource, setCloneSource] = useState<{ x: number; y: number } | null>(null);
  const [pickingCloneSource, setPickingCloneSource] = useState(false);

  // Crop overlay state (normalized 0..1)
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.05,
    y: 0.05,
    w: 0.9,
    h: 0.9,
  });
  const [cropAspect, setCropAspect] = useState<number | null>(null);

  // Non-destructive Adjustments + Pro Color
  const [adj, setAdj] = useState<ProPhotoAdjustments>({ ...DEFAULT_PRO_ADJUSTMENTS });
  const [activeBalanceZone, setActiveBalanceZone] = useState<'shadows' | 'midtones' | 'highlights'>('midtones');
  const [histogram, setHistogram] = useState<{ l: number[]; r: number[]; g: number[]; b: number[] }>({
    l: new Array(64).fill(0),
    r: new Array(64).fill(0),
    g: new Array(64).fill(0),
    b: new Array(64).fill(0),
  });

  // Perspective Warp sliders (live preview before baking)
  const [perspective, setPerspective] = useState({
    hSkew: 0,
    vSkew: 0,
    keystoneV: 0,
    keystoneH: 0,
  });

  // Layer Effects & Blend Mode
  const [dropShadowBlur, setDropShadowBlur] = useState(0);
  const [dropShadowColor, setDropShadowColor] = useState('#0F172A');
  const [outerGlowBlur, setOuterGlowBlur] = useState(0);
  const [outerGlowColor, setOuterGlowColor] = useState('#FACC15');
  const [gradOverlayOpacity, setGradOverlayOpacity] = useState(0);
  const [gradColor1, setGradColor1] = useState('#3B82F6');
  const [gradColor2, setGradColor2] = useState('#EC4899');
  const [gradAngle, setGradAngle] = useState(135);
  const [blendMode, setBlendMode] = useState<BlendMode>('source-over');

  // Background Removal & Replacement
  const [bgRemoveMode, setBgRemoveMode] = useState<LocalBgRemoveMode>('edge-flood');
  const [bgTolerance, setBgTolerance] = useState(34);
  const [chromaHex, setChromaHex] = useState('#00FF00');
  const [bgReplaceMode, setBgReplaceMode] = useState<BgReplaceMode>('transparent');
  const [bgSolidColor, setBgSolidColor] = useState('#FFFFFF');
  const [bgGrad1, setBgGrad1] = useState('#DBEAFE');
  const [bgGrad2, setBgGrad2] = useState('#FCE7F3');
  const [bgPhotoId, setBgPhotoId] = useState<string>('');

  // AI Tooling state
  const [aiPrompt, setAiPrompt] = useState('');
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);

  // Offscreen working layers & Stage display canvas
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const selMaskRef = useRef<Uint8Array | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  // Undo / Redo History
  const [history, setHistory] = useState<PhotoHistorySnapshot[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  // Pointer interaction state
  const dragStateRef = useRef<{
    active: boolean;
    mode:
      | 'pan'
      | 'brush'
      | 'pen'
      | 'eraser'
      | 'heal'
      | 'clone'
      | 'dodge'
      | 'burn'
      | 'mask'
      | 'marquee'
      | 'lasso'
      | 'crop-move'
      | 'crop-br';
    startImgPt: { x: number; y: number };
    lastImgPt: { x: number; y: number };
    startClient: { x: number; y: number };
    startPan: { x: number; y: number };
    startCrop: { x: number; y: number; w: number; h: number };
    penPoints: { x: number; y: number }[];
    lassoPoints: { x: number; y: number }[];
    marqueeEnd?: { x: number; y: number };
    cloneOffset?: { dx: number; dy: number };
  } | null>(null);

  const captureSnapshot = useCallback(
    (adjOverride?: ProPhotoAdjustments): PhotoHistorySnapshot | null => {
      const base = baseCanvasRef.current;
      const paint = paintCanvasRef.current;
      const mask = maskCanvasRef.current;
      if (!base || !paint || !mask) return null;
      const bctx = base.getContext('2d');
      const pctx = paint.getContext('2d');
      const mctx = mask.getContext('2d');
      if (!bctx || !pctx || !mctx) return null;
      return {
        width: base.width,
        height: base.height,
        base: bctx.getImageData(0, 0, base.width, base.height),
        paint: pctx.getImageData(0, 0, paint.width, paint.height),
        mask: mctx.getImageData(0, 0, mask.width, mask.height),
        adj: JSON.parse(JSON.stringify(adjOverride || adj)) as ProPhotoAdjustments,
      };
    },
    [adj]
  );

  const pushHistory = useCallback(
    (adjOverride?: ProPhotoAdjustments) => {
      const snap = captureSnapshot(adjOverride);
      if (!snap) return;
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const next = [...sliced, snap].slice(-18);
        setHistoryIdx(next.length - 1);
        return next;
      });
    },
    [captureSnapshot, historyIdx]
  );

  // Composite full pipeline onto displayCanvasRef
  const renderStage = useCallback(async () => {
    const disp = displayCanvasRef.current;
    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!disp || !base || !paint || !mask) return;

    const w = base.width;
    const h = base.height;
    if (disp.width !== w || disp.height !== h) {
      disp.width = w;
      disp.height = h;
    }
    const ctx = disp.getContext('2d');
    if (!ctx) return;

    // 1. Optional Perspective preview on base
    let workingBase = base;
    if (
      Math.abs(perspective.hSkew) >= 0.2 ||
      Math.abs(perspective.vSkew) >= 0.2 ||
      Math.abs(perspective.keystoneV) >= 0.2 ||
      Math.abs(perspective.keystoneH) >= 0.2
    ) {
      workingBase = applyPerspectiveWarp(
        base,
        perspective.hSkew,
        perspective.vSkew,
        perspective.keystoneV,
        perspective.keystoneH
      );
    }

    // 2. Subject composition offscreen (base + pro color adjustments + paint + mask)
    const subj = document.createElement('canvas');
    subj.width = w;
    subj.height = h;
    const sctx = subj.getContext('2d');
    if (!sctx) return;
    sctx.drawImage(workingBase, 0, 0);
    applyProPhotoPipeline(sctx, w, h, adj);

    // Draw Paint layer onto subject
    sctx.save();
    sctx.globalCompositeOperation = blendMode === 'source-over' ? 'source-over' : blendMode;
    sctx.drawImage(paint, 0, 0);
    sctx.restore();

    // Gradient overlay inside subject opacity
    if (gradOverlayOpacity > 0) {
      const overlay = document.createElement('canvas');
      overlay.width = w;
      overlay.height = h;
      const octx = overlay.getContext('2d');
      if (octx) {
        const rad = (gradAngle * Math.PI) / 180;
        const dx = Math.cos(rad) * w * 0.5;
        const dy = Math.sin(rad) * h * 0.5;
        const gr = octx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
        gr.addColorStop(0, gradColor1);
        gr.addColorStop(1, gradColor2);
        octx.fillStyle = gr;
        octx.fillRect(0, 0, w, h);
        octx.globalCompositeOperation = 'destination-in';
        octx.drawImage(subj, 0, 0);
        sctx.save();
        sctx.globalAlpha = gradOverlayOpacity / 100;
        sctx.drawImage(overlay, 0, 0);
        sctx.restore();
      }
    }

    // Apply Layer Mask (luminance -> alpha)
    const mctx = mask.getContext('2d');
    if (mctx) {
      const mData = mctx.getImageData(0, 0, w, h).data;
      const sImg = sctx.getImageData(0, 0, w, h);
      const sd = sImg.data;
      let hasMaskDark = false;
      for (let i = 0; i < mData.length; i += 4) {
        if (mData[i] < 252) {
          hasMaskDark = true;
          sd[i + 3] = Math.round((sd[i + 3] * mData[i]) / 255);
        }
      }
      if (hasMaskDark) {
        sctx.putImageData(sImg, 0, 0);
      }
    }

    // Compute histogram from edited subject
    setHistogram(computeRgbHistogram(sctx.getImageData(0, 0, w, h)));

    // 3. Draw Background Replacement + Subject + Shadows onto main display canvas
    ctx.clearRect(0, 0, w, h);
    if (bgReplaceMode === 'solid') {
      ctx.fillStyle = bgSolidColor;
      ctx.fillRect(0, 0, w, h);
    } else if (bgReplaceMode === 'gradient') {
      const gr = ctx.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, bgGrad1);
      gr.addColorStop(1, bgGrad2);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    } else if (bgReplaceMode === 'photo' && bgPhotoId) {
      const bgAsset = photos.find((p) => p.id === bgPhotoId);
      if (bgAsset) {
        try {
          const img = await loadHtmlImage(bgAsset.originalUrl);
          const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          const dw = img.naturalWidth * sc;
          const dh = img.naturalHeight * sc;
          ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        } catch {
          // ignore
        }
      }
    }

    // Outer glow + Drop shadow pass
    if (outerGlowBlur > 0) {
      ctx.save();
      ctx.shadowColor = outerGlowColor;
      ctx.shadowBlur = outerGlowBlur * 1.4;
      ctx.drawImage(subj, 0, 0);
      ctx.restore();
    }
    ctx.save();
    if (dropShadowBlur > 0) {
      ctx.shadowColor = dropShadowColor;
      ctx.shadowBlur = dropShadowBlur;
      ctx.shadowOffsetX = Math.round(dropShadowBlur * 0.25);
      ctx.shadowOffsetY = Math.round(dropShadowBlur * 0.35);
    }
    ctx.drawImage(subj, 0, 0);
    ctx.restore();

    // Compare Before/After Split
    if (compareSplit !== null && originalCanvasRef.current) {
      const splitX = Math.round((compareSplit / 100) * w);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, h);
      ctx.clip();
      ctx.clearRect(0, 0, splitX, h);
      ctx.drawImage(originalCanvasRef.current, 0, 0, w, h);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, Math.round(w / 320));
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, h);
      ctx.stroke();
      ctx.restore();
    }

    // Visual Selection Tint Overlay (Magic Wand / Marquee / Lasso)
    const sel = selMaskRef.current;
    if (sel && sel.length === w * h) {
      const ov = document.createElement('canvas');
      ov.width = w;
      ov.height = h;
      const octx = ov.getContext('2d');
      if (octx) {
        const img = octx.createImageData(w, h);
        const d = img.data;
        for (let i = 0; i < sel.length; i++) {
          if (sel[i] > 0) {
            const p = i * 4;
            d[p] = 59;
            d[p + 1] = 130;
            d[p + 2] = 246;
            d[p + 3] = 88;
          }
        }
        octx.putImageData(img, 0, 0);
        ctx.drawImage(ov, 0, 0);
      }
    }

    // Active drag Marquee/Lasso path preview
    const drag = dragStateRef.current;
    if (drag?.active) {
      ctx.save();
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = Math.max(2, Math.round(w / 400));
      ctx.setLineDash([6, 4]);
      if (drag.mode === 'marquee' && drag.marqueeEnd) {
        const rx = Math.min(drag.startImgPt.x, drag.marqueeEnd.x);
        const ry = Math.min(drag.startImgPt.y, drag.marqueeEnd.y);
        const rw = Math.abs(drag.marqueeEnd.x - drag.startImgPt.x);
        const rh = Math.abs(drag.marqueeEnd.y - drag.startImgPt.y);
        ctx.strokeRect(rx, ry, rw, rh);
      } else if ((drag.mode === 'lasso' || drag.mode === 'pen') && drag.lassoPoints.length > 1) {
        ctx.beginPath();
        drag.lassoPoints.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
      }
      ctx.restore();
    }
  }, [
    adj,
    perspective,
    blendMode,
    gradOverlayOpacity,
    gradColor1,
    gradColor2,
    gradAngle,
    bgReplaceMode,
    bgSolidColor,
    bgGrad1,
    bgGrad2,
    bgPhotoId,
    photos,
    outerGlowBlur,
    outerGlowColor,
    dropShadowBlur,
    dropShadowColor,
    compareSplit,
  ]);

  // Initialize layers whenever photo or isOpen changes
  useEffect(() => {
    if (!isOpen || !photo) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setLoadingImage(true);
      setStatusNote(null);
    });

    loadHtmlImage(photo.originalUrl)
      .then((img) => {
        if (cancelled) return;
        const scale = Math.min(1, MAX_EDIT_DIM / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(16, Math.round(img.naturalWidth * scale));
        const h = Math.max(16, Math.round(img.naturalHeight * scale));

        const makeCanvas = (fillWhite?: boolean) => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const cctx = c.getContext('2d');
          if (cctx && fillWhite) {
            cctx.fillStyle = '#FFFFFF';
            cctx.fillRect(0, 0, w, h);
          }
          return c;
        };

        const orig = makeCanvas();
        orig.getContext('2d')?.drawImage(img, 0, 0, w, h);
        const base = makeCanvas();
        base.getContext('2d')?.drawImage(img, 0, 0, w, h);
        const paint = makeCanvas();
        const mask = makeCanvas(true);

        originalCanvasRef.current = orig;
        baseCanvasRef.current = base;
        paintCanvasRef.current = paint;
        maskCanvasRef.current = mask;
        selMaskRef.current = null;
        setHasSelection(false);
        setCanvasSize({ width: w, height: h });
        setResizeInput({ width: w, height: h });
        setAdj({ ...DEFAULT_PRO_ADJUSTMENTS });
        setPerspective({ hSkew: 0, vSkew: 0, keystoneV: 0, keystoneH: 0 });
        setDropShadowBlur(0);
        setOuterGlowBlur(0);
        setGradOverlayOpacity(0);
        setBlendMode('source-over');
        setBgReplaceMode('transparent');
        setCompareSplit(null);
        setPanOffset({ x: 0, y: 0 });

        // Fit zoom into stage
        const stage = stageContainerRef.current;
        if (stage) {
          const fit = Math.min(
            (stage.clientWidth - 64) / w,
            (stage.clientHeight - 64) / h,
            1
          );
          setZoom(Math.max(0.25, Number(fit.toFixed(2))));
        } else {
          setZoom(0.8);
        }

        const bData = base.getContext('2d')!.getImageData(0, 0, w, h);
        const pData = paint.getContext('2d')!.getImageData(0, 0, w, h);
        const mData = mask.getContext('2d')!.getImageData(0, 0, w, h);
        setHistory([
          {
            width: w,
            height: h,
            base: bData,
            paint: pData,
            mask: mData,
            adj: { ...DEFAULT_PRO_ADJUSTMENTS },
          },
        ]);
        setHistoryIdx(0);
        setLoadingImage(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingImage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, photo]);

  // Trigger stage composite on visual parameter changes
  useEffect(() => {
    if (!isOpen || loadingImage) return;
    const raf = requestAnimationFrame(() => {
      void renderStage();
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, loadingImage, canvasSize, renderStage]);

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const snap = history[historyIdx - 1];
    restoreSnapshot(snap);
    setHistoryIdx(historyIdx - 1);
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const snap = history[historyIdx + 1];
    restoreSnapshot(snap);
    setHistoryIdx(historyIdx + 1);
  };

  const restoreSnapshot = (snap: PhotoHistorySnapshot) => {
    const ensureSize = (c: HTMLCanvasElement | null, data: ImageData) => {
      if (!c) return;
      c.width = snap.width;
      c.height = snap.height;
      c.getContext('2d')?.putImageData(data, 0, 0);
    };
    ensureSize(baseCanvasRef.current, snap.base);
    ensureSize(paintCanvasRef.current, snap.paint);
    ensureSize(maskCanvasRef.current, snap.mask);
    setCanvasSize({ width: snap.width, height: snap.height });
    setResizeInput({ width: snap.width, height: snap.height });
    setAdj({ ...snap.adj });
    selMaskRef.current = null;
    setHasSelection(false);
    void renderStage();
  };

  const handleResetAll = () => {
    const orig = originalCanvasRef.current;
    if (!orig) return;
    const w = orig.width;
    const h = orig.height;
    if (baseCanvasRef.current) {
      baseCanvasRef.current.width = w;
      baseCanvasRef.current.height = h;
      baseCanvasRef.current.getContext('2d')?.drawImage(orig, 0, 0);
    }
    if (paintCanvasRef.current) {
      paintCanvasRef.current.width = w;
      paintCanvasRef.current.height = h;
      paintCanvasRef.current.getContext('2d')?.clearRect(0, 0, w, h);
    }
    if (maskCanvasRef.current) {
      maskCanvasRef.current.width = w;
      maskCanvasRef.current.height = h;
      const mctx = maskCanvasRef.current.getContext('2d');
      if (mctx) {
        mctx.fillStyle = '#FFFFFF';
        mctx.fillRect(0, 0, w, h);
      }
    }
    selMaskRef.current = null;
    setHasSelection(false);
    const freshAdj = { ...DEFAULT_PRO_ADJUSTMENTS };
    setAdj(freshAdj);
    setPerspective({ hSkew: 0, vSkew: 0, keystoneV: 0, keystoneH: 0 });
    setDropShadowBlur(0);
    setOuterGlowBlur(0);
    setGradOverlayOpacity(0);
    setBlendMode('source-over');
    setBgReplaceMode('transparent');
    setCanvasSize({ width: w, height: h });
    setResizeInput({ width: w, height: h });
    pushHistory(freshAdj);
    setStatusNote('Reset photo to original pixels');
    void renderStage();
  };

  const clientToImagePoint = (clientX: number, clientY: number) => {
    const disp = displayCanvasRef.current;
    if (!disp) return { x: 0, y: 0 };
    const rect = disp.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * disp.width;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * disp.height;
    return { x, y };
  };

  const drawBrushDab = (
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    erase = false
  ) => {
    ctx.save();
    ctx.globalAlpha = brushOpacity / 100;
    if (erase) ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    if (brushHardness < 85) {
      ctx.shadowColor = color;
      ctx.shadowBlur = Math.round(((100 - brushHardness) / 100) * brushSize * 0.45);
    }
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const disp = displayCanvasRef.current;
    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!disp || !base || !paint || !mask) return;
    const pt = clientToImagePoint(e.clientX, e.clientY);

    if (activeTool === 'eyedropper') {
      const ctx = disp.getContext('2d');
      if (ctx) {
        const px = Math.max(0, Math.min(disp.width - 1, Math.round(pt.x)));
        const py = Math.max(0, Math.min(disp.height - 1, Math.round(pt.y)));
        const p = ctx.getImageData(px, py, 1, 1).data;
        const hex = `#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        setBrushColor(hex);
        setChromaHex(hex);
        setStatusNote(`Sampled pixel color: ${hex.toUpperCase()}`);
      }
      return;
    }

    if (activeTool === 'wand') {
      const bctx = base.getContext('2d');
      if (bctx) {
        const img = bctx.getImageData(0, 0, base.width, base.height);
        selMaskRef.current = magicWandSelectMask(img, pt.x, pt.y, wandTolerance, wandContiguous);
        setHasSelection(true);
        setStatusNote('Magic Wand selection active — delete or invert in Selection actions');
        void renderStage();
      }
      return;
    }

    if (activeTool === 'clone' && (e.altKey || pickingCloneSource || !cloneSource)) {
      setCloneSource({ x: Math.round(pt.x), y: Math.round(pt.y) });
      setPickingCloneSource(false);
      setStatusNote(`Clone source set at (${Math.round(pt.x)}, ${Math.round(pt.y)}). Paint to clone.`);
      return;
    }

    if (activeTool === 'move' || e.button === 1) {
      dragStateRef.current = {
        active: true,
        mode: 'pan',
        startImgPt: pt,
        lastImgPt: pt,
        startClient: { x: e.clientX, y: e.clientY },
        startPan: { ...panOffset },
        startCrop: { ...cropRect },
        penPoints: [],
        lassoPoints: [],
      };
      return;
    }

    if (activeTool === 'heal') {
      const bctx = base.getContext('2d');
      if (bctx) applyHealingBrushAt(bctx, base.width, base.height, pt.x, pt.y, brushSize * 0.65, 0.85);
    } else if (activeTool === 'dodge' || activeTool === 'burn') {
      const bctx = base.getContext('2d');
      if (bctx) {
        applyDodgeBurnAt(
          bctx,
          base.width,
          base.height,
          pt.x,
          pt.y,
          brushSize * 0.7,
          activeTool,
          Math.max(15, Math.round(brushOpacity * 0.45))
        );
      }
    } else if (activeTool === 'eraser') {
      const bctx = base.getContext('2d');
      const pctx = paint.getContext('2d');
      if (bctx) drawBrushDab(bctx, pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, '#000', true);
      if (pctx) drawBrushDab(pctx, pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, '#000', true);
    } else if (activeTool === 'brush') {
      const pctx = paint.getContext('2d');
      if (pctx) drawBrushDab(pctx, pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, brushColor);
    } else if (activeTool === 'mask') {
      const mctx = mask.getContext('2d');
      if (mctx) drawBrushDab(mctx, pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, maskPaintMode === 'hide' ? '#000000' : '#FFFFFF');
    }

    const cloneOffset =
      activeTool === 'clone' && cloneSource
        ? { dx: cloneSource.x - pt.x, dy: cloneSource.y - pt.y }
        : undefined;

    dragStateRef.current = {
      active: true,
      mode: activeTool === 'crop' ? 'pan' : activeTool,
      startImgPt: pt,
      lastImgPt: pt,
      startClient: { x: e.clientX, y: e.clientY },
      startPan: { ...panOffset },
      startCrop: { ...cropRect },
      penPoints: [pt],
      lassoPoints: [pt],
      marqueeEnd: pt,
      cloneOffset,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    void renderStage();
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.active) return;

    if (drag.mode === 'pan') {
      setPanOffset({
        x: drag.startPan.x + (e.clientX - drag.startClient.x),
        y: drag.startPan.y + (e.clientY - drag.startClient.y),
      });
      return;
    }

    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!base || !paint || !mask) return;
    const pt = clientToImagePoint(e.clientX, e.clientY);

    if (drag.mode === 'brush') {
      const pctx = paint.getContext('2d');
      if (pctx) drawBrushDab(pctx, drag.lastImgPt.x, drag.lastImgPt.y, pt.x, pt.y, brushColor);
    } else if (drag.mode === 'pen') {
      drag.penPoints.push(pt);
      drag.lassoPoints.push(pt);
    } else if (drag.mode === 'eraser') {
      const bctx = base.getContext('2d');
      const pctx = paint.getContext('2d');
      if (bctx) drawBrushDab(bctx, drag.lastImgPt.x, drag.lastImgPt.y, pt.x, pt.y, '#000', true);
      if (pctx) drawBrushDab(pctx, drag.lastImgPt.x, drag.lastImgPt.y, pt.x, pt.y, '#000', true);
    } else if (drag.mode === 'mask') {
      const mctx = mask.getContext('2d');
      if (mctx) {
        drawBrushDab(
          mctx,
          drag.lastImgPt.x,
          drag.lastImgPt.y,
          pt.x,
          pt.y,
          maskPaintMode === 'hide' ? '#000000' : '#FFFFFF'
        );
      }
    } else if (drag.mode === 'heal') {
      const bctx = base.getContext('2d');
      if (bctx && Math.hypot(pt.x - drag.lastImgPt.x, pt.y - drag.lastImgPt.y) > 4) {
        applyHealingBrushAt(bctx, base.width, base.height, pt.x, pt.y, brushSize * 0.65, 0.72);
      }
    } else if (drag.mode === 'dodge' || drag.mode === 'burn') {
      const bctx = base.getContext('2d');
      if (bctx && Math.hypot(pt.x - drag.lastImgPt.x, pt.y - drag.lastImgPt.y) > 3) {
        applyDodgeBurnAt(
          bctx,
          base.width,
          base.height,
          pt.x,
          pt.y,
          brushSize * 0.7,
          drag.mode,
          Math.max(12, Math.round(brushOpacity * 0.35))
        );
      }
    } else if (drag.mode === 'clone' && drag.cloneOffset) {
      const pctx = paint.getContext('2d');
      if (pctx) {
        const sx = pt.x + drag.cloneOffset.dx;
        const sy = pt.y + drag.cloneOffset.dy;
        const r = Math.max(4, brushSize * 0.5);
        pctx.save();
        pctx.globalAlpha = brushOpacity / 100;
        pctx.beginPath();
        pctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        pctx.clip();
        pctx.drawImage(base, sx - r, sy - r, r * 2, r * 2, pt.x - r, pt.y - r, r * 2, r * 2);
        pctx.restore();
      }
    } else if (drag.mode === 'marquee') {
      drag.marqueeEnd = pt;
    } else if (drag.mode === 'lasso') {
      drag.lassoPoints.push(pt);
    }

    drag.lastImgPt = pt;
    void renderStage();
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.active) return;
    drag.active = false;
    dragStateRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    if (!base || !paint) return;

    if (drag.mode === 'pen' && drag.penPoints.length > 1) {
      const pctx = paint.getContext('2d');
      if (pctx) {
        pctx.save();
        pctx.strokeStyle = brushColor;
        pctx.globalAlpha = brushOpacity / 100;
        pctx.lineWidth = Math.max(2, Math.round(brushSize * 0.45));
        pctx.lineCap = 'round';
        pctx.lineJoin = 'round';
        pctx.beginPath();
        pctx.moveTo(drag.penPoints[0].x, drag.penPoints[0].y);
        for (let i = 1; i < drag.penPoints.length - 1; i++) {
          const xc = (drag.penPoints[i].x + drag.penPoints[i + 1].x) / 2;
          const yc = (drag.penPoints[i].y + drag.penPoints[i + 1].y) / 2;
          pctx.quadraticCurveTo(drag.penPoints[i].x, drag.penPoints[i].y, xc, yc);
        }
        const last = drag.penPoints[drag.penPoints.length - 1];
        pctx.lineTo(last.x, last.y);
        pctx.stroke();
        pctx.restore();
      }
      pushHistory();
      void renderStage();
      return;
    }

    if (drag.mode === 'marquee' && drag.marqueeEnd) {
      const x0 = Math.max(0, Math.floor(Math.min(drag.startImgPt.x, drag.marqueeEnd.x)));
      const y0 = Math.max(0, Math.floor(Math.min(drag.startImgPt.y, drag.marqueeEnd.y)));
      const x1 = Math.min(base.width - 1, Math.ceil(Math.max(drag.startImgPt.x, drag.marqueeEnd.x)));
      const y1 = Math.min(base.height - 1, Math.ceil(Math.max(drag.startImgPt.y, drag.marqueeEnd.y)));
      if (x1 > x0 + 2 && y1 > y0 + 2) {
        const mask = new Uint8Array(base.width * base.height);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            mask[y * base.width + x] = 255;
          }
        }
        selMaskRef.current = mask;
        setHasSelection(true);
        setStatusNote('Marquee selection ready — delete selected area or clear');
      }
      void renderStage();
      return;
    }

    if (drag.mode === 'lasso' && drag.lassoPoints.length > 3) {
      const tmp = document.createElement('canvas');
      tmp.width = base.width;
      tmp.height = base.height;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.fillStyle = '#FFFFFF';
        tctx.beginPath();
        drag.lassoPoints.forEach((pt, idx) => {
          if (idx === 0) tctx.moveTo(pt.x, pt.y);
          else tctx.lineTo(pt.x, pt.y);
        });
        tctx.closePath();
        tctx.fill();
        const data = tctx.getImageData(0, 0, base.width, base.height).data;
        const mask = new Uint8Array(base.width * base.height);
        for (let i = 0; i < mask.length; i++) {
          if (data[i * 4 + 3] > 128) mask[i] = 255;
        }
        selMaskRef.current = mask;
        setHasSelection(true);
        setStatusNote('Lasso selection created');
      }
      void renderStage();
      return;
    }

    if (drag.mode !== 'pan') {
      pushHistory();
      void renderStage();
    }
  };

  // Selection actions
  const deleteSelectionPixels = () => {
    const sel = selMaskRef.current;
    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    if (!sel || !base || !paint) return;
    [base, paint].forEach((c) => {
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const d = img.data;
      for (let i = 0; i < sel.length; i++) {
        if (sel[i] > 0) d[i * 4 + 3] = 0;
      }
      ctx.putImageData(img, 0, 0);
    });
    selMaskRef.current = null;
    setHasSelection(false);
    pushHistory();
    setStatusNote('Removed selected region to transparent PNG');
    void renderStage();
  };

  const invertSelection = () => {
    const sel = selMaskRef.current;
    if (!sel) return;
    for (let i = 0; i < sel.length; i++) sel[i] = sel[i] > 0 ? 0 : 255;
    void renderStage();
  };

  const clearSelection = () => {
    selMaskRef.current = null;
    setHasSelection(false);
    void renderStage();
  };

  // Mask actions
  const invertLayerMask = () => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const ctx = mask.getContext('2d');
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, mask.width, mask.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    ctx.putImageData(img, 0, 0);
    pushHistory();
    void renderStage();
  };

  const applyMaskPermanently = () => {
    const base = baseCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!base || !mask) return;
    const bctx = base.getContext('2d');
    const mctx = mask.getContext('2d');
    if (!bctx || !mctx) return;
    const bImg = bctx.getImageData(0, 0, base.width, base.height);
    const mData = mctx.getImageData(0, 0, mask.width, mask.height).data;
    for (let i = 0; i < mData.length; i += 4) {
      bImg.data[i + 3] = Math.round((bImg.data[i + 3] * mData[i]) / 255);
    }
    bctx.putImageData(bImg, 0, 0);
    mctx.fillStyle = '#FFFFFF';
    mctx.fillRect(0, 0, mask.width, mask.height);
    pushHistory();
    setStatusNote('Baked layer mask into image alpha channel');
    void renderStage();
  };

  // Transform: Crop / Rotate / Flip / Resize / Bake Perspective
  const applyCrop = () => {
    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!base || !paint || !mask) return;
    const sx = Math.max(0, Math.round(cropRect.x * base.width));
    const sy = Math.max(0, Math.round(cropRect.y * base.height));
    const sw = Math.max(16, Math.round(cropRect.w * base.width));
    const sh = Math.max(16, Math.round(cropRect.h * base.height));

    [base, paint, mask].forEach((c) => {
      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      tmp.getContext('2d')?.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      c.width = sw;
      c.height = sh;
      c.getContext('2d')?.drawImage(tmp, 0, 0);
    });
    setCanvasSize({ width: sw, height: sh });
    setResizeInput({ width: sw, height: sh });
    setCropRect({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
    setActiveTool('move');
    pushHistory();
    setStatusNote(`Cropped image to ${sw} × ${sh} px`);
    void renderStage();
  };

  const rotateOrFlipAll = (kind: 'cw90' | 'flipH' | 'flipV') => {
    const base = baseCanvasRef.current;
    const paint = paintCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!base || !paint || !mask) return;
    const ow = base.width;
    const oh = base.height;
    const nw = kind === 'cw90' ? oh : ow;
    const nh = kind === 'cw90' ? ow : oh;

    [base, paint, mask].forEach((c) => {
      const tmp = document.createElement('canvas');
      tmp.width = nw;
      tmp.height = nh;
      const tctx = tmp.getContext('2d');
      if (!tctx) return;
      tctx.save();
      tctx.translate(nw / 2, nh / 2);
      if (kind === 'cw90') tctx.rotate(Math.PI / 2);
      if (kind === 'flipH') tctx.scale(-1, 1);
      if (kind === 'flipV') tctx.scale(1, -1);
      tctx.drawImage(c, -ow / 2, -oh / 2);
      tctx.restore();
      c.width = nw;
      c.height = nh;
      c.getContext('2d')?.drawImage(tmp, 0, 0);
    });
    setCanvasSize({ width: nw, height: nh });
    setResizeInput({ width: nw, height: nh });
    pushHistory();
    void renderStage();
  };

  const applyCustomResize = () => {
    const nw = Math.max(32, Math.min(2800, Math.round(resizeInput.width)));
    const nh = Math.max(32, Math.min(2800, Math.round(resizeInput.height)));
    [baseCanvasRef.current, paintCanvasRef.current, maskCanvasRef.current].forEach((c) => {
      if (!c) return;
      const tmp = document.createElement('canvas');
      tmp.width = nw;
      tmp.height = nh;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.imageSmoothingEnabled = true;
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(c, 0, 0, nw, nh);
      }
      c.width = nw;
      c.height = nh;
      c.getContext('2d')?.drawImage(tmp, 0, 0);
    });
    setCanvasSize({ width: nw, height: nh });
    pushHistory();
    setStatusNote(`Resized image to ${nw} × ${nh} px`);
    void renderStage();
  };

  const bakePerspectiveToBase = () => {
    const base = baseCanvasRef.current;
    if (!base) return;
    const warped = applyPerspectiveWarp(
      base,
      perspective.hSkew,
      perspective.vSkew,
      perspective.keystoneV,
      perspective.keystoneH
    );
    base.getContext('2d')?.clearRect(0, 0, base.width, base.height);
    base.getContext('2d')?.drawImage(warped, 0, 0);
    setPerspective({ hSkew: 0, vSkew: 0, keystoneV: 0, keystoneH: 0 });
    pushHistory();
    setStatusNote('Perspective correction baked into layer');
    void renderStage();
  };

  // Background removal & AI actions
  const runLocalBgRemove = () => {
    const base = baseCanvasRef.current;
    if (!base) return;
    const ctx = base.getContext('2d');
    if (!ctx) return;
    removeBackgroundLocal(ctx, base.width, base.height, bgRemoveMode, bgTolerance, chromaHex);
    pushHistory();
    setStatusNote(`Applied local ${bgRemoveMode} background cutout`);
    void renderStage();
  };

  const canvasToDownscaledJpeg = (c: HTMLCanvasElement, maxDim = 900) => {
    const scale = Math.min(1, maxDim / Math.max(c.width, c.height));
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(c.width * scale));
    tmp.height = Math.max(1, Math.round(c.height * scale));
    tmp.getContext('2d')?.drawImage(c, 0, 0, tmp.width, tmp.height);
    return tmp.toDataURL('image/jpeg', 0.85);
  };

  const runAiRemoveBg = async () => {
    const base = baseCanvasRef.current;
    if (!base) return;
    setBusyMsg('AI isolating subject...');
    try {
      const dataUrl = canvasToDownscaledJpeg(base);
      const res = await postAiJson<{
        subjectLabel: string;
        featherPx: number;
        contour: { x: number; y: number }[];
      }>('/api/ai-photo', {
        action: 'remove-bg',
        imageBase64: dataUrl,
        mimeType: 'image/jpeg',
      });
      const ctx = base.getContext('2d');
      if (ctx && Array.isArray(res.contour) && res.contour.length >= 3) {
        applyPolygonMask(ctx, base.width, base.height, res.contour, res.featherPx || 3);
        pushHistory();
        setStatusNote(`AI removed background around "${res.subjectLabel}"`);
        void renderStage();
      } else {
        throw new Error('Fallback to edge contrast');
      }
    } catch {
      const ctx = base.getContext('2d');
      if (ctx) {
        removeBackgroundLocal(ctx, base.width, base.height, 'subject-contrast', bgTolerance, chromaHex);
        pushHistory();
        setStatusNote('Applied offline subject-contrast cutout');
        void renderStage();
      }
    } finally {
      setBusyMsg(null);
    }
  };

  const runAiEnhance = async (facePreserving = false) => {
    const base = baseCanvasRef.current;
    if (!base) return;
    setBusyMsg(facePreserving ? 'AI restoring & enhancing portrait...' : 'AI calibrating tones...');
    try {
      const dataUrl = canvasToDownscaledJpeg(base);
      const res = await postAiJson<Partial<ProPhotoAdjustments> & { summary?: string }>('/api/ai-photo', {
        action: facePreserving ? 'face-restore' : 'enhance',
        imageBase64: dataUrl,
        mimeType: 'image/jpeg',
      });
      const nextAdj: ProPhotoAdjustments = {
        ...adj,
        autoTone: res.autoTone ?? true,
        brightness: res.brightness ?? adj.brightness,
        contrast: res.contrast ?? adj.contrast,
        saturation: res.saturation ?? adj.saturation,
        vibrance: res.vibrance ?? adj.vibrance,
        highlights: res.highlights ?? adj.highlights,
        shadows: res.shadows ?? adj.shadows,
        clarity: res.clarity ?? adj.clarity,
        warmth: res.warmth ?? adj.warmth,
        sharpness: res.sharpness ?? adj.sharpness,
        denoise: res.denoise ?? adj.denoise,
        vignette: res.vignette ?? adj.vignette,
        skinRetouch: facePreserving ? Math.max(adj.skinRetouch, Number(res.skinRetouch ?? 42)) : adj.skinRetouch,
        photoRestore: facePreserving ? Math.max(adj.photoRestore, Number(res.photoRestore ?? 28)) : adj.photoRestore,
      };
      setAdj(nextAdj);
      pushHistory(nextAdj);
      setStatusNote(res.summary || (facePreserving ? 'Portrait restored' : 'AI Enhanced'));
    } catch {
      const nextAdj: ProPhotoAdjustments = {
        ...adj,
        autoTone: true,
        contrast: 112,
        vibrance: 18,
        clarity: facePreserving ? 14 : 24,
        sharpness: facePreserving ? 14 : 20,
        denoise: facePreserving ? 24 : 10,
        skinRetouch: facePreserving ? 44 : adj.skinRetouch,
        photoRestore: facePreserving ? 30 : adj.photoRestore,
      };
      setAdj(nextAdj);
      pushHistory(nextAdj);
      setStatusNote('Applied offline calibrated enhancement');
    } finally {
      setBusyMsg(null);
    }
  };

  const runAiPromptOrObjectEdit = async (isObjectReplace: boolean) => {
    const base = baseCanvasRef.current;
    if (!base || !aiPrompt.trim()) return;
    setBusyMsg(isObjectReplace ? 'AI removing/replacing target...' : 'AI applying edit prompt...');
    try {
      const dataUrl = canvasToDownscaledJpeg(base);
      const res = await postAiJson<{
        summary?: string;
        removeBackground?: boolean;
        featherPx?: number;
        contour?: { x: number; y: number }[];
        patchBoxes?: { x: number; y: number; w: number; h: number }[];
        replacementSvg?: string;
        autoTone?: boolean;
        brightness?: number;
        contrast?: number;
        saturation?: number;
        vibrance?: number;
        highlights?: number;
        shadows?: number;
        clarity?: number;
        warmth?: number;
        sharpness?: number;
        denoise?: number;
        vignette?: number;
        sepia?: number;
        grayscale?: number;
        tintHex?: string;
        tintOpacity?: number;
      }>('/api/ai-photo', {
        action: isObjectReplace ? 'object-replace' : 'prompt-edit',
        imageBase64: dataUrl,
        mimeType: 'image/jpeg',
        prompt: aiPrompt.trim(),
      });

      const bctx = base.getContext('2d');
      if (bctx && isObjectReplace && Array.isArray(res.patchBoxes) && res.patchBoxes.length > 0) {
        for (const box of res.patchBoxes) {
          const cx = Math.max(0.05, Math.min(0.95, box.x + box.w / 2)) * base.width;
          const cy = Math.max(0.05, Math.min(0.95, box.y + box.h / 2)) * base.height;
          const rad = Math.max(14, Math.max(box.w * base.width, box.h * base.height) * 0.55);
          applyHealingBrushAt(bctx, base.width, base.height, cx, cy, rad, 0.92);
        }
        pushHistory();
      } else if (bctx && res.removeBackground && Array.isArray(res.contour) && res.contour.length >= 3) {
        applyPolygonMask(bctx, base.width, base.height, res.contour, res.featherPx || 3);
        pushHistory();
      } else if (!isObjectReplace) {
        const nextAdj: ProPhotoAdjustments = {
          ...adj,
          autoTone: res.autoTone ?? adj.autoTone,
          brightness: res.brightness ?? adj.brightness,
          contrast: res.contrast ?? adj.contrast,
          saturation: res.saturation ?? adj.saturation,
          vibrance: res.vibrance ?? adj.vibrance,
          highlights: res.highlights ?? adj.highlights,
          shadows: res.shadows ?? adj.shadows,
          clarity: res.clarity ?? adj.clarity,
          warmth: res.warmth ?? adj.warmth,
          sharpness: res.sharpness ?? adj.sharpness,
          denoise: res.denoise ?? adj.denoise,
          vignette: res.vignette ?? adj.vignette,
          sepia: res.sepia ?? adj.sepia,
          grayscale: res.grayscale ?? adj.grayscale,
          tintHex: res.tintHex || adj.tintHex,
          tintOpacity: res.tintOpacity ?? adj.tintOpacity,
        };
        setAdj(nextAdj);
        pushHistory(nextAdj);
      }
      setStatusNote(res.summary || 'AI Edit Applied');
      void renderStage();
    } catch {
      // Offline fallback: heal active selection if present or boost auto tone
      const bctx = base.getContext('2d');
      if (bctx && isObjectReplace) {
        applyHealingBrushAt(bctx, base.width, base.height, base.width * 0.5, base.height * 0.5, brushSize * 1.4, 0.9);
        pushHistory();
        setStatusNote('Offline heal patch applied at center (use Healing Brush directly anywhere)');
      } else {
        setAdj((prev) => ({ ...prev, autoTone: true, contrast: 112, vibrance: 18 }));
        setStatusNote('Applied offline tone boost');
      }
      void renderStage();
    } finally {
      setBusyMsg(null);
    }
  };

  // Interactive SVG Curve click/add/reset
  const handleCurveClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(12, Math.min(243, Math.round(((e.clientX - rect.left) / rect.width) * 255)));
    const ny = Math.max(0, Math.min(255, Math.round((1 - (e.clientY - rect.top) / rect.height) * 255)));
    setAdj((prev) => {
      const filtered = prev.curveRgb.filter((pt) => Math.abs(pt.x - nx) > 18);
      return {
        ...prev,
        curveRgb: [...filtered, { x: nx, y: ny }].sort((a, b) => a.x - b.x),
      };
    });
  };

  // Final export & save back into studio
  const finalizeAndSave = async (replaceOriginal: boolean) => {
    const disp = displayCanvasRef.current;
    if (!disp || !photo) return;
    // Temporarily render without compare line or selection tint
    const prevSplit = compareSplit;
    const prevSel = selMaskRef.current;
    setCompareSplit(null);
    selMaskRef.current = null;
    await renderStage();
    const outCanvas = document.createElement('canvas');
    outCanvas.width = disp.width;
    outCanvas.height = disp.height;
    outCanvas.getContext('2d')?.drawImage(disp, 0, 0);
    setCompareSplit(prevSplit);
    selMaskRef.current = prevSel;

    const newAsset = await createEditedPhotoAsset(photo, outCanvas, 'pro_edit');
    onSaveEditedPhoto(newAsset, replaceOriginal ? photo.id : undefined);
    onClose();
  };

  const downloadPngDirect = async () => {
    const disp = displayCanvasRef.current;
    if (!disp || !photo) return;
    disp.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${photo.name.replace(/\.[^.]+$/, '')}_edited.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  const curveSvgPath = useMemo(() => {
    const pts = [...adj.curveRgb].sort((a, b) => a.x - b.x);
    return pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${((p.x / 255) * 180).toFixed(1)} ${(140 - (p.y / 255) * 140).toFixed(1)}`)
      .join(' ');
  }, [adj.curveRgb]);

  if (!isOpen) return null;

  const toolItems: { id: PhotoToolId; label: string; icon: React.ReactNode }[] = [
    { id: 'move', label: 'Pan View', icon: <Hand className="w-4 h-4" /> },
    { id: 'crop', label: 'Crop / Straighten', icon: <Crop className="w-4 h-4" /> },
    { id: 'brush', label: 'Paint Brush', icon: <Brush className="w-4 h-4" /> },
    { id: 'pen', label: 'Pen Vector Ink', icon: <PenTool className="w-4 h-4" /> },
    { id: 'eraser', label: 'Alpha Eraser', icon: <Eraser className="w-4 h-4" /> },
    { id: 'heal', label: 'Healing Brush', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'clone', label: 'Clone Stamp', icon: <Stamp className="w-4 h-4" /> },
    { id: 'dodge', label: 'Dodge (Lighten)', icon: <SunMedium className="w-4 h-4" /> },
    { id: 'burn', label: 'Burn (Darken)', icon: <Blend className="w-4 h-4" /> },
    { id: 'wand', label: 'Magic Wand', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'marquee', label: 'Rect Marquee', icon: <SquareDashed className="w-4 h-4" /> },
    { id: 'lasso', label: 'Free Lasso', icon: <Lasso className="w-4 h-4" /> },
    { id: 'mask', label: 'Layer Mask Brush', icon: <Layers className="w-4 h-4" /> },
    { id: 'eyedropper', label: 'Eyedropper', icon: <Pipette className="w-4 h-4" /> },
  ];

  const maxHist = Math.max(1, ...histogram.l);

  return (
    <motion.div
      {...m3DialogOverlay}
      className="fixed inset-0 z-[90] flex flex-col bg-slate-950 text-slate-100 select-none"
    >
      {/* Top Studio Header */}
      <header className="h-12 px-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white shrink-0">
            <Sliders className="w-4 h-4 text-blue-400" />
            Photo Editing Studio
          </span>
          {photos.length > 0 && onSelectPhotoToEdit && (
            <select
              value={photo?.id || ''}
              onChange={(e) => onSelectPhotoToEdit(e.target.value)}
              className="h-7 max-w-[170px] px-2.5 text-[11px] rounded-full bg-slate-800 border border-slate-700 text-slate-200 truncate"
            >
              {photos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <span className="hidden md:inline text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
            {canvasSize.width} × {canvasSize.height} px
          </span>
        </div>

        {/* Center Undo/Redo/Zoom/Compare */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIdx <= 0}
            title={tr.undo}
            className="m3-morph-btn h-7 px-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs flex items-center gap-1 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIdx >= history.length - 1}
            title={tr.redo}
            className="m3-morph-btn h-7 px-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs flex items-center gap-1 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <div className="h-4 w-px bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.15).toFixed(2))))}
            className="m3-morph-btn h-7 w-7 bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPanOffset({ x: 0, y: 0 });
            }}
            className="m3-morph-btn h-7 px-2.5 bg-slate-800 hover:bg-slate-700 text-[11px] font-mono cursor-pointer tabular-nums"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.15).toFixed(2))))}
            className="m3-morph-btn h-7 w-7 bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCompareSplit((s) => (s === null ? 50 : null))}
            title="Compare Original vs Edited"
            className={`m3-morph-btn h-7 px-2.5 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              compareSplit !== null ? 'bg-blue-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Split Before/After</span>
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="m3-morph-btn h-7 px-2.5 bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">{tr.resetLabel}</span>
          </button>
        </div>

        {/* Save / Export / Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void downloadPngDirect()}
            className="m3-morph-btn h-8 px-3 bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">PNG</span>
          </button>
          <button
            type="button"
            disabled={!photo}
            onClick={() => void finalizeAndSave(false)}
            className="m3-morph-btn h-8 px-3 bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-40"
          >
            Save Copy
          </button>
          <button
            type="button"
            disabled={!photo}
            onClick={() => void finalizeAndSave(true)}
            className="m3-morph-btn h-8 px-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-40 shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            Apply &amp; Update
          </button>
          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn h-8 w-8 bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Photoshop Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Vertical Tool Palette */}
        <aside className="w-13 bg-slate-900 border-r border-slate-800 py-2 flex flex-col items-center gap-1 overflow-y-auto shrink-0">
          {toolItems.map((tool) => {
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                title={tool.label}
                className={`m3-morph-tile relative w-9.5 h-9.5 flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="photo-editor-tool-pill"
                    transition={M3_SPRING_FAST_SPATIAL}
                    className="absolute inset-0 rounded-2xl bg-blue-600 shadow"
                  />
                )}
                <span className="relative z-10">{tool.icon}</span>
              </button>
            );
          })}
        </aside>

        {/* Central Canvas Stage */}
        <main className="flex-1 min-w-0 flex flex-col bg-slate-950 relative overflow-hidden">
          {/* Sub-bar contextual to selected interactive tool */}
          <div className="h-10 px-3 bg-slate-900/90 border-b border-slate-800 flex items-center gap-3 overflow-x-auto shrink-0 text-[11px]">
            <span className="font-semibold text-blue-400 uppercase tracking-wider shrink-0">
              {toolItems.find((x) => x.id === activeTool)?.label}
            </span>

            {['brush', 'pen', 'eraser', 'heal', 'clone', 'dodge', 'burn', 'mask'].includes(activeTool) && (
              <>
                <label className="flex items-center gap-1.5 shrink-0">
                  <span className="text-slate-400">Size</span>
                  <input
                    type="range"
                    min={4}
                    max={120}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-20 accent-blue-500"
                  />
                  <span className="w-6 font-mono">{brushSize}</span>
                </label>
                <label className="flex items-center gap-1.5 shrink-0">
                  <span className="text-slate-400">Opacity</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={brushOpacity}
                    onChange={(e) => setBrushOpacity(Number(e.target.value))}
                    className="w-20 accent-blue-500"
                  />
                  <span className="w-7 font-mono">{brushOpacity}%</span>
                </label>
                {(activeTool === 'brush' || activeTool === 'pen') && (
                  <label className="flex items-center gap-1.5 shrink-0">
                    <span className="text-slate-400">Color</span>
                    <input
                      type="color"
                      value={brushColor}
                      onChange={(e) => setBrushColor(e.target.value)}
                      className="w-6 h-6 rounded border-0 cursor-pointer"
                    />
                  </label>
                )}
                {activeTool === 'mask' && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMaskPaintMode('hide')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        maskPaintMode === 'hide' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Paint Hide (Black)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaskPaintMode('reveal')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        maskPaintMode === 'reveal' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Reveal (White)
                    </button>
                    <button
                      type="button"
                      onClick={invertLayerMask}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 cursor-pointer"
                    >
                      Invert Mask
                    </button>
                    <button
                      type="button"
                      onClick={applyMaskPermanently}
                      className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                    >
                      Bake Mask
                    </button>
                  </div>
                )}
                {activeTool === 'clone' && (
                  <button
                    type="button"
                    onClick={() => setPickingCloneSource(true)}
                    className={`px-2 py-0.5 rounded font-semibold cursor-pointer shrink-0 ${
                      pickingCloneSource ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {pickingCloneSource
                      ? 'Click image to set clone source...'
                      : cloneSource
                      ? `Source (${cloneSource.x},${cloneSource.y}) · Repick`
                      : 'Set Clone Source (or Alt+Click)'}
                  </button>
                )}
              </>
            )}

            {(activeTool === 'wand' || hasSelection) && (
              <div className="flex items-center gap-2 shrink-0">
                {activeTool === 'wand' && (
                  <>
                    <label className="flex items-center gap-1">
                      <span className="text-slate-400">Tolerance</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={wandTolerance}
                        onChange={(e) => setWandTolerance(Number(e.target.value))}
                        className="w-16 accent-blue-500"
                      />
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wandContiguous}
                        onChange={(e) => setWandContiguous(e.target.checked)}
                        className="accent-blue-500"
                      />
                      <span>Contiguous</span>
                    </label>
                  </>
                )}
                {hasSelection && (
                  <>
                    <button
                      type="button"
                      onClick={deleteSelectionPixels}
                      className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete to Transparent
                    </button>
                    <button
                      type="button"
                      onClick={invertSelection}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 cursor-pointer"
                    >
                      Invert Sel
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            )}

            {activeTool === 'crop' && (
              <div className="flex items-center gap-1.5 shrink-0">
                {[
                  { label: 'Free', ratio: null },
                  { label: '1:1', ratio: 1 },
                  { label: '4:3', ratio: 4 / 3 },
                  { label: '3:4', ratio: 3 / 4 },
                  { label: '16:9', ratio: 16 / 9 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setCropAspect(opt.ratio);
                      if (opt.ratio) {
                        const targetW = 0.8;
                        const imgRatio = canvasSize.width / Math.max(1, canvasSize.height);
                        const h = Math.min(0.9, (targetW * imgRatio) / opt.ratio);
                        setCropRect({ x: 0.1, y: (1 - h) / 2, w: targetW, h });
                      }
                    }}
                    className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                      cropAspect === opt.ratio ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={applyCrop}
                  className="px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Apply Crop
                </button>
              </div>
            )}

            {compareSplit !== null && (
              <label className="flex items-center gap-2 ml-auto shrink-0">
                <span className="text-slate-300">Split Position</span>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={compareSplit}
                  onChange={(e) => setCompareSplit(Number(e.target.value))}
                  className="w-24 accent-blue-500"
                />
              </label>
            )}
          </div>

          {/* Interactive Stage Viewport */}
          <div
            ref={stageContainerRef}
            className="flex-1 min-h-0 flex items-center justify-center overflow-hidden relative"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.16) 1px, transparent 0)',
              backgroundSize: '20px 20px',
            }}
          >
            {loadingImage || !photo ? (
              <div className="text-sm text-slate-400 flex items-center gap-2">
                {loadingImage ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
                    Loading raster layers...
                  </>
                ) : (
                  'Select a photo to edit inside Photo Editing Studio'
                )}
              </div>
            ) : (
              <div
                className="relative shadow-2xl border border-slate-700/80"
                style={{
                  transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
                  width: Math.max(40, Math.round(canvasSize.width * zoom)),
                  height: Math.max(40, Math.round(canvasSize.height * zoom)),
                  backgroundImage:
                    'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                  backgroundColor: '#0f172a',
                }}
              >
                <canvas
                  ref={displayCanvasRef}
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={handleStagePointerUp}
                  className={`w-full h-full block ${
                    activeTool === 'move'
                      ? 'cursor-grab active:cursor-grabbing'
                      : activeTool === 'eyedropper'
                      ? 'cursor-crosshair'
                      : 'cursor-crosshair'
                  }`}
                />

                {/* Interactive Crop Overlay Box */}
                {activeTool === 'crop' && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div
                      className="absolute border-2 border-blue-400 bg-blue-500/10 pointer-events-auto cursor-move"
                      style={{
                        left: `${cropRect.x * 100}%`,
                        top: `${cropRect.y * 100}%`,
                        width: `${cropRect.w * 100}%`,
                        height: `${cropRect.h * 100}%`,
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const startX = e.clientX;
                        const startY = e.clientY;
                        const orig = { ...cropRect };
                        const stageW = canvasSize.width * zoom;
                        const stageH = canvasSize.height * zoom;
                        const onMove = (ev: PointerEvent) => {
                          const dx = (ev.clientX - startX) / stageW;
                          const dy = (ev.clientY - startY) / stageH;
                          setCropRect({
                            ...orig,
                            x: Math.max(0, Math.min(1 - orig.w, orig.x + dx)),
                            y: Math.max(0, Math.min(1 - orig.h, orig.y + dy)),
                          });
                        };
                        const onUp = () => {
                          window.removeEventListener('pointermove', onMove);
                          window.removeEventListener('pointerup', onUp);
                        };
                        window.addEventListener('pointermove', onMove);
                        window.addEventListener('pointerup', onUp);
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Resize crop"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const startX = e.clientX;
                          const startY = e.clientY;
                          const orig = { ...cropRect };
                          const stageW = canvasSize.width * zoom;
                          const stageH = canvasSize.height * zoom;
                          const onMove = (ev: PointerEvent) => {
                            const dx = (ev.clientX - startX) / stageW;
                            const dy = (ev.clientY - startY) / stageH;
                            const nw = Math.max(0.1, Math.min(1 - orig.x, orig.w + dx));
                            const nh = cropAspect
                              ? Math.min(
                                  1 - orig.y,
                                  (nw * (canvasSize.width / Math.max(1, canvasSize.height))) / cropAspect
                                )
                              : Math.max(0.1, Math.min(1 - orig.y, orig.h + dy));
                            setCropRect({ ...orig, w: nw, h: nh });
                          };
                          const onUp = () => {
                            window.removeEventListener('pointermove', onMove);
                            window.removeEventListener('pointerup', onUp);
                          };
                          window.addEventListener('pointermove', onMove);
                          window.addEventListener('pointerup', onUp);
                        }}
                        className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-500 border border-white rounded-sm cursor-nwse-resize"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {(busyMsg || statusNote) && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-slate-900/95 border border-slate-700 text-xs text-slate-100 flex items-center gap-2 shadow-lg">
                {busyMsg && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />}
                <span>{busyMsg || statusNote}</span>
              </div>
            )}
          </div>
        </main>

        {/* Right Photoshop Adjustment & Properties Inspector */}
        <aside className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col shrink-0">
          <div className="grid grid-cols-4 border-b border-slate-800 shrink-0">
            {(
              [
                { id: 'adjust', label: 'Adjust' },
                { id: 'color', label: 'Curves' },
                { id: 'retouch', label: 'Warp' },
                { id: 'fx-ai', label: 'BG & AI' },
              ] as const
            ).map((tab) => {
              const active = rightTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRightTab(tab.id)}
                  className={`relative py-2.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-blue-400 bg-slate-800/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="photo-editor-tab-bar"
                      transition={M3_SPRING_FAST_SPATIAL}
                      className="absolute bottom-0 inset-x-2 h-[3px] rounded-full bg-blue-500"
                    />
                  )}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
            {/* TAB 1: LIGHT, TONE & SHARP/BLUR */}
            {rightTab === 'adjust' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdj((p) => ({ ...p, autoTone: !p.autoTone }))}
                    className={`py-1.5 px-2 rounded font-semibold border text-[11px] cursor-pointer ${
                      adj.autoTone
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-blue-500'
                    }`}
                  >
                    Auto Tone Histogram
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdj({ ...DEFAULT_PRO_ADJUSTMENTS })}
                    className="py-1.5 px-2 rounded font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[11px] cursor-pointer"
                  >
                    Reset Tone Sliders
                  </button>
                </div>

                {/* Preset Looks */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    One-Click Filters
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { name: 'Clean', patch: { ...DEFAULT_PRO_ADJUSTMENTS } },
                      { name: 'Vivid', patch: { contrast: 116, vibrance: 34, clarity: 22, saturation: 115 } },
                      { name: 'Cinema', patch: { exposure: -6, contrast: 120, warmth: -12, vignette: 28, saturation: 90 } },
                      { name: 'Vintage', patch: { sepia: 32, contrast: 94, warmth: 16, vignette: 24 } },
                      { name: 'Noir B&W', patch: { grayscale: 100, contrast: 132, clarity: 28 } },
                      { name: 'Golden', patch: { warmth: 24, exposure: 6, vibrance: 22, saturation: 110 } },
                    ].map((look) => (
                      <button
                        key={look.name}
                        type="button"
                        onClick={() => setAdj({ ...DEFAULT_PRO_ADJUSTMENTS, ...look.patch })}
                        className="py-1 px-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-semibold cursor-pointer"
                      >
                        {look.name}
                      </button>
                    ))}
                  </div>
                </div>

                {[
                  { key: 'exposure', label: 'Exposure', min: -100, max: 100 },
                  { key: 'brightness', label: 'Brightness', min: 50, max: 150 },
                  { key: 'contrast', label: 'Contrast', min: 50, max: 150 },
                  { key: 'highlights', label: 'Highlights', min: -50, max: 50 },
                  { key: 'shadows', label: 'Shadows', min: -50, max: 50 },
                  { key: 'saturation', label: 'Saturation', min: 0, max: 200 },
                  { key: 'vibrance', label: 'Vibrance', min: -50, max: 100 },
                  { key: 'warmth', label: 'Warmth / Temp', min: -50, max: 50 },
                  { key: 'clarity', label: 'Clarity', min: 0, max: 100 },
                  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100 },
                  { key: 'denoise', label: 'Noise Reduction', min: 0, max: 100 },
                  { key: 'blur', label: 'Gaussian Blur', min: 0, max: 25 },
                  { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
                ].map((sl) => {
                  const val = adj[sl.key as keyof ProPhotoAdjustments] as number;
                  return (
                    <label key={sl.key} className="block space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300">{sl.label}</span>
                        <span className="font-mono text-slate-400">{val}</span>
                      </div>
                      <input
                        type="range"
                        min={sl.min}
                        max={sl.max}
                        value={val}
                        onChange={(e) =>
                          setAdj((prev) => ({ ...prev, [sl.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-blue-500 h-1.5"
                      />
                    </label>
                  );
                })}
              </>
            )}

            {/* TAB 2: CURVES, LEVELS, HISTOGRAM & COLOR BALANCE */}
            {rightTab === 'color' && (
              <>
                {/* Live Histogram */}
                <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                    <span>RGB &amp; Luma Histogram</span>
                    <span>256 levels</span>
                  </div>
                  <svg viewBox="0 0 256 64" className="w-full h-16 bg-slate-900 rounded">
                    {histogram.l.map((v, i) => {
                      const h = (v / maxHist) * 60;
                      return (
                        <rect
                          key={i}
                          x={i * 4}
                          y={64 - h}
                          width={3.5}
                          height={h}
                          fill="rgba(148,163,184,0.55)"
                        />
                      );
                    })}
                  </svg>
                </div>

                {/* Interactive Tone Curve */}
                <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-300">Tone Curve (Click to add points)</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAdj((p) => ({
                          ...p,
                          curveRgb: [
                            { x: 0, y: 0 },
                            { x: 128, y: 128 },
                            { x: 255, y: 255 },
                          ],
                        }))
                      }
                      className="text-blue-400 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <svg
                    viewBox="0 0 180 140"
                    onClick={handleCurveClick}
                    className="w-full h-36 bg-slate-900 rounded border border-slate-800 cursor-crosshair"
                  >
                    <line x1="0" y1="140" x2="180" y2="0" stroke="#334155" strokeDasharray="3 3" />
                    <path d={curveSvgPath} fill="none" stroke="#3B82F6" strokeWidth="2.5" />
                    {adj.curveRgb.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={(pt.x / 255) * 180}
                        cy={140 - (pt.y / 255) * 140}
                        r={4}
                        fill="#FFFFFF"
                        stroke="#2563EB"
                        strokeWidth={2}
                      />
                    ))}
                  </svg>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setAdj((p) => ({
                          ...p,
                          curveRgb: [
                            { x: 0, y: 0 },
                            { x: 64, y: 48 },
                            { x: 192, y: 212 },
                            { x: 255, y: 255 },
                          ],
                        }))
                      }
                      className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold cursor-pointer"
                    >
                      S-Curve Contrast
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAdj((p) => ({
                          ...p,
                          curveRgb: [
                            { x: 0, y: 22 },
                            { x: 128, y: 138 },
                            { x: 255, y: 242 },
                          ],
                        }))
                      }
                      className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold cursor-pointer"
                    >
                      Matte Fade
                    </button>
                  </div>
                </div>

                {/* Levels */}
                <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Levels</span>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Black Point</span>
                      <span className="font-mono">{adj.levelsBlack}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={adj.levelsBlack}
                      onChange={(e) => setAdj((p) => ({ ...p, levelsBlack: Number(e.target.value) }))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Mid Gamma</span>
                      <span className="font-mono">{adj.levelsGamma.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.2}
                      step={0.05}
                      value={adj.levelsGamma}
                      onChange={(e) => setAdj((p) => ({ ...p, levelsGamma: Number(e.target.value) }))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>White Point</span>
                      <span className="font-mono">{adj.levelsWhite}</span>
                    </div>
                    <input
                      type="range"
                      min={155}
                      max={255}
                      value={adj.levelsWhite}
                      onChange={(e) => setAdj((p) => ({ ...p, levelsWhite: Number(e.target.value) }))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                </div>

                {/* Hue & Color Balance */}
                <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Hue Rotation</span>
                      <span className="font-mono">{adj.hueShift}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={adj.hueShift}
                      onChange={(e) => setAdj((p) => ({ ...p, hueShift: Number(e.target.value) }))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>

                  <span className="block text-[10px] font-bold uppercase text-slate-400 pt-1">
                    Color Balance
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['shadows', 'midtones', 'highlights'] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setActiveBalanceZone(z)}
                        className={`py-1 rounded text-[10px] font-semibold capitalize cursor-pointer ${
                          activeBalanceZone === z ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {z}
                      </button>
                    ))}
                  </div>
                  {(['Cyan / Red', 'Magenta / Green', 'Yellow / Blue'] as const).map((lbl, idx) => {
                    const key =
                      activeBalanceZone === 'shadows'
                        ? 'balanceShadows'
                        : activeBalanceZone === 'midtones'
                        ? 'balanceMidtones'
                        : 'balanceHighlights';
                    const arr = adj[key];
                    return (
                      <label key={lbl} className="block space-y-0.5">
                        <div className="flex justify-between text-[11px]">
                          <span>{lbl}</span>
                          <span className="font-mono">{arr[idx]}</span>
                        </div>
                        <input
                          type="range"
                          min={-50}
                          max={50}
                          value={arr[idx]}
                          onChange={(e) => {
                            const next: [number, number, number] = [...arr] as [number, number, number];
                            next[idx] = Number(e.target.value);
                            setAdj((p) => ({ ...p, [key]: next }));
                          }}
                          className="w-full accent-blue-500 h-1.5"
                        />
                      </label>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB 3: RETOUCHING, PERSPECTIVE, RESIZE & ROTATE */}
            {rightTab === 'retouch' && (
              <>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Portrait &amp; Old Photo Restoration
                  </span>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Skin Retouching (Smoothing)</span>
                      <span className="font-mono">{adj.skinRetouch}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={adj.skinRetouch}
                      onChange={(e) => setAdj((p) => ({ ...p, skinRetouch: Number(e.target.value) }))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Photo Restore (Dust/Cast Fix)</span>
                      <span className="font-mono">{adj.photoRestore}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={adj.photoRestore}
                      onChange={(e) => setAdj((p) => ({ ...p, photoRestore: Number(e.target.value) }))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void runAiEnhance(true)}
                    className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Face-Preserving AI Restore
                  </button>
                </div>

                {/* Rotate & Flip */}
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Orientation</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => rotateOrFlipAll('cw90')}
                      className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      90° CW
                    </button>
                    <button
                      type="button"
                      onClick={() => rotateOrFlipAll('flipH')}
                      className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                      Flip H
                    </button>
                    <button
                      type="button"
                      onClick={() => rotateOrFlipAll('flipV')}
                      className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FlipVertical2 className="w-3.5 h-3.5" />
                      Flip V
                    </button>
                  </div>
                </div>

                {/* Perspective & Keystone Correction */}
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      Perspective &amp; Keystone
                    </span>
                    <button
                      type="button"
                      onClick={bakePerspectiveToBase}
                      className="text-[10px] text-blue-400 hover:underline font-semibold cursor-pointer"
                    >
                      Bake Warp
                    </button>
                  </div>
                  {[
                    { k: 'hSkew', label: 'Horizontal Skew °', min: -30, max: 30 },
                    { k: 'vSkew', label: 'Vertical Skew °', min: -30, max: 30 },
                    { k: 'keystoneV', label: 'Vertical Keystone %', min: -40, max: 40 },
                    { k: 'keystoneH', label: 'Horizontal Keystone %', min: -40, max: 40 },
                  ].map((item) => {
                    const v = perspective[item.k as keyof typeof perspective];
                    return (
                      <label key={item.k} className="block space-y-0.5">
                        <div className="flex justify-between text-[11px]">
                          <span>{item.label}</span>
                          <span className="font-mono">{v}</span>
                        </div>
                        <input
                          type="range"
                          min={item.min}
                          max={item.max}
                          value={v}
                          onChange={(e) =>
                            setPerspective((p) => ({ ...p, [item.k]: Number(e.target.value) }))
                          }
                          className="w-full accent-blue-500 h-1.5"
                        />
                      </label>
                    );
                  })}
                </div>

                {/* Pixel Resize */}
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Resize Image (px)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[10px]">
                      Width
                      <input
                        type="number"
                        min={32}
                        max={2800}
                        value={resizeInput.width}
                        onChange={(e) =>
                          setResizeInput((r) => ({ ...r, width: Number(e.target.value) }))
                        }
                        className="mt-0.5 w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono"
                      />
                    </label>
                    <label className="text-[10px]">
                      Height
                      <input
                        type="number"
                        min={32}
                        max={2800}
                        value={resizeInput.height}
                        onChange={(e) =>
                          setResizeInput((r) => ({ ...r, height: Number(e.target.value) }))
                        }
                        className="mt-0.5 w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={applyCustomResize}
                    className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-[11px] cursor-pointer"
                  >
                    Apply Pixel Resize
                  </button>
                </div>
              </>
            )}

            {/* TAB 4: BACKGROUND REMOVAL, AI & LAYER EFFECTS */}
            {rightTab === 'fx-ai' && (
              <>
                {/* Background Removal & Replacement */}
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Background Removal &amp; Transparent PNG
                  </span>
                  <button
                    type="button"
                    disabled={Boolean(busyMsg)}
                    onClick={() => void runAiRemoveBg()}
                    className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    1-Click AI Background Removal
                  </button>

                  <div className="grid grid-cols-3 gap-1 pt-1">
                    {(
                      [
                        { id: 'edge-flood', label: 'Edge Flood' },
                        { id: 'chroma-key', label: 'Chroma Key' },
                        { id: 'subject-contrast', label: 'Contrast' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setBgRemoveMode(m.id)}
                        className={`py-1 rounded text-[10px] font-semibold cursor-pointer ${
                          bgRemoveMode === m.id ? 'bg-slate-700 text-white' : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Cutout Tolerance</span>
                      <span className="font-mono">{bgTolerance}</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={bgTolerance}
                      onChange={(e) => setBgTolerance(Number(e.target.value))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                  {bgRemoveMode === 'chroma-key' && (
                    <label className="flex items-center justify-between text-[11px]">
                      <span>Key Color (or use Eyedropper)</span>
                      <input
                        type="color"
                        value={chromaHex}
                        onChange={(e) => setChromaHex(e.target.value)}
                        className="w-7 h-6 rounded border-0 cursor-pointer"
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={runLocalBgRemove}
                    className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-[11px] cursor-pointer"
                  >
                    Run Local Offline Cutout
                  </button>

                  <span className="block text-[10px] font-bold uppercase text-slate-400 pt-1">
                    Replace Background With
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {(['transparent', 'solid', 'gradient', 'photo'] as const).map((rm) => (
                      <button
                        key={rm}
                        type="button"
                        onClick={() => setBgReplaceMode(rm)}
                        className={`py-1 rounded text-[10px] font-semibold capitalize cursor-pointer ${
                          bgReplaceMode === rm ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {rm}
                      </button>
                    ))}
                  </div>
                  {bgReplaceMode === 'solid' && (
                    <input
                      type="color"
                      value={bgSolidColor}
                      onChange={(e) => setBgSolidColor(e.target.value)}
                      className="w-full h-7 rounded border-0 cursor-pointer"
                    />
                  )}
                  {bgReplaceMode === 'gradient' && (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="color"
                        value={bgGrad1}
                        onChange={(e) => setBgGrad1(e.target.value)}
                        className="w-full h-7 rounded cursor-pointer"
                      />
                      <input
                        type="color"
                        value={bgGrad2}
                        onChange={(e) => setBgGrad2(e.target.value)}
                        className="w-full h-7 rounded cursor-pointer"
                      />
                    </div>
                  )}
                  {bgReplaceMode === 'photo' && (
                    <select
                      value={bgPhotoId}
                      onChange={(e) => setBgPhotoId(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px]"
                    >
                      <option value="">Choose project photo...</option>
                      {photos
                        .filter((p) => p.id !== photo?.id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                {/* AI Photo Enhancement & Object Removal/Replacement */}
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    AI Enhance &amp; Object Removal
                  </span>
                  <button
                    type="button"
                    disabled={Boolean(busyMsg)}
                    onClick={() => void runAiEnhance(false)}
                    className="w-full py-1.5 rounded bg-violet-600 hover:bg-violet-700 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    1-Click AI Photo Enhance
                  </button>
                  <textarea
                    rows={2}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder='e.g. "Remove distracting sign on left" or "Warm cinematic portrait"'
                    className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!aiPrompt.trim() || Boolean(busyMsg)}
                      onClick={() => void runAiPromptOrObjectEdit(false)}
                      className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold cursor-pointer disabled:opacity-45"
                    >
                      AI Color Edit
                    </button>
                    <button
                      type="button"
                      disabled={!aiPrompt.trim() || Boolean(busyMsg)}
                      onClick={() => void runAiPromptOrObjectEdit(true)}
                      className="py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-45"
                    >
                      AI Remove Object
                    </button>
                  </div>
                </div>

                {/* Blend Mode, Shadow, Glow & Gradient Overlay */}
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Layer Blend, Shadow &amp; Glow
                  </span>
                  <select
                    value={blendMode}
                    onChange={(e) => setBlendMode(e.target.value as BlendMode)}
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px]"
                  >
                    {BLEND_MODE_OPTIONS.map((b) => (
                      <option key={b.id} value={b.id}>
                        Paint Blend: {b.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 text-[11px]">
                      Drop Shadow ({dropShadowBlur}px)
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={dropShadowBlur}
                        onChange={(e) => setDropShadowBlur(Number(e.target.value))}
                        className="w-full accent-blue-500 h-1.5"
                      />
                    </label>
                    <input
                      type="color"
                      value={dropShadowColor}
                      onChange={(e) => setDropShadowColor(e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 text-[11px]">
                      Outer Glow ({outerGlowBlur}px)
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={outerGlowBlur}
                        onChange={(e) => setOuterGlowBlur(Number(e.target.value))}
                        className="w-full accent-blue-500 h-1.5"
                      />
                    </label>
                    <input
                      type="color"
                      value={outerGlowColor}
                      onChange={(e) => setOuterGlowColor(e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer"
                    />
                  </div>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Gradient Tint Overlay</span>
                      <span className="font-mono">{gradOverlayOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      value={gradOverlayOpacity}
                      onChange={(e) => setGradOverlayOpacity(Number(e.target.value))}
                      className="w-full accent-blue-500 h-1.5"
                    />
                  </label>
                  {gradOverlayOpacity > 0 && (
                    <div className="grid grid-cols-3 gap-1.5 items-center">
                      <input
                        type="color"
                        value={gradColor1}
                        onChange={(e) => setGradColor1(e.target.value)}
                        className="w-full h-6 rounded cursor-pointer"
                      />
                      <input
                        type="color"
                        value={gradColor2}
                        onChange={(e) => setGradColor2(e.target.value)}
                        className="w-full h-6 rounded cursor-pointer"
                      />
                      <input
                        type="number"
                        min={0}
                        max={360}
                        value={gradAngle}
                        onChange={(e) => setGradAngle(Number(e.target.value))}
                        className="w-full px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono"
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
