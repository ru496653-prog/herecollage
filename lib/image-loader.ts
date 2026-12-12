import { MAX_PHOTOS, PhotoAsset } from './types';
import { uid } from './collage-engine';
import { decodeTiffToObjectUrl } from './image-codecs';

const SUPPORTED_IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.gif',
  '.bmp',
  '.svg',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
];

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  const lower = file.name.toLowerCase();
  return SUPPORTED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

async function decodeImageDimensions(url: string): Promise<{ width: number; height: number; img: HTMLImageElement }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 1000,
        height: img.naturalHeight || 1000,
        img,
      });
    };
    img.onerror = () => {
      reject(new Error('Browser cannot natively decode this image format.'));
    };
    img.src = url;
  });
}

async function createThumbnailUrl(img: HTMLImageElement, maxDim = 420): Promise<string> {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img.src;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(img.src);
        }
      },
      'image/jpeg',
      0.84
    );
  });
}

export interface LoadPhotosResult {
  assets: PhotoAsset[];
  errors: string[];
  skippedCount: number;
}

export async function ingestImageFiles(
  files: File[],
  existingCount: number,
  onProgress?: (done: number, total: number) => void
): Promise<LoadPhotosResult> {
  const remainingSlots = Math.max(0, MAX_PHOTOS - existingCount);
  const errors: string[] = [];
  let skippedCount = 0;

  const validFiles: File[] = [];
  for (const file of files) {
    if (!isSupportedImageFile(file)) {
      errors.push(`Unsupported file skipped: ${file.name}`);
      continue;
    }
    if (validFiles.length >= remainingSlots) {
      skippedCount++;
      continue;
    }
    validFiles.push(file);
  }

  if (skippedCount > 0) {
    errors.push(`Maximum ${MAX_PHOTOS} photos allowed per project. ${skippedCount} extra file(s) were skipped.`);
  }

  const assets: PhotoAsset[] = [];
  const BATCH_SIZE = 4;
  for (let i = 0; i < validFiles.length; i += BATCH_SIZE) {
    const batch = validFiles.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(async (file) => {
        let originalUrl = URL.createObjectURL(file);
        const lower = file.name.toLowerCase();
        const isTiff = lower.endsWith('.tif') || lower.endsWith('.tiff') || file.type === 'image/tiff';

        try {
          let decoded: { width: number; height: number; img: HTMLImageElement };
          try {
            decoded = await decodeImageDimensions(originalUrl);
          } catch {
            if (isTiff) {
              const tiffRes = await decodeTiffToObjectUrl(file);
              if (tiffRes) {
                URL.revokeObjectURL(originalUrl);
                originalUrl = tiffRes.url;
                decoded = await decodeImageDimensions(originalUrl);
              } else {
                throw new Error('Unsupported TIFF compression');
              }
            } else {
              throw new Error('Decode failed');
            }
          }

          const thumbUrl = await createThumbnailUrl(decoded.img);
          const asset: PhotoAsset = {
            id: uid('photo'),
            name: file.name,
            size: file.size,
            type: file.type || (isTiff ? 'image/tiff' : 'image/unknown'),
            lastModified: file.lastModified || Date.now(),
            width: decoded.width,
            height: decoded.height,
            originalUrl,
            thumbUrl,
            blob: file,
          };
          return asset;
        } catch {
          URL.revokeObjectURL(originalUrl);
          const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
          errors.push(
            `Could not decode "${file.name}" (${ext}). Compressed TIFFs or HEIC files without browser codec support should be saved as baseline TIFF, PNG, JPEG, or WebP.`
          );
          return null;
        }
      })
    );
    for (const item of batchResults) {
      if (item) assets.push(item);
    }
    onProgress?.(Math.min(i + batch.length, validFiles.length), validFiles.length);
    await new Promise((r) => setTimeout(r, 0));
  }

  return { assets, errors, skippedCount };
}

async function createOfflineProceduralSample(
  title: string,
  c1: string,
  c2: string,
  c3: string,
  accent: string
): Promise<PhotoAsset | null> {
  const w = 1200;
  const h = 900;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.5, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Decorative studio peaks & sun
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.28, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w * 0.28, h * 0.44);
  ctx.lineTo(w * 0.56, h * 0.76);
  ctx.lineTo(w * 0.82, h * 0.38);
  ctx.lineTo(w, h * 0.68);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) return null;
  const originalUrl = URL.createObjectURL(blob);
  const { width, height, img } = await decodeImageDimensions(originalUrl);
  const thumbUrl = await createThumbnailUrl(img);
  return {
    id: uid('photo'),
    name: title,
    size: blob.size,
    type: 'image/jpeg',
    lastModified: Date.now(),
    width,
    height,
    originalUrl,
    thumbUrl,
    blob,
  };
}

export async function loadSamplePhotos(): Promise<PhotoAsset[]> {
  const samples = [
    { url: '/images/sample-mountain.jpg', name: 'Himalayan_Dawn.jpg', c1: '#1E3A8A', c2: '#3B82F6', c3: '#FDBA74', acc: '#FEF08A' },
    { url: '/images/sample-architecture.jpg', name: 'Courtyard_Arches.jpg', c1: '#7C2D12', c2: '#D97706', c3: '#FDE68A', acc: '#FFFBEB' },
    { url: '/images/sample-botanical.jpg', name: 'Olive_Still_Life.jpg', c1: '#064E3B', c2: '#10B981', c3: '#D1FAE5', acc: '#A7F3D0' },
    { url: '/images/hero-studio.jpg', name: 'Studio_Print_Desk.jpg', c1: '#312E81', c2: '#7C3AED', c3: '#FBCFE8', acc: '#FDE047' },
  ];

  const loaded: PhotoAsset[] = [];
  for (const s of samples) {
    try {
      const res = await fetch(s.url);
      if (!res.ok) throw new Error('Fetch failed');
      const blob = await res.blob();
      const originalUrl = URL.createObjectURL(blob);
      const { width, height, img } = await decodeImageDimensions(originalUrl);
      const thumbUrl = await createThumbnailUrl(img);
      loaded.push({
        id: uid('photo'),
        name: s.name,
        size: blob.size,
        type: blob.type || 'image/jpeg',
        lastModified: Date.now(),
        width,
        height,
        originalUrl,
        thumbUrl,
        blob,
      });
    } catch {
      const offlineSample = await createOfflineProceduralSample(s.name, s.c1, s.c2, s.c3, s.acc);
      if (offlineSample) loaded.push(offlineSample);
    }
  }
  return loaded;
}
