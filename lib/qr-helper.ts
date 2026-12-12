import QRCode from 'qrcode';

export interface BrandedQrOptions {
  value: string;
  fgColor: string;
  bgColor?: string;
  centerImageUrl?: string;
  size?: number;
}

export function normalizeHexColor(input: string, fallback = '#FFFFFF'): string {
  const trimmed = input.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const c = trimmed.slice(1);
    return `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}`.toUpperCase();
  }
  if (/^[0-9A-Fa-f]{3}$/.test(trimmed)) {
    return `#${trimmed[0]}${trimmed[0]}${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}`.toUpperCase();
  }
  return fallback;
}

export async function generateCustomQrDataUrl({
  value,
  fgColor,
  bgColor = '#FFFFFF',
  centerImageUrl,
  size = 560,
}: BrandedQrOptions): Promise<string> {
  const dark = normalizeHexColor(fgColor, '#0F172A');
  const light = normalizeHexColor(bgColor, '#FFFFFF');

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  await QRCode.toCanvas(canvas, value.trim() || 'https://herecollage.studio', {
    width: size,
    margin: 2,
    errorCorrectionLevel: centerImageUrl ? 'H' : 'M',
    color: { dark, light },
  });

  if (centerImageUrl) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const badgeSize = Math.round(size * 0.25);
          const bx = Math.round((size - badgeSize) / 2);
          const by = Math.round((size - badgeSize) / 2);
          const r = Math.round(badgeSize * 0.18);

          // Crisp padded white badge so scanner reads error correction cleanly
          ctx.save();
          ctx.fillStyle = light;
          ctx.beginPath();
          ctx.moveTo(bx + r, by);
          ctx.lineTo(bx + badgeSize - r, by);
          ctx.quadraticCurveTo(bx + badgeSize, by, bx + badgeSize, by + r);
          ctx.lineTo(bx + badgeSize, by + badgeSize - r);
          ctx.quadraticCurveTo(bx + badgeSize, by + badgeSize, bx + badgeSize - r, by + badgeSize);
          ctx.lineTo(bx + r, by + badgeSize);
          ctx.quadraticCurveTo(bx, by + badgeSize, bx, by + badgeSize - r);
          ctx.lineTo(bx, by + r);
          ctx.quadraticCurveTo(bx, by, bx + r, by);
          ctx.closePath();
          ctx.fill();

          const pad = Math.round(badgeSize * 0.1);
          const iw = badgeSize - pad * 2;
          const ih = badgeSize - pad * 2;
          ctx.beginPath();
          ctx.rect(bx + pad, by + pad, iw, ih);
          ctx.clip();

          const scale = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, bx + badgeSize / 2 - dw / 2, by + badgeSize / 2 - dh / 2, dw, dh);
          ctx.restore();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = centerImageUrl;
      });
    }
  }

  return canvas.toDataURL('image/png');
}
