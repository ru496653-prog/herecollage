import { NextRequest, NextResponse } from 'next/server';
import { ThinkingLevel, Type } from '@google/genai';
import {
  AI_TEXT_MODEL,
  AI_TRANSCRIBE_MODEL,
  AI_TTS_FALLBACK_MODEL,
  AI_TTS_MODEL,
  ensurePlayableWavBase64,
  generateTextWithFallback,
  getGeminiClient,
  getTtsGeminiClient,
  isGeminiConfigured,
  mapGeminiError,
  missingKeyError,
  normalizeSvgMarkup,
  safeParseModelJson,
  withRetry,
} from '@/lib/gemini-server';

export const maxDuration = 60;

type AiLang = 'en' | 'ne' | 'hi';

interface AiUnifiedRequest {
  action:
    | 'translate'
    | 'suggest-words'
    | 'grammar-suggest'
    | 'ai-svg-asset'
    | 'ai-font-pair'
    | 'ai-layout-suggest'
    | 'ai-design-recommend'
    | 'ai-voiceover'
    | 'ai-transcribe-subtitles'
    | 'ai-video-storyboard'
    | 'ai-scene-suggest';
  text?: string;
  sourceLang?: AiLang | 'auto';
  targetLang?: AiLang;
  mode?: 'translate' | 'phonetic-ne' | 'fix-nepali-grammar';
  prompt?: string;
  category?: 'illustration' | 'sticker' | 'background' | 'badge';
  voiceName?: string;
  audioBase64?: string;
  mimeType?: string;
  durationSec?: number;
  aspectRatio?: string;
  timelineSummary?: string;
  designSummary?: string;
  elementCount?: number;
  canvasRatio?: number;
}

const LANG_NAMES: Record<AiLang, string> = {
  en: 'English',
  ne: 'Nepali (Devanagari Unicode)',
  hi: 'Hindi (Devanagari Unicode)',
};

export async function GET() {
  const configured = isGeminiConfigured();
  return NextResponse.json({
    configured,
    models: {
      text: AI_TEXT_MODEL,
      tts: AI_TTS_MODEL,
      transcribe: AI_TRANSCRIBE_MODEL,
    },
    message: configured
      ? 'Online Gemini AI services are active.'
      : 'GEMINI_API_KEY is not configured on the server. Local offline creative engines remain active.',
  });
}

