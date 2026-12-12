/**
 * Client-side processing engine for HereCollage's 14 Pro Creative Tools:
 * Audio Synth & WAV FX Mastering, Core Edit Pipeline, Palette & Scope Analysis,
 * Halftone/Glitch/Duotone Pixel FX, 3D Perspective Mockup, Carousel Slicer,
 * Seamless SVG Pattern Lab, and Vector Craft SVG Builder.
 */

export type SynthPresetId = 'lofi-chord' | 'podcast-jingle' | 'ambient-pad' | 'synth-pulse' | 'metronome-groove';

export interface AudioFxParams {
  trimStartRatio: number; // 0..0.95
  trimEndRatio: number; // 0.05..1
  gain: number; // 0.1..2.0
  playbackRate: number; // 0.5..2.0
  bassDb: number; // -15..15
  midDb: number; // -15..15
  trebleDb: number; // -15..15
  fadeInSec: number; // 0..5
  fadeOutSec: number; // 0..5
  echoMix: number; // 0..0.75
  echoDelaySec: number; // 0.08..0.6
}

export const DEFAULT_AUDIO_FX: AudioFxParams = {
  trimStartRatio: 0,
  trimEndRatio: 1,
  gain: 1,
  playbackRate: 1,
  bassDb: 0,
  midDb: 0,
  trebleDb: 0,
  fadeInSec: 0.15,
  fadeOutSec: 0.35,
  echoMix: 0,
  echoDelaySec: 0.24,
};

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function synthesizeStudioAudioBuffer(
  preset: SynthPresetId,
  durationSec = 8,
  bpm = 100
): Promise<AudioBuffer> {
  const sampleRate = 44100;
  const offline = new OfflineAudioContext(2, Math.floor(sampleRate * durationSec), sampleRate);

  const master = offline.createGain();
  master.gain.value = 0.72;
  master.connect(offline.destination);

  const beatSec = 60 / Math.max(60, Math.min(180, bpm));

  const scheduleTone = (
    freq: number,
    start: number,
    len: number,
    type: OscillatorType,
    peak: number,
    panVal = 0
  ) => {
    const osc = offline.createOscillator();
    const g = offline.createGain();
    const pan = offline.createStereoPanner();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    pan.pan.value = panVal;

    const attack = Math.min(0.06, len * 0.2);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + len);

    osc.connect(g);
    g.connect(pan);
    pan.connect(master);
    osc.start(start);
    osc.stop(start + len + 0.02);
  };

  if (preset === 'lofi-chord') {
    const chords = [
      [220, 261.63, 329.63, 392.0], // Am7
      [174.61, 220, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
    ];
    let step = 0;
    for (let t = 0; t < durationSec - 0.1; t += beatSec * 2) {
      const chord = chords[step % chords.length];
      chord.forEach((f, idx) =>
        scheduleTone(f, t + idx * 0.025, beatSec * 1.9, idx % 2 === 0 ? 'triangle' : 'sine', 0.14, (idx - 1.5) * 0.22)
      );
      step++;
    }
  } else if (preset === 'podcast-jingle') {
    const motif = [261.63, 329.63, 392.0, 523.25, 392.0, 440.0, 523.25, 659.25];
    let idx = 0;
    for (let t = 0; t < durationSec - 0.1; t += beatSec * 0.5) {
      const f = motif[idx % motif.length];
      scheduleTone(f, t, beatSec * 0.45, 'triangle', 0.22, idx % 2 === 0 ? -0.18 : 0.18);
      if (idx % 4 === 0) scheduleTone(f * 0.5, t, beatSec * 1.4, 'sine', 0.2, 0);
      idx++;
    }
  } else if (preset === 'ambient-pad') {
    const notes = [130.81, 196.0, 246.94, 293.66, 329.63];
    notes.forEach((f, idx) => {
      scheduleTone(f, 0.05 + idx * 0.15, durationSec - 0.2, 'sine', 0.14, (idx - 2) * 0.25);
    });
  } else if (preset === 'synth-pulse') {
    const bass = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98];
    let step = 0;
    for (let t = 0; t < durationSec - 0.05; t += beatSec * 0.5) {
      const f = bass[step % bass.length];
      scheduleTone(f, t, beatSec * 0.35, 'sawtooth', 0.12, 0);
      if (step % 2 === 1) scheduleTone(f * 2, t, beatSec * 0.25, 'square', 0.08, 0.25);
      step++;
    }
  } else {
    // metronome-groove
    let step = 0;
    for (let t = 0; t < durationSec - 0.05; t += beatSec) {
      const accent = step % 4 === 0;
      scheduleTone(accent ? 880 : 520, t, 0.09, 'triangle', accent ? 0.35 : 0.2, 0);
      if (step % 2 === 0) scheduleTone(90, t, 0.14, 'sine', 0.35, 0);
      step++;
    }
  }

  return offline.startRendering();
}

