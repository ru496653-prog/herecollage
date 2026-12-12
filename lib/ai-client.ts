export interface AiClientErrorPayload {
  error: string;
  code: string;
  retryable: boolean;
  actionHint?: string;
}

export class AiRequestError extends Error {
  code: string;
  retryable: boolean;
  actionHint?: string;

  constructor(payload: AiClientErrorPayload) {
    super(payload.error);
    this.name = 'AiRequestError';
    this.code = payload.code;
    this.retryable = payload.retryable;
    this.actionHint = payload.actionHint;
  }
}

export interface AiHealthStatus {
  configured: boolean;
  models: {
    text: string;
    tts: string;
    transcribe: string;
  };
  message: string;
}

export async function postAiJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AiRequestError({
      error: 'You are currently offline. Switched cleanly to built-in local browser engine.',
      code: 'OFFLINE',
      retryable: true,
      actionHint: 'All local editing, filters, fonts, exports & phonetic tools work offline.',
    });
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AiRequestError({
      error: 'Network unavailable. Local studio fallback is active.',
      code: 'OFFLINE',
      retryable: true,
      actionHint: 'Use local browser AI/pixel tools or retry once online.',
    });
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = (await res.json()) as T & Partial<AiClientErrorPayload>;
    if (!res.ok) {
      throw new AiRequestError({
        error: data.error || `AI request failed (${res.status})`,
        code: data.code || 'AI_ERROR',
        retryable: data.retryable ?? res.status >= 500,
        actionHint: data.actionHint,
      });
    }
    return data as T;
  }

  const text = await res.text().catch(() => '');
  throw new AiRequestError({
    error: text.slice(0, 180) || `Server returned status ${res.status}`,
    code: 'SERVER_ERROR',
    retryable: res.status >= 500,
    actionHint: 'Retry in a moment or switch to Local Browser tools.',
  });
}

export async function fetchAiHealth(): Promise<AiHealthStatus> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      configured: false,
      models: { text: 'offline-local-engine', tts: 'web-speech-offline', transcribe: 'offline-captions' },
      message: 'Offline mode active — local creative engines running.',
    };
  }
  try {
    const res = await fetch('/api/ai', { method: 'GET', cache: 'no-store' });
    if (!res.ok) {
      return {
        configured: false,
        models: { text: 'gemini-4-hydrogen', tts: 'gemini-3.8-flash-lite-tts', transcribe: 'gemini-3.5-transcribe' },
        message: 'AI status check unavailable.',
      };
    }
    return (await res.json()) as AiHealthStatus;
  } catch {
    return {
      configured: false,
      models: { text: 'offline-local-engine', tts: 'web-speech-offline', transcribe: 'offline-captions' },
      message: 'Offline mode active — local creative engines running.',
    };
  }
}

