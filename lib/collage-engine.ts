import {
  CanvasBackground,
  CollageCell,
  CollagePage,
  DEFAULT_EFFECTS,
  LayoutStyle,
  PhotoAsset,
} from './types';

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

function makeBaseCell(
  photoId: string | null,
  x: number,
  y: number,
  w: number,
  h: number,
  zIndex: number,
  overrides: Partial<CollageCell> = {}
): CollageCell {
  return {
    id: uid('cell'),
    photoId,
    x,
    y,
    w,
    h,
    zIndex,
    groupId: null,
    locked: false,
    fitMode: 'fill',
    zoom: 1,
    panX: 0,
    panY: 0,
    rotation: 0,
    flipX: false,
    flipY: false,
    margin: 0,
    cellShape: 'rounded',
    cornerStyle: 'rounded',
    cornerRadius: 8,
    individualCorners: { tl: 8, tr: 8, br: 8, bl: 8 },
    borderThickness: 0,
    borderColor: '#FFFFFF',
    frameStyle: 'none',
    caption: '',
    effects: { ...DEFAULT_EFFECTS },
    ...overrides,
  };
}

export interface GeneratedLayoutResult {
  cells: CollageCell[];
  columns: number;
  rows: number;
  suggestedBackground?: Partial<CanvasBackground>;
  suggestedGap?: number;
  suggestedPadding?: number;
}

