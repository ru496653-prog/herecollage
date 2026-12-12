export type CellShape =
  | 'rectangle'
  | 'rounded'
  | 'circle'
  | 'oval'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'star'
  | 'heart'
  | 'arch'
  | 'pill'
  | 'squircle'
  | 'parallelogram'
  | 'cloud'
  | 'badge'
  | 'cross';

export interface CellShapeDef {
  id: CellShape;
  label: string;
}

export const CELL_SHAPES: CellShapeDef[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'rectangle', label: 'Square' },
  { id: 'circle', label: 'Circle' },
  { id: 'oval', label: 'Oval' },
  { id: 'squircle', label: 'Squircle' },
  { id: 'pill', label: 'Pill' },
  { id: 'arch', label: 'Arch' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'pentagon', label: 'Pentagon' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'octagon', label: 'Octagon' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'parallelogram', label: 'Slant' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'badge', label: 'Seal' },
  { id: 'cross', label: 'Plus' },
];

/**
 * Generates normalized SVG polygon / path data in 0..100 coordinate space
 * for live DOM clip-path rendering.
 */
export function getShapeSvgPath100(shape: CellShape): string | null {
  switch (shape) {
    case 'triangle':
      return 'M 50 3 L 98 96 L 2 96 Z';
    case 'diamond':
      return 'M 50 2 L 98 50 L 50 98 L 2 50 Z';
    case 'pentagon':
      return 'M 50 2 L 97 36 L 79 95 L 21 95 L 3 36 Z';
    case 'hexagon':
      return 'M 50 2 L 94 26 L 94 74 L 50 98 L 6 74 L 6 26 Z';
    case 'octagon':
      return 'M 30 2 L 70 2 L 98 30 L 98 70 L 70 98 L 30 98 L 2 70 L 2 30 Z';
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 48 : 20;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = (50 + Math.cos(a) * r).toFixed(2);
        const py = (52 + Math.sin(a) * r).toFixed(2);
        pts.push(`${i === 0 ? 'M' : 'L'} ${px} ${py}`);
      }
      return pts.join(' ') + ' Z';
    }
    case 'heart':
      return 'M 50 90 C 18 70, 2 48, 2 30 C 2 14, 15 4, 28 4 C 38 4, 46 11, 50 19 C 54 11, 62 4, 72 4 C 85 4, 98 14, 98 30 C 98 48, 82 70, 50 90 Z';
    case 'arch':
      return 'M 4 98 L 4 46 A 46 44 0 0 1 96 46 L 96 98 Z';
    case 'parallelogram':
      return 'M 18 4 L 98 4 L 82 96 L 2 96 Z';
    case 'cloud':
      return 'M 24 82 C 10 82, 2 72, 2 58 C 2 46, 10 38, 21 36 C 24 20, 38 10, 54 12 C 66 13, 76 22, 80 34 C 91 36, 98 46, 98 58 C 98 72, 89 82, 76 82 Z';
    case 'badge': {
      const pts: string[] = [];
      const teeth = 14;
      for (let i = 0; i < teeth * 2; i++) {
        const r = i % 2 === 0 ? 48 : 40;
        const a = (i * Math.PI) / teeth;
        const px = (50 + Math.cos(a) * r).toFixed(2);
        const py = (50 + Math.sin(a) * r).toFixed(2);
        pts.push(`${i === 0 ? 'M' : 'L'} ${px} ${py}`);
      }
      return pts.join(' ') + ' Z';
    }
    case 'cross':
      return 'M 34 4 L 66 4 L 66 34 L 96 34 L 96 66 L 66 66 L 66 96 L 34 96 L 34 66 L 4 66 L 4 34 L 34 34 Z';
    case 'squircle':
      return 'M 50 2 C 88 2, 98 12, 98 50 C 98 88, 88 98, 50 98 C 12 98, 2 88, 2 50 C 2 12, 12 2, 50 2 Z';
    default:
      return null;
  }
}

/**
 * Traces any CellShape onto a CanvasRenderingContext2D for exact high-resolution clipping and stroking.
 */
