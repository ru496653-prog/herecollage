'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronRight,
  Cloud,
  CloudUpload,
  FolderOpen,
  Globe,
  Grid,
  History,
  IdCard,
  ImagePlus,
  Layers,
  Lock,
  Mail,
  Maximize2,
  Moon,
  Palette,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  Upload,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import { AppLanguage, LANGUAGE_OPTIONS, TranslationStrings } from '@/lib/i18n';
import { STUDIO_THEMES, StudioThemeId } from '@/lib/types';
import {
  M3_EASE_EFFECTS,
  M3_SPRING_EXPRESSIVE_SPATIAL,
  M3_SPRING_FAST_SPATIAL,
  m3ButtonTap,
  m3MenuSurface,
  m3StaggerContainer,
  m3StaggerItem,
} from '@/lib/m3-expressive';
import { PWAInstallButton } from './PwaControls';
import { useFirebase } from './FirebaseProvider';
import { GoogleIcon } from './AuthModal';
import { PRO_TOOLS_CATALOG, ProToolId } from './ProToolsHub';

interface LandingViewProps {
  onStartCreating: () => void;
  onOpenDesignStudio: () => void;
  onOpenVideoStudio: () => void;
  onOpenPassportStudio: () => void;
  onOpenBulkStudio: () => void;
  onOpenPhotoEditor: () => void;
  onOpenLayoutsTab: () => void;
  onOpenEnhanceTab: () => void;
  onOpenAssetsTab: () => void;
  onOpenExportPrint: () => void;
  onOpenProTool: (toolId: ProToolId) => void;
  onFilesSelected: (files: File[]) => void;
  onLoadSamples: () => void;
  onRestoreSession: () => void;
  autosaveInfo: { savedAt: number; photoCount: number; pageCount: number } | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  studioTheme: StudioThemeId;
  onChangeStudioTheme: (theme: StudioThemeId) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onOpenSettings: () => void;
  t: TranslationStrings;
}

