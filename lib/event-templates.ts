import { generateCollageLayout, uid } from './collage-engine';
import {
  BUILTIN_FONTS,
  CanvasBackground,
  CollageCell,
  CollagePage,
  LayoutStyle,
  PhotoAsset,
  StickerOverlay,
  StickerShape,
  TextOverlay,
} from './types';

export type EventBusinessCategory =
  | 'Wedding'
  | 'Birthday & Party'
  | 'Business & Shop'
  | 'Festival & Events';

export interface EventBusinessFormState {
  templateId: string;
  category: EventBusinessCategory;
  layoutStyle: LayoutStyle;
  title: string;
  subtitle: string;
  personOrBrand: string;
  dateTime: string;
  venueOrAddress: string;
  contactOrUrl: string;
  badgeText: string;
  badgeShape: StickerShape;
  includeQr: boolean;
  bgType: 'solid' | 'gradient2';
  bgColor1: string;
  bgColor2: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  fontTitle: string;
  fontBody: string;
}

export interface EventBusinessPreset extends EventBusinessFormState {
  name: string;
  tagline: string;
}

const fontById = (id: string) =>
  BUILTIN_FONTS.find((f) => f.id === id)?.family || BUILTIN_FONTS[0].family;

export const EVENT_BUSINESS_PRESETS: EventBusinessPreset[] = [
  {
    templateId: 'wedding-royal-rose',
    name: 'Royal Rose Wedding Invite',
    tagline: 'Pastel blush arch centerpiece & keepsake gallery',
    category: 'Wedding',
    layoutStyle: 'wedding-invitation',
    title: 'Together Forever',
    subtitle: 'Cordially invite you to the wedding celebration of',
    personOrBrand: 'Aarav & Ananya',
    dateTime: 'Saturday · 14 Feb 2026 · 5:00 PM',
    venueOrAddress: 'Rosewood Heritage Courtyard, Kathmandu',
    contactOrUrl: 'https://herecollage.studio/rsvp',
    badgeText: 'Save\nThe Date',
    badgeShape: 'heart',
    includeQr: true,
    bgType: 'gradient2',
    bgColor1: '#FFF1F6',
    bgColor2: '#FCE7F3',
    primaryColor: '#9D174D',
    accentColor: '#DB2777',
    textColor: '#4C0519',
    fontTitle: fontById('cormorant'),
    fontBody: fontById('jakarta'),
  },
  {
    templateId: 'wedding-nepali-vivah',
    name: 'Shubha Vivah (शुभ विवाह)',
    tagline: 'Traditional Devanagari ceremony & family celebration',
    category: 'Wedding',
    layoutStyle: 'wedding',
    title: 'शुभ विवाह निमन्त्रणा',
    subtitle: 'माया, आशीर्वाद र शुभ अवसरमा हार्दिक आमन्त्रण',
    personOrBrand: 'सुमन & प्रिया',
    dateTime: 'मंसिर २८ · शुक्रबार · बिहान १०:३० बजे',
    venueOrAddress: 'ललितपुर दरबार बैंक्वेट, पाटन',
    contactOrUrl: '+977 980-000-0000',
    badgeText: 'शुभ\nविवाह',
    badgeShape: 'shield',
    includeQr: false,
    bgType: 'gradient2',
    bgColor1: '#FFF7ED',
    bgColor2: '#FDE8D7',
    primaryColor: '#991B1B',
    accentColor: '#D97706',
    textColor: '#450A0A',
    fontTitle: fontById('rozha'),
    fontBody: fontById('nepali'),
  },
  {
    templateId: 'wedding-golden-locket',
    name: 'Twin Locket Keepsake',
    tagline: 'Romantic dual heart & oval frames for couples',
    category: 'Wedding',
    layoutStyle: 'locket-gallery',
    title: 'Endless Love',
    subtitle: 'Celebrating every moment side by side',
    personOrBrand: 'Maya & Noah · Est. 2026',
    dateTime: '25th Anniversary Gala · 7:30 PM',
    venueOrAddress: 'Lakeside Pavilion Garden',
    contactOrUrl: 'https://herecollage.studio',
    badgeText: 'Forever\nAlways',
    badgeShape: 'oval',
    includeQr: false,
    bgType: 'gradient2',
    bgColor1: '#FEFCE8',
    bgColor2: '#FDE68A',
    primaryColor: '#92400E',
    accentColor: '#D97706',
    textColor: '#451A03',
    fontTitle: fontById('dancing'),
    fontBody: fontById('lora'),
  },
  {
    templateId: 'birthday-pastel-party',
    name: 'Pastel Confetti Birthday',
    tagline: 'Soft mint & lavender celebration grid with badge',
    category: 'Birthday & Party',
    layoutStyle: 'birthday',
    title: 'Happy Birthday!',
    subtitle: 'Join us for cake, music & joyful memories',
    personOrBrand: 'Turning 25 · Maya Sharma',
    dateTime: 'Sunday · 22 March · 6:00 PM',
    venueOrAddress: 'Skyline Terrace Lounge, Floor 4',
    contactOrUrl: 'RSVP: +977 981-234-5678',
    badgeText: 'PARTY\nTIME',
    badgeShape: 'burst',
    includeQr: false,
    bgType: 'gradient2',
    bgColor1: '#F5F3FF',
    bgColor2: '#E0F2FE',
    primaryColor: '#6D28D9',
    accentColor: '#EC4899',
    textColor: '#1E1B4B',
    fontTitle: fontById('fraunces'),
    fontBody: fontById('poppins'),
  },
  {
    templateId: 'birthday-starburst-feature',
    name: 'Starburst Milestone Flyer',
    tagline: 'Star centerpiece mosaic with custom highlight seal',
    category: 'Birthday & Party',
    layoutStyle: 'starburst-mosaic',
    title: 'Sweet Celebration',
    subtitle: 'Moments captured with friends & family',
    personOrBrand: 'Aarohi · 1st Birthday',
    dateTime: 'Saturday · 4:00 PM Onwards',
    venueOrAddress: 'Blossom Garden Lawn',
    contactOrUrl: 'https://herecollage.studio/party',
    badgeText: 'NO. 1\nSTAR',
    badgeShape: 'crown',
    includeQr: true,
    bgType: 'gradient2',
    bgColor1: '#FFF1F2',
    bgColor2: '#FEF3C7',
    primaryColor: '#BE123C',
    accentColor: '#F59E0B',
    textColor: '#4C0519',
    fontTitle: fontById('abril'),
    fontBody: fontById('dmsans'),
  },
  {
    templateId: 'business-showcase-pro',
    name: 'Business & Product Showcase',
    tagline: 'Hero showcase + clean product tiles + scan QR badge',
    category: 'Business & Shop',
    layoutStyle: 'business-showcase',
    title: 'STUDIO COLLECTION',
    subtitle: 'Handcrafted quality · Designed for everyday luxury',
    personOrBrand: 'ATELIER CRAFT CO.',
    dateTime: 'Mon–Sat · 9:00 AM – 8:00 PM',
    venueOrAddress: 'New Road Flagship Store · Delivery Available',
    contactOrUrl: 'https://yourbusiness.example',
    badgeText: 'NEW\nARRIVAL',
    badgeShape: 'badge',
    includeQr: true,
    bgType: 'gradient2',
    bgColor1: '#F8FAFC',
    bgColor2: '#E2E8F0',
    primaryColor: '#0F172A',
    accentColor: '#2563EB',
    textColor: '#0F172A',
    fontTitle: fontById('montserrat'),
    fontBody: fontById('jakarta'),
  },
  {
    templateId: 'business-bakery-promo',
    name: 'Cafe & Boutique Offer Card',
    tagline: 'Warm peach aesthetic with ribbon offer & QR menu',
    category: 'Business & Shop',
    layoutStyle: 'magazine',
    title: 'Freshly Crafted Daily',
    subtitle: 'Artisan specials · Seasonal menu & custom orders',
    personOrBrand: 'GOLDEN CRUMB CAFE',
    dateTime: 'Flat 20% Off This Weekend',
    venueOrAddress: 'Jhamsikhel Main Street · Order Online',
    contactOrUrl: 'https://menu.example.com',
    badgeText: '20% OFF\nTODAY',
    badgeShape: 'ribbon',
    includeQr: true,
    bgType: 'gradient2',
    bgColor1: '#FFF7ED',
    bgColor2: '#FFEDD5',
    primaryColor: '#9A3412',
    accentColor: '#EA580C',
    textColor: '#431407',
    fontTitle: fontById('playfair'),
    fontBody: fontById('poppins'),
  },
  {
    templateId: 'festival-event-poster',
    name: 'Grand Event & Cultural Poster',
    tagline: 'Stage showcase grid, bold headline banner & schedule',
    category: 'Festival & Events',
    layoutStyle: 'event-poster',
    title: 'ANNUAL CULTURAL NIGHT',
    subtitle: 'Live music · Art exhibition · Community feast',
    personOrBrand: 'Presented by Studio Collective',
    dateTime: '18 April 2026 · Doors Open 5:30 PM',
    venueOrAddress: 'City Town Hall Auditorium',
    contactOrUrl: 'Tickets: +977 985-111-2233',
    badgeText: 'LIVE\nEVENT',
    badgeShape: 'banner',
    includeQr: true,
    bgType: 'gradient2',
    bgColor1: '#ECFEFF',
    bgColor2: '#DCFCE7',
    primaryColor: '#0F766E',
    accentColor: '#0284C7',
    textColor: '#042F2E',
    fontTitle: fontById('oswald'),
    fontBody: fontById('jakarta'),
  },
];

