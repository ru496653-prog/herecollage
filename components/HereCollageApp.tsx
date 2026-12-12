'use client';

import React, { Component, ErrorInfo, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AlertTriangle, Home, PanelLeft, PanelRight, RefreshCw, X } from 'lucide-react';
import {
  AssetFolder,
  BUILTIN_FONTS,
  CanvasBackground,
  CollageCell,
  CollagePage,
  CustomFontEntry,
  DEFAULT_EFFECTS,
  DpiSetting,
  FrameStyle,
  LayoutStyle,
  MediaAsset,
  PhotoAsset,
  PhotoEffects,
  ProjectState,
  ProjectSummary,
  STUDIO_THEMES,
  StickerOverlay,
  StickerShape,
  StudioThemeId,
  TextOverlay,
  UnitType,
  VideoClip,
  VideoProjectState,
} from '@/lib/types';
import { CellShape } from '@/lib/shapes';
import {
  createBlankDesignPage,
  createInitialDesignPage,
  createInitialPage,
  generateCollageLayout,
  uid,
} from '@/lib/collage-engine';
import { convertToPixels } from '@/lib/dpi-metadata';
import { ingestImageFiles, loadSamplePhotos } from '@/lib/image-loader';
import {
  deleteNamedProjectFromIDB,
  exportProjectFile,
  getAutosaveMetadata,
  importProjectFile,
  listProjectsFromIDB,
  loadNamedProjectFromIDB,
  loadProjectFromIDB,
  renameNamedProjectInIDB,
  saveNamedProjectToIDB,
  saveProjectToIDB,
} from '@/lib/indexeddb';
import {
  applyPhotoEnhancements,
  applyPolygonMask,
  createEditedPhotoAsset,
  LocalBgRemoveMode,
  removeBackgroundLocal,
  renderPhotoToTempCanvas,
  svgMarkupToPhotoAsset,
} from '@/lib/photo-enhancer';
import { AiRequestError, buildOfflineProceduralSvg, postAiJson } from '@/lib/ai-client';
import { createUploadedFontEntry, registerCustomFont } from '@/lib/font-loader';
import { AppLanguage, getTranslations } from '@/lib/i18n';
import LandingView from './LandingView';
import type { LeftTab } from './LeftSidebar';
import type { EventPagePatchResult } from '@/lib/event-templates';
import {
  M3_EASE_EFFECTS,
  M3_SPRING_EXPRESSIVE_SPATIAL,
  m3WorkspaceTransition,
} from '@/lib/m3-expressive';
import { OfflineIndicator } from './PwaControls';
import { FirebaseProvider } from './FirebaseProvider';
import type { ProToolId } from './ProToolsHub';
import TopToolbar from './TopToolbar';
import LeftSidebar from './LeftSidebar';
import RightSidebar from './RightSidebar';
import StudioCanvas from './StudioCanvas';
import TopQuickEditorBar from './TopQuickEditorBar';
import ExportModal from './ExportModal';
import PreviewModal from './PreviewModal';
import BulkStudio from './BulkStudio';
import PassportStudio from './PassportStudio';
import VideoStudio from './VideoStudio';
import DesignStudio from './DesignStudio';
import ProToolsHub from './ProToolsHub';
import PhotoEditorStudio from './PhotoEditorStudio';
import ShortcutsModal from './ShortcutsModal';
import SettingsModal from './SettingsModal';
import CropModal from './CropModal';
import EventBusinessModal from './EventBusinessModal';

interface StudioErrorBoundaryProps {
  onGoHome: () => void;
  children: ReactNode;
}

interface StudioErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class StudioErrorBoundary extends Component<
  StudioErrorBoundaryProps,
  StudioErrorBoundaryState
> {
  state: StudioErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): StudioErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected workspace rendering error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Studio workspace error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh flex items-center justify-center p-6 bg-slate-50 dark:bg-[#0B0F19]">
          <div className="max-w-md w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-2xl text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Studio session needs a quick refresh
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
                {this.state.errorMessage}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  this.props.onGoHome();
                }}
                className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.reload();
                  }
                }}
                className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reload Studio
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function createInitialVideoState(): VideoProjectState {
  return {
    aspectRatio: '16:9',
    fps: 30,
    resolution: '1080p',
    backgroundColor: '#0F172A',
    clips: [],
    subtitles: [],
  };
}

function createInitialProject(): ProjectState {
  const page1 = createInitialPage('Page 1');
  const design1 = createInitialDesignPage();
  return {
    id: uid('proj'),
    name: 'HereCollage Project',
    updatedAt: Date.now(),
    pages: [page1],
    activePageId: page1.id,
    designPage: design1,
    designPages: [design1],
    activeDesignPageId: design1.id,
    customFonts: [],
    assetFolders: [
      { id: 'folder-favorites', name: 'Favorites' },
      { id: 'folder-events', name: 'Events & Branding' },
    ],
    videoTimeline: createInitialVideoState(),
  };
}