export function generateCollageLayout(
  photos: PhotoAsset[],
  style: LayoutStyle,
  canvasWidthPx: number,
  canvasHeightPx: number,
  seed: number,
  manualCols = 3,
  manualRows = 3,
  existingCells?: CollageCell[]
): GeneratedLayoutResult {
  const rng = createRng(seed);
  const defaultEmptyCount =
    style === 'custom-manual'
      ? manualCols * manualRows
      : style === 'heart-mosaic' || style === 'circle-mandala' || style === 'starburst-mosaic'
      ? 5
      : style === 'locket-gallery'
      ? 4
      : 4;
  const count = Math.max(1, Math.min(100, photos.length || defaultEmptyCount));
  const canvasRatio = Math.max(0.25, Math.min(4, canvasWidthPx / Math.max(1, canvasHeightPx)));

  const orderedPhotos: (PhotoAsset | null)[] =
    photos.length > 0 ? [...photos] : Array.from({ length: count }, () => null);
  if (seed > 1 && orderedPhotos.length > 1) {
    for (let i = orderedPhotos.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [orderedPhotos[i], orderedPhotos[j]] = [orderedPhotos[j], orderedPhotos[i]];
    }
  }

  const lockedMap = new Map<number, CollageCell>();
  if (existingCells && existingCells.length > 0) {
    existingCells.forEach((cell, idx) => {
      if (cell.locked) lockedMap.set(idx, cell);
    });
  }

  const cells: CollageCell[] = [];
  let outCols = Math.max(1, Math.round(Math.sqrt(count * canvasRatio)));
  let outRows = Math.max(1, Math.ceil(count / outCols));

  if (style === 'custom-manual') {
    outCols = Math.max(1, Math.min(12, manualCols));
    outRows = Math.max(1, Math.min(12, manualRows));
    const total = outCols * outRows;
    const cw = 1 / outCols;
    const ch = 1 / outRows;
    for (let idx = 0; idx < total; idx++) {
      const r = Math.floor(idx / outCols);
      const c = idx % outCols;
      const photo = orderedPhotos[idx % orderedPhotos.length] ?? null;
      cells.push(makeBaseCell(photo ? photo.id : null, c * cw, r * ch, cw, ch, idx + 1));
    }
    return { cells, columns: outCols, rows: outRows };
  }

  if (style === 'panoramic-strip') {
    const rowH = 1 / count;
    orderedPhotos.forEach((p, i) => {
      cells.push(
        makeBaseCell(p ? p.id : null, 0, i * rowH, 1, rowH, i + 1, {
          cellShape: 'rounded',
          cornerRadius: 6,
        })
      );
    });
    return { cells, columns: 1, rows: count, suggestedGap: 10, suggestedPadding: 24 };
  }

  if (style === 'diagonal-split') {
    const cols = Math.max(2, Math.min(8, count));
    const rows = Math.ceil(count / cols);
    const cw = 1 / cols;
    const ch = 1 / rows;
    orderedPhotos.forEach((p, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      cells.push(
        makeBaseCell(p ? p.id : null, c * cw, r * ch, cw, ch, i + 1, {
          cellShape: 'parallelogram',
          effects: { ...DEFAULT_EFFECTS, shadow: 16 },
        })
      );
    });
    return { cells, columns: cols, rows, suggestedGap: 8, suggestedPadding: 28 };
  }

  if (style === 'arch-gallery' || style === 'hexagon-hive' || style === 'diamond-grid') {
    const shapeMap = {
      'arch-gallery': 'arch',
      'hexagon-hive': 'hexagon',
      'diamond-grid': 'diamond',
    } as const;
    const cw = 1 / outCols;
    const ch = 1 / outRows;
    orderedPhotos.forEach((p, i) => {
      const r = Math.floor(i / outCols);
      const c = i % outCols;
      const itemsInRow = r === outRows - 1 ? count - r * outCols : outCols;
      const rowOffset = itemsInRow < outCols ? ((outCols - itemsInRow) * cw) / 2 : 0;
      const staggerX = style === 'hexagon-hive' && r % 2 === 1 && itemsInRow < outCols ? cw * 0.2 : 0;
      cells.push(
        makeBaseCell(p ? p.id : null, Math.min(1 - cw, rowOffset + staggerX + c * cw), r * ch, cw, ch, i + 1, {
          cellShape: shapeMap[style],
          borderThickness: 3,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 18 },
        })
      );
    });
    return {
      cells,
      columns: outCols,
      rows: outRows,
      suggestedGap: 14,
      suggestedPadding: 32,
      suggestedBackground:
        style === 'arch-gallery'
          ? { type: 'solid', color1: '#FAF7F2' }
          : { type: 'solid', color1: '#F8FAFC' },
    };
  }

  if (style === 'heart-mosaic') {
    const heroPhoto = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);
    if (rest.length === 0) {
      cells.push(
        makeBaseCell(heroPhoto ? heroPhoto.id : null, 0.08, 0.08, 0.84, 0.84, 1, {
          cellShape: 'heart',
          borderThickness: 6,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 24 },
        })
      );
      return {
        cells,
        columns: 1,
        rows: 1,
        suggestedBackground: { type: 'gradient2', color1: '#FFF1F2', color2: '#FFE4E6', gradientAngle: 135 },
      };
    }

    if (rest.length <= 4) {
      // Balanced 4–5 photo Heart & Keepsake composition (center heart + up to 4 outer corner keepsakes)
      const slots: [number, number, number, number][] =
        rest.length === 1
          ? [[0.04, 0.06, 0.42, 0.88]]
          : rest.length === 2
          ? [
              [0.03, 0.06, 0.36, 0.88],
              [0.61, 0.06, 0.36, 0.88],
            ]
          : rest.length === 3
          ? [
              [0.03, 0.04, 0.35, 0.45],
              [0.62, 0.04, 0.35, 0.45],
              [0.08, 0.56, 0.84, 0.4],
            ]
          : [
              [0.02, 0.02, 0.46, 0.46],
              [0.52, 0.02, 0.46, 0.46],
              [0.02, 0.52, 0.46, 0.46],
              [0.52, 0.52, 0.46, 0.46],
            ];
      rest.forEach((p, idx) => {
        const [sx, sy, sw, sh] = slots[idx];
        cells.push(
          makeBaseCell(p ? p.id : null, sx, sy, sw, sh, idx + 1, {
            cellShape: 'rounded',
            cornerRadius: 14,
            borderThickness: 4,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: 18 },
          })
        );
      });
      const heartBox =
        rest.length === 1
          ? [0.46, 0.14, 0.5, 0.72]
          : rest.length === 2
          ? [0.3, 0.22, 0.4, 0.56]
          : rest.length === 3
          ? [0.27, 0.16, 0.46, 0.52]
          : [0.27, 0.25, 0.46, 0.5];
      cells.push(
        makeBaseCell(heroPhoto ? heroPhoto.id : null, heartBox[0], heartBox[1], heartBox[2], heartBox[3], 20, {
          cellShape: 'heart',
          borderThickness: 8,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 36 },
        })
      );
      return {
        cells,
        columns: 2,
        rows: 2,
        suggestedGap: 10,
        suggestedPadding: 24,
        suggestedBackground: { type: 'gradient2', color1: '#FFF1F2', color2: '#FFE4E6', gradientAngle: 135 },
      };
    }

    // 6 to 100 photos: arrange surrounding photos cleanly in perimeter grid cells skipping center heart zone
    const targetTotal = Math.max(rest.length + 4, 9);
    const cols = Math.max(3, Math.min(12, Math.round(Math.sqrt(targetTotal * canvasRatio))));
    const rows = Math.max(3, Math.min(12, Math.ceil(targetTotal / cols)));
    const cw = 1 / cols;
    const ch = 1 / rows;

    const perimeterSlots: { r: number; c: number; dist: number }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * cw;
        const cy = (r + 0.5) * ch;
        const inCenterHeart = cx > 0.29 && cx < 0.71 && cy > 0.27 && cy < 0.73;
        const dist = Math.hypot(cx - 0.5, cy - 0.5);
        perimeterSlots.push({ r, c, dist: inCenterHeart ? dist - 2 : dist });
      }
    }
    // Place outer slots first so centerpiece heart sits cleanly over empty or minimal inner core
    const outerFirst = [...perimeterSlots].sort((a, b) => b.dist - a.dist);
    const chosenSlots = outerFirst.slice(0, rest.length);
    chosenSlots.forEach((slot, idx) => {
      const p = rest[idx];
      cells.push(
        makeBaseCell(p ? p.id : null, slot.c * cw, slot.r * ch, cw, ch, idx + 1, {
          cellShape: idx % 5 === 0 ? 'heart' : 'rounded',
          cornerRadius: 10,
          borderThickness: 3,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 14 },
        })
      );
    });
    cells.push(
      makeBaseCell(heroPhoto ? heroPhoto.id : null, 0.26, 0.24, 0.48, 0.52, rest.length + 10, {
        cellShape: 'heart',
        borderThickness: 8,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 36 },
      })
    );
    return {
      cells,
      columns: cols,
      rows,
      suggestedGap: 8,
      suggestedPadding: 22,
      suggestedBackground: { type: 'gradient2', color1: '#FFF1F2', color2: '#FFE4E6', gradientAngle: 135 },
    };
  }

  if (style === 'circle-mandala') {
    const hero = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);
    cells.push(
      makeBaseCell(hero ? hero.id : null, 0.3, 0.3, 0.4, 0.4, 40, {
        cellShape: 'circle',
        cornerStyle: 'circle',
        borderThickness: 6,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 28 },
      })
    );
    if (rest.length > 0) {
      const ringSize = Math.min(0.24, Math.max(0.09, 0.68 / Math.sqrt(rest.length)));
      rest.forEach((p, idx) => {
        const ring = idx >= 12 ? 1 : 0;
        const ringCount = ring === 0 ? Math.min(12, rest.length) : rest.length - 12;
        const idxInRing = ring === 0 ? idx : idx - 12;
        const radius = ring === 0 ? 0.34 : 0.43;
        const angle = (idxInRing / Math.max(1, ringCount)) * Math.PI * 2 - Math.PI / 2;
        const size = ring === 0 ? ringSize : ringSize * 0.72;
        const cx = Math.max(0.02, Math.min(1 - size - 0.02, 0.5 + Math.cos(angle) * radius - size / 2));
        const cy = Math.max(0.02, Math.min(1 - size - 0.02, 0.5 + Math.sin(angle) * radius - size / 2));
        cells.push(
          makeBaseCell(p ? p.id : null, cx, cy, size, size, idx + 1, {
            cellShape: 'circle',
            cornerStyle: 'circle',
            borderThickness: 4,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: 18 },
          })
        );
      });
    }
    return {
      cells,
      columns: 3,
      rows: 3,
      suggestedGap: 6,
      suggestedPadding: 24,
      suggestedBackground: { type: 'gradient2', color1: '#F5F3FF', color2: '#EDE9FE', gradientAngle: 135 },
    };
  }

  if (style === 'starburst-mosaic') {
    const hero = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);
    const cols = Math.max(2, Math.round(Math.sqrt(Math.max(4, rest.length) * canvasRatio)));
    const rows = Math.max(2, Math.ceil(Math.max(1, rest.length) / cols));
    const cw = 1 / cols;
    const ch = 1 / rows;
    rest.forEach((p, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      cells.push(
        makeBaseCell(p ? p.id : null, c * cw, r * ch, cw, ch, idx + 1, {
          cellShape: idx % 2 === 0 ? 'diamond' : 'octagon',
          borderThickness: 3,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 18 },
        })
      );
    });
    cells.push(
      makeBaseCell(hero ? hero.id : null, 0.25, 0.25, 0.5, 0.5, rest.length + 10, {
        cellShape: 'star',
        borderThickness: 6,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 34 },
      })
    );
    return {
      cells,
      columns: cols,
      rows,
      suggestedGap: 8,
      suggestedPadding: 24,
      suggestedBackground: { type: 'gradient2', color1: '#FEFCE8', color2: '#FEF3C7', gradientAngle: 135 },
    };
  }

  if (style === 'locket-gallery') {
    const primary = orderedPhotos[0] ?? null;
    const secondary = orderedPhotos[1] ?? null;
    const rest = orderedPhotos.slice(2);
    cells.push(
      makeBaseCell(primary ? primary.id : null, 0.04, 0.08, 0.45, 0.56, 10, {
        cellShape: 'heart',
        borderThickness: 6,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 28 },
      })
    );
    cells.push(
      makeBaseCell(secondary ? secondary.id : null, 0.51, 0.08, 0.45, 0.56, 11, {
        cellShape: 'oval',
        borderThickness: 6,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 28 },
      })
    );
    if (rest.length > 0) {
      const bCols = rest.length;
      const bw = 0.92 / bCols;
      rest.forEach((p, idx) => {
        cells.push(
          makeBaseCell(p ? p.id : null, 0.04 + idx * bw, 0.68, bw, 0.26, idx + 1, {
            cellShape: 'squircle',
            borderThickness: 4,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: 16 },
          })
        );
      });
    }
    return {
      cells,
      columns: Math.max(2, rest.length),
      rows: 2,
      suggestedGap: 10,
      suggestedPadding: 28,
      suggestedBackground: { type: 'gradient2', color1: '#FDF2F8', color2: '#FCE7F3', gradientAngle: 145 },
    };
  }

  if (style === 'wedding-invitation') {
    const hero = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);
    cells.push(
      makeBaseCell(hero ? hero.id : null, 0.16, 0.06, 0.68, 0.6, 5, {
        cellShape: 'arch',
        borderThickness: 8,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 26 },
      })
    );
    if (rest.length > 0) {
      const cols = Math.min(6, rest.length);
      const cw = 0.92 / cols;
      const rows = Math.ceil(rest.length / cols);
      const ch = 0.28 / rows;
      rest.forEach((p, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        cells.push(
          makeBaseCell(p ? p.id : null, 0.04 + c * cw, 0.69 + r * ch, cw, ch, idx + 1, {
            cellShape: 'rounded',
            cornerRadius: 10,
            borderThickness: 4,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: 14 },
          })
        );
      });
    }
    return {
      cells,
      columns: Math.max(2, rest.length),
      rows: 2,
      suggestedGap: 10,
      suggestedPadding: 32,
      suggestedBackground: { type: 'gradient2', color1: '#FFFDF9', color2: '#FDF2F8', gradientAngle: 135 },
    };
  }

  if (style === 'event-poster' || style === 'business-showcase' || style === 'event-timeline') {
    const isPoster = style === 'event-poster';
    const isTimeline = style === 'event-timeline';
    if (isTimeline) {
      const rows = orderedPhotos.length;
      const rh = 1 / rows;
      orderedPhotos.forEach((p, idx) => {
        const isEven = idx % 2 === 0;
        cells.push(
          makeBaseCell(p ? p.id : null, isEven ? 0.04 : 0.42, idx * rh + 0.01, 0.54, rh - 0.02, idx + 1, {
            cellShape: 'rounded',
            cornerRadius: 14,
            borderThickness: 4,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: 18 },
          })
        );
      });
      return {
        cells,
        columns: 2,
        rows,
        suggestedGap: 10,
        suggestedPadding: 28,
        suggestedBackground: { type: 'solid', color1: '#FAF7F2' },
      };
    }

    const hero = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);
    if (isPoster) {
      cells.push(
        makeBaseCell(hero ? hero.id : null, 0.04, 0.04, 0.92, rest.length > 0 ? 0.48 : 0.92, 4, {
          cellShape: 'rounded',
          cornerRadius: 16,
          borderThickness: 6,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 24 },
        })
      );
      if (rest.length > 0) {
        const cols = Math.min(5, rest.length);
        const rows = Math.ceil(rest.length / cols);
        const cw = 0.92 / cols;
        const ch = 0.42 / rows;
        rest.forEach((p, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          cells.push(
            makeBaseCell(p ? p.id : null, 0.04 + c * cw, 0.55 + r * ch, cw, ch, idx + 1, {
              cellShape: 'rounded',
              cornerRadius: 10,
              borderThickness: 3,
              borderColor: '#FFFFFF',
              effects: { ...DEFAULT_EFFECTS, shadow: 14 },
            })
          );
        });
      }
      return {
        cells,
        columns: Math.max(2, rest.length),
        rows: 2,
        suggestedGap: 10,
        suggestedPadding: 24,
        suggestedBackground: { type: 'gradient2', color1: '#EFF6FF', color2: '#F5F3FF', gradientAngle: 135 },
      };
    }

    // business-showcase
    cells.push(
      makeBaseCell(hero ? hero.id : null, 0.03, 0.06, rest.length > 0 ? 0.46 : 0.94, 0.88, 3, {
        cellShape: 'squircle',
        borderThickness: 5,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 24 },
      })
    );
    if (rest.length > 0) {
      const cols = Math.max(1, Math.min(3, Math.ceil(Math.sqrt(rest.length))));
      const rows = Math.ceil(rest.length / cols);
      const cw = 0.45 / cols;
      const ch = 0.88 / rows;
      rest.forEach((p, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        cells.push(
          makeBaseCell(p ? p.id : null, 0.52 + c * cw, 0.06 + r * ch, cw, ch, idx + 1, {
            cellShape: 'rounded',
            cornerRadius: 12,
            borderThickness: 3,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: 14 },
          })
        );
      });
    }
    return {
      cells,
      columns: 3,
      rows: 2,
      suggestedGap: 10,
      suggestedPadding: 24,
      suggestedBackground: { type: 'solid', color1: '#F8FAFC' },
    };
  }

  if (style === 'editorial-cover') {
    const hero = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);
    if (rest.length === 0) {
      cells.push(makeBaseCell(hero ? hero.id : null, 0.1, 0.1, 0.8, 0.8, 1, { cellShape: 'squircle' }));
      return { cells, columns: 1, rows: 1 };
    }
    // Top / left band or border tiles around large center
    const cols = Math.max(2, Math.min(8, Math.ceil(rest.length / 2)));
    const cw = 1 / cols;
    const bandH = 0.22;
    const topCount = Math.ceil(rest.length / 2);
    rest.slice(0, topCount).forEach((p, i) => {
      cells.push(makeBaseCell(p ? p.id : null, (i % cols) * cw, 0, cw, bandH, i + 1, { cornerRadius: 6 }));
    });
    const botItems = rest.slice(topCount);
    const botCols = Math.max(1, botItems.length);
    botItems.forEach((p, i) => {
      cells.push(
        makeBaseCell(p ? p.id : null, i * (1 / botCols), 1 - bandH, 1 / botCols, bandH, topCount + i + 1, {
          cornerRadius: 6,
        })
      );
    });
    cells.push(
      makeBaseCell(hero ? hero.id : null, 0.08, bandH + 0.02, 0.84, 1 - bandH * 2 - 0.04, rest.length + 10, {
        cellShape: 'rounded',
        cornerRadius: 12,
        borderThickness: 6,
        borderColor: '#FFFFFF',
        effects: { ...DEFAULT_EFFECTS, shadow: 26 },
      })
    );
    return {
      cells,
      columns: cols,
      rows: 3,
      suggestedGap: 10,
      suggestedPadding: 26,
      suggestedBackground: { type: 'solid', color1: '#FAF7F2' },
    };
  }

  if (style === 'scrapbook') {
    const cols = Math.max(1, Math.round(Math.sqrt(count * canvasRatio)));
    const rows = Math.max(1, Math.ceil(count / cols));
    const baseW = 1 / cols;
    const baseH = 1 / rows;
    const shapes = ['rounded', 'squircle', 'arch', 'circle', 'oval'] as const;
    orderedPhotos.forEach((p, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const w = Math.min(0.9, baseW * (0.86 + rng() * 0.16));
      const h = Math.min(0.9, baseH * (0.86 + rng() * 0.16));
      const x = Math.max(0.01, Math.min(1 - w - 0.01, c * baseW + (baseW - w) / 2 + (rng() - 0.5) * baseW * 0.14));
      const y = Math.max(0.01, Math.min(1 - h - 0.01, r * baseH + (baseH - h) / 2 + (rng() - 0.5) * baseH * 0.14));
      cells.push(
        makeBaseCell(p ? p.id : null, x, y, w, h, idx + 1, {
          rotation: Math.round((rng() - 0.5) * 14),
          cellShape: shapes[idx % shapes.length],
          frameStyle: idx % 3 === 0 ? 'polaroid' : 'white',
          borderThickness: 3,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: 28 },
        })
      );
    });
    return {
      cells,
      columns: cols,
      rows,
      suggestedGap: 6,
      suggestedPadding: 32,
      suggestedBackground: { type: 'texture', textureType: 'paper', color1: '#F5EFE6' },
    };
  }

  if (style === 'equal-grid' || style === 'portfolio') {
    const isPortfolio = style === 'portfolio';
    const cw = 1 / outCols;
    const ch = 1 / outRows;
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / outCols);
      const c = i % outCols;
      const itemsInRow = r === outRows - 1 ? count - r * outCols : outCols;
      const rowOffset = itemsInRow < outCols ? ((outCols - itemsInRow) * cw) / 2 : 0;
      const photo = orderedPhotos[i] ?? null;
      cells.push(
        makeBaseCell(photo ? photo.id : null, rowOffset + c * cw, r * ch, cw, ch, i + 1, {
          cellShape: isPortfolio ? 'rectangle' : 'rounded',
          cornerStyle: isPortfolio ? 'square' : 'rounded',
          cornerRadius: isPortfolio ? 0 : 8,
          frameStyle: isPortfolio ? 'white' : 'none',
          borderThickness: isPortfolio ? 6 : 0,
          borderColor: '#FFFFFF',
        })
      );
    }
    return {
      cells,
      columns: outCols,
      rows: outRows,
      suggestedGap: isPortfolio ? 24 : 12,
      suggestedPadding: isPortfolio ? 48 : 24,
      suggestedBackground: isPortfolio ? { type: 'solid', color1: '#F4F4F5' } : undefined,
    };
  }

  if (style === 'smart-grid' || style === 'family' || style === 'travel') {
    const targetRows = Math.max(1, Math.round(Math.sqrt(count / canvasRatio)));
    const rowsBuckets: (PhotoAsset | null)[][] = Array.from({ length: targetRows }, () => []);
    orderedPhotos.forEach((p, idx) => {
      rowsBuckets[idx % targetRows].push(p);
    });

    const rowHeights = rowsBuckets.map((bucket) => {
      const avgRatio =
        bucket.reduce((acc, p) => acc + (p ? p.width / Math.max(1, p.height) : 1.2), 0) /
        Math.max(1, bucket.length);
      return Math.max(0.65, Math.min(1.6, bucket.length / avgRatio));
    });
    const totalRowWeight = rowHeights.reduce((a, b) => a + b, 0);

    let curY = 0;
    let z = 1;
    rowsBuckets.forEach((bucket, rIdx) => {
      const rh = rowHeights[rIdx] / totalRowWeight;
      const colWidths = bucket.map((p) => {
        const r = p ? p.width / Math.max(1, p.height) : 1;
        return Math.max(0.55, Math.min(2.2, r));
      });
      const sumW = colWidths.reduce((a, b) => a + b, 0);
      let curX = 0;
      bucket.forEach((p, cIdx) => {
        const cw = colWidths[cIdx] / sumW;
        cells.push(
          makeBaseCell(p ? p.id : null, curX, curY, cw, rh, z++, {
            cornerRadius: style === 'family' ? 12 : 8,
            borderThickness: style === 'family' ? 4 : 0,
            borderColor: '#FFFFFF',
            effects: {
              ...DEFAULT_EFFECTS,
              shadow: style === 'family' ? 18 : 0,
            },
          })
        );
        curX += cw;
      });
      curY += rh;
    });

    return {
      cells,
      columns: Math.ceil(count / targetRows),
      rows: targetRows,
      suggestedGap: style === 'travel' ? 10 : 14,
      suggestedPadding: style === 'family' ? 36 : 24,
    };
  }

  if (style === 'masonry' || style === 'pinterest') {
    const isPinterest = style === 'pinterest';
    const cols = Math.max(2, Math.min(10, Math.round(Math.sqrt(count * canvasRatio * 1.1))));
    const colHeights = new Array(cols).fill(0);
    const colAssignments: { photo: PhotoAsset | null; col: number; weight: number }[] = [];

    orderedPhotos.forEach((p) => {
      let minCol = 0;
      for (let c = 1; c < cols; c++) {
        if (colHeights[c] < colHeights[minCol]) minCol = c;
      }
      const ratio = p ? p.width / Math.max(1, p.height) : 0.8 + rng() * 0.7;
      const invRatio = Math.max(0.55, Math.min(1.85, 1 / ratio));
      const jitter = isPinterest ? 0.85 + rng() * 0.35 : 1;
      const weight = invRatio * jitter;
      colAssignments.push({ photo: p, col: minCol, weight });
      colHeights[minCol] += weight;
    });

    const maxH = Math.max(...colHeights, 1);
    const colRunningY = new Array(cols).fill(0);
    const cw = 1 / cols;

    colAssignments.forEach((item, idx) => {
      const normH = item.weight / maxH;
      const y = colRunningY[item.col];
      const totalColH = colHeights[item.col] / maxH;
      const scaleFix = totalColH > 0 ? 1 / totalColH : 1;
      const adjustedH = isPinterest ? normH : normH * scaleFix;
      const adjustedY = isPinterest ? y : y * scaleFix;

      cells.push(
        makeBaseCell(item.photo ? item.photo.id : null, item.col * cw, adjustedY, cw, adjustedH, idx + 1, {
          cornerRadius: isPinterest ? 14 : 6,
          effects: {
            ...DEFAULT_EFFECTS,
            shadow: isPinterest ? 22 : 0,
          },
        })
      );
      colRunningY[item.col] += normH;
    });

    return {
      cells,
      columns: cols,
      rows: Math.ceil(count / cols),
      suggestedGap: isPinterest ? 16 : 10,
      suggestedPadding: isPinterest ? 28 : 20,
    };
  }

  if (style === 'magazine' || style === 'wedding' || style === 'birthday') {
    const isWedding = style === 'wedding';
    const isBirthday = style === 'birthday';
    const heroPhoto = orderedPhotos[0] ?? null;
    const rest = orderedPhotos.slice(1);

    if (rest.length === 0) {
      cells.push(
        makeBaseCell(heroPhoto ? heroPhoto.id : null, 0, 0, 1, 1, 1, {
          cornerRadius: isWedding ? 16 : 8,
          borderThickness: isWedding ? 8 : 0,
          borderColor: '#FFFFFF',
        })
      );
      return { cells, columns: 1, rows: 1 };
    }

    const landscapeCanvas = canvasRatio >= 0.95;
    if (landscapeCanvas) {
      const heroW = rest.length > 16 ? 0.42 : 0.54;
      cells.push(
        makeBaseCell(heroPhoto ? heroPhoto.id : null, 0, 0, heroW, 1, 1, {
          cornerRadius: isWedding ? 18 : 8,
          borderThickness: isWedding ? 6 : 0,
          borderColor: '#FFFFFF',
          effects: { ...DEFAULT_EFFECTS, shadow: isWedding || isBirthday ? 24 : 0 },
        })
      );
      const subCols = Math.max(1, Math.round(Math.sqrt(rest.length * ((1 - heroW) * canvasRatio))));
      const subRows = Math.max(1, Math.ceil(rest.length / subCols));
      const cw = (1 - heroW) / subCols;
      const ch = 1 / subRows;
      rest.forEach((p, idx) => {
        const r = Math.floor(idx / subCols);
        const c = idx % subCols;
        cells.push(
          makeBaseCell(p ? p.id : null, heroW + c * cw, r * ch, cw, ch, idx + 2, {
            cornerRadius: isWedding ? 14 : isBirthday ? 16 : 6,
            borderThickness: isWedding ? 5 : 0,
            borderColor: '#FFFFFF',
            effects: { ...DEFAULT_EFFECTS, shadow: isWedding || isBirthday ? 16 : 0 },
          })
        );
      });
      return {
        cells,
        columns: subCols + 1,
        rows: subRows,
        suggestedGap: isWedding ? 18 : 12,
        suggestedPadding: isWedding ? 36 : 24,
        suggestedBackground: isWedding
          ? { type: 'solid', color1: '#FAF7F5' }
          : isBirthday
          ? { type: 'gradient2', color1: '#FFFBEB', color2: '#FCE7F3', gradientAngle: 135 }
          : undefined,
      };
    } else {
      const heroH = rest.length > 16 ? 0.38 : 0.48;
      cells.push(
        makeBaseCell(heroPhoto ? heroPhoto.id : null, 0, 0, 1, heroH, 1, {
          cornerRadius: isWedding ? 18 : 8,
          borderThickness: isWedding ? 6 : 0,
          borderColor: '#FFFFFF',
        })
      );
      const subCols = Math.max(1, Math.round(Math.sqrt(rest.length * (canvasRatio / (1 - heroH)))));
      const subRows = Math.max(1, Math.ceil(rest.length / subCols));
      const cw = 1 / subCols;
      const ch = (1 - heroH) / subRows;
      rest.forEach((p, idx) => {
        const r = Math.floor(idx / subCols);
        const c = idx % subCols;
        cells.push(
          makeBaseCell(p ? p.id : null, c * cw, heroH + r * ch, cw, ch, idx + 2, {
            cornerRadius: isWedding ? 14 : 8,
            borderThickness: isWedding ? 5 : 0,
            borderColor: '#FFFFFF',
          })
        );
      });
      return {
        cells,
        columns: subCols,
        rows: subRows + 1,
        suggestedGap: isWedding ? 18 : 12,
        suggestedPadding: isWedding ? 36 : 24,
      };
    }
  }

  if (style === 'filmstrip') {
    const strips = Math.max(1, Math.min(10, Math.round(Math.sqrt(count / 2.2))));
    const perStrip = Math.ceil(count / strips);
    const sh = 1 / strips;
    const cw = 1 / perStrip;
    orderedPhotos.forEach((p, idx) => {
      const r = Math.floor(idx / perStrip);
      const c = idx % perStrip;
      cells.push(
        makeBaseCell(p ? p.id : null, c * cw, r * sh, cw, sh, idx + 1, {
          cellShape: 'rectangle',
          cornerStyle: 'square',
          cornerRadius: 0,
          frameStyle: 'film',
          borderThickness: 4,
          borderColor: '#111827',
          effects: { ...DEFAULT_EFFECTS, film: 35, contrast: 108 },
        })
      );
    });
    return {
      cells,
      columns: perStrip,
      rows: strips,
      suggestedGap: 8,
      suggestedPadding: 28,
      suggestedBackground: { type: 'solid', color1: '#0F172A' },
    };
  }

  if (style === 'polaroid' || style === 'random-artistic' || style === 'overlapping') {
    const isPolaroid = style === 'polaroid';
    const isOverlapping = style === 'overlapping';
    const cols = Math.max(1, Math.round(Math.sqrt(count * canvasRatio)));
    const rows = Math.max(1, Math.ceil(count / cols));
    const baseW = 1 / cols;
    const baseH = 1 / rows;

    orderedPhotos.forEach((p, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const jitterX = (rng() - 0.5) * baseW * (isOverlapping ? 0.34 : 0.16);
      const jitterY = (rng() - 0.5) * baseH * (isOverlapping ? 0.34 : 0.16);
      const scale = isOverlapping ? 1.08 + rng() * 0.18 : 0.88 + rng() * 0.14;
      const w = Math.min(0.92, baseW * scale);
      const h = Math.min(0.92, baseH * scale);
      const x = Math.max(0.01, Math.min(1 - w - 0.01, c * baseW + (baseW - w) / 2 + jitterX));
      const y = Math.max(0.01, Math.min(1 - h - 0.01, r * baseH + (baseH - h) / 2 + jitterY));
      const rot = (rng() - 0.5) * (isPolaroid ? 14 : isOverlapping ? 16 : 9);

      cells.push(
        makeBaseCell(p ? p.id : null, x, y, w, h, idx + 1, {
          rotation: Math.round(rot * 10) / 10,
          cellShape: isPolaroid ? 'rectangle' : 'rounded',
          cornerStyle: isPolaroid ? 'square' : 'rounded',
          cornerRadius: isPolaroid ? 2 : 10,
          frameStyle: isPolaroid ? 'polaroid' : isOverlapping ? 'white' : 'none',
          borderThickness: isPolaroid ? 0 : isOverlapping ? 5 : 0,
          borderColor: '#FFFFFF',
          caption: isPolaroid && p ? p.name.replace(/\.[^.]+$/, '').slice(0, 22) : '',
          effects: {
            ...DEFAULT_EFFECTS,
            shadow: isPolaroid || isOverlapping ? 38 : 22,
          },
        })
      );
    });

    return {
      cells,
      columns: cols,
      rows,
      suggestedGap: isPolaroid || isOverlapping ? 4 : 10,
      suggestedPadding: 32,
      suggestedBackground: isPolaroid
        ? { type: 'texture', textureType: 'linen', color1: '#F1F5F9' }
        : undefined,
    };
  }

  const cw = 1 / outCols;
  const ch = 1 / outRows;
  orderedPhotos.forEach((p, idx) => {
    const r = Math.floor(idx / outCols);
    const c = idx % outCols;
    cells.push(makeBaseCell(p ? p.id : null, c * cw, r * ch, cw, ch, idx + 1));
  });

  if (lockedMap.size > 0) {
    lockedMap.forEach((lockedCell, idx) => {
      if (cells[idx]) {
        cells[idx] = { ...lockedCell };
      }
    });
  }

  return { cells, columns: outCols, rows: outRows };
}

