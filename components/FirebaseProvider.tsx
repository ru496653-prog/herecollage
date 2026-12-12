'use client';

import React, { Component, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import {
  CloudUserProject,
  CloudUserProfile,
  deleteUserCloudProject,
  ensureUserProfile,
  listUserCloudProjects,
  saveProjectToCloud,
  syncUserPreferencesToCloud,
  updateUserDisplayNameInCloud,
} from '@/lib/firebase-sync';
import type { AppLanguage, TranslationStrings } from '@/lib/i18n';
import type { StudioThemeId } from '@/lib/types';
import AuthModal from './AuthModal';

export interface ActiveProjectSnapshotInput {
  id: string;
  name: string;
  mode: 'collage' | 'design' | 'video' | 'passport' | 'bulk';
  pageCount: number;
  photoCount: number;
  canvasWidth: number;
  canvasHeight: number;
  canvasUnit: 'px' | 'in' | 'ft' | 'cm' | 'mm';
  canvasDpi: number;
  summaryNote?: string;
  tags?: string[];
  preferences?: {
    theme?: string;
    language?: AppLanguage;
    layoutStyle?: string;
    backgroundHex?: string;
  };
}

export interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  userProfile: CloudUserProfile | null;
  cloudProjects: CloudUserProject[];
  isLoadingCloud: boolean;
  isSavingCloud: boolean;
  authError: string | null;
  clearAuthError: () => void;
  authModalOpen: boolean;
  authModalMode: 'signin' | 'signup' | 'account';
  openAuthModal: (mode?: 'signin' | 'signup' | 'account') => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User | null>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  syncCurrentPrefsNow: () => Promise<void>;
  saveCurrentSnapshotNow: (override?: ActiveProjectSnapshotInput) => Promise<CloudUserProject | null>;
  deleteCloudProject: (projectId: string) => Promise<void>;
  refreshCloudProjects: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}

class FirestoreErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen hc-stage flex items-center justify-center p-6">
          <div className="m3-modal-surface max-w-md w-full p-6 border space-y-4 text-center">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Cloud Sync Recovery
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="m3-morph-btn hc-accent-bg px-5 py-2.5 text-xs font-semibold cursor-pointer"
            >
              Continue Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Console (auth/operation-not-allowed).';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the sign-in popup. Allow popups for this site and try again.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email or password.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No account found with this email address.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account already exists with this email. Switch to Email Login.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return raw;
}

interface FirebaseProviderProps {
  children: React.ReactNode;
  studioTheme: StudioThemeId;
  language: AppLanguage;
  defaultAiEngine: 'local' | 'online';
  currentSnapshot: ActiveProjectSnapshotInput;
  onApplyCloudPreferences?: (prefs: {
    studioTheme?: string;
    language?: string;
    defaultAiEngine?: 'local' | 'online';
  }) => void;
  onToast?: (msg: string, type?: 'info' | 'error') => void;
  t: TranslationStrings;
}