export function buildOfflineProceduralSvg(prompt: string): { svg: string; title: string } {
  const safeTitle = (prompt || 'Studio Vector').trim().slice(0, 32);
  const lower = prompt.toLowerCase();
  const isWarm = /gold|sun|wed|love|heart|diwali|tihar|rose|pink|festival/.test(lower);
  const isNature = /leaf|tree|mountain|nepal|himal|green|forest/.test(lower);
  const c1 = isWarm ? '#F59E0B' : isNature ? '#059669' : '#2563EB';
  const c2 = isWarm ? '#E11D48' : isNature ? '#34D399' : '#7C3AED';
  const badgeTxt = safeTitle.slice(0, 14).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
    <defs>
      <linearGradient id="offGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect x="40" y="40" width="720" height="720" rx="120" fill="url(#offGrad)"/>
    <circle cx="400" cy="340" r="185" fill="#FFFFFF" fill-opacity="0.18"/>
    <circle cx="400" cy="340" r="120" fill="#FFFFFF" fill-opacity="0.28"/>
    <path d="M400 230 L424 316 L510 340 L424 364 L400 450 L376 364 L290 340 L376 316 Z" fill="#FFFFFF"/>
    <text x="400" y="610" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-weight="800" font-size="44">${badgeTxt || 'STUDIO ART'}</text>
  </svg>`;
  return { svg, title: safeTitle || 'Offline Vector Graphic' };
}

export interface FontPairingSuggestion {
  title: string;
  headingFontId: string;
  bodyFontId: string;
  accentColor: string;
  rationale: string;
}

export function getOfflineFontPairings(lang: 'en' | 'ne' | 'hi' = 'en'): FontPairingSuggestion[] {
  if (lang === 'ne' || lang === 'hi') {
    return [
      {
        title: 'Himalayan Editorial (नेपाली क्लासिक)',
        headingFontId: 'rozha',
        bodyFontId: 'mukta',
        accentColor: '#B45309',
        rationale: 'High-contrast Rozha One headlines balanced with readable Mukta body copy.',
      },
      {
        title: 'Festive Wedding (शुभ विवाह)',
        headingFontId: 'yatra',
        bodyFontId: 'gotu',
        accentColor: '#BE185D',
        rationale: 'Ornate Yatra One title paired with graceful serif Devanagari.',
      },
      {
        title: 'Modern Nepali Poster',
        headingFontId: 'teko',
        bodyFontId: 'hind',
        accentColor: '#2563EB',
        rationale: 'Tall condensed Teko impact titles with crisp Hind Devanagari.',
      },
    ];
  }
  return [
    {
      title: 'Luxury Gallery Magazine',
      headingFontId: 'playfair',
      bodyFontId: 'jakarta',
      accentColor: '#1E293B',
      rationale: 'Classic high-fashion serif titles anchored by clean geometric body sans.',
    },
    {
      title: 'Bold Campaign Poster',
      headingFontId: 'bebas',
      bodyFontId: 'poppins',
      accentColor: '#2563EB',
      rationale: 'Condensed tall poster typography for strong punchy visual hierarchy.',
    },
    {
      title: 'Romantic Invitation Script',
      headingFontId: 'great-vibes',
      bodyFontId: 'cormorant',
      accentColor: '#B45309',
      rationale: 'Calligraphic flourishes paired with refined engraved Roman serif.',
    },
  ];
}

export function getOfflineSmartLayout(elementCount: number, canvasRatio = 1) {
  const n = Math.max(1, Math.min(8, elementCount));
  const frames: { x: number; y: number; w: number; h: number }[] = [];
  if (n === 1) {
    frames.push({ x: 0.1, y: 0.16, w: 0.8, h: 0.68 });
  } else if (n === 2) {
    frames.push(
      canvasRatio >= 1
        ? { x: 0.06, y: 0.18, w: 0.42, h: 0.66 }
        : { x: 0.08, y: 0.14, w: 0.84, h: 0.34 }
    );
    frames.push(
      canvasRatio >= 1
        ? { x: 0.52, y: 0.18, w: 0.42, h: 0.66 }
        : { x: 0.08, y: 0.52, w: 0.84, h: 0.34 }
    );
  } else if (n === 3) {
    frames.push({ x: 0.06, y: 0.16, w: 0.52, h: 0.7 });
    frames.push({ x: 0.61, y: 0.16, w: 0.33, h: 0.33 });
    frames.push({ x: 0.61, y: 0.53, w: 0.33, h: 0.33 });
  } else {
    const cols = n <= 4 ? 2 : 3;
    const rows = Math.ceil(n / cols);
    const cellW = (0.86 - (cols - 1) * 0.03) / cols;
    const cellH = (0.72 - (rows - 1) * 0.03) / rows;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      frames.push({
        x: 0.07 + c * (cellW + 0.03),
        y: 0.18 + r * (cellH + 0.03),
        w: cellW,
        h: cellH,
      });
    }
  }
  return {
    layoutName: 'Golden Focal Grid',
    rationale: 'Balanced asymmetrical rhythm leaving clean breathing room for typography.',
    frames,
    headlinePos: { x: 0.5, y: 0.09 },
  };
}

export function getOfflineDesignRecommendations(elementCount: number) {
  return {
    headlineTip:
      elementCount === 0
        ? 'Start with a high-contrast background and place your primary headline in the top golden third.'
        : 'Keep text contrast above 4.5:1 and align photos to invisible grid rails for magazine polish.',
    paletteHex: ['#0F172A', '#2563EB', '#F59E0B'],
    recommendations: [
      'Ensure important text stays at least 6mm inside Print Safe Margins.',
      'Pair one bold display title font with a clean neutral sans-serif subtitle.',
      'Use subtle outer glow or drop shadow on foreground PNG cutouts for depth.',
      'Lock background artwork layers so dragging foreground text never nudges frames.',
    ],
  };
}

