'use client';

import React from 'react';
import { motion } from 'motion/react';
import { m3DialogOverlay, m3DialogSurface } from '@/lib/m3-expressive';
import { Keyboard, X } from 'lucide-react';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  t?: TranslationStrings;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'Ctrl / Cmd + Z', action: 'Undo last canvas edit' },
  { keys: 'Ctrl / Cmd + Y', action: 'Redo undone edit' },
  { keys: 'Ctrl / Cmd + Shift + Z', action: 'Redo (alternate)' },
  { keys: 'Ctrl / Cmd + A', action: 'Select all photo cells' },
  { keys: 'Ctrl / Cmd + D', action: 'Duplicate selected layer (cell, text, shape)' },
  { keys: 'Ctrl / Cmd + C / V', action: 'Copy & paste layer or paste clipboard photo' },
  { keys: 'Arrow Keys (Shift)', action: 'Nudge text/shape/cell or pan photo (+Shift = 5×)' },
  { keys: 'Ctrl / Cmd + ] / [', action: 'Bring layer forward / send backward' },
  { keys: 'R', action: 'Rotate selected cell, shape, or text by +90°' },
  { keys: 'L', action: 'Lock / unlock selected cell, text, or shape' },
  { keys: 'H', action: 'Hide / show selected layer' },
  { keys: '+ / - / 0', action: 'Zoom canvas in, out, or fit to screen' },
  { keys: 'Double-Click Shape/Text', action: 'Edit text directly on canvas or inside shape' },
  { keys: 'Double-Click Photo', action: 'Open Crop Ratio Tool for selected photo' },
  { keys: 'Shift + Click', action: 'Multi-select cells for align & distribute' },
  { keys: 'Delete / Backspace', action: 'Delete selected cell, text, or sticker' },
  { keys: 'Escape', action: 'Deselect active layer or close dialog' },
  { keys: 'Space (Video Studio)', action: 'Play or pause multi-track video timeline' },
  { keys: '← / → (Video Studio)', action: 'Scrub video playhead frame-by-frame' },
  { keys: 'NE / HI Phonetic', action: 'Type Romanized English for instant Devanagari script' },
  { keys: '?', action: 'Toggle this shortcuts reference' },
];

export default function ShortcutsModal({ isOpen, onClose, t }: ShortcutsModalProps) {
  const tr = t || getTranslations('en');
  if (!isOpen) return null;

  return (
    <motion.div
      {...m3DialogOverlay}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <motion.div
        {...m3DialogSurface}
        onClick={(e) => e.stopPropagation()}
        className="hc-panel m3-modal-surface w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-[28px] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 hc-accent-text" />
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {tr.shortcutsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-2.5">
          {SHORTCUTS.map((s) => (
            <div
              key={s.keys}
              className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0 text-xs"
            >
              <span className="text-slate-600 dark:text-slate-300">{s.action}</span>
              <kbd className="hc-soft px-2 py-0.5 font-mono text-[11px] font-semibold border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
