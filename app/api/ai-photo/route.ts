import { NextRequest, NextResponse } from 'next/server';
import { ThinkingLevel, Type } from '@google/genai';
import {
  generateTextWithFallback,
  getGeminiClient,
  mapGeminiError,
  missingKeyError,
  normalizeSvgMarkup,
  safeParseModelJson,
  withRetry,
} from '@/lib/gemini-server';

export const maxDuration = 60;

interface AiPhotoRequest {
  action:
    | 'remove-bg'
    | 'enhance'
    | 'face-restore'
    | 'object-replace'
    | 'prompt-edit'
    | 'prompt-artwork';
  imageBase64?: string;
  mimeType?: string;
  prompt?: string;
}

const SUPPORTED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export async function POST(req: NextRequest) {
  try {
    let body: AiPhotoRequest;
    try {
      body = (await req.json()) as AiPhotoRequest;
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.', code: 'BAD_REQUEST', retryable: false },
        { status: 400 }
      );
    }

    if (!body?.action) {
      return NextResponse.json(
        { error: 'Missing required action.', code: 'BAD_REQUEST', retryable: false },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    if (!ai) {
      const err = missingKeyError();
      return NextResponse.json(err, { status: err.status });
    }

    if (body.action === 'prompt-artwork') {
      const prompt = (body.prompt || '').trim();
      if (!prompt) {
        return NextResponse.json(
          { error: 'Please enter a creative prompt.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Create a clean, artistic, layered SVG composition (xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000") illustrating this prompt: "${prompt}". Use rich <defs> linearGradient/radialGradient backgrounds, stylized layered shapes/silhouettes, and clean vector geometry. Return ONLY raw valid JSON with title and svg markup (starting with <svg and ending with </svg>, no scripts or external URLs).`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                svg: { type: Type.STRING },
              },
              required: ['title', 'svg'],
            },
          },
        });
        const data = safeParseModelJson<{ title?: string; svg?: string }>(response.text);
        const svg = normalizeSvgMarkup(data.svg || '');
        if (!svg) {
          throw new Error('AI returned malformed SVG markup.');
        }
        return {
          title: (data.title || 'AI Artwork').trim(),
          svg,
        };
      });

      return NextResponse.json(parsed);
    }

    if (!body.imageBase64) {
      return NextResponse.json(
        { error: 'Missing required image payload.', code: 'BAD_REQUEST', retryable: false },
        { status: 400 }
      );
    }

    const base64Clean = body.imageBase64.includes(',')
      ? body.imageBase64.split(',')[1]
      : body.imageBase64;
    if (!base64Clean || base64Clean.length < 32) {
      return NextResponse.json(
        { error: 'Image data is empty or corrupted.', code: 'BAD_REQUEST', retryable: false },
        { status: 400 }
      );
    }

    const mimeRaw = (body.mimeType || 'image/jpeg').toLowerCase();
    const mimeType = SUPPORTED_IMAGE_MIMES.has(mimeRaw) ? mimeRaw : 'image/jpeg';

    const imagePart = {
      inlineData: {
        mimeType,
        data: base64Clean,
      },
    };

    if (body.action === 'remove-bg') {
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              imagePart,
              {
                text: 'Trace a tight, accurate clockwise polygon contour around the primary foreground subject(s) in normalized coordinates (0.0 to 1.0 for x and y, where 0,0 is top-left and 1,1 is bottom-right). Include 24 to 48 well-spaced contour points hugging the subject silhouette so the background can be cleanly removed. Also indicate recommended edge feathering in pixels (1-6) and a short subject label.',
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                subjectLabel: { type: Type.STRING },
                featherPx: { type: Type.NUMBER },
                contour: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                    },
                    required: ['x', 'y'],
                  },
                },
              },
              required: ['subjectLabel', 'featherPx', 'contour'],
            },
          },
        });
        return safeParseModelJson<{
          subjectLabel: string;
          featherPx: number;
          contour: { x: number; y: number }[];
        }>(response.text);
      });

      return NextResponse.json(parsed);
    }

    if (body.action === 'enhance') {
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              imagePart,
              {
                text: 'Analyze this photograph for exposure, contrast, dynamic range, color balance, noise, and sharpness. Return calibrated photo enhancement adjustments to make it look crisp, natural, and print-ready without over-processing.',
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                autoTone: { type: Type.BOOLEAN },
                brightness: { type: Type.NUMBER, description: '80 to 125, 100 is neutral' },
                contrast: { type: Type.NUMBER, description: '85 to 130, 100 is neutral' },
                saturation: { type: Type.NUMBER, description: '85 to 135, 100 is neutral' },
                vibrance: { type: Type.NUMBER, description: '-20 to 50, 0 is neutral' },
                highlights: { type: Type.NUMBER, description: '-40 to 30, 0 is neutral' },
                shadows: { type: Type.NUMBER, description: '-20 to 45, 0 is neutral' },
                clarity: { type: Type.NUMBER, description: '0 to 45' },
                warmth: { type: Type.NUMBER, description: '-25 to 25, 0 is neutral' },
                sharpness: { type: Type.NUMBER, description: '0 to 40' },
                denoise: { type: Type.NUMBER, description: '0 to 35' },
                vignette: { type: Type.NUMBER, description: '0 to 25' },
              },
              required: [
                'summary',
                'autoTone',
                'brightness',
                'contrast',
                'saturation',
                'vibrance',
                'highlights',
                'shadows',
                'clarity',
                'warmth',
                'sharpness',
                'denoise',
                'vignette',
              ],
            },
          },
        });
        return safeParseModelJson<Record<string, unknown>>(response.text);
      });

      return NextResponse.json(parsed);
    }

    if (body.action === 'prompt-edit') {
      const prompt = (body.prompt || '').trim();
      if (!prompt) {
        return NextResponse.json(
          { error: 'Please enter an editing instruction.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              imagePart,
              {
                text: `You are an expert photo retoucher and colorist. Interpret the user's editing prompt: "${prompt}".
Return a calibrated editing plan in JSON:
- If the prompt asks to remove background / isolate subject / make transparent, set removeBackground=true and trace a tight 24-48 point polygon contour around the foreground subject in 0..1 normalized coordinates. Otherwise set removeBackground=false and contour=[].
- Set exact color grading, tone, sepia, grayscale, clarity, sharpness, denoise, vignette, and optional subtle atmospheric tint wash (tintHex + tintOpacity 0-35) to accurately achieve the requested look.`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                removeBackground: { type: Type.BOOLEAN },
                featherPx: { type: Type.NUMBER },
                contour: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                    },
                    required: ['x', 'y'],
                  },
                },
                autoTone: { type: Type.BOOLEAN },
                brightness: { type: Type.NUMBER, description: '60 to 140, 100 neutral' },
                contrast: { type: Type.NUMBER, description: '60 to 145, 100 neutral' },
                saturation: { type: Type.NUMBER, description: '0 to 180, 100 neutral' },
                vibrance: { type: Type.NUMBER, description: '-40 to 80, 0 neutral' },
                highlights: { type: Type.NUMBER, description: '-45 to 45, 0 neutral' },
                shadows: { type: Type.NUMBER, description: '-40 to 50, 0 neutral' },
                clarity: { type: Type.NUMBER, description: '0 to 75' },
                warmth: { type: Type.NUMBER, description: '-45 to 45, 0 neutral' },
                sharpness: { type: Type.NUMBER, description: '0 to 70' },
                denoise: { type: Type.NUMBER, description: '0 to 50' },
                vignette: { type: Type.NUMBER, description: '0 to 65' },
                sepia: { type: Type.NUMBER, description: '0 to 100' },
                grayscale: { type: Type.NUMBER, description: '0 to 100' },
                tintHex: { type: Type.STRING, description: 'Optional HEX color for mood tint wash' },
                tintOpacity: { type: Type.NUMBER, description: '0 to 35, 0 means no tint' },
              },
              required: [
                'summary',
                'removeBackground',
                'featherPx',
                'contour',
                'autoTone',
                'brightness',
                'contrast',
                'saturation',
                'vibrance',
                'highlights',
                'shadows',
                'clarity',
                'warmth',
                'sharpness',
                'denoise',
                'vignette',
                'sepia',
                'grayscale',
                'tintHex',
                'tintOpacity',
              ],
            },
          },
        });
        return safeParseModelJson<Record<string, unknown>>(response.text);
      });

      return NextResponse.json(parsed);
    }

    if (body.action === 'face-restore') {
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              imagePart,
              {
                text: 'Analyze this portrait or vintage photo for skin preservation, noise/grain reduction, dust/cast restoration, and balanced facial exposure without plastic oversmoothing. Return calibrated adjustment values.',
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                autoTone: { type: Type.BOOLEAN },
                brightness: { type: Type.NUMBER },
                contrast: { type: Type.NUMBER },
                saturation: { type: Type.NUMBER },
                vibrance: { type: Type.NUMBER },
                highlights: { type: Type.NUMBER },
                shadows: { type: Type.NUMBER },
                clarity: { type: Type.NUMBER },
                warmth: { type: Type.NUMBER },
                sharpness: { type: Type.NUMBER },
                denoise: { type: Type.NUMBER },
                skinRetouch: { type: Type.NUMBER, description: '15 to 60 preserves natural pores' },
                photoRestore: { type: Type.NUMBER, description: '10 to 65' },
              },
              required: [
                'summary',
                'autoTone',
                'brightness',
                'contrast',
                'saturation',
                'vibrance',
                'highlights',
                'shadows',
                'clarity',
                'warmth',
                'sharpness',
                'denoise',
                'skinRetouch',
                'photoRestore',
              ],
            },
          },
        });
        return safeParseModelJson<Record<string, unknown>>(response.text);
      });
      return NextResponse.json(parsed);
    }

    if (body.action === 'object-replace') {
      const prompt = (body.prompt || '').trim();
      if (!prompt) {
        return NextResponse.json(
          { error: 'Describe the object or area to remove or replace.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              imagePart,
              {
                text: `Locate the target object(s) described in "${prompt}" in normalized coordinates (0..1 x, y, w, h bounding boxes) so the studio healing brush can cleanly remove or retouch them. If replacement artwork is requested, also summarize what changed.`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                patchBoxes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                      w: { type: Type.NUMBER },
                      h: { type: Type.NUMBER },
                    },
                    required: ['x', 'y', 'w', 'h'],
                  },
                },
              },
              required: ['summary', 'patchBoxes'],
            },
          },
        });
        return safeParseModelJson<Record<string, unknown>>(response.text);
      });
      return NextResponse.json(parsed);
    }

    return NextResponse.json(
      { error: 'Unsupported action.', code: 'BAD_REQUEST', retryable: false },
      { status: 400 }
    );
  } catch (err) {
    const mapped = mapGeminiError(err);
    return NextResponse.json(mapped, { status: mapped.status });
  }
}
