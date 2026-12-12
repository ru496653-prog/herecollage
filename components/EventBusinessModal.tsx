'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { m3DialogOverlay, m3DialogSurface } from '@/lib/m3-expressive';
import {
  Briefcase,
  CalendarHeart,
  Check,
  Loader2,
  PartyPopper,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BUILTIN_FONTS,
  CollagePage,
  CustomFontEntry,
  LAYOUT_OPTIONS,
  LayoutStyle,
  PhotoAsset,
  StickerShape,
} from '@/lib/types';
import {
  buildEventBusinessPagePatch,
  EVENT_BUSINESS_PRESETS,
  EventBusinessCategory,
  EventBusinessFormState,
  EventPagePatchResult,
} from '@/lib/event-templates';
import { generateCustomQrDataUrl, normalizeHexColor } from '@/lib/qr-helper';
import { getTranslations, TranslationStrings } from '@/lib/i18n';

interface EventBusinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  page: CollagePage;
  photos: PhotoAsset[];
  allFonts: CustomFontEntry[];
  onApplyDesign: (patch: EventPagePatchResult) => void;
  t?: TranslationStrings;
}

const CATEGORIES: ('All' | EventBusinessCategory)[] = [
  'All',
  'Wedding',
  'Birthday & Party',
  'Business & Shop',
  'Festival & Events',
];

const BADGE_SHAPES: { id: StickerShape; label: string }[] = [
  { id: 'heart', label: 'Heart' },
  { id: 'badge', label: 'Seal' },
  { id: 'burst', label: 'Burst' },
  { id: 'ribbon', label: 'Ribbon' },
  { id: 'banner', label: 'Banner' },
  { id: 'shield', label: 'Crest' },
  { id: 'crown', label: 'Crown' },
  { id: 'pill', label: 'Pill' },
  { id: 'oval', label: 'Oval' },
  { id: 'circle', label: 'Circle' },
  { id: 'star', label: 'Star' },
];