export function traceCellShape(
  ctx: CanvasRenderingContext2D,
  shape: CellShape,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: [number, number, number, number]
) {
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === 'oval') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === 'pill') {
    const r = Math.min(w, h) / 2;
    traceRoundedRect(ctx, x, y, w, h, [r, r, r, r]);
    return;
  }

  if (shape === 'rectangle') {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.closePath();
    return;
  }

  if (shape === 'rounded') {
    traceRoundedRect(ctx, x, y, w, h, radii);
    return;
  }

  if (shape === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + h * 0.03);
    ctx.lineTo(x + w * 0.98, y + h * 0.96);
    ctx.lineTo(x + w * 0.02, y + h * 0.96);
    ctx.closePath();
    return;
  }

  if (shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(cx, y + h * 0.02);
    ctx.lineTo(x + w * 0.98, cy);
    ctx.lineTo(cx, y + h * 0.98);
    ctx.lineTo(x + w * 0.02, cy);
    ctx.closePath();
    return;
  }

  if (shape === 'pentagon' || shape === 'hexagon' || shape === 'octagon') {
    const sides = shape === 'pentagon' ? 5 : shape === 'hexagon' ? 6 : 8;
    const rx = w * 0.48;
    const ry = h * 0.48;
    const offset = shape === 'octagon' ? Math.PI / 8 : -Math.PI / 2;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = offset + (i * Math.PI * 2) / sides;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const f = i % 2 === 0 ? 0.48 : 0.2;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * w * f;
      const py = y + h * 0.52 + Math.sin(a) * h * f;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'badge') {
    const teeth = 14;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const f = i % 2 === 0 ? 0.48 : 0.4;
      const a = (i * Math.PI) / teeth;
      const px = cx + Math.cos(a) * w * f;
      const py = cy + Math.sin(a) * h * f;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'heart') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + h * 0.9);
    ctx.bezierCurveTo(x + w * 0.18, y + h * 0.7, x + w * 0.02, y + h * 0.48, x + w * 0.02, y + h * 0.3);
    ctx.bezierCurveTo(x + w * 0.02, y + h * 0.14, x + w * 0.15, y + h * 0.04, x + w * 0.28, y + h * 0.04);
    ctx.bezierCurveTo(x + w * 0.38, y + h * 0.04, x + w * 0.46, y + h * 0.11, x + w * 0.5, y + h * 0.19);
    ctx.bezierCurveTo(x + w * 0.54, y + h * 0.11, x + w * 0.62, y + h * 0.04, x + w * 0.72, y + h * 0.04);
    ctx.bezierCurveTo(x + w * 0.85, y + h * 0.04, x + w * 0.98, y + h * 0.14, x + w * 0.98, y + h * 0.3);
    ctx.bezierCurveTo(x + w * 0.98, y + h * 0.48, x + w * 0.82, y + h * 0.7, x + w * 0.5, y + h * 0.9);
    ctx.closePath();
    return;
  }

  if (shape === 'arch') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.04, y + h * 0.98);
    ctx.lineTo(x + w * 0.04, y + h * 0.46);
    ctx.ellipse(cx, y + h * 0.46, w * 0.46, h * 0.44, 0, Math.PI, 0, false);
    ctx.lineTo(x + w * 0.96, y + h * 0.98);
    ctx.closePath();
    return;
  }

  if (shape === 'parallelogram') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + h * 0.04);
    ctx.lineTo(x + w * 0.98, y + h * 0.04);
    ctx.lineTo(x + w * 0.82, y + h * 0.96);
    ctx.lineTo(x + w * 0.02, y + h * 0.96);
    ctx.closePath();
    return;
  }

  if (shape === 'squircle') {
    ctx.beginPath();
    ctx.moveTo(cx, y + h * 0.02);
    ctx.bezierCurveTo(x + w * 0.88, y + h * 0.02, x + w * 0.98, y + h * 0.12, x + w * 0.98, cy);
    ctx.bezierCurveTo(x + w * 0.98, y + h * 0.88, x + w * 0.88, y + h * 0.98, cx, y + h * 0.98);
    ctx.bezierCurveTo(x + w * 0.12, y + h * 0.98, x + w * 0.02, y + h * 0.88, x + w * 0.02, cy);
    ctx.bezierCurveTo(x + w * 0.02, y + h * 0.12, x + w * 0.12, y + h * 0.02, cx, y + h * 0.02);
    ctx.closePath();
    return;
  }

  if (shape === 'cloud') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, y + h * 0.82);
    ctx.bezierCurveTo(x + w * 0.1, y + h * 0.82, x + w * 0.02, y + h * 0.72, x + w * 0.02, y + h * 0.58);
    ctx.bezierCurveTo(x + w * 0.02, y + h * 0.46, x + w * 0.1, y + h * 0.38, x + w * 0.21, y + h * 0.36);
    ctx.bezierCurveTo(x + w * 0.24, y + h * 0.2, x + w * 0.38, y + h * 0.1, x + w * 0.54, y + h * 0.12);
    ctx.bezierCurveTo(x + w * 0.66, y + h * 0.13, x + w * 0.76, y + h * 0.22, x + w * 0.8, y + h * 0.34);
    ctx.bezierCurveTo(x + w * 0.91, y + h * 0.36, x + w * 0.98, y + h * 0.46, x + w * 0.98, y + h * 0.58);
    ctx.bezierCurveTo(x + w * 0.98, y + h * 0.72, x + w * 0.89, y + h * 0.82, x + w * 0.76, y + h * 0.82);
    ctx.closePath();
    return;
  }

  if (shape === 'cross') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.34, y + h * 0.04);
    ctx.lineTo(x + w * 0.66, y + h * 0.04);
    ctx.lineTo(x + w * 0.66, y + h * 0.34);
    ctx.lineTo(x + w * 0.96, y + h * 0.34);
    ctx.lineTo(x + w * 0.96, y + h * 0.66);
    ctx.lineTo(x + w * 0.66, y + h * 0.66);
    ctx.lineTo(x + w * 0.66, y + h * 0.96);
    ctx.lineTo(x + w * 0.34, y + h * 0.96);
    ctx.lineTo(x + w * 0.34, y + h * 0.66);
    ctx.lineTo(x + w * 0.04, y + h * 0.66);
    ctx.lineTo(x + w * 0.04, y + h * 0.34);
    ctx.lineTo(x + w * 0.34, y + h * 0.34);
    ctx.closePath();
    return;
  }

  traceRoundedRect(ctx, x, y, w, h, radii);
}

export function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: [number, number, number, number]
) {
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, Math.min(r, Math.min(w, h) / 2)));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}
