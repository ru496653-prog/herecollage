'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Music,
  PanelLeft,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  SkipBack,
  SkipForward,
  Sparkles,
  Subtitles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BUILTIN_FONTS,
  CollagePage,
  CustomFontEntry,
  MediaAsset,
  PhotoAsset,
  SubtitleCue,
  VideoAspectRatio,
  VideoClip,
  VideoFilterPreset,
  VideoMotionPreset,
  VideoProjectState,
  VideoResolution,
  VideoTrackType,
  VideoTransitionType,
} from '@/lib/types';
import {
  exportVideoProject,
  getProjectDurationSec,
  getVideoCanvasDimensions,
  renderVideoFrameAtTime,
} from '@/lib/video-compositor';
import {
  PREMADE_BACKGROUND_PRESETS,
  PREMADE_SVG_ASSETS,
  svgMarkupToDataUrl,
} from '@/lib/assets-catalog';
import { AiRequestError, buildOfflineProceduralSvg, postAiJson } from '@/lib/ai-client';
import { offlineTranslateText } from '@/lib/multilingual';
import { renderCollageToCanvas } from '@/lib/canvas-renderer';
import { getTranslations, TranslationStrings } from '@/lib/i18n';
import MultilingualTextTool, { applyPhoneticOnChange, PhoneticTypingMode } from './MultilingualTextTool';
import RgbHexColorControl from './RgbHexColorControl';
import {
  M3_SPRING_FAST_SPATIAL,
  m3DialogOverlay,
  m3DialogSurface,
  m3PanelSwap,
} from '@/lib/m3-expressive';

