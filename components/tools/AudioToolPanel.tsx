'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Download,
  Loader2,
  Mic,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sliders,
  Square,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import { MediaAsset } from '@/lib/types';
import {
  AudioFxParams,
  DEFAULT_AUDIO_FX,
  SynthPresetId,
  audioBufferToWavBlob,
  renderMasteredAudioBuffer,
  synthesizeStudioAudioBuffer,
} from '@/lib/pro-tools-engine';
import { uid } from '@/lib/collage-engine';

interface AudioToolPanelProps {
  mediaAssets: MediaAsset[];
  onAddMediaAsset: (asset: MediaAsset) => void;
  onToast: (msg: string, type?: 'info' | 'error') => void;
}

const SYNTH_PRESETS: { id: SynthPresetId; label: string; desc: string }[] = [
  { id: 'lofi-chord', label: 'Lo-Fi Warm Chords', desc: 'Chill Rhodes-like loop' },
  { id: 'podcast-jingle', label: 'Podcast Intro Jingle', desc: 'Clean bright opener' },
  { id: 'ambient-pad', label: 'Cinematic Ambient Pad', desc: 'Atmospheric drone' },
  { id: 'synth-pulse', label: 'Upbeat Synth Pulse', desc: 'Energetic reel groove' },
  { id: 'metronome-groove', label: 'Studio Beat Click', desc: 'Crisp rhythm pulse' },
];

