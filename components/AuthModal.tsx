'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { TranslationStrings } from '@/lib/i18n';
import {
  M3_SPRING_FAST_SPATIAL,
  m3ButtonTap,
  m3DialogOverlay,
  m3DialogSurface,
} from '@/lib/m3-expressive';
import { useFirebase } from './FirebaseProvider';

interface AuthModalProps {
  t: TranslationStrings;
  onApplySavedPreferences?: (prefs: {
    studioTheme?: string;
    language?: string;
    defaultAiEngine?: 'local' | 'online';
  }) => void;
}

export default function AuthModal({ t, onApplySavedPreferences }: AuthModalProps) {
  const {
    user,
    userProfile,
    cloudProjects,
    isLoadingCloud,
    isSavingCloud,
    authError,
    clearAuthError,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
    signOutUser,
    updateDisplayName,
    saveCurrentSnapshotNow,
    syncCurrentPrefsNow,
    deleteCloudProject,
    refreshCloudProjects,
  } = useFirebase();

  const [tab, setTab] = useState<'signin' | 'signup'>(
    authModalMode === 'signup' ? 'signup' : 'signin'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(
    () => userProfile?.displayName || user?.displayName || ''
  );

  if (!authModalOpen) return null;

  const isEmailProviderDisabled =
    authError?.includes('operation-not-allowed') ||
    authError?.includes('Email/Password sign-in is not enabled');

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoNotice(null);
    clearAuthError();
    if (!email.trim() || password.length < 6) {
      setInfoNotice('Enter a valid email and at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      if (tab === 'signup') {
        const created = await signUpWithEmail(
          name.trim() || email.split('@')[0] || 'HereCollage Creator',
          email.trim(),
          password
        );
        if (created) {
          setInfoNotice(
            'Account created! Verification email sent — check your inbox to enable cloud saves.'
          );
        }
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setInfoNotice(null);
    clearAuthError();
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setInfoNotice('Enter your email address above first to receive a password reset link.');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordReset(email.trim());
      setInfoNotice(`Password reset link sent to ${email.trim()}.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        {...m3DialogOverlay}
        onClick={closeAuthModal}
        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      >
        <motion.div
          {...m3DialogSurface}
          onClick={(e) => e.stopPropagation()}
          className="hc-panel m3-modal-surface w-full max-w-lg max-h-[92dvh] border rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hc-accent-soft w-9 h-9 rounded-2xl flex items-center justify-center shrink-0">
                <Cloud className="w-4 h-4 hc-accent-text" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {user ? t.cloudAccountTitle : t.signInTitle}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {t.cloudAccountSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeAuthModal}
              className="m3-morph-btn p-1.5 text-slate-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {authError && (
              <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 space-y-1.5">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
                {isEmailProviderDisabled && (
                  <p className="text-[11px] opacity-90 pl-6 leading-relaxed">
                    Open Firebase Console (project <code className="font-mono">horizontal-stack-kds98</code>) →
                    Authentication → Sign-in method → Enable <strong>Email/Password</strong>, or sign in immediately with Google above.
                  </p>
                )}
              </div>
            )}

            {infoNotice && (
              <div className="p-3.5 rounded-2xl hc-accent-soft border text-xs flex items-start gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 hc-accent-text" />
                <span>{infoNotice}</span>
              </div>
            )}

            {!user ? (
              <>
                {/* Primary Google Login Button */}
                <motion.button
                  whileTap={m3ButtonTap}
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleClick}
                  className="m3-morph-btn w-full py-3 px-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white font-semibold text-sm flex items-center justify-center gap-3 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <GoogleIcon />
                  <span>{t.googleLoginBtn}</span>
                </motion.button>

                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                  <span>{t.emailLoginBtn}</span>
                  <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                </div>

                {/* M3 Segmented Tab: Sign In / Create Account */}
                <div className="m3-nav-track grid grid-cols-2 p-1 relative">
                  {(['signin', 'signup'] as const).map((modeKey) => {
                    const active = tab === modeKey;
                    return (
                      <button
                        key={modeKey}
                        type="button"
                        onClick={() => {
                          setTab(modeKey);
                          openAuthModal(modeKey);
                        }}
                        className={`relative py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer z-10 ${
                          active ? 'hc-accent-text dark:text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="auth-modal-tab"
                            transition={M3_SPRING_FAST_SPATIAL}
                            className="hc-neu-card absolute inset-0 rounded-full border -z-10"
                          />
                        )}
                        {modeKey === 'signin' ? t.emailLoginBtn : t.createAccountBtn}
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                  {tab === 'signup' && (
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {t.namePlaceholder}
                      </span>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={t.namePlaceholder}
                          maxLength={120}
                          required
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-2xl hc-soft border text-slate-900 dark:text-white focus:outline-none"
                        />
                      </div>
                    </label>
                  )}

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {t.emailPlaceholder}
                    </span>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.emailPlaceholder}
                        maxLength={254}
                        required
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-2xl hc-soft border text-slate-900 dark:text-white focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {t.passwordPlaceholder}
                    </span>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        minLength={6}
                        required
                        className="w-full pl-10 pr-10 py-2.5 text-sm rounded-2xl hc-soft border text-slate-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {tab === 'signin' ? (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={submitting}
                        className="text-xs font-medium hc-accent-text hover:underline cursor-pointer"
                      >
                        {t.forgotPasswordBtn}
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Verification email sent automatically
                      </span>
                    )}
                    <motion.button
                      whileTap={m3ButtonTap}
                      type="submit"
                      disabled={submitting}
                      className="m3-morph-btn hc-accent-bg px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
                    >
                      {submitting
                        ? '...'
                        : tab === 'signin'
                        ? t.emailLoginBtn
                        : t.createAccountBtn}
                    </motion.button>
                  </div>
                </form>
              </>
            ) : (
              <>
                {/* Signed-In User Info Card */}
                <div className="m3-surface-card p-4 rounded-[24px] border flex items-center gap-3.5">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User avatar'}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="hc-accent-bg w-12 h-12 rounded-2xl flex items-center justify-center font-display text-lg font-bold shrink-0">
                      {(user.displayName || user.email || 'H').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {userProfile?.displayName || user.displayName || 'HereCollage Creator'}
                      </p>
                      {user.emailVerified && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.signOutBtn}</span>
                  </button>
                </div>

                {/* Email Verification Gate Banner if Email/Password user is not yet verified */}
                {!user.emailVerified && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2.5 text-xs text-amber-900 dark:text-amber-100">
                    <p className="font-bold">{t.verifyEmailTitle}</p>
                    <p className="opacity-90 leading-relaxed">{t.verifyEmailDesc}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await resendVerificationEmail();
                          setInfoNotice(`Verification link sent to ${user.email}.`);
                        }}
                        className="m3-morph-btn hc-accent-bg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        {t.resendVerificationBtn}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await refreshAuthUser();
                          setInfoNotice(
                            ok
                              ? 'Email verified! Cloud saves are now unlocked.'
                              : 'Still unverified — check your email inbox and spam folder.'
                          );
                        }}
                        className="m3-morph-btn bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        {t.refreshStatusBtn}
                      </button>
                    </div>
                  </div>
                )}

                {/* Edit Profile Name + Sync Preferences */}
                {user.emailVerified && (
                  <div className="hc-soft p-4 rounded-[22px] border space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        maxLength={120}
                        placeholder={t.namePlaceholder}
                        className="flex-1 px-3.5 py-2 text-xs font-medium rounded-xl hc-panel border text-slate-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isSavingCloud}
                        onClick={async () => {
                          if (!editingName.trim()) return;
                          await updateDisplayName(editingName.trim());
                          setInfoNotice('Updated display name in your cloud profile.');
                        }}
                        className="m3-morph-btn hc-panel border px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
                      >
                        {t.save}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <motion.button
                        whileTap={m3ButtonTap}
                        type="button"
                        disabled={isSavingCloud}
                        onClick={async () => {
                          const saved = await saveCurrentSnapshotNow();
                          if (saved) setInfoNotice(t.savedToCloudMsg);
                        }}
                        className="m3-morph-btn hc-accent-bg inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-60"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        <span>{isSavingCloud ? '...' : t.saveToCloudBtn}</span>
                      </motion.button>

                      <button
                        type="button"
                        disabled={isSavingCloud}
                        onClick={async () => {
                          await syncCurrentPrefsNow();
                          setInfoNotice('Saved theme, language & AI preference to cloud.');
                        }}
                        className="m3-morph-btn hc-panel border px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {t.syncPrefsBtn}
                      </button>

                      {userProfile && onApplySavedPreferences && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplySavedPreferences({
                              studioTheme: userProfile.studioTheme,
                              language: userProfile.language,
                              defaultAiEngine: userProfile.defaultAiEngine,
                            });
                            setInfoNotice('Applied your cloud theme, language & AI settings.');
                          }}
                          className="m3-morph-btn hc-panel border px-3.5 py-2 text-xs font-semibold hc-accent-text cursor-pointer"
                        >
                          {t.loadPrefsBtn}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Cloud Saved Projects List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      {t.cloudProjectsTitle} ({cloudProjects.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => void refreshCloudProjects()}
                      disabled={isLoadingCloud}
                      className="m3-morph-btn p-1.5 text-slate-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      title="Refresh"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCloud ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  {cloudProjects.length === 0 ? (
                    <div className="hc-soft p-4 rounded-2xl border text-xs text-slate-500 dark:text-slate-400">
                      {t.noCloudProjectsDesc}
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {cloudProjects.map((proj) => (
                        <div
                          key={proj.id}
                          className="m3-morph-tile hc-panel p-3 border flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {proj.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
                              {proj.mode} · {proj.canvasWidth}×{proj.canvasHeight} {proj.canvasUnit} ·{' '}
                              {proj.canvasDpi} DPI · {proj.pageCount}p / {proj.photoCount} {t.photosCount}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {proj.preferences && onApplySavedPreferences && (
                              <button
                                type="button"
                                onClick={() => {
                                  onApplySavedPreferences({
                                    studioTheme: proj.preferences?.theme,
                                    language: proj.preferences?.language,
                                  });
                                  setInfoNotice(`Applied theme/language from "${proj.name}".`);
                                }}
                                className="m3-morph-btn hc-accent-soft border px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                {t.applyTemplateBtn}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void deleteCloudProject(proj.id)}
                              className="m3-morph-btn p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                              aria-label={t.deleteBtn}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}
