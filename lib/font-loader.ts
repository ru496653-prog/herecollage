import { CustomFontEntry } from './types';
import { uid } from './collage-engine';

const loadedFonts = new Set<string>();

export async function registerCustomFont(entry: CustomFontEntry): Promise<void> {
  if (typeof document === 'undefined' || loadedFonts.has(entry.family)) return;

  if (entry.source === 'upload' && entry.dataUrl) {
    try {
      const rawName = entry.family.split(',')[0].replace(/["']/g, '').trim();
      const face = new FontFace(rawName, `url(${entry.dataUrl})`);
      const loaded = await face.load();
      document.fonts.add(loaded);
      loadedFonts.add(entry.family);
    } catch {
      // Ignore invalid font binary
    }
  } else if (entry.source === 'google') {
    const cleanName = entry.label.trim();
    const id = `hc-gfont-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(cleanName)}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
      document.head.appendChild(link);
    }
    loadedFonts.add(entry.family);
  }
}

export async function createUploadedFontEntry(file: File): Promise<CustomFontEntry> {
  const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9 _-]/g, '') || 'CustomFont';
  const familyName = `HC_${base}_${Math.random().toString(36).slice(2, 6)}`;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read font file.'));
    reader.readAsDataURL(file);
  });

  const entry: CustomFontEntry = {
    id: uid('font'),
    label: `${base} (Custom)`,
    family: `"${familyName}", sans-serif`,
    source: 'upload',
    dataUrl,
  };
  // Register raw family name in FontFace
  const face = new FontFace(familyName, `url(${dataUrl})`);
  const loaded = await face.load();
  document.fonts.add(loaded);
  loadedFonts.add(entry.family);
  return entry;
}