function downscaleForAi(canvas: HTMLCanvasElement, maxDim = 960): string {
  const scale = Math.min(1, maxDim / Math.max(canvas.width, canvas.height));
  const w = Math.max(32, Math.round(canvas.width * scale));
  const h = Math.max(32, Math.round(canvas.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx?.drawImage(canvas, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.85);
}

export default function HereCollageApp() {
  const [view, setView] = useState<'landing' | 'studio'>('landing');
  const [mode, setMode] = useState<'collage' | 'design' | 'video' | 'passport' | 'bulk' | 'tools'>('collage');
  const [activeProTool, setActiveProTool] = useState<ProToolId>('full-audio');
  const [studioTheme, setStudioTheme] = useState<StudioThemeId>('studio-light');
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [defaultAiEngine, setDefaultAiEngine] = useState<'local' | 'online'>('local');

  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [project, setProject] = useState<ProjectState>(() => createInitialProject());
  const [past, setPast] = useState<ProjectState[]>([]);
  const [future, setFuture] = useState<ProjectState[]>([]);

  const [leftTab, setLeftTab] = useState<LeftTab>('photos');
  const [selectedCellIds, setSelectedCellIds] = useState<string[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [topBarDocked, setTopBarDocked] = useState(true);
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [aiStatusError, setAiStatusError] = useState<{ msg: string; hint?: string } | null>(null);
  const [aiProgressLabel, setAiProgressLabel] = useState<string | null>(null);
  const lastAiRetryRef = useRef<(() => Promise<void>) | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [autosaveInfo, setAutosaveInfo] = useState<{
    savedAt: number;
    photoCount: number;
    pageCount: number;
  } | null>(null);
  const [savedProjects, setSavedProjects] = useState<ProjectSummary[]>([]);
  const [photoEditorState, setPhotoEditorState] = useState<{
    isOpen: boolean;
    photoId: string | null;
    targetMode: 'collage' | 'design';
    cellId?: string;
  }>({ isOpen: false, photoId: null, targetMode: 'collage' });
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clipboardLayerRef = useRef<
    | { kind: 'cell'; data: CollageCell }
    | { kind: 'text'; data: TextOverlay }
    | { kind: 'sticker'; data: StickerOverlay }
    | null
  >(null);

  const t = getTranslations(language);
  const activeThemeDef =
    STUDIO_THEMES.find((th) => th.id === studioTheme) || STUDIO_THEMES[0];

  const showToast = useCallback((message: string, type: 'info' | 'error' = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  }, []);

  // Theme, Language, AI Engine & Autosave initialization
  useEffect(() => {
    const saved =
      typeof window !== 'undefined' ? localStorage.getItem('herecollage_studio_theme') : null;
    if (saved && STUDIO_THEMES.some((th) => th.id === saved)) {
      const themeDef = STUDIO_THEMES.find((th) => th.id === saved)!;
      document.documentElement.classList.toggle('dark', themeDef.isDark);
      document.documentElement.setAttribute('data-studio-theme', themeDef.id);
      Promise.resolve().then(() => setStudioTheme(themeDef.id));
    } else {
      const legacy =
        typeof window !== 'undefined' ? localStorage.getItem('herecollage_theme') : null;
      if (legacy === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-studio-theme', 'obsidian-dark');
        Promise.resolve().then(() => setStudioTheme('obsidian-dark'));
      } else {
        document.documentElement.setAttribute('data-studio-theme', 'studio-light');
      }
    }

    const savedLang =
      typeof window !== 'undefined' ? localStorage.getItem('herecollage_lang') : null;
    if (savedLang === 'en' || savedLang === 'ne' || savedLang === 'hi') {
      document.documentElement.lang = savedLang;
      Promise.resolve().then(() => setLanguage(savedLang));
    } else {
      document.documentElement.lang = 'en';
    }

    const savedAi =
      typeof window !== 'undefined' ? localStorage.getItem('herecollage_ai_engine') : null;
    if (savedAi === 'local' || savedAi === 'online') {
      Promise.resolve().then(() => setDefaultAiEngine(savedAi));
    }

    getAutosaveMetadata().then((meta) => {
      if (meta && meta.photoCount > 0) setAutosaveInfo(meta);
    });
    listProjectsFromIDB().then(setSavedProjects);
  }, []);

  // Recover automatically once if a stale browser tab or cached chunk triggers ChunkLoadError
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isChunkErrorText = (msg: string) =>
      /ChunkLoadError|Loading chunk .* failed|Failed to fetch dynamically imported module|Unexpected token '<'/i.test(
        msg
      );

    const recoverStaleChunk = () => {
      try {
        if (sessionStorage.getItem('hc_chunk_reload_once') === '1') return;
        sessionStorage.setItem('hc_chunk_reload_once', '1');
      } catch {
        // Ignore sessionStorage restriction
      }
      const cleanupPromises: Promise<unknown>[] = [];
      if ('serviceWorker' in navigator) {
        cleanupPromises.push(
          navigator.serviceWorker
            .getRegistrations()
            .then((regs) => Promise.all(regs.map((r) => r.unregister())))
            .catch(() => undefined)
        );
      }
      if ('caches' in window) {
        cleanupPromises.push(
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .catch(() => undefined)
        );
      }
      Promise.all(cleanupPromises).finally(() => {
        window.location.reload();
      });
    };

    const onWindowError = (event: ErrorEvent) => {
      const msg = event.message || event.error?.message || '';
      const filename = event.filename || '';
      if (
        isChunkErrorText(msg) ||
        (filename.includes('/_next/static/chunks/') && msg.toLowerCase().includes('syntaxerror'))
      ) {
        recoverStaleChunk();
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg =
        typeof reason === 'string'
          ? reason
          : reason?.message || reason?.name || '';
      if (isChunkErrorText(String(msg))) {
        recoverStaleChunk();
      }
    };

    // Clear the one-shot guard shortly after a clean boot
    const resetTimer = window.setTimeout(() => {
      try {
        sessionStorage.removeItem('hc_chunk_reload_once');
      } catch {
        // Ignore
      }
    }, 8000);

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.clearTimeout(resetTimer);
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  const handleChangeLanguage = (lang: AppLanguage) => {
    setLanguage(lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('herecollage_lang', lang);
    }
  };

  const handleChangeDefaultAiEngine = (engine: 'local' | 'online') => {
    setDefaultAiEngine(engine);
    if (typeof window !== 'undefined') {
      localStorage.setItem('herecollage_ai_engine', engine);
    }
  };

  const handleChangeStudioTheme = (themeId: StudioThemeId) => {
    const def = STUDIO_THEMES.find((th) => th.id === themeId) || STUDIO_THEMES[0];
    setStudioTheme(def.id);
    document.documentElement.classList.toggle('dark', def.isDark);
    document.documentElement.setAttribute('data-studio-theme', def.id);
    localStorage.setItem('herecollage_studio_theme', def.id);
  };

  const toggleDarkMode = () => {
    handleChangeStudioTheme(activeThemeDef.isDark ? 'studio-light' : 'obsidian-dark');
  };

  // Active page helpers
  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const [fallbackDesignPage] = useState<CollagePage>(() => createInitialDesignPage());
  const designPagesList =
    project.designPages && project.designPages.length > 0
      ? project.designPages
      : [project.designPage || fallbackDesignPage];
  const activeDesignPage =
    designPagesList.find((p) => p.id === project.activeDesignPageId) || designPagesList[0];

  // Commit project mutation with Undo history
  const commitProject = useCallback(
    (updater: (prev: ProjectState) => ProjectState, recordHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (recordHistory) {
          setPast((p) => [...p.slice(-39), prev]);
          setFuture([]);
        }
        return { ...next, updatedAt: Date.now() };
      });
    },
    []
  );

  const updateActivePage = useCallback(
    (updater: (page: CollagePage) => CollagePage, recordHistory = true) => {
      commitProject(
        (prev) => ({
          ...prev,
          pages: prev.pages.map((pg) =>
            pg.id === prev.activePageId ? updater(pg) : pg
          ),
        }),
        recordHistory
      );
    },
    [commitProject]
  );

  const updateDesignPage = useCallback(
    (updater: (page: CollagePage) => CollagePage, recordHistory = true) => {
      commitProject(
        (prev) => {
          const list =
            prev.designPages && prev.designPages.length > 0
              ? prev.designPages
              : [prev.designPage || fallbackDesignPage];
          const targetId =
            prev.activeDesignPageId && list.some((p) => p.id === prev.activeDesignPageId)
              ? prev.activeDesignPageId
              : list[0].id;
          const nextList = list.map((p) => (p.id === targetId ? updater(p) : p));
          const updatedActive = nextList.find((p) => p.id === targetId) || nextList[0];
          return {
            ...prev,
            designPage: updatedActive,
            designPages: nextList,
            activeDesignPageId: targetId,
          };
        },
        recordHistory
      );
    },
    [commitProject, fallbackDesignPage]
  );

  const handleMoveGroupDelta = useCallback(
    (groupId: string, dx: number, dy: number) => {
      updateActivePage((pg) => ({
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
    },
    [updateActivePage]
  );

  // Project Management CRUD + Multi-Canvas Handlers
  const handleRenameProject = (newName: string) => {
    commitProject((prev) => ({ ...prev, name: newName }), false);
    void renameNamedProjectInIDB(project.id, newName).then(setSavedProjects);
  };

  const handleNewBlankProject = () => {
    const blankCanvas = createBlankDesignPage('Blank Canvas 1', 1080, 1080, 'px', 150, 'ig-post');
    const fresh = createInitialProject();
    fresh.name = 'Untitled Blank Canvas';
    fresh.designPage = blankCanvas;
    fresh.designPages = [blankCanvas];
    fresh.activeDesignPageId = blankCanvas.id;
    setProject(fresh);
    setPast([]);
    setFuture([]);
    setSelectedCellIds([]);
    setSelectedTextId(null);
    setSelectedStickerId(null);
    showToast('Created blank single-canvas project.');
  };

  const handleSaveProjectNow = async () => {
    await saveProjectToIDB(project, photos);
    const updatedList = await saveNamedProjectToIDB(project, photos);
    setSavedProjects(updatedList);
    showToast(`Saved "${project.name}" locally.`);
  };

  const handleSaveAsProject = async (name: string) => {
    const cloned: ProjectState = {
      ...JSON.parse(JSON.stringify(project)),
      id: uid('proj'),
      name,
      updatedAt: Date.now(),
    };
    setProject(cloned);
    const updatedList = await saveNamedProjectToIDB(cloned, photos);
    setSavedProjects(updatedList);
    showToast(`Saved copy as "${name}".`);
  };

  const handleLoadProjectById = async (id: string) => {
    const loaded = await loadNamedProjectFromIDB(id);
    if (!loaded) {
      showToast('Could not load saved project.', 'error');
      return;
    }
    if (loaded.project.customFonts?.length) {
      await Promise.all(loaded.project.customFonts.map((f) => registerCustomFont(f)));
    }
    setPhotos(loaded.photos);
    setProject(loaded.project);
    setPast([]);
    setFuture([]);
    setSelectedCellIds([]);
    setSelectedTextId(null);
    setSelectedStickerId(null);
    showToast(`Loaded "${loaded.project.name}".`);
  };

  const handleDuplicateProjectById = async () => {
    await handleSaveAsProject(`${project.name} Copy`);
  };

  const handleDeleteProjectById = async (id: string) => {
    const updatedList = await deleteNamedProjectFromIDB(id);
    setSavedProjects(updatedList);
    showToast('Deleted saved project.');
  };

  const handleSwitchDesignPage = (pageId: string) => {
    commitProject((prev) => {
      const target = designPagesList.find((p) => p.id === pageId);
      if (!target) return prev;
      return {
        ...prev,
        activeDesignPageId: target.id,
        designPage: target,
      };
    }, false);
  };

  const handleAddBlankDesignPage = () => {
    const np = createBlankDesignPage(
      `Canvas ${designPagesList.length + 1}`,
      activeDesignPage.canvas.width,
      activeDesignPage.canvas.height,
      activeDesignPage.canvas.unit,
      activeDesignPage.canvas.dpi,
      activeDesignPage.canvas.presetId
    );
    commitProject((prev) => ({
      ...prev,
      designPages: [...designPagesList, np],
      activeDesignPageId: np.id,
      designPage: np,
    }));
    showToast(`Added ${np.name}.`);
  };

  const handleDuplicateDesignPage = (pageId: string) => {
    const src = designPagesList.find((p) => p.id === pageId);
    if (!src) return;
    const dup: CollagePage = {
      ...JSON.parse(JSON.stringify(src)),
      id: uid('design'),
      name: `${src.name} Copy`,
    };
    commitProject((prev) => ({
      ...prev,
      designPages: [...designPagesList, dup],
      activeDesignPageId: dup.id,
      designPage: dup,
    }));
  };

  const handleDeleteDesignPage = (pageId: string) => {
    if (designPagesList.length <= 1) return;
    const remaining = designPagesList.filter((p) => p.id !== pageId);
    const nextActive =
      activeDesignPage.id === pageId ? remaining[0] : activeDesignPage;
    commitProject((prev) => ({
      ...prev,
      designPages: remaining,
      activeDesignPageId: nextActive.id,
      designPage: nextActive,
    }));
  };

  const handleRenameDesignPage = (pageId: string, name: string) => {
    commitProject(
      (prev) => {
        const nextList = designPagesList.map((p) => (p.id === pageId ? { ...p, name } : p));
        return {
          ...prev,
          designPages: nextList,
          designPage: nextList.find((p) => p.id === activeDesignPage.id) || nextList[0],
        };
      },
      false
    );
  };

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [project, ...f]);
    setProject(previous);
  }, [past, project]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, project]);
    setProject(next);
  }, [future, project]);

  // Autosave to IndexedDB
  useEffect(() => {
    if (photos.length === 0 && past.length === 0) return;
    const t = setTimeout(() => {
      saveProjectToIDB(project, photos);
    }, 1200);
    return () => clearTimeout(t);
  }, [project, photos, past.length]);

  // Handle photo ingestion + automatic layout distribution
  const handleFilesSelected = useCallback(
    async (files: File[], targetCellId: string | null = null, enterStudio = true) => {
      if (files.length === 0) return;
      setUploadProgress({ done: 0, total: files.length });
      const { assets, errors } = await ingestImageFiles(files, photos.length, (done, total) => {
        setUploadProgress({ done, total });
      });
      setUploadProgress(null);

      if (errors.length > 0) {
        showToast(errors[0], 'error');
      }

      if (assets.length > 0) {
        const nextPhotos = [...photos, ...assets];
        setPhotos(nextPhotos);

        if (targetCellId) {
          updateActivePage((pg) => ({
            ...pg,
            cells: pg.cells.map((c) =>
              c.id === targetCellId ? { ...c, photoId: assets[0].id } : c
            ),
          }));
        } else if (mode === 'collage') {
          updateActivePage((pg) => {
            const gen = generateCollageLayout(
              nextPhotos,
              pg.layoutStyle,
              pg.canvas.pixelWidth,
              pg.canvas.pixelHeight,
              pg.seed,
              pg.columns,
              pg.rows
            );
            return {
              ...pg,
              cells: gen.cells,
              columns: gen.columns,
              rows: gen.rows,
            };
          });
        }

        if (enterStudio) setView('studio');
        showToast(`Added ${assets.length} photo(s) locally (${nextPhotos.length}/100).`);
      }
    },
    [photos, mode, showToast, updateActivePage]
  );

  const handleLoadSamples = async () => {
    const samples = await loadSamplePhotos();
    if (samples.length === 0) return;
    const nextPhotos = [...photos, ...samples].slice(0, 100);
    setPhotos(nextPhotos);
    updateActivePage((pg) => {
      const gen = generateCollageLayout(
        nextPhotos,
        pg.layoutStyle,
        pg.canvas.pixelWidth,
        pg.canvas.pixelHeight,
        pg.seed,
        pg.columns,
        pg.rows
      );
      return {
        ...pg,
        cells: gen.cells,
        columns: gen.columns,
        rows: gen.rows,
      };
    });
    setView('studio');
    showToast('Loaded 4 studio sample photographs.');
  };

  const handleRestoreSession = async () => {
    const restored = await loadProjectFromIDB();
    if (restored) {
      if (restored.project.customFonts?.length) {
        await Promise.all(restored.project.customFonts.map((f) => registerCustomFont(f)));
      }
      setPhotos(restored.photos);
      setProject(restored.project);
      setPast([]);
      setFuture([]);
      setView('studio');
      showToast(`Restored session (${restored.photos.length} photos).`);
    }
  };

  const handleDuplicateCell = useCallback(
    (cellId: string) => {
      const src = activePage.cells.find((c) => c.id === cellId);
      if (!src) return;
      const maxZ = Math.max(...activePage.cells.map((c) => c.zIndex), 1);
      const copy: CollageCell = {
        ...src,
        id: uid('cell'),
        name: src.name ? `${src.name} Copy` : undefined,
        x: Math.min(0.85, src.x + 0.04),
        y: Math.min(0.85, src.y + 0.04),
        zIndex: maxZ + 1,
      };
      updateActivePage((pg) => ({ ...pg, cells: [...pg.cells, copy] }));
      setSelectedCellIds([copy.id]);
      setSelectedTextId(null);
      setSelectedStickerId(null);
    },
    [activePage.cells, updateActivePage]
  );

  const handleDuplicateText = useCallback(
    (textId: string) => {
      const src = activePage.texts.find((t) => t.id === textId);
      if (!src) return;
      const copy: TextOverlay = {
        ...src,
        id: uid('txt'),
        name: src.name ? `${src.name} Copy` : undefined,
        x: Math.min(0.92, src.x + 0.04),
        y: Math.min(0.92, src.y + 0.04),
      };
      updateActivePage((pg) => ({ ...pg, texts: [...pg.texts, copy] }));
      setSelectedTextId(copy.id);
      setSelectedCellIds([]);
      setSelectedStickerId(null);
    },
    [activePage.texts, updateActivePage]
  );

  const handleDuplicateSticker = useCallback(
    (stickerId: string) => {
      const src = activePage.stickers.find((s) => s.id === stickerId);
      if (!src) return;
      const copy: StickerOverlay = {
        ...src,
        id: uid('stk'),
        x: Math.min(0.92, src.x + 0.04),
        y: Math.min(0.92, src.y + 0.04),
      };
      updateActivePage((pg) => ({ ...pg, stickers: [...pg.stickers, copy] }));
      setSelectedStickerId(copy.id);
      setSelectedCellIds([]);
      setSelectedTextId(null);
    },
    [activePage.stickers, updateActivePage]
  );

  const handleReorderLayer = useCallback(
    (kind: 'cell' | 'text' | 'sticker', id: string, direction: 'up' | 'down') => {
      updateActivePage((pg) => {
        if (kind === 'text') {
          const idx = pg.texts.findIndex((t) => t.id === id);
          if (idx === -1) return pg;
          const target = direction === 'up' ? idx + 1 : idx - 1;
          if (target < 0 || target >= pg.texts.length) return pg;
          const next = [...pg.texts];
          [next[idx], next[target]] = [next[target], next[idx]];
          return { ...pg, texts: next };
        }
        if (kind === 'sticker') {
          const idx = pg.stickers.findIndex((s) => s.id === id);
          if (idx === -1) return pg;
          const target = direction === 'up' ? idx + 1 : idx - 1;
          if (target < 0 || target >= pg.stickers.length) return pg;
          const next = [...pg.stickers];
          [next[idx], next[target]] = [next[target], next[idx]];
          return { ...pg, stickers: next };
        }
        const sorted = [...pg.cells].sort((a, b) => a.zIndex - b.zIndex);
        const idx = sorted.findIndex((c) => c.id === id);
        if (idx === -1) return pg;
        const target = direction === 'up' ? idx + 1 : idx - 1;
        if (target < 0 || target >= sorted.length) return pg;
        [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
        const zMap = new Map<string, number>(sorted.map((c, i) => [c.id, i + 1]));
        return {
          ...pg,
          cells: pg.cells.map((c) => ({ ...c, zIndex: zMap.get(c.id) ?? c.zIndex })),
        };
      });
    },
    [updateActivePage]
  );

  // Global clipboard paste handler (OS Images + Copied Studio Layer)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      const items = e.clipboardData?.items;
      const files: File[] = [];
      if (items) {
        for (const item of Array.from(items)) {
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) files.push(f);
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        handleFilesSelected(files, null, true);
        return;
      }
      if (!isTyping && view === 'studio' && mode === 'collage' && clipboardLayerRef.current) {
        e.preventDefault();
        const clip = clipboardLayerRef.current;
        if (clip.kind === 'text') {
          const copy: TextOverlay = {
            ...clip.data,
            id: uid('txt'),
            x: Math.min(0.92, clip.data.x + 0.04),
            y: Math.min(0.92, clip.data.y + 0.04),
          };
          updateActivePage((pg) => ({ ...pg, texts: [...pg.texts, copy] }));
          setSelectedTextId(copy.id);
          setSelectedCellIds([]);
          setSelectedStickerId(null);
        } else if (clip.kind === 'sticker') {
          const copy: StickerOverlay = {
            ...clip.data,
            id: uid('stk'),
            x: Math.min(0.92, clip.data.x + 0.04),
            y: Math.min(0.92, clip.data.y + 0.04),
          };
          updateActivePage((pg) => ({ ...pg, stickers: [...pg.stickers, copy] }));
          setSelectedStickerId(copy.id);
          setSelectedCellIds([]);
          setSelectedTextId(null);
        } else {
          const maxZ = Math.max(...activePage.cells.map((c) => c.zIndex), 1);
          const copy: CollageCell = {
            ...clip.data,
            id: uid('cell'),
            x: Math.min(0.85, clip.data.x + 0.04),
            y: Math.min(0.85, clip.data.y + 0.04),
            zIndex: maxZ + 1,
          };
          updateActivePage((pg) => ({ ...pg, cells: [...pg.cells, copy] }));
          setSelectedCellIds([copy.id]);
          setSelectedTextId(null);
          setSelectedStickerId(null);
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFilesSelected, view, mode, updateActivePage, activePage.cells]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedTextId) {
      updateActivePage((pg) => ({
        ...pg,
        texts: pg.texts.filter((t) => t.id !== selectedTextId),
      }));
      setSelectedTextId(null);
      return;
    }
    if (selectedStickerId) {
      updateActivePage((pg) => ({
        ...pg,
        stickers: pg.stickers.filter((s) => s.id !== selectedStickerId),
      }));
      setSelectedStickerId(null);
      return;
    }
    if (selectedCellIds.length > 0) {
      updateActivePage((pg) => ({
        ...pg,
        cells: pg.cells.filter((c) => !selectedCellIds.includes(c.id)),
      }));
      setSelectedCellIds([]);
    }
  }, [selectedTextId, selectedStickerId, selectedCellIds, updateActivePage]);

  // Complete Studio Keyboard Shortcuts
  useEffect(() => {
    if (view !== 'studio') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) {
        if (e.key === 'Escape') (target as HTMLElement).blur();
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        if (isCropOpen) setIsCropOpen(false);
        else if (isEventsModalOpen) setIsEventsModalOpen(false);
        else if (isExportOpen) setIsExportOpen(false);
        else if (isPreviewOpen) setIsPreviewOpen(false);
        else if (isShortcutsOpen) setIsShortcutsOpen(false);
        else if (isSettingsOpen) setIsSettingsOpen(false);
        else {
          setSelectedCellIds([]);
          setSelectedTextId(null);
          setSelectedStickerId(null);
        }
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const lower = e.key.toLowerCase();

      if ((mode === 'collage' || mode === 'design') && mod && lower === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((mode === 'collage' || mode === 'design') && mod && lower === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (mode !== 'collage') return;

      if (mod && lower === 'a') {
        e.preventDefault();
        setSelectedCellIds(activePage.cells.map((c) => c.id));
        setSelectedTextId(null);
        setSelectedStickerId(null);
      } else if (mod && lower === 'd') {
        e.preventDefault();
        if (selectedTextId) handleDuplicateText(selectedTextId);
        else if (selectedStickerId) handleDuplicateSticker(selectedStickerId);
        else if (selectedCellIds.length === 1) handleDuplicateCell(selectedCellIds[0]);
      } else if (mod && lower === 'c') {
        if (selectedTextId) {
          const item = activePage.texts.find((t) => t.id === selectedTextId);
          if (item) {
            clipboardLayerRef.current = { kind: 'text', data: { ...item } };
            showToast('Copied text layer.');
          }
        } else if (selectedStickerId) {
          const item = activePage.stickers.find((s) => s.id === selectedStickerId);
          if (item) {
            clipboardLayerRef.current = { kind: 'sticker', data: { ...item } };
            showToast('Copied shape/sticker layer.');
          }
        } else if (selectedCellIds.length === 1) {
          const item = activePage.cells.find((c) => c.id === selectedCellIds[0]);
          if (item) {
            clipboardLayerRef.current = { kind: 'cell', data: { ...item } };
            showToast('Copied photo cell.');
          }
        }
      } else if (mod && (e.key === ']' || e.key === '[')) {
        e.preventDefault();
        const dir = e.key === ']' ? 'up' : 'down';
        if (selectedTextId) handleReorderLayer('text', selectedTextId, dir);
        else if (selectedStickerId) handleReorderLayer('sticker', selectedStickerId, dir);
        else if (selectedCellIds.length === 1) handleReorderLayer('cell', selectedCellIds[0], dir);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      } else if (!mod && lower === 'r') {
        if (selectedTextId) {
          updateActivePage((pg) => ({
            ...pg,
            texts: pg.texts.map((t) =>
              t.id === selectedTextId ? { ...t, rotation: (t.rotation + 90) % 360 } : t
            ),
          }));
        } else if (selectedStickerId) {
          updateActivePage((pg) => ({
            ...pg,
            stickers: pg.stickers.map((s) =>
              s.id === selectedStickerId ? { ...s, rotation: (s.rotation + 90) % 360 } : s
            ),
          }));
        } else if (selectedCellIds.length > 0) {
          updateActivePage((pg) => ({
            ...pg,
            cells: pg.cells.map((c) =>
              selectedCellIds.includes(c.id) ? { ...c, rotation: (c.rotation + 90) % 360 } : c
            ),
          }));
        }
      } else if (!mod && lower === 'l') {
        if (selectedTextId) {
          updateActivePage((pg) => ({
            ...pg,
            texts: pg.texts.map((t) =>
              t.id === selectedTextId ? { ...t, locked: !t.locked } : t
            ),
          }));
        } else if (selectedStickerId) {
          updateActivePage((pg) => ({
            ...pg,
            stickers: pg.stickers.map((s) =>
              s.id === selectedStickerId ? { ...s, locked: !s.locked } : s
            ),
          }));
        } else if (selectedCellIds.length > 0) {
          updateActivePage((pg) => ({
            ...pg,
            cells: pg.cells.map((c) =>
              selectedCellIds.includes(c.id) ? { ...c, locked: !c.locked } : c
            ),
          }));
        }
      } else if (!mod && lower === 'h') {
        if (selectedTextId) {
          updateActivePage((pg) => ({
            ...pg,
            texts: pg.texts.map((t) =>
              t.id === selectedTextId ? { ...t, visible: t.visible === false } : t
            ),
          }));
        } else if (selectedStickerId) {
          updateActivePage((pg) => ({
            ...pg,
            stickers: pg.stickers.map((s) =>
              s.id === selectedStickerId ? { ...s, visible: s.visible === false } : s
            ),
          }));
        } else if (selectedCellIds.length > 0) {
          updateActivePage((pg) => ({
            ...pg,
            cells: pg.cells.map((c) =>
              selectedCellIds.includes(c.id) ? { ...c, visible: c.visible === false } : c
            ),
          }));
        }
      } else if (!mod && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setCanvasZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))));
      } else if (!mod && e.key === '-') {
        e.preventDefault();
        setCanvasZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))));
      } else if (!mod && e.key === '0') {
        e.preventDefault();
        setCanvasZoom(1);
      } else if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        const step = e.shiftKey ? 0.025 : 0.005;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

        if (selectedTextId || selectedStickerId || selectedCellIds.length > 0) {
          e.preventDefault();
        }

        if (selectedTextId) {
          updateActivePage((pg) => ({
            ...pg,
            texts: pg.texts.map((t) =>
              t.id === selectedTextId && !t.locked
                ? {
                    ...t,
                    x: Math.max(0.02, Math.min(0.98, t.x + dx)),
                    y: Math.max(0.02, Math.min(0.98, t.y + dy)),
                  }
                : t
            ),
          }));
        } else if (selectedStickerId) {
          updateActivePage((pg) => ({
            ...pg,
            stickers: pg.stickers.map((s) =>
              s.id === selectedStickerId && !s.locked
                ? {
                    ...s,
                    x: Math.max(0.02, Math.min(0.98, s.x + dx)),
                    y: Math.max(0.02, Math.min(0.98, s.y + dy)),
                  }
                : s
            ),
          }));
        } else if (selectedCellIds.length > 0) {
          updateActivePage((pg) => ({
            ...pg,
            cells: pg.cells.map((c) => {
              if (!selectedCellIds.includes(c.id)) return c;
              if (e.altKey) {
                return {
                  ...c,
                  panX: Math.max(-1, Math.min(1, Number((c.panX + dx * 4).toFixed(2)))),
                  panY: Math.max(-1, Math.min(1, Number((c.panY + dy * 4).toFixed(2)))),
                };
              }
              if (c.locked) return c;
              return {
                ...c,
                x: Math.max(0, Math.min(1 - c.w, c.x + dx)),
                y: Math.max(0, Math.min(1 - c.h, c.y + dy)),
              };
            }),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    mode,
    isCropOpen,
    isEventsModalOpen,
    isExportOpen,
    isPreviewOpen,
    isShortcutsOpen,
    isSettingsOpen,
    handleUndo,
    handleRedo,
    activePage.cells,
    activePage.texts,
    activePage.stickers,
    selectedTextId,
    selectedStickerId,
    selectedCellIds,
    handleDeleteSelected,
    handleDuplicateCell,
    handleDuplicateText,
    handleDuplicateSticker,
    handleReorderLayer,
    updateActivePage,
    showToast,
  ]);

  // Custom Font Upload & Google Font Loader
  const allFonts: CustomFontEntry[] = [
    ...BUILTIN_FONTS,
    ...(project.customFonts || []),
  ];

  const handleUploadCustomFont = useCallback(
    async (file: File) => {
      try {
        const entry = await createUploadedFontEntry(file);
        commitProject((prev) => ({
          ...prev,
          customFonts: [...(prev.customFonts || []), entry],
        }));
        if (selectedTextId) {
          updateActivePage((pg) => ({
            ...pg,
            texts: pg.texts.map((t) =>
              t.id === selectedTextId ? { ...t, fontFamily: entry.family } : t
            ),
          }));
        }
        showToast(`Loaded custom font "${entry.label}".`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load font file.', 'error');
      }
    },
    [commitProject, selectedTextId, showToast, updateActivePage]
  );

  const handleAddGoogleFont = async (fontName: string) => {
    const clean = fontName.trim();
    if (!clean) return;
    const entry: CustomFontEntry = {
      id: uid('gfont'),
      label: clean,
      family: `"${clean}", sans-serif`,
      source: 'google',
    };
    await registerCustomFont(entry);
    commitProject((prev) => ({
      ...prev,
      customFonts: [...(prev.customFonts || []), entry],
    }));
    if (selectedTextId) {
      updateActivePage((pg) => ({
        ...pg,
        texts: pg.texts.map((t) =>
          t.id === selectedTextId ? { ...t, fontFamily: entry.family } : t
        ),
      }));
    }
    showToast(`Added Google Font "${clean}".`);
  };

  // Local & Online Background Remover
  const handleRemovePhotoBg = async (
    photoId: string,
    engine: 'local' | 'online',
    localMode: LocalBgRemoveMode,
    tolerance: number,
    chromaHex: string
  ) => {
    const photo = photos.find((p) => p.id === photoId);
    if (!photo) return;
    setIsProcessingPhoto(true);
    setAiStatusError(null);
    if (engine === 'online') {
      setAiProgressLabel('Isolating subject via Gemini AI...');
      lastAiRetryRef.current = () =>
        handleRemovePhotoBg(photoId, engine, localMode, tolerance, chromaHex);
    }
    try {
      const canvas = await renderPhotoToTempCanvas(photo, 2400);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      if (engine === 'local' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        removeBackgroundLocal(ctx, canvas.width, canvas.height, localMode, tolerance, chromaHex);
        const edited = await createEditedPhotoAsset(photo, canvas, 'nobg');
        setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
        showToast(
          engine === 'online'
            ? 'Offline mode: removed background locally in browser.'
            : 'Removed background locally in browser.'
        );
      } else {
        try {
          const b64 = downscaleForAi(canvas);
          const data = await postAiJson<{
            contour?: { x: number; y: number }[];
            featherPx?: number;
            subjectLabel?: string;
          }>('/api/ai-photo', {
            action: 'remove-bg',
            imageBase64: b64,
            mimeType: 'image/jpeg',
          });
          if (!Array.isArray(data.contour) || data.contour.length < 3) {
            throw new Error('Could not detect a clear foreground silhouette.');
          }
          applyPolygonMask(ctx, canvas.width, canvas.height, data.contour, data.featherPx ?? 4);
          const edited = await createEditedPhotoAsset(photo, canvas, 'ai_nobg');
          setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
          showToast(
            data.subjectLabel
              ? `Isolated subject (${data.subjectLabel}) via Online AI.`
              : 'Background removed via Online AI.'
          );
        } catch (aiErr) {
          if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
            removeBackgroundLocal(ctx, canvas.width, canvas.height, localMode, tolerance, chromaHex);
            const edited = await createEditedPhotoAsset(photo, canvas, 'nobg');
            setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
            showToast('Offline fallback: removed background locally in browser.');
          } else {
            throw aiErr;
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Background removal failed.';
      const hint = err instanceof AiRequestError ? err.actionHint : undefined;
      if (engine === 'online') setAiStatusError({ msg, hint });
      showToast(msg, 'error');
    } finally {
      setIsProcessingPhoto(false);
      setAiProgressLabel(null);
    }
  };

  // Local & Online Photo Enhancer
  const handleEnhancePhoto = async (photoId: string, engine: 'local' | 'online') => {
    const photo = photos.find((p) => p.id === photoId);
    if (!photo) return;
    setIsProcessingPhoto(true);
    setAiStatusError(null);
    if (engine === 'online') {
      setAiProgressLabel('Analyzing lighting & color balance with Gemini AI...');
      lastAiRetryRef.current = () => handleEnhancePhoto(photoId, engine);
    }
    try {
      const canvas = await renderPhotoToTempCanvas(photo, 2400);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      if (engine === 'local' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        applyPhotoEnhancements(ctx, canvas.width, canvas.height, {
          autoTone: true,
          brightness: 103,
          contrast: 108,
          saturation: 105,
          vibrance: 20,
          highlights: -8,
          shadows: 14,
          clarity: 18,
          warmth: 3,
          sharpness: 14,
          denoise: 10,
          vignette: 0,
        });
        const edited = await createEditedPhotoAsset(photo, canvas, 'enhanced');
        setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
        showToast(
          engine === 'online'
            ? 'Offline mode: enhanced tone & sharpness locally.'
            : 'Enhanced tone, clarity, and sharpness locally.'
        );
      } else {
        try {
          const b64 = downscaleForAi(canvas);
          const data = await postAiJson<{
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
            summary?: string;
          }>('/api/ai-photo', {
            action: 'enhance',
            imageBase64: b64,
            mimeType: 'image/jpeg',
          });
          applyPhotoEnhancements(ctx, canvas.width, canvas.height, {
            autoTone: Boolean(data.autoTone),
            brightness: data.brightness ?? 100,
            contrast: data.contrast ?? 100,
            saturation: data.saturation ?? 100,
            vibrance: data.vibrance ?? 0,
            highlights: data.highlights ?? 0,
            shadows: data.shadows ?? 0,
            clarity: data.clarity ?? 0,
            warmth: data.warmth ?? 0,
            sharpness: data.sharpness ?? 0,
            denoise: data.denoise ?? 0,
            vignette: data.vignette ?? 0,
          });
          const edited = await createEditedPhotoAsset(photo, canvas, 'ai_enhanced');
          setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
          showToast(data.summary ? `Online AI: ${data.summary}` : 'Enhanced photo via Online AI.');
        } catch (aiErr) {
          if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
            applyPhotoEnhancements(ctx, canvas.width, canvas.height, {
              autoTone: true,
              brightness: 103,
              contrast: 108,
              saturation: 105,
              vibrance: 20,
              highlights: -8,
              shadows: 14,
              clarity: 18,
              warmth: 3,
              sharpness: 14,
              denoise: 10,
              vignette: 0,
            });
            const edited = await createEditedPhotoAsset(photo, canvas, 'enhanced');
            setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
            showToast('Offline fallback: enhanced photo locally.');
          } else {
            throw aiErr;
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Photo enhancement failed.';
      const hint = err instanceof AiRequestError ? err.actionHint : undefined;
      if (engine === 'online') setAiStatusError({ msg, hint });
      showToast(msg, 'error');
    } finally {
      setIsProcessingPhoto(false);
      setAiProgressLabel(null);
    }
  };

  // AI Prompt-Based Photo Editor (Gemini 4 Hydrogen + Local Pixel Engine)
  const handlePromptEditPhoto = async (photoId: string, prompt: string) => {
    const photo = photos.find((p) => p.id === photoId);
    if (!photo) return;
    setIsProcessingPhoto(true);
    setAiStatusError(null);
    setAiProgressLabel('Applying AI prompt edit...');
    lastAiRetryRef.current = () => handlePromptEditPhoto(photoId, prompt);
    try {
      const canvas = await renderPhotoToTempCanvas(photo, 2400);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      try {
        const b64 = downscaleForAi(canvas);
        const data = await postAiJson<{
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
          removeBackground?: boolean;
          contour?: { x: number; y: number }[];
          featherPx?: number;
          summary?: string;
        }>('/api/ai-photo', {
          action: 'prompt-edit',
          imageBase64: b64,
          mimeType: 'image/jpeg',
          prompt,
        });

        applyPhotoEnhancements(ctx, canvas.width, canvas.height, {
          autoTone: Boolean(data.autoTone),
          brightness: data.brightness ?? 100,
          contrast: data.contrast ?? 100,
          saturation: data.saturation ?? 100,
          vibrance: data.vibrance ?? 0,
          highlights: data.highlights ?? 0,
          shadows: data.shadows ?? 0,
          clarity: data.clarity ?? 0,
          warmth: data.warmth ?? 0,
          sharpness: data.sharpness ?? 0,
          denoise: data.denoise ?? 0,
          vignette: data.vignette ?? 0,
          sepia: data.sepia ?? 0,
          grayscale: data.grayscale ?? 0,
          tintHex: data.tintHex || '#FFFFFF',
          tintOpacity: data.tintOpacity ?? 0,
        });

        if (data.removeBackground && Array.isArray(data.contour) && data.contour.length >= 3) {
          applyPolygonMask(ctx, canvas.width, canvas.height, data.contour, data.featherPx ?? 4);
        }

        const edited = await createEditedPhotoAsset(photo, canvas, 'ai_edit');
        setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
        showToast(data.summary ? `AI Edit: ${data.summary}` : 'Applied AI prompt edit.');
      } catch (aiErr) {
        if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
          const pLow = prompt.toLowerCase();
          const wantsBg = /remove\s*bg|background|cutout|transparent/.test(pLow);
          const wantsWarm = /warm|gold|sunset|golden/.test(pLow);
          const wantsBw = /black|white|b&w|bw|noir|mono/.test(pLow);
          const wantsVintage = /vintage|sepia|retro|film/.test(pLow);
          const wantsCool = /cool|blue|winter|cinematic/.test(pLow);
          applyPhotoEnhancements(ctx, canvas.width, canvas.height, {
            autoTone: true,
            brightness: /bright|light/.test(pLow) ? 110 : 103,
            contrast: /crisp|hdr|dramatic|contrast/.test(pLow) ? 116 : 108,
            saturation: wantsBw ? 0 : /vibrant|pop|vivid/.test(pLow) ? 122 : 106,
            vibrance: wantsBw ? 0 : 18,
            highlights: -6,
            shadows: 12,
            clarity: 20,
            warmth: wantsWarm ? 22 : wantsCool ? -16 : 0,
            sharpness: 16,
            denoise: 8,
            vignette: /vignette|portrait|dramatic/.test(pLow) ? 24 : 0,
            sepia: wantsVintage ? 55 : 0,
            grayscale: wantsBw ? 100 : 0,
          });
          if (wantsBg) {
            removeBackgroundLocal(ctx, canvas.width, canvas.height, 'edge-flood', 32, '#FFFFFF');
          }
          const edited = await createEditedPhotoAsset(photo, canvas, 'offline_edit');
          setPhotos((prev) => prev.map((p) => (p.id === photoId ? edited : p)));
          showToast('Offline prompt edit applied locally in browser.');
        } else {
          throw aiErr;
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI prompt edit failed.';
      const hint = err instanceof AiRequestError ? err.actionHint : undefined;
      setAiStatusError({ msg, hint });
      showToast(msg, 'error');
    } finally {
      setIsProcessingPhoto(false);
      setAiProgressLabel(null);
    }
  };

  // AI Vector Artwork Generator -> PNG PhotoAsset + MediaAsset inserted into library & cell
  const handleGenerateAiArtwork = async (prompt: string) => {
    if (photos.length >= 100) {
      showToast('Project has reached the 100-photo limit.', 'error');
      return;
    }
    setIsProcessingPhoto(true);
    setAiStatusError(null);
    setAiProgressLabel('Generating AI vector artwork...');
    lastAiRetryRef.current = () => handleGenerateAiArtwork(prompt);
    try {
      let svgMarkup: string;
      let svgTitle: string;
      let usedOffline = false;
      try {
        const data = await postAiJson<{ svg?: string; title?: string }>('/api/ai-photo', {
          action: 'prompt-artwork',
          prompt,
        });
        if (!data.svg) throw new Error('AI did not return vector graphic markup.');
        svgMarkup = data.svg;
        svgTitle = data.title || 'AI Graphic';
      } catch (aiErr) {
        if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
          const fallback = buildOfflineProceduralSvg(prompt);
          svgMarkup = fallback.svg;
          svgTitle = fallback.title;
          usedOffline = true;
        } else {
          throw aiErr;
        }
      }

      const asset = await svgMarkupToPhotoAsset(
        uid('aiart'),
        svgTitle,
        svgMarkup
      );
      const nextPhotos = [...photos, asset];
      setPhotos(nextPhotos);

      const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml' });
      const svgUrl = URL.createObjectURL(svgBlob);
      setMediaAssets((prev) => [
        {
          id: uid('media'),
          name: `${svgTitle}.svg`,
          kind: 'svg',
          mimeType: 'image/svg+xml',
          size: svgBlob.size,
          url: svgUrl,
          thumbUrl: svgUrl,
          width: 1000,
          height: 1000,
          blob: svgBlob,
        },
        ...prev,
      ]);

      const targetCellId =
        selectedCellIds[0] ||
        activePage.cells.find((c) => !c.photoId)?.id ||
        null;

      if (targetCellId) {
        updateActivePage((pg) => ({
          ...pg,
          cells: pg.cells.map((c) =>
            c.id === targetCellId ? { ...c, photoId: asset.id } : c
          ),
        }));
      } else {
        updateActivePage((pg) => {
          const gen = generateCollageLayout(
            nextPhotos,
            pg.layoutStyle,
            pg.canvas.pixelWidth,
            pg.canvas.pixelHeight,
            pg.seed,
            pg.columns,
            pg.rows
          );
          return {
            ...pg,
            cells: gen.cells,
            columns: gen.columns,
            rows: gen.rows,
          };
        });
      }

      showToast(
        usedOffline
          ? `Offline procedural graphic "${asset.name}" added to studio.`
          : `Created AI graphic "${asset.name}" and added to studio.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI artwork creation failed.';
      const hint = err instanceof AiRequestError ? err.actionHint : undefined;
      setAiStatusError({ msg, hint });
      showToast(msg, 'error');
    } finally {
      setIsProcessingPhoto(false);
      setAiProgressLabel(null);
    }
  };

  // Layout & Cell Handlers
  const handleSelectLayout = (style: LayoutStyle) => {
    updateActivePage((pg) => {
      const gen = generateCollageLayout(
        photos,
        style,
        pg.canvas.pixelWidth,
        pg.canvas.pixelHeight,
        pg.seed,
        pg.columns,
        pg.rows,
        pg.cells
      );
      return {
        ...pg,
        layoutStyle: style,
        cells: gen.cells,
        columns: gen.columns,
        rows: gen.rows,
        gap: gen.suggestedGap ?? pg.gap,
        padding: gen.suggestedPadding ?? pg.padding,
        background: gen.suggestedBackground
          ? { ...pg.background, ...gen.suggestedBackground }
          : pg.background,
      };
    });
  };

  const handleShuffleLayout = () => {
    updateActivePage((pg) => {
      const nextSeed = pg.seed + 1;
      const gen = generateCollageLayout(
        photos,
        pg.layoutStyle,
        pg.canvas.pixelWidth,
        pg.canvas.pixelHeight,
        nextSeed,
        pg.columns,
        pg.rows,
        pg.cells
      );
      return {
        ...pg,
        seed: nextSeed,
        cells: gen.cells,
        columns: gen.columns,
        rows: gen.rows,
      };
    });
  };

  const handleUpdateGridDimensions = (cols: number, rows: number) => {
    updateActivePage((pg) => {
      const gen = generateCollageLayout(
        photos,
        'custom-manual',
        pg.canvas.pixelWidth,
        pg.canvas.pixelHeight,
        pg.seed,
        cols,
        rows
      );
      return {
        ...pg,
        layoutStyle: 'custom-manual',
        columns: cols,
        rows: rows,
        cells: gen.cells,
      };
    });
  };

  const handleAddManualCell = () => {
    const nextPhoto = photos[activePage.cells.length % Math.max(1, photos.length)] || null;
    const newCell: CollageCell = {
      id: uid('cell'),
      photoId: nextPhoto ? nextPhoto.id : null,
      x: 0.35,
      y: 0.35,
      w: 0.3,
      h: 0.3,
      zIndex: activePage.cells.length + 1,
      locked: false,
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
      cornerRadius: 8,
      individualCorners: { tl: 8, tr: 8, br: 8, bl: 8 },
      borderThickness: 0,
      borderColor: '#FFFFFF',
      frameStyle: 'none',
      effects: { ...DEFAULT_EFFECTS },
    };
    updateActivePage((pg) => ({
      ...pg,
      cells: [...pg.cells, newCell],
    }));
    setSelectedCellIds([newCell.id]);
  };

  const handleResetLayout = () => {
    updateActivePage((pg) => {
      const gen = generateCollageLayout(
        photos,
        'smart-grid',
        pg.canvas.pixelWidth,
        pg.canvas.pixelHeight,
        1
      );
      return {
        ...pg,
        layoutStyle: 'smart-grid',
        seed: 1,
        gap: 14,
        padding: 28,
        columns: gen.columns,
        rows: gen.rows,
        cells: gen.cells,
      };
    });
    setSelectedCellIds([]);
  };

  const handleUpdateCanvas = (
    width: number,
    height: number,
    unit: UnitType,
    dpi: DpiSetting,
    presetId = 'custom'
  ) => {
    const pixelWidth = Math.max(50, convertToPixels(width, unit, dpi));
    const pixelHeight = Math.max(50, convertToPixels(height, unit, dpi));
    updateActivePage((pg) => ({
      ...pg,
      canvas: {
        width,
        height,
        unit,
        dpi,
        pixelWidth,
        pixelHeight,
        presetId,
      },
    }));
  };

  const handleSwapCells = (srcId: string, targetId: string) => {
    updateActivePage((pg) => {
      const src = pg.cells.find((c) => c.id === srcId);
      const tgt = pg.cells.find((c) => c.id === targetId);
      if (!src || !tgt) return pg;
      return {
        ...pg,
        cells: pg.cells.map((c) => {
          if (c.id === srcId) return { ...c, photoId: tgt.photoId };
          if (c.id === targetId) return { ...c, photoId: src.photoId };
          return c;
        }),
      };
    });
  };

  const handleAlignCells = (
    modeAlign: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
  ) => {
    if (selectedCellIds.length === 0) return;
    updateActivePage((pg) => ({
      ...pg,
      cells: pg.cells.map((c) => {
        if (!selectedCellIds.includes(c.id) || c.locked) return c;
        if (modeAlign === 'left') return { ...c, x: 0 };
        if (modeAlign === 'center') return { ...c, x: (1 - c.w) / 2 };
        if (modeAlign === 'right') return { ...c, x: 1 - c.w };
        if (modeAlign === 'top') return { ...c, y: 0 };
        if (modeAlign === 'middle') return { ...c, y: (1 - c.h) / 2 };
        return { ...c, y: 1 - c.h };
      }),
    }));
  };

  const handleDistributeCells = (axis: 'horizontal' | 'vertical') => {
    if (selectedCellIds.length < 2) return;
    updateActivePage((pg) => {
      const selected = pg.cells.filter((c) => selectedCellIds.includes(c.id));
      const sorted = [...selected].sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
      const count = sorted.length;
      const updates = new Map<string, Partial<CollageCell>>();

      if (axis === 'horizontal') {
        const totalW = sorted.reduce((acc, c) => acc + c.w, 0);
        const gap = Math.max(0, (1 - totalW) / (count + 1));
        let cur = gap;
        sorted.forEach((c) => {
          updates.set(c.id, { x: cur });
          cur += c.w + gap;
        });
      } else {
        const totalH = sorted.reduce((acc, c) => acc + c.h, 0);
        const gap = Math.max(0, (1 - totalH) / (count + 1));
        let cur = gap;
        sorted.forEach((c) => {
          updates.set(c.id, { y: cur });
          cur += c.h + gap;
        });
      }

      return {
        ...pg,
        cells: pg.cells.map((c) => (updates.has(c.id) ? { ...c, ...updates.get(c.id) } : c)),
      };
    });
  };

  const handleSaveProjectFile = async () => {
    try {
      const blob = await exportProjectFile(project, photos);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `HereCollage_Project_${new Date().toISOString().slice(0, 10)}.herecollage`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Editable .herecollage project file downloaded.');
    } catch {
      showToast('Failed to export project file.', 'error');
    }
  };

  const handleOpenProjectFile = async (file: File) => {
    try {
      const loaded = await importProjectFile(file);
      if (loaded.project.customFonts?.length) {
        await Promise.all(loaded.project.customFonts.map((f) => registerCustomFont(f)));
      }
      setPhotos(loaded.photos);
      setProject(loaded.project);
      setPast([]);
      setFuture([]);
      setView('studio');
      showToast(`Opened project with ${loaded.photos.length} photos.`);
    } catch {
      showToast('Invalid or corrupted .herecollage project file.', 'error');
    }
  };

  // Crop, Quick Text, Shape Drop & Event/Business Studio Handlers
  const handleAddQuickText = () => {
    const isDarkBg =
      activePage.background.type === 'solid' &&
      (activePage.background.color1 === '#0F172A' || activePage.background.color1 === '#090D16');
    const txt: TextOverlay = {
      id: uid('txt'),
      text: 'Your Title Here',
      x: 0.5,
      y: 0.5,
      fontFamily: allFonts[0]?.family || 'var(--font-display), Outfit, sans-serif',
      fontSize: 56,
      color: isDarkBg ? '#FFFFFF' : '#0F172A',
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 4,
      shadowColor: 'rgba(0,0,0,0.22)',
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 0,
      lineHeight: 1.25,
      bgColor: '#FFFFFF',
      bgOpacity: 0,
      bgPadding: 14,
      rotation: 0,
      opacity: 100,
    };
    updateActivePage((pg) => ({ ...pg, texts: [...pg.texts, txt] }));
    setSelectedTextId(txt.id);
    setSelectedCellIds([]);
    setSelectedStickerId(null);
    setTopBarDocked(true);
  };

  const handleDropShapeOnStage = (shape: StickerShape, x: number, y: number) => {
    const st: StickerOverlay = {
      id: uid('stk'),
      shape,
      label: shape,
      x,
      y,
      size: 0.16,
      widthScale: shape === 'banner' || shape === 'ribbon' || shape === 'pill' ? 1.4 : 1,
      heightScale: shape === 'banner' || shape === 'ribbon' || shape === 'pill' ? 0.7 : 1,
      color: activeThemeDef.accentHex || '#2563EB',
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 6,
      opacity: 96,
      rotation: 0,
      text: '',
      textColor: '#FFFFFF',
      fontFamily: allFonts[0]?.family || 'var(--font-display), Outfit, sans-serif',
      fontSize: 24,
      bold: true,
    };
    updateActivePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
    setSelectedStickerId(st.id);
    setSelectedCellIds([]);
    setSelectedTextId(null);
  };

  // Assets Library, Multi-Media Import & Drag-to-Stage Handlers
  const handleUploadMediaFiles = useCallback(
    async (files: File[], folderId?: string): Promise<MediaAsset[]> => {
      const created: MediaAsset[] = [];
      const imageFilesForCollage: File[] = [];

      for (const file of files) {
        const lower = file.name.toLowerCase();
        if (/\.(ttf|otf|woff2?)$/i.test(lower)) {
          await handleUploadCustomFont(file);
          continue;
        }

        const isVideo =
          file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(lower);
        const isAudio =
          file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(lower);
        const isSvg = file.type === 'image/svg+xml' || lower.endsWith('.svg');
        const isImage =
          file.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(lower);

        if (!isVideo && !isAudio && !isSvg && !isImage) continue;

        const url = URL.createObjectURL(file);
        if (isVideo) {
          const meta = await new Promise<{ w: number; h: number; dur: number }>((resolve) => {
            const vid = document.createElement('video');
            vid.preload = 'metadata';
            const timer = setTimeout(() => resolve({ w: 1920, h: 1080, dur: 6 }), 3000);
            vid.onloadedmetadata = () => {
              clearTimeout(timer);
              resolve({
                w: vid.videoWidth || 1920,
                h: vid.videoHeight || 1080,
                dur: Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 6,
              });
            };
            vid.onerror = () => {
              clearTimeout(timer);
              resolve({ w: 1920, h: 1080, dur: 6 });
            };
            vid.src = url;
          });
          created.push({
            id: uid('media'),
            name: file.name,
            kind: 'video',
            mimeType: file.type || 'video/mp4',
            size: file.size,
            url,
            thumbUrl: url,
            width: meta.w,
            height: meta.h,
            durationSec: Number(meta.dur.toFixed(2)),
            folderId,
            blob: file,
          });
        } else if (isAudio) {
          const dur = await new Promise<number>((resolve) => {
            const aud = document.createElement('audio');
            aud.preload = 'metadata';
            const timer = setTimeout(() => resolve(10), 3000);
            aud.onloadedmetadata = () => {
              clearTimeout(timer);
              resolve(Number.isFinite(aud.duration) && aud.duration > 0 ? aud.duration : 10);
            };
            aud.onerror = () => {
              clearTimeout(timer);
              resolve(10);
            };
            aud.src = url;
          });
          created.push({
            id: uid('media'),
            name: file.name,
            kind: 'audio',
            mimeType: file.type || 'audio/mpeg',
            size: file.size,
            url,
            thumbUrl: '',
            durationSec: Number(dur.toFixed(2)),
            folderId,
            blob: file,
          });
        } else {
          const dims = await new Promise<{ w: number; h: number }>((resolve) => {
            const img = new Image();
            img.onload = () =>
              resolve({ w: img.naturalWidth || 800, h: img.naturalHeight || 800 });
            img.onerror = () => resolve({ w: 800, h: 800 });
            img.src = url;
          });
          created.push({
            id: uid('media'),
            name: file.name,
            kind: isSvg ? 'svg' : 'image',
            mimeType: file.type || (isSvg ? 'image/svg+xml' : 'image/png'),
            size: file.size,
            url,
            thumbUrl: url,
            width: dims.w,
            height: dims.h,
            folderId,
            blob: file,
          });
          if (!isSvg && photos.length + imageFilesForCollage.length < 100) {
            imageFilesForCollage.push(file);
          }
        }
      }

      if (created.length > 0) {
        setMediaAssets((prev) => [...created, ...prev]);
        showToast(`Imported ${created.length} media asset(s) to library.`);
      }
      if (imageFilesForCollage.length > 0 && mode === 'collage') {
        const { assets: ingested } = await ingestImageFiles(
          imageFilesForCollage,
          photos.length
        );
        if (ingested.length > 0) {
          setPhotos((prev) => [...prev, ...ingested].slice(0, 100));
        }
      }
      return created;
    },
    [handleUploadCustomFont, mode, photos.length, showToast]
  );

  const handleAddSvgToCanvas = useCallback(
    (asset: { title: string; url: string }, x = 0.5, y = 0.5) => {
      const st: StickerOverlay = {
        id: uid('stk'),
        shape: 'logo',
        label: asset.title,
        imageUrl: asset.url,
        x,
        y,
        size: 0.22,
        widthScale: 1,
        heightScale: 1,
        color: '#FFFFFF',
        strokeColor: '#FFFFFF',
        strokeWidth: 0,
        shadowBlur: 4,
        opacity: 100,
        rotation: 0,
      };
      updateActivePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
      setSelectedStickerId(st.id);
      setSelectedCellIds([]);
      setSelectedTextId(null);
      showToast(`Added "${asset.title}" to canvas.`);
    },
    [showToast, updateActivePage]
  );

  const handleAddMediaToCanvas = useCallback(
    (asset: MediaAsset) => {
      if (asset.kind === 'svg') {
        handleAddSvgToCanvas({ title: asset.name, url: asset.url });
        return;
      }
      if (asset.kind === 'video' || asset.kind === 'audio') {
        const currentClips = (project.videoTimeline || createInitialVideoState()).clips;
        const track = asset.kind === 'audio' ? 'audio' : 'video';
        const trackClips = currentClips.filter((c) => c.track === track);
        const startSec = trackClips.reduce((m, c) => Math.max(m, c.startSec + c.durationSec), 0);
        const newClip: VideoClip = {
          id: uid('clip'),
          name: asset.name,
          track,
          mediaId: asset.id,
          mediaKind: asset.kind,
          mediaUrl: asset.url,
          startSec,
          durationSec: asset.durationSec || 5,
          trimStartSec: 0,
          speed: 1,
          volume: 100,
          fadeInSec: 0,
          fadeOutSec: 0,
          x: 0.5,
          y: 0.5,
          widthPct: 1,
          heightPct: 1,
          rotation: 0,
          opacity: 100,
          transitionIn: 'none',
          transitionDurationSec: 0.6,
          motionPreset: 'static',
          filterPreset: 'none',
          brightness: 100,
          contrast: 100,
          saturation: 100,
          keyframes: [],
        };
        commitProject(
          (prev) => {
            const vt = prev.videoTimeline || createInitialVideoState();
            return {
              ...prev,
              videoTimeline: { ...vt, clips: [...vt.clips, newClip] },
            };
          },
          false
        );
        setMode('video');
        showToast(`Added "${asset.name}" to Video Studio timeline.`);
        return;
      }
      const existingPhoto = photos.find((p) => p.originalUrl === asset.url || p.name === asset.name);
      const photoId = existingPhoto?.id || uid('img');
      if (!existingPhoto) {
        if (photos.length >= 100) {
          showToast('Project has reached the 100-photo limit.', 'error');
          return;
        }
        const photoAsset: PhotoAsset = {
          id: photoId,
          name: asset.name,
          size: asset.size,
          type: asset.mimeType,
          lastModified: Date.now(),
          width: asset.width || 1200,
          height: asset.height || 1200,
          originalUrl: asset.url,
          thumbUrl: asset.thumbUrl || asset.url,
          blob: asset.blob,
        };
        setPhotos((prev) => [...prev, photoAsset]);
      }
      const targetCellId =
        selectedCellIds[0] || activePage.cells.find((c) => !c.photoId)?.id || null;
      if (targetCellId) {
        updateActivePage((pg) => ({
          ...pg,
          cells: pg.cells.map((c) => (c.id === targetCellId ? { ...c, photoId } : c)),
        }));
      } else {
        const maxZ = Math.max(...activePage.cells.map((c) => c.zIndex), 0);
        const newCell: CollageCell = {
          id: uid('cell'),
          photoId,
          x: 0.32,
          y: 0.32,
          w: 0.36,
          h: 0.36,
          zIndex: maxZ + 1,
          zoom: 1,
          panX: 0,
          panY: 0,
          rotation: 0,
          flipX: false,
          flipY: false,
          fitMode: 'fill',
          margin: 0,
          cellShape: 'rectangle',
          cornerStyle: 'rounded',
          cornerRadius: 8,
          individualCorners: { tl: 8, tr: 8, br: 8, bl: 8 },
          borderThickness: 0,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS },
          frameStyle: 'none',
          locked: false,
        };
        updateActivePage((pg) => ({ ...pg, cells: [...pg.cells, newCell] }));
        setSelectedCellIds([newCell.id]);
      }
      showToast(`Inserted "${asset.name}" onto collage.`);
    },
    [activePage.cells, commitProject, handleAddSvgToCanvas, photos, project.videoTimeline, selectedCellIds, showToast, updateActivePage]
  );

  const handleDropAssetOnStage = useCallback(
    (
      asset: { mediaId?: string; title: string; url: string; kind: string },
      x: number,
      y: number
    ) => {
      if (asset.kind === 'svg') {
        handleAddSvgToCanvas({ title: asset.title, url: asset.url }, x, y);
        return;
      }
      if (asset.kind === 'image') {
        const existingPhoto = photos.find((p) => p.originalUrl === asset.url || p.name === asset.title);
        const photoId = existingPhoto?.id || uid('img');
        if (!existingPhoto) {
          if (photos.length >= 100) {
            showToast('Project has reached the 100-photo limit.', 'error');
            return;
          }
          setPhotos((prev) => [
            ...prev,
            {
              id: photoId,
              name: asset.title,
              size: 0,
              type: 'image/png',
              lastModified: Date.now(),
              width: 1200,
              height: 1200,
              originalUrl: asset.url,
              thumbUrl: asset.url,
            },
          ]);
        }
        const hitCell = [...activePage.cells]
          .sort((a, b) => b.zIndex - a.zIndex)
          .find((c) => c.visible !== false && x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
        if (hitCell) {
          updateActivePage((pg) => ({
            ...pg,
            cells: pg.cells.map((c) => (c.id === hitCell.id ? { ...c, photoId } : c)),
          }));
          setSelectedCellIds([hitCell.id]);
        } else {
          const maxZ = Math.max(...activePage.cells.map((c) => c.zIndex), 0);
          const w = 0.28;
          const h = 0.28;
          const newCell: CollageCell = {
            id: uid('cell'),
            photoId,
            x: Math.max(0, Math.min(1 - w, x - w / 2)),
            y: Math.max(0, Math.min(1 - h, y - h / 2)),
            w,
            h,
            zIndex: maxZ + 1,
            zoom: 1,
            panX: 0,
            panY: 0,
            rotation: 0,
            flipX: false,
            flipY: false,
            fitMode: 'fill',
            margin: 0,
            cellShape: 'rectangle',
            cornerStyle: 'rounded',
            cornerRadius: 8,
            individualCorners: { tl: 8, tr: 8, br: 8, bl: 8 },
            borderThickness: 0,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS },
            frameStyle: 'none',
            locked: false,
          };
          updateActivePage((pg) => ({ ...pg, cells: [...pg.cells, newCell] }));
          setSelectedCellIds([newCell.id]);
        }
        showToast(`Placed "${asset.title}" on canvas.`);
      }
    },
    [activePage.cells, handleAddSvgToCanvas, photos, showToast, updateActivePage]
  );

  const handleDropBgOnStage = useCallback(
    (bg: Partial<CanvasBackground>) => {
      updateActivePage((pg) => ({
        ...pg,
        background: { ...pg.background, ...bg },
      }));
      showToast('Updated canvas backdrop.');
    },
    [showToast, updateActivePage]
  );

  const handleOpenCropModal = () => {
    const cell =
      selectedCellIds.length === 1
        ? activePage.cells.find((c) => c.id === selectedCellIds[0]) || null
        : null;
    if (!cell || !cell.photoId) {
      showToast('Select a cell containing a photo first to crop.', 'error');
      return;
    }
    setIsCropOpen(true);
  };

  const handleApplyCroppedAsset = (
    croppedBlob: Blob,
    croppedUrl: string,
    outWidth: number,
    outHeight: number,
    resizeCellToRatio: boolean,
    targetAspectRatio: number
  ) => {
    const cell =
      selectedCellIds.length === 1
        ? activePage.cells.find((c) => c.id === selectedCellIds[0]) || null
        : null;
    if (!cell) return;
    const srcPhoto = cell.photoId ? photos.find((p) => p.id === cell.photoId) : null;
    const newAsset: PhotoAsset = {
      id: uid('crop'),
      name: srcPhoto ? `${srcPhoto.name.replace(/\.[^.]+$/, '')}_crop.png` : 'cropped.png',
      size: croppedBlob.size,
      type: 'image/png',
      lastModified: Date.now(),
      width: outWidth,
      height: outHeight,
      originalUrl: croppedUrl,
      thumbUrl: croppedUrl,
      blob: croppedBlob,
    };

    if (photos.length < 100) {
      setPhotos((prev) => [...prev, newAsset]);
    } else if (srcPhoto) {
      setPhotos((prev) => prev.map((p) => (p.id === srcPhoto.id ? newAsset : p)));
    }

    updateActivePage((pg) => ({
      ...pg,
      cells: pg.cells.map((c) => {
        if (c.id !== cell.id) return c;
        let nw = c.w;
        let nh = c.h;
        let nx = c.x;
        let ny = c.y;
        if (resizeCellToRatio && targetAspectRatio > 0) {
          const canvasRatio = pg.canvas.pixelWidth / Math.max(1, pg.canvas.pixelHeight);
          const normRatio = targetAspectRatio / canvasRatio;
          const area = c.w * c.h;
          nw = Math.min(0.95, Math.sqrt(area * normRatio));
          nh = Math.min(0.95, nw / normRatio);
          if (nh > 0.95) {
            nh = 0.95;
            nw = nh * normRatio;
          }
          const cx = c.x + c.w / 2;
          const cy = c.y + c.h / 2;
          nx = Math.max(0, Math.min(1 - nw, cx - nw / 2));
          ny = Math.max(0, Math.min(1 - nh, cy - nh / 2));
        }
        return {
          ...c,
          photoId: newAsset.id,
          zoom: 1,
          panX: 0,
          panY: 0,
          rotation: 0,
          flipX: false,
          flipY: false,
          x: nx,
          y: ny,
          w: nw,
          h: nh,
        };
      }),
    }));
    showToast(`Applied cropped photo (${outWidth}×${outHeight}px).`);
  };

  const handleApplyEventBusinessDesign = (patch: EventPagePatchResult) => {
    updateActivePage((pg) => ({
      ...pg,
      layoutStyle: patch.layoutStyle,
      columns: patch.columns,
      rows: patch.rows,
      gap: patch.gap,
      padding: patch.padding,
      background: patch.background,
      cells: patch.cells,
      texts: patch.texts,
      stickers: patch.stickers,
    }));
    setSelectedCellIds([]);
    setSelectedTextId(null);
    setSelectedStickerId(null);
    showToast('Applied Event & Business design to canvas.');
  };

  const handleShowAllLayers = () => {
    updateActivePage((pg) => ({
      ...pg,
      cells: pg.cells.map((c) => ({ ...c, visible: true })),
      texts: pg.texts.map((t) => ({ ...t, visible: true })),
      stickers: pg.stickers.map((s) => ({ ...s, visible: true })),
    }));
    showToast('All hidden layers are now visible.');
  };

  const handleSendPassportToCollage = async (
    canvas: HTMLCanvasElement,
    label: string,
    openInCollage: boolean
  ) => {
    if (photos.length >= 100) {
      showToast('Project has reached the 100-photo limit.', 'error');
      return;
    }
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode passport image.'))),
        'image/png'
      );
    });
    const url = URL.createObjectURL(pngBlob);
    const asset: PhotoAsset = {
      id: uid('passport'),
      name: `${label}.png`,
      size: pngBlob.size,
      type: 'image/png',
      width: canvas.width,
      height: canvas.height,
      originalUrl: url,
      thumbUrl: url,
      blob: pngBlob,
      lastModified: Date.now(),
    };
    const nextPhotos = [...photos, asset];
    setPhotos(nextPhotos);

    const targetCellId =
      selectedCellIds[0] || activePage.cells.find((c) => !c.photoId)?.id || null;
    if (targetCellId) {
      updateActivePage((pg) => ({
        ...pg,
        cells: pg.cells.map((c) =>
          c.id === targetCellId ? { ...c, photoId: asset.id } : c
        ),
      }));
    } else {
      updateActivePage((pg) => {
        const gen = generateCollageLayout(
          nextPhotos,
          pg.layoutStyle,
          pg.canvas.pixelWidth,
          pg.canvas.pixelHeight,
          pg.seed,
          pg.columns,
          pg.rows
        );
        return {
          ...pg,
          cells: gen.cells,
          columns: gen.columns,
          rows: gen.rows,
        };
      });
    }
    if (openInCollage) {
      setMode('collage');
      showToast(`Added "${asset.name}" and opened in Collage Studio.`);
    }
  };

  const [designCropCellId, setDesignCropCellId] = useState<string | null>(null);

  const handleSendDesignToCollage = async (canvas: HTMLCanvasElement, label: string) => {
    await handleSendPassportToCollage(canvas, label, true);
  };

  const handleSendDesignToVideo = async (canvas: HTMLCanvasElement, label: string) => {
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode design image.'))),
        'image/png'
      );
    });
    const url = URL.createObjectURL(pngBlob);
    const asset: MediaAsset = {
      id: uid('design-vid'),
      name: `${label}.png`,
      kind: 'image',
      mimeType: 'image/png',
      size: pngBlob.size,
      url,
      thumbUrl: url,
      width: canvas.width,
      height: canvas.height,
      durationSec: 4,
      blob: pngBlob,
    };
    setMediaAssets((prev) => [asset, ...prev]);
    const clip: VideoClip = {
      id: uid('vclip'),
      name: asset.name,
      track: 'video',
      mediaId: asset.id,
      mediaKind: 'image',
      mediaUrl: url,
      startSec: (project.videoTimeline?.clips || []).reduce((m, c) => Math.max(m, c.startSec + c.durationSec), 0),
      durationSec: 4,
      trimStartSec: 0,
      speed: 1,
      volume: 100,
      fadeInSec: 0.4,
      fadeOutSec: 0.4,
      x: 0.5,
      y: 0.5,
      widthPct: 1,
      heightPct: 1,
      rotation: 0,
      opacity: 100,
      transitionIn: 'cross-dissolve',
      transitionDurationSec: 0.5,
      motionPreset: 'ken-burns-in',
      filterPreset: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      keyframes: [],
    };
    commitProject((prev) => {
      const vt = prev.videoTimeline || createInitialVideoState();
      return {
        ...prev,
        videoTimeline: {
          ...vt,
          clips: [...vt.clips, clip],
        },
      };
    });
    setMode('video');
    showToast(`Sent "${label}" to Video Studio timeline.`);
  };

  const selectedCell =
    selectedCellIds.length === 1
      ? activePage.cells.find((c) => c.id === selectedCellIds[0]) || null
      : null;
  const selectedPhoto =
    selectedCell?.photoId ? photos.find((p) => p.id === selectedCell.photoId) || null : null;
  const selectedText = selectedTextId
    ? activePage.texts.find((t) => t.id === selectedTextId) || null
    : null;
  const selectedSticker = selectedStickerId
    ? activePage.stickers.find((s) => s.id === selectedStickerId) || null
    : null;
  const designCropCell =
    mode === 'design' && designCropCellId
      ? activeDesignPage.cells.find((c) => c.id === designCropCellId) || null
      : null;
  const designCropPhoto =
    designCropCell?.photoId ? photos.find((p) => p.id === designCropCell.photoId) || null : null;

  const handleOpenPhotoEditorFromLanding = async () => {
    let targetPhotoId = photos[0]?.id || null;
    if (!targetPhotoId) {
      const samples = await loadSamplePhotos();
      if (samples.length > 0) {
        const nextPhotos = [...photos, ...samples].slice(0, 100);
        setPhotos(nextPhotos);
        updateActivePage((pg) => {
          const gen = generateCollageLayout(
            nextPhotos,
            pg.layoutStyle,
            pg.canvas.pixelWidth,
            pg.canvas.pixelHeight,
            pg.seed,
            pg.columns,
            pg.rows
          );
          return {
            ...pg,
            cells: gen.cells,
            columns: gen.columns,
            rows: gen.rows,
          };
        });
        targetPhotoId = samples[0].id;
      }
    }
    setMode('collage');
    setView('studio');
    if (targetPhotoId) {
      setPhotoEditorState({
        isOpen: true,
        photoId: targetPhotoId,
        targetMode: 'collage',
      });
    } else {
      setLeftTab('effects');
    }
  };

  const activeCloudCanvas =
    mode === 'design' ? activeDesignPage.canvas : activePage.canvas;

  return (
    <MotionConfig reducedMotion="user">
      <FirebaseProvider
        studioTheme={studioTheme}
        language={language}
        defaultAiEngine={defaultAiEngine}
        currentSnapshot={{
          id: project.id,
          name: project.name,
          mode: mode === 'tools' ? 'design' : mode,
          pageCount: mode === 'design' ? designPagesList.length : project.pages.length,
          photoCount: photos.length,
          canvasWidth: activeCloudCanvas.width,
          canvasHeight: activeCloudCanvas.height,
          canvasUnit: activeCloudCanvas.unit,
          canvasDpi: activeCloudCanvas.dpi,
          summaryNote: `${project.pages.length} collage page(s), ${designPagesList.length} design canvas(es), ${photos.length} photos`,
          tags: [mode, studioTheme, language].slice(0, 10),
          preferences: {
            theme: studioTheme,
            language,
            layoutStyle: activePage.layoutStyle,
            backgroundHex: activePage.background.color1,
          },
        }}
        onApplyCloudPreferences={(prefs) => {
          if (prefs.studioTheme && STUDIO_THEMES.some((th) => th.id === prefs.studioTheme)) {
            handleChangeStudioTheme(prefs.studioTheme as StudioThemeId);
          }
          if (prefs.language === 'en' || prefs.language === 'ne' || prefs.language === 'hi') {
            handleChangeLanguage(prefs.language);
          }
          if (prefs.defaultAiEngine === 'local' || prefs.defaultAiEngine === 'online') {
            handleChangeDefaultAiEngine(prefs.defaultAiEngine);
          }
        }}
        onToast={showToast}
        t={t}
      >
      <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <LandingView
            key="landing"
            onStartCreating={() => {
              setMode('collage');
              setView('studio');
            }}
            onOpenDesignStudio={() => {
              setMode('design');
              setView('studio');
            }}
            onOpenVideoStudio={() => {
              setMode('video');
              setView('studio');
            }}
            onOpenPassportStudio={() => {
              setMode('passport');
              setView('studio');
            }}
            onOpenBulkStudio={() => {
              setMode('bulk');
              setView('studio');
            }}
            onOpenPhotoEditor={() => void handleOpenPhotoEditorFromLanding()}
            onOpenLayoutsTab={() => {
              setMode('collage');
              setLeftTab('layouts');
              setView('studio');
            }}
            onOpenEnhanceTab={() => {
              setMode('collage');
              setLeftTab('effects');
              setView('studio');
            }}
            onOpenAssetsTab={() => {
              setMode('collage');
              setLeftTab('assets');
              setView('studio');
            }}
            onOpenExportPrint={() => {
              setMode('collage');
              setView('studio');
              setIsExportOpen(true);
            }}
            onOpenProTool={(toolId) => {
              setActiveProTool(toolId);
              setMode('tools');
              setView('studio');
            }}
            onFilesSelected={(files) => handleFilesSelected(files, null, true)}
            onLoadSamples={handleLoadSamples}
            onRestoreSession={handleRestoreSession}
            autosaveInfo={autosaveInfo}
            darkMode={activeThemeDef.isDark}
            onToggleDarkMode={toggleDarkMode}
            studioTheme={studioTheme}
            onChangeStudioTheme={handleChangeStudioTheme}
            language={language}
            onChangeLanguage={handleChangeLanguage}
            onOpenSettings={() => setIsSettingsOpen(true)}
            t={t}
          />
        ) : (
          <StudioErrorBoundary onGoHome={() => setView('landing')}>
          <motion.div
            key="studio"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: M3_EASE_EFFECTS }}
            className="hc-stage h-dvh flex flex-col overflow-hidden overflow-x-hidden bg-[#F8FAFC] dark:bg-[#0B0F19]"
          >
            <TopToolbar
              mode={mode}
              onModeChange={(nextMode) => {
                setMobileLeftOpen(false);
                setMobileRightOpen(false);
                setMode(nextMode);
              }}
              onGoHome={() => {
                setMobileLeftOpen(false);
                setMobileRightOpen(false);
                setView('landing');
              }}
              onNewProject={() => {
                const fresh = createInitialProject();
                setProject(fresh);
                setPast([]);
                setFuture([]);
                setSelectedCellIds([]);
                showToast('Started a fresh project page.');
              }}
              canUndo={past.length > 0}
              canRedo={future.length > 0}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onOpenCanvasSize={() => setMobileRightOpen(true)}
              onOpenPreview={() => setIsPreviewOpen(true)}
              onSaveProjectFile={handleSaveProjectFile}
              onOpenProjectFile={handleOpenProjectFile}
              onOpenExport={() => setIsExportOpen(true)}
              onOpenShortcuts={() => setIsShortcutsOpen(true)}
              onOpenSettings={() => setIsSettingsOpen(true)}
              language={language}
              onChangeLanguage={handleChangeLanguage}
              t={t}
              pages={project.pages}
              activePageId={project.activePageId}
              onSelectPage={(id) => {
                commitProject((prev) => ({ ...prev, activePageId: id }), false);
                setSelectedCellIds([]);
                setSelectedTextId(null);
                setSelectedStickerId(null);
              }}
              onAddPage={() => {
                const np = createInitialPage(`Page ${project.pages.length + 1}`);
                commitProject((prev) => ({
                  ...prev,
                  pages: [...prev.pages, np],
                  activePageId: np.id,
                }));
              }}
              onDuplicatePage={(id) => {
                const src = project.pages.find((p) => p.id === id);
                if (!src) return;
                const dup: CollagePage = {
                  ...JSON.parse(JSON.stringify(src)),
                  id: uid('page'),
                  name: `${src.name} Copy`,
                };
                commitProject((prev) => ({
                  ...prev,
                  pages: [...prev.pages, dup],
                  activePageId: dup.id,
                }));
              }}
              onDeletePage={(id) => {
                if (project.pages.length <= 1) return;
                commitProject((prev) => {
                  const remaining = prev.pages.filter((p) => p.id !== id);
                  return {
                    ...prev,
                    pages: remaining,
                    activePageId:
                      prev.activePageId === id ? remaining[0].id : prev.activePageId,
                  };
                });
              }}
              studioTheme={studioTheme}
              onChangeStudioTheme={handleChangeStudioTheme}
              canvasLabel={
                mode === 'design'
                  ? `${activeDesignPage.canvas.pixelWidth}×${activeDesignPage.canvas.pixelHeight} · ${activeDesignPage.canvas.dpi} DPI`
                  : `${activePage.canvas.pixelWidth}×${activePage.canvas.pixelHeight} · ${activePage.canvas.dpi} DPI`
              }
              photoCount={photos.length}
            />

            <AnimatePresence mode="wait">
              {mode === 'design' ? (
                <motion.div
                  key="design-workspace"
                  {...m3WorkspaceTransition}
                  className="flex-1 flex min-h-0 overflow-hidden"
                >
                  <DesignStudio
                    page={activeDesignPage}
                    onUpdatePage={updateDesignPage}
                    designPages={designPagesList}
                    activeDesignPageId={activeDesignPage.id}
                    onSwitchDesignPage={handleSwitchDesignPage}
                    onAddBlankDesignPage={handleAddBlankDesignPage}
                    onDuplicateDesignPage={handleDuplicateDesignPage}
                    onDeleteDesignPage={handleDeleteDesignPage}
                    onRenameDesignPage={handleRenameDesignPage}
                    projectName={project.name}
                    onRenameProject={handleRenameProject}
                    savedProjects={savedProjects}
                    onNewProject={() => {
                      const fresh = createInitialProject();
                      setProject(fresh);
                      setPast([]);
                      setFuture([]);
                      setSelectedCellIds([]);
                      showToast('Started a fresh project.');
                    }}
                    onNewBlankProject={handleNewBlankProject}
                    onSaveProjectNow={() => void handleSaveProjectNow()}
                    onSaveAsProject={(nm) => void handleSaveAsProject(nm)}
                    onLoadProjectById={(id) => void handleLoadProjectById(id)}
                    onDuplicateProjectById={() => void handleDuplicateProjectById()}
                    onDeleteProjectById={(id) => void handleDeleteProjectById(id)}
                    photos={photos}
                    mediaAssets={mediaAssets}
                    assetFolders={project.assetFolders || []}
                    allFonts={allFonts}
                    studioBgCss={activeThemeDef.canvasBg}
                    defaultAiEngine={defaultAiEngine}
                    language={language}
                    isProcessingPhoto={isProcessingPhoto}
                    onFilesSelected={(files) => handleFilesSelected(files, null, true)}
                    onLoadSamples={handleLoadSamples}
                    onUploadMediaFiles={async (files, folderId) => {
                      await handleUploadMediaFiles(files, folderId);
                    }}
                    onUploadCustomFont={handleUploadCustomFont}
                    onCreateAssetFolder={(name) => {
                      const folder: AssetFolder = { id: uid('fld'), name };
                      commitProject(
                        (prev) => ({
                          ...prev,
                          assetFolders: [...(prev.assetFolders || []), folder],
                        }),
                        false
                      );
                    }}
                    onDeleteAssetFolder={(folderId) => {
                      commitProject(
                        (prev) => ({
                          ...prev,
                          assetFolders: (prev.assetFolders || []).filter((f) => f.id !== folderId),
                        }),
                        false
                      );
                      setMediaAssets((prev) =>
                        prev.map((m) => (m.folderId === folderId ? { ...m, folderId: undefined } : m))
                      );
                    }}
                    onAssignAssetFolder={(assetId, folderId) => {
                      setMediaAssets((prev) =>
                        prev.map((m) => (m.id === assetId ? { ...m, folderId } : m))
                      );
                    }}
                    onDeleteMediaAsset={(id) =>
                      setMediaAssets((prev) => prev.filter((m) => m.id !== id))
                    }
                    onAddAiGeneratedMedia={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                    onRemovePhotoBg={handleRemovePhotoBg}
                    onEnhancePhoto={handleEnhancePhoto}
                    onPromptEditPhoto={handlePromptEditPhoto}
                    onOpenPhotoEditor={(photoId, cellId) =>
                      setPhotoEditorState({
                        isOpen: true,
                        photoId,
                        targetMode: 'design',
                        cellId,
                      })
                    }
                    onOpenExport={() => setIsExportOpen(true)}
                    onSendDesignToCollage={handleSendDesignToCollage}
                    onSendDesignToVideo={handleSendDesignToVideo}
                    onOpenCropModal={(cellId) => {
                      setDesignCropCellId(cellId);
                      setIsCropOpen(true);
                    }}
                    t={t}
                  />
                </motion.div>
              ) : mode === 'video' ? (
                <motion.div
                  key="video-workspace"
                  {...m3WorkspaceTransition}
                  className="flex-1 flex min-h-0 overflow-hidden"
                >
                  <VideoStudio
                    videoState={project.videoTimeline || createInitialVideoState()}
                    onChangeVideoState={(updater) =>
                      commitProject(
                        (prev) => ({
                          ...prev,
                          videoTimeline: updater(prev.videoTimeline || createInitialVideoState()),
                        }),
                        false
                      )
                    }
                    mediaAssets={mediaAssets}
                    onUploadMediaFiles={(files) => handleUploadMediaFiles(files)}
                    onAddMediaAsset={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                    activeCollagePage={activePage}
                    collagePhotos={photos}
                    allFonts={allFonts}
                    studioBgCss={activeThemeDef.canvasBg}
                    t={t}
                  />
                </motion.div>
              ) : mode === 'passport' ? (
                <motion.div
                  key="passport-workspace"
                  {...m3WorkspaceTransition}
                  className="flex-1 flex min-h-0 overflow-hidden"
                >
                  <PassportStudio
                    photos={photos}
                    onFilesSelected={(files) => handleFilesSelected(files, null, true)}
                    onLoadSamples={handleLoadSamples}
                    onRemovePhotoBg={handleRemovePhotoBg}
                    onEnhancePhoto={handleEnhancePhoto}
                    isProcessingPhoto={isProcessingPhoto}
                    defaultAiEngine={defaultAiEngine}
                    onSendSheetToCollage={handleSendPassportToCollage}
                    onSwitchToCollage={() => setMode('collage')}
                    studioBgCss={activeThemeDef.canvasBg}
                    t={t}
                  />
                </motion.div>
              ) : mode === 'bulk' ? (
                <motion.div
                  key="bulk-workspace"
                  {...m3WorkspaceTransition}
                  className="flex-1 flex min-h-0 overflow-hidden"
                >
                  <BulkStudio
                    photos={photos}
                    onFilesSelected={(files) => handleFilesSelected(files, null, true)}
                    onRemovePhoto={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
                    onLoadSamples={handleLoadSamples}
                    onSwitchToCollage={() => setMode('collage')}
                    t={t}
                  />
                </motion.div>
              ) : mode === 'tools' ? (
                <motion.div
                  key="tools-workspace"
                  {...m3WorkspaceTransition}
                  className="flex-1 flex min-h-0 overflow-hidden"
                >
                  <ProToolsHub
                    activeTool={activeProTool}
                    onSelectTool={setActiveProTool}
                    photos={photos}
                    mediaAssets={mediaAssets}
                    onUploadPhotoFiles={(files) => handleFilesSelected(files, null, true)}
                    onLoadSamples={handleLoadSamples}
                    onAddPhotoAsset={(asset) => setPhotos((prev) => [asset, ...prev])}
                    onAddMediaAsset={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                    onToast={showToast}
                    studioBgCss={activeThemeDef.canvasBg}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="collage-workspace"
                  {...m3WorkspaceTransition}
                  className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden"
                >
                  {/* Mobile Drawer Backdrop */}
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

                  {/* Left Sidebar (smooth slide-over on < lg, docked on lg+) */}
                  <div
                    className={`max-lg:fixed max-lg:top-12 sm:max-lg:top-14 max-lg:bottom-13 max-lg:left-0 max-lg:z-40 max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-200 max-lg:ease-out flex shrink-0 lg:static lg:h-full ${
                      mobileLeftOpen
                        ? 'max-lg:translate-x-0'
                        : 'max-lg:-translate-x-full max-lg:pointer-events-none lg:translate-x-0'
                    }`}
                  >
                    <LeftSidebar
                      activeTab={leftTab}
                      onTabChange={setLeftTab}
                      photos={photos}
                      onFilesSelected={(files) => handleFilesSelected(files, null, true)}
                      onLoadSamples={handleLoadSamples}
                      onRemovePhoto={(id) => {
                        setPhotos((prev) => prev.filter((p) => p.id !== id));
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.photoId === id ? { ...c, photoId: null } : c
                          ),
                        }));
                      }}
                      onAssignPhotoToSelectedCell={(photoId) => {
                        const targetId = selectedCellIds[0] || activePage.cells[0]?.id;
                        if (!targetId) return;
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.id === targetId ? { ...c, photoId } : c
                          ),
                        }));
                        setSelectedCellIds([targetId]);
                      }}
                      onAutoDistributePhotos={() => handleSelectLayout(activePage.layoutStyle)}
                      page={activePage}
                      selectedCell={selectedCell}
                      selectedText={selectedText}
                      selectedSticker={selectedSticker}
                      onSelectCell={(id) => {
                        setSelectedCellIds([id]);
                        setSelectedTextId(null);
                        setSelectedStickerId(null);
                      }}
                      onSelectText={(id) => {
                        setSelectedTextId(id);
                        setSelectedCellIds([]);
                        setSelectedStickerId(null);
                      }}
                      onSelectSticker={(id) => {
                        setSelectedStickerId(id);
                        setSelectedCellIds([]);
                        setSelectedTextId(null);
                      }}
                      onSelectLayout={handleSelectLayout}
                      onShuffleLayout={handleShuffleLayout}
                      onUpdateGridDimensions={handleUpdateGridDimensions}
                      onAddManualCell={handleAddManualCell}
                      onResetLayout={handleResetLayout}
                      onUpdateBackground={(patch: Partial<CanvasBackground>) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          background: { ...pg.background, ...patch },
                        }))
                      }
                      onUpdateCell={(cellId, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.id === cellId ? { ...c, ...patch } : c
                          ),
                        }))
                      }
                      onApplyFrameToAll={(frameStyle: FrameStyle) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) => ({ ...c, frameStyle })),
                        }))
                      }
                      onApplyShapeToAll={(cellShape: CellShape) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) => ({
                            ...c,
                            cellShape,
                            cornerStyle:
                              cellShape === 'circle'
                                ? 'circle'
                                : cellShape === 'rectangle'
                                ? 'square'
                                : 'rounded',
                          })),
                        }))
                      }
                      onUpdateCellEffects={(cellId, patch: Partial<PhotoEffects>) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.id === cellId
                              ? { ...c, effects: { ...c.effects, ...patch } }
                              : c
                          ),
                        }))
                      }
                      onApplyEffectsToAll={(effects: PhotoEffects) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) => ({ ...c, effects: { ...effects } })),
                        }))
                      }
                      onRemovePhotoBg={handleRemovePhotoBg}
                      onEnhancePhoto={handleEnhancePhoto}
                      isProcessingPhoto={isProcessingPhoto}
                      allFonts={allFonts}
                      onUploadCustomFont={handleUploadCustomFont}
                      onAddGoogleFont={handleAddGoogleFont}
                      onAddText={(txt: TextOverlay) => {
                        updateActivePage((pg) => ({ ...pg, texts: [...pg.texts, txt] }));
                        setSelectedTextId(txt.id);
                      }}
                      onUpdateText={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          texts: pg.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                        }))
                      }
                      onDuplicateText={handleDuplicateText}
                      onDeleteText={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          texts: pg.texts.filter((t) => t.id !== id),
                        }));
                        setSelectedTextId(null);
                      }}
                      onAddSticker={(st: StickerOverlay) => {
                        updateActivePage((pg) => ({ ...pg, stickers: [...pg.stickers, st] }));
                        setSelectedStickerId(st.id);
                      }}
                      onUpdateSticker={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
                        }))
                      }
                      onDuplicateSticker={handleDuplicateSticker}
                      onDeleteSticker={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.filter((s) => s.id !== id),
                        }));
                        if (selectedStickerId === id) setSelectedStickerId(null);
                      }}
                      onDuplicateCell={handleDuplicateCell}
                      onDeleteCell={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.filter((c) => c.id !== id),
                        }));
                        setSelectedCellIds((prev) => prev.filter((x) => x !== id));
                      }}
                      onReorderLayer={handleReorderLayer}
                      onShowAllLayers={handleShowAllLayers}
                      onOpenPassportStudio={() => setMode('passport')}
                      onOpenBulkStudio={() => setMode('bulk')}
                      onOpenEventsStudio={() => setIsEventsModalOpen(true)}
                      onOpenCropModal={handleOpenCropModal}
                      uploadProgress={uploadProgress}
                      defaultAiEngine={defaultAiEngine}
                      onPromptEditPhoto={handlePromptEditPhoto}
                      onGenerateAiArtwork={handleGenerateAiArtwork}
                      aiStatusError={aiStatusError}
                      aiProgressLabel={aiProgressLabel}
                      onRetryLastAi={() => {
                        if (lastAiRetryRef.current) void lastAiRetryRef.current();
                      }}
                      mediaAssets={mediaAssets}
                      assetFolders={project.assetFolders || []}
                      onCreateAssetFolder={(name) => {
                        const folder: AssetFolder = { id: uid('fld'), name };
                        commitProject(
                          (prev) => ({
                            ...prev,
                            assetFolders: [...(prev.assetFolders || []), folder],
                          }),
                          false
                        );
                      }}
                      onDeleteAssetFolder={(folderId) => {
                        commitProject(
                          (prev) => ({
                            ...prev,
                            assetFolders: (prev.assetFolders || []).filter((f) => f.id !== folderId),
                          }),
                          false
                        );
                        setMediaAssets((prev) =>
                          prev.map((m) => (m.folderId === folderId ? { ...m, folderId: undefined } : m))
                        );
                      }}
                      onAssignAssetFolder={(assetId, folderId) => {
                        setMediaAssets((prev) =>
                          prev.map((m) => (m.id === assetId ? { ...m, folderId } : m))
                        );
                      }}
                      onUploadMediaFiles={async (files, folderId) => {
                        await handleUploadMediaFiles(files, folderId);
                      }}
                      onDeleteMediaAsset={(id) =>
                        setMediaAssets((prev) => prev.filter((m) => m.id !== id))
                      }
                      onAddSvgToCanvas={(asset) => handleAddSvgToCanvas(asset)}
                      onAddMediaToCanvas={handleAddMediaToCanvas}
                      onAddAiGeneratedMedia={(asset) =>
                        setMediaAssets((prev) => [asset, ...prev])
                      }
                      t={t}
                    />
                  </div>

                  {/* Center Column: Docked Top Text/Shape/Crop Bar + Central Canvas */}
                  <div className="flex-1 flex flex-col min-w-0 min-h-0">
                    <TopQuickEditorBar
                      selectedText={selectedText}
                      selectedSticker={selectedSticker}
                      selectedCell={selectedCell}
                      allFonts={allFonts}
                      topBarDocked={topBarDocked}
                      onToggleTopBarDocked={() => setTopBarDocked((v) => !v)}
                      onAddQuickText={handleAddQuickText}
                      onOpenShapesTab={() => setLeftTab('stickers')}
                      onOpenEventsStudio={() => setIsEventsModalOpen(true)}
                      onOpenQrTab={() => setLeftTab('stickers')}
                      onOpenCropModal={handleOpenCropModal}
                      onUpdateText={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          texts: pg.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                        }))
                      }
                      onDuplicateText={handleDuplicateText}
                      onDeleteText={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          texts: pg.texts.filter((t) => t.id !== id),
                        }));
                        setSelectedTextId(null);
                      }}
                      onUpdateSticker={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.map((s) =>
                            s.id === id ? { ...s, ...patch } : s
                          ),
                        }))
                      }
                      onDuplicateSticker={handleDuplicateSticker}
                      onDeleteSticker={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.filter((s) => s.id !== id),
                        }));
                        if (selectedStickerId === id) setSelectedStickerId(null);
                      }}
                      onUpdateCell={(cellId, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
                        }))
                      }
                      t={t}
                    />

                    <StudioCanvas
                      page={activePage}
                      photos={photos}
                      canvasStageBg={activeThemeDef.canvasBg}
                      selectedCellIds={selectedCellIds}
                      selectedTextId={selectedTextId}
                      selectedStickerId={selectedStickerId}
                      onSelectCells={setSelectedCellIds}
                      onSelectText={setSelectedTextId}
                      onSelectSticker={setSelectedStickerId}
                      onUpdateCell={(cellId, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
                        }))
                      }
                      onUpdateText={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          texts: pg.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                        }))
                      }
                      onUpdateSticker={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.map((s) =>
                            s.id === id ? { ...s, ...patch } : s
                          ),
                        }))
                      }
                      onMoveGroupDelta={handleMoveGroupDelta}
                      onSwapCells={handleSwapCells}
                      onAssignPhotoToCell={(cellId, photoId) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.id === cellId ? { ...c, photoId } : c
                          ),
                        }))
                      }
                      onDropExternalFilesOnCell={(cellId, files) =>
                        handleFilesSelected(files, cellId, true)
                      }
                      onBringForward={(cellId) =>
                        updateActivePage((pg) => {
                          const maxZ = Math.max(...pg.cells.map((c) => c.zIndex), 1);
                          return {
                            ...pg,
                            cells: pg.cells.map((c) =>
                              c.id === cellId ? { ...c, zIndex: maxZ + 1 } : c
                            ),
                          };
                        })
                      }
                      onSendBackward={(cellId) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.id === cellId ? { ...c, zIndex: Math.max(0, c.zIndex - 1) } : c
                          ),
                        }))
                      }
                      onBringStickerForward={(id) => handleReorderLayer('sticker', id, 'up')}
                      onSendStickerBackward={(id) => handleReorderLayer('sticker', id, 'down')}
                      onBringTextForward={(id) => handleReorderLayer('text', id, 'up')}
                      onSendTextBackward={(id) => handleReorderLayer('text', id, 'down')}
                      onDeleteSelected={handleDeleteSelected}
                      onDeleteText={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          texts: pg.texts.filter((tx) => tx.id !== id),
                        }));
                        setSelectedTextId(null);
                      }}
                      onDuplicateSelected={() => {
                        if (selectedTextId) handleDuplicateText(selectedTextId);
                        else if (selectedStickerId) handleDuplicateSticker(selectedStickerId);
                        else if (selectedCellIds[0]) handleDuplicateCell(selectedCellIds[0]);
                      }}
                      onCopySelected={() => {
                        if (selectedText) {
                          clipboardLayerRef.current = { kind: 'text', data: { ...selectedText } };
                          showToast('Copied text layer.');
                        } else if (selectedSticker) {
                          clipboardLayerRef.current = { kind: 'sticker', data: { ...selectedSticker } };
                          showToast('Copied shape layer.');
                        } else if (selectedCell) {
                          clipboardLayerRef.current = { kind: 'cell', data: { ...selectedCell } };
                          showToast('Copied frame layer.');
                        }
                      }}
                      onOpenPhotoEditor={(cellId) => {
                        const targetCell = cellId
                          ? activePage.cells.find((c) => c.id === cellId)
                          : selectedCell;
                        const pid = targetCell?.photoId || photos[0]?.id;
                        if (pid) {
                          setPhotoEditorState({
                            isOpen: true,
                            photoId: pid,
                            targetMode: 'collage',
                            cellId: targetCell?.id,
                          });
                        }
                      }}
                      onAlignCells={handleAlignCells}
                      onDistributeCells={handleDistributeCells}
                      onToggleGroupSelected={() => {
                        const currentGroup =
                          selectedCell?.groupId ||
                          selectedText?.groupId ||
                          selectedSticker?.groupId;
                        const newGroup = currentGroup ? null : uid('grp');
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            selectedCellIds.includes(c.id) ? { ...c, groupId: newGroup } : c
                          ),
                          texts: pg.texts.map((tx) =>
                            tx.id === selectedTextId ? { ...tx, groupId: newGroup } : tx
                          ),
                          stickers: pg.stickers.map((s) =>
                            s.id === selectedStickerId ? { ...s, groupId: newGroup } : s
                          ),
                        }));
                      }}
                      isGroupedSelected={Boolean(
                        selectedCell?.groupId || selectedText?.groupId || selectedSticker?.groupId
                      )}
                      onShuffleLayout={handleShuffleLayout}
                      onDeleteSticker={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.filter((s) => s.id !== id),
                        }));
                        setSelectedStickerId(null);
                      }}
                      onDropShapeOnStage={handleDropShapeOnStage}
                      onDropAssetOnStage={handleDropAssetOnStage}
                      onDropBgOnStage={handleDropBgOnStage}
                      onOpenCropModal={handleOpenCropModal}
                      userZoom={canvasZoom}
                      onUserZoomChange={setCanvasZoom}
                      t={t}
                    />
                  </div>

                  {/* Right Sidebar (smooth slide-over on < lg, docked on lg+) */}
                  <div
                    className={`max-lg:fixed max-lg:top-12 sm:max-lg:top-14 max-lg:bottom-13 max-lg:right-0 max-lg:z-40 max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-200 max-lg:ease-out flex shrink-0 lg:static lg:h-full ${
                      mobileRightOpen
                        ? 'max-lg:translate-x-0'
                        : 'max-lg:translate-x-full max-lg:pointer-events-none lg:translate-x-0'
                    }`}
                  >
                    <RightSidebar
                      page={activePage}
                      selectedCell={selectedCell}
                      selectedPhoto={selectedPhoto}
                      selectedSticker={selectedSticker}
                      onUpdateCanvas={handleUpdateCanvas}
                      onUpdatePageSpacing={(gap, padding) =>
                        updateActivePage((pg) => ({ ...pg, gap, padding }))
                      }
                      onUpdateCell={(cellId, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) =>
                            c.id === cellId ? { ...c, ...patch } : c
                          ),
                        }))
                      }
                      onDuplicateCell={handleDuplicateCell}
                      onDeleteCell={(cellId) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.filter((c) => c.id !== cellId),
                        }));
                        setSelectedCellIds([]);
                      }}
                      onReplaceCellPhoto={(cellId, file) =>
                        handleFilesSelected([file], cellId, true)
                      }
                      onApplyCellStyleToAll={(src) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          cells: pg.cells.map((c) => ({
                            ...c,
                            fitMode: src.fitMode,
                            margin: src.margin,
                            cellShape: src.cellShape,
                            cornerStyle: src.cornerStyle,
                            cornerRadius: src.cornerRadius,
                            individualCorners: { ...src.individualCorners },
                            borderThickness: src.borderThickness,
                            borderColor: src.borderColor,
                            frameStyle: src.frameStyle,
                          })),
                        }))
                      }
                      onUpdateSticker={(id, patch) =>
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.map((s) =>
                            s.id === id ? { ...s, ...patch } : s
                          ),
                        }))
                      }
                      onDuplicateSticker={handleDuplicateSticker}
                      onReorderSticker={(id, dir) =>
                        updateActivePage((pg) => {
                          const idx = pg.stickers.findIndex((s) => s.id === id);
                          if (idx === -1) return pg;
                          const targetIdx = dir === 'up' ? Math.min(pg.stickers.length - 1, idx + 1) : Math.max(0, idx - 1);
                          if (targetIdx === idx) return pg;
                          const arr = [...pg.stickers];
                          const [item] = arr.splice(idx, 1);
                          arr.splice(targetIdx, 0, item);
                          return { ...pg, stickers: arr };
                        })
                      }
                      onDeleteSticker={(id) => {
                        updateActivePage((pg) => ({
                          ...pg,
                          stickers: pg.stickers.filter((s) => s.id !== id),
                        }));
                        setSelectedStickerId(null);
                      }}
                      allFonts={allFonts}
                      onRemovePhotoBg={handleRemovePhotoBg}
                      onEnhancePhoto={handleEnhancePhoto}
                      isProcessingPhoto={isProcessingPhoto}
                      onOpenExport={() => setIsExportOpen(true)}
                      onOpenCropModal={handleOpenCropModal}
                      defaultAiEngine={defaultAiEngine}
                      onPromptEditPhoto={handlePromptEditPhoto}
                      onOpenAiEditor={() => setLeftTab('ai')}
                      t={t}
                    />
                  </div>

                  {/* Mobile / Tablet Bottom Thumb-Zone M3 Expressive Navigation Bar (< lg) */}
                  <div className="hc-panel lg:hidden h-14 shrink-0 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 px-2.5 flex items-center justify-around gap-2 z-40 pb-safe">
                    <button
                      type="button"
                      data-active={mobileLeftOpen}
                      onClick={() => {
                        setMobileRightOpen(false);
                        setMobileLeftOpen((v) => !v);
                      }}
                      className={`m3-morph-btn flex-1 h-10 flex items-center justify-center gap-1.5 text-[11px] font-semibold border cursor-pointer ${
                        mobileLeftOpen
                          ? 'hc-accent-soft hc-accent-text'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <PanelLeft className="w-3.5 h-3.5" />
                      <span>{t.tabLayouts}</span>
                    </button>
                    <button
                      type="button"
                      data-active={mobileRightOpen}
                      onClick={() => {
                        setMobileLeftOpen(false);
                        setMobileRightOpen((v) => !v);
                      }}
                      className={`m3-morph-btn flex-1 h-10 flex items-center justify-center gap-1.5 text-[11px] font-semibold border cursor-pointer ${
                        mobileRightOpen
                          ? 'hc-accent-soft hc-accent-text'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <PanelRight className="w-3.5 h-3.5" />
                      <span className="truncate">{t.canvasSettings}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileLeftOpen(false);
                        setMobileRightOpen(false);
                        setIsExportOpen(true);
                      }}
                      className="m3-morph-btn hc-accent-bg h-10 px-5 flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer shrink-0 shadow-sm"
                    >
                      <span>{t.exportBtn}</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isExportOpen && (
                <ExportModal
                  key={
                    mode === 'design'
                      ? `${activeDesignPage.id}_${activeDesignPage.canvas.pixelWidth}_${activeDesignPage.canvas.pixelHeight}`
                      : `${activePage.id}_${activePage.canvas.pixelWidth}_${activePage.canvas.pixelHeight}`
                  }
                  isOpen={isExportOpen}
                  onClose={() => setIsExportOpen(false)}
                  page={mode === 'design' ? activeDesignPage : activePage}
                  allPages={mode === 'design' ? designPagesList : project.pages}
                  photos={photos}
                  t={t}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isPreviewOpen && (
                <PreviewModal
                  isOpen={isPreviewOpen}
                  onClose={() => setIsPreviewOpen(false)}
                  page={mode === 'design' ? activeDesignPage : activePage}
                  photos={photos}
                  t={t}
                />
              )}
            </AnimatePresence>

            {isShortcutsOpen && (
              <ShortcutsModal
                isOpen={isShortcutsOpen}
                onClose={() => setIsShortcutsOpen(false)}
                t={t}
              />
            )}

            {isCropOpen &&
              ((mode === 'design' && designCropCell && designCropPhoto) ||
                (mode !== 'design' && selectedCell && selectedPhoto)) && (
                <CropModal
                  isOpen={isCropOpen}
                  onClose={() => {
                    setIsCropOpen(false);
                    setDesignCropCellId(null);
                  }}
                  cell={mode === 'design' ? designCropCell! : selectedCell!}
                  photo={mode === 'design' ? designCropPhoto! : selectedPhoto!}
                  t={t}
                  onApplyCroppedAsset={(blob, url, w, h, resize, ratio) => {
                    if (mode === 'design' && designCropCell) {
                      const newAsset: PhotoAsset = {
                        id: uid('crop'),
                        name: `${designCropPhoto?.name.replace(/\.[^.]+$/, '') || 'photo'}_crop.png`,
                        size: blob.size,
                        type: 'image/png',
                        lastModified: Date.now(),
                        width: w,
                        height: h,
                        originalUrl: url,
                        thumbUrl: url,
                        blob,
                      };
                      setPhotos((prev) => [...prev, newAsset]);
                      updateDesignPage((pg) => ({
                        ...pg,
                        cells: pg.cells.map((c) =>
                          c.id === designCropCell.id
                            ? { ...c, photoId: newAsset.id, zoom: 1, panX: 0, panY: 0 }
                            : c
                        ),
                      }));
                      setDesignCropCellId(null);
                      showToast(`Applied cropped photo (${w}×${h}px).`);
                    } else {
                      handleApplyCroppedAsset(blob, url, w, h, resize, ratio);
                    }
                  }}
                />
              )}

            {isEventsModalOpen && (
              <EventBusinessModal
                isOpen={isEventsModalOpen}
                onClose={() => setIsEventsModalOpen(false)}
                page={activePage}
                photos={photos}
                allFonts={allFonts}
                onApplyDesign={handleApplyEventBusinessDesign}
                t={t}
              />
            )}

            {photoEditorState.isOpen && (
              <PhotoEditorStudio
                isOpen={photoEditorState.isOpen}
                onClose={() =>
                  setPhotoEditorState((prev) => ({ ...prev, isOpen: false }))
                }
                photo={photos.find((p) => p.id === photoEditorState.photoId) || photos[0] || null}
                photos={photos}
                onSelectPhotoToEdit={(pid) =>
                  setPhotoEditorState((prev) => ({ ...prev, photoId: pid }))
                }
                onSaveEditedPhoto={(newAsset, replaceOriginalPhotoId) => {
                  if (replaceOriginalPhotoId) {
                    setPhotos((prev) =>
                      prev.map((p) => (p.id === replaceOriginalPhotoId ? newAsset : p))
                    );
                  } else {
                    setPhotos((prev) => [...prev, newAsset]);
                  }
                  if (photoEditorState.cellId) {
                    const updater =
                      photoEditorState.targetMode === 'design'
                        ? updateDesignPage
                        : updateActivePage;
                    updater((pg) => ({
                      ...pg,
                      cells: pg.cells.map((c) =>
                        c.id === photoEditorState.cellId
                          ? { ...c, photoId: newAsset.id }
                          : c
                      ),
                    }));
                  }
                  setPhotoEditorState((prev) => ({ ...prev, isOpen: false }));
                  showToast(`Saved photo edit (${newAsset.width}×${newAsset.height}px).`);
                }}
                t={t}
              />
            )}
          </motion.div>
          </StudioErrorBoundary>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            language={language}
            onChangeLanguage={handleChangeLanguage}
            studioTheme={studioTheme}
            onChangeStudioTheme={handleChangeStudioTheme}
            defaultAiEngine={defaultAiEngine}
            onChangeDefaultAiEngine={handleChangeDefaultAiEngine}
            onOpenAiEditor={() => {
              setMode('collage');
              setView('studio');
              setLeftTab('ai');
            }}
            t={t}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <ToastBanner message={toast.message} type={toast.type} onClose={() => setToast(null)} />
        )}
      </AnimatePresence>

      <OfflineIndicator t={t} />
      </FirebaseProvider>
    </MotionConfig>
  );
}

function ToastBanner({
  message,
  type,
  onClose,
}: {
  message: string;
  type: 'info' | 'error';
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.94 }}
      transition={M3_SPRING_EXPRESSIVE_SPATIAL}
      className={`fixed bottom-16 lg:bottom-12 right-4 z-50 max-w-sm px-4.5 py-3 rounded-full shadow-xl border flex items-center gap-3 text-xs font-semibold ${
        type === 'error'
          ? 'bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800'
          : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
      }`}
    >
      <span className="flex-1 truncate">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="opacity-75 hover:opacity-100 p-1 rounded-full cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

