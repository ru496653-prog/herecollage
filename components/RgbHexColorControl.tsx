'use client';

import React, { useState } from 'react';
import { normalizeHexColor } from '@/lib/qr-helper';

interface RgbHexColorControlProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  defaultShowRgb?: boolean;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const norm = normalizeHexColor(hex, '#0F172A').replace('#', '');
  const num = parseInt(norm, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n || 0)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export default function RgbHexColorControl({
  label,
  value,
  onChange,
  defaultShowRgb = false,
}: RgbHexColorControlProps) {
  const [showRgb, setShowRgb] = useState(defaultShowRgb);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [r, g, b] = hexToRgbTuple(value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-600 dark:text-slate-300">{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowRgb((s) => !s)}
            className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
              showRgb
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
            title="Toggle RGB sliders"
          >
            RGB
          </button>
          <input
            type="color"
            value={normalizeHexColor(value, '#0F172A')}
            onChange={(e) => {
              setHexDraft(null);
              onChange(e.target.value.toUpperCase());
            }}
            className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
          />
          <input
            type="text"
            value={hexDraft ?? value}
            onChange={(e) => {
              const v = e.target.value;
              setHexDraft(v);
              if (/^#?[0-9A-Fa-f]{6}$/.test(v.trim())) {
                onChange(normalizeHexColor(v));
              }
            }}
            onBlur={() => setHexDraft(null)}
            className="w-20 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-transparent tabular-nums"
          />
        </div>
      </div>

      {showRgb && (
        <div className="grid grid-cols-3 gap-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          {(
            [
              ['R', r, (v: number) => onChange(rgbTupleToHex(v, g, b))],
              ['G', g, (v: number) => onChange(rgbTupleToHex(r, v, b))],
              ['B', b, (v: number) => onChange(rgbTupleToHex(r, g, v))],
            ] as const
          ).map(([ch, val, setter]) => (
            <label key={ch} className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>{ch}</span>
                <span className="tabular-nums">{val}</span>
              </div>
              <input
                type="range"
                min={0}
                max={255}
                value={val}
                onChange={(e) => setter(Number(e.target.value))}
                className="studio-slider w-full mt-0.5"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
