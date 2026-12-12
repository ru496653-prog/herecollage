import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import type { AppLanguage } from './i18n';
import type { StudioThemeId } from './types';

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  provider: 'google.com' | 'password';
  studioTheme: StudioThemeId;
  language: AppLanguage;
  defaultAiEngine: 'local' | 'online';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CloudUserProject {
  id: string;
  ownerId: string;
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
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_THEME_REGEX = /^[a-z0-9-]+$/;

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (cleaned.length >= 1 && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

function clampString(val: string | null | undefined, maxLen: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, maxLen);
}

function sanitizeTheme(theme: string): StudioThemeId {
  const cleaned = theme.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  return (VALID_THEME_REGEX.test(cleaned) && cleaned.length >= 2
    ? cleaned
    : 'studio-light') as StudioThemeId;
}

function sanitizeLanguage(lang: string): AppLanguage {
  return lang === 'ne' || lang === 'hi' ? lang : 'en';
}

function sanitizeAiEngine(eng: string): 'local' | 'online' {
  return eng === 'online' ? 'online' : 'local';
}

function resolveProvider(user: User): 'google.com' | 'password' {
  const hasGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google.com' : 'password';
}

export async function ensureUserProfile(
  user: User,
  defaults: {
    studioTheme: StudioThemeId;
    language: AppLanguage;
    defaultAiEngine: 'local' | 'online';
  }
): Promise<CloudUserProfile | null> {
  if (!user.emailVerified) return null;

  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const displayName = clampString(
    user.displayName || user.email?.split('@')[0] || 'HereCollage Creator',
    120,
    'HereCollage Creator'
  );
  const email = clampString(user.email, 254, 'creator@herecollage.app');
  const photoURL = user.photoURL ? clampString(user.photoURL, 1024) : '';
  const provider = resolveProvider(user);

  if (!existingSnap.exists()) {
    const payload = {
      uid,
      displayName,
      email,
      ...(photoURL ? { photoURL } : {}),
      provider,
      studioTheme: sanitizeTheme(defaults.studioTheme),
      language: sanitizeLanguage(defaults.language),
      defaultAiEngine: sanitizeAiEngine(defaults.defaultAiEngine),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, payload);
      const freshSnap = await getDoc(ref);
      return (freshSnap.data() as CloudUserProfile) || null;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const data = existingSnap.data() as CloudUserProfile;
    const needsIdentitySync =
      data.displayName !== displayName ||
      data.email !== email ||
      (photoURL && data.photoURL !== photoURL);

    if (needsIdentitySync) {
      try {
        await updateDoc(ref, {
          displayName,
          email,
          ...(photoURL ? { photoURL } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    return {
      ...data,
      displayName,
      email,
      ...(photoURL ? { photoURL } : {}),
    };
  }
}

export async function syncUserPreferencesToCloud(
  user: User,
  prefs: {
    studioTheme: StudioThemeId;
    language: AppLanguage;
    defaultAiEngine: 'local' | 'online';
  }
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    await updateDoc(ref, {
      studioTheme: sanitizeTheme(prefs.studioTheme),
      language: sanitizeLanguage(prefs.language),
      defaultAiEngine: sanitizeAiEngine(prefs.defaultAiEngine),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserDisplayNameInCloud(
  user: User,
  displayName: string
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safeName = clampString(displayName, 120, 'HereCollage Creator');

  try {
    await updateDoc(ref, {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveProjectToCloud(
  user: User,
  input: {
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
  },
  profileDefaults: {
    studioTheme: StudioThemeId;
    language: AppLanguage;
    defaultAiEngine: 'local' | 'online';
  }
): Promise<CloudUserProject> {
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before saving to the cloud.');
  }

  await ensureUserProfile(user, profileDefaults);

  const uid = sanitizeId(user.uid, 'usr');
  const projectId = sanitizeId(input.id, 'proj');
  const path = `users/${uid}/projects/${projectId}`;
  const ref = doc(db, 'users', uid, 'projects', projectId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const safeName = clampString(input.name, 120, 'HereCollage Project') || 'HereCollage Project';
  const safeUnit: 'px' | 'in' | 'ft' | 'cm' | 'mm' =
    input.canvasUnit === 'in' ||
    input.canvasUnit === 'ft' ||
    input.canvasUnit === 'cm' ||
    input.canvasUnit === 'mm'
      ? input.canvasUnit
      : 'px';
  const safePageCount = Math.max(1, Math.min(200, Math.round(input.pageCount || 1)));
  const safePhotoCount = Math.max(0, Math.min(1000, Math.round(input.photoCount || 0)));
  const safeWidth = Math.max(1, Math.min(50000, Number(input.canvasWidth || 1080)));
  const safeHeight = Math.max(1, Math.min(50000, Number(input.canvasHeight || 1080)));
  const safeDpi = Math.max(72, Math.min(1200, Math.round(input.canvasDpi || 300)));
  const safeNote = clampString(input.summaryNote, 500);
  const safeTags = (input.tags || [])
    .map((tg) => clampString(tg, 40))
    .filter(Boolean)
    .slice(0, 10);

  const safePrefs = {
    theme: sanitizeTheme(input.preferences?.theme || profileDefaults.studioTheme),
    language: sanitizeLanguage(input.preferences?.language || profileDefaults.language),
    layoutStyle: clampString(input.preferences?.layoutStyle || 'auto-grid', 40) || 'auto-grid',
    backgroundHex: clampString(input.preferences?.backgroundHex || '#FFFFFF', 32) || '#FFFFFF',
  };

  if (!existingSnap.exists()) {
    const createPayload = {
      id: projectId,
      ownerId: uid,
      name: safeName,
      mode: input.mode,
      pageCount: safePageCount,
      photoCount: safePhotoCount,
      canvasWidth: safeWidth,
      canvasHeight: safeHeight,
      canvasUnit: safeUnit,
      canvasDpi: safeDpi,
      ...(safeNote ? { summaryNote: safeNote } : {}),
      ...(safeTags.length > 0 ? { tags: safeTags } : {}),
      preferences: safePrefs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, createPayload);
      const savedSnap = await getDoc(ref);
      return (savedSnap.data() as CloudUserProject) || (createPayload as unknown as CloudUserProject);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const updatePayload = {
      name: safeName,
      mode: input.mode,
      pageCount: safePageCount,
      photoCount: safePhotoCount,
      canvasWidth: safeWidth,
      canvasHeight: safeHeight,
      canvasUnit: safeUnit,
      canvasDpi: safeDpi,
      ...(safeNote ? { summaryNote: safeNote } : {}),
      ...(safeTags.length > 0 ? { tags: safeTags } : {}),
      preferences: safePrefs,
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(ref, updatePayload);
      const savedSnap = await getDoc(ref);
      return (savedSnap.data() as CloudUserProject) || (updatePayload as unknown as CloudUserProject);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function listUserCloudProjects(user: User): Promise<CloudUserProject[]> {
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}/projects`;
  try {
    const q = query(
      collection(db, 'users', uid, 'projects'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudUserProject);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserCloudProject(user: User, projectId: string): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Please verify your email address first.');
  }
  const uid = sanitizeId(user.uid, 'usr');
  const safeProjId = sanitizeId(projectId, 'proj');
  const path = `users/${uid}/projects/${safeProjId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', safeProjId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