export function createInitialPage(name = 'Page 1'): CollagePage {
  return {
    id: uid('page'),
    name,
    canvas: {
      width: 1080,
      height: 1080,
      unit: 'px',
      dpi: 300,
      pixelWidth: 1080,
      pixelHeight: 1080,
      presetId: 'ig-post',
    },
    layoutStyle: 'smart-grid',
    columns: 2,
    rows: 2,
    seed: 1,
    gap: 14,
    padding: 28,
    background: {
      type: 'solid',
      color1: '#FFFFFF',
      color2: '#E2E8F0',
      color3: '#CBD5E1',
      gradientAngle: 135,
      patternType: 'dots',
      textureType: 'paper',
      imageBlur: 0,
    },
    cells: generateCollageLayout([], 'smart-grid', 1080, 1080, 1).cells,
    texts: [],
    stickers: [],
  };
}

export function createInitialDesignPage(): CollagePage {
  return {
    id: uid('design'),
    name: 'Scratch Design',
    canvas: {
      width: 1080,
      height: 1080,
      unit: 'px',
      dpi: 150,
      pixelWidth: 1080,
      pixelHeight: 1080,
      presetId: 'ig-post',
    },
    layoutStyle: 'custom-manual',
    columns: 4,
    rows: 4,
    seed: 101,
    gap: 0,
    padding: 0,
    background: {
      type: 'solid',
      color1: '#FFFFFF',
      color2: '#EFF6FF',
      color3: '#DBEAFE',
      gradientAngle: 135,
      patternType: 'dots',
      textureType: 'linen',
      imageBlur: 0,
    },
    cells: [],
    texts: [
      {
        id: uid('txt'),
        name: 'Title',
        text: 'Design From Scratch',
        x: 0.5,
        y: 0.44,
        fontFamily: 'var(--font-display), Outfit, sans-serif',
        fontSize: 64,
        color: '#0F172A',
        strokeColor: '#FFFFFF',
        strokeWidth: 0,
        shadowBlur: 0,
        shadowColor: 'rgba(0,0,0,0.2)',
        bold: true,
        italic: false,
        align: 'center',
        letterSpacing: 0,
        lineHeight: 1.15,
        bgColor: '#FFFFFF',
        bgOpacity: 0,
        bgPadding: 14,
        rotation: 0,
        opacity: 100,
      },
      {
        id: uid('txt'),
        name: 'Subtitle',
        text: 'Draw, type नेपाली / English, drop shapes & 130+ assets',
        x: 0.5,
        y: 0.56,
        fontFamily: 'var(--font-nepali), "Plus Jakarta Sans", sans-serif',
        fontSize: 28,
        color: '#475569',
        strokeColor: '#FFFFFF',
        strokeWidth: 0,
        shadowBlur: 0,
        shadowColor: 'rgba(0,0,0,0.15)',
        bold: false,
        italic: false,
        align: 'center',
        letterSpacing: 0,
        lineHeight: 1.25,
        bgColor: '#F1F5F9',
        bgOpacity: 85,
        bgPadding: 14,
        bgRadius: 999,
        rotation: 0,
        opacity: 100,
      },
    ],
    stickers: [
      {
        id: uid('stk'),
        shape: 'circle',
        x: 0.16,
        y: 0.2,
        size: 0.16,
        color: '#DBEAFE',
        fillGradient2: '#93C5FD',
        strokeColor: '#FFFFFF',
        strokeWidth: 0,
        shadowBlur: 0,
        opacity: 75,
        rotation: 0,
        visible: true,
      },
      {
        id: uid('stk'),
        shape: 'star',
        x: 0.85,
        y: 0.8,
        size: 0.14,
        color: '#FDE68A',
        fillGradient2: '#F59E0B',
        strokeColor: '#FFFFFF',
        strokeWidth: 0,
        shadowBlur: 8,
        opacity: 90,
        rotation: 12,
        visible: true,
      },
    ],
    drawStrokes: [],
    printPrep: {
      bleedMm: 3,
      safeMarginMm: 6,
      showBleed: false,
      showCropMarks: false,
      showSafeMargin: false,
      cmykSoftProof: false,
      showRulers: true,
      showGrid: false,
    },
  };
}

