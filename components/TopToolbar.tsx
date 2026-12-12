'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cloud,
  CloudUpload,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FolderOpen,
  Globe,
  HelpCircle,
  Layers,
  Mail,
  Maximize2,
  Palette,
  Plus,
  Redo2,
  Save,
  Settings,
  Trash2,
  Undo2,
} from 'lucide-react';
import { CollagePage, STUDIO_THEMES, StudioThemeId } from '@/lib/types';
import { AppLanguage, LANGUAGE_OPTIONS, TranslationStrings } from '@/lib/i18n';
import { M3_SPRING_FAST_SPATIAL, m3ButtonTap, m3MenuSurface } from '@/lib/m3-expressive';
import { PWAInstallButton } from './PwaControls';
import { useFirebase } from './FirebaseProvider';
import { GoogleIcon } from './AuthModal';

interface TopToolbarProps {
  mode: 'collage' | 'design' | 'video' | 'passport' | 'bulk' | 'tools';
  onModeChange: (mode: 'collage' | 'design' | 'video' | 'passport' | 'bulk' | 'tools') => void;
  onGoHome: () => void;
  onNewProject: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenCanvasSize: () => void;
  onOpenPreview: () => void;
  onSaveProjectFile: () => void;
  onOpenProjectFile: (file: File) => void;
  onOpenExport: () => void;
  onOpenShortcuts: () => void;
  onOpenSettings: () => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  t: TranslationStrings;
  pages: CollagePage[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (id: string) => void;
  onDeletePage: (id: string) => void;
  studioTheme: StudioThemeId;
  onChangeStudioTheme: (theme: StudioThemeId) => void;
  canvasLabel: string;
  photoCount: number;
}

export default function TopToolbar({
  mode,
  onModeChange,
  onGoHome,
  onNewProject,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenCanvasSize,
  onOpenPreview,
  onSaveProjectFile,
  onOpenProjectFile,
  onOpenExport,
  onOpenShortcuts,
  onOpenSettings,
  language,
  onChangeLanguage,
  t,
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  studioTheme,
  onChangeStudioTheme,
  canvasLabel,
  photoCount,
}: TopToolbarProps) {
  const openFileRef = useRef<HTMLInputElement>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const { user, openAuthModal, signInWithGoogle, saveCurrentSnapshotNow, isSavingCloud } = useFirebase();

  return (
    <header className="hc-panel h-12 sm:h-14 shrink-0 border-b px-2 sm:px-3.5 flex items-center justify-between gap-1.5 sm:gap-2.5 relative z-30">
      {/* Left: Brand + M3 Expressive Segmented Mode Track + Undo/Redo */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial">
        <motion.button
          whileTap={m3ButtonTap}
          type="button"
          onClick={onGoHome}
          className="font-display text-sm sm:text-base lg:text-lg font-bold tracking-tight text-slate-900 dark:text-white hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 px-1.5 py-1 rounded-full cursor-pointer"
          title="HereCollage"
        >
          <span className="hidden sm:inline">HereCollage</span>
          <span className="sm:hidden">HC</span>
        </motion.button>

        <div className="hidden sm:block h-5 w-px bg-slate-300/70 dark:bg-slate-700 shrink-0" />

        {/* M3 Expressive Segmented Navigation Track */}
        <div
          role="tablist"
          aria-label="Studio Workspace Switcher"
          className="m3-nav-track flex items-center p-1 relative min-w-0 overflow-x-auto no-scrollbar max-w-[46vw] sm:max-w-none shrink gap-0.5"
        >
          {(['collage', 'design', 'video', 'passport', 'bulk', 'tools'] as const).map((tab) => {
            const active = mode === tab;
            const fullLabel =
              tab === 'collage'
                ? t.collageStudio
                : tab === 'design'
                ? t.designStudio
                : tab === 'video'
                ? t.videoStudio
                : tab === 'passport'
                ? t.passportStudio
                : tab === 'bulk'
                ? t.bulkStudio
                : 'Pro Tools (14)';
            const shortLabel =
              tab === 'collage'
                ? t.shortCollage
                : tab === 'design'
                ? t.shortDesign
                : tab === 'video'
                ? t.shortVideo
                : tab === 'passport'
                ? t.shortPassport
                : tab === 'bulk'
                ? t.shortBulk
                : 'Tools';
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active}
                onClick={() => onModeChange(tab)}
                className={`relative px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer z-10 ${
                  active
                    ? 'hc-accent-text dark:text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hc-mode-pill"
                    transition={M3_SPRING_FAST_SPATIAL}
                    className="hc-neu-card absolute inset-0 rounded-full border -z-10"
                  />
                )}
                <span className="hidden xl:inline">{fullLabel}</span>
                <span className="xl:hidden">{shortLabel}</span>
              </button>
            );
          })}
        </div>

        {(mode === 'collage' || mode === 'design') && (
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <div className="h-5 w-px bg-slate-300/70 dark:bg-slate-700 mx-0.5" />
            <button
              type="button"
              onClick={onNewProject}
              title={t.newProject}
              className="m3-morph-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 whitespace-nowrap cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">{t.newProject}</span>
            </button>
            <div className="m3-split-group">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Undo (Ctrl+Z)"
                className="m3-split-lead hc-soft border p-1.5 text-slate-700 dark:text-slate-200 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title="Redo (Ctrl+Y)"
                className="m3-split-trail hc-soft border p-1.5 text-slate-700 dark:text-slate-200 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Center: M3 Expressive Multi-Page Switcher & Canvas Dimensions */}
      {mode === 'collage' && (
        <div className="hidden lg:flex items-center gap-2 min-w-0">
          <div className="m3-nav-track flex items-center gap-1 px-1.5 py-1 max-w-[270px] xl:max-w-[390px] overflow-x-auto no-scrollbar">
            <Layers className="w-3.5 h-3.5 text-slate-500 ml-1 mr-0.5 shrink-0" />
            {pages.map((p, idx) => {
              const active = p.id === activePageId;
              return (
                <div key={p.id} className="flex items-center shrink-0">
                  <button
                    type="button"
                    data-active={active}
                    onClick={() => onSelectPage(p.id)}
                    className={`m3-morph-btn relative px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'hc-neu-card border text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {p.name || `Page ${idx + 1}`}
                  </button>
                  {active && pages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeletePage(p.id)}
                      title="Delete Page"
                      className="p-1 ml-0.5 text-slate-400 hover:text-red-500 rounded-full cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={onAddPage}
              title="Add Canvas Page"
              className="m3-morph-btn p-1.5 text-slate-600 dark:text-slate-300 hc-accent-text hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicatePage(activePageId)}
              title="Duplicate Current Page"
              className="m3-morph-btn p-1.5 text-slate-600 dark:text-slate-300 hc-accent-text hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <Copy className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCanvasSize}
            className="m3-morph-btn hc-neu-card hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 border whitespace-nowrap tabular-nums cursor-pointer"
            title={t.canvasSettings}
          >
            <Maximize2 className="w-3.5 h-3.5 hc-accent-text" />
            <span>{canvasLabel}</span>
          </button>
        </div>
      )}

      {/* Right: Preview, Save/Open, Language, Expressive Theme Picker, Settings, Shortcuts, Export FAB */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <span className="hidden 2xl:inline text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums mr-1">
          {photoCount}/100 {t.photosCount}
        </span>

        {mode === 'collage' && (
          <>
            <button
              type="button"
              onClick={onOpenPreview}
              className="m3-morph-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 whitespace-nowrap cursor-pointer"
              title={t.previewTitle}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.preview}</span>
            </button>

            <div className="hidden sm:inline-flex m3-split-group">
              <button
                type="button"
                onClick={() => openFileRef.current?.click()}
                className="m3-split-lead hc-soft border inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                title={t.open}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">{t.open}</span>
              </button>
              <button
                type="button"
                onClick={onSaveProjectFile}
                className="m3-split-trail hc-soft border inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                title={t.save}
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{t.save}</span>
              </button>
            </div>
            <input
              ref={openFileRef}
              type="file"
              accept=".herecollage,.zip"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onOpenProjectFile(file);
                e.target.value = '';
              }}
            />
          </>
        )}

        <PWAInstallButton t={t} compact />

        {/* Quick Language Switcher — M3 capsule */}
        <div className="hc-soft inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full border shrink-0">
          <Globe className="w-3.5 h-3.5 hc-accent-text shrink-0" />
          <select
            aria-label={t.languageLabel}
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
            className="text-[11px] font-semibold bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                {opt.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Studio Theme Picker — M3 Expressive Spring Popover */}
        <div className="relative">
          <button
            type="button"
            data-active={themeOpen}
            onClick={() => setThemeOpen((v) => !v)}
            aria-label={t.themes}
            title={t.themes}
            className={`m3-morph-btn p-2 text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1 ${
              themeOpen ? 'hc-accent-soft border' : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Palette className="w-4 h-4 hc-accent-text" />
          </button>
          <AnimatePresence>
            {themeOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setThemeOpen(false)} />
                <motion.div
                  {...m3MenuSurface}
                  className="hc-panel absolute right-0 mt-2 w-60 max-h-[75vh] overflow-y-auto p-2.5 rounded-[24px] border shadow-2xl z-50 space-y-1 origin-top-right"
                >
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider opacity-60">
                    {t.pastelThemesLabel}
                  </p>
                  {STUDIO_THEMES.filter((th) => th.isPastel).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      data-active={studioTheme === th.id}
                      onClick={() => {
                        onChangeStudioTheme(th.id);
                        setThemeOpen(false);
                      }}
                      className={`m3-morph-btn w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold cursor-pointer ${
                        studioTheme === th.id
                          ? 'hc-accent-soft border'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                        style={{ backgroundColor: th.swatch }}
                      />
                      <span className="truncate flex-1 text-left">{th.label}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: th.accentHex }}
                      />
                    </button>
                  ))}
                  <p className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider opacity-60">
                    {t.themes}
                  </p>
                  {STUDIO_THEMES.filter((th) => !th.isPastel).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      data-active={studioTheme === th.id}
                      onClick={() => {
                        onChangeStudioTheme(th.id);
                        setThemeOpen(false);
                      }}
                      className={`m3-morph-btn w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold cursor-pointer ${
                        studioTheme === th.id
                          ? 'hc-accent-soft border'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                        style={{ backgroundColor: th.swatch }}
                      />
                      <span className="truncate flex-1 text-left">{th.label}</span>
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t.settings}
          title={t.settingsTitle}
          className="m3-morph-btn p-2 text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-label={t.shortcuts}
          title={`${t.shortcuts} (?)`}
          className="m3-morph-btn hidden sm:inline-flex p-2 text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Firebase Auth / Cloud Save Controls */}
        {user ? (
          <div className="m3-split-group shrink-0">
            <button
              type="button"
              onClick={() => void saveCurrentSnapshotNow()}
              disabled={isSavingCloud}
              title={t.saveToCloudBtn}
              className="m3-split-lead hc-accent-soft border inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5 hc-accent-text" />
              <span className="hidden 2xl:inline">{t.saveToCloudBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('account')}
              title={user.displayName || user.email || t.accountBtn}
              className="m3-split-trail hc-soft border inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover shrink-0"
                />
              ) : (
                <Cloud className="w-3.5 h-3.5 hc-accent-text shrink-0" />
              )}
              <span className="hidden xl:inline max-w-[84px] truncate">
                {user.displayName || user.email?.split('@')[0] || t.accountBtn}
              </span>
            </button>
          </div>
        ) : (
          <div className="m3-split-group shrink-0">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              title={t.googleLoginBtn}
              className="m3-split-lead hc-soft border inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden 2xl:inline">{t.googleLoginBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              title={t.emailLoginBtn}
              className="m3-split-trail hc-soft border inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 hc-accent-text shrink-0" />
              <span className="hidden 2xl:inline">{t.emailLoginBtn}</span>
            </button>
          </div>
        )}

        {(mode === 'collage' || mode === 'design') && (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={m3ButtonTap}
            type="button"
            onClick={onOpenExport}
            className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 text-xs font-semibold shadow-sm hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.exportBtn}</span>
          </motion.button>
        )}
      </div>
    </header>
  );
}