export async function renderMasteredAudioBuffer(
  source: AudioBuffer,
  fx: AudioFxParams
): Promise<AudioBuffer> {
  const startSample = Math.floor(Math.max(0, Math.min(0.95, fx.trimStartRatio)) * source.length);
  const endSample = Math.floor(Math.max(fx.trimStartRatio + 0.05, Math.min(1, fx.trimEndRatio)) * source.length);
  const trimmedLen = Math.max(1024, endSample - startSample);
  const rate = Math.max(0.5, Math.min(2, fx.playbackRate));
  const outDuration = trimmedLen / source.sampleRate / rate;

  const offline = new OfflineAudioContext(
    Math.min(2, source.numberOfChannels),
    Math.max(1024, Math.ceil(outDuration * source.sampleRate)),
    source.sampleRate
  );

  // Extract trimmed sub-buffer
  const trimmed = offline.createBuffer(source.numberOfChannels, trimmedLen, source.sampleRate);
  for (let c = 0; c < source.numberOfChannels; c++) {
    const srcData = source.getChannelData(c);
    const dstData = trimmed.getChannelData(c);
    dstData.set(srcData.subarray(startSample, endSample));
  }

  const bufferSrc = offline.createBufferSource();
  bufferSrc.buffer = trimmed;
  bufferSrc.playbackRate.value = rate;

  const bass = offline.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 180;
  bass.gain.value = fx.bassDb;

  const mid = offline.createBiquadFilter();
  mid.type = 'peaking';
  mid.frequency.value = 1200;
  mid.Q.value = 1;
  mid.gain.value = fx.midDb;

  const treble = offline.createBiquadFilter();
  treble.type = 'highshelf';
  treble.frequency.value = 4500;
  treble.gain.value = fx.trebleDb;

  const masterGain = offline.createGain();
  const fadeIn = Math.min(outDuration * 0.45, Math.max(0, fx.fadeInSec));
  const fadeOut = Math.min(outDuration * 0.45, Math.max(0, fx.fadeOutSec));
  masterGain.gain.setValueAtTime(fadeIn > 0.02 ? 0.001 : fx.gain, 0);
  if (fadeIn > 0.02) {
    masterGain.gain.linearRampToValueAtTime(fx.gain, fadeIn);
  } else {
    masterGain.gain.setValueAtTime(fx.gain, 0);
  }
  if (fadeOut > 0.02 && outDuration > fadeOut) {
    masterGain.gain.setValueAtTime(fx.gain, outDuration - fadeOut);
    masterGain.gain.linearRampToValueAtTime(0.001, outDuration);
  }

  bufferSrc.connect(bass);
  bass.connect(mid);
  mid.connect(treble);

  if (fx.echoMix > 0.01) {
    const dryGain = offline.createGain();
    dryGain.gain.value = 1 - fx.echoMix * 0.35;
    const wetGain = offline.createGain();
    wetGain.gain.value = fx.echoMix;
    const delay = offline.createDelay(1.0);
    delay.delayTime.value = fx.echoDelaySec;
    const feedback = offline.createGain();
    feedback.gain.value = 0.35;

    treble.connect(dryGain);
    dryGain.connect(masterGain);

    treble.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(masterGain);
  } else {
    treble.connect(masterGain);
  }

  masterGain.connect(offline.destination);
  bufferSrc.start(0);
  return offline.startRendering();
}

export interface CoreEditParams {
  exposure: number; // -100..100
  contrast: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  vibrance: number; // -100..100
  temperature: number; // -100..100
  tint: number; // -100..100
  clarity: number; // 0..100
  vignette: number; // 0..100
  grain: number; // 0..100
  fade: number; // 0..100
  sepia: number; // 0..100
  straightenDeg: number; // -45..45
  rotate90Count: number; // 0..3
  flipH: boolean;
  flipV: boolean;
  aspectRatio: 'free' | '1:1' | '16:9' | '4:5' | '3:2';
}

