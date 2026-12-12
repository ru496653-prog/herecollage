import JSZip from 'jszip';
import { PhotoAsset, ProjectState, ProjectSummary } from './types';

const DB_NAME = 'herecollage_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
const AUTOSAVE_KEY = 'autosave_latest';
const PROJECTS_INDEX_KEY = 'projects_index_v1';

interface StoredPhotoRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  width: number;
  height: number;
  blob: Blob;
}

interface StoredProjectRecord {
  project: ProjectState;
  photos: StoredPhotoRecord[];
  savedAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToIDB(project: ProjectState, photos: PhotoAsset[]): Promise<void> {
  try {
    const db = await openDB();
    const storedPhotos: StoredPhotoRecord[] = [];
    for (const p of photos) {
      let blob = p.blob;
      if (!blob) {
        try {
          const res = await fetch(p.originalUrl);
          blob = await res.blob();
        } catch {
          continue;
        }
      }
      storedPhotos.push({
        id: p.id,
        name: p.name,
        size: p.size,
        type: p.type,
        lastModified: p.lastModified,
        width: p.width,
        height: p.height,
        blob,
      });
    }

    const record: StoredProjectRecord = {
      project,
      photos: storedPhotos,
      savedAt: Date.now(),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record, AUTOSAVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fail gracefully if storage quota is tight
  }
}

export async function getAutosaveMetadata(): Promise<{ savedAt: number; photoCount: number; pageCount: number } | null> {
  try {
    const db = await openDB();
    const record = await new Promise<StoredProjectRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(AUTOSAVE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!record || !record.project) return null;
    return {
      savedAt: record.savedAt,
      photoCount: record.photos.length,
      pageCount: record.project.pages.length,
    };
  } catch {
    return null;
  }
}

export async function loadProjectFromIDB(): Promise<{ project: ProjectState; photos: PhotoAsset[] } | null> {
  try {
    const db = await openDB();
    const record = await new Promise<StoredProjectRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(AUTOSAVE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (!record || !record.project) return null;
    const photos: PhotoAsset[] = record.photos.map((sp) => {
      const url = URL.createObjectURL(sp.blob);
      return {
        id: sp.id,
        name: sp.name,
        size: sp.size,
        type: sp.type,
        lastModified: sp.lastModified,
        width: sp.width,
        height: sp.height,
        originalUrl: url,
        thumbUrl: url,
        blob: sp.blob,
      };
    });

    return { project: record.project, photos };
  } catch {
    return null;
  }
}

export async function clearProjectFromIDB(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(AUTOSAVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}

/**
 * Exports a portable editable `.herecollage` project bundle (ZIP containing project.json + photos)
 */
export async function exportProjectFile(project: ProjectState, photos: PhotoAsset[]): Promise<Blob> {
  const zip = new JSZip();
  const manifestPhotos: Omit<StoredPhotoRecord, 'blob'>[] = [];
  const folder = zip.folder('photos');

  for (const p of photos) {
    let blob = p.blob;
    if (!blob) {
      const res = await fetch(p.originalUrl);
      blob = await res.blob();
    }
    const fileName = `${p.id}_${p.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    folder?.file(fileName, blob);
    manifestPhotos.push({
      id: p.id,
      name: p.name,
      size: p.size,
      type: p.type,
      lastModified: p.lastModified,
      width: p.width,
      height: p.height,
    });
  }

  zip.file(
    'project.json',
    JSON.stringify({ version: 1, project, photos: manifestPhotos }, null, 2)
  );

  return zip.generateAsync({ type: 'blob' });
}

export async function importProjectFile(
  file: File
): Promise<{ project: ProjectState; photos: PhotoAsset[] }> {
  const zip = await JSZip.loadAsync(file);
  const projectText = await zip.file('project.json')?.async('string');
  if (!projectText) throw new Error('Invalid HereCollage project file.');
  const parsed = JSON.parse(projectText) as {
    project: ProjectState;
    photos: Omit<StoredPhotoRecord, 'blob'>[];
  };

  const photos: PhotoAsset[] = [];
  for (const meta of parsed.photos) {
    const fileName = `photos/${meta.id}_${meta.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const entry = zip.file(fileName);
    if (!entry) continue;
    const blob = await entry.async('blob');
    const url = URL.createObjectURL(blob);
    photos.push({
      ...meta,
      originalUrl: url,
      thumbUrl: url,
      blob,
    });
  }

  return { project: parsed.project, photos };
}

async function serializePhotosForIDB(photos: PhotoAsset[]): Promise<StoredPhotoRecord[]> {
  const storedPhotos: StoredPhotoRecord[] = [];
  for (const p of photos) {
    let blob = p.blob;
    if (!blob) {
      try {
        const res = await fetch(p.originalUrl);
        blob = await res.blob();
      } catch {
        continue;
      }
    }
    storedPhotos.push({
      id: p.id,
      name: p.name,
      size: p.size,
      type: p.type,
      lastModified: p.lastModified,
      width: p.width,
      height: p.height,
      blob,
    });
  }
  return storedPhotos;
}

function hydratePhotosFromIDB(stored: StoredPhotoRecord[]): PhotoAsset[] {
  return stored.map((sp) => {
    const url = URL.createObjectURL(sp.blob);
    return {
      id: sp.id,
      name: sp.name,
      size: sp.size,
      type: sp.type,
      lastModified: sp.lastModified,
      width: sp.width,
      height: sp.height,
      originalUrl: url,
      thumbUrl: url,
      blob: sp.blob,
    };
  });
}

function makeSummary(project: ProjectState, photoCount: number): ProjectSummary {
  const designPageCount = project.designPages?.length || (project.designPage ? 1 : 0);
  return {
    id: project.id,
    name: project.name || 'Untitled Project',
    updatedAt: Date.now(),
    pageCount: project.pages.length,
    designPageCount,
    photoCount,
  };
}

export async function listProjectsFromIDB(): Promise<ProjectSummary[]> {
  try {
    const db = await openDB();
    const list = await new Promise<ProjectSummary[] | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(PROJECTS_INDEX_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return Array.isArray(list) ? [...list].sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

async function writeProjectIndex(db: IDBDatabase, list: ProjectSummary[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).put(list, PROJECTS_INDEX_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function saveNamedProjectToIDB(
  project: ProjectState,
  photos: PhotoAsset[]
): Promise<ProjectSummary[]> {
  const db = await openDB();
  const storedPhotos = await serializePhotosForIDB(photos);
  const record: StoredProjectRecord = {
    project: { ...project, updatedAt: Date.now() },
    photos: storedPhotos,
    savedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).put(record, `proj_${project.id}`);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  const current = await listProjectsFromIDB();
  const summary = makeSummary(project, storedPhotos.length);
  const next = [summary, ...current.filter((x) => x.id !== project.id)].slice(0, 40);
  await writeProjectIndex(db, next);
  return next;
}

export async function loadNamedProjectFromIDB(
  projectId: string
): Promise<{ project: ProjectState; photos: PhotoAsset[] } | null> {
  try {
    const db = await openDB();
    const record = await new Promise<StoredProjectRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(`proj_${projectId}`);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!record || !record.project) return null;
    return {
      project: record.project,
      photos: hydratePhotosFromIDB(record.photos),
    };
  } catch {
    return null;
  }
}

export async function deleteNamedProjectFromIDB(projectId: string): Promise<ProjectSummary[]> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).delete(`proj_${projectId}`);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  const current = await listProjectsFromIDB();
  const next = current.filter((x) => x.id !== projectId);
  await writeProjectIndex(db, next);
  return next;
}

export async function renameNamedProjectInIDB(
  projectId: string,
  newName: string
): Promise<ProjectSummary[]> {
  const db = await openDB();
  const loaded = await loadNamedProjectFromIDB(projectId);
  if (loaded) {
    await saveNamedProjectToIDB({ ...loaded.project, name: newName }, loaded.photos);
  } else {
    const current = await listProjectsFromIDB();
    const next = current.map((x) => (x.id === projectId ? { ...x, name: newName } : x));
    await writeProjectIndex(db, next);
  }
  return listProjectsFromIDB();
}

