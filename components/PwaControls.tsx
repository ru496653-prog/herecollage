'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '@/hooks/usePWA';
import { TranslationStrings } from '@/lib/i18n';
import {
  M3_SPRING_EXPRESSIVE_SPATIAL,
  m3DialogOverlay,
  m3DialogSurface,
} from '@/lib/m3-expressive';

export function PWAInstallButton({
  t,
  compact = false,
}: {
  t: TranslationStrings;
  compact?: boolean;
}) {
  const { isInstallable, isInstalled, isIos, promptInstall } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIos)) return null;

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        transition={M3_SPRING_EXPRESSIVE_SPATIAL}
        type="button"
        onClick={isInstallable ? () => void promptInstall() : () => setShowIosGuide(true)}
        className={`m3-morph-btn hc-soft border inline-flex items-center gap-1.5 font-semibold transition-colors cursor-pointer shrink-0 ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'
        }`}
        title={t.pwaInstallTitle}
      >
        <Download className="w-3.5 h-3.5 hc-accent-text" />
        <span className={compact ? 'hidden md:inline' : ''}>{t.pwaInstallBtn}</span>
      </motion.button>

      <AnimatePresence>
        {showIosGuide && (
          <motion.div
            {...m3DialogOverlay}
            className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowIosGuide(false)}
          >
            <motion.div
              {...m3DialogSurface}
              onClick={(e) => e.stopPropagation()}
              className="hc-panel m3-modal-surface w-full max-w-sm rounded-[28px] border p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {t.pwaInstallTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  className="m3-morph-btn p-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                <Share className="w-4 h-4 hc-accent-text shrink-0 mt-0.5" />
                <span>{t.pwaIosGuide}</span>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function OfflineIndicator({ t }: { t: TranslationStrings }) {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={M3_SPRING_EXPRESSIVE_SPATIAL}
          className="fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 px-4 py-2 rounded-full bg-amber-900/95 text-amber-100 border border-amber-500/40 shadow-xl text-xs font-semibold pointer-events-none"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{t.offlineBadge}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