export const DEFAULT_CORE_EDIT: CoreEditParams = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  vibrance: 0,
  temperature: 0,
  tint: 0,
  clarity: 0,
  vignette: 0,
  grain: 0,
  fade: 0,
  sepia: 0,
  straightenDeg: 0,
  rotate90Count: 0,
  flipH: false,
  flipV: false,
  aspectRatio: 'free',
};

export function renderCoreEditCanvas(
  img: HTMLImageElement,
  params: CoreEditParams,
  maxDim = 1280
): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width || 800;
  const natH = img.naturalHeight || img.height || 600;
  const quarterTurns = ((params.rotate90Count % 4) + 4) % 4;
  const rotW = quarterTurns % 2 === 1 ? natH : natW;
  const rotH = quarterTurns % 2 === 1 ? natW : natH;

  let cropW = rotW;
  let cropH = rotH;
  if (params.aspectRatio !== 'free') {
    const [rw, rh] = params.aspectRatio.split(':').map(Number);
    const targetRatio = rw / rh;
    if (rotW / rotH > targetRatio) {
      cropW = Math.round(rotH * targetRatio);
      cropH = rotH;
    } else {
      cropW = rotW;
      cropH = Math.round(rotW / targetRatio);
    }
  }

  const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const outW = Math.max(32, Math.round(cropW * scale));
  const outH = Math.max(32, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  const rad = ((quarterTurns * 90 + params.straightenDeg) * Math.PI) / 180;
  // Auto-zoom slightly when straightening so corners do not clip empty background
  const zoomCompensate = 1 + Math.abs(Math.sin((params.straightenDeg * Math.PI) / 180)) * 0.72;
  ctx.rotate(rad);
  ctx.scale((params.flipH ? -1 : 1) * zoomCompensate, (params.flipV ? -1 : 1) * zoomCompensate);

  const brightness = Math.max(20, 100 + params.exposure * 0.75);
  const contrast = Math.max(20, 100 + params.contrast * 0.75);
  const sat = Math.max(0, 100 + params.vibrance * 0.85);
  ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${sat}%) sepia(${params.sepia}%)`;

  const drawW = natW * scale;
  const drawH = natH * scale;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  ctx.filter = 'none';

  const needsPixelPass =
    params.temperature !== 0 ||
    params.tint !== 0 ||
    params.highlights !== 0 ||
    params.shadows !== 0 ||
    params.fade > 0 ||
    params.grain > 0 ||
    params.clarity > 0;

  if (needsPixelPass) {
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const data = imgData.data;
    const tempShift = params.temperature * 0.65;
    const tintShift = params.tint * 0.5;
    const shadowBoost = params.shadows * 0.55;
    const hiBoost = params.highlights * 0.55;
    const fadeAmt = (params.fade / 100) * 34;
    const grainAmt = (params.grain / 100) * 38;
    const clarityFactor = 1 + (params.clarity / 100) * 0.35;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      r += tempShift;
      b -= tempShift;
      g += tintShift;

      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (luma < 0.45 && shadowBoost !== 0) {
        const w = (0.45 - luma) / 0.45;
        const delta = shadowBoost * w;
        r += delta;
        g += delta;
        b += delta;
      } else if (luma > 0.55 && hiBoost !== 0) {
        const w = (luma - 0.55) / 0.45;
        const delta = hiBoost * w;
        r += delta;
        g += delta;
        b += delta;
      }

      if (clarityFactor !== 1) {
        r = 128 + (r - 128) * clarityFactor;
        g = 128 + (g - 128) * clarityFactor;
        b = 128 + (b - 128) * clarityFactor;
      }

      if (fadeAmt > 0) {
        r = Math.max(fadeAmt, r);
        g = Math.max(fadeAmt, g);
        b = Math.max(fadeAmt, b);
      }

      if (grainAmt > 0) {
        const noise = (((i * 1103515245 + 12345) & 0xff) / 255 - 0.5) * grainAmt;
        r += noise;
        g += noise;
        b += noise;
      }

      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }
    ctx.putImageData(imgData, 0, 0);
  }

  if (params.vignette > 0) {
    const grad = ctx.createRadialGradient(
      outW / 2,
      outH / 2,
      Math.min(outW, outH) * 0.25,
      outW / 2,
      outH / 2,
      Math.hypot(outW, outH) * 0.55
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(5,8,16,${Math.min(0.85, (params.vignette / 100) * 0.78)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
  }

  return canvas;
}

export interface ExtractedSwatch {
  hex: string;
  rgb: [number, number, number];
  percentage: number;
  name: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function describeHue(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 510;
  if (max - min < 22) {
    if (l > 0.85) return 'Porcelain';
    if (l < 0.18) return 'Obsidian';
    return 'Slate Neutral';
  }
  let h = 0;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  if (h < 22 || h >= 340) return 'Crimson Coral';
  if (h < 50) return 'Amber Ochre';
  if (h < 78) return 'Saffron Gold';
  if (h < 155) return 'Emerald Moss';
  if (h < 200) return 'Teal Lagoon';
  if (h < 255) return 'Cobalt Azure';
  if (h < 295) return 'Royal Violet';
  return 'Rose Magenta';
}

export function extractDominantPalette(img: HTMLImageElement, count = 6): ExtractedSwatch[] {
  const sampleSize = 96;
  const c = document.createElement('canvas');
  c.width = sampleSize;
  c.height = sampleSize;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

  // Quantize into 5-bit color buckets and merge close clusters
  const buckets = new Map<string, { rSum: number; gSum: number; bSum: number; n: number }>();
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 120) continue;
    const qr = data[i] >> 5;
    const qg = data[i + 1] >> 5;
    const qb = data[i + 2] >> 5;
    const key = `${qr}-${qg}-${qb}`;
    const entry = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, n: 0 };
    entry.rSum += data[i];
    entry.gSum += data[i + 1];
    entry.bSum += data[i + 2];
    entry.n += 1;
    buckets.set(key, entry);
    total += 1;
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.n - a.n);
  const picked: ExtractedSwatch[] = [];
  for (const b of sorted) {
    const r = Math.round(b.rSum / b.n);
    const g = Math.round(b.gSum / b.n);
    const bl = Math.round(b.bSum / b.n);
    const tooClose = picked.some((p) => {
      const dist = Math.hypot(p.rgb[0] - r, p.rgb[1] - g, p.rgb[2] - bl);
      return dist < 44;
    });
    if (!tooClose) {
      picked.push({
        hex: rgbToHex(r, g, bl),
        rgb: [r, g, bl],
        percentage: Math.max(1, Math.round((b.n / Math.max(1, total)) * 100)),
        name: describeHue(r, g, bl),
      });
    }
    if (picked.length >= count) break;
  }
  return picked;
}

export function getWcagContrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number {
  const relLum = ([r, g, b]: [number, number, number]) => {
    const ch = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const l1 = relLum(rgb1);
  const l2 = relLum(rgb2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export type CreativeFxMode = 'halftone' | 'glitch' | 'duotone' | 'pixelate' | 'vhs' | 'threshold';

export function renderCreativeFxCanvas(
  img: HTMLImageElement,
  fxMode: CreativeFxMode,
  intensity: number, // 0..100
  colorA: string,
  colorB: string,
  maxDim = 1080
): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width || 800;
  const natH = img.naturalHeight || img.height || 600;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const w = Math.max(40, Math.round(natW * scale));
  const h = Math.max(40, Math.round(natH * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const hexToRgb = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((x) => x + x).join('') : clean.padEnd(6, '0');
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
    ];
  };

  if (fxMode === 'pixelate') {
    const block = Math.max(4, Math.round(4 + (intensity / 100) * 32));
    const tiny = document.createElement('canvas');
    tiny.width = Math.max(8, Math.floor(w / block));
    tiny.height = Math.max(8, Math.floor(h / block));
    const tCtx = tiny.getContext('2d')!;
    tCtx.drawImage(c, 0, 0, tiny.width, tiny.height);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(tiny, 0, 0, w, h);
    return c;
  }

  if (fxMode === 'halftone') {
    const srcData = ctx.getImageData(0, 0, w, h).data;
    const step = Math.max(6, Math.round(7 + (intensity / 100) * 14));
    ctx.fillStyle = colorB;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colorA;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const px = Math.min(w - 1, Math.floor(x));
        const py = Math.min(h - 1, Math.floor(y));
        const idx = (py * w + px) * 4;
        const luma = (0.299 * srcData[idx] + 0.587 * srcData[idx + 1] + 0.114 * srcData[idx + 2]) / 255;
        const radius = (1 - luma) * (step * 0.54);
        if (radius > 0.6) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return c;
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  if (fxMode === 'duotone' || fxMode === 'threshold') {
    const cDark = hexToRgb(colorA);
    const cLight = hexToRgb(colorB);
    const thresh = 60 + (intensity / 100) * 140;
    for (let i = 0; i < d.length; i += 4) {
      const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const t = fxMode === 'threshold' ? (luma >= thresh ? 1 : 0) : Math.pow(luma / 255, 0.9 + (intensity - 50) * 0.006);
      d[i] = cDark[0] + (cLight[0] - cDark[0]) * t;
      d[i + 1] = cDark[1] + (cLight[1] - cDark[1]) * t;
      d[i + 2] = cDark[2] + (cLight[2] - cDark[2]) * t;
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  if (fxMode === 'glitch' || fxMode === 'vhs') {
    const copy = new Uint8ClampedArray(d);
    const shiftPx = Math.max(2, Math.round((intensity / 100) * 28));
    for (let y = 0; y < h; y++) {
      const rowJitter =
        fxMode === 'glitch' && y % 29 < 5
          ? Math.round(Math.sin(y * 0.45) * shiftPx * 1.4)
          : fxMode === 'vhs'
          ? Math.round(Math.sin(y * 0.12) * 3)
          : 0;
      const scanDarken = fxMode === 'vhs' && y % 4 === 0 ? 0.78 : 1;
      for (let x = 0; x < w; x++) {
        const dst = (y * w + x) * 4;
        const rX = Math.max(0, Math.min(w - 1, x - shiftPx + rowJitter));
        const gX = Math.max(0, Math.min(w - 1, x + rowJitter));
        const bX = Math.max(0, Math.min(w - 1, x + shiftPx + rowJitter));
        d[dst] = copy[(y * w + rX) * 4] * scanDarken;
        d[dst + 1] = copy[(y * w + gX) * 4 + 1] * scanDarken;
        d[dst + 2] = copy[(y * w + bX) * 4 + 2] * scanDarken;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  return c;
}

export interface ScopeMetrics {
  rBins: number[];
  gBins: number[];
  bBins: number[];
  lumaBins: number[];
  meanLuma: number;
  highlightClipPct: number;
  shadowClipPct: number;
  saturationPct: number;
}

export function analyzeImageScope(img: HTMLImageElement): ScopeMetrics {
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 180;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, 240, 180);
  const d = ctx.getImageData(0, 0, 240, 180).data;

  const rBins = new Array<number>(64).fill(0);
  const gBins = new Array<number>(64).fill(0);
  const bBins = new Array<number>(64).fill(0);
  const lumaBins = new Array<number>(64).fill(0);

  let lumaSum = 0;
  let satSum = 0;
  let hiClip = 0;
  let shClip = 0;
  const pixels = 240 * 180;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    rBins[r >> 2]++;
    gBins[g >> 2]++;
    bBins[b >> 2]++;
    lumaBins[Math.min(63, Math.floor(luma) >> 2)]++;
    lumaSum += luma;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    satSum += max === 0 ? 0 : (max - min) / max;
    if (luma >= 250) hiClip++;
    if (luma <= 6) shClip++;
  }

  return {
    rBins,
    gBins,
    bBins,
    lumaBins,
    meanLuma: Math.round((lumaSum / pixels / 255) * 100),
    highlightClipPct: Number(((hiClip / pixels) * 100).toFixed(1)),
    shadowClipPct: Number(((shClip / pixels) * 100).toFixed(1)),
    saturationPct: Math.round((satSum / pixels) * 100),
  };
}

export type SeamlessPatternId = 'terrazzo' | 'bauhaus' | 'topo' | 'isometric' | 'memphis' | 'polka' | 'stripes' | 'mesh';

export function buildPatternSvg(
  pattern: SeamlessPatternId,
  bg: string,
  fgA: string,
  fgB: string,
  scale = 1,
  rotation = 0
): string {
  const tile = Math.round(120 * Math.max(0.5, Math.min(2.5, scale)));
  const half = tile / 2;

  let inner = '';
  if (pattern === 'terrazzo') {
    inner = `
      <polygon points="15,20 42,12 34,39" fill="${fgA}" opacity="0.88"/>
      <polygon points="75,18 98,35 72,48" fill="${fgB}" opacity="0.85"/>
      <polygon points="28,76 58,64 48,104" fill="${fgB}" opacity="0.78"/>
      <polygon points="82,78 108,88 92,110 72,96" fill="${fgA}" opacity="0.9"/>
      <circle cx="62" cy="30" r="5" fill="${fgA}" opacity="0.5"/>
    `;
  } else if (pattern === 'bauhaus') {
    inner = `
      <path d="M0,0 A60,60 0 0,1 60,60 L0,60 Z" fill="${fgA}"/>
      <circle cx="90" cy="30" r="22" fill="${fgB}"/>
      <rect x="60" y="60" width="60" height="60" fill="${fgA}" opacity="0.4"/>
      <path d="M0,120 A60,60 0 0,1 60,60 L60,120 Z" fill="${fgB}"/>
    `;
  } else if (pattern === 'topo') {
    inner = `
      <path d="M0,30 Q30,10 60,30 T120,30" fill="none" stroke="${fgA}" stroke-width="2.5"/>
      <path d="M0,60 Q30,40 60,60 T120,60" fill="none" stroke="${fgB}" stroke-width="2"/>
      <path d="M0,90 Q30,70 60,90 T120,90" fill="none" stroke="${fgA}" stroke-width="2.5"/>
    `;
  } else if (pattern === 'isometric') {
    inner = `
      <polygon points="60,8 108,34 60,60 12,34" fill="${fgA}" opacity="0.85"/>
      <polygon points="12,34 60,60 60,112 12,86" fill="${fgB}" opacity="0.72"/>
      <polygon points="108,34 108,86 60,112 60,60" fill="${fgA}" opacity="0.45"/>
    `;
  } else if (pattern === 'memphis') {
    inner = `
      <polyline points="12,35 28,19 44,35 60,19" fill="none" stroke="${fgA}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="92" cy="28" r="9" fill="none" stroke="${fgB}" stroke-width="4"/>
      <rect x="24" y="76" width="18" height="18" rx="3" transform="rotate(24 33 85)" fill="${fgB}"/>
      <circle cx="88" cy="88" r="6" fill="${fgA}"/>
    `;
  } else if (pattern === 'polka') {
    inner = `
      <circle cx="30" cy="30" r="11" fill="${fgA}"/>
      <circle cx="90" cy="90" r="11" fill="${fgA}"/>
      <circle cx="90" cy="30" r="7" fill="${fgB}"/>
      <circle cx="30" cy="90" r="7" fill="${fgB}"/>
    `;
  } else if (pattern === 'stripes') {
    inner = `
      <rect x="0" y="0" width="24" height="120" fill="${fgA}" opacity="0.82"/>
      <rect x="60" y="0" width="16" height="120" fill="${fgB}" opacity="0.72"/>
    `;
  } else {
    inner = `
      <radialGradient id="g1" cx="30%" cy="30%" r="60%">
        <stop offset="0%" stop-color="${fgA}" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="${fgA}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g2" cx="75%" cy="75%" r="55%">
        <stop offset="0%" stop-color="${fgB}" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="${fgB}" stop-opacity="0"/>
      </radialGradient>
      <rect width="120" height="120" fill="url(#g1)"/>
      <rect width="120" height="120" fill="url(#g2)"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960">
  <defs>
    <pattern id="hcPattern" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rotation} ${half} ${half})">
      <rect width="${tile}" height="${tile}" fill="${bg}"/>
      <g transform="scale(${tile / 120})">${inner}</g>
    </pattern>
  </defs>
  <rect width="960" height="960" fill="url(#hcPattern)"/>
