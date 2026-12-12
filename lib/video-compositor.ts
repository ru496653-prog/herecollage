import {
  VideoAspectRatio,
  VideoClip,
  VideoFilterPreset,
  VideoProjectState,
  VideoResolution,
} from './types';

export function getVideoCanvasDimensions(
  aspectRatio: VideoAspectRatio,
  resolution: VideoResolution
): { width: number; height: number } {
  const shortSide = resolution === '4k' ? 2160 : resolution === '1080p' ? 1080 : 720;
  if (aspectRatio === '16:9') {
    return { width: Math.round((shortSide * 16) / 9), height: shortSide };
  }
  if (aspectRatio === '9:16') {
    return { width: shortSide, height: Math.round((shortSide * 16) / 9) };
  }
  if (aspectRatio === '4:5') {
    return { width: shortSide, height: Math.round((shortSide * 5) / 4) };
  }
  return { width: shortSide, height: shortSide };
}

export function getProjectDurationSec(state: VideoProjectState): number {
  let maxEnd = 6;
  for (const clip of state.clips) {
    maxEnd = Math.max(maxEnd, clip.startSec + clip.durationSec);
  }
  for (const sub of state.subtitles) {
    maxEnd = Math.max(maxEnd, sub.endSec);
  }
  return Math.max(4, Number(maxEnd.toFixed(2)));
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = (hex || '#00FF00').replace('#', '');
  const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 255, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function evaluateClipTransform(
  clip: VideoClip,
  localTime: number
): { x: number; y: number; scale: number; rotation: number; opacity: number } {
  const kfs = [...(clip.keyframes || [])].sort((a, b) => a.timeOffsetSec - b.timeOffsetSec);
  let baseX = clip.x;
  let baseY = clip.y;
  let baseScale = 1;
  let baseRot = clip.rotation;
  let baseOp = clip.opacity;

  if (kfs.length === 1) {
    baseX = kfs[0].x;
    baseY = kfs[0].y;
    baseScale = kfs[0].scale;
    baseRot = kfs[0].rotation;
    baseOp = kfs[0].opacity;
  } else if (kfs.length >= 2) {
    if (localTime <= kfs[0].timeOffsetSec) {
      baseX = kfs[0].x;
      baseY = kfs[0].y;
      baseScale = kfs[0].scale;
      baseRot = kfs[0].rotation;
      baseOp = kfs[0].opacity;
    } else if (localTime >= kfs[kfs.length - 1].timeOffsetSec) {
      const last = kfs[kfs.length - 1];
      baseX = last.x;
      baseY = last.y;
      baseScale = last.scale;
      baseRot = last.rotation;
      baseOp = last.opacity;
    } else {
      for (let i = 0; i < kfs.length - 1; i++) {
        const a = kfs[i];
        const b = kfs[i + 1];
        if (localTime >= a.timeOffsetSec && localTime <= b.timeOffsetSec) {
          const span = Math.max(0.001, b.timeOffsetSec - a.timeOffsetSec);
          const t = (localTime - a.timeOffsetSec) / span;
          const ease = t * t * (3 - 2 * t); // smoothstep
          baseX = a.x + (b.x - a.x) * ease;
          baseY = a.y + (b.y - a.y) * ease;
          baseScale = a.scale + (b.scale - a.scale) * ease;
          baseRot = a.rotation + (b.rotation - a.rotation) * ease;
          baseOp = a.opacity + (b.opacity - a.opacity) * ease;
          break;
        }
      }
    }
  }

  // Apply built-in camera motion preset on top
  const progress = Math.max(0, Math.min(1, localTime / Math.max(0.1, clip.durationSec)));
  if (clip.motionPreset === 'ken-burns-in') {
    baseScale *= 1 + 0.14 * progress;
  } else if (clip.motionPreset === 'ken-burns-out') {
    baseScale *= 1.14 - 0.14 * progress;
  } else if (clip.motionPreset === 'pan-left') {
    baseX -= 0.05 * (progress - 0.5);
    baseScale *= 1.08;
  } else if (clip.motionPreset === 'pan-right') {
    baseX += 0.05 * (progress - 0.5);
    baseScale *= 1.08;
  }

  return { x: baseX, y: baseY, scale: baseScale, rotation: baseRot, opacity: baseOp };
}

function buildFilterCss(clip: VideoClip): string {
  const parts: string[] = [];
  let b = clip.brightness / 100;
  let c = clip.contrast / 100;
  let s = clip.saturation / 100;
  let sepia = 0;
  let gray = 0;
  let hue = 0;

  const p: VideoFilterPreset = clip.filterPreset;
  if (p === 'vivid') {
    c *= 1.12;
    s *= 1.28;
  } else if (p === 'cinematic') {
    c *= 1.18;
    s *= 0.88;
    hue = -6;
  } else if (p === 'warm') {
    sepia = 0.22;
    s *= 1.12;
    b *= 1.03;
  } else if (p === 'noir') {
    gray = 1;
    c *= 1.26;
  } else if (p === 'vintage') {
    sepia = 0.35;
    c *= 0.92;
    b *= 1.05;
  } else if (p === 'pastel') {
    b *= 1.08;
    c *= 0.86;
    s *= 0.84;
  }

  if (b !== 1) parts.push(`brightness(${b.toFixed(2)})`);
  if (c !== 1) parts.push(`contrast(${c.toFixed(2)})`);
  if (s !== 1) parts.push(`saturate(${Math.max(0, s).toFixed(2)})`);
  if (sepia > 0) parts.push(`sepia(${sepia.toFixed(2)})`);
  if (gray > 0) parts.push(`grayscale(${gray.toFixed(2)})`);
  if (hue !== 0) parts.push(`hue-rotate(${hue}deg)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function drawChromaKeyedSource(
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  chromaColor: string,
  tolerance: number
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  const targetW = Math.min(640, Math.max(64, srcW));
  const targetH = Math.max(64, Math.round((targetW / Math.max(1, srcW)) * srcH));
  off.width = targetW;
  off.height = targetH;
  const octx = off.getContext('2d');
  if (!octx) return off;

  octx.drawImage(source, 0, 0, targetW, targetH);
  const imgData = octx.getImageData(0, 0, targetW, targetH);
  const d = imgData.data;
  const [kr, kg, kb] = hexToRgbTuple(chromaColor);
  const maxDist = Math.max(12, tolerance * 2.2);
  const softDist = maxDist * 1.35;

  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
    if (dist <= maxDist) {
      d[i + 3] = 0;
    } else if (dist <= softDist) {
      d[i + 3] = Math.round(d[i + 3] * ((dist - maxDist) / (softDist - maxDist)));
    }
  }
  octx.putImageData(imgData, 0, 0);
  return off;
}

export function renderVideoFrameAtTime(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: VideoProjectState,
  timeSec: number,
  imageCache: Map<string, HTMLImageElement>,
  videoCache: Map<string, HTMLVideoElement>
) {
  ctx.save();
  ctx.fillStyle = state.backgroundColor || '#090D16';
  ctx.fillRect(0, 0, width, height);

  const trackRank: Record<VideoClip['track'], number> = {
    video: 0,
    overlay: 1,
    text: 2,
    audio: 3,
  };

  const activeClips = state.clips
    .filter(
      (c) =>
        c.track !== 'audio' &&
        !c.mutedLayer &&
        timeSec >= c.startSec &&
        timeSec <= c.startSec + c.durationSec
    )
    .sort((a, b) => trackRank[a.track] - trackRank[b.track]);

  for (const clip of activeClips) {
    const localTime = timeSec - clip.startSec;
    const tr = evaluateClipTransform(clip, localTime);

    let alpha = Math.max(0, Math.min(1, tr.opacity / 100));
    let transOffsetX = 0;
    let transScale = 1;
    let wipeClip = 1;

    const td = Math.min(clip.durationSec * 0.5, Math.max(0.1, clip.transitionDurationSec || 0.5));
    if (clip.transitionIn !== 'none' && localTime < td) {
      const p = Math.max(0, Math.min(1, localTime / td));
      const ease = p * (2 - p);
      if (clip.transitionIn === 'fade' || clip.transitionIn === 'cross-dissolve') {
        alpha *= ease;
      } else if (clip.transitionIn === 'slide-left') {
        transOffsetX = (1 - ease) * width;
      } else if (clip.transitionIn === 'slide-right') {
        transOffsetX = -(1 - ease) * width;
      } else if (clip.transitionIn === 'zoom-in') {
        transScale = 0.72 + 0.28 * ease;
        alpha *= ease;
      } else if (clip.transitionIn === 'wipe') {
        wipeClip = ease;
      }
    }

    const boxW = clip.widthPct * width * tr.scale * transScale;
    const boxH = clip.heightPct * height * tr.scale * transScale;
    const cx = tr.x * width + transOffsetX;
    const cy = tr.y * height;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (tr.rotation) ctx.rotate((tr.rotation * Math.PI) / 180);

    if (wipeClip < 1) {
      ctx.beginPath();
      ctx.rect(-boxW / 2, -boxH / 2, boxW * wipeClip, boxH);
      ctx.clip();
    }

    if (clip.track === 'text') {
      const rawText = clip.text || '';
      const anim = clip.textAnimation || 'none';
      const animProgress = Math.min(1, localTime / 0.6);
      const shownText =
        anim === 'typewriter'
          ? rawText.slice(0, Math.max(1, Math.round(rawText.length * Math.min(1, localTime / Math.min(1.8, clip.durationSec * 0.7)))))
          : rawText;

      let textYOffset = 0;
      let textScale = 1;
      if (anim === 'fade') ctx.globalAlpha *= animProgress;
      else if (anim === 'slide-up') {
        textYOffset = (1 - animProgress) * 28 * (height / 720);
        ctx.globalAlpha *= animProgress;
      } else if (anim === 'pop') {
        textScale = 0.7 + 0.3 * Math.sin(animProgress * (Math.PI / 2));
      }

      ctx.scale(textScale, textScale);
      const fontPx = Math.max(14, Math.round((clip.fontSize || 48) * (height / 720)));
      ctx.font = `700 ${fontPx}px ${clip.fontFamily || 'Outfit, "Noto Sans Devanagari", sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lines = shownText.split('\n');
      const lh = fontPx * 1.22;
      const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 40);

      if ((clip.textBgOpacity || 0) > 0) {
        const padX = fontPx * 0.65;
        const padY = fontPx * 0.38;
        const pw = maxLineW + padX * 2;
        const ph = lines.length * lh + padY * 2;
        ctx.save();
        ctx.globalAlpha *= (clip.textBgOpacity || 0) / 100;
        ctx.fillStyle = clip.textBgColor || '#0F172A';
        ctx.beginPath();
        ctx.roundRect(-pw / 2, -ph / 2 + textYOffset, pw, ph, Math.round(fontPx * 0.25));
        ctx.fill();
        ctx.restore();
      }

      const startY = -((lines.length - 1) * lh) / 2 + textYOffset;
      lines.forEach((line, idx) => {
        const ly = startY + idx * lh;
        if ((clip.textStrokeWidth || 0) > 0) {
          ctx.lineWidth = (clip.textStrokeWidth || 2) * (height / 720);
          ctx.strokeStyle = clip.textStrokeColor || '#000000';
          ctx.lineJoin = 'round';
          ctx.strokeText(line, 0, ly);
        }
        ctx.fillStyle = clip.textColor || '#FFFFFF';
        ctx.fillText(line, 0, ly);
      });

      ctx.restore();
      continue;
    }

    // Visual Clip (Video, Image, SVG, or Gradient Scene)
    ctx.filter = buildFilterCss(clip);

    if (clip.bgGradient) {
      const rad = ((clip.bgGradient.angle || 135) * Math.PI) / 180;
      const g = ctx.createLinearGradient(
        (-Math.cos(rad) * boxW) / 2,
        (-Math.sin(rad) * boxH) / 2,
        (Math.cos(rad) * boxW) / 2,
        (Math.sin(rad) * boxH) / 2
      );
      g.addColorStop(0, clip.bgGradient.color1);
      g.addColorStop(1, clip.bgGradient.color2);
      ctx.fillStyle = g;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    } else if (clip.mediaKind === 'video' && clip.mediaUrl) {
      const vid = videoCache.get(clip.id);
      if (vid && vid.readyState >= 2 && vid.videoWidth > 0) {
        const sourceToDraw = clip.chromaKeyEnabled
          ? drawChromaKeyedSource(
              vid,
              vid.videoWidth,
              vid.videoHeight,
              clip.chromaKeyColor || '#00FF00',
              clip.chromaKeyTolerance ?? 42
            )
          : vid;
        const vw = vid.videoWidth;
        const vh = vid.videoHeight;
        const fitScale = clip.track === 'overlay'
          ? Math.min(boxW / vw, boxH / vh)
          : Math.max(boxW / vw, boxH / vh);
        const dw = vw * fitScale;
        const dh = vh * fitScale;
        ctx.beginPath();
        ctx.rect(-boxW / 2, -boxH / 2, boxW, boxH);
        ctx.clip();
        ctx.drawImage(sourceToDraw, -dw / 2, -dh / 2, dw, dh);
      }
    } else if (clip.mediaUrl) {
      const img = imageCache.get(clip.mediaUrl);
      if (img && img.complete && img.naturalWidth > 0) {
        const sourceToDraw = clip.chromaKeyEnabled
          ? drawChromaKeyedSource(
              img,
              img.naturalWidth,
              img.naturalHeight,
              clip.chromaKeyColor || '#00FF00',
              clip.chromaKeyTolerance ?? 42
            )
          : img;
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const fitScale = clip.track === 'overlay'
          ? Math.min(boxW / iw, boxH / ih)
          : Math.max(boxW / iw, boxH / ih);
        const dw = iw * fitScale;
        const dh = ih * fitScale;
        ctx.beginPath();
        ctx.rect(-boxW / 2, -boxH / 2, boxW, boxH);
        ctx.clip();
        ctx.drawImage(sourceToDraw, -dw / 2, -dh / 2, dw, dh);
      }
    }

    ctx.filter = 'none';
    ctx.restore();
  }

  // Render Synchronized Subtitles
  const activeSub = state.subtitles.find(
    (s) => timeSec >= s.startSec && timeSec <= s.endSec && s.text.trim()
  );
  if (activeSub) {
    ctx.save();
    const subPx = Math.max(16, Math.round(height * 0.042));
    ctx.font = `600 ${subPx}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = Math.min(width * 0.86, ctx.measureText(activeSub.text).width + subPx * 1.4);
    const subY = height * 0.88;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - textW / 2, subY - subPx * 0.85, textW, subPx * 1.7, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(activeSub.text, width / 2, subY, width * 0.82);
    ctx.restore();
  }

  ctx.restore();
}

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
}

function loadVideoEl(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.preload = 'auto';
    v.muted = true;
    v.playsInline = true;
    v.onloadeddata = () => resolve(v);
    v.onerror = (e) => reject(e);
    v.src = url;
  });
}

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
}

export async function exportVideoProject(
  state: VideoProjectState,
  onProgress: (pct: number) => void
): Promise<VideoExportResult> {
  const { width, height } = getVideoCanvasDimensions(state.aspectRatio, state.resolution);
  const totalDuration = getProjectDurationSec(state);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for video export.');

  // Preload images & videos
  const imageCache = new Map<string, HTMLImageElement>();
  const videoCache = new Map<string, HTMLVideoElement>();
  for (const c of state.clips) {
    if (c.mediaUrl && (c.mediaKind === 'image' || c.mediaKind === 'svg')) {
      if (!imageCache.has(c.mediaUrl)) {
        try {
          imageCache.set(c.mediaUrl, await loadImg(c.mediaUrl));
        } catch {
          // Ignore failed image
        }
      }
    } else if (c.mediaUrl && c.mediaKind === 'video') {
      try {
        videoCache.set(c.id, await loadVideoEl(c.mediaUrl));
      } catch {
        // Ignore failed video
      }
    }
  }

  // AudioContext mixer for all audio clips
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioDest = audioCtx.createMediaStreamDestination();
  const audioSources: AudioBufferSourceNode[] = [];

  for (const clip of state.clips.filter((c) => c.track === 'audio' && !c.muted && !c.mutedLayer && c.mediaUrl)) {
    try {
      const resp = await fetch(clip.mediaUrl!);
      const buf = await resp.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(buf);
      const srcNode = audioCtx.createBufferSource();
      srcNode.buffer = decoded;
      srcNode.playbackRate.value = Math.max(0.25, Math.min(4, clip.speed || 1));

      const gain = audioCtx.createGain();
      const targetVol = Math.max(0, Math.min(1, clip.volume / 100));
      const baseTime = audioCtx.currentTime + 0.05;
      const startAt = baseTime + clip.startSec;
      const endAt = startAt + clip.durationSec;

      if (clip.fadeInSec > 0) {
        gain.gain.setValueAtTime(0, startAt);
        gain.gain.linearRampToValueAtTime(targetVol, Math.min(endAt, startAt + clip.fadeInSec));
      } else {
        gain.gain.setValueAtTime(targetVol, startAt);
      }
      if (clip.fadeOutSec > 0) {
        gain.gain.setValueAtTime(targetVol, Math.max(startAt, endAt - clip.fadeOutSec));
        gain.gain.linearRampToValueAtTime(0, endAt);
      }

      srcNode.connect(gain);
      gain.connect(audioDest);
      srcNode.start(startAt, Math.max(0, clip.trimStartSec), clip.durationSec * (clip.speed || 1));
      audioSources.push(srcNode);
    } catch {
      // Skip unsupported audio clip
    }
  }

  const videoStream = canvas.captureStream(state.fps);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const candidateTypes: { mime: string; ext: 'mp4' | 'webm' }[] = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  const chosen =
    candidateTypes.find((c) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) ||
    { mime: 'video/webm', ext: 'webm' as const };

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType: chosen.mime,
    videoBitsPerSecond: state.resolution === '4k' ? 18_000_000 : state.resolution === '1080p' ? 8_000_000 : 4_500_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const resultPromise = new Promise<VideoExportResult>((resolve) => {
    recorder.onstop = () => {
      audioSources.forEach((s) => {
        try {
          s.stop();
        } catch {
          // Ignore
        }
      });
      void audioCtx.close();
      const blob = new Blob(chunks, { type: chosen.mime });
      resolve({ blob, mimeType: chosen.mime, extension: chosen.ext });
    };
  });

  recorder.start(250);
  const startWall = performance.now();
  const frameIntervalMs = 1000 / state.fps;

  await new Promise<void>((resolveLoop) => {
    const tick = async () => {
      const elapsedSec = (performance.now() - startWall) / 1000;
      if (elapsedSec >= totalDuration) {
        onProgress(100);
        resolveLoop();
        return;
      }

      // Sync any active video elements to exact frame timestamp
      for (const clip of state.clips) {
        if (clip.mediaKind === 'video' && elapsedSec >= clip.startSec && elapsedSec <= clip.startSec + clip.durationSec) {
          const vid = videoCache.get(clip.id);
          if (vid) {
            const targetSrcTime = clip.trimStartSec + (elapsedSec - clip.startSec) * (clip.speed || 1);
            if (Math.abs(vid.currentTime - targetSrcTime) > 0.08) {
              vid.currentTime = Math.min(vid.duration || targetSrcTime, Math.max(0, targetSrcTime));
            }
          }
        }
      }

      renderVideoFrameAtTime(ctx, width, height, state, elapsedSec, imageCache, videoCache);
      onProgress(Math.min(99, Math.round((elapsedSec / totalDuration) * 100)));
      setTimeout(() => void tick(), frameIntervalMs);
    };
    void tick();
  });

  recorder.stop();
  return resultPromise;
}