export function createBlankDesignPage(
  name = 'Blank Canvas',
  width = 1080,
  height = 1080,
  unit: CollagePage['canvas']['unit'] = 'px',
  dpi: CollagePage['canvas']['dpi'] = 150,
  presetId = 'custom'
): CollagePage {
  const pxScale =
    unit === 'px'
      ? 1
      : unit === 'in'
      ? dpi
      : unit === 'ft'
      ? dpi * 12
      : unit === 'cm'
      ? dpi / 2.54
      : dpi / 25.4;
  return {
    id: uid('design'),
    name,
    canvas: {
      width,
      height,
      unit,
      dpi,
      pixelWidth: Math.max(100, Math.round(width * pxScale)),
      pixelHeight: Math.max(100, Math.round(height * pxScale)),
      presetId,
    },
    layoutStyle: 'custom-manual',
    columns: 1,
    rows: 1,
    seed: Math.floor(Math.random() * 9000) + 100,
    gap: 0,
    padding: 0,
    background: {
      type: 'solid',
      color1: '#FFFFFF',
      color2: '#EFF6FF',
      color3: '#DBEAFE',
      gradientAngle: 135,
      patternType: 'dots',
      textureType: 'linen',
      imageBlur: 0,
    },
    cells: [],
    texts: [],
    stickers: [],
    drawStrokes: [],
    printPrep: {
      bleedMm: 3,
      safeMarginMm: 6,
      showBleed: false,
      showCropMarks: false,
      showSafeMargin: false,
      cmykSoftProof: false,
      showRulers: true,
      showGrid: false,
    },
  };
}