</svg>`;
}

export type VectorBadgeFrame = 'seal' | 'shield' | 'hexagon' | 'starburst' | 'squircle' | 'ribbon';

export function buildVectorCraftSvg(opts: {
  frame: VectorBadgeFrame;
  topText: string;
  centerMonogram: string;
  bottomText: string;
  primaryColor: string;
  secondaryColor: string;
  bgColor: string;
  strokeWidth: number;
}): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const top = esc(opts.topText || 'HERECOLLAGE');
  const mid = esc(opts.centerMonogram || 'HC');
  const bot = esc(opts.bottomText || 'STUDIO 2026');

  let frameSvg = '';
  if (opts.frame === 'seal') {
    frameSvg = `
      <circle cx="256" cy="256" r="218" fill="${opts.bgColor}" stroke="${opts.primaryColor}" stroke-width="${opts.strokeWidth}"/>
      <circle cx="256" cy="256" r="196" fill="none" stroke="${opts.secondaryColor}" stroke-width="3" stroke-dasharray="10 7"/>
    `;
  } else if (opts.frame === 'shield') {
    frameSvg = `
      <path d="M256 36 L444 96 V242 C444 364 360 442 256 476 C152 442 68 364 68 242 V96 Z" fill="${opts.bgColor}" stroke="${opts.primaryColor}" stroke-width="${opts.strokeWidth}" stroke-linejoin="round"/>
      <path d="M256 62 L416 114 V240 C416 344 344 410 256 442 C168 410 96 344 96 240 V114 Z" fill="none" stroke="${opts.secondaryColor}" stroke-width="3"/>
    `;
  } else if (opts.frame === 'hexagon') {
    frameSvg = `
      <polygon points="256,34 448,145 448,367 256,478 64,367 64,145" fill="${opts.bgColor}" stroke="${opts.primaryColor}" stroke-width="${opts.strokeWidth}" stroke-linejoin="round"/>
      <polygon points="256,62 422,158 422,354 256,450 90,354 90,158" fill="none" stroke="${opts.secondaryColor}" stroke-width="3"/>
    `;
  } else if (opts.frame === 'starburst') {
    const pts: string[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 === 0 ? 228 : 196;
      pts.push(`${(256 + Math.cos(a) * r).toFixed(1)},${(256 + Math.sin(a) * r).toFixed(1)}`);
    }
    frameSvg = `
      <polygon points="${pts.join(' ')}" fill="${opts.bgColor}" stroke="${opts.primaryColor}" stroke-width="${opts.strokeWidth}" stroke-linejoin="round"/>
      <circle cx="256" cy="256" r="168" fill="none" stroke="${opts.secondaryColor}" stroke-width="3"/>
    `;
  } else if (opts.frame === 'squircle') {
    frameSvg = `
      <rect x="48" y="48" width="416" height="416" rx="108" fill="${opts.bgColor}" stroke="${opts.primaryColor}" stroke-width="${opts.strokeWidth}"/>
      <rect x="74" y="74" width="364" height="364" rx="86" fill="none" stroke="${opts.secondaryColor}" stroke-width="3"/>
    `;
  } else {
    frameSvg = `
      <circle cx="256" cy="256" r="190" fill="${opts.bgColor}" stroke="${opts.primaryColor}" stroke-width="${opts.strokeWidth}"/>
      <path d="M36 290 H476 L450 330 L476 370 H36 L62 330 Z" fill="${opts.primaryColor}"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <path id="arcTop" d="M 106,256 A 150,150 0 0,1 406,256"/>
    <path id="arcBot" d="M 106,266 A 150,150 0 0,0 406,266"/>
  </defs>
  ${frameSvg}
  <text font-family="Outfit, Plus Jakarta Sans, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="${opts.primaryColor}" text-anchor="middle">
    <textPath href="#arcTop" startOffset="50%">${top}</textPath>
  </text>
  <text x="256" y="284" font-family="Outfit, Plus Jakarta Sans, sans-serif" font-size="116" font-weight="800" fill="${opts.secondaryColor}" text-anchor="middle">${mid}</text>
  ${
    opts.frame === 'ribbon'
      ? `<text x="256" y="340" font-family="Outfit, Plus Jakarta Sans, sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#FFFFFF" text-anchor="middle">${bot}</text>`
      : `<text font-family="Outfit, Plus Jakarta Sans, sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="${opts.primaryColor}" text-anchor="middle"><textPath href="#arcBot" startOffset="50%">${bot}</textPath></text>`
  }
</svg>`;
}