export default function EventBusinessModal({
  isOpen,
  onClose,
  page,
  photos,
  allFonts,
  onApplyDesign,
  t,
}: EventBusinessModalProps) {
  const tr = t || getTranslations('en');
  const [activeCategory, setActiveCategory] = useState<'All' | EventBusinessCategory>('All');
  const [form, setForm] = useState<EventBusinessFormState>(() => ({
    ...EVENT_BUSINESS_PRESETS[0],
  }));
  const [isApplying, setIsApplying] = useState(false);

  const visiblePresets = useMemo(() => {
    if (activeCategory === 'All') return EVENT_BUSINESS_PRESETS;
    return EVENT_BUSINESS_PRESETS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const fonts = allFonts.length > 0 ? allFonts : BUILTIN_FONTS;

  if (!isOpen) return null;

  const updateForm = (patch: Partial<EventBusinessFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      let qrDataUrl: string | undefined;
      if (form.includeQr) {
        qrDataUrl = await generateCustomQrDataUrl({
          value: form.contactOrUrl || 'https://herecollage.studio',
          fgColor: form.primaryColor,
          bgColor: '#FFFFFF',
          size: 420,
        });
      }
      const patch = buildEventBusinessPagePatch(form, page, photos, qrDataUrl);
      onApplyDesign(patch);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <motion.div
      {...m3DialogOverlay}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <motion.div
        {...m3DialogSurface}
        onClick={(e) => e.stopPropagation()}
        className="hc-panel m3-modal-surface w-full max-w-5xl max-h-[92vh] rounded-[28px] border shadow-2xl overflow-hidden flex flex-col bg-white dark:bg-[#0F172A] text-slate-900 dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-pink-600/10 text-pink-600 flex items-center justify-center">
              <CalendarHeart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{tr.eventsModalTitle}</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Choose a premade template or customize every detail, color, layout &amp; QR badge
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="m3-morph-btn p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Premade Templates + Live Mini Preview */}
          <div className="hc-soft lg:col-span-5 p-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col gap-4">
            <div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`m3-morph-btn px-2.5 py-1 text-[11px] font-semibold cursor-pointer border transition-colors ${
                      activeCategory === cat
                        ? 'hc-accent-bg'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
                {visiblePresets.map((preset) => {
                  const selected = form.templateId === preset.templateId;
                  const CatIcon =
                    preset.category === 'Wedding'
                      ? CalendarHeart
                      : preset.category === 'Business & Shop'
                      ? Briefcase
                      : PartyPopper;
                  return (
                    <button
                      key={preset.templateId}
                      type="button"
                      onClick={() => setForm({ ...preset })}
                      className={`m3-morph-tile text-left p-2.5 border transition-all cursor-pointer flex items-start gap-2.5 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 shadow-xs'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400'
                      }`}
                    >
                      <div
                        style={{
                          background: `linear-gradient(135deg, ${preset.bgColor1}, ${preset.bgColor2})`,
                          color: preset.primaryColor,
                        }}
                        className="w-9 h-9 rounded-lg border border-slate-200/80 shrink-0 flex items-center justify-center"
                      >
                        <CatIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{preset.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {preset.tagline}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Card Mockup Preview */}
            <div className="hc-neu-card rounded-2xl p-3 border border-slate-200/80 dark:border-slate-800">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Live Poster Preview ({photos.length > 0 ? `${photos.length} photos will fill grid` : 'Sample slots'})
              </div>
              <div
                style={{
                  background:
                    form.bgType === 'gradient2'
                      ? `linear-gradient(145deg, ${form.bgColor1}, ${form.bgColor2})`
                      : form.bgColor1,
                }}
                className="relative rounded-xl p-4 border border-slate-200/70 shadow-sm min-h-[210px] flex flex-col justify-between overflow-hidden"
              >
                <div className="text-center space-y-0.5 pr-12">
                  {form.subtitle && (
                    <div
                      style={{ color: form.accentColor, fontFamily: form.fontBody }}
                      className="text-[10px] font-semibold uppercase tracking-wide truncate"
                    >
                      {form.subtitle}
                    </div>
                  )}
                  <div
                    style={{ color: form.primaryColor, fontFamily: form.fontTitle }}
                    className="text-lg font-bold leading-tight truncate"
                  >
                    {form.title || 'Event Title'}
                  </div>
                </div>

                {form.badgeText.trim() && (
                  <div
                    style={{
                      backgroundColor: form.accentColor,
                      color: '#FFFFFF',
                    }}
                    className="absolute top-3 right-3 px-2 py-1 rounded-full text-[9px] font-bold text-center leading-tight shadow border border-white/80 whitespace-pre-line"
                  >
                    {form.badgeText}
                  </div>
                )}

                {/* Mini photo collage strip preview */}
                <div className="grid grid-cols-3 gap-1.5 my-3">
                  {[0, 1, 2].map((idx) => {
                    const thumb = photos[idx]?.thumbUrl;
                    return (
                      <div
                        key={idx}
                        className="aspect-square rounded-lg bg-white/75 border-2 border-white shadow-xs overflow-hidden flex items-center justify-center"
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-[9px] text-slate-400 font-medium">
                            Photo {idx + 1}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {form.personOrBrand && (
                      <div
                        style={{ color: form.textColor, fontFamily: form.fontTitle }}
                        className="text-xs font-bold truncate"
                      >
                        {form.personOrBrand}
                      </div>
                    )}
                    <div
                      style={{ color: form.textColor, fontFamily: form.fontBody }}
                      className="text-[10px] opacity-85 truncate"
                    >
                      {[form.dateTime, form.venueOrAddress].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  {form.includeQr && (
                    <div
                      style={{ borderColor: form.primaryColor, color: form.primaryColor }}
                      className="w-9 h-9 rounded-md bg-white border flex items-center justify-center shrink-0"
                    >
                      <QrCode className="w-5 h-5" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Full Custom Edits */}
          <div className="lg:col-span-7 p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Headline / Event Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Subtitle / Tagline</label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => updateForm({ subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Couple / Guest / Business Name
                </label>
                <input
                  type="text"
                  value={form.personOrBrand}
                  onChange={(e) => updateForm({ personOrBrand: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Date / Time / Offer</label>
                <input
                  type="text"
                  value={form.dateTime}
                  onChange={(e) => updateForm({ dateTime: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Venue / Store Address</label>
                <input
                  type="text"
                  value={form.venueOrAddress}
                  onChange={(e) => updateForm({ venueOrAddress: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Contact Info or QR Link URL
                </label>
                <input
                  type="text"
                  value={form.contactOrUrl}
                  onChange={(e) => updateForm({ contactOrUrl: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            {/* Layout + Fonts + Shaped Badge */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Collage Layout</label>
                <select
                  value={form.layoutStyle}
                  onChange={(e) => updateForm({ layoutStyle: e.target.value as LayoutStyle })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Heading Font</label>
                <select
                  value={form.fontTitle}
                  onChange={(e) => updateForm({ fontTitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {fonts.map((f) => (
                    <option key={f.id} value={f.family}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Body Font</label>
                <select
                  value={form.fontBody}
                  onChange={(e) => updateForm({ fontBody: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {fonts.map((f) => (
                    <option key={f.id} value={f.family}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Shaped Badge & QR Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Badge Shape Text</label>
                <input
                  type="text"
                  value={form.badgeText}
                  onChange={(e) => updateForm({ badgeText: e.target.value })}
                  placeholder="Optional badge text"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Badge Shape Style</label>
                <select
                  value={form.badgeShape}
                  onChange={(e) => updateForm({ badgeShape: e.target.value as StickerShape })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {BADGE_SHAPES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.includeQr}
                    onChange={(e) => updateForm({ includeQr: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  <span>Include Branded QR Badge</span>
                </label>
              </div>
            </div>

            {/* Colors & Custom HEX Codes */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {(
                [
                  { key: 'bgColor1', label: 'BG Color 1' },
                  { key: 'bgColor2', label: 'BG Color 2' },
                  { key: 'primaryColor', label: 'Primary Ink' },
                  { key: 'accentColor', label: 'Accent / Badge' },
                  { key: 'textColor', label: 'Details Ink' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key} className="space-y-1">
                  <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    {label}
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="color"
                      value={normalizeHexColor(form[key], '#FFFFFF')}
                      onChange={(e) => updateForm({ [key]: e.target.value })}
                      className="w-7 h-7 rounded border border-slate-200 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={form[key]}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateForm({
                          [key]: /^#?[0-9A-Fa-f]{6}$/.test(val.trim())
                            ? normalizeHexColor(val)
                            : val,
                        });
                      }}
                      className="w-full min-w-0 px-1.5 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="hc-soft px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            All elements stay 100% editable on the canvas after applying.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-morph-btn px-4 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {tr.cancel}
            </button>
            <button
              type="button"
              disabled={isApplying}
              onClick={handleApply}
              className="m3-morph-btn hc-accent-bg inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold hover:opacity-90 shadow-sm cursor-pointer disabled:opacity-60"
            >
              {isApplying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{tr.applyTemplateBtn}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
