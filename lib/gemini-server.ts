import { GenerateContentParameters, GenerateContentResponse, GoogleGenAI } from '@google/genai';

export const AI_TEXT_MODEL = 'gemini-4-hydrogen';
export const AI_TEXT_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
export const AI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const AI_TTS_FALLBACK_MODEL = 'gemini-3.8-flash-tts';
export const AI_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

export interface StructuredAiError {
  status: number;
  code: string;
  error: string;
  retryable: boolean;
  actionHint: string;
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getTtsGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function missingKeyError(): StructuredAiError {
  return {
    status: 503,
    code: 'MISSING_KEY',
    error: 'Online Gemini AI is not configured on this server (GEMINI_API_KEY is unset).',
    retryable: false,
    actionHint:
      'Add GEMINI_API_KEY to your server environment / Secrets, or switch to Local Browser tools for instant offline editing.',
  };
}

function extractReadableMessage(raw: string): string {
  const trimmed = (raw || '').trim();
  const braceIdx = trimmed.indexOf('{');
  if (braceIdx !== -1) {
    try {
      const parsed = JSON.parse(trimmed.slice(braceIdx)) as {
        error?: { message?: string };
        message?: string;
      };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // Fallback to raw
    }
  }
  return trimmed;
}

export function mapGeminiError(err: unknown): StructuredAiError {
  const raw = err instanceof Error ? err.message : String(err || 'AI request failed');
  const readable = extractReadableMessage(raw);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      error: 'The configured GEMINI_API_KEY appears invalid or revoked.',
      retryable: false,
      actionHint: 'Verify your GEMINI_API_KEY secret and restart the server.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403') || lower.includes('billing')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      error: 'API key does not have permission for this model or quota.',
      retryable: false,
      actionHint: 'Check API permissions on your Gemini project or use Local Browser tools.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('rate limit') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      error: 'AI service rate limit reached. Please wait a few seconds and retry.',
      retryable: true,
      actionHint: 'Click Retry in a moment.',
    };
  }
  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('500') ||
    lower.includes('timeout') ||
    lower.includes('network') ||
    lower.includes('fetch')
  ) {
    return {
      status: 503,
      code: 'SERVICE_BUSY',
      error: readable || 'AI service is temporarily experiencing high demand. Please retry.',
      retryable: true,
      actionHint: 'Click Retry to try again or use Local Browser tools.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found') || lower.includes('not found')) {
    return {
      status: 404,
      code: 'MODEL_UNAVAILABLE',
      error: `Requested AI model is temporarily unavailable: ${readable}`,
      retryable: true,
      actionHint: 'Retry your request or choose a different AI tool.',
    };
  }
  if (lower.includes('json') || lower.includes('parse') || lower.includes('unexpected token')) {
    return {
      status: 502,
      code: 'INVALID_RESPONSE',
      error: 'AI returned an unexpected format. Please retry.',
      retryable: true,
      actionHint: 'Click Retry to re-generate the response cleanly.',
    };
  }

  return {
    status: 500,
    code: 'AI_ERROR',
    error: readable || 'Online AI request failed.',
    retryable: true,
    actionHint: 'Check inputs and click Retry.',
  };
}

export async function generateTextWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>
): Promise<GenerateContentResponse> {
  try {
    return await withRetry(
      () =>
        ai.models.generateContent({
          ...params,
          model: AI_TEXT_MODEL,
        }),
      1
    );
  } catch (primaryErr) {
    const mapped = mapGeminiError(primaryErr);
    if (mapped.code === 'SERVICE_BUSY' || mapped.code === 'MODEL_UNAVAILABLE') {
      const fallbackConfig = params.config ? { ...params.config } : undefined;
      if (fallbackConfig && 'thinkingConfig' in fallbackConfig) {
        delete (fallbackConfig as Record<string, unknown>).thinkingConfig;
      }
      return await withRetry(
        () =>
          ai.models.generateContent({
            ...params,
            config: fallbackConfig,
            model: AI_TEXT_FALLBACK_MODEL,
          }),
        1
      );
    }
    throw primaryErr;
  }
}

export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const mapped = mapGeminiError(err);
      if (!mapped.retryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 450 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastError;
}

export function safeParseModelJson<T>(rawText: string | undefined): T {
  const text = (rawText ?? '').trim();
  if (!text) {
    throw new Error('Empty JSON response from AI model.');
  }
  // Strip ```json ... ``` or ``` ... ``` markdown wrappers
  let cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt extracting outermost JSON object or array
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');

    if (firstBrace !== -1 && lastBrace > firstBrace && (firstBracket === -1 || firstBrace < firstBracket)) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(cleaned) as T;
    }
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      cleaned = cleaned.slice(firstBracket, lastBracket + 1);
      return JSON.parse(cleaned) as T;
    }
    throw new Error('Malformed JSON returned by AI model.');
  }
}

export function normalizeSvgMarkup(svgMarkup: string): string {
  const sanitized = (svgMarkup || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/javascript:/gi, '');

  const start = sanitized.indexOf('<svg');
  const end = sanitized.lastIndexOf('</svg>');
  if (start === -1 || end === -1) {
    return '';
  }
  let svg = sanitized.slice(start, end + 6);
  if (!/\bxmlns\s*=/.test(svg)) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

export function ensurePlayableWavBase64(
  base64Data: string,
  mimeType: string
): { base64: string; mimeType: string } {
  const cleanMime = (mimeType || '').toLowerCase();
  if (
    cleanMime.includes('wav') ||
    cleanMime.includes('mp3') ||
    cleanMime.includes('mpeg') ||
    cleanMime.includes('ogg') ||
    base64Data.startsWith('UklGR') // RIFF header in base64
  ) {
    return {
      base64: base64Data,
      mimeType: cleanMime.includes('wav') || base64Data.startsWith('UklGR') ? 'audio/wav' : mimeType,
    };
  }

  // Convert raw 16-bit PCM (e.g. audio/L16;codec=pcm;rate=24000) into WAV container
  const rateMatch = cleanMime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
  const pcmBuffer = Buffer.from(base64Data, 'base64');
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  const wavBuffer = Buffer.concat([header, pcmBuffer]);
  return {
    base64: wavBuffer.toString('base64'),
    mimeType: 'audio/wav',
  };
}