export default function AudioToolPanel({
  mediaAssets,
  onAddMediaAsset,
  onToast,
}: AudioToolPanelProps) {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [trackTitle, setTrackTitle] = useState('Studio Synth Loop');
  const [fx, setFx] = useState<AudioFxParams>(DEFAULT_AUDIO_FX);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [synthBpm, setSynthBpm] = useState(104);
  const [synthDuration, setSynthDuration] = useState(8);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const liveGainRef = useRef<GainNode | null>(null);
  const liveBassRef = useRef<BiquadFilterNode | null>(null);
  const liveMidRef = useRef<BiquadFilterNode | null>(null);
  const liveTrebleRef = useRef<BiquadFilterNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartWallRef = useRef(0);
  const playDurationRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const audioAssets = mediaAssets.filter((m) => m.kind === 'audio');

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // Ignore already stopped
      }
      activeSourceRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  // Load default Lo-Fi track on first mount so waveform & playback work immediately
  useEffect(() => {
    let cancelled = false;
    void synthesizeStudioAudioBuffer('lofi-chord', 8, 104).then((buf) => {
      if (!cancelled) {
        setAudioBuffer((prev) => prev || buf);
      }
    });
    return () => {
      cancelled = true;
      stopPlayback();
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopPlayback]);

  // Live EQ / Gain / Rate updates while playing
  useEffect(() => {
    if (liveGainRef.current) liveGainRef.current.gain.value = fx.gain;
    if (liveBassRef.current) liveBassRef.current.gain.value = fx.bassDb;
    if (liveMidRef.current) liveMidRef.current.gain.value = fx.midDb;
    if (liveTrebleRef.current) liveTrebleRef.current.gain.value = fx.trebleDb;
    if (activeSourceRef.current) {
      activeSourceRef.current.playbackRate.value = fx.playbackRate;
    }
  }, [fx.gain, fx.bassDb, fx.midDb, fx.trebleDb, fx.playbackRate]);

  // Draw crisp waveform + trim region + playhead
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle background grid
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    if (!audioBuffer) return;

    const data = audioBuffer.getChannelData(0);
    const barCount = Math.floor(w / 4);
    const step = Math.max(1, Math.floor(data.length / barCount));

    const trimX1 = fx.trimStartRatio * w;
    const trimX2 = fx.trimEndRatio * w;

    // Dim trimmed-out sections
    ctx.fillStyle = 'rgba(2,6,23,0.6)';
    ctx.fillRect(0, 0, trimX1, h);
    ctx.fillRect(trimX2, 0, w - trimX2, h);

    for (let i = 0; i < barCount; i++) {
      let peak = 0;
      const startIdx = i * step;
      for (let j = 0; j < step; j++) {
        const val = Math.abs(data[startIdx + j] || 0);
        if (val > peak) peak = val;
      }
      const x = i * 4;
      const inTrim = x >= trimX1 && x <= trimX2;
      const barH = Math.max(3, peak * fx.gain * (h * 0.82));
      ctx.fillStyle = inTrim
        ? x / w <= playProgress && isPlaying
          ? '#38BDF8'
          : '#60A5FA'
        : '#475569';
      ctx.fillRect(x, (h - barH) / 2, 2.5, barH);
    }

    // Trim bracket lines
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(trimX1, 0);
    ctx.lineTo(trimX1, h);
    ctx.moveTo(trimX2, 0);
    ctx.lineTo(trimX2, h);
    ctx.stroke();

    // Playhead
    const headX = Math.max(trimX1, Math.min(trimX2, playProgress * w));
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX, 0);
    ctx.lineTo(headX, h);
    ctx.stroke();
  }, [audioBuffer, fx.trimStartRatio, fx.trimEndRatio, fx.gain, playProgress, isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (!audioBuffer) return;

    const ctx = getAudioCtx();
    const startSec = fx.trimStartRatio * audioBuffer.duration;
    const endSec = fx.trimEndRatio * audioBuffer.duration;
    const durSec = Math.max(0.1, endSec - startSec);

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.playbackRate.value = fx.playbackRate;

    const bass = ctx.createBiquadFilter();
    bass.type = 'lowshelf';
    bass.frequency.value = 180;
    bass.gain.value = fx.bassDb;

    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1200;
    mid.gain.value = fx.midDb;

    const treble = ctx.createBiquadFilter();
    treble.type = 'highshelf';
    treble.frequency.value = 4500;
    treble.gain.value = fx.trebleDb;

    const gainNode = ctx.createGain();
    gainNode.gain.value = fx.gain;

    src.connect(bass);
    bass.connect(mid);
    mid.connect(treble);

    if (fx.echoMix > 0.02) {
      const dry = ctx.createGain();
      dry.gain.value = 1 - fx.echoMix * 0.35;
      const wet = ctx.createGain();
      wet.gain.value = fx.echoMix;
      const delay = ctx.createDelay(1);
      delay.delayTime.value = fx.echoDelaySec;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      treble.connect(dry);
      dry.connect(gainNode);
      treble.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(gainNode);
    } else {
      treble.connect(gainNode);
    }

    gainNode.connect(ctx.destination);
    liveGainRef.current = gainNode;
    liveBassRef.current = bass;
    liveMidRef.current = mid;
    liveTrebleRef.current = treble;
    activeSourceRef.current = src;

    playStartWallRef.current = performance.now();
    playDurationRef.current = durSec / fx.playbackRate;
    setIsPlaying(true);

    src.onended = () => {
      stopPlayback();
      setPlayProgress(fx.trimStartRatio);
    };

    src.start(0, startSec, durSec);

    const tick = () => {
      const elapsed = (performance.now() - playStartWallRef.current) / 1000;
      const frac = Math.min(1, elapsed / Math.max(0.05, playDurationRef.current));
      setPlayProgress(fx.trimStartRatio + frac * (fx.trimEndRatio - fx.trimStartRatio));
      if (frac < 1 && activeSourceRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const decodeAudioBlob = async (blob: Blob, name: string) => {
    stopPlayback();
    setIsGenerating(true);
    try {
      const ctx = getAudioCtx();
      const arr = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      setAudioBuffer(decoded);
      setTrackTitle(name.replace(/\.[^.]+$/, ''));
      setFx(DEFAULT_AUDIO_FX);
      setPlayProgress(0);
      onToast(`Loaded audio "${name}" (${decoded.duration.toFixed(1)}s).`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to decode audio file.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateSynth = async (preset: SynthPresetId, label: string) => {
    stopPlayback();
    setIsGenerating(true);
    try {
      const buf = await synthesizeStudioAudioBuffer(preset, synthDuration, synthBpm);
      setAudioBuffer(buf);
      setTrackTitle(label);
      setPlayProgress(0);
      onToast(`Synthesized "${label}" (${synthDuration}s · ${synthBpm} BPM).`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Audio synthesis failed.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleMicRecord = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      onToast('Microphone capture is not supported in this browser.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      setRecordSeconds(0);
      setIsRecording(true);

      recTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);

      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const recordedBlob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        void decodeAudioBlob(recordedBlob, `Mic Recording ${new Date().toLocaleTimeString()}`);
      };
      mr.start();
    } catch {
      setIsRecording(false);
      onToast('Microphone permission denied or unavailable.', 'error');
    }
  };

  const handleExportMasterWav = async (sendToStudio: boolean) => {
    if (!audioBuffer) return;
    setIsExporting(true);
    try {
      const rendered = await renderMasteredAudioBuffer(audioBuffer, fx);
      const wavBlob = audioBufferToWavBlob(rendered);
      const url = URL.createObjectURL(wavBlob);
      const cleanName = `${trackTitle.replace(/[^\w\- ]+/g, '').trim() || 'audio-mix'}.wav`;

      if (sendToStudio) {
        onAddMediaAsset({
          id: uid('aud'),
          name: cleanName,
          kind: 'audio',
          mimeType: 'audio/wav',
          size: wavBlob.size,
          url,
          thumbUrl: '',
          durationSec: rendered.duration,
          blob: wavBlob,
        });
        onToast(`Added "${cleanName}" (${rendered.duration.toFixed(1)}s) to Video & Studio Media.`);
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = cleanName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        onToast(`Exported mastered "${cleanName}" (WAV PCM 16-bit).`);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'WAV export failed.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const totalDur = audioBuffer ? audioBuffer.duration : 0;
  const trimmedDur = totalDur * (fx.trimEndRatio - fx.trimStartRatio) / Math.max(0.5, fx.playbackRate);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left/Main Deck: Waveform + Synth + Recorder */}
      <div className="xl:col-span-8 space-y-4">
        <div className="hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hc-accent-soft w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                <AudioWaveform className="w-5 h-5 hc-accent-text" />
              </div>
              <div className="min-w-0">
                <input
                  type="text"
                  value={trackTitle}
                  onChange={(e) => setTrackTitle(e.target.value)}
                  className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none truncate max-w-xs"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {audioBuffer
                    ? `${totalDur.toFixed(2)}s source · ${trimmedDur.toFixed(2)}s mastered · ${audioBuffer.sampleRate} Hz`
                    : 'Ready to load or synthesize audio'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void decodeAudioBlob(f, f.name);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="m3-morph-btn hc-soft border inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Audio</span>
              </button>
              <button
                type="button"
                onClick={() => void handleToggleMicRecord()}
                className={`m3-morph-btn border inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer ${
                  isRecording
                    ? 'bg-red-600 text-white border-red-600'
                    : 'hc-soft text-slate-800 dark:text-slate-100'
                }`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span className="tabular-nums">
                  {isRecording ? `Stop (${recordSeconds}s)` : 'Record Mic'}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive Waveform Canvas */}
          <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 relative">
            <canvas ref={canvasRef} width={960} height={190} className="w-full h-40 sm:h-48 block" />
            {isGenerating && (
              <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center gap-2 text-xs font-semibold text-white">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing audio buffer...</span>
              </div>
            )}
          </div>

          {/* Transport + Export Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={!audioBuffer}
                className="m3-morph-btn hc-accent-bg inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Play Master'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFx(DEFAULT_AUDIO_FX);
                  onToast('Reset audio EQ & FX.');
                }}
                className="m3-morph-btn hc-soft border inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset FX</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!audioBuffer || isExporting}
                onClick={() => void handleExportMasterWav(true)}
                className="m3-morph-btn hc-accent-soft border inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Music2 className="w-3.5 h-3.5 hc-accent-text" />
                <span>Send to Video Studio</span>
              </button>
              <button
                type="button"
                disabled={!audioBuffer || isExporting}
                onClick={() => void handleExportMasterWav(false)}
                className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>Export WAV</span>
              </button>
            </div>
          </div>
        </div>

        {/* Built-in Studio Sound Generator + Loaded Audio Library */}
        <div className="hc-panel border rounded-[24px] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Wand2 className="w-4 h-4 hc-accent-text" />
              <span>Studio Synth &amp; Backing Track Generator</span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 tabular-nums text-slate-600 dark:text-slate-300">
                <span>BPM</span>
                <input
                  type="number"
                  min={60}
                  max={180}
                  value={synthBpm}
                  onChange={(e) => setSynthBpm(Number(e.target.value) || 100)}
                  className="w-16 px-2 py-1 rounded-lg hc-soft border text-xs font-mono"
                />
              </label>
              <label className="flex items-center gap-1.5 tabular-nums text-slate-600 dark:text-slate-300">
                <span>Length (s)</span>
                <input
                  type="number"
                  min={2}
                  max={24}
                  value={synthDuration}
                  onChange={(e) => setSynthDuration(Math.max(2, Math.min(24, Number(e.target.value) || 8)))}
                  className="w-14 px-2 py-1 rounded-lg hc-soft border text-xs font-mono"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SYNTH_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => void handleGenerateSynth(p.id, p.label)}
                className="m3-morph-tile hc-soft border p-3 rounded-2xl text-left hover:border-blue-400 transition-colors cursor-pointer"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{p.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{p.desc}</p>
              </button>
            ))}
          </div>

          {audioAssets.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Project Audio Clips ({audioAssets.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {audioAssets.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      if (a.blob) void decodeAudioBlob(a.blob, a.name);
                      else {
                        void fetch(a.url)
                          .then((r) => r.blob())
                          .then((b) => decodeAudioBlob(b, a.name));
                      }
                    }}
                    className="m3-morph-btn hc-soft border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    {a.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Mastering Rack: Trim, EQ, Speed, Echo, Fades */}
      <div className="xl:col-span-4 hc-panel border rounded-[24px] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
          <Sliders className="w-4 h-4 hc-accent-text" />
          <span>Mastering EQ, Trim &amp; FX</span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium mb-1">
              <span className="inline-flex items-center gap-1"><Scissors className="w-3.5 h-3.5" /> Trim Start</span>
              <span className="font-mono tabular-nums">{(fx.trimStartRatio * totalDur).toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0, fx.trimEndRatio - 0.08)}
              step={0.01}
              value={fx.trimStartRatio}
              onChange={(e) => setFx((p) => ({ ...p, trimStartRatio: Number(e.target.value) }))}
              className="w-full studio-slider"
            />
          </div>

          <div>
            <div className="flex justify-between font-medium mb-1">
              <span>Trim End</span>
              <span className="font-mono tabular-nums">{(fx.trimEndRatio * totalDur).toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={Math.min(1, fx.trimStartRatio + 0.08)}
              max={1}
              step={0.01}
              value={fx.trimEndRatio}
              onChange={(e) => setFx((p) => ({ ...p, trimEndRatio: Number(e.target.value) }))}
              className="w-full studio-slider"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className="inline-flex items-center gap-1"><Volume2 className="w-3.5 h-3.5" /> Output Gain</span>
                <span className="font-mono tabular-nums">{Math.round(fx.gain * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={2}
                step={0.05}
                value={fx.gain}
                onChange={(e) => setFx((p) => ({ ...p, gain: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Speed / Pitch</span>
                <span className="font-mono tabular-nums">{fx.playbackRate.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.05}
                value={fx.playbackRate}
                onChange={(e) => setFx((p) => ({ ...p, playbackRate: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">3-Band Parametric EQ</p>
            {[
              { key: 'bassDb' as const, label: 'Bass (180 Hz)' },
              { key: 'midDb' as const, label: 'Mid (1.2 kHz)' },
              { key: 'trebleDb' as const, label: 'Treble (4.5 kHz)' },
            ].map((band) => (
              <div key={band.key}>
                <div className="flex justify-between font-medium mb-1">
                  <span>{band.label}</span>
                  <span className="font-mono tabular-nums">{fx[band.key] > 0 ? `+${fx[band.key]}` : fx[band.key]} dB</span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={1}
                  value={fx[band.key]}
                  onChange={(e) => setFx((p) => ({ ...p, [band.key]: Number(e.target.value) }))}
                  className="w-full studio-slider"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between font-medium mb-1">
                  <span>Fade In</span>
                  <span className="font-mono tabular-nums">{fx.fadeInSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.1}
                  value={fx.fadeInSec}
                  onChange={(e) => setFx((p) => ({ ...p, fadeInSec: Number(e.target.value) }))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between font-medium mb-1">
                  <span>Fade Out</span>
                  <span className="font-mono tabular-nums">{fx.fadeOutSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.1}
                  value={fx.fadeOutSec}
                  onChange={(e) => setFx((p) => ({ ...p, fadeOutSec: Number(e.target.value) }))}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Studio Echo / Space</span>
                <span className="font-mono tabular-nums">{Math.round(fx.echoMix * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.75}
                step={0.05}
                value={fx.echoMix}
                onChange={(e) => setFx((p) => ({ ...p, echoMix: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
