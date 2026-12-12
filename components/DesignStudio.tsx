'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Brush,
  Check,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Copy,
  CopyPlus,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FilePlus2,
  Film,
  FolderOpen,
  Grid,
  Group,
  Highlighter,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Maximize2,
  Minimize2,
  MousePointer2,
  Palette,
  PanelLeft,
  PanelRight,
  PenTool,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Shapes,
  Sliders,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  Unlock,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AssetFolder,
  BLEND_MODE_OPTIONS,
  BlendMode,
  BORDER_STYLE_PRESETS,
  CANVAS_PRESETS,
  CollageCell,
  CollagePage,
  CustomFontEntry,
  DEFAULT_EFFECTS,
  DpiSetting,
  MediaAsset,
  PatternType,
  PHOTO_STYLE_PRESETS,
  PhotoAsset,
  ProjectSummary,
  StickerOverlay,
  StickerShape,
  TextOverlay,
  TextureType,
  UnitType,
} from '@/lib/types';
import { CELL_SHAPES } from '@/lib/shapes';
import { createInitialDesignPage, uid } from '@/lib/collage-engine';
import { convertFromPixels, convertToPixels } from '@/lib/dpi-metadata';
import { LocalBgRemoveMode } from '@/lib/photo-enhancer';
import { renderCollageToCanvas } from '@/lib/canvas-renderer';
import { TranslationStrings } from '@/lib/i18n';
import { generateCustomQrDataUrl, normalizeHexColor } from '@/lib/qr-helper';
import { PREMADE_BACKGROUND_PRESETS } from '@/lib/assets-catalog';
import {
  buildOfflineProceduralSvg,
  FontPairingSuggestion,
  getOfflineDesignRecommendations,
  getOfflineFontPairings,
  getOfflineSmartLayout,
  postAiJson,
} from '@/lib/ai-client';
import StudioCanvas, { StudioDrawTool } from './StudioCanvas';
import TopQuickEditorBar from './TopQuickEditorBar';
import RightSidebar from './RightSidebar';
import AssetsLibraryDrawer from './AssetsLibraryDrawer';
import MultilingualTextTool, {
  applyPhoneticOnChange,
  PhoneticTypingMode,
} from './MultilingualTextTool';
import RgbHexColorControl from './RgbHexColorControl';
import { M3_SPRING_FAST_SPATIAL, m3MenuSurface, m3PanelSwap } from '@/lib/m3-expressive';

export type DesignToolTab =
  | 'assets'
  | 'text'
  | 'typography'
  | 'photo'
  | 'color'
  | 'background'
  | 'vector'
  | 'shapes'
  | 'effects'
  | 'layers'
  | 'print'
  | 'ai';

interface DesignStudioProps {
  page: CollagePage;
  onUpdatePage: (updater: (prev: CollagePage) => CollagePage, pushHistory?: boolean) => void;
  designPages?: CollagePage[];
  activeDesignPageId?: string;
  onSwitchDesignPage?: (pageId: string) => void;
  onAddBlankDesignPage?: () => void;
  onDuplicateDesignPage?: (pageId: string) => void;
  onDeleteDesignPage?: (pageId: string) => void;
  onRenameDesignPage?: (pageId: string, name: string) => void;

  projectName?: string;
  onRenameProject?: (name: string) => void;
  savedProjects?: ProjectSummary[];
  onNewProject?: () => void;
  onNewBlankProject?: () => void;
  onSaveProjectNow?: () => void;
  onSaveAsProject?: (name: string) => void;
  onLoadProjectById?: (id: string) => void;
  onDuplicateProjectById?: (id: string) => void;
  onDeleteProjectById?: (id: string) => void;

  photos: PhotoAsset[];
  mediaAssets: MediaAsset[];
  assetFolders: AssetFolder[];
  allFonts: CustomFontEntry[];
  studioBgCss?: string;
  defaultAiEngine: 'local' | 'online';
  language?: 'en' | 'ne' | 'hi';
  isProcessingPhoto: boolean;
  onFilesSelected: (files: File[]) => void;
  onLoadSamples: () => void;
  onUploadMediaFiles: (files: File[], folderId?: string) => Promise<void>;
  onUploadCustomFont: (file: File) => Promise<void>;
  onCreateAssetFolder: (name: string) => void;
  onDeleteAssetFolder: (folderId: string) => void;
  onAssignAssetFolder: (assetId: string, folderId: string | undefined) => void;
  onDeleteMediaAsset: (id: string) => void;
  onAddAiGeneratedMedia: (asset: MediaAsset) => void;
  onRemovePhotoBg: (
    photoId: string,
    engine: 'local' | 'online',
    localMode: LocalBgRemoveMode,
    tolerance: number,
    chromaHex: string
  ) => Promise<void>;
  onEnhancePhoto: (photoId: string, engine: 'local' | 'online') => Promise<void>;
  onPromptEditPhoto?: (photoId: string, prompt: string) => Promise<void>;
  onOpenPhotoEditor?: (photoId: string, cellId?: string) => void;
  onOpenExport: () => void;
  onSendDesignToCollage: (canvas: HTMLCanvasElement, label: string) => Promise<void>;
  onSendDesignToVideo: (canvas: HTMLCanvasElement, label: string) => Promise<void>;
  onOpenCropModal: (cellId: string) => void;
  t: TranslationStrings;
}

export { createInitialDesignPage };

const STUDIO_SECTIONS: {
  id: DesignToolTab;
  label: string;
  shortLabel: string;
  keywords: string;
  icon: React.ReactNode;
}[] = [
  { id: 'assets', label: 'Assets & Templates', shortLabel: 'Assets', keywords: 'template starter blank poster invite asset svg sticker', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'text', label: 'Text Studio', shortLabel: 'Text', keywords: 'headline nepali hindi voice phonetic grammar curved align gradient', icon: <Type className="w-4 h-4" /> },
  { id: 'typography', label: 'Typography Studio', shortLabel: 'Type', keywords: 'font pairing devanagari serif script outline shadow spacing upload', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'photo', label: 'Photo Editing Studio', shortLabel: 'Photo', keywords: 'photoshop cutout crop mask bg remove enhance face restore frame', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'color', label: 'Color Correction Studio', shortLabel: 'Color', keywords: 'brightness contrast saturation vibrance clarity warmth sharpness vignette', icon: <Sliders className="w-4 h-4" /> },
  { id: 'background', label: 'Background Studio', shortLabel: 'Backdrop', keywords: 'solid gradient pattern texture transparent png backdrop image blur', icon: <Palette className="w-4 h-4" /> },
  { id: 'vector', label: 'Vector Studio', shortLabel: 'Vector', keywords: 'draw pen brush neon highlighter eraser svg ai graphic illustration', icon: <PenTool className="w-4 h-4" /> },
  { id: 'shapes', label: 'Shapes & Elements', shortLabel: 'Shapes', keywords: 'circle star heart arrow badge pill qr code border corner flip', icon: <Shapes className="w-4 h-4" /> },
  { id: 'effects', label: 'Effects Studio', shortLabel: 'Effects', keywords: 'blend mode multiply screen overlay polaroid tape gold leaf shadow glow', icon: <Wand2 className="w-4 h-4" /> },
  { id: 'layers', label: 'Layers & Masks', shortLabel: 'Layers', keywords: 'lock unlock group ungroup hide show bring forward send backward stack', icon: <Layers className="w-4 h-4" /> },
  { id: 'print', label: 'Print Prep Studio', shortLabel: 'Print', keywords: '300 dpi cmyk bleed crop marks margin feet inches banner 12x18 18x24', icon: <Printer className="w-4 h-4" /> },
  { id: 'ai', label: 'AI Design Studio', shortLabel: 'AI Studio', keywords: 'auto layout positioning design critique palette font pair artwork', icon: <Sticker className="w-4 h-4" /> },
];

const SHAPE_PALETTE: { shape: StickerShape; label: string }[] = [
  { shape: 'rectangle', label: 'Rectangle' },
  { shape: 'circle', label: 'Circle' },
  { shape: 'oval', label: 'Oval' },
  { shape: 'pill', label: 'Pill' },
  { shape: 'triangle', label: 'Triangle' },
  { shape: 'diamond', label: 'Diamond' },
  { shape: 'pentagon', label: 'Pentagon' },
  { shape: 'hexagon', label: 'Hexagon' },
  { shape: 'octagon', label: 'Octagon' },
  { shape: 'star', label: 'Star' },
  { shape: 'heart', label: 'Heart' },
  { shape: 'arch', label: 'Arch' },
  { shape: 'shield', label: 'Shield' },
  { shape: 'banner', label: 'Banner' },
  { shape: 'ribbon', label: 'Ribbon' },
  { shape: 'cloud', label: 'Cloud' },
  { shape: 'badge', label: 'Seal' },
  { shape: 'burst', label: 'Burst' },
  { shape: 'crown', label: 'Crown' },
  { shape: 'arrow', label: 'Arrow' },
  { shape: 'bubble', label: 'Bubble' },
  { shape: 'spark', label: 'Spark' },
  { shape: 'pin', label: 'Pin' },
  { shape: 'frame-corner', label: 'Corners' },
];

const DRAW_COLORS = [
  '#0F172A',
  '#FFFFFF',
  '#2563EB',
  '#E11D48',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#06B6D4',
];

function makeTextItem(overrides: Partial<TextOverlay>): TextOverlay {
  return {
    id: uid('txt'),
    text: 'New Text',
    x: 0.5,
    y: 0.5,
    widthPct: 0.62,
    fontFamily: 'var(--font-display), Outfit, sans-serif',
    fontSize: 48,
    color: '#0F172A',
    strokeColor: '#FFFFFF',
    strokeWidth: 0,
    shadowBlur: 0,
    shadowColor: 'rgba(0,0,0,0.2)',
    bold: false,
    italic: false,
    align: 'center',
    letterSpacing: 0,
    lineHeight: 1.2,
    bgColor: '#FFFFFF',
    bgOpacity: 0,
    bgPadding: 14,
    rotation: 0,
    opacity: 100,
    visible: true,
    locked: false,
    ...overrides,
  };
}

type LayerClipboard =
  | { kind: 'cell'; data: CollageCell }
  | { kind: 'text'; data: TextOverlay }
  | { kind: 'sticker'; data: StickerOverlay }
  | null;