function createOfflineTimedWavBlob(durationSec: number): Blob {
  const sampleRate = 16000;
  const clamped = Math.max(2, Math.min(20, durationSec));
  const numSamples = Math.floor(sampleRate * clamped);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  // Subtle gentle warm tone chime during the first 0.35s so waveform & audio playback register cleanly
  const chimeSamples = Math.min(numSamples, Math.floor(sampleRate * 0.35));
  for (let i = 0; i < chimeSamples; i++) {
    const env = Math.sin((Math.PI * i) / chimeSamples);
    const val = Math.sin((2 * Math.PI * 528 * i) / sampleRate) * 0.14 * env;
    view.setInt16(44 + i * 2, Math.round(val * 32767), true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

interface VideoStudioProps {
  videoState: VideoProjectState;
  onChangeVideoState: (updater: (prev: VideoProjectState) => VideoProjectState) => void;
  mediaAssets: MediaAsset[];
  onUploadMediaFiles: (files: File[]) => Promise<MediaAsset[]>;
  onAddMediaAsset?: (asset: MediaAsset) => void;
  activeCollagePage: CollagePage;
  collagePhotos: PhotoAsset[];
  allFonts: CustomFontEntry[];
  studioBgCss?: string;
  t?: TranslationStrings;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

function makeClipId() {
  return `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function VideoStudio({
  videoState,
  onChangeVideoState,
  mediaAssets,
  onUploadMediaFiles,
  onAddMediaAsset,
  activeCollagePage,
  collagePhotos,
  allFonts,
  studioBgCss,
  t,
}: VideoStudioProps) {
  const tr = t || getTranslations('en');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoCacheRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audioCacheRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const [leftTab, setLeftTab] = useState<'media' | 'text' | 'inspector' | 'ai'>('media');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timelineZoom, setTimelineZoom] = useState(56); // px per second
  const [mutedPreview, setMutedPreview] = useState(false);

  // Text & Subtitle drafting
  const [newTextDraft, setNewTextDraft] = useState('HereCollage Video');
  const [phoneticMode, setPhoneticMode] = useState<PhoneticTypingMode>('off');
  const [subDraft, setSubDraft] = useState('');
  const [subLang, setSubLang] = useState<'en' | 'ne' | 'hi'>('en');

  // Voiceover Microphone Recorder
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<BlobPart[]>([]);

  // AI Video Studio states
  const [aiStoryPrompt, setAiStoryPrompt] = useState('');
  const [aiStoryLang, setAiStoryLang] = useState<'en' | 'ne' | 'hi'>('en');
  const [aiStoryDuration, setAiStoryDuration] = useState(16);
  const [aiVoiceText, setAiVoiceText] = useState('');
  const [aiVoiceLang, setAiVoiceLang] = useState<'en' | 'ne' | 'hi'>('en');
  const [aiVoiceName, setAiVoiceName] = useState('Kore');
  const [aiBusyLabel, setAiBusyLabel] = useState<string | null>(null);
  const [aiError, setAiError] = useState<{ msg: string; hint?: string } | null>(null);
  const [aiRetryFn, setAiRetryFn] = useState<(() => Promise<void>) | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<{
    overallNote: string;
    recommendedTransition: string;
    recommendedFilter: string;
    suggestions: string[];
  } | null>(null);

  // Export state
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportFormatPref, setExportFormatPref] = useState<'mp4' | 'mov'>('mp4');
  const [exportedResult, setExportedResult] = useState<{
    url: string;
    filename: string;
    mimeType: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const totalDuration = useMemo(() => getProjectDurationSec(videoState), [videoState]);
  const selectedClip = useMemo(
    () => videoState.clips.find((c) => c.id === selectedClipId) || null,
    [videoState.clips, selectedClipId]
  );

  // Preview resolution scaled smoothly for live interactive FPS
  const previewDims = useMemo(() => {
    const full = getVideoCanvasDimensions(videoState.aspectRatio, '720p');
    return {
      width: Math.round(full.width * 0.75),
      height: Math.round(full.height * 0.75),
    };
  }, [videoState.aspectRatio]);

  // Preload image/video/audio elements when clips change
  useEffect(() => {
    for (const clip of videoState.clips) {
      if (!clip.mediaUrl) continue;
      if (clip.mediaKind === 'image' || clip.mediaKind === 'svg') {
        if (!imageCacheRef.current.has(clip.mediaUrl)) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = clip.mediaUrl;
          imageCacheRef.current.set(clip.mediaUrl, img);
        }
      } else if (clip.mediaKind === 'video') {
        if (!videoCacheRef.current.has(clip.id)) {
          const vid = document.createElement('video');
          vid.crossOrigin = 'anonymous';
          vid.preload = 'auto';
          vid.playsInline = true;
          vid.src = clip.mediaUrl;
          videoCacheRef.current.set(clip.id, vid);
        }
      } else if (clip.mediaKind === 'audio') {
        if (!audioCacheRef.current.has(clip.id)) {
          const aud = new Audio(clip.mediaUrl);
          aud.preload = 'auto';
          audioCacheRef.current.set(clip.id, aud);
        }
      }
    }
  }, [videoState.clips]);

  // Render monitor frame whenever playheadSec or videoState changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sync video currentTime on scrub
    for (const clip of videoState.clips) {
      if (clip.mediaKind === 'video') {
        const vid = videoCacheRef.current.get(clip.id);
        if (vid && playheadSec >= clip.startSec && playheadSec <= clip.startSec + clip.durationSec) {
          const srcT = clip.trimStartSec + (playheadSec - clip.startSec) * (clip.speed || 1);
          if (Math.abs(vid.currentTime - srcT) > 0.12) {
            vid.currentTime = Math.max(0, srcT);
          }
        }
      }
    }

    renderVideoFrameAtTime(
      ctx,
      previewDims.width,
      previewDims.height,
      videoState,
      playheadSec,
      imageCacheRef.current,
      videoCacheRef.current
    );
  }, [videoState, playheadSec, previewDims.width, previewDims.height]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      audioCacheRef.current.forEach((a) => a.pause());
      videoCacheRef.current.forEach((v) => v.pause());
      return;
    }

    let raf = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setPlayheadSec((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }

        // Sync live audio & video playback elements
        for (const clip of videoState.clips) {
          const active = next >= clip.startSec && next <= clip.startSec + clip.durationSec;
          if (clip.track === 'audio') {
            const aud = audioCacheRef.current.get(clip.id);
            if (aud) {
              if (active && !clip.muted && !clip.mutedLayer && !mutedPreview) {
                aud.volume = Math.max(0, Math.min(1, clip.volume / 100));
                aud.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
                if (aud.paused) {
                  aud.currentTime = Math.max(0, clip.trimStartSec + (next - clip.startSec) * (clip.speed || 1));
                  void aud.play().catch(() => {});
                }
              } else if (!aud.paused) {
                aud.pause();
              }
            }
          } else if (clip.mediaKind === 'video') {
            const vid = videoCacheRef.current.get(clip.id);
            if (vid) {
              vid.muted = Boolean(clip.muted || clip.mutedLayer || mutedPreview);
              vid.volume = Math.max(0, Math.min(1, clip.volume / 100));
              vid.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
              if (active && vid.paused) {
                vid.currentTime = Math.max(0, clip.trimStartSec + (next - clip.startSec) * (clip.speed || 1));
                void vid.play().catch(() => {});
              } else if (!active && !vid.paused) {
                vid.pause();
              }
            }
          }
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, totalDuration, videoState.clips, mutedPreview]);

  // Keyboard shortcuts inside Video Studio
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlayheadSec((p) => Math.max(0, Number((p - 0.5).toFixed(2))));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlayheadSec((p) => Math.min(totalDuration, Number((p + 0.5).toFixed(2))));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalDuration]);

  const updateClip = (clipId: string, patch: Partial<VideoClip>) => {
    onChangeVideoState((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
    }));
  };

  const addClipToTrack = (
    track: VideoTrackType,
    opts: Partial<VideoClip> & { name: string; durationSec?: number }
  ) => {
    const existingOnTrack = videoState.clips.filter((c) => c.track === track);
    const defaultStart =
      existingOnTrack.length === 0
        ? 0
        : Math.max(...existingOnTrack.map((c) => c.startSec + c.durationSec));
    const newClip: VideoClip = {
      id: makeClipId(),
      track,
      startSec: opts.startSec ?? Number(defaultStart.toFixed(2)),
      durationSec: opts.durationSec ?? 5,
      trimStartSec: 0,
      speed: 1,
      volume: 100,
      fadeInSec: 0.2,
      fadeOutSec: 0.2,
      x: 0.5,
      y: 0.5,
      widthPct: track === 'overlay' ? 0.45 : 1,
      heightPct: track === 'overlay' ? 0.45 : 1,
      rotation: 0,
      opacity: 100,
      transitionIn: track === 'video' ? 'cross-dissolve' : 'fade',
      transitionDurationSec: 0.5,
      motionPreset: track === 'video' && opts.mediaKind !== 'video' ? 'ken-burns-in' : 'static',
      filterPreset: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      keyframes: [],
      ...opts,
    };
    onChangeVideoState((prev) => ({
      ...prev,
      clips: [...prev.clips, newClip],
    }));
    setSelectedClipId(newClip.id);
    setLeftTab('inspector');
  };

  const handleAddMediaClip = (asset: MediaAsset, preferredTrack?: VideoTrackType, dropStartSec?: number) => {
    const targetTrack: VideoTrackType =
      preferredTrack ||
      (asset.kind === 'audio' ? 'audio' : asset.kind === 'svg' ? 'overlay' : 'video');
    addClipToTrack(targetTrack, {
      name: asset.name,
      mediaId: asset.id,
      mediaKind: asset.kind,
      mediaUrl: asset.url,
      startSec: dropStartSec,
      durationSec: asset.durationSec ? Math.min(30, Math.max(2, Number(asset.durationSec.toFixed(1)))) : 5,
    });
  };

  const handleSplitAtPlayhead = () => {
    if (!selectedClip) return;
    const end = selectedClip.startSec + selectedClip.durationSec;
    if (playheadSec <= selectedClip.startSec + 0.25 || playheadSec >= end - 0.25) return;
    const firstDur = Number((playheadSec - selectedClip.startSec).toFixed(2));
    const secondDur = Number((end - playheadSec).toFixed(2));
    const secondClip: VideoClip = {
      ...selectedClip,
      id: makeClipId(),
      name: `${selectedClip.name} (2)`,
      startSec: Number(playheadSec.toFixed(2)),
      durationSec: secondDur,
      trimStartSec: Number((selectedClip.trimStartSec + firstDur * (selectedClip.speed || 1)).toFixed(2)),
    };
    onChangeVideoState((prev) => ({
      ...prev,
      clips: [
        ...prev.clips.map((c) => (c.id === selectedClip.id ? { ...c, durationSec: firstDur } : c)),
        secondClip,
      ],
    }));
  };

  const handleImportCollageAsScene = async () => {
    const dims = getVideoCanvasDimensions(videoState.aspectRatio, '720p');
    const rendered = await renderCollageToCanvas(activeCollagePage, collagePhotos, {
      targetWidth: dims.width,
      targetHeight: dims.height,
      useHighResOriginals: true,
    });
    const url = rendered.toDataURL('image/png');
    addClipToTrack('video', {
      name: `${activeCollagePage.name || 'Collage'} Scene`,
      mediaKind: 'image',
      mediaUrl: url,
      durationSec: 5,
      motionPreset: 'ken-burns-in',
      transitionIn: 'cross-dissolve',
    });
  };

  const handleToggleMicRecord = async () => {
    if (isRecordingMic && micRecorderRef.current) {
      micRecorderRef.current.stop();
      setIsRecordingMic(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micChunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) micChunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(micChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const audioEl = new Audio(url);
        await new Promise<void>((res) => {
          audioEl.onloadedmetadata = () => res();
          audioEl.onerror = () => res();
        });
        const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 5;
        const asset: MediaAsset = {
          id: `mic-${Date.now()}`,
          name: `Voiceover ${new Date().toLocaleTimeString()}`,
          kind: 'audio',
          mimeType: blob.type,
          size: blob.size,
          url,
          thumbUrl: url,
          durationSec: dur,
          blob,
        };
        onAddMediaAsset?.(asset);
        addClipToTrack('audio', {
          name: asset.name,
          mediaKind: 'audio',
          mediaUrl: url,
          startSec: Number(playheadSec.toFixed(2)),
          durationSec: Number(dur.toFixed(1)),
        });
      };
      micRecorderRef.current = rec;
      rec.start();
      setIsRecordingMic(true);
    } catch (err) {
      setAiError({
        msg: err instanceof Error ? err.message : 'Microphone permission denied or unavailable.',
        hint: 'Allow microphone access in your browser to record live voiceovers.',
      });
    }
  };

  // AI 1: Generate Full Multi-Scene Storyboard
  const handleRunAiStoryboard = async () => {
    if (!aiStoryPrompt.trim()) return;
    const run = async () => {
      setAiBusyLabel('Generating AI video scenes & visuals...');
      setAiError(null);
      try {
        let res: {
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
        };
        try {
          res = await postAiJson('/api/ai', {
            action: 'ai-video-storyboard',
            prompt: aiStoryPrompt.trim(),
            targetLang: aiStoryLang,
            durationSec: aiStoryDuration,
            aspectRatio: videoState.aspectRatio,
          });
        } catch (aiErr) {
          if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
            const perDur = Math.max(2, Math.round((aiStoryDuration / 3) * 10) / 10);
            const topic = aiStoryPrompt.trim();
            const cap1 = aiStoryLang === 'en' ? topic.slice(0, 34) : offlineTranslateText(topic.slice(0, 34), aiStoryLang);
            const cap2 = aiStoryLang === 'ne' ? 'सुन्दर पलहरू र सिर्जना' : aiStoryLang === 'hi' ? 'सुंदर पल और रचनात्मकता' : 'Featured Moments & Highlights';
            const cap3 = aiStoryLang === 'ne' ? 'हार्दिक शुभकामना' : aiStoryLang === 'hi' ? 'हार्दिक शुभकामनाएँ' : 'Thank You for Watching';
            const art1 = buildOfflineProceduralSvg(topic);
            const art2 = buildOfflineProceduralSvg(`${topic} nature`);
            const art3 = buildOfflineProceduralSvg(`${topic} festival gold`);
            res = {
              projectTitle: topic.slice(0, 28) || 'Offline Storyboard',
              scenes: [
                {
                  title: 'Opening Scene',
                  durationSec: perDur,
                  transition: 'fade',
                  motion: 'ken-burns-in',
                  captionText: cap1 || 'Opening Scene',
                  narration: cap1 || topic,
                  visualSvg: art1.svg,
                },
                {
                  title: 'Story Highlight',
                  durationSec: perDur,
                  transition: 'cross-dissolve',
                  motion: 'pan-right',
                  captionText: cap2,
                  narration: cap2,
                  visualSvg: art2.svg,
                },
                {
                  title: 'Closing Finale',
                  durationSec: perDur,
                  transition: 'zoom-in',
                  motion: 'ken-burns-out',
                  captionText: cap3,
                  narration: cap3,
                  visualSvg: art3.svg,
                },
              ],
            };
          } else {
            throw aiErr;
          }
        }

        let cursor = 0;
        const newClips: VideoClip[] = [];
        const newSubs: SubtitleCue[] = [];
        for (const sc of res.scenes || []) {
          const dur = Math.max(2, sc.durationSec || 4);
          const url = sc.visualSvg ? svgMarkupToDataUrl(sc.visualSvg) : undefined;
          newClips.push({
            id: makeClipId(),
            name: sc.title || 'AI Scene',
            track: 'video',
            mediaKind: url ? 'svg' : undefined,
            mediaUrl: url,
            bgGradient: url ? undefined : { color1: '#1E293B', color2: '#3B82F6', angle: 135 },
            startSec: cursor,
            durationSec: dur,
            trimStartSec: 0,
            speed: 1,
            volume: 100,
            fadeInSec: 0.2,
            fadeOutSec: 0.2,
            x: 0.5,
            y: 0.5,
            widthPct: 1,
            heightPct: 1,
            rotation: 0,
            opacity: 100,
            transitionIn: (['fade', 'cross-dissolve', 'slide-left', 'zoom-in', 'wipe'].includes(sc.transition)
              ? sc.transition
              : 'cross-dissolve') as VideoTransitionType,
            transitionDurationSec: 0.6,
            motionPreset: (['ken-burns-in', 'ken-burns-out', 'pan-left', 'pan-right', 'static'].includes(sc.motion)
              ? sc.motion
              : 'ken-burns-in') as VideoMotionPreset,
            filterPreset: 'none',
            brightness: 100,
            contrast: 100,
            saturation: 100,
            keyframes: [],
          });

          if (sc.captionText) {
            newClips.push({
              id: makeClipId(),
              name: sc.captionText.slice(0, 24),
              track: 'text',
              startSec: cursor + 0.25,
              durationSec: Math.max(1.5, dur - 0.5),
              trimStartSec: 0,
              speed: 1,
              volume: 100,
              fadeInSec: 0.2,
              fadeOutSec: 0.2,
              x: 0.5,
              y: 0.24,
              widthPct: 0.85,
              heightPct: 0.25,
              rotation: 0,
              opacity: 100,
              transitionIn: 'fade',
              transitionDurationSec: 0.35,
              motionPreset: 'static',
              filterPreset: 'none',
              brightness: 100,
              contrast: 100,
              saturation: 100,
              text: sc.captionText,
              fontFamily:
                aiStoryLang === 'en'
                  ? 'var(--font-display), Outfit, sans-serif'
                  : 'var(--font-nepali), "Noto Sans Devanagari", sans-serif',
              fontSize: 44,
              textColor: '#FFFFFF',
              textBgColor: '#0F172A',
              textBgOpacity: 62,
              textAnimation: 'slide-up',
              keyframes: [],
            });
          }

          if (sc.narration) {
            newSubs.push({
              id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              startSec: cursor,
              endSec: cursor + dur,
              text: sc.narration,
              lang: aiStoryLang,
            });
          }
          cursor += dur;
        }

        onChangeVideoState((prev) => ({
          ...prev,
          clips: [...prev.clips, ...newClips],
          subtitles: [...prev.subtitles, ...newSubs],
        }));
        setAiStoryPrompt('');
      } catch (err) {
        if (err instanceof AiRequestError) {
          setAiError({ msg: err.message, hint: err.actionHint });
        } else {
          setAiError({ msg: err instanceof Error ? err.message : 'AI Storyboard failed.' });
        }
      } finally {
        setAiBusyLabel(null);
      }
    };
    setAiRetryFn(() => run);
    await run();
  };

  // AI 2: Generate Real TTS Voiceover
  const handleRunAiVoiceover = async () => {
    if (!aiVoiceText.trim()) return;
    const run = async () => {
      setAiBusyLabel('Synthesizing AI voiceover WAV...');
      setAiError(null);
      try {
        let blob: Blob;
        let mimeType = 'audio/wav';
        let dur = Math.max(3, Math.ceil(aiVoiceText.trim().length / 13));
        try {
          const res = await postAiJson<{ audioBase64: string; mimeType: string }>('/api/ai', {
            action: 'ai-voiceover',
            text: aiVoiceText.trim(),
            targetLang: aiVoiceLang,
            voiceName: aiVoiceName,
          });
          const binary = atob(res.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          mimeType = res.mimeType || 'audio/wav';
          blob = new Blob([bytes], { type: mimeType });
        } catch (aiErr) {
          if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
            blob = createOfflineTimedWavBlob(dur);
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
              try {
                const utter = new SpeechSynthesisUtterance(aiVoiceText.trim());
                utter.lang = aiVoiceLang === 'ne' ? 'ne-NP' : aiVoiceLang === 'hi' ? 'hi-IN' : 'en-US';
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(utter);
              } catch {
                // ignore offline speech synthesis limitation
              }
            }
          } else {
            throw aiErr;
          }
        }
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        await new Promise<void>((resolve) => {
          audio.onloadedmetadata = () => resolve();
          audio.onerror = () => resolve();
        });
        dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : dur;
        const spokenText = aiVoiceText.trim();
        const asset: MediaAsset = {
          id: `tts-${Date.now()}`,
          name: `Voiceover (${aiVoiceName})`,
          kind: 'audio',
          mimeType,
          size: blob.size,
          url,
          thumbUrl: url,
          durationSec: dur,
          blob,
        };
        onAddMediaAsset?.(asset);
        addClipToTrack('audio', {
          name: asset.name,
          mediaKind: 'audio',
          mediaUrl: url,
          startSec: Number(playheadSec.toFixed(2)),
          durationSec: Number(dur.toFixed(2)),
        });
        onChangeVideoState((prev) => ({
          ...prev,
          subtitles: [
            ...prev.subtitles,
            {
              id: `sub-${Date.now()}-vo`,
              startSec: Number(playheadSec.toFixed(2)),
              endSec: Number((playheadSec + dur).toFixed(2)),
              text: spokenText,
              lang: aiVoiceLang,
            },
          ],
        }));
        setAiVoiceText('');
      } catch (err) {
        if (err instanceof AiRequestError) {
          setAiError({ msg: err.message, hint: err.actionHint });
        } else {
          setAiError({ msg: err instanceof Error ? err.message : 'Voiceover synthesis failed.' });
        }
      } finally {
        setAiBusyLabel(null);
      }
    };
    setAiRetryFn(() => run);
    await run();
  };

  // AI 3: Transcribe Audio Clip to Subtitles
  const handleRunAiTranscribe = async () => {
    const audioClip =
      (selectedClip?.track === 'audio' ? selectedClip : null) ||
      videoState.clips.find((c) => c.track === 'audio' && c.mediaUrl);
    if (!audioClip?.mediaUrl) {
      setAiError({ msg: 'Add or select an Audio clip first to auto-generate subtitles.' });
      return;
    }
    const run = async () => {
      setAiBusyLabel('Transcribing audio into timed subtitles...');
      setAiError(null);
      try {
        let rawCues: { startSec: number; endSec: number; text: string }[] = [];
        try {
          const resp = await fetch(audioClip.mediaUrl!);
          const blob = await resp.blob();
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read audio stream.'));
            reader.readAsDataURL(blob);
          });
          const res = await postAiJson<{
            detectedLang: string;
            cues: { startSec: number; endSec: number; text: string }[];
          }>('/api/ai', {
            action: 'ai-transcribe-subtitles',
            audioBase64: base64,
            mimeType: blob.type || 'audio/wav',
            targetLang: subLang,
          });
          rawCues = res.cues || [];
        } catch (aiErr) {
          if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
            const half = Math.max(1.5, audioClip.durationSec / 2);
            const fallbackLabel =
              subLang === 'ne'
                ? 'अफलाइन सबटाइटल खण्ड'
                : subLang === 'hi'
                ? 'ऑफ़लाइन सबटाइटल खंड'
                : 'Offline Caption Segment';
            rawCues = [
              { startSec: 0, endSec: half, text: `${fallbackLabel} 1` },
              { startSec: half, endSec: Math.max(half + 1.5, audioClip.durationSec), text: `${fallbackLabel} 2` },
            ];
          } else {
            throw aiErr;
          }
        }
        const newCues: SubtitleCue[] = rawCues.map((c) => ({
          id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          startSec: audioClip.startSec + Math.max(0, c.startSec),
          endSec: audioClip.startSec + Math.max(c.startSec + 0.5, c.endSec),
          text: c.text,
          lang: subLang,
        }));
        onChangeVideoState((prev) => ({
          ...prev,
          subtitles: [...prev.subtitles, ...newCues],
        }));
        setLeftTab('text');
      } catch (err) {
        if (err instanceof AiRequestError) {
          setAiError({ msg: err.message, hint: err.actionHint });
        } else {
          setAiError({ msg: err instanceof Error ? err.message : 'Transcription failed.' });
        }
      } finally {
        setAiBusyLabel(null);
      }
    };
    setAiRetryFn(() => run);
    await run();
  };

  // AI 4: Scene & Pacing Suggestions
  const handleRunAiSuggestions = async () => {
    const summary = videoState.clips
      .map((c) => `${c.track}: "${c.name}" (${c.startSec}s - ${(c.startSec + c.durationSec).toFixed(1)}s, filter=${c.filterPreset}, transition=${c.transitionIn})`)
      .join('\n');
    if (!summary) {
      setAiError({ msg: 'Add at least one clip to the timeline before requesting AI suggestions.' });
      return;
    }
    const run = async () => {
      setAiBusyLabel('Analyzing timeline pacing & aesthetics...');
      setAiError(null);
      try {
        try {
          const res = await postAiJson<{
            overallNote: string;
            recommendedTransition: string;
            recommendedFilter: string;
            suggestions: string[];
          }>('/api/ai', {
            action: 'ai-scene-suggest',
            timelineSummary: summary,
            targetLang: aiStoryLang,
          });
          setAiSuggestions(res);
        } catch (aiErr) {
          if (aiErr instanceof AiRequestError && aiErr.code === 'OFFLINE') {
            const totalClips = videoState.clips.length;
            const hasText = videoState.clips.some((c) => c.track === 'text');
            setAiSuggestions({
              overallNote: `Offline Pacing Analysis: ${totalClips} timeline clips detected (${getProjectDurationSec(videoState).toFixed(1)}s total).`,
              recommendedTransition: 'cross-dissolve',
              recommendedFilter: 'warm',
              suggestions: [
                'Use 0.5s cross-dissolve between photo & video clips for smooth motion.',
                hasText
                  ? 'Keep text overlays between 2.5s–4s for comfortable reading pace.'
                  : 'Add an opening title clip on the Text track to boost viewer retention.',
                'Apply Ken Burns slow zoom on static portrait or collage clips.',
              ],
            });
          } else {
            throw aiErr;
          }
        }
      } catch (err) {
        if (err instanceof AiRequestError) {
          setAiError({ msg: err.message, hint: err.actionHint });
        } else {
          setAiError({ msg: err instanceof Error ? err.message : 'AI analysis failed.' });
        }
      } finally {
        setAiBusyLabel(null);
      }
    };
    setAiRetryFn(() => run);
    await run();
  };

  const handleStartExport = async () => {
    setIsExporting(true);
    setExportProgress(0);
    setExportedResult(null);
    try {
      const res = await exportVideoProject(videoState, setExportProgress);
      const url = URL.createObjectURL(res.blob);
      const ext = exportFormatPref === 'mov' && res.extension === 'mp4' ? 'mov' : res.extension;
      setExportedResult({
        url,
        filename: `HereCollage_Video_${videoState.resolution}.${ext}`,
        mimeType: res.mimeType,
      });
    } catch (err) {
      setAiError({
        msg: err instanceof Error ? err.message : 'Video export failed.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const startClipHorizontalDrag = (
    e: React.MouseEvent | React.TouchEvent,
    clip: VideoClip,
    mode: 'move' | 'trim-left' | 'trim-right'
  ) => {
    if (clip.locked) return;
    e.stopPropagation();
    const startX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
    const origStart = clip.startSec;
    const origDur = clip.durationSec;
    const origTrim = clip.trimStartSec;

    const applyMove = (clientX: number) => {
      const dt = (clientX - startX) / timelineZoom;
      if (mode === 'move') {
        updateClip(clip.id, { startSec: Math.max(0, Number((origStart + dt).toFixed(2))) });
      } else if (mode === 'trim-right') {
        updateClip(clip.id, { durationSec: Math.max(0.5, Number((origDur + dt).toFixed(2))) });
      } else {
        const maxShift = origDur - 0.5;
        const shift = Math.max(-origStart, Math.min(maxShift, dt));
        updateClip(clip.id, {
          startSec: Number((origStart + shift).toFixed(2)),
          durationSec: Number((origDur - shift).toFixed(2)),
          trimStartSec: Math.max(0, Number((origTrim + shift * (clip.speed || 1)).toFixed(2))),
        });
      }
    };
    const onMove = (ev: MouseEvent) => applyMove(ev.clientX);
    const onTouchMove = (ev: TouchEvent) => {
      if (ev.touches[0]) applyMove(ev.touches[0].clientX);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onUp);
  };

  return (
    <div
      style={studioBgCss ? { background: studioBgCss } : undefined}
      className="hc-stage flex-1 flex flex-col min-h-0 bg-[#F1F5F9] dark:bg-[#090D16] overflow-hidden overflow-x-hidden"
    >
      {/* Top Video Studio Controls Strip */}
      <div className="hc-panel h-10 sm:h-11 shrink-0 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 px-2 sm:px-3 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            className={`lg:hidden inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
              mobileDrawerOpen
                ? 'hc-accent-soft hc-accent-text'
                : 'hc-soft border-slate-200 dark:border-slate-700'
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span>Tools</span>
          </button>

          <select
            value={videoState.aspectRatio}
            onChange={(e) =>
              onChangeVideoState((p) => ({ ...p, aspectRatio: e.target.value as VideoAspectRatio }))
            }
            className="px-2 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            title="Video Aspect Ratio"
          >
            <option value="16:9">16:9 Landscape</option>
            <option value="9:16">9:16 Reels / TikTok</option>
            <option value="1:1">1:1 Square</option>
            <option value="4:5">4:5 Portrait</option>
          </select>

          <select
            value={videoState.resolution}
            onChange={(e) =>
              onChangeVideoState((p) => ({ ...p, resolution: e.target.value as VideoResolution }))
            }
            className="px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            title="Export Resolution"
          >
            <option value="720p">720p HD</option>
            <option value="1080p">1080p FHD</option>
            <option value="4k">4K UHD</option>
          </select>

          <select
            value={videoState.fps}
            onChange={(e) =>
              onChangeVideoState((p) => ({ ...p, fps: Number(e.target.value) as 24 | 30 | 60 }))
            }
            className="px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            title="Frame Rate"
          >
            <option value={24}>24 FPS</option>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>

          <button
            type="button"
            onClick={() => void handleImportCollageAsScene()}
            className="m3-morph-btn hc-soft inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 hc-accent-text" />
            <span>{tr.videoImportCollageBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleToggleMicRecord()}
            className={`m3-morph-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              isRecordingMic
                ? 'border-red-600 bg-red-600 text-white'
                : 'hc-soft border-slate-200 dark:border-slate-700 hover:opacity-90'
            }`}
          >
            {isRecordingMic ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-rose-600" />}
            <span>{isRecordingMic ? 'Stop Mic' : 'Record Voice'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{tr.videoExportBtn}</span>
          <span className="sm:hidden">{tr.exportBtn}</span>
        </button>
      </div>

      {/* Main Split Workspace: Left Panel + Live Video Monitor */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <AnimatePresence>
          {mobileDrawerOpen && (
            <motion.div
              {...m3DialogOverlay}
              onClick={() => setMobileDrawerOpen(false)}
              className="lg:hidden fixed inset-0 top-12 sm:top-14 z-30 bg-slate-950/40 backdrop-blur-xs"
            />
          )}
        </AnimatePresence>

        {/* Left Drawer: Smooth slide-over on < lg, docked sidebar on lg+ */}
        <aside
          className={`hc-panel bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 min-h-0 max-lg:fixed max-lg:top-12 sm:max-lg:top-14 max-lg:bottom-0 max-lg:left-0 max-lg:z-40 max-lg:w-[min(88vw,310px)] max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-200 max-lg:ease-out lg:static lg:w-68 xl:w-80 lg:shadow-none ${
            mobileDrawerOpen ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full max-lg:pointer-events-none lg:translate-x-0'
          }`}
        >
          <div className="hc-soft lg:hidden px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {tr.videoStudio}
            </span>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="m3-morph-btn p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close Video Tools"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="hc-soft grid grid-cols-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            {(
              [
                ['media', tr.videoTabMedia, Film],
                ['text', tr.videoTabText, Type],
                ['inspector', tr.videoTabInspector, Wand2],
                ['ai', tr.videoTabAi, Sparkles],
              ] as const
            ).map(([id, lbl, Icon]) => {
              const active = leftTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLeftTab(id)}
                  className={`relative py-2.5 px-1 flex flex-col items-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                    active
                      ? 'hc-panel hc-accent-text'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="video-left-tab-bar"
                      transition={M3_SPRING_FAST_SPATIAL}
                      className="hc-accent-bg absolute bottom-0 inset-x-2 h-[3px] rounded-full"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5" />
                  <span className="truncate max-w-full">{lbl}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {aiBusyLabel && (
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>{aiBusyLabel}</span>
              </div>
            )}
            {aiError && (
              <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300 space-y-1">
                <div className="flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{aiError.msg}</p>
                    {aiError.hint && <p className="text-[10px] opacity-85">{aiError.hint}</p>}
                  </div>
                </div>
                {aiRetryFn && (
                  <button
                    type="button"
                    onClick={() => void aiRetryFn()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-red-600 text-white rounded cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            {/* TAB 1: MEDIA & ASSETS */}
            {leftTab === 'media' && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="hc-accent-bg w-full py-2 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 rounded-lg cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{tr.uploadCustomAsset}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="video/mp4,video/quicktime,video/webm,image/*,audio/*"
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length > 0) {
                      const added = await onUploadMediaFiles(files);
                      added.forEach((a) => handleAddMediaClip(a));
                    }
                    e.target.value = '';
                  }}
                />

                {mediaAssets.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Project Media ({mediaAssets.length})
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {mediaAssets.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'text/herecollage-asset',
                              JSON.stringify({
                                mediaId: a.id,
                                title: a.name,
                                url: a.url,
                                kind: a.kind,
                                durationSec: a.durationSec || 5,
                              })
                            );
                          }}
                          onClick={() => handleAddMediaClip(a)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left space-y-1 cursor-grab"
                        >
                          <div className="h-12 w-full rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                            {a.kind === 'image' || a.kind === 'svg' ? (
                              <img src={a.thumbUrl} alt={a.name} className="w-full h-full object-cover" />
                            ) : a.kind === 'video' ? (
                              <Film className="w-4 h-4 text-blue-600" />
                            ) : (
                              <Music className="w-4 h-4 text-emerald-600" />
                            )}
                          </div>
                          <span className="block text-[10px] truncate">{a.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {collagePhotos.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Collage Photos ({collagePhotos.length})
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {collagePhotos.slice(0, 12).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            addClipToTrack('video', {
                              name: p.name,
                              mediaKind: 'image',
                              mediaUrl: p.originalUrl,
                              durationSec: 4,
                              motionPreset: 'ken-burns-in',
                            })
                          }
                          className="h-14 rounded border border-slate-200 dark:border-slate-700 overflow-hidden hover:border-blue-500 cursor-pointer"
                          title={`Add ${p.name} as 4s animated scene`}
                        >
                          <img src={p.thumbUrl} alt={p.name} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Video Overlays &amp; HUD Graphics
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PREMADE_SVG_ASSETS.filter(
                      (a) => a.category === 'video-overlays' || a.category === 'stickers'
                    )
                      .slice(0, 6)
                      .map((ov) => {
                        const url = svgMarkupToDataUrl(ov.svg);
                        return (
                          <button
                            key={ov.id}
                            type="button"
                            onClick={() =>
                              addClipToTrack('overlay', {
                                name: ov.title,
                                mediaKind: 'svg',
                                mediaUrl: url,
                                durationSec: 5,
                                startSec: playheadSec,
                              })
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left space-y-1 cursor-pointer"
                          >
                            <div className="h-10 rounded bg-slate-900 flex items-center justify-center p-1">
                              <img src={url} alt={ov.title} className="max-h-full max-w-full object-contain" />
                            </div>
                            <span className="block text-[10px] truncate">{ov.title}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Gradient Scene Backdrops
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PREMADE_BACKGROUND_PRESETS.slice(0, 4).map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() =>
                          addClipToTrack('video', {
                            name: bg.title,
                            bgGradient: {
                              color1: bg.background.color1 || '#1E293B',
                              color2: bg.background.color2 || '#3B82F6',
                              angle: bg.background.gradientAngle || 135,
                            },
                            durationSec: 4,
                          })
                        }
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left space-y-1 cursor-pointer"
                      >
                        <div className="h-6 rounded" style={{ background: bg.previewCss }} />
                        <span className="block text-[10px] truncate">{bg.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MULTILINGUAL TEXT & SUBTITLES */}
            {leftTab === 'text' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Animated Motion Title
                  </p>
                  <textarea
                    rows={2}
                    value={newTextDraft}
                    onChange={(e) => setNewTextDraft(applyPhoneticOnChange(e.target.value, phoneticMode))}
                    placeholder="Title text (English, नेपाली, हिन्दी)..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                  <MultilingualTextTool
                    value={newTextDraft}
                    onChange={setNewTextDraft}
                    typingMode={phoneticMode}
                    onTypingModeChange={setPhoneticMode}
                    compact
                    t={tr}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addClipToTrack('text', {
                        name: newTextDraft.slice(0, 22) || 'Title',
                        text: newTextDraft,
                        fontFamily: BUILTIN_FONTS[0].family,
                        fontSize: 52,
                        textColor: '#FFFFFF',
                        textBgColor: '#0F172A',
                        textBgOpacity: 65,
                        textAnimation: 'slide-up',
                        startSec: playheadSec,
                        durationSec: 4,
                      });
                    }}
                    className="hc-accent-bg w-full py-2 text-xs font-semibold hover:opacity-90 rounded-lg cursor-pointer"
                  >
                    {tr.videoAddTextBtn}
                  </button>
                </div>

                {/* Synchronized Subtitles */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1">
                      <Subtitles className="w-3.5 h-3.5 text-blue-600" />
                      Subtitles ({videoState.subtitles.length})
                    </span>
                    <select
                      value={subLang}
                      onChange={(e) => setSubLang(e.target.value as 'en' | 'ne' | 'hi')}
                      className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="en">English</option>
                      <option value="ne">नेपाली</option>
                      <option value="hi">हिन्दी</option>
                    </select>
                  </div>

                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={subDraft}
                      onChange={(e) => setSubDraft(applyPhoneticOnChange(e.target.value, phoneticMode))}
                      placeholder="Subtitle at playhead..."
                      className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <button
                      type="button"
                      disabled={!subDraft.trim()}
                      onClick={() => {
                        onChangeVideoState((p) => ({
                          ...p,
                          subtitles: [
                            ...p.subtitles,
                            {
                              id: `sub-${Date.now()}`,
                              startSec: Number(playheadSec.toFixed(2)),
                              endSec: Number((playheadSec + 3).toFixed(2)),
                              text: subDraft.trim(),
                              lang: subLang,
                            },
                          ],
                        }));
                        setSubDraft('');
                      }}
                      className="hc-accent-bg px-2.5 py-1 text-xs font-semibold disabled:opacity-45 rounded cursor-pointer"
                    >
                      {tr.videoAddSubtitleBtn}
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {videoState.subtitles.map((s) => (
                      <div
                        key={s.id}
                        className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                          <span className="tabular-nums">
                            {s.startSec.toFixed(1)}s – {s.endSec.toFixed(1)}s ({s.lang.toUpperCase()})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeVideoState((p) => ({
                                ...p,
                                subtitles: p.subtitles.filter((x) => x.id !== s.id),
                              }))
                            }
                            className="text-red-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          type="text"
                          value={s.text}
                          onChange={(e) =>
                            onChangeVideoState((p) => ({
                              ...p,
                              subtitles: p.subtitles.map((x) =>
                                x.id === s.id ? { ...x, text: e.target.value } : x
                              ),
                            }))
                          }
                          className="w-full px-1.5 py-0.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CLIP INSPECTOR (TRIM, SPEED, KEYFRAMES, CHROMA KEY, GRADING) */}
            {leftTab === 'inspector' && (
              <div className="space-y-3">
                {selectedClip ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {selectedClip.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            addClipToTrack(selectedClip.track, {
                              ...selectedClip,
                              name: `${selectedClip.name} Copy`,
                              startSec: Number((selectedClip.startSec + selectedClip.durationSec).toFixed(2)),
                            })
                          }
                          className="p-1 text-slate-500 hover:opacity-80 cursor-pointer"
                          title={tr.videoDuplicateBtn}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeVideoState((p) => ({
                              ...p,
                              clips: p.clips.filter((c) => c.id !== selectedClip.id),
                            }));
                            setSelectedClipId(null);
                          }}
                          className="p-1 text-red-600 cursor-pointer"
                          title={tr.videoDeleteBtn}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Start (s)
                        <input
                          type="number"
                          min={0}
                          step={0.1}
                          value={selectedClip.startSec}
                          onChange={(e) =>
                            updateClip(selectedClip.id, { startSec: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600 dark:text-slate-300">
                        Duration (s)
                        <input
                          type="number"
                          min={0.5}
                          step={0.1}
                          value={selectedClip.durationSec}
                          onChange={(e) =>
                            updateClip(selectedClip.id, { durationSec: Math.max(0.5, Number(e.target.value) || 1) })
                          }
                          className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
                        />
                      </label>
                    </div>

                    <label className="block text-xs text-slate-600 dark:text-slate-300">
                      Playback Speed ({selectedClip.speed}×)
                      <input
                        type="range"
                        min={0.25}
                        max={4}
                        step={0.25}
                        value={selectedClip.speed}
                        onChange={(e) => updateClip(selectedClip.id, { speed: Number(e.target.value) })}
                        className="studio-slider w-full mt-1"
                      />
                    </label>

                    {(selectedClip.track === 'audio' || selectedClip.mediaKind === 'video') && (
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                        <label className="block text-xs text-slate-600 dark:text-slate-300">
                          Volume ({selectedClip.volume}%)
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={selectedClip.volume}
                            onChange={(e) => updateClip(selectedClip.id, { volume: Number(e.target.value) })}
                            className="studio-slider w-full mt-1"
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[10px]">
                            Fade In ({selectedClip.fadeInSec}s)
                            <input
                              type="range"
                              min={0}
                              max={3}
                              step={0.1}
                              value={selectedClip.fadeInSec}
                              onChange={(e) => updateClip(selectedClip.id, { fadeInSec: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            Fade Out ({selectedClip.fadeOutSec}s)
                            <input
                              type="range"
                              min={0}
                              max={3}
                              step={0.1}
                              value={selectedClip.fadeOutSec}
                              onChange={(e) => updateClip(selectedClip.id, { fadeOutSec: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {selectedClip.track !== 'audio' && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11px]">
                            Transition In
                            <select
                              value={selectedClip.transitionIn}
                              onChange={(e) =>
                                updateClip(selectedClip.id, {
                                  transitionIn: e.target.value as VideoTransitionType,
                                })
                              }
                              className="mt-1 w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option value="none">None</option>
                              <option value="fade">Fade</option>
                              <option value="cross-dissolve">Cross Dissolve</option>
                              <option value="slide-left">Slide Left</option>
                              <option value="slide-right">Slide Right</option>
                              <option value="zoom-in">Zoom In</option>
                              <option value="wipe">Wipe</option>
                            </select>
                          </label>
                          <label className="text-[11px]">
                            Camera Motion
                            <select
                              value={selectedClip.motionPreset}
                              onChange={(e) =>
                                updateClip(selectedClip.id, {
                                  motionPreset: e.target.value as VideoMotionPreset,
                                })
                              }
                              className="mt-1 w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option value="static">Static</option>
                              <option value="ken-burns-in">Ken Burns In</option>
                              <option value="ken-burns-out">Ken Burns Out</option>
                              <option value="pan-left">Pan Left</option>
                              <option value="pan-right">Pan Right</option>
                            </select>
                          </label>
                        </div>

                        <label className="block text-xs">
                          {tr.filterLabel}
                          <select
                            value={selectedClip.filterPreset}
                            onChange={(e) =>
                              updateClip(selectedClip.id, {
                                filterPreset: e.target.value as VideoFilterPreset,
                              })
                            }
                            className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="none">Natural</option>
                            <option value="vivid">Vivid Punch</option>
                            <option value="cinematic">Cinematic Teal</option>
                            <option value="warm">Warm Gold</option>
                            <option value="noir">Noir B&amp;W</option>
                            <option value="vintage">Vintage Film</option>
                            <option value="pastel">Soft Pastel</option>
                          </select>
                        </label>

                        <div className="grid grid-cols-3 gap-1.5">
                          <label className="text-[10px]">
                            {tr.brightnessLabel} ({selectedClip.brightness}%)
                            <input
                              type="range"
                              min={50}
                              max={150}
                              value={selectedClip.brightness}
                              onChange={(e) => updateClip(selectedClip.id, { brightness: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            {tr.contrastLabel} ({selectedClip.contrast}%)
                            <input
                              type="range"
                              min={50}
                              max={150}
                              value={selectedClip.contrast}
                              onChange={(e) => updateClip(selectedClip.id, { contrast: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            {tr.saturationLabel} ({selectedClip.saturation}%)
                            <input
                              type="range"
                              min={0}
                              max={200}
                              value={selectedClip.saturation}
                              onChange={(e) => updateClip(selectedClip.id, { saturation: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                        </div>

                        {/* Position & Scale */}
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[10px]">
                            {tr.positionXLabel} ({Math.round(selectedClip.x * 100)}%)
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.02}
                              value={selectedClip.x}
                              onChange={(e) => updateClip(selectedClip.id, { x: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            {tr.positionYLabel} ({Math.round(selectedClip.y * 100)}%)
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.02}
                              value={selectedClip.y}
                              onChange={(e) => updateClip(selectedClip.id, { y: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            {tr.widthScaleLabel} ({Math.round(selectedClip.widthPct * 100)}%)
                            <input
                              type="range"
                              min={0.15}
                              max={1.4}
                              step={0.02}
                              value={selectedClip.widthPct}
                              onChange={(e) => updateClip(selectedClip.id, { widthPct: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                          <label className="text-[10px]">
                            {tr.opacityLabel} ({selectedClip.opacity}%)
                            <input
                              type="range"
                              min={10}
                              max={100}
                              value={selectedClip.opacity}
                              onChange={(e) => updateClip(selectedClip.id, { opacity: Number(e.target.value) })}
                              className="studio-slider w-full"
                            />
                          </label>
                        </div>

                        {/* Chroma Key / Green Screen */}
                        {selectedClip.track !== 'text' && (
                          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                            <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                              <span>Chroma Key (Green Screen)</span>
                              <input
                                type="checkbox"
                                checked={Boolean(selectedClip.chromaKeyEnabled)}
                                onChange={(e) =>
                                  updateClip(selectedClip.id, { chromaKeyEnabled: e.target.checked })
                                }
                              />
                            </label>
                            {selectedClip.chromaKeyEnabled && (
                              <>
                                <RgbHexColorControl
                                  label="Key Color"
                                  value={selectedClip.chromaKeyColor || '#00FF00'}
                                  onChange={(hex) => updateClip(selectedClip.id, { chromaKeyColor: hex })}
                                />
                                <label className="block text-[10px]">
                                  Tolerance ({selectedClip.chromaKeyTolerance ?? 42})
                                  <input
                                    type="range"
                                    min={10}
                                    max={110}
                                    value={selectedClip.chromaKeyTolerance ?? 42}
                                    onChange={(e) =>
                                      updateClip(selectedClip.id, { chromaKeyTolerance: Number(e.target.value) })
                                    }
                                    className="studio-slider w-full"
                                  />
                                </label>
                              </>
                            )}
                          </div>
                        )}

                        {/* Text Clip Controls */}
                        {selectedClip.track === 'text' && (
                          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                            <textarea
                              rows={2}
                              value={selectedClip.text || ''}
                              onChange={(e) => updateClip(selectedClip.id, { text: e.target.value })}
                              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <select
                              value={selectedClip.fontFamily || allFonts[0]?.family}
                              onChange={(e) => updateClip(selectedClip.id, { fontFamily: e.target.value })}
                              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              {allFonts.map((f) => (
                                <option key={f.id} value={f.family}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={selectedClip.textAnimation || 'none'}
                              onChange={(e) =>
                                updateClip(selectedClip.id, {
                                  textAnimation: e.target.value as VideoClip['textAnimation'],
                                })
                              }
                              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option value="none">No Text Animation</option>
                              <option value="fade">Fade In</option>
                              <option value="slide-up">Slide Up</option>
                              <option value="pop">Bounce Pop</option>
                              <option value="typewriter">Typewriter</option>
                            </select>
                          </div>
                        )}

                        {/* Keyframe Animation Controls */}
                        <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold inline-flex items-center gap-1">
                              <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                              Keyframes ({selectedClip.keyframes.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const offset = Math.max(
                                  0,
                                  Math.min(selectedClip.durationSec, Number((playheadSec - selectedClip.startSec).toFixed(2)))
                                );
                                updateClip(selectedClip.id, {
                                  keyframes: [
                                    ...selectedClip.keyframes,
                                    {
                                      id: `kf-${Date.now()}`,
                                      timeOffsetSec: offset,
                                      x: selectedClip.x,
                                      y: selectedClip.y,
                                      scale: 1,
                                      rotation: selectedClip.rotation,
                                      opacity: selectedClip.opacity,
                                    },
                                  ],
                                });
                              }}
                              className="px-2 py-0.5 text-[10px] font-semibold bg-amber-500 text-white rounded cursor-pointer"
                            >
                              + Add Keyframe
                            </button>
                          </div>
                          {selectedClip.keyframes.map((kf, idx) => (
                            <div key={kf.id} className="flex items-center justify-between gap-1 text-[10px] font-mono bg-white dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                              <span>#{idx + 1} @ {kf.timeOffsetSec.toFixed(1)}s</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateClip(selectedClip.id, {
                                    keyframes: selectedClip.keyframes.filter((k) => k.id !== kf.id),
                                  })
                                }
                                className="text-red-600 cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Click any clip on the timeline below to trim, adjust speed, apply chroma key, color grade, or add keyframes.
                  </p>
                )}
              </div>
            )}

            {/* TAB 4: AI VIDEO STUDIO */}
            {leftTab === 'ai' && (
              <div className="space-y-4">
                {/* AI Video Scene Generator */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    AI Video Storyboard &amp; Scenes
                  </p>
                  <textarea
                    rows={3}
                    value={aiStoryPrompt}
                    onChange={(e) => setAiStoryPrompt(e.target.value)}
                    placeholder="e.g. Himalayan travel montage with golden sunrise, captions, and smooth transitions..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={aiStoryLang}
                      onChange={(e) => setAiStoryLang(e.target.value as 'en' | 'ne' | 'hi')}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="en">English</option>
                      <option value="ne">नेपाली</option>
                      <option value="hi">हिन्दी</option>
                    </select>
                    <select
                      value={aiStoryDuration}
                      onChange={(e) => setAiStoryDuration(Number(e.target.value))}
                      className="px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value={12}>12s Reel</option>
                      <option value={16}>16s Story</option>
                      <option value={24}>24s Promo</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(aiBusyLabel) || !aiStoryPrompt.trim()}
                    onClick={() => void handleRunAiStoryboard()}
                    className="hc-accent-bg w-full py-2 text-xs font-semibold hover:opacity-90 disabled:opacity-45 rounded-lg cursor-pointer"
                  >
                    Generate AI Video Scenes
                  </button>
                </div>

                {/* AI Voiceover Generator */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    AI Voiceover Studio (TTS)
                  </p>
                  <textarea
                    rows={2}
                    value={aiVoiceText}
                    onChange={(e) => setAiVoiceText(applyPhoneticOnChange(e.target.value, phoneticMode))}
                    placeholder="Enter voiceover script (EN / नेपाली / हिन्दी)..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={aiVoiceLang}
                      onChange={(e) => setAiVoiceLang(e.target.value as 'en' | 'ne' | 'hi')}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="en">English</option>
                      <option value="ne">नेपाली</option>
                      <option value="hi">हिन्दी</option>
                    </select>
                    <select
                      value={aiVoiceName}
                      onChange={(e) => setAiVoiceName(e.target.value)}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="Kore">Kore (Clear)</option>
                      <option value="Puck">Puck (Warm)</option>
                      <option value="Charon">Charon (Deep)</option>
                      <option value="Aoede">Aoede (Expressive)</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(aiBusyLabel) || !aiVoiceText.trim()}
                    onClick={() => void handleRunAiVoiceover()}
                    className="w-full py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 rounded-lg cursor-pointer"
                  >
                    Generate AI Voiceover Clip
                  </button>
                </div>

                {/* AI Auto-Subtitles + Scene Suggestions */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <button
                    type="button"
                    disabled={Boolean(aiBusyLabel)}
                    onClick={() => void handleRunAiTranscribe()}
                    className="w-full py-2 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:border-blue-500 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                  >
                    AI Auto-Subtitles from Audio ({subLang.toUpperCase()})
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(aiBusyLabel)}
                    onClick={() => void handleRunAiSuggestions()}
                    className="hc-accent-soft hc-accent-text w-full py-2 px-2.5 text-xs font-semibold border rounded-lg hover:opacity-90 cursor-pointer"
                  >
                    AI Scene &amp; Pacing Suggestions
                  </button>

                  {aiSuggestions && (
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{aiSuggestions.overallNote}</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                        {aiSuggestions.suggestions.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center Live Video Preview Monitor */}
        <div className="flex-1 flex flex-col min-w-0 p-2 sm:p-3 lg:p-4 overflow-hidden">
          <div className="flex-1 flex items-center justify-center min-h-0">
            <canvas
              ref={canvasRef}
              width={previewDims.width}
              height={previewDims.height}
              className="max-w-full max-h-full rounded-xl shadow-2xl ring-1 ring-slate-900/15 dark:ring-white/10 bg-slate-950 object-contain"
            />
          </div>

          {/* Transport Bar */}
          <div className="hc-panel h-auto min-h-[42px] py-1.5 mt-2 sm:mt-3 px-2.5 sm:px-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar shrink-0">
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPlayheadSec(0)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Jump to Start"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="hc-accent-bg p-1.5 sm:p-2 rounded-lg hover:opacity-90 cursor-pointer"
                title={isPlaying ? tr.videoPauseBtn : tr.videoPlayBtn}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setPlayheadSec(totalDuration)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Jump to End"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <span className="ml-1.5 sm:ml-2 font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
                {formatTimecode(playheadSec)} / {formatTimecode(totalDuration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                disabled={!selectedClip}
                onClick={handleSplitAtPlayhead}
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:opacity-80 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                title={tr.videoSplitBtn}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tr.videoSplitBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setMutedPreview((m) => !m)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                title={mutedPreview ? 'Unmute Preview' : 'Mute Preview'}
              >
                {mutedPreview ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setTimelineZoom((z) => Math.max(24, z - 12))}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Zoom Out Timeline"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTimelineZoom((z) => Math.min(140, z + 12))}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Zoom In Timeline"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Multi-Track Timeline */}
      <div className="hc-panel h-44 sm:h-52 xl:h-60 shrink-0 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto relative">
          <div style={{ width: `${Math.max(760, Math.ceil((totalDuration + 4) * timelineZoom) + 120)}px` }} className="min-w-full relative">
            {/* Ruler & Scrubbing Bar */}
            <div className="flex sticky top-0 z-20 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
              <div className="w-[112px] shrink-0 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-r border-slate-200 dark:border-slate-800 sticky left-0 bg-slate-50 dark:bg-slate-900 z-10">
                Tracks
              </div>
              <div
                onMouseDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const updateTime = (clientX: number) => {
                    const sec = Math.max(0, Math.min(totalDuration, (clientX - rect.left) / timelineZoom));
                    setPlayheadSec(Number(sec.toFixed(2)));
                  };
                  updateTime(e.clientX);
                  const onMove = (ev: MouseEvent) => updateTime(ev.clientX);
                  const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
                onTouchStart={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const updateTime = (clientX: number) => {
                    const sec = Math.max(0, Math.min(totalDuration, (clientX - rect.left) / timelineZoom));
                    setPlayheadSec(Number(sec.toFixed(2)));
                  };
                  if (e.touches[0]) updateTime(e.touches[0].clientX);
                  const onTouchMove = (ev: TouchEvent) => {
                    if (ev.touches[0]) updateTime(ev.touches[0].clientX);
                  };
                  const onTouchEnd = () => {
                    window.removeEventListener('touchmove', onTouchMove);
                    window.removeEventListener('touchend', onTouchEnd);
                  };
                  window.addEventListener('touchmove', onTouchMove, { passive: true });
                  window.addEventListener('touchend', onTouchEnd);
                }}
                className="flex-1 h-7 relative cursor-ew-resize select-none"
              >
                {Array.from({ length: Math.ceil(totalDuration + 4) }).map((_, sec) => (
                  <div
                    key={sec}
                    style={{ left: `${sec * timelineZoom}px` }}
                    className="absolute top-0 bottom-0 border-l border-slate-300 dark:border-slate-700 pl-1 text-[9px] font-mono text-slate-500 tabular-nums"
                  >
                    {sec}s
                  </div>
                ))}
              </div>
            </div>

            {/* Playhead Red Needle */}
            <div
              style={{ left: `${112 + playheadSec * timelineZoom}px` }}
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-30 pointer-events-none"
            />

            {/* 4 Synchronized Tracks */}
            {(
              [
                { id: 'video', label: 'Video & Scenes', color: 'bg-blue-600/90 border-blue-400', Icon: Film },
                { id: 'overlay', label: 'Overlays & HUD', color: 'bg-violet-600/90 border-violet-400', Icon: ImageIcon },
                { id: 'text', label: 'Text & Titles', color: 'bg-amber-600/90 border-amber-400', Icon: Type },
                { id: 'audio', label: 'Audio & Voice', color: 'bg-emerald-600/90 border-emerald-400', Icon: Music },
              ] as const
            ).map((trRow) => {
              const TrackIcon = trRow.Icon;
              const clips = videoState.clips.filter((c) => c.track === trRow.id);
              return (
                <div
                  key={trRow.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const rect = e.currentTarget.getBoundingClientRect();
                    const dropSec = Math.max(0, Number(((e.clientX - rect.left - 112) / timelineZoom).toFixed(2)));
                    const rawBg = e.dataTransfer.getData('text/herecollage-bg');
                    if (rawBg) {
                      try {
                        const parsedBg = JSON.parse(rawBg);
                        addClipToTrack('video', {
                          name: 'Backdrop Scene',
                          bgGradient: {
                            color1: parsedBg.color1 || '#1E293B',
                            color2: parsedBg.color2 || '#3B82F6',
                            angle: parsedBg.gradientAngle || 135,
                          },
                          startSec: dropSec,
                          durationSec: 4,
                        });
                      } catch {
                        // Ignore
                      }
                      return;
                    }
                    const rawAsset = e.dataTransfer.getData('text/herecollage-asset');
                    if (rawAsset) {
                      try {
                        const parsed = JSON.parse(rawAsset) as {
                          mediaId?: string;
                          title: string;
                          url: string;
                          kind: MediaAsset['kind'];
                          durationSec?: number;
                        };
                        addClipToTrack(trRow.id, {
                          name: parsed.title,
                          mediaId: parsed.mediaId,
                          mediaKind: parsed.kind,
                          mediaUrl: parsed.url,
                          startSec: dropSec,
                          durationSec: parsed.durationSec || 5,
                        });
                      } catch {
                        // Ignore
                      }
                      return;
                    }
                    const files = Array.from(e.dataTransfer.files);
                    if (files.length > 0) {
                      const uploaded = await onUploadMediaFiles(files);
                      uploaded.forEach((a) => handleAddMediaClip(a, trRow.id, dropSec));
                    }
                  }}
                  className="flex h-10 sm:h-11 border-b border-slate-200 dark:border-slate-800 relative"
                >
                  <div className="w-[112px] shrink-0 px-2 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-slate-50/90 dark:bg-slate-900/90 border-r border-slate-200 dark:border-slate-800 sticky left-0 z-10">
                    <TrackIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{trRow.label}</span>
                  </div>
                  <div className="flex-1 relative">
                    {clips.map((clip) => {
                      const isSel = selectedClipId === clip.id;
                      const leftPx = clip.startSec * timelineZoom;
                      const widthPx = Math.max(28, clip.durationSec * timelineZoom);
                      return (
                        <div
                          key={clip.id}
                          style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                          onMouseDown={(e) => {
                            setSelectedClipId(clip.id);
                            setLeftTab('inspector');
                            startClipHorizontalDrag(e, clip, 'move');
                          }}
                          onTouchStart={(e) => {
                            setSelectedClipId(clip.id);
                            setLeftTab('inspector');
                            startClipHorizontalDrag(e, clip, 'move');
                          }}
                          className={`absolute top-1 sm:top-1.5 bottom-1 sm:bottom-1.5 rounded-md border text-white px-2 flex items-center justify-between text-[10px] font-semibold cursor-grab select-none overflow-hidden ${trRow.color} ${
                            isSel ? 'ring-2 ring-white shadow-md z-10' : 'opacity-90 hover:opacity-100'
                          }`}
                        >
                          <div
                            onMouseDown={(e) => startClipHorizontalDrag(e, clip, 'trim-left')}
                            onTouchStart={(e) => startClipHorizontalDrag(e, clip, 'trim-left')}
                            className="w-2 h-full absolute left-0 top-0 cursor-ew-resize bg-black/25 hover:bg-white/40"
                            title="Trim Start"
                          />
                          <span className="truncate pl-1">{clip.name}</span>
                          <span className="font-mono text-[9px] opacity-85 shrink-0 pl-1 tabular-nums">
                            {clip.durationSec.toFixed(1)}s
                          </span>
                          <div
                            onMouseDown={(e) => startClipHorizontalDrag(e, clip, 'trim-right')}
                            onTouchStart={(e) => startClipHorizontalDrag(e, clip, 'trim-right')}
                            className="w-2 h-full absolute right-0 top-0 cursor-ew-resize bg-black/25 hover:bg-white/40"
                            title="Trim End"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Video Export Modal */}
      <AnimatePresence>
      {exportOpen && (
        <motion.div
          {...m3DialogOverlay}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
        >
          <motion.div
            {...m3DialogSurface}
            className="hc-panel m3-modal-surface w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-[28px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {tr.videoExportBtn} ({videoState.resolution.toUpperCase()} · {videoState.fps} FPS)
              </h3>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setExportOpen(false)}
                className="m3-morph-btn p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['mp4', 'mov'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportFormatPref(fmt)}
                  className={`m3-morph-btn py-2 px-3 border text-xs font-semibold uppercase cursor-pointer ${
                    exportFormatPref === fmt
                      ? 'hc-accent-soft hc-accent-text'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {fmt} Container
                </button>
              ))}
            </div>

            {isExporting && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span>Rendering high-quality frames &amp; audio mix...</span>
                  <span>{exportProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="hc-accent-bg h-full transition-all"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}

            {exportedResult && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Render Complete ({exportedResult.mimeType})
                </p>
                <a
                  href={exportedResult.url}
                  download={exportedResult.filename}
                  className="m3-morph-btn w-full py-2 px-3 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {exportedResult.filename}</span>
                </a>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-1">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setExportOpen(false)}
                className="m3-morph-btn px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {tr.close}
              </button>
              <button
                type="button"
                disabled={isExporting || videoState.clips.length === 0}
                onClick={() => void handleStartExport()}
                className="m3-morph-btn hc-accent-bg px-4 py-2 text-xs font-semibold hover:opacity-90 disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isExporting ? 'Rendering...' : tr.videoExportBtn}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