export function FirebaseProvider({
  children,
  studioTheme,
  language,
  defaultAiEngine,
  currentSnapshot,
  onApplyCloudPreferences,
  onToast,
  t,
}: FirebaseProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<CloudUserProfile | null>(null);
  const [cloudProjects, setCloudProjects] = useState<CloudUserProject[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | 'account'>('signin');

  const prefsRef = useRef({ studioTheme, language, defaultAiEngine });
  const snapshotRef = useRef(currentSnapshot);

  useEffect(() => {
    prefsRef.current = { studioTheme, language, defaultAiEngine };
    snapshotRef.current = currentSnapshot;
  }, [studioTheme, language, defaultAiEngine, currentSnapshot]);

  const hydrateCloudState = useCallback(async (firebaseUser: User) => {
    setIsLoadingCloud(true);
    try {
      const profile = await ensureUserProfile(firebaseUser, prefsRef.current);
      setUserProfile(profile);
      const projects = await listUserCloudProjects(firebaseUser);
      setCloudProjects(projects);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setIsLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        if (nextUser.emailVerified) {
          void hydrateCloudState(nextUser);
        }
      } else {
        setUserProfile(null);
        setCloudProjects([]);
      }
    });
    return () => unsubscribe();
  }, [hydrateCloudState]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const openAuthModal = useCallback((mode: 'signin' | 'signup' | 'account' = 'signin') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthError(null);
    setAuthModalOpen(false);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.emailVerified) {
        await hydrateCloudState(cred.user);
        onToast?.(`Signed in as ${cred.user.displayName || cred.user.email}`);
      }
      return cred.user;
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      onToast?.(msg, 'error');
      return null;
    }
  }, [hydrateCloudState, onToast]);

  const signInWithEmail = useCallback(
    async (emailAddr: string, pass: string): Promise<User | null> => {
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, emailAddr, pass);
        if (cred.user.emailVerified) {
          await hydrateCloudState(cred.user);
          onToast?.(`Signed in as ${cred.user.email}`);
        } else {
          onToast?.('Signed in! Please verify your email to sync cloud data.');
        }
        return cred.user;
      } catch (err) {
        const msg = formatAuthError(err);
        setAuthError(msg);
        return null;
      }
    },
    [hydrateCloudState, onToast]
  );

  const signUpWithEmail = useCallback(
    async (displayName: string, emailAddr: string, pass: string): Promise<User | null> => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, emailAddr, pass);
        await updateProfile(cred.user, { displayName });
        await sendEmailVerification(cred.user);
        onToast?.('Account created! Verification email sent.');
        return cred.user;
      } catch (err) {
        const msg = formatAuthError(err);
        setAuthError(msg);
        return null;
      }
    },
    [onToast]
  );

  const sendPasswordReset = useCallback(async (emailAddr: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, emailAddr);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      onToast?.('Verification email sent.');
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  }, [onToast]);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed.emailVerified) {
      await hydrateCloudState(refreshed);
      onToast?.('Email verified! Cloud save is active.');
      return true;
    }
    return false;
  }, [hydrateCloudState, onToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUserProfile(null);
    setCloudProjects([]);
    onToast?.('Signed out.');
  }, [onToast]);

  const updateDisplayName = useCallback(
    async (newName: string) => {
      if (!auth.currentUser) return;
      setIsSavingCloud(true);
      setAuthError(null);
      try {
        await updateProfile(auth.currentUser, { displayName: newName });
        await updateUserDisplayNameInCloud(auth.currentUser, newName);
        setUserProfile((prev) => (prev ? { ...prev, displayName: newName } : prev));
        onToast?.('Updated cloud profile name.');
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setIsSavingCloud(false);
      }
    },
    [onToast]
  );

  const syncCurrentPrefsNow = useCallback(async () => {
    if (!auth.currentUser) return;
    if (!auth.currentUser.emailVerified) {
      openAuthModal('account');
      return;
    }
    setIsSavingCloud(true);
    setAuthError(null);
    try {
      await ensureUserProfile(auth.currentUser, prefsRef.current);
      await syncUserPreferencesToCloud(auth.currentUser, prefsRef.current);
      setUserProfile((prev) =>
        prev
          ? {
              ...prev,
              studioTheme: prefsRef.current.studioTheme,
              language: prefsRef.current.language,
              defaultAiEngine: prefsRef.current.defaultAiEngine,
            }
          : prev
      );
      onToast?.('Saved preferences to cloud.');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setIsSavingCloud(false);
    }
  }, [onToast, openAuthModal]);

  const saveCurrentSnapshotNow = useCallback(
    async (override?: ActiveProjectSnapshotInput): Promise<CloudUserProject | null> => {
      if (!auth.currentUser) {
        openAuthModal('signin');
        return null;
      }
      if (!auth.currentUser.emailVerified) {
        openAuthModal('account');
        onToast?.('Please verify your email address before saving to cloud.', 'error');
        return null;
      }
      setIsSavingCloud(true);
      setAuthError(null);
      try {
        const snap = override || snapshotRef.current;
        const saved = await saveProjectToCloud(auth.currentUser, snap, prefsRef.current);
        const list = await listUserCloudProjects(auth.currentUser);
        setCloudProjects(list);
        onToast?.(t.savedToCloudMsg);
        return saved;
      } catch (err) {
        const msg = formatAuthError(err);
        setAuthError(msg);
        onToast?.(msg, 'error');
        return null;
      } finally {
        setIsSavingCloud(false);
      }
    },
    [onToast, openAuthModal, t.savedToCloudMsg]
  );

  const deleteCloudProject = useCallback(
    async (projectId: string) => {
      if (!auth.currentUser) return;
      setIsSavingCloud(true);
      try {
        await deleteUserCloudProject(auth.currentUser, projectId);
        setCloudProjects((prev) => prev.filter((p) => p.id !== projectId));
        onToast?.('Removed cloud project snapshot.');
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setIsSavingCloud(false);
      }
    },
    [onToast]
  );

  const refreshCloudProjects = useCallback(async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) return;
    setIsLoadingCloud(true);
    try {
      const list = await listUserCloudProjects(auth.currentUser);
      setCloudProjects(list);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setIsLoadingCloud(false);
    }
  }, []);

  return (
    <FirestoreErrorBoundary>
      <FirebaseContext.Provider
        value={{
          user,
          authReady,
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
          syncCurrentPrefsNow,
          saveCurrentSnapshotNow,
          deleteCloudProject,
          refreshCloudProjects,
        }}
      >
        {children}
        {authModalOpen && (
          <AuthModal
            key={`${authModalMode}-${user?.uid ?? 'anon'}-${userProfile?.displayName ?? ''}`}
            t={t}
            onApplySavedPreferences={onApplyCloudPreferences}
          />
        )}
      </FirebaseContext.Provider>
    </FirestoreErrorBoundary>
  );
}