export default function LandingView({
  onStartCreating,
  onOpenDesignStudio,
  onOpenVideoStudio,
  onOpenPassportStudio,
  onOpenBulkStudio,
  onOpenPhotoEditor,
  onOpenLayoutsTab,
  onOpenEnhanceTab,
  onOpenAssetsTab,
  onOpenExportPrint,
  onOpenProTool,
  onFilesSelected,
  onLoadSamples,
  onRestoreSession,
  autosaveInfo,
  darkMode,
  onToggleDarkMode,
  studioTheme,
  onChangeStudioTheme,
  language,
  onChangeLanguage,
  onOpenSettings,
  t,
}: LandingViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const {
    user,
    cloudProjects,
    isSavingCloud,
    openAuthModal,
    signInWithGoogle,
    saveCurrentSnapshotNow,
  } = useFirebase();

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      onFilesSelected(files);
    }
  };

  const studioCards = [
    {
      id: 'collage',
      title: t.collageStudio,
      desc: t.landingCard1Desc,
      icon: Grid,
      toneClass: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
      onClick: onStartCreating,
    },
    {
      id: 'design',
      title: t.designStudio,
      desc: t.landingDescDesign,
      icon: Sparkles,
      toneClass: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
      onClick: onOpenDesignStudio,
    },
    {
      id: 'photo-editor',
      title: t.photoEditorTitle,
      desc: t.photoEditorDesc,
      icon: Wand2,
      toneClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
      onClick: onOpenPhotoEditor,
    },
    {
      id: 'video',
      title: t.videoStudio,
      desc: `${t.videoTabMedia} · ${t.videoTabText} · MP4`,
      icon: Video,
      toneClass: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
      onClick: onOpenVideoStudio,
    },
    {
      id: 'passport',
      title: t.passportStudio,
      desc: `${t.passportPremade} · ${t.passportSheetView} · ${t.passportRemoveBg}`,
      icon: IdCard,
      toneClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
      onClick: onOpenPassportStudio,
    },
    {
      id: 'bulk',
      title: t.bulkStudio,
      desc: t.bulkSubtitle,
      icon: Layers,
      toneClass: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400',
      onClick: onOpenBulkStudio,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: M3_EASE_EFFECTS }}
      className="hc-stage min-h-screen flex flex-col text-slate-900 dark:text-[#F1F5F9] overflow-x-hidden"
    >
      {/* Top Bar Contract: Clean 3-zone M3 Expressive Header */}
      <header className="hc-panel sticky top-0 z-40 backdrop-blur-md border-b">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          <a
            href="#top"
            className="font-display text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            HereCollage
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#studios-directory"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.collageStudio} &amp; {t.designStudio}
            </a>
            <a
              href="#layouts"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navAutoLayouts}
            </a>
            <a
              href="#pro-tools"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pro Tools (14)
            </a>
            <button
              type="button"
              onClick={onOpenExportPrint}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navPrintTiff}
            </button>
            <button
              type="button"
              onClick={onOpenBulkStudio}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navBulkStudio}
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton t={t} compact />

            {/* Language Select Capsule */}
            <div className="hc-soft inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full border shrink-0">
              <Globe className="w-3.5 h-3.5 hc-accent-text shrink-0" />
              <select
                aria-label={t.languageLabel}
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
                className="text-[11px] sm:text-xs font-semibold bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Landing Studio Theme Picker */}
            <div className="relative">
              <button
                type="button"
                data-active={themeOpen}
                onClick={() => setThemeOpen((v) => !v)}
                aria-label={t.themes}
                title={t.themes}
                className={`m3-morph-btn p-2 text-slate-700 dark:text-slate-200 cursor-pointer ${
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
                      className="hc-panel absolute right-0 mt-2 w-60 max-h-[75vh] overflow-y-auto p-2.5 rounded-[24px] border shadow-xl z-50 space-y-1 origin-top-right"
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
              className="m3-morph-btn p-2 text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle theme"
              className="hidden sm:inline-flex m3-morph-btn p-2 text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Google Login + Email Login / Signed-In Cloud Chip */}
            {user ? (
              <button
                type="button"
                onClick={() => openAuthModal('account')}
                className="m3-morph-btn hc-accent-soft border inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
                title={user.email || t.accountBtn}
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
                <span className="hidden md:inline max-w-[96px] truncate">
                  {user.displayName || user.email?.split('@')[0] || t.accountBtn}
                </span>
              </button>
            ) : (
              <div className="m3-split-group shrink-0">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  title={t.googleLoginBtn}
                  className="m3-split-lead hc-soft border inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">{t.googleLoginBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  title={t.emailLoginBtn}
                  className="m3-split-trail hc-soft border inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 hc-accent-text shrink-0" />
                  <span className="hidden xl:inline">{t.emailLoginBtn}</span>
                </button>
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={m3ButtonTap}
              type="button"
              onClick={onStartCreating}
              className="hidden sm:inline-flex m3-morph-btn hc-accent-bg px-4 py-2 text-xs sm:text-sm font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.startCreating}
            </motion.button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-18">
          {autosaveInfo && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={M3_SPRING_EXPRESSIVE_SPATIAL}
              className="m3-surface-card mb-7 flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-[24px] border"
            >
              <div className="flex items-center gap-3 text-sm">
                <div className="hc-accent-soft w-9 h-9 rounded-2xl flex items-center justify-center shrink-0">
                  <History className="w-4 h-4 hc-accent-text shrink-0" />
                </div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {t.sessionDetected}
                </span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {autosaveInfo.photoCount} {t.photosCount} · {autosaveInfo.pageCount} page(s) ·{' '}
                  {new Date(autosaveInfo.savedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <button
                type="button"
                onClick={onRestoreSession}
                className="m3-morph-btn hc-accent-soft border px-4.5 py-2 text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.restoreSession}
              </button>
            </motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Expressive Typographic Hierarchy + Direct Launch Actions + Firebase Cloud Card */}
            <motion.div
              variants={m3StaggerContainer}
              initial="hidden"
              animate="show"
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <motion.p
                variants={m3StaggerItem}
                className="text-xs sm:text-sm font-semibold hc-accent-text mb-2.5 tracking-wide"
              >
                {t.tagline}
              </motion.p>

              <motion.h1
                variants={m3StaggerItem}
                className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06] [text-wrap:balance]"
              >
                {t.heroTitle}
              </motion.h1>

              <motion.p
                variants={m3StaggerItem}
                className="mt-4 text-sm sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl"
              >
                {t.heroSubtitle}
              </motion.p>

              <motion.div
                variants={m3StaggerItem}
                className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3"
              >
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={m3ButtonTap}
                  type="button"
                  onClick={onStartCreating}
                  className="m3-morph-btn hc-accent-bg inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold shadow-md hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.startCreating}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={m3ButtonTap}
                  type="button"
                  onClick={onOpenDesignStudio}
                  className="m3-morph-btn inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t.designStudio}</span>
                </motion.button>

                <div className="m3-split-group flex-wrap">
                  <button
                    type="button"
                    onClick={onOpenVideoStudio}
                    className="m3-split-lead hc-neu-card inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 border whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.videoStudio}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPassportStudio}
                    className="m3-split-mid hc-neu-card inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 border whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.passportStudio}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenBulkStudio}
                    className="m3-split-trail hc-neu-card inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 border whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.bulkImageTools}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onLoadSamples}
                  className="inline-flex items-center justify-center px-3 py-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.trySamplePhotos}
                </button>
              </motion.div>

              {/* Firebase Cloud Login & Data Sync Bar */}
              <motion.div
                variants={m3StaggerItem}
                className="m3-surface-card mt-5 p-4 rounded-[24px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="hc-accent-soft w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                      <Cloud className="w-5 h-5 hc-accent-text" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {user
                        ? `${user.displayName || user.email} · ${cloudProjects.length} ${t.cloudProjectsTitle}`
                        : t.signInTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {user ? user.email : t.cloudAccountSubtitle}
                    </p>
                  </div>
                </div>

                {user ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isSavingCloud}
                      onClick={() => void saveCurrentSnapshotNow()}
                      className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      <span>{t.saveToCloudBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuthModal('account')}
                      className="m3-morph-btn hc-soft border px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      {t.accountBtn}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <motion.button
                      whileTap={m3ButtonTap}
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      className="m3-morph-btn bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-xs cursor-pointer"
                    >
                      <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.googleLoginBtn}</span>
                    </motion.button>
                    <motion.button
                      whileTap={m3ButtonTap}
                      type="button"
                      onClick={() => openAuthModal('signin')}
                      className="m3-morph-btn hc-accent-soft border inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 hc-accent-text shrink-0" />
                      <span>{t.emailLoginBtn}</span>
                    </motion.button>
                  </div>
                )}
              </motion.div>

              {/* M3 Expressive Dropzone */}
              <motion.div
                variants={m3StaggerItem}
                animate={isDragging ? { scale: 1.015 } : { scale: 1 }}
                transition={M3_SPRING_FAST_SPATIAL}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`mt-5 p-5 rounded-[28px] border-2 border-dashed transition-colors ${
                  isDragging ? 'hc-accent-soft' : 'hc-panel'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-3.5 text-left cursor-pointer group"
                  >
                    <div className="hc-accent-soft w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Upload className="w-5 h-5 hc-accent-text" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {t.dropzoneTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t.dropzoneSubtitle}
                      </p>
                    </div>
                  </button>
                  <div className="m3-split-group shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="m3-split-lead hc-soft border px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-95 whitespace-nowrap cursor-pointer"
                    >
                      {t.selectFiles}
                    </button>
                    <button
                      type="button"
                      onClick={() => folderInputRef.current?.click()}
                      className="m3-split-trail hc-soft border inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-95 whitespace-nowrap cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{t.folder}</span>
                    </button>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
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
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length > 0) onFilesSelected(files);
                    e.target.value = '';
                  }}
                />
              </motion.div>
            </motion.div>

            {/* Right Visual Showcase — M3 Expressive Container & Interactive Floating Dock */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={M3_SPRING_EXPRESSIVE_SPATIAL}
              className="lg:col-span-6 flex flex-col"
            >
              <div className="m3-surface-card relative flex-1 min-h-[260px] sm:min-h-[380px] rounded-[28px] overflow-hidden border">
                <img
                  src="/images/hero-studio.jpg"
                  alt="HereCollage studio desk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent">
                  <div className="m3-floating-bar px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {t.collageStudio} &amp; {t.designStudio}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums truncate">
                        {t.landingBadge130} · Polaroid &amp; Gold Frames
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={onOpenDesignStudio}
                        className="m3-morph-btn hc-soft border px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap cursor-pointer"
                      >
                        {t.designStudio}
                      </button>
                      <button
                        type="button"
                        onClick={onStartCreating}
                        className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
                      >
                        {t.openStudio}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Interactive 4-Column Studio Spec Strip — Every cell redirects directly */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 border-t border-b border-slate-300/60 dark:border-slate-800 py-5 sm:py-6">
            <button
              type="button"
              onClick={onOpenAssetsTab}
              className="m3-morph-tile text-left p-3 sm:p-4 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {t.landingBadge130}
                </p>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {t.landingDesc130}
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenDesignStudio}
              className="m3-morph-tile text-left p-3 sm:p-4 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {t.landingBadgeDesign}
                </p>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {t.landingDescDesign}
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenExportPrint}
              className="m3-morph-tile text-left p-3 sm:p-4 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {t.landingBadgeFormats}
                </p>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {t.landingDescFormats}
              </p>
            </button>

            <button
              type="button"
              onClick={onStartCreating}
              className="m3-morph-tile text-left p-3 sm:p-4 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  100 {t.photosCount}
                </p>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {t.landingDescPhotos}
              </p>
            </button>
          </div>
        </section>

        {/* All Creative Workspaces Directory — M3 Expressive One-Tap Redirect Cards */}
        <section
          id="studios-directory"
          className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-10 sm:pb-14"
        >
          <div className="max-w-2xl mb-6 sm:mb-8">
            <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.studiosDirectoryTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {t.studiosDirectorySubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {studioCards.map((item) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={m3ButtonTap}
                  onClick={item.onClick}
                  className="m3-surface-card m3-morph-tile p-5 border text-left flex items-start gap-4 cursor-pointer group"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-108 ${item.toneClass}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </h3>
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold hc-accent-text shrink-0">
                        <span>{t.openStudioArrow}</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {item.desc}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 14 Pro Creative Tools Hub — Audio, Banners, Core Edit, Thumbnails Blast & More */}
        <section
          id="pro-tools"
          className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-10 sm:pb-14 border-t border-slate-300/60 dark:border-slate-800 pt-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Pro Creative Tools Lab (14 Live Tools)
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Full Audio mastering, Magic Banners, Core Edit, Thumbnails Blast, 3D Mockups, Carousel Slicer &amp; SVG crafts — tap any tool to launch immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenProTool('full-audio')}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open All 14 Tools</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {PRO_TOOLS_CATALOG.map((tool) => {
              const Icon = tool.icon;
              return (
                <motion.button
                  key={tool.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={m3ButtonTap}
                  onClick={() => onOpenProTool(tool.id)}
                  className="m3-surface-card m3-morph-tile p-4 border text-left flex items-start gap-3 cursor-pointer group"
                >
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-108 ${tool.toneClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {tool.title}
                      </h3>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {tool.tagline}
                    </p>
                    <p className="mt-1.5 text-[10px] font-mono text-slate-500">
                      {tool.category} · Launch Tool
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Capabilities — M3 Expressive Shape-Framed Gallery (Every Card Redirects!) */}
        <section
          id="layouts"
          className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 sm:py-14 border-t border-slate-300/60 dark:border-slate-800"
        >
          <div className="max-w-2xl mb-8 sm:mb-10">
            <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.landingSec1Title}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {t.landingSec1Desc}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
            <motion.button
              type="button"
              whileTap={m3ButtonTap}
              onClick={onOpenLayoutsTab}
              className="group m3-surface-card p-3 rounded-[28px] overflow-hidden border flex flex-col text-left cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden m3-frame-arch">
                <img
                  src="/images/sample-mountain.jpg"
                  alt="Smart Grid and Arch Gallery collage layout sample"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5 pt-4 flex-1 w-full">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <Grid className="w-4 h-4 hc-accent-text shrink-0" />
                    <span className="truncate">{t.landingCard1Title}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 hc-accent-text shrink-0 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t.landingCard1Desc}
                </p>
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileTap={m3ButtonTap}
              onClick={onOpenEnhanceTab}
              className="group m3-surface-card p-3 rounded-[28px] overflow-hidden border flex flex-col text-left cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden m3-frame-leaf">
                <img
                  src="/images/sample-architecture.jpg"
                  alt="Photo Enhancer and Background Remover preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5 pt-4 flex-1 w-full">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 hc-accent-text shrink-0" />
                    <span className="truncate">{t.landingCard2Title}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 hc-accent-text shrink-0 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t.landingCard2Desc}
                </p>
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileTap={m3ButtonTap}
              onClick={onOpenBulkStudio}
              className="group m3-surface-card p-3 rounded-[28px] overflow-hidden border flex flex-col text-left sm:col-span-2 md:col-span-1 cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden m3-frame-squircle">
                <img
                  src="/images/sample-botanical.jpg"
                  alt="Bulk image studio and print-ready TIFF export"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5 pt-4 flex-1 w-full">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="w-4 h-4 hc-accent-text shrink-0" />
                    <span className="truncate">{t.landingCard3Title}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 hc-accent-text shrink-0 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t.landingCard3Desc}
                </p>
              </div>
            </motion.button>
          </div>
        </section>

        {/* Print & Privacy + Cloud Account section */}
        <section
          id="print-export"
          className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 sm:py-14 border-t border-slate-300/60 dark:border-slate-800"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
            <div className="m3-surface-card p-6 sm:p-8 rounded-[28px] border flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 text-slate-900 dark:text-white font-display text-lg sm:text-xl font-bold">
                  <div className="hc-accent-soft w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                    <Maximize2 className="w-5 h-5 hc-accent-text" />
                  </div>
                  <span>{t.landingSec2Title}</span>
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.landingSec2Desc}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-xs font-mono text-slate-700 dark:text-slate-300">
                <button
                  type="button"
                  onClick={onOpenExportPrint}
                  className="m3-morph-tile hc-soft p-3.5 rounded-2xl border text-left hover:border-blue-400 transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span>TIFF · 600 DPI</span>
                  <ArrowRight className="w-3.5 h-3.5 hc-accent-text shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onOpenExportPrint}
                  className="m3-morph-tile hc-soft p-3.5 rounded-2xl border text-left hover:border-blue-400 transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span>PNG / WebP / AVIF</span>
                  <ArrowRight className="w-3.5 h-3.5 hc-accent-text shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onOpenExportPrint}
                  className="m3-morph-tile hc-soft p-3.5 rounded-2xl border text-left hover:border-blue-400 transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span>12K / Tiled ZIP</span>
                  <ArrowRight className="w-3.5 h-3.5 hc-accent-text shrink-0" />
                </button>
              </div>
            </div>

            <div
              id="privacy"
              className="m3-surface-card p-6 sm:p-8 rounded-[28px] border flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 text-slate-900 dark:text-white font-display text-lg sm:text-xl font-bold">
                  <div className="hc-accent-soft w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 hc-accent-text" />
                  </div>
                  <span>{t.landingSec3Title}</span>
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.landingSec3Desc}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <motion.button
                  whileTap={m3ButtonTap}
                  type="button"
                  onClick={onStartCreating}
                  className="m3-morph-btn hc-accent-bg inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold hover:opacity-95 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>{t.launchCollageStudio}</span>
                </motion.button>
                <motion.button
                  whileTap={m3ButtonTap}
                  type="button"
                  onClick={onOpenBulkStudio}
                  className="m3-morph-btn hc-soft border inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:opacity-95 cursor-pointer"
                >
                  <Sliders className="w-4 h-4" />
                  <span>{t.openBulkStudioBtn}</span>
                </motion.button>
                <motion.button
                  whileTap={m3ButtonTap}
                  type="button"
                  onClick={() => openAuthModal(user ? 'account' : 'signin')}
                  className="m3-morph-btn hc-soft border inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:opacity-95 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 hc-accent-text" />
                  <span>{user ? t.accountBtn : t.signInTitle}</span>
                </motion.button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="hc-panel border-t">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <p>
            HereCollage · {t.developerTitle}:{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-200">
              {t.developerName}
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onStartCreating}
              className="hover:underline cursor-pointer"
            >
              {t.collageStudio}
            </button>
            <button
              type="button"
              onClick={onOpenDesignStudio}
              className="hover:underline cursor-pointer"
            >
              {t.designStudio}
            </button>
            <button
              type="button"
              onClick={() => openAuthModal(user ? 'account' : 'signin')}
              className="hover:underline cursor-pointer"
            >
              {user ? t.accountBtn : t.emailLoginBtn}
            </button>
          </div>
        </div>
      </footer>
    </motion.div>
  );
}