export async function POST(req: NextRequest) {
  try {
    let body: AiUnifiedRequest;
    try {
      body = (await req.json()) as AiUnifiedRequest;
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

    // 1. Multilingual Translation, Language Detection & Nepali Grammar/Phonetic Correction
    if (body.action === 'translate') {
      const text = (body.text || '').trim();
      if (!text) {
        return NextResponse.json(
          { error: 'Please enter text to translate or convert.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const targetLang: AiLang = body.targetLang || 'ne';
      const sourceLang = body.sourceLang || 'auto';
      const mode = body.mode || 'translate';

      const instruction =
        mode === 'phonetic-ne'
          ? `Convert the Romanized Nepali / English phonetic text below into accurate, natural Nepali Devanagari Unicode (नेपाली युनिकोड) with zero spelling mistakes, proper halant/matra/conjuncts, and natural grammar. Preserve line breaks.`
          : mode === 'fix-nepali-grammar'
          ? `Proofread and correct the Nepali (or mixed Romanized/Nepali) text below for accurate Nepali Unicode spelling (ह्रस्व/दीर्घ, शिरविन्दु/चन्द्रविन्दु), grammar, verb agreement, and natural sentence structure. Preserve meaning and line breaks.`
          : `Auto-detect the source language (${sourceLang === 'auto' ? 'detect automatically among English, Nepali, Hindi, or Romanized Nepali' : LANG_NAMES[sourceLang]}). Translate naturally and context-accurately into ${LANG_NAMES[targetLang]} without spelling mistakes or awkward literal phrasing. Preserve formatting and line breaks.`;

      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `${instruction}\n\nInput text:\n"""\n${text}\n"""`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedLang: { type: Type.STRING, description: 'en, ne, hi, or romanized-ne' },
                translatedText: { type: Type.STRING },
                notes: { type: Type.STRING, description: 'Brief explanation of grammar or translation refinement' },
              },
              required: ['detectedLang', 'translatedText', 'notes'],
            },
          },
        });
        return safeParseModelJson<{
          detectedLang: string;
          translatedText: string;
          notes: string;
        }>(response.text);
      });

      return NextResponse.json(parsed);
    }

    // 1b. AI Nepali & English Bilingual Word/Phrase Suggestions
    if (body.action === 'suggest-words') {
      const text = (body.text || '').trim() || 'greeting';
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Given this creative design text or partial typing (English, Nepali Unicode, or Romanized Nepali): "${text}"
Provide 6 accurate, culturally natural Nepali Unicode & English bilingual word or short-phrase completions/suggestions suitable for posters, invitations, captions, or titles.
Ensure crisp Nepali spelling (proper ह्रस्व/दीर्घ, हलन्त, चन्द्रविन्दु).`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                suggestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING, description: 'Nepali Unicode or crisp English phrase' },
                      roman: { type: Type.STRING, description: 'Romanized pronunciation or short keyword' },
                      english: { type: Type.STRING, description: 'Concise English meaning (1-4 words)' },
                      lang: { type: Type.STRING, description: 'ne or en' },
                    },
                    required: ['text', 'roman', 'english', 'lang'],
                  },
                },
              },
              required: ['suggestions'],
            },
          },
        });
        return safeParseModelJson<{
          suggestions: { text: string; roman: string; english: string; lang: 'ne' | 'en' }[];
        }>(response.text);
      });
      return NextResponse.json(parsed);
    }

    // 2. AI Vector Graphic / Sticker / Background Generator
    if (body.action === 'ai-svg-asset') {
      const prompt = (body.prompt || '').trim();
      if (!prompt) {
        return NextResponse.json(
          { error: 'Please describe the graphic or background to generate.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const category = body.category || 'illustration';
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Design a high-craft ${category} SVG graphic (xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000") for: "${prompt}".
Rules:
- Use crisp vector paths, <defs> gradients, layered geometry, and balanced contrast.
- ${category === 'sticker' || category === 'badge' ? 'Keep outer background transparent so the asset layers cleanly on photos and videos.' : 'Fill the 1000x1000 canvas edge-to-edge cleanly.'}
- No <script>, no external image URLs, no event handlers.`,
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
        if (!svg) throw new Error('Generated SVG output was empty or invalid.');
        return {
          title: (data.title || prompt.slice(0, 32)).trim(),
          svg,
        };
      });

      return NextResponse.json(parsed);
    }

    // 3. AI Voiceover Text-to-Speech Generator
    if (body.action === 'ai-voiceover') {
      const text = (body.text || '').trim();
      if (!text) {
        return NextResponse.json(
          { error: 'Please enter script text for voiceover generation.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const ttsAi = getTtsGeminiClient();
      if (!ttsAi) {
        const err = missingKeyError();
        return NextResponse.json(err, { status: err.status });
      }

      const voiceName = body.voiceName || 'Kore';
      const langLabel = body.targetLang ? LANG_NAMES[body.targetLang] : 'natural';

      const result = await withRetry(async () => {
        const attemptModel = async (modelId: string) =>
          ttsAi.models.generateContent({
            model: modelId,
            contents: `Speak clearly and naturally in ${langLabel} tone: ${text}`,
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });

        let response;
        try {
          response = await attemptModel(AI_TTS_MODEL);
        } catch {
          response = await attemptModel(AI_TTS_FALLBACK_MODEL);
        }

        const part = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
        const rawBase64 = part?.inlineData?.data;
        const rawMime = part?.inlineData?.mimeType || 'audio/L16;rate=24000';
        if (!rawBase64) {
          throw new Error('TTS model returned no audio stream.');
        }
        return ensurePlayableWavBase64(rawBase64, rawMime);
      });

      return NextResponse.json({
        audioBase64: result.base64,
        mimeType: result.mimeType,
        wordCount: text.split(/\s+/).filter(Boolean).length,
      });
    }

    // 4. AI Audio/Video Transcription & Multilingual Subtitles
    if (body.action === 'ai-transcribe-subtitles') {
      if (!body.audioBase64) {
        return NextResponse.json(
          { error: 'Missing audio or video payload to transcribe.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const base64Clean = body.audioBase64.includes(',')
        ? body.audioBase64.split(',')[1]
        : body.audioBase64;
      const mimeType = body.mimeType || 'audio/wav';
      const targetLang: AiLang = body.targetLang || 'en';

      const parsed = await withRetry(async () => {
        const transcribeRes = await ai.models.generateContent({
          model: AI_TRANSCRIBE_MODEL,
          contents: [
            {
              inlineData: {
                mimeType,
                data: base64Clean,
              },
            },
            {
              text: `Transcribe this spoken audio accurately into timed subtitle segments (startSec, endSec, text) in ${LANG_NAMES[targetLang]}. If the audio is in another language, provide natural ${LANG_NAMES[targetLang]} subtitles.`,
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedLang: { type: Type.STRING },
                cues: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      startSec: { type: Type.NUMBER },
                      endSec: { type: Type.NUMBER },
                      text: { type: Type.STRING },
                    },
                    required: ['startSec', 'endSec', 'text'],
                  },
                },
              },
              required: ['detectedLang', 'cues'],
            },
          },
        });
        return safeParseModelJson<{
          detectedLang: string;
          cues: { startSec: number; endSec: number; text: string }[];
        }>(transcribeRes.text);
      });

      return NextResponse.json(parsed);
    }

    // 5. AI Video Storyboard & Scene Generator
    if (body.action === 'ai-video-storyboard') {
      const prompt = (body.prompt || '').trim();
      if (!prompt) {
        return NextResponse.json(
          { error: 'Please describe the video concept or story to generate.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }
      const targetLang: AiLang = body.targetLang || 'en';
      const totalSec = Math.min(60, Math.max(8, Number(body.durationSec) || 15));

      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Create a multi-scene video production storyboard (~${totalSec} seconds total) for: "${prompt}".
Write all headlines, captions, and voiceover narration in ${LANG_NAMES[targetLang]}.
For each of 3 to 5 scenes, provide:
- title, durationSec, transition (fade | cross-dissolve | slide-left | zoom-in | wipe), motion (ken-burns-in | ken-burns-out | pan-left | pan-right | static)
- captionText (concise on-screen title/caption)
- narration (spoken voiceover sentence)
- visualSvg (complete clean <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"> rich layered scene illustration with gradients, shapes, and atmospheric lighting — zero scripts or external URLs).`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                projectTitle: { type: Type.STRING },
                scenes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      durationSec: { type: Type.NUMBER },
                      transition: { type: Type.STRING },
                      motion: { type: Type.STRING },
                      captionText: { type: Type.STRING },
                      narration: { type: Type.STRING },
                      visualSvg: { type: Type.STRING },
                    },
                    required: [
                      'title',
                      'durationSec',
                      'transition',
                      'motion',
                      'captionText',
                      'narration',
                      'visualSvg',
                    ],
                  },
                },
              },
              required: ['projectTitle', 'scenes'],
            },
          },
        });

        const data = safeParseModelJson<{
          projectTitle: string;
          scenes: {
            title: string;
            durationSec: number;
            transition: string;
            motion: string;
            captionText: string;
            narration: string;
            visualSvg: string;
          }[];
        }>(response.text);

        return {
          projectTitle: data.projectTitle || 'AI Video Storyboard',
          scenes: (data.scenes || []).map((sc) => ({
            ...sc,
            durationSec: Math.max(2, Math.min(15, Number(sc.durationSec) || 4)),
            visualSvg: normalizeSvgMarkup(sc.visualSvg || ''),
          })),
        };
      });

      return NextResponse.json(parsed);
    }

    // 6. AI Video Editing & Scene Pacing Suggestions
    if (body.action === 'ai-scene-suggest') {
      const summary = (body.timelineSummary || '').trim();
      const targetLang: AiLang = body.targetLang || 'en';
      if (!summary) {
        return NextResponse.json(
          { error: 'Add at least one clip or caption to analyze.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }

      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `As a film editor and motion designer, review this timeline summary and provide 4 actionable pacing, transition, color grading, and caption suggestions (written in ${LANG_NAMES[targetLang]}):\n${summary}`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallNote: { type: Type.STRING },
                recommendedTransition: { type: Type.STRING },
                recommendedFilter: { type: Type.STRING },
                suggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'overallNote',
                'recommendedTransition',
                'recommendedFilter',
                'suggestions',
              ],
            },
          },
        });
        return safeParseModelJson<{
          overallNote: string;
          recommendedTransition: string;
          recommendedFilter: string;
          suggestions: string[];
        }>(response.text);
      });

      return NextResponse.json(parsed);
    }

    // 7. Grammar & Spelling Suggestions (English & Nepali)
    if (body.action === 'grammar-suggest') {
      const text = (body.text || '').trim();
      if (!text) {
        return NextResponse.json(
          { error: 'Enter text to proofread.', code: 'BAD_REQUEST', retryable: false },
          { status: 400 }
        );
      }
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Proofread the following design copy (English, Nepali Devanagari, or mixed Hindi/Nepali). Return:
- corrected: clean grammar and spelling fix (proper Nepali ह्रस्व/दीर्घ, हलन्त, चन्द्रविन्दु or crisp English)
- alternatives: 3 concise alternate phrasings suitable for headlines/posters
- issuesFound: short summary of fixes.
Text:\n"${text}"`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                corrected: { type: Type.STRING },
                issuesFound: { type: Type.STRING },
                alternatives: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['corrected', 'issuesFound', 'alternatives'],
            },
          },
        });
        return safeParseModelJson<{
          corrected: string;
          issuesFound: string;
          alternatives: string[];
        }>(response.text);
      });
      return NextResponse.json(parsed);
    }

    // 8. Smart Font Pairing (English & Nepali Devanagari)
    if (body.action === 'ai-font-pair') {
      const topic = (body.prompt || body.text || 'Modern Event Poster').trim();
      const targetLang: AiLang = body.targetLang || 'en';
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Suggest 3 expressive typography pairings for a graphic design about "${topic}" (primary language: ${LANG_NAMES[targetLang]}). Choose headingFontId and bodyFontId from these exact font IDs:
English Display/Serif/Sans: outfit, jakarta, poppins, montserrat, playfair, cormorant, fraunces, lora, cinzel, bebas, anton, oswald, abril, bodoni, syne, dancing, great-vibes, space-grotesk, inter.
Nepali/Hindi Devanagari: nepali, noto-serif-devanagari, rozha, kalam, hind, mukta, teko, baloo2, gotu, yatra, tiro-hindi, amita, karma.
Provide short rationale and recommended letterSpacing/contrast.`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                pairings: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      headingFontId: { type: Type.STRING },
                      bodyFontId: { type: Type.STRING },
                      accentColor: { type: Type.STRING },
                      rationale: { type: Type.STRING },
                    },
                    required: ['title', 'headingFontId', 'bodyFontId', 'accentColor', 'rationale'],
                  },
                },
              },
              required: ['pairings'],
            },
          },
        });
        return safeParseModelJson<{ pairings: Record<string, string>[] }>(response.text);
      });
      return NextResponse.json(parsed);
    }

    // 9. Intelligent Layout & Image Positioning Suggestions
    if (body.action === 'ai-layout-suggest') {
      const count = Math.max(1, Math.min(8, Number(body.elementCount) || 3));
      const ratio = Number(body.canvasRatio) || 1;
      const goal = (body.prompt || 'Balanced magazine poster with clear focal hierarchy').trim();
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `Compute non-overlapping balanced normalized positions (x, y, w, h between 0.04 and 0.92) for ${count} image frame(s) on a canvas with aspect ratio ${ratio.toFixed(2)} for: "${goal}". Also suggest optimal headline x,y normalized coordinates.`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                layoutName: { type: Type.STRING },
                rationale: { type: Type.STRING },
                frames: {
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
                headlinePos: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                  },
                  required: ['x', 'y'],
                },
              },
              required: ['layoutName', 'rationale', 'frames', 'headlinePos'],
            },
          },
        });
        return safeParseModelJson<Record<string, unknown>>(response.text);
      });
      return NextResponse.json(parsed);
    }

    // 10. Context-Aware Design Critique & Recommendations
    if (body.action === 'ai-design-recommend') {
      const summary = (body.designSummary || body.prompt || 'Blank poster canvas').trim();
      const targetLang: AiLang = body.targetLang || 'en';
      const parsed = await withRetry(async () => {
        const response = await generateTextWithFallback(ai, {
          contents: {
            parts: [
              {
                text: `As a senior creative director, analyze this canvas state and give 4 concrete, context-aware visual improvements (color contrast, whitespace, focal scale, print margin safety) in ${LANG_NAMES[targetLang]}, plus a 3-color harmonious palette (hex):
Canvas summary: ${summary}`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headlineTip: { type: Type.STRING },
                paletteHex: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['headlineTip', 'paletteHex', 'recommendations'],
            },
          },
        });
        return safeParseModelJson<Record<string, unknown>>(response.text);
      });
      return NextResponse.json(parsed);
    }

    return NextResponse.json(
      { error: 'Unsupported AI action.', code: 'BAD_REQUEST', retryable: false },
      { status: 400 }
    );
  } catch (err) {
    const mapped = mapGeminiError(err);
    return NextResponse.json(mapped, { status: mapped.status });
  }
}
