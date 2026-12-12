'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Keyboard,
  Languages,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { AiRequestError, postAiJson } from '@/lib/ai-client';
import {
  applyWordSuggestionToText,
  convertCompletedPhoneticWords,
  detectTextLanguage,
  getNepaliEnglishSuggestions,
  MultilingualLang,
  offlinePolishGrammar,
  offlineTranslateText,
  QUICK_PHONETIC_SAMPLES,
  transliterateRomanToDevanagari,
  WordSuggestion,
} from '@/lib/multilingual';

import { getTranslations, TranslationStrings } from '@/lib/i18n';

export type PhoneticTypingMode = 'off' | 'ne-phonetic' | 'hi-phonetic';

interface MultilingualTextToolProps {
  value: string;
  onChange: (nextValue: string) => void;
  typingMode?: PhoneticTypingMode;
  onTypingModeChange?: (mode: PhoneticTypingMode) => void;
  compact?: boolean;
  label?: string;
  t?: TranslationStrings;
}

interface TranslateApiResponse {
  detectedLang: string;
  translatedText: string;
  notes: string;
}

export default function MultilingualTextTool({
  value,
  onChange,
  typingMode: controlledMode,
  onTypingModeChange,
  compact = false,
  label,
  t,
}: MultilingualTextToolProps) {
  const tr = t || getTranslations('en');
  const displayLabel = label ?? (tr.tabText + ' · AI & Phonetic');
  const [internalMode, setInternalMode] = useState<PhoneticTypingMode>('off');
  const typingMode = controlledMode ?? internalMode;
  const setTypingMode = onTypingModeChange ?? setInternalMode;

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [lastRetryFn, setLastRetryFn] = useState<(() => Promise<void>) | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<WordSuggestion[]>([]);
  const [grammarAlternatives, setGrammarAlternatives] = useState<string[]>([]);
  const [voiceLang, setVoiceLang] = useState<'ne-NP' | 'en-US' | 'hi-IN'>('ne-NP');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const latestValueRef = useRef(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const detected = detectTextLanguage(value);

  const liveSuggestions = useMemo(() => {
    const local = getNepaliEnglishSuggestions(value, typingMode === 'off' && detected.lang === 'en', 6);
    if (aiSuggestions.length === 0) return local;
    const merged: WordSuggestion[] = [];
    const seen = new Set<string>();
    for (const item of [...aiSuggestions, ...local]) {
      if (seen.has(item.text)) continue;
      seen.add(item.text);
      merged.push(item);
      if (merged.length >= 8) break;
    }
    return merged;
  }, [value, typingMode, detected.lang, aiSuggestions]);

  const runAiTranslate = async (
    targetLang: MultilingualLang,
    mode: 'translate' | 'phonetic-ne' | 'fix-nepali-grammar'
  ) => {
    if (!value.trim()) {
      setErrorMsg('Type or paste some text first.');
      return;
    }
    const actionKey = `${mode}-${targetLang}`;
    const execute = async () => {
      setBusyAction(actionKey);
      setErrorMsg(null);
      setErrorHint(null);
      setStatusNote(null);
      try {
        const res = await postAiJson<TranslateApiResponse>('/api/ai', {
          action: 'translate',
          text: value,
          sourceLang: 'auto',
          targetLang,
          mode,
        });
        if (res.translatedText) {
          onChange(res.translatedText);
          setStatusNote(res.notes || `Updated (${res.detectedLang})`);
        }
      } catch (err) {
        if (err instanceof AiRequestError && err.code === 'OFFLINE') {
          const offlineResult =
            mode === 'phonetic-ne'
              ? transliterateRomanToDevanagari(value)
              : mode === 'fix-nepali-grammar'
              ? offlinePolishGrammar(value)
              : offlineTranslateText(value, targetLang);
          onChange(offlineResult);
          setStatusNote('Offline mode: applied built-in lexicon & phonetic engine.');
        } else if (err instanceof AiRequestError) {
          setErrorMsg(err.message);
          setErrorHint(err.actionHint || null);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Translation failed.');
        }
      } finally {
        setBusyAction(null);
      }
    };
    setLastRetryFn(() => execute);
    await execute();
  };

  const runAiWordSuggest = async () => {
    const execute = async () => {
      setBusyAction('suggest-words');
      setErrorMsg(null);
      setErrorHint(null);
      setStatusNote(null);
      try {
        const res = await postAiJson<{ suggestions: WordSuggestion[] }>('/api/ai', {
          action: 'suggest-words',
          text: value.trim() || 'nepali festival wedding celebration greetings',
        });
        if (Array.isArray(res.suggestions) && res.suggestions.length > 0) {
          setAiSuggestions(res.suggestions);
          setStatusNote('AI Nepali & English word suggestions ready — tap any chip to insert.');
        }
      } catch (err) {
        if (err instanceof AiRequestError && err.code === 'OFFLINE') {
          const localList = getNepaliEnglishSuggestions(value, false, 8);
          setAiSuggestions(localList);
          setStatusNote('Offline lexicon suggestions ready — tap any chip to insert.');
        } else if (err instanceof AiRequestError) {
          setErrorMsg(err.message);
          setErrorHint(err.actionHint || null);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Word suggestions unavailable.');
        }
      } finally {
        setBusyAction(null);
      }
    };
    setLastRetryFn(() => execute);
    await execute();
  };

  const handleInstantPhoneticConvert = () => {
    if (!value.trim()) return;
    setErrorMsg(null);
    const converted = transliterateRomanToDevanagari(value);
    onChange(converted);
    setStatusNote('Converted phonetic text to Devanagari Unicode locally.');
  };

  const runGrammarSuggest = async () => {
    if (!value.trim()) {
      setErrorMsg('Enter text first for grammar & spelling check.');
      return;
    }
    setBusyAction('grammar');
    setErrorMsg(null);
    setErrorHint(null);
    setStatusNote(null);
    try {
      const res = await postAiJson<{
        corrected: string;
        issuesFound: string;
        alternatives: string[];
      }>('/api/ai', {
        action: 'grammar-suggest',
        text: value,
      });
      if (res.corrected) onChange(res.corrected);
      setGrammarAlternatives(Array.isArray(res.alternatives) ? res.alternatives : []);
      setStatusNote(res.issuesFound || 'Applied grammar & spelling polish.');
    } catch {
      const polished = offlinePolishGrammar(value);
      onChange(polished);
      setGrammarAlternatives([]);
      setStatusNote('Offline spelling & Nepali/English punctuation polish applied.');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleVoiceTyping = () => {
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
      onerror: ((ev: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setErrorMsg('Voice typing is not supported in this browser (try Chrome or Edge).');
      return;
    }

    setErrorMsg(null);
    const rec = new Rec();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.continuous = true;
    const baseText = latestValueRef.current.trim();

    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      const cleanTranscript = transcript.trim();
      if (!cleanTranscript) return;
      onChange(baseText ? `${baseText} ${cleanTranscript}` : cleanTranscript);
    };
    rec.onerror = (ev) => {
      setListening(false);
      if (ev.error !== 'aborted') {
        setErrorMsg(`Voice input stopped (${ev.error}). Check microphone permission.`);
      }
    };
    rec.onend = () => {
      setListening(false);
    };

    try {
      rec.start();
      recognitionRef.current = rec;
      setListening(true);
      setStatusNote(`Listening (${voiceLang})... speak now`);
    } catch {
      setListening(false);
      setErrorMsg('Could not start microphone dictation.');
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          <Languages className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>{displayLabel}</span>
        </span>
        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
          {detected.label}
        </span>
      </div>

      {/* Live Phonetic Keyboard Mode Switcher */}
      <div className="flex items-center gap-1 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 mr-0.5">
          <Keyboard className="w-3 h-3" />
          Typing:
        </span>
        {(
          [
            { id: 'off', label: 'EN Normal' },
            { id: 'ne-phonetic', label: 'नेपाली Phonetic' },
            { id: 'hi-phonetic', label: 'हिन्दी Phonetic' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setTypingMode(m.id)}
            className={`px-2 py-0.5 text-[10px] font-semibold rounded border transition-colors cursor-pointer ${
              typingMode === m.id
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            {m.label}
          </button>
        ))}

        <button
          type="button"
          onClick={handleInstantPhoneticConvert}
          disabled={!value.trim()}
          title="Convert English phonetic words to Nepali Unicode instantly (offline)"
          className="ml-auto px-2 py-0.5 text-[10px] font-semibold rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-45 cursor-pointer"
        >
          Phonetic → देवनागरी
        </button>
      </div>

      {/* One-Click AI Translate + Nepali Grammar Fix + Grammar Polish */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1">
        <button
          type="button"
          disabled={Boolean(busyAction) || !value.trim()}
          onClick={() => runAiTranslate('en', 'translate')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-45 cursor-pointer"
        >
          {busyAction === 'translate-en' && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>→ English</span>
        </button>
        <button
          type="button"
          disabled={Boolean(busyAction) || !value.trim()}
          onClick={() => runAiTranslate('ne', 'translate')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-45 cursor-pointer"
        >
          {busyAction === 'translate-ne' && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>→ नेपाली</span>
        </button>
        <button
          type="button"
          disabled={Boolean(busyAction) || !value.trim()}
          onClick={() => runAiTranslate('hi', 'translate')}
          className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-45 cursor-pointer"
        >
          {busyAction === 'translate-hi' && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>→ हिन्दी</span>
        </button>
        <button
          type="button"
          disabled={Boolean(busyAction) || !value.trim()}
          onClick={() => runAiTranslate('ne', 'fix-nepali-grammar')}
          title="AI corrects Nepali Unicode spelling & grammar"
          className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 disabled:opacity-45 cursor-pointer"
        >
          {busyAction === 'fix-nepali-grammar-ne' ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Sparkles className="w-3 h-3" />
          )}
          <span>Fix नेपाली</span>
        </button>
        <button
          type="button"
          disabled={Boolean(busyAction) || !value.trim()}
          onClick={() => void runGrammarSuggest()}
          title="Fix English & Nepali grammar and generate phrasings"
          className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 disabled:opacity-45 cursor-pointer"
        >
          {busyAction === 'grammar' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
          <span>Grammar</span>
        </button>
        <button
          type="button"
          disabled={Boolean(busyAction)}
          onClick={() => void runAiWordSuggest()}
          title="AI suggests accurate Nepali & English words or phrases"
          className="inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 disabled:opacity-45 cursor-pointer"
        >
          {busyAction === 'suggest-words' ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Wand2 className="w-3 h-3" />
          )}
          <span>Suggest</span>
        </button>
      </div>

      {/* Nepali / English / Hindi Voice Typing Strip */}
      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        <button
          type="button"
          onClick={toggleVoiceTyping}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
            listening
              ? 'bg-red-600 border-red-600 text-white'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
          }`}
        >
          {listening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3 text-blue-600" />}
          <span>{listening ? 'Stop Mic' : 'Voice Type'}</span>
        </button>
        <select
          value={voiceLang}
          onChange={(e) => setVoiceLang(e.target.value as 'ne-NP' | 'en-US' | 'hi-IN')}
          className="px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold"
        >
          <option value="ne-NP">नेपाली (ne-NP)</option>
          <option value="en-US">English (en-US)</option>
          <option value="hi-IN">हिन्दी (hi-IN)</option>
        </select>
      </div>

      {grammarAlternatives.length > 0 && (
        <div className="space-y-1">
          <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400">
            Grammar &amp; Style Alternatives:
          </span>
          <div className="flex flex-wrap gap-1">
            {grammarAlternatives.map((alt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onChange(alt)}
                className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-[10px] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                {alt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Real-time Bilingual Word & Phonetic Suggestions */}
      {liveSuggestions.length > 0 && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between text-[9px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold">Live Word Suggestions (NE / EN):</span>
            {aiSuggestions.length > 0 && (
              <button
                type="button"
                onClick={() => setAiSuggestions([])}
                className="text-blue-600 hover:underline cursor-pointer"
              >
                Reset AI picks
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {liveSuggestions.map((sug, idx) => (
              <button
                key={`${sug.text}-${idx}`}
                type="button"
                onClick={() => onChange(applyWordSuggestionToText(value, sug.text))}
                title={`${sug.roman} → ${sug.text} (${sug.english})`}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 cursor-pointer transition-colors"
              >
                <span className="font-semibold">{sug.text}</span>
                {sug.english && (
                  <span className="text-[9px] text-slate-400 dark:text-slate-500">
                    ({sug.english})
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {!compact && typingMode !== 'off' && (
        <div className="flex items-center gap-1 flex-wrap pt-0.5">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">Phrases:</span>
          {QUICK_PHONETIC_SAMPLES.slice(0, 4).map((sample) => (
            <button
              key={sample.roman}
              type="button"
              onClick={() => onChange(sample.devanagari)}
              className="px-1.5 py-0.5 text-[10px] rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
              title={`"${sample.roman}" → ${sample.devanagari}`}
            >
              {sample.devanagari}
            </button>
          ))}
        </div>
      )}

      {statusNote && (
        <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded px-2 py-1">
          <Check className="w-3 h-3 shrink-0" />
          <span className="truncate">{statusNote}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-[10px] text-red-700 dark:text-red-300 space-y-1">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{errorMsg}</p>
              {errorHint && <p className="text-red-600/90 dark:text-red-300/80 mt-0.5">{errorHint}</p>}
            </div>
            {lastRetryFn && (
              <button
                type="button"
                onClick={() => void lastRetryFn()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white font-semibold hover:bg-red-700 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function applyPhoneticOnChange(nextRaw: string, mode: PhoneticTypingMode): string {
  if (mode === 'off') return nextRaw;
  return convertCompletedPhoneticWords(nextRaw);
}
