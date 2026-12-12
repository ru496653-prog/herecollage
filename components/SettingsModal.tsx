'use client';

import React from 'react';
import { motion } from 'motion/react';
import { M3_SPRING_FAST_SPATIAL, m3DialogOverlay, m3DialogSurface } from '@/lib/m3-expressive';
import { Cloud, CloudUpload, Code2, Globe, Mail, Palette, Sparkles, UserCheck, X } from 'lucide-react';
import { AppLanguage, LANGUAGE_OPTIONS, TranslationStrings } from '@/lib/i18n';
import { STUDIO_THEMES, StudioThemeId } from '@/lib/types';
import { useFirebase } from './FirebaseProvider';
import { GoogleIcon } from './AuthModal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  studioTheme: StudioThemeId;
  onChangeStudioTheme: (theme: StudioThemeId) => void;
  defaultAiEngine: 'local' | 'online';
  onChangeDefaultAiEngine: (engine: 'local' | 'online') => void;
  onOpenAiEditor?: () => void;
  t: TranslationStrings;
}

export default function SettingsModal({
  isOpen,
  onClose,
  language,
  onChangeLanguage,
  studioTheme,
  onChangeStudioTheme,
  defaultAiEngine,
  onChangeDefaultAiEngine,
  onOpenAiEditor,
  t,
}: SettingsModalProps) {
  const { user, openAuthModal, signInWithGoogle, saveCurrentSnapshotNow, isSavingCloud } = useFirebase();
  if (!isOpen) return null;

  return (
    <motion.div
      {...m3DialogOverlay}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <motion.div
        {...m3DialogSurface}
        onClick={(e) => e.stopPropagation()}
        className="hc-panel m3-modal-surface w-full max-w-2xl max-h-[92dvh] border rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn p-1.5 text-slate-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* 1. Language Switcher */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Globe className="w-3.5 h-3.5 hc-accent-text" />
              <span>{t.languageLabel}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.languageDesc}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeLanguage(opt.id)}
                    className={`m3-morph-tile p-3 border text-left transition-all cursor-pointer ${
                      active
                        ? 'hc-accent-soft border-2'
                        : 'hc-neu-card hover:opacity-95'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {opt.nativeLabel}
                    </p>
                    <p className="text-[11px] opacity-75 mt-0.5">
                      {opt.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Studio Theme Selector */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Palette className="w-3.5 h-3.5 hc-accent-text" />
              <span>{t.studioThemeLabel}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {STUDIO_THEMES.map((th) => {
                const active = studioTheme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => onChangeStudioTheme(th.id)}
                    className={`m3-morph-tile flex items-center gap-2.5 px-3 py-2.5 border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'hc-accent-soft border-2'
                        : 'hc-neu-card text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                      style={{ backgroundColor: th.swatch }}
                    />
                    <span className="truncate flex-1 text-left">{th.label}</span>
                    {th.isPastel && (
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: th.accentHex }}
                        title={t.pastelThemesLabel}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. AI Editing Settings */}
          <section className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Sparkles className="w-3.5 h-3.5 hc-accent-text" />
                <span>{t.aiEditingSettings}</span>
              </div>
              {onOpenAiEditor && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAiEditor();
                  }}
                  className="m3-morph-btn hc-accent-bg px-3 py-1 text-[11px] font-semibold hover:opacity-90 cursor-pointer"
                >
                  {t.tabAiEdit}
                </button>
              )}
            </div>

            <div className="hc-soft p-3.5 rounded-2xl border space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {t.aiDefaultBgEngine}
                </span>
                <div className="m3-nav-track flex items-center gap-1 p-0.5">
                  {(['local', 'online'] as const).map((eng) => {
                    const active = defaultAiEngine === eng;
                    return (
                      <button
                        key={eng}
                        type="button"
                        onClick={() => onChangeDefaultAiEngine(eng)}
                        className={`relative px-3 py-1 text-[11px] font-semibold rounded-full capitalize cursor-pointer ${
                          active ? 'text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="settings-ai-engine"
                            transition={M3_SPRING_FAST_SPATIAL}
                            className="hc-accent-bg absolute inset-0 rounded-full"
                          />
                        )}
                        <span className="relative z-10">
                          {eng === 'local' ? 'Local (Offline)' : 'Online AI'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">{t.aiModelInfo}</p>
            </div>
          </section>

          {/* 3b. Firebase Account & Cloud Save */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Cloud className="w-3.5 h-3.5 hc-accent-text" />
              <span>{t.cloudAccountTitle}</span>
            </div>
            <div className="hc-soft p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {user ? user.displayName || user.email : t.signInTitle}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {user ? user.email : t.cloudAccountSubtitle}
                </p>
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
                    onClick={() => {
                      onClose();
                      openAuthModal('account');
                    }}
                    className="m3-morph-btn hc-panel border px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    {t.accountBtn}
                  </button>
                </div>
              ) : (
                <div className="m3-split-group shrink-0">
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="m3-split-lead hc-panel border inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <GoogleIcon className="w-3.5 h-3.5" />
                    <span>{t.googleLoginBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openAuthModal('signin');
                    }}
                    className="m3-split-trail hc-accent-bg inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{t.emailLoginBtn}</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 4. Developer Credit: Rahul Shah */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Code2 className="w-3.5 h-3.5 hc-accent-text" />
              <span>{t.developerTitle}</span>
            </div>

            <div className="hc-soft p-4 rounded-2xl border flex items-start gap-3.5">
              <div className="hc-accent-bg w-11 h-11 rounded-2xl flex items-center justify-center font-display font-bold text-base shrink-0">
                RS
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.developerName}
                  </p>
                  <span className="hc-accent-text inline-flex items-center gap-1 text-[11px] font-semibold">
                    <UserCheck className="w-3 h-3" />
                    <span>{t.developerRole}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.developerNote}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/70 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn hc-accent-bg px-5 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