export interface EventPagePatchResult {
  layoutStyle: LayoutStyle;
  columns: number;
  rows: number;
  gap: number;
  padding: number;
  background: CanvasBackground;
  cells: CollageCell[];
  texts: TextOverlay[];
  stickers: StickerOverlay[];
}

export function buildEventBusinessPagePatch(
  form: EventBusinessFormState,
  currentPage: CollagePage,
  photos: PhotoAsset[],
  qrDataUrl?: string
): EventPagePatchResult {
  const generated = generateCollageLayout(
    photos,
    form.layoutStyle,
    currentPage.canvas.pixelWidth,
    currentPage.canvas.pixelHeight,
    currentPage.seed || 7,
    currentPage.columns || 3,
    currentPage.rows || 3
  );

  // Reserve a subtle top & bottom band inside layout coordinates so header + footer text sit cleanly
  const topReserve = 0.14;
  const bottomReserve = 0.15;
  const scaleY = 1 - topReserve - bottomReserve;

  const framedCells: CollageCell[] = generated.cells.map((cell) => ({
    ...cell,
    y: topReserve + cell.y * scaleY,
    h: cell.h * scaleY,
    borderColor: cell.borderThickness > 0 ? cell.borderColor : '#FFFFFF',
    borderThickness: Math.max(cell.borderThickness, 3),
    effects: {
      ...cell.effects,
      shadow: Math.max(cell.effects.shadow, 18),
    },
  }));

  const background: CanvasBackground = {
    type: form.bgType,
    color1: form.bgColor1,
    color2: form.bgColor2,
    color3: '#FFFFFF',
    gradientAngle: 145,
    patternType: 'dots',
    textureType: 'paper',
    imageBlur: 0,
  };

  const texts: TextOverlay[] = [];

  if (form.subtitle.trim()) {
    texts.push({
      id: uid('txt'),
      name: 'Event Subtitle',
      text: form.subtitle.trim(),
      x: 0.5,
      y: 0.045,
      fontFamily: form.fontBody,
      fontSize: 24,
      color: form.accentColor,
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 0,
      shadowColor: 'rgba(0,0,0,0.2)',
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 1.5,
      lineHeight: 1.2,
      bgColor: '#FFFFFF',
      bgOpacity: 0,
      bgPadding: 10,
      rotation: 0,
      opacity: 95,
    });
  }

  if (form.title.trim()) {
    texts.push({
      id: uid('txt'),
      name: 'Main Title',
      text: form.title.trim(),
      x: 0.5,
      y: 0.095,
      fontFamily: form.fontTitle,
      fontSize: 58,
      color: form.primaryColor,
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 4,
      shadowColor: 'rgba(15,23,42,0.12)',
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 1,
      lineHeight: 1.15,
      bgColor: '#FFFFFF',
      bgOpacity: 0,
      bgPadding: 12,
      rotation: 0,
      opacity: 100,
    });
  }

  if (form.personOrBrand.trim()) {
    texts.push({
      id: uid('txt'),
      name: 'Person or Brand',
      text: form.personOrBrand.trim(),
      x: form.includeQr ? 0.44 : 0.5,
      y: 0.885,
      fontFamily: form.fontTitle,
      fontSize: 38,
      color: form.textColor,
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 0,
      shadowColor: 'rgba(0,0,0,0.15)',
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 0.5,
      lineHeight: 1.2,
      bgColor: '#FFFFFF',
      bgOpacity: 75,
      bgPadding: 14,
      bgRadius: 12,
      rotation: 0,
      opacity: 100,
    });
  }

  const footerMeta = [form.dateTime.trim(), form.venueOrAddress.trim()]
    .filter(Boolean)
    .join('  ·  ');

  if (footerMeta) {
    texts.push({
      id: uid('txt'),
      name: 'Date & Venue',
      text: footerMeta,
      x: form.includeQr ? 0.44 : 0.5,
      y: 0.945,
      fontFamily: form.fontBody,
      fontSize: 22,
      color: form.textColor,
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 0,
      shadowColor: 'rgba(0,0,0,0.15)',
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 0.4,
      lineHeight: 1.25,
      bgColor: '#FFFFFF',
      bgOpacity: 0,
      bgPadding: 8,
      rotation: 0,
      opacity: 92,
    });
  }

  if (form.contactOrUrl.trim() && !form.includeQr) {
    texts.push({
      id: uid('txt'),
      name: 'Contact Line',
      text: form.contactOrUrl.trim(),
      x: 0.5,
      y: 0.978,
      fontFamily: form.fontBody,
      fontSize: 18,
      color: form.accentColor,
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      shadowBlur: 0,
      shadowColor: 'rgba(0,0,0,0.15)',
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 0.5,
      lineHeight: 1.2,
      bgColor: '#FFFFFF',
      bgOpacity: 0,
      bgPadding: 6,
      rotation: 0,
      opacity: 90,
    });
  }

  const stickers: StickerOverlay[] = [];

  if (form.badgeText.trim()) {
    stickers.push({
      id: uid('stk'),
      shape: form.badgeShape,
      label: 'Event Badge',
      x: 0.87,
      y: 0.145,
      size: 0.16,
      widthScale: form.badgeShape === 'banner' || form.badgeShape === 'ribbon' || form.badgeShape === 'pill' ? 1.45 : 1,
      heightScale: form.badgeShape === 'banner' || form.badgeShape === 'ribbon' || form.badgeShape === 'pill' ? 0.65 : 1,
      color: form.accentColor,
      fillGradient2: form.primaryColor,
      strokeColor: '#FFFFFF',
      strokeWidth: 4,
      shadowBlur: 10,
      opacity: 96,
      rotation: form.badgeShape === 'banner' || form.badgeShape === 'ribbon' ? 0 : -8,
      text: form.badgeText.trim(),
      textColor: '#FFFFFF',
      fontFamily: form.fontBody,
      fontSize: 22,
      bold: true,
      align: 'center',
    });
  }

  if (form.includeQr && qrDataUrl) {
    stickers.push({
      id: uid('stk'),
      shape: 'qr',
      label: 'Event QR Code',
      imageUrl: qrDataUrl,
      qrValue: form.contactOrUrl.trim(),
      x: 0.88,
      y: 0.905,
      size: 0.14,
      color: form.primaryColor,
      opacity: 100,
      rotation: 0,
    });
  }

  return {
    layoutStyle: form.layoutStyle,
    columns: generated.columns,
    rows: generated.rows,
    gap: generated.suggestedGap ?? 10,
    padding: generated.suggestedPadding ?? 24,
    background,
    cells: framedCells,
    texts,
    stickers,
  };
}