export default function DesignStudio({
  page,
  onUpdatePage,
  designPages,
  activeDesignPageId,
  onSwitchDesignPage,
  onAddBlankDesignPage,
  onDuplicateDesignPage,
  onDeleteDesignPage,
  onRenameDesignPage,
  projectName = 'HereCollage Design',
  onRenameProject,
  savedProjects = [],
  onNewProject,
  onNewBlankProject,
  onSaveProjectNow,
  onSaveAsProject,
  onLoadProjectById,
  onDuplicateProjectById,
  onDeleteProjectById,
  photos,
  mediaAssets,
  assetFolders,
  allFonts,
  studioBgCss,
  defaultAiEngine,
  language = 'en',
  isProcessingPhoto,
  onFilesSelected,
  onLoadSamples,
  onUploadMediaFiles,
  onUploadCustomFont,
  onCreateAssetFolder,
  onDeleteAssetFolder,
  onAssignAssetFolder,
  onDeleteMediaAsset,
  onAddAiGeneratedMedia,
  onRemovePhotoBg,
  onEnhancePhoto,
  onPromptEditPhoto,
  onOpenPhotoEditor,
  onOpenExport,
  onSendDesignToCollage,
  onSendDesignToVideo,
  onOpenCropModal,
  t,
}: DesignStudioProps) {
  const [activeTab, setActiveTab] = useState<DesignToolTab>('assets');
  const [toolSearch, setToolSearch] = useState('');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomDockOpen, setBottomDockOpen] = useState(true);
  const [stageFullscreen, setStageFullscreen] = useState(false);

  const [drawTool, setDrawTool] = useState<StudioDrawTool>('select');
  const [drawColor, setDrawColor] = useState('#2563EB');
  const [drawWidth, setDrawWidth] = useState(10);
  const [drawOpacity, setDrawOpacity] = useState(100);

  const [selectedCellIds, setSelectedCellIds] = useState<string[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [groupCheckedIds, setGroupCheckedIds] = useState<{ kind: 'cell' | 'text' | 'sticker'; id: string }[]>([]);
  const [clipboard, setClipboard] = useState<LayerClipboard>(null);

  const [canvasZoom, setCanvasZoom] = useState(1);
  const [topBarDocked, setTopBarDocked] = useState(true);
  const [phoneticMode, setPhoneticMode] = useState<PhoneticTypingMode>('off');
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);
  const [busyTransfer, setBusyTransfer] = useState<'collage' | 'video' | null>(null);

  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [saveAsInput, setSaveAsInput] = useState('');
  const [renamingCanvasId, setRenamingCanvasId] = useState<string | null>(null);
  const [renameCanvasVal, setRenameCanvasVal] = useState('');

  // Typography filter & AI pairings
  const [fontCategoryFilter, setFontCategoryFilter] = useState<string>('All');
  const [fontPairingTopic, setFontPairingTopic] = useState('Festive Event & Modern Studio');
  const [fontPairings, setFontPairings] = useState<FontPairingSuggestion[]>(() =>
    getOfflineFontPairings(language)
  );
  const [loadingFontPairings, setLoadingFontPairings] = useState(false);

  // AI Design Studio states
  const [aiVectorPrompt, setAiVectorPrompt] = useState('Golden Himalayan mandala badge');
  const [aiLayoutGoal, setAiLayoutGoal] = useState('Magazine hero poster with clean typography space');
  const [aiLayoutFeedback, setAiLayoutFeedback] = useState<string | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<{
    headlineTip: string;
    paletteHex: string[];
    recommendations: string[];
  } | null>(null);
  const [busyAiStudio, setBusyAiStudio] = useState(false);

  const [qrInput, setQrInput] = useState('https://herecollage.studio');
  const [qrFg, setQrFg] = useState('#0F172A');
  const [qrBg, setQrBg] = useState('#FFFFFF');

  const photoInputRef = useRef<HTMLInputElement>(null);
  const bgImgInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  const selectedCell = useMemo(
    () =>
      selectedCellIds.length === 1
        ? page.cells.find((c) => c.id === selectedCellIds[0]) || null
        : null,
    [page.cells, selectedCellIds]
  );
  const selectedPhoto = useMemo(
    () =>
      selectedCell?.photoId ? photos.find((p) => p.id === selectedCell.photoId) || null : null,
    [selectedCell, photos]
  );
  const selectedText = useMemo(
    () => (selectedTextId ? page.texts.find((tx) => tx.id === selectedTextId) || null : null),
    [page.texts, selectedTextId]
  );
  const selectedSticker = useMemo(
    () =>
      selectedStickerId ? page.stickers.find((st) => st.id === selectedStickerId) || null : null,
    [page.stickers, selectedStickerId]
  );

  const selectedGroupId = useMemo(() => {
    if (selectedText?.groupId) return selectedText.groupId;
    if (selectedSticker?.groupId) return selectedSticker.groupId;
    if (selectedCell?.groupId) return selectedCell.groupId;
    return null;
  }, [selectedCell, selectedSticker, selectedText]);

  const filteredSections = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return STUDIO_SECTIONS;
    return STUDIO_SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.shortLabel.toLowerCase().includes(q) ||
        s.keywords.toLowerCase().includes(q)
    );
  }, [toolSearch]);

  const filteredFonts = useMemo(() => {
    if (fontCategoryFilter === 'All') return allFonts;
    return allFonts.filter((f) => (f.category || 'Custom') === fontCategoryFilter);
  }, [allFonts, fontCategoryFilter]);

  const pagesList = useMemo(
    () => (designPages && designPages.length > 0 ? designPages : [page]),
    [designPages, page]
  );

  const selectDrawTool = (nextTool: StudioDrawTool) => {
    setDrawTool(nextTool);
    if (nextTool !== 'select') {
      setSelectedCellIds([]);
      setSelectedTextId(null);
      setSelectedStickerId(null);
    }
  };

  // Atomic Group Move Delta across cells, texts, and stickers
  const handleMoveGroupDelta = (groupId: string, dx: number, dy: number) => {
    onUpdatePage((pg) => ({
      ...pg,
      cells: pg.cells.map((c) =>
        c.groupId === groupId && !c.locked
          ? {
              ...c,
              x: Math.max(-0.2, Math.min(1.1 - c.w, Number((c.x + dx).toFixed(4)))),
              y: Math.max(-0.2, Math.min(1.1 - c.h, Number((c.y + dy).toFixed(4)))),
            }
          : c
      ),
      texts: pg.texts.map((tx) =>
        tx.groupId === groupId && !tx.locked
          ? {
              ...tx,
              x: Math.max(0.02, Math.min(0.98, Number((tx.x + dx).toFixed(4)))),
              y: Math.max(0.02, Math.min(0.98, Number((tx.y + dy).toFixed(4)))),
            }
          : tx
      ),
      stickers: pg.stickers.map((s) =>
        s.groupId === groupId && !s.locked
          ? {
              ...s,
              x: Math.max(0.02, Math.min(0.98, Number((s.x + dx).toFixed(4)))),
              y: Math.max(0.02, Math.min(0.98, Number((s.y + dy).toFixed(4)))),
            }
          : s
      ),
    }));
  };

  // Group / Ungroup selected items
  const handleToggleGroupSelected = () => {
    if (selectedGroupId) {
      onUpdatePage((pg) => ({
        ...pg,
        cells: pg.cells.map((c) => (c.groupId === selectedGroupId ? { ...c, groupId: null } : c)),
        texts: pg.texts.map((tx) => (tx.groupId === selectedGroupId ? { ...tx, groupId: null } : tx)),
        stickers: pg.stickers.map((s) => (s.groupId === selectedGroupId ? { ...s, groupId: null } : s)),
      }));
      return;
    }

    const targets = [...groupCheckedIds];
    if (targets.length === 0) {
      selectedCellIds.forEach((id) => targets.push({ kind: 'cell', id }));
      if (selectedTextId) targets.push({ kind: 'text', id: selectedTextId });
      if (selectedStickerId) targets.push({ kind: 'sticker', id: selectedStickerId });
    }
    if (targets.length === 0) return;

    const newGroup = uid('grp');
    const cellSet = new Set(targets.filter((x) => x.kind === 'cell').map((x) => x.id));
    const textSet = new Set(targets.filter((x) => x.kind === 'text').map((x) => x.id));
    const stkSet = new Set(targets.filter((x) => x.kind === 'sticker').map((x) => x.id));

    onUpdatePage((pg) => ({
      ...pg,
      cells: pg.cells.map((c) => (cellSet.has(c.id) ? { ...c, groupId: newGroup } : c)),
      texts: pg.texts.map((tx) => (textSet.has(tx.id) ? { ...tx, groupId: newGroup } : tx)),
      stickers: pg.stickers.map((s) => (stkSet.has(s.id) ? { ...s, groupId: newGroup } : s)),
    }));
    setGroupCheckedIds([]);
  };

  // One-click Copy, Paste, Duplicate, Lock, Visibility, Delete, Reset
  const handleCopySelected = () => {
    if (selectedText) {
      setClipboard({ kind: 'text', data: { ...selectedText } });
    } else if (selectedSticker) {
      setClipboard({ kind: 'sticker', data: { ...selectedSticker } });
    } else if (selectedCell) {
      setClipboard({ kind: 'cell', data: { ...selectedCell } });
    }
  };

  const handlePasteClipboard = () => {
    if (!clipboard) return;
    if (clipboard.kind === 'text') {
      const copy: TextOverlay = {
        ...clipboard.data,
        id: uid('txt'),
        x: Math.min(0.92, clipboard.data.x + 0.04),
        y: Math.min(0.92, clipboard.data.y + 0.04),
      };
      onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, copy] }));
      setSelectedTextId(copy.id);
      setSelectedCellIds([]);
      setSelectedStickerId(null);
    } else if (clipboard.kind === 'sticker') {
      const copy: StickerOverlay = {
        ...clipboard.data,
        id: uid('stk'),
        x: Math.min(0.92, clipboard.data.x + 0.04),
        y: Math.min(0.92, clipboard.data.y + 0.04),
      };
      onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, copy] }));
      setSelectedStickerId(copy.id);
      setSelectedCellIds([]);
      setSelectedTextId(null);
    } else {
      const maxZ = Math.max(...page.cells.map((c) => c.zIndex), 1);
      const copy: CollageCell = {
        ...clipboard.data,
        id: uid('cell'),
        x: Math.min(0.85, clipboard.data.x + 0.04),
        y: Math.min(0.85, clipboard.data.y + 0.04),
        zIndex: maxZ + 1,
      };
      onUpdatePage((pg) => ({ ...pg, cells: [...pg.cells, copy] }));
      setSelectedCellIds([copy.id]);
      setSelectedTextId(null);
      setSelectedStickerId(null);
    }
  };

  const handleDuplicateSelected = () => {
    if (selectedText) {
      const dup: TextOverlay = {
        ...selectedText,
        id: uid('txt'),
        x: Math.min(0.92, selectedText.x + 0.04),
        y: Math.min(0.92, selectedText.y + 0.04),
      };
      onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, dup] }));
      setSelectedTextId(dup.id);
    } else if (selectedSticker) {
      const dup: StickerOverlay = {
        ...selectedSticker,
        id: uid('stk'),
        x: Math.min(0.92, selectedSticker.x + 0.04),
        y: Math.min(0.92, selectedSticker.y + 0.04),
      };
      onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, dup] }));
      setSelectedStickerId(dup.id);
    } else if (selectedCell) {
      const maxZ = Math.max(...page.cells.map((c) => c.zIndex), 1);
      const dup: CollageCell = {
        ...selectedCell,
        id: uid('cell'),
        x: Math.min(0.85, selectedCell.x + 0.04),
        y: Math.min(0.85, selectedCell.y + 0.04),
        zIndex: maxZ + 1,
      };
      onUpdatePage((pg) => ({ ...pg, cells: [...pg.cells, dup] }));
      setSelectedCellIds([dup.id]);
    }
  };

  const handleDeleteSelected = () => {
    onUpdatePage((pg) => ({
      ...pg,
      cells: pg.cells.filter((c) => !selectedCellIds.includes(c.id)),
      texts: selectedTextId ? pg.texts.filter((tx) => tx.id !== selectedTextId) : pg.texts,
      stickers: selectedStickerId
        ? pg.stickers.filter((s) => s.id !== selectedStickerId)
        : pg.stickers,
    }));
    setSelectedCellIds([]);
    setSelectedTextId(null);
    setSelectedStickerId(null);
  };

  const handleToggleLockSelected = () => {
    if (selectedText) {
      onUpdatePage((pg) => ({
        ...pg,
        texts: pg.texts.map((tx) => (tx.id === selectedText.id ? { ...tx, locked: !tx.locked } : tx)),
      }));
    } else if (selectedSticker) {
      onUpdatePage((pg) => ({
        ...pg,
        stickers: pg.stickers.map((s) =>
          s.id === selectedSticker.id ? { ...s, locked: !s.locked } : s
        ),
      }));
    } else if (selectedCell) {
      onUpdatePage((pg) => ({
        ...pg,
        cells: pg.cells.map((c) => (c.id === selectedCell.id ? { ...c, locked: !c.locked } : c)),
      }));
    }
  };

  const handleToggleHideSelected = () => {
    if (selectedText) {
      onUpdatePage((pg) => ({
        ...pg,
        texts: pg.texts.map((tx) =>
          tx.id === selectedText.id ? { ...tx, visible: tx.visible === false } : tx
        ),
      }));
    } else if (selectedSticker) {
      onUpdatePage((pg) => ({
        ...pg,
        stickers: pg.stickers.map((s) =>
          s.id === selectedSticker.id ? { ...s, visible: s.visible === false } : s
        ),
      }));
    } else if (selectedCell) {
      onUpdatePage((pg) => ({
        ...pg,
        cells: pg.cells.map((c) =>
          c.id === selectedCell.id ? { ...c, visible: c.visible === false } : c
        ),
      }));
    }
  };

  const handleResetSelected = () => {
    if (selectedText) {
      onUpdatePage((pg) => ({
        ...pg,
        texts: pg.texts.map((tx) =>
          tx.id === selectedText.id
            ? {
                ...tx,
                rotation: 0,
                opacity: 100,
                curveAngle: 0,
                strokeWidth: 0,
                shadowBlur: 0,
                gradientEnabled: false,
                letterSpacing: 0,
                lineHeight: 1.2,
              }
            : tx
        ),
      }));
    } else if (selectedSticker) {
      onUpdatePage((pg) => ({
        ...pg,
        stickers: pg.stickers.map((s) =>
          s.id === selectedSticker.id
            ? { ...s, rotation: 0, opacity: 100, flipX: false, flipY: false, shadowBlur: 0 }
            : s
        ),
      }));
    } else if (selectedCell) {
      onUpdatePage((pg) => ({
        ...pg,
        cells: pg.cells.map((c) =>
          c.id === selectedCell.id
            ? {
                ...c,
                rotation: 0,
                zoom: 1,
                panX: 0,
                panY: 0,
                flipX: false,
                flipY: false,
                blendMode: 'source-over',
                effects: { ...DEFAULT_EFFECTS },
              }
            : c
        ),
      }));
    }
  };

  const applyScratchStarter = (
    kind: 'blank' | 'quote' | 'nepali-festival' | 'wedding' | 'business' | 'polaroid-note'
  ) => {
    setDrawTool('select');
    setSelectedCellIds([]);
    setSelectedTextId(null);
    setSelectedStickerId(null);

    if (kind === 'blank') {
      onUpdatePage((pg) => ({
        ...pg,
        background: { ...pg.background, type: 'solid', color1: '#FFFFFF' },
        cells: [],
        texts: [],
        stickers: [],
        drawStrokes: [],
      }));
      return;
    }

    if (kind === 'quote') {
      onUpdatePage((pg) => ({
        ...pg,
        background: {
          ...pg.background,
          type: 'gradient3',
          color1: '#312E81',
          color2: '#7C3AED',
          color3: '#EC4899',
          gradientAngle: 135,
        },
        cells: [],
        stickers: [
          {
            id: uid('stk'),
            shape: 'rectangle',
            x: 0.5,
            y: 0.5,
            size: 0.78,
            widthScale: 1,
            heightScale: 0.72,
            color: '#FFFFFF',
            strokeColor: '#FFFFFF',
            strokeWidth: 4,
            shadowBlur: 18,
            opacity: 16,
            rotation: 0,
            visible: true,
          },
          {
            id: uid('stk'),
            shape: 'pill',
            x: 0.5,
            y: 0.74,
            size: 0.34,
            color: '#FDE047',
            strokeColor: '#FFFFFF',
            strokeWidth: 0,
            shadowBlur: 10,
            opacity: 96,
            rotation: 0,
            text: 'CREATE BOLDLY',
            textColor: '#0F172A',
            fontSize: 24,
            bold: true,
            visible: true,
          },
        ],
        texts: [
          makeTextItem({
            text: 'Design Something\nUnforgettable.',
            y: 0.43,
            fontSize: 64,
            color: '#FFFFFF',
            bold: true,
            shadowBlur: 16,
            shadowColor: 'rgba(15,23,42,0.45)',
          }),
        ],
        drawStrokes: [],
      }));
      return;
    }

    if (kind === 'nepali-festival') {
      onUpdatePage((pg) => ({
        ...pg,
        background: {
          ...pg.background,
          type: 'gradient2',
          color1: '#991B1B',
          color2: '#450A0A',
          gradientAngle: 160,
        },
        cells: [],
        stickers: [
          {
            id: uid('stk'),
            shape: 'arch',
            x: 0.5,
            y: 0.5,
            size: 0.84,
            color: '#7F1D1D',
            strokeColor: '#F59E0B',
            strokeWidth: 8,
            shadowBlur: 18,
            opacity: 85,
            rotation: 0,
            visible: true,
          },
          {
            id: uid('stk'),
            shape: 'badge',
            x: 0.5,
            y: 0.23,
            size: 0.16,
            color: '#F59E0B',
            fillGradient2: '#FDE047',
            strokeColor: '#FFFBEB',
            strokeWidth: 3,
            shadowBlur: 12,
            opacity: 100,
            rotation: 0,
            text: 'शुभ',
            textColor: '#7F1D1D',
            fontSize: 34,
            bold: true,
            visible: true,
          },
        ],
        texts: [
          makeTextItem({
            text: 'हार्दिक मङ्गलमय शुभकामना',
            y: 0.48,
            fontFamily: 'var(--font-nepali), "Noto Sans Devanagari", sans-serif',
            fontSize: 56,
            color: '#FEF08A',
            bold: true,
            shadowBlur: 10,
            shadowColor: 'rgba(0,0,0,0.4)',
          }),
          makeTextItem({
            text: 'WARM FESTIVAL WISHES · 2026',
            y: 0.62,
            fontSize: 26,
            color: '#FFFBEB',
            bold: true,
            letterSpacing: 3,
            bgColor: '#B45309',
            bgOpacity: 80,
            bgPadding: 14,
            bgRadius: 999,
          }),
        ],
        drawStrokes: [],
      }));
      return;
    }

    if (kind === 'wedding') {
      onUpdatePage((pg) => ({
        ...pg,
        background: {
          ...pg.background,
          type: 'gradient3',
          color1: '#FFFDF7',
          color2: '#FEF3C7',
          color3: '#FDE68A',
          gradientAngle: 145,
        },
        cells: [],
        stickers: [
          {
            id: uid('stk'),
            shape: 'arch',
            x: 0.5,
            y: 0.5,
            size: 0.86,
            color: '#FFFDF9',
            strokeColor: '#D97706',
            strokeWidth: 8,
            shadowBlur: 20,
            opacity: 94,
            rotation: 0,
            visible: true,
          },
          {
            id: uid('stk'),
            shape: 'heart',
            x: 0.5,
            y: 0.25,
            size: 0.12,
            color: '#D97706',
            fillGradient2: '#F59E0B',
            opacity: 100,
            rotation: 0,
            visible: true,
          },
        ],
        texts: [
          makeTextItem({
            text: 'शुभ विवाह निमन्त्रणा',
            y: 0.4,
            fontFamily: 'var(--font-nepali), "Noto Sans Devanagari", sans-serif',
            fontSize: 42,
            color: '#92400E',
            bold: true,
          }),
          makeTextItem({
            text: 'Aarav & Diya',
            y: 0.53,
            fontFamily: 'var(--font-dancing), "Dancing Script", cursive',
            fontSize: 78,
            color: '#78350F',
            bold: true,
          }),
          makeTextItem({
            text: 'SAVE THE DATE · KATHMANDU',
            y: 0.68,
            fontSize: 22,
            color: '#B45309',
            bold: true,
            letterSpacing: 3,
          }),
        ],
        drawStrokes: [],
      }));
      return;
    }

    if (kind === 'business') {
      onUpdatePage((pg) => ({
        ...pg,
        background: {
          ...pg.background,
          type: 'gradient2',
          color1: '#0F172A',
          color2: '#1E3A8A',
          gradientAngle: 135,
        },
        cells: [],
        stickers: [
          {
            id: uid('stk'),
            shape: 'hexagon',
            x: 0.2,
            y: 0.28,
            size: 0.18,
            color: '#38BDF8',
            fillGradient2: '#2563EB',
            opacity: 95,
            rotation: 0,
            text: 'PRO',
            textColor: '#FFFFFF',
            fontSize: 32,
            bold: true,
            visible: true,
          },
          {
            id: uid('stk'),
            shape: 'pill',
            x: 0.5,
            y: 0.76,
            size: 0.4,
            color: '#2563EB',
            fillGradient2: '#06B6D4',
            opacity: 100,
            rotation: 0,
            text: 'BOOK YOUR STUDIO →',
            textColor: '#FFFFFF',
            fontSize: 22,
            bold: true,
            visible: true,
          },
        ],
        texts: [
          makeTextItem({
            text: 'HIMALAYAN CREATIVE\nDESIGN STUDIO',
            x: 0.56,
            y: 0.44,
            fontSize: 52,
            color: '#FFFFFF',
            bold: true,
          }),
          makeTextItem({
            text: 'Branding · Print · Motion · Custom Packaging',
            y: 0.6,
            fontSize: 24,
            color: '#BAE6FD',
          }),
        ],
        drawStrokes: [],
      }));
      return;
    }

    const firstPhoto = photos[0] || null;
    onUpdatePage((pg) => ({
      ...pg,
      background: {
        ...pg.background,
        type: 'gradient2',
        color1: '#FFF1F2',
        color2: '#FFE4E6',
        gradientAngle: 145,
      },
      cells: [
        {
          id: uid('cell'),
          name: 'Polaroid Layer',
          photoId: firstPhoto ? firstPhoto.id : null,
          x: 0.22,
          y: 0.14,
          w: 0.56,
          h: 0.62,
          zIndex: 2,
          locked: false,
          visible: true,
          fitMode: 'fill',
          zoom: 1,
          panX: 0,
          panY: 0,
          rotation: -3,
          flipX: false,
          flipY: false,
          margin: 0,
          cellShape: 'rectangle',
          cornerStyle: 'square',
          cornerRadius: 4,
          individualCorners: { tl: 4, tr: 4, br: 4, bl: 4 },
          borderThickness: 2,
          borderColor: '#E7E5E4',
          frameStyle: 'polaroid-tape',
          caption: 'Golden Memories ✨',
          effects: { ...DEFAULT_EFFECTS },
        },
      ],
      texts: [
        makeTextItem({
          text: 'Our Special Moment',
          y: 0.86,
          fontFamily: 'var(--font-caveat), Caveat, cursive',
          fontSize: 58,
          color: '#9F1239',
          bold: true,
        }),
      ],
      stickers: [],
      drawStrokes: [],
    }));
  };

  const addShapeLayer = (shape: StickerShape) => {
    selectDrawTool('select');
    const st: StickerOverlay = {
      id: uid('stk'),
      shape,
      x: 0.5,
      y: 0.5,
      size: 0.26,
      color: shape === 'heart' ? '#E11D48' : shape === 'star' ? '#F59E0B' : '#2563EB',
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 8,
      opacity: 100,
      rotation: 0,
      visible: true,
    };
    onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
    setSelectedStickerId(st.id);
    setSelectedCellIds([]);
    setSelectedTextId(null);
  };

  const addPhotoCellLayer = (
    photoId: string | null,
    frameStyle: CollageCell['frameStyle'] = 'polaroid-tape'
  ) => {
    selectDrawTool('select');
    const offset = (page.cells.length % 4) * 0.04;
    const cell: CollageCell = {
      id: uid('cell'),
      name: photoId ? `Photo ${page.cells.length + 1}` : 'Empty Photo Frame',
      photoId,
      x: 0.2 + offset,
      y: 0.2 + offset,
      w: 0.52,
      h: 0.52,
      zIndex: Math.max(1, ...page.cells.map((c) => c.zIndex)) + 1,
      locked: false,
      visible: true,
      fitMode: 'fill',
      zoom: 1,
      panX: 0,
      panY: 0,
      rotation: frameStyle === 'polaroid-tape' ? -2 : 0,
      flipX: false,
      flipY: false,
      margin: 0,
      cellShape: 'rounded',
      cornerStyle: frameStyle === 'none' ? 'rounded' : 'square',
      cornerRadius: 12,
      individualCorners: { tl: 12, tr: 12, br: 12, bl: 12 },
      borderThickness: frameStyle === 'gold-leaf' ? 4 : 2,
      borderColor: frameStyle === 'gold-leaf' ? '#D97706' : '#E2E8F0',
      frameStyle,
      caption: frameStyle.includes('polaroid') ? 'Memory' : '',
      effects: { ...DEFAULT_EFFECTS },
    };
    onUpdatePage((pg) => ({ ...pg, cells: [...pg.cells, cell] }));
    setSelectedCellIds([cell.id]);
    setSelectedTextId(null);
    setSelectedStickerId(null);
  };

  const handleUpdateCanvasSize = (
    w: number,
    h: number,
    unit: UnitType,
    dpi: DpiSetting,
    presetId = 'custom'
  ) => {
    const pixelWidth = Math.max(100, convertToPixels(w, unit, dpi));
    const pixelHeight = Math.max(100, convertToPixels(h, unit, dpi));
    onUpdatePage((pg) => ({
      ...pg,
      canvas: { width: w, height: h, unit, dpi, pixelWidth, pixelHeight, presetId },
    }));
  };

  const handleSetOrientation = (orient: 'portrait' | 'landscape' | 'square') => {
    const cur = page.canvas;
    if (orient === 'square') {
      const m = Math.max(cur.width, cur.height);
      handleUpdateCanvasSize(m, m, cur.unit, cur.dpi, 'custom');
    } else if (orient === 'portrait') {
      const w = Math.min(cur.width, cur.height);
      const h = Math.max(cur.width, cur.height);
      handleUpdateCanvasSize(w, h, cur.unit, cur.dpi, 'custom');
    } else {
      const w = Math.max(cur.width, cur.height);
      const h = Math.min(cur.width, cur.height);
      handleUpdateCanvasSize(w, h, cur.unit, cur.dpi, 'custom');
    }
  };

  const handleRenderAndTransfer = async (target: 'collage' | 'video') => {
    setBusyTransfer(target);
    try {
      const canvas = await renderCollageToCanvas(page, photos, {
        targetWidth: Math.min(2400, page.canvas.pixelWidth),
        targetHeight: Math.min(2400, page.canvas.pixelHeight),
        useHighResOriginals: true,
      });
      if (target === 'collage') {
        await onSendDesignToCollage(canvas, page.name || 'Scratch Design');
      } else {
        await onSendDesignToVideo(canvas, page.name || 'Scratch Design');
      }
    } finally {
      setBusyTransfer(null);
    }
  };

  const handleFetchFontPairings = async () => {
    setLoadingFontPairings(true);
    try {
      if (defaultAiEngine === 'local' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        setFontPairings(getOfflineFontPairings(language));
        return;
      }
      const res = await postAiJson<{ pairings?: FontPairingSuggestion[] }>('/api/ai', {
        action: 'ai-font-pair',
        prompt: fontPairingTopic,
        targetLang: language,
      });
      if (Array.isArray(res.pairings) && res.pairings.length > 0) {
        setFontPairings(res.pairings);
      } else {
        setFontPairings(getOfflineFontPairings(language));
      }
    } catch {
      setFontPairings(getOfflineFontPairings(language));
    } finally {
      setLoadingFontPairings(false);
    }
  };

  const handleApplyFontPairing = (pair: FontPairingSuggestion) => {
    const hFont = allFonts.find((f) => f.id === pair.headingFontId)?.family || allFonts[0]?.family;
    const bFont = allFonts.find((f) => f.id === pair.bodyFontId)?.family || allFonts[1]?.family;
    onUpdatePage((pg) => {
      if (pg.texts.length === 0) {
        return {
          ...pg,
          texts: [
            makeTextItem({
              text: language === 'ne' ? 'मुख्य शीर्षक' : 'Featured Headline',
              y: 0.42,
              fontSize: 64,
              bold: true,
              fontFamily: hFont || 'Outfit, sans-serif',
              color: pair.accentColor,
            }),
            makeTextItem({
              text: language === 'ne' ? 'सुन्दर विवरण यहाँ लेख्नुहोस्' : 'Clean supporting subtitle line',
              y: 0.56,
              fontSize: 28,
              fontFamily: bFont || 'Plus Jakarta Sans, sans-serif',
              color: '#334155',
            }),
          ],
        };
      }
      const sortedBySize = [...pg.texts].sort((a, b) => b.fontSize - a.fontSize);
      const largestId = sortedBySize[0]?.id;
      return {
        ...pg,
        texts: pg.texts.map((tx) =>
          tx.id === largestId
            ? { ...tx, fontFamily: hFont || tx.fontFamily }
            : { ...tx, fontFamily: bFont || tx.fontFamily }
        ),
      };
    });
  };

  const handleGenerateAiVectorSvg = async () => {
    if (!aiVectorPrompt.trim()) return;
    setBusyAiStudio(true);
    try {
      let svgMarkup: string;
      let title: string;
      try {
        if (defaultAiEngine === 'local' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
          throw new Error('offline');
        }
        const data = await postAiJson<{ svg?: string; title?: string }>('/api/ai', {
          action: 'ai-svg-asset',
          prompt: aiVectorPrompt.trim(),
          category: 'sticker',
        });
        if (!data.svg) throw new Error('empty');
        svgMarkup = data.svg;
        title = data.title || aiVectorPrompt.trim().slice(0, 28);
      } catch {
        const fb = buildOfflineProceduralSvg(aiVectorPrompt.trim());
        svgMarkup = fb.svg;
        title = fb.title;
      }

      const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const st: StickerOverlay = {
        id: uid('stk'),
        shape: 'logo',
        label: title,
        imageUrl: url,
        x: 0.5,
        y: 0.5,
        size: 0.28,
        color: '#2563EB',
        opacity: 100,
        rotation: 0,
        visible: true,
      };
      onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
      setSelectedStickerId(st.id);
      onAddAiGeneratedMedia({
        id: uid('media'),
        name: `${title}.svg`,
        kind: 'svg',
        mimeType: 'image/svg+xml',
        size: blob.size,
        url,
        thumbUrl: url,
        width: 1000,
        height: 1000,
        blob,
      });
    } finally {
      setBusyAiStudio(false);
    }
  };

  const handleAiSmartLayout = async () => {
    setBusyAiStudio(true);
    try {
      const targetFrames = Math.max(1, page.cells.length || Math.min(4, photos.length || 2));
      const ratio = page.canvas.pixelWidth / Math.max(1, page.canvas.pixelHeight);
      let res: {
        layoutName: string;
        rationale: string;
        frames: { x: number; y: number; w: number; h: number }[];
        headlinePos?: { x: number; y: number };
      };
      try {
        if (defaultAiEngine === 'local' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
          throw new Error('offline');
        }
        res = await postAiJson('/api/ai', {
          action: 'ai-layout-suggest',
          elementCount: targetFrames,
          canvasRatio: ratio,
          prompt: aiLayoutGoal,
        });
      } catch {
        res = getOfflineSmartLayout(targetFrames, ratio);
      }

      onUpdatePage((pg) => {
        let nextCells = [...pg.cells];
        if (nextCells.length === 0) {
          nextCells = res.frames.map((fr, idx) => ({
            id: uid('cell'),
            name: `AI Frame ${idx + 1}`,
            photoId: photos[idx]?.id || null,
            x: fr.x,
            y: fr.y,
            w: fr.w,
            h: fr.h,
            zIndex: idx + 1,
            locked: false,
            visible: true,
            fitMode: 'fill',
            zoom: 1,
            panX: 0,
            panY: 0,
            rotation: 0,
            flipX: false,
            flipY: false,
            margin: 0,
            cellShape: 'rounded',
            cornerStyle: 'rounded',
            cornerRadius: 12,
            individualCorners: { tl: 12, tr: 12, br: 12, bl: 12 },
            borderThickness: 0,
            borderColor: '#FFFFFF',
            frameStyle: 'none',
            effects: { ...DEFAULT_EFFECTS },
          }));
        } else {
          nextCells = nextCells.map((c, idx) => {
            if (c.locked) return c;
            const fr = res.frames[idx % res.frames.length];
            return { ...c, x: fr.x, y: fr.y, w: fr.w, h: fr.h };
          });
        }
        const nextTexts =
          res.headlinePos && pg.texts.length > 0
            ? pg.texts.map((tx, idx) =>
                idx === 0 && !tx.locked
                  ? { ...tx, x: res.headlinePos!.x, y: res.headlinePos!.y }
                  : tx
              )
            : pg.texts;
        return { ...pg, cells: nextCells, texts: nextTexts };
      });
      setAiLayoutFeedback(`${res.layoutName}: ${res.rationale}`);
    } finally {
      setBusyAiStudio(false);
    }
  };

  const handleAiDesignCritique = async () => {
    setBusyAiStudio(true);
    try {
      const summary = `${page.canvas.pixelWidth}x${page.canvas.pixelHeight}px, ${page.cells.length} photo frames, ${page.texts.length} text objects, ${page.stickers.length} vector shapes, bg=${page.background.type}(${page.background.color1})`;
      try {
        if (defaultAiEngine === 'local' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
          throw new Error('offline');
        }
        const res = await postAiJson<{
          headlineTip: string;
          paletteHex: string[];
          recommendations: string[];
        }>('/api/ai', {
          action: 'ai-design-recommend',
          designSummary: summary,
          targetLang: language,
        });
        setAiRecommendations(res);
      } catch {
        setAiRecommendations(
          getOfflineDesignRecommendations(page.cells.length + page.texts.length + page.stickers.length)
        );
      }
    } finally {
      setBusyAiStudio(false);
    }
  };

  const printPrep = page.printPrep || {
    bleedMm: 3,
    safeMarginMm: 6,
    showBleed: false,
    showCropMarks: false,
    showSafeMargin: false,
    cmykSoftProof: false,
    showRulers: true,
    showGrid: false,
  };

  const updatePrintPrep = (patch: Partial<NonNullable<CollagePage['printPrep']>>) => {
    onUpdatePage((pg) => ({
      ...pg,
      printPrep: { ...(pg.printPrep || printPrep), ...patch },
    }));
  };

  const updateSelectedEffects = (patch: Partial<CollageCell['effects']>) => {
    if (!selectedCell) return;
    onUpdatePage((pg) => ({
      ...pg,
      cells: pg.cells.map((c) =>
        c.id === selectedCell.id ? { ...c, effects: { ...c.effects, ...patch } } : c
      ),
    }));
  };

  const hasAnySelection = Boolean(selectedCell || selectedText || selectedSticker);
  const selectedIsLocked = Boolean(
    selectedText?.locked || selectedSticker?.locked || selectedCell?.locked
  );
  const selectedIsHidden =
    selectedText?.visible === false ||
    selectedSticker?.visible === false ||
    selectedCell?.visible === false;

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 relative overflow-hidden ${
        stageFullscreen ? 'fixed inset-0 z-[75] bg-slate-100 dark:bg-slate-950' : ''
      }`}
    >
      {/* Studio Workspace Command Header: Project Manager + One-Click Actions */}
      <div className="hc-panel h-11 shrink-0 border-b px-2.5 flex items-center justify-between gap-2 z-20">
        {/* Left: Left Panel Toggle + Project Name & Manager Popover */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setLeftCollapsed((v) => !v)}
            className="m3-morph-btn hidden lg:inline-flex items-center justify-center w-7 h-7 hc-soft border cursor-pointer hover:opacity-85"
            title={leftCollapsed ? 'Expand Studio Panels' : 'Collapse Studio Panels'}
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>

          <div className="relative flex items-center gap-1">
            <input
              type="text"
              value={projectName}
              onChange={(e) => onRenameProject?.(e.target.value)}
              aria-label="Project Name"
              className="w-32 sm:w-44 px-2.5 py-1 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-700 bg-transparent focus:border-blue-500 outline-none truncate"
            />
            <button
              type="button"
              onClick={() => setProjectMenuOpen((v) => !v)}
              className="m3-morph-btn hc-soft border inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
            >
              <FolderOpen className="w-3 h-3" />
              <span className="hidden sm:inline">Projects</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            <AnimatePresence>
            {projectMenuOpen && (
              <motion.div
                {...m3MenuSurface}
                className="hc-panel absolute left-0 top-9 z-50 w-72 rounded-[24px] border shadow-2xl p-3 space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onNewProject?.();
                      setProjectMenuOpen(false);
                    }}
                    className="m3-morph-btn hc-soft border flex items-center gap-1 px-2.5 py-1.5 font-semibold cursor-pointer hover:border-blue-500"
                  >
                    <FilePlus2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>New Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNewBlankProject?.();
                      setProjectMenuOpen(false);
                    }}
                    className="m3-morph-btn hc-soft border flex items-center gap-1 px-2.5 py-1.5 font-semibold cursor-pointer hover:border-blue-500"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Blank Canvas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveProjectNow?.();
                      setProjectMenuOpen(false);
                    }}
                    className="m3-morph-btn hc-accent-bg flex items-center justify-center gap-1 px-2.5 py-1.5 font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateProjectById?.('current');
                      setProjectMenuOpen(false);
                    }}
                    className="m3-morph-btn hc-soft border flex items-center justify-center gap-1 px-2.5 py-1.5 font-semibold cursor-pointer"
                  >
                    <CopyPlus className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                  <input
                    type="text"
                    value={saveAsInput}
                    onChange={(e) => setSaveAsInput(e.target.value)}
                    placeholder="Save As project name..."
                    className="flex-1 px-2.5 py-1 text-[11px] rounded-full border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nm = saveAsInput.trim() || `${projectName} Copy`;
                      onSaveAsProject?.(nm);
                      setSaveAsInput('');
                      setProjectMenuOpen(false);
                    }}
                    className="m3-morph-btn px-2.5 py-1 text-[11px] font-semibold bg-blue-600 text-white cursor-pointer"
                  >
                    Save As
                  </button>
                </div>

                {savedProjects.length > 0 && (
                  <div className="pt-1 border-t border-slate-200 dark:border-slate-700 max-h-44 overflow-y-auto space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Saved Local Projects ({savedProjects.length})
                    </p>
                    {savedProjects.map((pr) => (
                      <div
                        key={pr.id}
                        className="flex items-center justify-between gap-1 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onLoadProjectById?.(pr.id);
                            setProjectMenuOpen(false);
                          }}
                          className="flex-1 text-left truncate cursor-pointer"
                        >
                          <span className="font-semibold block truncate">{pr.name}</span>
                          <span className="text-[10px] text-slate-400">
                            {pr.designPageCount} canvases · {pr.photoCount} photos
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProjectById?.(pr.id)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete saved project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center: One-Click Quick Action Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <div className="m3-split-group">
            <button
              type="button"
              disabled={!hasAnySelection}
              onClick={handleCopySelected}
              title="Copy selected layer"
              className="m3-split-lead hc-soft border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3 h-3" />
              <span className="hidden xl:inline">Copy</span>
            </button>
            <button
              type="button"
              disabled={!clipboard}
              onClick={handlePasteClipboard}
              title="Paste copied layer"
              className="m3-split-mid hc-soft border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Clipboard className="w-3 h-3" />
              <span className="hidden xl:inline">Paste</span>
            </button>
            <button
              type="button"
              disabled={!hasAnySelection}
              onClick={handleDuplicateSelected}
              title="Duplicate selected layer"
              className="m3-split-trail hc-soft border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <CopyPlus className="w-3 h-3" />
              <span className="hidden xl:inline">Duplicate</span>
            </button>
          </div>

          <div className="m3-split-group">
            <button
              type="button"
              disabled={!hasAnySelection && groupCheckedIds.length === 0}
              onClick={handleToggleGroupSelected}
              title={selectedGroupId ? 'Ungroup elements' : 'Group selected element(s)'}
              className={`m3-split-lead border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap ${
                selectedGroupId ? 'hc-accent-bg' : 'hc-soft'
              }`}
            >
              {selectedGroupId ? <Ungroup className="w-3 h-3" /> : <Group className="w-3 h-3" />}
              <span className="hidden xl:inline">{selectedGroupId ? 'Ungroup' : 'Group'}</span>
            </button>
            <button
              type="button"
              disabled={!hasAnySelection}
              onClick={handleToggleLockSelected}
              title="Lock / Unlock element"
              className={`m3-split-mid border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap ${
                selectedIsLocked ? 'bg-amber-500 text-white border-amber-500' : 'hc-soft'
              }`}
            >
              {selectedIsLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            </button>
            <button
              type="button"
              disabled={!hasAnySelection}
              onClick={handleToggleHideSelected}
              title="Hide / Show element"
              className="m3-split-mid hc-soft border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              {selectedIsHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
            <button
              type="button"
              disabled={!hasAnySelection}
              onClick={handleResetSelected}
              title="Reset effects & transforms"
              className="m3-split-mid hc-soft border px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={!hasAnySelection}
              onClick={handleDeleteSelected}
              title="Delete selected layer"
              className="m3-split-trail hc-soft border px-2 py-1 text-[11px] font-semibold text-red-600 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => {
              const targetPhotoId = selectedPhoto?.id || photos[0]?.id || '';
              if (targetPhotoId) onOpenPhotoEditor?.(targetPhotoId, selectedCell?.id);
              else setActiveTab('photo');
            }}
            className="m3-morph-btn hc-soft border px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-blue-500 whitespace-nowrap"
          >
            <Crop className="w-3 h-3 text-blue-600" />
            <span className="hidden md:inline">Photo Studio</span>
          </button>
        </div>

        {/* Right: Cross-studio transfer + Fullscreen + Right Collapse */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={busyTransfer !== null}
            onClick={() => void handleRenderAndTransfer('collage')}
            className="m3-morph-btn hc-soft border hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Grid className="w-3 h-3 hc-accent-text" />
            <span>{t.designSendCollage}</span>
          </button>
          <button
            type="button"
            disabled={busyTransfer !== null}
            onClick={() => void handleRenderAndTransfer('video')}
            className="m3-morph-btn hc-soft border hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Film className="w-3 h-3 text-violet-600" />
            <span>{t.designSendVideo}</span>
          </button>
          <button
            type="button"
            onClick={() => setStageFullscreen((v) => !v)}
            title={stageFullscreen ? 'Exit Fullscreen Editing' : 'Fullscreen Editing'}
            className="m3-morph-btn hc-soft border w-7 h-7 inline-flex items-center justify-center cursor-pointer hover:opacity-85"
          >
            {stageFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setRightCollapsed((v) => !v)}
            className="m3-morph-btn hidden lg:inline-flex items-center justify-center w-7 h-7 hc-soft border cursor-pointer hover:opacity-85"
            title={rightCollapsed ? 'Expand Properties Inspector' : 'Collapse Properties Inspector'}
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden">
        {/* Mobile Backdrop */}
        <AnimatePresence>
          {(mobileLeftOpen || mobileRightOpen) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                setMobileLeftOpen(false);
                setMobileRightOpen(false);
              }}
              className="lg:hidden fixed inset-0 top-12 sm:top-14 bottom-13 z-30 bg-slate-950/40 backdrop-blur-xs"
            />
          )}
        </AnimatePresence>

        {/* Left 12-Studio Panel */}
        {!stageFullscreen && !leftCollapsed && (
          <div
            className={`max-lg:fixed max-lg:top-12 sm:max-lg:top-14 max-lg:bottom-13 max-lg:left-0 max-lg:z-40 max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-200 max-lg:ease-out flex shrink-0 lg:static lg:h-full ${
              mobileLeftOpen
                ? 'max-lg:translate-x-0'
                : 'max-lg:-translate-x-full max-lg:pointer-events-none lg:translate-x-0'
            }`}
          >
            <aside className="hc-panel h-full flex bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 shrink-0">
              {/* 12 Studio Icon Rail */}
              <nav className="hc-rail w-16 bg-slate-50 dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 flex flex-col items-center py-2 gap-1 overflow-y-auto no-scrollbar">
                {filteredSections.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        if (item.id === 'vector' && drawTool === 'select') {
                          selectDrawTool('pen');
                        } else if (item.id !== 'vector' && drawTool !== 'select') {
                          setDrawTool('select');
                        }
                      }}
                      title={item.label}
                      className={`m3-morph-tile relative w-13 py-1.5 flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors cursor-pointer shrink-0 ${
                        active
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="design-rail-pill"
                          transition={M3_SPRING_FAST_SPATIAL}
                          className="hc-accent-bg absolute inset-0 rounded-2xl shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{item.icon}</span>
                      <span className="truncate max-w-[48px] relative z-10">{item.shortLabel}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Expandable Searchable Tool Content Drawer */}
              <div className="w-72 sm:w-80 h-full flex flex-col min-h-0">
                {/* Searchable Studio Filter Input */}
                <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
                  <div className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                    <input
                      type="text"
                      value={toolSearch}
                      onChange={(e) => setToolSearch(e.target.value)}
                      placeholder="Search studios, tools, print, fonts..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 focus:border-blue-500 outline-none"
                    />
                    {toolSearch && (
                      <button
                        type="button"
                        onClick={() => setToolSearch('')}
                        className="absolute right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5">
                  <AnimatePresence mode="wait">
                  <motion.div key={activeTab} {...m3PanelSwap} className="space-y-4">
                  {/* 1. ASSETS & TEMPLATES STUDIO */}
                  {activeTab === 'assets' && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          Assets &amp; Templates Studio
                        </h2>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Start from scratch or drag any vector, badge, texture, or media onto the stage.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Scratch Canvas Starters
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['blank', 'Blank Canvas', 'Empty white stage'],
                              ['quote', 'Aurora Poster', 'Glass card + pill'],
                              ['nepali-festival', 'नेपाली शुभकामना', 'Gold arch + Hindi/NE'],
                              ['wedding', 'Wedding Invite', 'Ivory & gold leaf'],
                              ['business', 'Brand Hero', 'Tech showcase'],
                              ['polaroid-note', 'Polaroid Tape', 'Film + tape + note'],
                            ] as const
                          ).map(([id, title, desc]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => applyScratchStarter(id)}
                              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 bg-slate-50/70 dark:bg-slate-800/50 text-left cursor-pointer transition-colors"
                            >
                              <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                                {title}
                              </p>
                              <p className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                                {desc}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>

                      <AssetsLibraryDrawer
                        mediaAssets={mediaAssets}
                        folders={assetFolders}
                        onCreateFolder={onCreateAssetFolder}
                        onDeleteFolder={onDeleteAssetFolder}
                        onAssignAssetFolder={onAssignAssetFolder}
                        onUploadMediaFiles={onUploadMediaFiles}
                        onUploadCustomFont={onUploadCustomFont}
                        onDeleteMediaAsset={onDeleteMediaAsset}
                        onAddSvgToCanvas={(asset) => {
                          selectDrawTool('select');
                          const st: StickerOverlay = {
                            id: uid('stk'),
                            shape: 'logo',
                            x: 0.5,
                            y: 0.5,
                            size: 0.3,
                            color: '#2563EB',
                            opacity: 100,
                            rotation: 0,
                            imageUrl: asset.url,
                            label: asset.title,
                            visible: true,
                          };
                          onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
                          setSelectedStickerId(st.id);
                        }}
                        onApplyBackgroundPreset={(bg) =>
                          onUpdatePage((pg) => ({ ...pg, background: { ...pg.background, ...bg } }))
                        }
                        onAddMediaToCanvas={(asset) => {
                          if (asset.kind === 'image' || asset.kind === 'svg') {
                            const st: StickerOverlay = {
                              id: uid('stk'),
                              shape: 'logo',
                              x: 0.5,
                              y: 0.5,
                              size: 0.34,
                              color: '#2563EB',
                              opacity: 100,
                              rotation: 0,
                              imageUrl: asset.url,
                              label: asset.name,
                              visible: true,
                            };
                            onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
                            setSelectedStickerId(st.id);
                          }
                        }}
                        onAddAiGeneratedMedia={onAddAiGeneratedMedia}
                        t={t}
                      />
                    </div>
                  )}

                  {/* 2. TEXT STUDIO */}
                  {activeTab === 'text' && (
                    <div className="space-y-3">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Text Studio &amp; Voice Typing
                      </h2>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const tx = makeTextItem({
                              text: 'Bold Headline',
                              fontSize: 68,
                              bold: true,
                              y: 0.32,
                            });
                            onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, tx] }));
                            setSelectedTextId(tx.id);
                          }}
                          className="py-2 px-2 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                        >
                          + Headline
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const tx = makeTextItem({
                              text: 'Supporting Subheading',
                              fontSize: 36,
                              y: 0.52,
                            });
                            onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, tx] }));
                            setSelectedTextId(tx.id);
                          }}
                          className="py-2 px-2 text-xs font-semibold rounded-lg hc-soft border cursor-pointer"
                        >
                          + Subheading
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const tx = makeTextItem({
                              text: 'हार्दिक शुभकामना',
                              fontFamily: 'var(--font-nepali), "Noto Sans Devanagari", sans-serif',
                              fontSize: 56,
                              color: '#DC2626',
                              bold: true,
                              y: 0.45,
                            });
                            onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, tx] }));
                            setSelectedTextId(tx.id);
                          }}
                          className="col-span-2 py-2 px-2 text-xs font-bold rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 cursor-pointer"
                        >
                          + नेपाली / हिन्दी Devanagari Text
                        </button>
                      </div>

                      {selectedText ? (
                        <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <textarea
                            rows={3}
                            value={selectedText.text}
                            onChange={(e) => {
                              const converted = applyPhoneticOnChange(e.target.value, phoneticMode);
                              onUpdatePage((pg) => ({
                                ...pg,
                                texts: pg.texts.map((tx) =>
                                  tx.id === selectedText.id ? { ...tx, text: converted } : tx
                                ),
                              }));
                            }}
                            placeholder="Type English, Nepali, or Hindi..."
                            className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />

                          <MultilingualTextTool
                            value={selectedText.text}
                            onChange={(nextVal) =>
                              onUpdatePage((pg) => ({
                                ...pg,
                                texts: pg.texts.map((tx) =>
                                  tx.id === selectedText.id ? { ...tx, text: nextVal } : tx
                                ),
                              }))
                            }
                            typingMode={phoneticMode}
                            onTypingModeChange={setPhoneticMode}
                            t={t}
                          />

                          <div className="grid grid-cols-3 gap-1">
                            {(['left', 'center', 'right'] as const).map((al) => (
                              <button
                                key={al}
                                type="button"
                                onClick={() =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id ? { ...tx, align: al } : tx
                                    ),
                                  }))
                                }
                                className={`py-1 text-[10px] font-semibold rounded border capitalize cursor-pointer ${
                                  selectedText.align === al
                                    ? 'hc-accent-bg'
                                    : 'border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {al}
                              </button>
                            ))}
                          </div>

                          <label className="block text-[11px] font-medium">
                            <div className="flex justify-between">
                              <span>Curved Arc Angle</span>
                              <span className="font-mono">{selectedText.curveAngle ?? 0}°</span>
                            </div>
                            <input
                              type="range"
                              min={-160}
                              max={160}
                              value={selectedText.curveAngle ?? 0}
                              onChange={(e) =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  texts: pg.texts.map((tx) =>
                                    tx.id === selectedText.id
                                      ? { ...tx, curveAngle: Number(e.target.value) }
                                      : tx
                                  ),
                                }))
                              }
                              className="w-full accent-blue-600 mt-1"
                            />
                          </label>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-[10px] font-medium">
                              Tracking ({selectedText.letterSpacing}px)
                              <input
                                type="range"
                                min={-4}
                                max={24}
                                value={selectedText.letterSpacing}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id
                                        ? { ...tx, letterSpacing: Number(e.target.value) }
                                        : tx
                                    ),
                                  }))
                                }
                                className="w-full mt-1"
                              />
                            </label>
                            <label className="text-[10px] font-medium">
                              Line Height ({selectedText.lineHeight})
                              <input
                                type="range"
                                min={0.8}
                                max={2.5}
                                step={0.05}
                                value={selectedText.lineHeight}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id
                                        ? { ...tx, lineHeight: Number(e.target.value) }
                                        : tx
                                    ),
                                  }))
                                }
                                className="w-full mt-1"
                              />
                            </label>
                          </div>

                          <RgbHexColorControl
                            label="Text Fill Color"
                            value={selectedText.color}
                            onChange={(hex) =>
                              onUpdatePage((pg) => ({
                                ...pg,
                                texts: pg.texts.map((tx) =>
                                  tx.id === selectedText.id ? { ...tx, color: hex } : tx
                                ),
                              }))
                            }
                          />

                          <label className="flex items-center justify-between text-[11px] font-medium cursor-pointer">
                            <span>Gradient Text Fill</span>
                            <input
                              type="checkbox"
                              checked={Boolean(selectedText.gradientEnabled)}
                              onChange={(e) =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  texts: pg.texts.map((tx) =>
                                    tx.id === selectedText.id
                                      ? {
                                          ...tx,
                                          gradientEnabled: e.target.checked,
                                          gradientColor2: tx.gradientColor2 || '#EC4899',
                                        }
                                      : tx
                                  ),
                                }))
                              }
                            />
                          </label>
                          {selectedText.gradientEnabled && (
                            <RgbHexColorControl
                              label="Text Gradient End"
                              value={selectedText.gradientColor2 || '#EC4899'}
                              onChange={(hex) =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  texts: pg.texts.map((tx) =>
                                    tx.id === selectedText.id ? { ...tx, gradientColor2: hex } : tx
                                  ),
                                }))
                              }
                            />
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Click any text box on canvas to edit without shifting any other element or frame.
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. TYPOGRAPHY STUDIO */}
                  {activeTab === 'typography' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          Typography Studio
                        </h2>
                        <button
                          type="button"
                          onClick={() => fontInputRef.current?.click()}
                          className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          + Upload Font
                        </button>
                        <input
                          ref={fontInputRef}
                          type="file"
                          accept=".ttf,.otf,.woff,.woff2"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void onUploadCustomFont(f);
                            e.target.value = '';
                          }}
                        />
                      </div>

                      {/* Script Category Pills */}
                      <div className="flex flex-wrap gap-1">
                        {['All', 'Devanagari', 'Serif', 'Sans', 'Display', 'Script', 'Mono'].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setFontCategoryFilter(cat)}
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded border cursor-pointer ${
                              fontCategoryFilter === cat
                                ? 'hc-accent-bg'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>

                      <div className="max-h-44 overflow-y-auto space-y-1 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                        {filteredFonts.map((f) => {
                          const isCurrent = selectedText?.fontFamily === f.family;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                if (selectedText) {
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id ? { ...tx, fontFamily: f.family } : tx
                                    ),
                                  }));
                                } else {
                                  const tx = makeTextItem({
                                    text:
                                      f.category === 'Devanagari'
                                        ? 'सुन्दर अक्षर नमुना'
                                        : 'Editorial Specimen',
                                    fontFamily: f.family,
                                    fontSize: 52,
                                  });
                                  onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, tx] }));
                                  setSelectedTextId(tx.id);
                                }
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'hc-accent-bg font-bold'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                              style={{ fontFamily: f.family }}
                            >
                              {f.label}
                            </button>
                          );
                        })}
                      </div>

                      {selectedText && (
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                          <p className="text-[11px] font-bold">Outlines &amp; Shadows</p>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-[10px]">
                              Size ({selectedText.fontSize}px)
                              <input
                                type="range"
                                min={14}
                                max={220}
                                value={selectedText.fontSize}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id
                                        ? { ...tx, fontSize: Number(e.target.value) }
                                        : tx
                                    ),
                                  }))
                                }
                                className="w-full"
                              />
                            </label>
                            <label className="text-[10px]">
                              Outline ({selectedText.strokeWidth}px)
                              <input
                                type="range"
                                min={0}
                                max={14}
                                value={selectedText.strokeWidth}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id
                                        ? { ...tx, strokeWidth: Number(e.target.value) }
                                        : tx
                                    ),
                                  }))
                                }
                                className="w-full"
                              />
                            </label>
                            <label className="text-[10px]">
                              Shadow ({selectedText.shadowBlur}px)
                              <input
                                type="range"
                                min={0}
                                max={40}
                                value={selectedText.shadowBlur}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id
                                        ? { ...tx, shadowBlur: Number(e.target.value) }
                                        : tx
                                    ),
                                  }))
                                }
                                className="w-full"
                              />
                            </label>
                            <label className="text-[10px] flex items-center justify-between pt-2">
                              <span>Outline Color</span>
                              <input
                                type="color"
                                value={selectedText.strokeColor}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id
                                        ? { ...tx, strokeColor: e.target.value }
                                        : tx
                                    ),
                                  }))
                                }
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      {/* AI Smart Font Pairing */}
                      <div className="p-2.5 rounded-xl border border-violet-200 dark:border-violet-800/60 bg-violet-50/40 dark:bg-violet-950/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-violet-800 dark:text-violet-200">
                            Smart Font Pairing
                          </span>
                          <button
                            type="button"
                            disabled={loadingFontPairings}
                            onClick={() => void handleFetchFontPairings()}
                            className="px-2 py-1 text-[10px] font-semibold rounded-md bg-violet-600 text-white cursor-pointer"
                          >
                            {loadingFontPairings ? '...' : 'Suggest'}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={fontPairingTopic}
                          onChange={(e) => setFontPairingTopic(e.target.value)}
                          placeholder="Poster theme (Wedding, Tech, Festival...)"
                          className="w-full px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <div className="space-y-1.5">
                          {fontPairings.map((pair, idx) => (
                            <button
                              key={`${pair.title}_${idx}`}
                              type="button"
                              onClick={() => handleApplyFontPairing(pair)}
                              className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-violet-500 text-left cursor-pointer"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold">{pair.title}</span>
                                <span
                                  className="w-3 h-3 rounded-full border"
                                  style={{ backgroundColor: pair.accentColor }}
                                />
                              </div>
                              <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                                {pair.rationale}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4. PHOTO EDITING STUDIO */}
                  {activeTab === 'photo' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          Photo Editing Studio
                        </h2>
                        <button
                          type="button"
                          onClick={onLoadSamples}
                          className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          + Samples
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="py-2 px-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload</span>
                        </button>
                        <button
                          type="button"
                          disabled={photos.length === 0 && !selectedPhoto}
                          onClick={() => {
                            const pid = selectedPhoto?.id || photos[0]?.id;
                            if (pid) onOpenPhotoEditor?.(pid, selectedCell?.id);
                          }}
                          className="py-2 px-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          <span>Pro Photo Studio</span>
                        </button>
                      </div>
                      <input
                        ref={photoInputRef}
                        type="file"
                        multiple
                        accept="image/*,.tif,.tiff"
                        className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length > 0) onFilesSelected(files);
                          e.target.value = '';
                        }}
                      />

                      {selectedCell && selectedPhoto && (
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                          <p className="text-[11px] font-bold">Quick Retouch ({selectedPhoto.name})</p>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenPhotoEditor?.(selectedPhoto.id, selectedCell.id)}
                              className="col-span-2 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white cursor-pointer"
                            >
                              Open Full Layer &amp; Mask Editor
                            </button>
                            <button
                              type="button"
                              disabled={isProcessingPhoto}
                              onClick={() =>
                                void onRemovePhotoBg(
                                  selectedPhoto.id,
                                  defaultAiEngine,
                                  'subject-contrast',
                                  36,
                                  '#FFFFFF'
                                )
                              }
                              className="py-1.5 text-[11px] font-semibold rounded-lg border border-slate-300 dark:border-slate-600 hover:border-blue-500 cursor-pointer"
                            >
                              {isProcessingPhoto ? '...' : 'Remove BG'}
                            </button>
                            <button
                              type="button"
                              disabled={isProcessingPhoto}
                              onClick={() => void onEnhancePhoto(selectedPhoto.id, defaultAiEngine)}
                              className="py-1.5 text-[11px] font-semibold rounded-lg border border-slate-300 dark:border-slate-600 hover:border-blue-500 cursor-pointer"
                            >
                              {isProcessingPhoto ? '...' : 'Auto Enhance'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenCropModal(selectedCell.id)}
                              className="py-1.5 text-[11px] font-semibold rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer"
                            >
                              Crop / Ratio
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  cells: pg.cells.map((c) =>
                                    c.id === selectedCell.id
                                      ? { ...c, fitMode: c.fitMode === 'fill' ? 'fit' : 'fill' }
                                      : c
                                  ),
                                }))
                              }
                              className="py-1.5 text-[11px] font-semibold rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer"
                            >
                              Mode: {selectedCell.fitMode === 'fill' ? 'Fill' : 'Fit PNG'}
                            </button>
                          </div>

                          <div className="pt-1 border-t border-slate-200 dark:border-slate-700 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-slate-400">
                              Frame Shape Mask
                            </span>
                            <div className="grid grid-cols-3 gap-1">
                              {CELL_SHAPES.slice(0, 12).map((sh) => (
                                <button
                                  key={sh.id}
                                  type="button"
                                  onClick={() =>
                                    onUpdatePage((pg) => ({
                                      ...pg,
                                      cells: pg.cells.map((c) =>
                                        c.id === selectedCell.id ? { ...c, cellShape: sh.id } : c
                                      ),
                                    }))
                                  }
                                  className={`py-1 text-[10px] rounded border cursor-pointer ${
                                    selectedCell.cellShape === sh.id
                                      ? 'hc-accent-bg font-bold'
                                      : 'border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {sh.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {photos.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5">
                          {photos.map((p) => (
                            <div
                              key={p.id}
                              className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700"
                            >
                              <img
                                src={p.thumbUrl}
                                alt={p.name}
                                className="w-full h-20 object-cover bg-slate-100"
                              />
                              <div className="flex border-t border-slate-200 dark:border-slate-700">
                                <button
                                  type="button"
                                  onClick={() => addPhotoCellLayer(p.id, 'none')}
                                  className="flex-1 py-1 text-[10px] font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                                >
                                  + Place
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenPhotoEditor?.(p.id)}
                                  className="px-2 py-1 text-[10px] font-semibold border-l border-slate-200 dark:border-slate-700 text-indigo-600 cursor-pointer"
                                >
                                  Edit
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => addPhotoCellLayer(null, 'gold-leaf')}
                        className="w-full py-2 px-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs font-semibold cursor-pointer"
                      >
                        + Add Empty Frame Placeholder
                      </button>
                    </div>
                  )}

                  {/* 5. COLOR CORRECTION STUDIO */}
                  {activeTab === 'color' && (
                    <div className="space-y-3">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Color Correction Studio
                      </h2>
                      {selectedCell ? (
                        <>
                          <div className="grid grid-cols-2 gap-1.5">
                            {PHOTO_STYLE_PRESETS.map((pr) => (
                              <button
                                key={pr.id}
                                type="button"
                                onClick={() =>
                                  updateSelectedEffects({ ...pr.patch, stylePreset: pr.id })
                                }
                                className={`p-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                                  selectedCell.effects.stylePreset === pr.id
                                    ? 'hc-accent-bg'
                                    : 'border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {pr.label}
                              </button>
                            ))}
                          </div>

                          <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                            {(
                              [
                                ['brightness', 'Brightness', 50, 150, '%'],
                                ['contrast', 'Contrast', 50, 150, '%'],
                                ['saturation', 'Saturation', 0, 200, '%'],
                                ['vibrance', 'Vibrance', -50, 100, ''],
                                ['clarity', 'Clarity', 0, 100, ''],
                                ['warmth', 'Color Temp', -50, 50, ''],
                                ['sharpness', 'Sharpness', 0, 100, ''],
                                ['vignette', 'Vignette', 0, 100, '%'],
                                ['sepia', 'Sepia', 0, 100, '%'],
                                ['grayscale', 'Mono B&W', 0, 100, '%'],
                                ['opacity', 'Opacity', 10, 100, '%'],
                              ] as [keyof CollageCell['effects'], string, number, number, string][]
                            ).map(([key, label, min, max, suffix]) => {
                              const val = Number(selectedCell.effects[key] ?? 0);
                              return (
                                <label key={key} className="block text-[10.5px] font-medium">
                                  <div className="flex justify-between">
                                    <span>{label}</span>
                                    <span className="font-mono">
                                      {val}
                                      {suffix}
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={min}
                                    max={max}
                                    value={val}
                                    onChange={(e) =>
                                      updateSelectedEffects({ [key]: Number(e.target.value) })
                                    }
                                    className="w-full accent-blue-600"
                                  />
                                </label>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateSelectedEffects({ ...DEFAULT_EFFECTS })}
                              className="py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                            >
                              Reset Color
                            </button>
                            <button
                              type="button"
                              disabled={!selectedPhoto}
                              onClick={() => {
                                if (selectedPhoto) onOpenPhotoEditor?.(selectedPhoto.id, selectedCell.id);
                              }}
                              className="py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white disabled:opacity-40 cursor-pointer"
                            >
                              Curves &amp; Levels →
                            </button>
                          </div>
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Select a photo layer on the artboard to dial brightness, contrast, color temperature, vibrance, clarity, or open interactive RGB Tone Curves.
                        </p>
                      )}
                    </div>
                  )}

                  {/* 6. BACKGROUND STUDIO */}
                  {activeTab === 'background' && (
                    <div className="space-y-3">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {t.designBgTitle}
                      </h2>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['solid', 'Solid'],
                            ['gradient2', '2-Grad'],
                            ['gradient3', '3-Grad'],
                            ['pattern', 'Pattern'],
                            ['texture', 'Texture'],
                            ['transparent', 'PNG Alpha'],
                          ] as const
                        ).map(([tp, lbl]) => (
                          <button
                            key={tp}
                            type="button"
                            onClick={() =>
                              onUpdatePage((pg) => ({
                                ...pg,
                                background: { ...pg.background, type: tp },
                              }))
                            }
                            className={`py-1.5 text-[10px] font-semibold rounded-lg border cursor-pointer ${
                              page.background.type === tp
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      {page.background.type !== 'transparent' && (
                        <RgbHexColorControl
                          label="Primary Background Color"
                          value={page.background.color1}
                          onChange={(hex) =>
                            onUpdatePage((pg) => ({
                              ...pg,
                              background: { ...pg.background, color1: normalizeHexColor(hex) },
                            }))
                          }
                        />
                      )}

                      {(page.background.type === 'gradient2' ||
                        page.background.type === 'gradient3' ||
                        page.background.type === 'pattern') && (
                        <RgbHexColorControl
                          label="Secondary Color"
                          value={page.background.color2}
                          onChange={(hex) =>
                            onUpdatePage((pg) => ({
                              ...pg,
                              background: { ...pg.background, color2: normalizeHexColor(hex) },
                            }))
                          }
                        />
                      )}

                      {page.background.type === 'gradient3' && (
                        <RgbHexColorControl
                          label="Third Gradient Stop"
                          value={page.background.color3}
                          onChange={(hex) =>
                            onUpdatePage((pg) => ({
                              ...pg,
                              background: { ...pg.background, color3: normalizeHexColor(hex) },
                            }))
                          }
                        />
                      )}

                      {page.background.type === 'pattern' && (
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            ['dots', 'grid', 'diagonal', 'checker', 'stripes', 'crosshatch'] as PatternType[]
                          ).map((pt) => (
                            <button
                              key={pt}
                              type="button"
                              onClick={() =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  background: { ...pg.background, patternType: pt },
                                }))
                              }
                              className={`py-1 text-[10px] rounded border capitalize cursor-pointer ${
                                page.background.patternType === pt
                                  ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {pt}
                            </button>
                          ))}
                        </div>
                      )}

                      {page.background.type === 'texture' && (
                        <div className="grid grid-cols-3 gap-1">
                          {(['linen', 'paper', 'grain', 'concrete', 'terrazzo'] as TextureType[]).map(
                            (tx) => (
                              <button
                                key={tx}
                                type="button"
                                onClick={() =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    background: { ...pg.background, textureType: tx },
                                  }))
                                }
                                className={`py-1 text-[10px] rounded border capitalize cursor-pointer ${
                                  page.background.textureType === tx
                                    ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                                    : 'border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {tx}
                              </button>
                            )
                          )}
                        </div>
                      )}

                      <div>
                        <button
                          type="button"
                          onClick={() => bgImgInputRef.current?.click()}
                          className="w-full py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                        >
                          Upload Custom Backdrop Image
                        </button>
                        <input
                          ref={bgImgInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = URL.createObjectURL(f);
                            onUpdatePage((pg) => ({
                              ...pg,
                              background: { ...pg.background, type: 'image', imageUrl: url },
                            }));
                            e.target.value = '';
                          }}
                        />
                      </div>

                      {page.background.type === 'image' && page.background.imageUrl && (
                        <div className="grid grid-cols-2 gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                          <label className="text-[10px]">
                            Zoom ({(page.background.imageScale ?? 1).toFixed(2)}×)
                            <input
                              type="range"
                              min={0.5}
                              max={3}
                              step={0.05}
                              value={page.background.imageScale ?? 1}
                              onChange={(e) =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  background: { ...pg.background, imageScale: Number(e.target.value) },
                                }))
                              }
                              className="w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            Blur ({page.background.imageBlur ?? 0}px)
                            <input
                              type="range"
                              min={0}
                              max={30}
                              value={page.background.imageBlur ?? 0}
                              onChange={(e) =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  background: { ...pg.background, imageBlur: Number(e.target.value) },
                                }))
                              }
                              className="w-full"
                            />
                          </label>
                        </div>
                      )}

                      <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <p className="text-[11px] font-semibold text-slate-500">Quick Theme Backdrops</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {PREMADE_BACKGROUND_PRESETS.slice(0, 8).map((bg) => (
                            <button
                              key={bg.id}
                              type="button"
                              onClick={() =>
                                onUpdatePage((pg) => ({
                                  ...pg,
                                  background: { ...pg.background, ...bg.background },
                                }))
                              }
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left cursor-pointer"
                            >
                              <div className="h-7 rounded" style={{ background: bg.previewCss }} />
                              <span className="block mt-1 text-[10px] font-medium truncate">
                                {bg.title}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 7. VECTOR STUDIO (Brushes + AI SVG) */}
                  {activeTab === 'vector' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          Vector &amp; Freehand Studio
                        </h2>
                        <span className="text-[10px] font-mono text-slate-400">
                          {(page.drawStrokes || []).length} strokes
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            ['select', 'Move', <MousePointer2 key="s" className="w-3.5 h-3.5" />],
                            ['pen', 'Fine Pen', <PenTool key="p" className="w-3.5 h-3.5" />],
                            ['marker', 'Marker', <Brush key="m" className="w-3.5 h-3.5" />],
                            ['highlighter', 'Highlight', <Highlighter key="h" className="w-3.5 h-3.5" />],
                            ['neon', 'Neon', <Sparkles key="n" className="w-3.5 h-3.5" />],
                            ['eraser', 'Eraser', <Eraser key="e" className="w-3.5 h-3.5" />],
                          ] as [StudioDrawTool, string, React.ReactNode][]
                        ).map(([id, label, icon]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => selectDrawTool(id)}
                            className={`p-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                              drawTool === id
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                            }`}
                          >
                            {icon}
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span>Ink Color</span>
                          <input
                            type="color"
                            value={drawColor}
                            onChange={(e) => setDrawColor(e.target.value)}
                            className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {DRAW_COLORS.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setDrawColor(hex)}
                              className={`w-6 h-6 rounded-md border cursor-pointer ${
                                drawColor.toUpperCase() === hex ? 'ring-2 ring-blue-600' : ''
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>

                        <label className="block text-[11px] font-medium">
                          Size ({drawWidth}px)
                          <input
                            type="range"
                            min={2}
                            max={48}
                            value={drawWidth}
                            onChange={(e) => setDrawWidth(Number(e.target.value))}
                            className="w-full accent-blue-600 mt-1"
                          />
                        </label>
                        <label className="block text-[11px] font-medium">
                          Opacity ({drawOpacity}%)
                          <input
                            type="range"
                            min={15}
                            max={100}
                            value={drawOpacity}
                            onChange={(e) => setDrawOpacity(Number(e.target.value))}
                            className="w-full accent-blue-600 mt-1"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!page.drawStrokes || page.drawStrokes.length === 0}
                          onClick={() =>
                            onUpdatePage((pg) => ({
                              ...pg,
                              drawStrokes: (pg.drawStrokes || []).slice(0, -1),
                            }))
                          }
                          className="inline-flex items-center justify-center gap-1 py-2 px-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                          <span>Undo Stroke</span>
                        </button>
                        <button
                          type="button"
                          disabled={!page.drawStrokes || page.drawStrokes.length === 0}
                          onClick={() => onUpdatePage((pg) => ({ ...pg, drawStrokes: [] }))}
                          className="inline-flex items-center justify-center gap-1 py-2 px-2 text-xs font-semibold rounded-lg border border-red-200 text-red-600 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear</span>
                        </button>
                      </div>

                      <div className="p-2.5 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-2">
                        <p className="text-[11px] font-bold">Vector SVG Graphic Generator</p>
                        <input
                          type="text"
                          value={aiVectorPrompt}
                          onChange={(e) => setAiVectorPrompt(e.target.value)}
                          placeholder="Describe custom vector icon or badge..."
                          className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          disabled={busyAiStudio}
                          onClick={() => void handleGenerateAiVectorSvg()}
                          className="w-full py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white cursor-pointer"
                        >
                          {busyAiStudio ? 'Generating...' : 'Create Vector Graphic'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 8. SHAPES & ELEMENTS STUDIO */}
                  {activeTab === 'shapes' && (
                    <div className="space-y-4">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Shapes, Badges &amp; QR Codes
                      </h2>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SHAPE_PALETTE.map((item) => (
                          <button
                            key={item.shape}
                            type="button"
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('text/herecollage-shape', item.shape)}
                            onClick={() => addShapeLayer(item.shape)}
                            className="py-2 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[10px] font-semibold bg-slate-50/70 dark:bg-slate-800/60 cursor-grab"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      {selectedSticker && (
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-bold truncate">
                              {selectedSticker.label || selectedSticker.shape}
                            </p>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((s) =>
                                      s.id === selectedSticker.id ? { ...s, flipX: !s.flipX } : s
                                    ),
                                  }))
                                }
                                className="px-1.5 py-0.5 text-[10px] rounded border cursor-pointer"
                              >
                                Flip H
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((s) =>
                                      s.id === selectedSticker.id ? { ...s, flipY: !s.flipY } : s
                                    ),
                                  }))
                                }
                                className="px-1.5 py-0.5 text-[10px] rounded border cursor-pointer"
                              >
                                Flip V
                              </button>
                            </div>
                          </div>
                          <input
                            type="text"
                            value={selectedSticker.text || ''}
                            onChange={(e) =>
                              onUpdatePage((pg) => ({
                                ...pg,
                                stickers: pg.stickers.map((s) =>
                                  s.id === selectedSticker.id ? { ...s, text: e.target.value } : s
                                ),
                              }))
                            }
                            placeholder="Text inside shape..."
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-[10px]">
                              Fill Color
                              <input
                                type="color"
                                value={selectedSticker.color}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((s) =>
                                      s.id === selectedSticker.id
                                        ? { ...s, color: e.target.value }
                                        : s
                                    ),
                                  }))
                                }
                                className="block mt-1 w-full h-7 rounded cursor-pointer"
                              />
                            </label>
                            <label className="text-[10px]">
                              Border Color
                              <input
                                type="color"
                                value={selectedSticker.strokeColor || '#FFFFFF'}
                                onChange={(e) =>
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((s) =>
                                      s.id === selectedSticker.id
                                        ? {
                                            ...s,
                                            strokeColor: e.target.value,
                                            strokeWidth: s.strokeWidth || 4,
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="block mt-1 w-full h-7 rounded cursor-pointer"
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <QrCode className="w-3.5 h-3.5 text-blue-600" />
                          <span>Custom QR Code</span>
                        </div>
                        <input
                          type="text"
                          value={qrInput}
                          onChange={(e) => setQrInput(e.target.value)}
                          placeholder="URL, Wi-Fi, or contact card..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <input type="color" value={qrFg} onChange={(e) => setQrFg(e.target.value)} />
                          <input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} />
                          <button
                            type="button"
                            onClick={async () => {
                              const url = await generateCustomQrDataUrl({
                                value: qrInput,
                                fgColor: qrFg,
                                bgColor: qrBg,
                              });
                              const st: StickerOverlay = {
                                id: uid('stk'),
                                shape: 'qr',
                                x: 0.82,
                                y: 0.82,
                                size: 0.2,
                                color: qrFg,
                                opacity: 100,
                                rotation: 0,
                                imageUrl: url,
                                qrValue: qrInput,
                                visible: true,
                              };
                              onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
                              setSelectedStickerId(st.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
                          >
                            Insert QR
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 9. EFFECTS STUDIO */}
                  {activeTab === 'effects' && (
                    <div className="space-y-3">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Effects, Blend Modes &amp; Frames
                      </h2>

                      {hasAnySelection ? (
                        <div className="space-y-3">
                          <label className="block text-xs font-medium">
                            Blending Mode
                            <select
                              value={
                                selectedCell?.blendMode ||
                                selectedText?.blendMode ||
                                selectedSticker?.blendMode ||
                                'source-over'
                              }
                              onChange={(e) => {
                                const bm = e.target.value as BlendMode;
                                if (selectedCell) {
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    cells: pg.cells.map((c) =>
                                      c.id === selectedCell.id ? { ...c, blendMode: bm } : c
                                    ),
                                  }));
                                } else if (selectedText) {
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((tx) =>
                                      tx.id === selectedText.id ? { ...tx, blendMode: bm } : tx
                                    ),
                                  }));
                                } else if (selectedSticker) {
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((s) =>
                                      s.id === selectedSticker.id ? { ...s, blendMode: bm } : s
                                    ),
                                  }));
                                }
                              }}
                              className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              {BLEND_MODE_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          {selectedCell && (
                            <>
                              <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                                <p className="text-[11px] font-bold">Decorative Border Presets</p>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {BORDER_STYLE_PRESETS.map((pr) => (
                                    <button
                                      key={pr.id}
                                      type="button"
                                      onClick={() =>
                                        onUpdatePage((pg) => ({
                                          ...pg,
                                          cells: pg.cells.map((c) =>
                                            c.id === selectedCell.id
                                              ? {
                                                  ...c,
                                                  frameStyle: pr.id,
                                                  ...(pr.defaultBorderColor
                                                    ? { borderColor: pr.defaultBorderColor }
                                                    : {}),
                                                  ...(pr.defaultBorderThickness !== undefined
                                                    ? { borderThickness: pr.defaultBorderThickness }
                                                    : {}),
                                                }
                                              : c
                                          ),
                                        }))
                                      }
                                      className={`p-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                                        selectedCell.frameStyle === pr.id
                                          ? 'hc-accent-bg'
                                          : 'border-slate-200 dark:border-slate-700'
                                      }`}
                                    >
                                      <span
                                        className="w-3.5 h-3.5 rounded-xs border shrink-0"
                                        style={{ background: pr.swatchCss }}
                                      />
                                      <span className="truncate">{pr.label}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                                <label className="block text-[10.5px] font-medium">
                                  Drop Shadow ({selectedCell.effects.shadow})
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={selectedCell.effects.shadow}
                                    onChange={(e) =>
                                      updateSelectedEffects({ shadow: Number(e.target.value) })
                                    }
                                    className="w-full"
                                  />
                                </label>
                                <label className="block text-[10.5px] font-medium">
                                  Outer Glow ({selectedCell.effects.glow})
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={selectedCell.effects.glow}
                                    onChange={(e) =>
                                      updateSelectedEffects({ glow: Number(e.target.value) })
                                    }
                                    className="w-full"
                                  />
                                </label>
                                <label className="block text-[10.5px] font-medium">
                                  Soft Vignette / Feathered Edge ({selectedCell.effects.softEdges})
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={selectedCell.effects.softEdges}
                                    onChange={(e) =>
                                      updateSelectedEffects({ softEdges: Number(e.target.value) })
                                    }
                                    className="w-full"
                                  />
                                </label>
                              </div>
                            </>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Select any frame, shape, or text element on stage to apply Multiply/Screen/Overlay blend modes, Polaroid+Tape/Gold Leaf borders, shadows, and outer glows.
                        </p>
                      )}
                    </div>
                  )}

                  {/* 10. LAYERS & MASKS STUDIO */}
                  {activeTab === 'layers' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          Layers &amp; Grouping
                        </h2>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={handleToggleGroupSelected}
                            disabled={groupCheckedIds.length < 2 && !selectedGroupId}
                            className="px-2 py-1 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                          >
                            {selectedGroupId ? 'Ungroup' : 'Group Checked'}
                          </button>
                        </div>
                      </div>

                      {/* Text Layers */}
                      {page.texts.map((tx) => {
                        const checked = groupCheckedIds.some(
                          (g) => g.kind === 'text' && g.id === tx.id
                        );
                        return (
                          <div
                            key={tx.id}
                            onClick={() => {
                              setSelectedTextId(tx.id);
                              setSelectedCellIds([]);
                              setSelectedStickerId(null);
                            }}
                            className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 text-xs cursor-pointer ${
                              selectedTextId === tx.id
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setGroupCheckedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, { kind: 'text', id: tx.id }]
                                    : prev.filter((x) => !(x.kind === 'text' && x.id === tx.id))
                                )
                              }
                            />
                            <span className="flex-1 truncate font-medium">
                              T · {tx.text}
                              {tx.groupId ? ' 🔗' : ''}
                            </span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((x) =>
                                      x.id === tx.id ? { ...x, visible: x.visible === false } : x
                                    ),
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {tx.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.map((x) =>
                                      x.id === tx.id ? { ...x, locked: !x.locked } : x
                                    ),
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {tx.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    texts: pg.texts.filter((x) => x.id !== tx.id),
                                  }));
                                }}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {/* Shape / SVG Sticker Layers */}
                      {page.stickers.map((st) => {
                        const checked = groupCheckedIds.some(
                          (g) => g.kind === 'sticker' && g.id === st.id
                        );
                        return (
                          <div
                            key={st.id}
                            onClick={() => {
                              setSelectedStickerId(st.id);
                              setSelectedCellIds([]);
                              setSelectedTextId(null);
                            }}
                            className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 text-xs cursor-pointer ${
                              selectedStickerId === st.id
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setGroupCheckedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, { kind: 'sticker', id: st.id }]
                                    : prev.filter((x) => !(x.kind === 'sticker' && x.id === st.id))
                                )
                              }
                            />
                            <span className="flex-1 truncate font-medium capitalize">
                              ◆ {st.label || st.text || st.shape}
                              {st.groupId ? ' 🔗' : ''}
                            </span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((x) =>
                                      x.id === st.id ? { ...x, visible: x.visible === false } : x
                                    ),
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {st.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.map((x) =>
                                      x.id === st.id ? { ...x, locked: !x.locked } : x
                                    ),
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {st.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    stickers: pg.stickers.filter((x) => x.id !== st.id),
                                  }));
                                }}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {/* Photo Frame Layers */}
                      {page.cells.map((c, idx) => {
                        const checked = groupCheckedIds.some(
                          (g) => g.kind === 'cell' && g.id === c.id
                        );
                        return (
                          <div
                            key={c.id}
                            onClick={() => {
                              setSelectedCellIds([c.id]);
                              setSelectedTextId(null);
                              setSelectedStickerId(null);
                            }}
                            className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 text-xs cursor-pointer ${
                              selectedCellIds.includes(c.id)
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setGroupCheckedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, { kind: 'cell', id: c.id }]
                                    : prev.filter((x) => !(x.kind === 'cell' && x.id === c.id))
                                )
                              }
                            />
                            <span className="flex-1 truncate font-medium">
                              🖼 {c.name || `Photo ${idx + 1}`}
                              {c.groupId ? ' 🔗' : ''}
                            </span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    cells: pg.cells.map((x) =>
                                      x.id === c.id ? { ...x, visible: x.visible === false } : x
                                    ),
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {c.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    cells: pg.cells.map((x) =>
                                      x.id === c.id ? { ...x, locked: !x.locked } : x
                                    ),
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              >
                                {c.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdatePage((pg) => ({
                                    ...pg,
                                    cells: pg.cells.filter((x) => x.id !== c.id),
                                  }));
                                }}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* 11. PRINT PREPARATION STUDIO */}
                  {activeTab === 'print' && (
                    <div className="space-y-3">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Print Production Studio
                      </h2>

                      <div className="grid grid-cols-3 gap-1">
                        {(['portrait', 'landscape', 'square'] as const).map((or) => (
                          <button
                            key={or}
                            type="button"
                            onClick={() => handleSetOrientation(or)}
                            className="py-1.5 text-[10px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 capitalize hover:border-blue-500 cursor-pointer"
                          >
                            {or}
                          </button>
                        ))}
                      </div>

                      <label className="block text-[11px] font-medium">
                        Print &amp; Large Format Banner Presets
                        <select
                          value={page.canvas.presetId}
                          onChange={(e) => {
                            const p = CANVAS_PRESETS.find((x) => x.id === e.target.value);
                            if (p) handleUpdateCanvasSize(p.width, p.height, p.unit, p.dpi, p.id);
                          }}
                          className="mt-1 w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="custom">Custom Dimensions</option>
                          {CANVAS_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[10.5px]">
                          Width ({page.canvas.unit})
                          <input
                            type="number"
                            min={0.5}
                            step={page.canvas.unit === 'px' ? 10 : 0.1}
                            value={page.canvas.width}
                            onChange={(e) =>
                              handleUpdateCanvasSize(
                                Math.max(0.5, Number(e.target.value) || 1),
                                page.canvas.height,
                                page.canvas.unit,
                                page.canvas.dpi
                              )
                            }
                            className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                          />
                        </label>
                        <label className="text-[10.5px]">
                          Height ({page.canvas.unit})
                          <input
                            type="number"
                            min={0.5}
                            step={page.canvas.unit === 'px' ? 10 : 0.1}
                            value={page.canvas.height}
                            onChange={(e) =>
                              handleUpdateCanvasSize(
                                page.canvas.width,
                                Math.max(0.5, Number(e.target.value) || 1),
                                page.canvas.unit,
                                page.canvas.dpi
                              )
                            }
                            className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                          />
                        </label>
                        <label className="text-[10.5px]">
                          Unit
                          <select
                            value={page.canvas.unit}
                            onChange={(e) => {
                              const nextUnit = e.target.value as UnitType;
                              const w = convertFromPixels(page.canvas.pixelWidth, nextUnit, page.canvas.dpi);
                              const h = convertFromPixels(page.canvas.pixelHeight, nextUnit, page.canvas.dpi);
                              handleUpdateCanvasSize(w, h, nextUnit, page.canvas.dpi);
                            }}
                            className="mt-1 w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="px">Pixels (px)</option>
                            <option value="in">Inches (in)</option>
                            <option value="ft">Feet (ft)</option>
                            <option value="cm">Centimeters (cm)</option>
                            <option value="mm">Millimeters (mm)</option>
                          </select>
                        </label>
                        <label className="text-[10.5px]">
                          Print DPI
                          <select
                            value={page.canvas.dpi}
                            onChange={(e) =>
                              handleUpdateCanvasSize(
                                page.canvas.width,
                                page.canvas.height,
                                page.canvas.unit,
                                Number(e.target.value) as DpiSetting,
                                page.canvas.presetId
                              )
                            }
                            className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            {[72, 150, 200, 300, 600].map((d) => (
                              <option key={d} value={d}>
                                {d} DPI
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                        <p className="text-[11px] font-bold">Press Guides &amp; Preflight</p>
                        <label className="block text-[10.5px]">
                          Bleed Allowance ({printPrep.bleedMm ?? 3} mm)
                          <input
                            type="range"
                            min={0}
                            max={15}
                            value={printPrep.bleedMm ?? 3}
                            onChange={(e) => updatePrintPrep({ bleedMm: Number(e.target.value) })}
                            className="w-full"
                          />
                        </label>
                        <label className="block text-[10.5px]">
                          Safe Inner Margin ({printPrep.safeMarginMm ?? 6} mm)
                          <input
                            type="range"
                            min={0}
                            max={20}
                            value={printPrep.safeMarginMm ?? 6}
                            onChange={(e) =>
                              updatePrintPrep({ safeMarginMm: Number(e.target.value) })
                            }
                            className="w-full"
                          />
                        </label>

                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          {(
                            [
                              ['showBleed', 'Show Bleed'],
                              ['showSafeMargin', 'Safe Margin'],
                              ['showCropMarks', 'Crop Marks'],
                              ['cmykSoftProof', 'CMYK Proof'],
                              ['showRulers', 'Show Rulers'],
                              ['showGrid', 'Snap Grid'],
                            ] as const
                          ).map(([key, lbl]) => (
                            <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(printPrep[key])}
                                onChange={(e) => updatePrintPrep({ [key]: e.target.checked })}
                              />
                              <span>{lbl}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onOpenExport}
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export Print PDF / 300 DPI / CMYK</span>
                      </button>
                    </div>
                  )}

                  {/* 12. AI DESIGN STUDIO */}
                  {activeTab === 'ai' && (
                    <div className="space-y-3">
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        AI Design Studio
                      </h2>

                      <div className="p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
                        <p className="text-[11px] font-bold">Auto Layout &amp; Frame Placement</p>
                        <input
                          type="text"
                          value={aiLayoutGoal}
                          onChange={(e) => setAiLayoutGoal(e.target.value)}
                          placeholder="Goal (e.g. clean product grid, magazine feature)"
                          className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          disabled={busyAiStudio}
                          onClick={() => void handleAiSmartLayout()}
                          className="w-full py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white cursor-pointer"
                        >
                          {busyAiStudio ? 'Arranging...' : 'Apply Intelligent Layout'}
                        </button>
                        {aiLayoutFeedback && (
                          <p className="text-[10px] text-indigo-700 dark:text-indigo-300">
                            {aiLayoutFeedback}
                          </p>
                        )}
                      </div>

                      <div className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                        <p className="text-[11px] font-bold">Design Critique &amp; Palette Advisor</p>
                        <button
                          type="button"
                          disabled={busyAiStudio}
                          onClick={() => void handleAiDesignCritique()}
                          className="w-full py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white cursor-pointer"
                        >
                          {busyAiStudio ? 'Analyzing...' : 'Analyze Current Design'}
                        </button>
                        {aiRecommendations && (
                          <div className="space-y-2 text-[11px]">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {aiRecommendations.headlineTip}
                            </p>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-500">Apply Palette:</span>
                              {aiRecommendations.paletteHex.map((hex, idx) => (
                                <button
                                  key={`${hex}_${idx}`}
                                  type="button"
                                  onClick={() =>
                                    onUpdatePage((pg) => ({
                                      ...pg,
                                      background: {
                                        ...pg.background,
                                        type: 'solid',
                                        color1: hex,
                                      },
                                    }))
                                  }
                                  className="w-6 h-6 rounded-md border border-slate-300 cursor-pointer"
                                  style={{ backgroundColor: hex }}
                                  title={`Apply ${hex} as background`}
                                />
                              ))}
                            </div>
                            <ul className="list-disc pl-4 space-y-1 text-[10.5px] text-slate-600 dark:text-slate-300">
                              {aiRecommendations.recommendations.map((rec, i) => (
                                <li key={i}>{rec}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab('typography')}
                          className="py-2 px-2 text-[11px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          Smart Font Pairs
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('vector')}
                          className="m3-morph-btn py-2 px-2 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          AI Vector Graphic
                        </button>
                      </div>
                    </div>
                  )}
                  </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Center Stage: Floating/Docked Quick Edit Bar + StudioCanvas + Multi-Canvas Dock */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <TopQuickEditorBar
            selectedText={selectedText}
            selectedSticker={selectedSticker}
            selectedCell={selectedCell}
            allFonts={allFonts}
            topBarDocked={topBarDocked}
            onToggleTopBarDocked={() => setTopBarDocked((v) => !v)}
            onAddQuickText={() => {
              selectDrawTool('select');
              const tx = makeTextItem({ text: 'New Design Text', y: 0.5 });
              onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, tx] }));
              setSelectedTextId(tx.id);
            }}
            onOpenShapesTab={() => setActiveTab('shapes')}
            onOpenEventsStudio={() => setActiveTab('assets')}
            onOpenQrTab={() => setActiveTab('shapes')}
            onOpenCropModal={() => {
              if (selectedCell) onOpenCropModal(selectedCell.id);
            }}
            onUpdateText={(id, patch) =>
              onUpdatePage((pg) => ({
                ...pg,
                texts: pg.texts.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx)),
              }))
            }
            onDuplicateText={(id) => {
              const src = page.texts.find((tx) => tx.id === id);
              if (!src) return;
              const dup = {
                ...src,
                id: uid('txt'),
                x: Math.min(0.92, src.x + 0.04),
                y: Math.min(0.92, src.y + 0.04),
              };
              onUpdatePage((pg) => ({ ...pg, texts: [...pg.texts, dup] }));
              setSelectedTextId(dup.id);
            }}
            onDeleteText={(id) => {
              onUpdatePage((pg) => ({ ...pg, texts: pg.texts.filter((tx) => tx.id !== id) }));
              setSelectedTextId(null);
            }}
            onUpdateSticker={(id, patch) =>
              onUpdatePage((pg) => ({
                ...pg,
                stickers: pg.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
              }))
            }
            onDuplicateSticker={(id) => {
              const src = page.stickers.find((s) => s.id === id);
              if (!src) return;
              const dup = {
                ...src,
                id: uid('stk'),
                x: Math.min(0.92, src.x + 0.04),
                y: Math.min(0.92, src.y + 0.04),
              };
              onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, dup] }));
              setSelectedStickerId(dup.id);
            }}
            onDeleteSticker={(id) => {
              onUpdatePage((pg) => ({ ...pg, stickers: pg.stickers.filter((s) => s.id !== id) }));
              setSelectedStickerId(null);
            }}
            onUpdateCell={(cellId, patch) =>
              onUpdatePage((pg) => ({
                ...pg,
                cells: pg.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
              }))
            }
            t={t}
          />

          <StudioCanvas
            page={page}
            photos={photos}
            canvasStageBg={studioBgCss}
            selectedCellIds={selectedCellIds}
            selectedTextId={selectedTextId}
            selectedStickerId={selectedStickerId}
            onSelectCells={setSelectedCellIds}
            onSelectText={setSelectedTextId}
            onSelectSticker={setSelectedStickerId}
            onUpdateCell={(cellId, patch) =>
              onUpdatePage((pg) => ({
                ...pg,
                cells: pg.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
              }))
            }
            onUpdateText={(id, patch) =>
              onUpdatePage((pg) => ({
                ...pg,
                texts: pg.texts.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx)),
              }))
            }
            onUpdateSticker={(id, patch) =>
              onUpdatePage((pg) => ({
                ...pg,
                stickers: pg.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
              }))
            }
            onMoveGroupDelta={handleMoveGroupDelta}
            onSwapCells={(srcId, targetId) =>
              onUpdatePage((pg) => {
                const sCell = pg.cells.find((c) => c.id === srcId);
                const tCell = pg.cells.find((c) => c.id === targetId);
                if (!sCell || !tCell) return pg;
                return {
                  ...pg,
                  cells: pg.cells.map((c) => {
                    if (c.id === srcId) return { ...c, photoId: tCell.photoId };
                    if (c.id === targetId) return { ...c, photoId: sCell.photoId };
                    return c;
                  }),
                };
              })
            }
            onAssignPhotoToCell={(cellId, photoId) =>
              onUpdatePage((pg) => ({
                ...pg,
                cells: pg.cells.map((c) => (c.id === cellId ? { ...c, photoId } : c)),
              }))
            }
            onDropExternalFilesOnCell={(_cellId, files) => onFilesSelected(files)}
            onBringForward={(cellId) =>
              onUpdatePage((pg) => {
                const maxZ = Math.max(...pg.cells.map((c) => c.zIndex), 1);
                return {
                  ...pg,
                  cells: pg.cells.map((c) => (c.id === cellId ? { ...c, zIndex: maxZ + 1 } : c)),
                };
              })
            }
            onSendBackward={(cellId) =>
              onUpdatePage((pg) => ({
                ...pg,
                cells: pg.cells.map((c) =>
                  c.id === cellId ? { ...c, zIndex: Math.max(0, c.zIndex - 1) } : c
                ),
              }))
            }
            onBringStickerForward={(id) =>
              onUpdatePage((pg) => {
                const idx = pg.stickers.findIndex((s) => s.id === id);
                if (idx === -1 || idx >= pg.stickers.length - 1) return pg;
                const arr = [...pg.stickers];
                [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                return { ...pg, stickers: arr };
              })
            }
            onSendStickerBackward={(id) =>
              onUpdatePage((pg) => {
                const idx = pg.stickers.findIndex((s) => s.id === id);
                if (idx <= 0) return pg;
                const arr = [...pg.stickers];
                [arr[idx], arr[idx - 1]] = [arr[idx - 1], arr[idx]];
                return { ...pg, stickers: arr };
              })
            }
            onBringTextForward={(id) =>
              onUpdatePage((pg) => {
                const idx = pg.texts.findIndex((tx) => tx.id === id);
                if (idx === -1 || idx >= pg.texts.length - 1) return pg;
                const arr = [...pg.texts];
                [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                return { ...pg, texts: arr };
              })
            }
            onSendTextBackward={(id) =>
              onUpdatePage((pg) => {
                const idx = pg.texts.findIndex((tx) => tx.id === id);
                if (idx <= 0) return pg;
                const arr = [...pg.texts];
                [arr[idx], arr[idx - 1]] = [arr[idx - 1], arr[idx]];
                return { ...pg, texts: arr };
              })
            }
            onDeleteSelected={handleDeleteSelected}
            onDeleteText={(id) => {
              onUpdatePage((pg) => ({ ...pg, texts: pg.texts.filter((tx) => tx.id !== id) }));
              setSelectedTextId(null);
            }}
            onDuplicateSelected={handleDuplicateSelected}
            onCopySelected={handleCopySelected}
            onPasteClipboard={handlePasteClipboard}
            hasClipboard={Boolean(clipboard)}
            onOpenPhotoEditor={(cellId) => {
              const targetCell = cellId ? page.cells.find((c) => c.id === cellId) : selectedCell;
              const pid = targetCell?.photoId || photos[0]?.id;
              if (pid) onOpenPhotoEditor?.(pid, targetCell?.id);
            }}
            onAlignCells={(alignMode) => {
              onUpdatePage((pg) => ({
                ...pg,
                cells: pg.cells.map((c) => {
                  if (!selectedCellIds.includes(c.id)) return c;
                  if (alignMode === 'left') return { ...c, x: 0.04 };
                  if (alignMode === 'center') return { ...c, x: Math.max(0, (1 - c.w) / 2) };
                  if (alignMode === 'right') return { ...c, x: Math.max(0, 0.96 - c.w) };
                  if (alignMode === 'top') return { ...c, y: 0.04 };
                  if (alignMode === 'middle') return { ...c, y: Math.max(0, (1 - c.h) / 2) };
                  return { ...c, y: Math.max(0, 0.96 - c.h) };
                }),
              }));
            }}
            onDistributeCells={() => {}}
            onToggleGroupSelected={handleToggleGroupSelected}
            isGroupedSelected={Boolean(selectedGroupId)}
            onShuffleLayout={() => {}}
            onDeleteSticker={(id) => {
              onUpdatePage((pg) => ({ ...pg, stickers: pg.stickers.filter((s) => s.id !== id) }));
              setSelectedStickerId(null);
            }}
            onDropShapeOnStage={(shape, x, y) => {
              const st: StickerOverlay = {
                id: uid('stk'),
                shape,
                x,
                y,
                size: 0.22,
                color: '#2563EB',
                opacity: 100,
                rotation: 0,
                visible: true,
              };
              onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
              setSelectedStickerId(st.id);
            }}
            onDropAssetOnStage={(asset, x, y) => {
              const st: StickerOverlay = {
                id: uid('stk'),
                shape: 'logo',
                x,
                y,
                size: 0.28,
                color: '#2563EB',
                opacity: 100,
                rotation: 0,
                imageUrl: asset.url,
                label: asset.title,
                visible: true,
              };
              onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
              setSelectedStickerId(st.id);
            }}
            onDropBgOnStage={(bg) =>
              onUpdatePage((pg) => ({ ...pg, background: { ...pg.background, ...bg } }))
            }
            onOpenCropModal={() => {
              if (selectedCell) onOpenCropModal(selectedCell.id);
            }}
            userZoom={canvasZoom}
            onUserZoomChange={setCanvasZoom}
            defaultDragMode="freeform"
            drawTool={drawTool}
            drawColor={drawColor}
            drawWidth={drawWidth}
            drawOpacity={drawOpacity}
            onAddDrawStroke={(stroke) =>
              onUpdatePage((pg) => ({
                ...pg,
                drawStrokes: [...(pg.drawStrokes || []), stroke],
              }))
            }
            onRemoveDrawStroke={(id) =>
              onUpdatePage((pg) => ({
                ...pg,
                drawStrokes: (pg.drawStrokes || []).filter((s) => s.id !== id),
              }))
            }
            isFullscreen={stageFullscreen}
            onToggleFullscreen={() => setStageFullscreen((v) => !v)}
            t={t}
          />

          {/* Collapsible Bottom Multi-Canvas & Viewport Bar */}
          <div className="hc-panel border-t px-2.5 py-1 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
              <button
                type="button"
                onClick={() => setBottomDockOpen((v) => !v)}
                className="m3-morph-btn p-1 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
                title="Toggle Canvas Pages Bar"
              >
                {bottomDockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>

              {bottomDockOpen && (
                <>
                  {pagesList.map((pg, idx) => {
                    const active = (activeDesignPageId || page.id) === pg.id;
                    const isRenaming = renamingCanvasId === pg.id;
                    return (
                      <div
                        key={pg.id}
                        className={`m3-morph-btn flex items-center gap-1 px-2.5 py-0.5 border text-[11px] font-semibold shrink-0 ${
                          active ? 'hc-accent-bg' : 'hc-soft'
                        }`}
                      >
                        {isRenaming ? (
                          <input
                            type="text"
                            autoFocus
                            value={renameCanvasVal}
                            onChange={(e) => setRenameCanvasVal(e.target.value)}
                            onBlur={() => {
                              if (renameCanvasVal.trim()) {
                                onRenameDesignPage?.(pg.id, renameCanvasVal.trim());
                              }
                              setRenamingCanvasId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                if (renameCanvasVal.trim()) {
                                  onRenameDesignPage?.(pg.id, renameCanvasVal.trim());
                                }
                                setRenamingCanvasId(null);
                              }
                            }}
                            className="w-24 bg-white text-slate-900 px-1.5 rounded-full text-[11px]"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSwitchDesignPage?.(pg.id)}
                            onDoubleClick={() => {
                              setRenamingCanvasId(pg.id);
                              setRenameCanvasVal(pg.name);
                            }}
                            title="Click to switch · Double-click to rename canvas"
                            className="cursor-pointer whitespace-nowrap"
                          >
                            {pg.name || `Canvas ${idx + 1}`}
                          </button>
                        )}
                        {pagesList.length > 1 && active && (
                          <button
                            type="button"
                            onClick={() => onDeleteDesignPage?.(pg.id)}
                            className="opacity-75 hover:opacity-100 cursor-pointer"
                            title="Delete Canvas"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => onAddBlankDesignPage?.()}
                    className="m3-morph-btn hc-soft border px-2.5 py-0.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-blue-500 whitespace-nowrap shrink-0"
                    title="Add New Blank Canvas"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Canvas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateDesignPage?.(page.id)}
                    className="m3-morph-btn hc-soft border px-2 py-0.5 text-[11px] inline-flex items-center cursor-pointer hover:border-blue-500 shrink-0"
                    title="Duplicate Active Canvas"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 text-[10.5px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
              <span className="hidden sm:inline tabular-nums">
                {page.canvas.pixelWidth}×{page.canvas.pixelHeight}px · {page.canvas.dpi} DPI
              </span>
              <div className="m3-nav-track flex items-center gap-0.5 px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setCanvasZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
                  className="m3-morph-btn p-1 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
                >
                  <ZoomOut className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasZoom(1)}
                  className="m3-morph-btn px-2 py-0.5 bg-white dark:bg-slate-900 shadow-2xs cursor-pointer tabular-nums"
                  title="Fit to screen"
                >
                  {Math.round(canvasZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
                  className="m3-morph-btn p-1 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
                >
                  <ZoomIn className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Contextual Properties Inspector */}
        {!stageFullscreen && !rightCollapsed && (
          <div
            className={`max-lg:fixed max-lg:top-12 sm:max-lg:top-14 max-lg:bottom-13 max-lg:right-0 max-lg:z-40 max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-200 max-lg:ease-out flex shrink-0 lg:static lg:h-full ${
              mobileRightOpen
                ? 'max-lg:translate-x-0'
                : 'max-lg:translate-x-full max-lg:pointer-events-none lg:translate-x-0'
            }`}
          >
            <RightSidebar
              page={page}
              selectedCell={selectedCell}
              selectedPhoto={selectedPhoto}
              selectedSticker={selectedSticker}
              onUpdateCanvas={handleUpdateCanvasSize}
              onUpdatePageSpacing={(gap, padding) => onUpdatePage((pg) => ({ ...pg, gap, padding }))}
              onUpdateCell={(cellId, patch) =>
                onUpdatePage((pg) => ({
                  ...pg,
                  cells: pg.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
                }))
              }
              onDuplicateCell={(cellId) => {
                const src = page.cells.find((c) => c.id === cellId);
                if (!src) return;
                const dup = {
                  ...src,
                  id: uid('cell'),
                  x: Math.min(0.85, src.x + 0.04),
                  y: Math.min(0.85, src.y + 0.04),
                };
                onUpdatePage((pg) => ({ ...pg, cells: [...pg.cells, dup] }));
                setSelectedCellIds([dup.id]);
              }}
              onDeleteCell={(cellId) => {
                onUpdatePage((pg) => ({ ...pg, cells: pg.cells.filter((c) => c.id !== cellId) }));
                setSelectedCellIds([]);
              }}
              onReplaceCellPhoto={() => setActiveTab('photo')}
              onApplyCellStyleToAll={(src) =>
                onUpdatePage((pg) => ({
                  ...pg,
                  cells: pg.cells.map((c) => ({
                    ...c,
                    fitMode: src.fitMode,
                    borderThickness: src.borderThickness,
                    borderColor: src.borderColor,
                    frameStyle: src.frameStyle,
                  })),
                }))
              }
              onUpdateSticker={(id, patch) =>
                onUpdatePage((pg) => ({
                  ...pg,
                  stickers: pg.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
                }))
              }
              onDuplicateSticker={(id) => {
                const src = page.stickers.find((s) => s.id === id);
                if (!src) return;
                const dup: StickerOverlay = {
                  ...src,
                  id: uid('stk'),
                  x: Math.min(0.92, src.x + 0.04),
                  y: Math.min(0.92, src.y + 0.04),
                };
                onUpdatePage((pg) => ({ ...pg, stickers: [...pg.stickers, dup] }));
                setSelectedStickerId(dup.id);
              }}
              onReorderSticker={(id, dir) =>
                onUpdatePage((pg) => {
                  const idx = pg.stickers.findIndex((s) => s.id === id);
                  if (idx === -1) return pg;
                  const targetIdx =
                    dir === 'up'
                      ? Math.min(pg.stickers.length - 1, idx + 1)
                      : Math.max(0, idx - 1);
                  if (targetIdx === idx) return pg;
                  const arr = [...pg.stickers];
                  const [item] = arr.splice(idx, 1);
                  arr.splice(targetIdx, 0, item);
                  return { ...pg, stickers: arr };
                })
              }
              onDeleteSticker={(id) => {
                onUpdatePage((pg) => ({ ...pg, stickers: pg.stickers.filter((s) => s.id !== id) }));
                setSelectedStickerId(null);
              }}
              allFonts={allFonts}
              onRemovePhotoBg={onRemovePhotoBg}
              onEnhancePhoto={onEnhancePhoto}
              isProcessingPhoto={isProcessingPhoto}
              onOpenExport={onOpenExport}
              onOpenCropModal={() => {
                if (selectedCell) onOpenCropModal(selectedCell.id);
              }}
              defaultAiEngine={defaultAiEngine}
              onPromptEditPhoto={onPromptEditPhoto}
              onOpenAiEditor={() => {
                const pid = selectedPhoto?.id || photos[0]?.id;
                if (pid) onOpenPhotoEditor?.(pid, selectedCell?.id);
                else setActiveTab('photo');
              }}
              t={t}
            />
          </div>
        )}

        {/* Mobile Bottom Dock (< lg) */}
        <div className="hc-panel lg:hidden h-14 shrink-0 border-t px-2.5 flex items-center justify-around gap-2 z-40 pb-safe">
          <button
            type="button"
            onClick={() => {
              setMobileRightOpen(false);
              setMobileLeftOpen((v) => !v);
            }}
            className={`m3-morph-btn flex-1 h-10 flex items-center justify-center gap-1.5 text-[11px] font-semibold border cursor-pointer ${
              mobileLeftOpen
                ? 'hc-accent-soft border'
                : 'hc-soft text-slate-700 dark:text-slate-200'
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span>Studios</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileLeftOpen(false);
              setMobileRightOpen((v) => !v);
            }}
            className={`m3-morph-btn flex-1 h-10 flex items-center justify-center gap-1.5 text-[11px] font-semibold border cursor-pointer ${
              mobileRightOpen
                ? 'hc-accent-soft border'
                : 'hc-soft text-slate-700 dark:text-slate-200'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span>{t.canvasSettings}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileLeftOpen(false);
              setMobileRightOpen(false);
              onOpenExport();
            }}
            className="m3-morph-btn hc-accent-bg h-10 px-4 flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer shrink-0 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
