import { CanvasBackground } from './types';

export type AssetCategoryId =
  | 'all'
  | 'shapes-badges'
  | 'social-events'
  | 'nepali-cultural'
  | 'frames'
  | 'nature-botanical'
  | 'arrows-icons'
  | 'stickers'
  | 'video-overlays'
  | 'backgrounds';

export type SvgAssetCategoryId = Exclude<AssetCategoryId, 'all' | 'backgrounds'>;

export interface AssetCategoryMeta {
  id: SvgAssetCategoryId;
  label: string;
}

export const ASSET_CATEGORIES: AssetCategoryMeta[] = [
  { id: 'nepali-cultural', label: 'Nepali & Cultural' },
  { id: 'shapes-badges', label: 'Shapes & Badges' },
  { id: 'social-events', label: 'Social & Events' },
  { id: 'frames', label: 'Frames & Borders' },
  { id: 'nature-botanical', label: 'Nature & Botanical' },
  { id: 'arrows-icons', label: 'Arrows & Icons' },
  { id: 'stickers', label: 'Stickers & Tape' },
  { id: 'video-overlays', label: 'Video HUD' },
];

export interface PremadeSvgAsset {
  id: string;
  title: string;
  category: SvgAssetCategoryId;
  tags: string[];
  svg: string;
}

export interface PremadeBackgroundPreset {
  id: string;
  title: string;
  useCase: 'Poster' | 'Wedding' | 'Business Card' | 'Social' | 'Banner' | 'Print';
  tags: string[];
  background: Partial<CanvasBackground>;
  previewCss: string;
}

export function svgMarkupToDataUrl(svg: string): string {
  const clean = svg.trim();
  const withXmlns = /\bxmlns=/.test(clean)
    ? clean
    : clean.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(withXmlns)}`;
}

// Compact SVG builders to ensure 120+ distinct high-precision vector assets
function badgeSvg(
  fill1: string,
  fill2: string,
  inner: string,
  text?: string,
  shape: 'circle' | 'pill' | 'burst' | 'shield' = 'circle'
): string {
  const uid = Math.random().toString(36).slice(2, 7);
  const bg =
    shape === 'pill'
      ? `<rect x="14" y="62" width="212" height="116" rx="58" fill="url(#g${uid})"/><rect x="24" y="72" width="192" height="96" rx="48" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3"/>`
      : shape === 'burst'
      ? `<polygon points="120,16 144,44 180,28 186,64 222,68 206,102 228,132 196,154 202,190 166,192 152,224 120,204 88,224 74,192 38,190 44,154 12,132 34,102 18,68 54,64 60,28 96,44" fill="url(#g${uid})"/>`
      : shape === 'shield'
      ? `<path d="M120 20 L204 50 V120 C204 174 166 206 120 224 C74 206 36 174 36 120 V50 Z" fill="url(#g${uid})"/><path d="M120 34 L190 60 V118 C190 164 158 192 120 208 C82 192 50 164 50 118 V60 Z" fill="none" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3"/>`
      : `<circle cx="120" cy="120" r="98" fill="url(#g${uid})"/><circle cx="120" cy="120" r="84" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3" stroke-dasharray="6 4"/>`;
  const txtEl = text
    ? `<text x="120" y="${inner ? 168 : 132}" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-weight="800" font-size="${text.length > 6 ? 26 : 36}" letter-spacing="1">${text}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><linearGradient id="g${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${fill1}"/><stop offset="100%" stop-color="${fill2}"/></linearGradient></defs>${bg}${inner}${txtEl}</svg>`;
}

function frameSvg(body: string, vb = '0 0 1000 1000'): string {
  const [, , w, h] = vb.split(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${body}</svg>`;
}

function iconSvg(body: string, color = '#2563EB', strokeWidth = 10): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

function tapeSvg(fill: string, pattern = '', angle = -4): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120" width="360" height="120"><g transform="rotate(${angle} 180 60)"><path d="M24 24 L336 24 L326 42 L338 60 L328 78 L336 96 L24 96 L32 78 L20 60 L32 42 Z" fill="${fill}" fill-opacity="0.88"/>${pattern}</g></svg>`;
}

export const PREMADE_SVG_ASSETS: PremadeSvgAsset[] = [
  // ======================== 1. NEPALI & CULTURAL (16) ========================
  {
    id: 'asset-mandala-gold',
    title: 'Golden Mandala Crest',
    category: 'nepali-cultural',
    tags: ['wedding', 'nepali', 'hindi', 'mandala', 'gold', 'festival'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><radialGradient id="mg1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FDE68A"/><stop offset="60%" stop-color="#D97706"/><stop offset="100%" stop-color="#92400E"/></radialGradient></defs><circle cx="120" cy="120" r="108" fill="none" stroke="url(#mg1)" stroke-width="5" stroke-dasharray="8 5"/><circle cx="120" cy="120" r="88" fill="none" stroke="#F59E0B" stroke-width="3"/><g fill="none" stroke="#D97706" stroke-width="2.5"><ellipse cx="120" cy="120" rx="78" ry="26"/><ellipse cx="120" cy="120" rx="78" ry="26" transform="rotate(45 120 120)"/><ellipse cx="120" cy="120" rx="78" ry="26" transform="rotate(90 120 120)"/><ellipse cx="120" cy="120" rx="78" ry="26" transform="rotate(135 120 120)"/></g><circle cx="120" cy="120" r="22" fill="url(#mg1)"/><circle cx="120" cy="120" r="9" fill="#FFFBEB"/></svg>`,
  },
  {
    id: 'asset-lotus-bloom',
    title: 'Sacred Lotus Flower',
    category: 'nepali-cultural',
    tags: ['lotus', 'wedding', 'spiritual', 'nepali', 'pink'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><linearGradient id="lt1" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#FDA4AF"/><stop offset="100%" stop-color="#E11D48"/></linearGradient></defs><path d="M120 30 C145 78 145 130 120 165 C95 130 95 78 120 30 Z" fill="url(#lt1)"/><path d="M120 165 C82 140 58 96 66 56 C94 74 114 115 120 165 Z" fill="#FB7185" opacity="0.9"/><path d="M120 165 C158 140 182 96 174 56 C146 74 126 115 120 165 Z" fill="#FB7185" opacity="0.9"/><path d="M120 168 C65 162 34 130 34 94 C64 102 96 130 120 168 Z" fill="#F43F5E" opacity="0.8"/><path d="M120 168 C175 162 206 130 206 94 C176 102 144 130 120 168 Z" fill="#F43F5E" opacity="0.8"/><ellipse cx="120" cy="182" rx="68" ry="12" fill="#10B981" opacity="0.85"/></svg>`,
  },
  {
    id: 'asset-diya-lamp',
    title: 'Festive Diya Lamp',
    category: 'nepali-cultural',
    tags: ['tihar', 'diwali', 'festival', 'nepali', 'light'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><radialGradient id="dl1" cx="50%" cy="40%" r="50%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="65%" stop-color="#F97316"/><stop offset="100%" stop-color="#EA580C" stop-opacity="0"/></radialGradient></defs><circle cx="120" cy="84" r="64" fill="url(#dl1)"/><path d="M120 34 C138 64 142 94 120 112 C98 94 102 64 120 34 Z" fill="#FDE047"/><path d="M120 56 C129 74 130 92 120 105 C110 92 111 74 120 56 Z" fill="#FFFBEB"/><path d="M46 130 Q120 156 194 130 C186 172 154 196 120 196 C86 196 54 172 46 130 Z" fill="#B45309"/><ellipse cx="120" cy="130" rx="74" ry="16" fill="#F59E0B"/></svg>`,
  },
  {
    id: 'asset-himalayan-peaks',
    title: 'Himalayan Mountain Peaks',
    category: 'nepali-cultural',
    tags: ['nepal', 'himalaya', 'everest', 'mountain', 'travel'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" width="360" height="200"><polygon points="20,175 110,55 180,175" fill="#1E3A8A"/><polygon points="105,175 195,30 290,175" fill="#1D4ED8"/><polygon points="210,175 280,75 345,175" fill="#3B82F6"/><polygon points="195,30 172,72 194,65 215,78 228,68" fill="#FFFFFF"/><polygon points="110,55 93,86 112,80 128,88" fill="#EFF6FF"/><path d="M15 178 H345" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-prayer-flags',
    title: 'Himalayan Prayer Flags',
    category: 'nepali-cultural',
    tags: ['lungta', 'nepal', 'prayer', 'flags', 'festival'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 130" width="420" height="130"><path d="M15 26 Q210 68 405 26" fill="none" stroke="#334155" stroke-width="3"/><rect x="34" y="32" width="58" height="46" rx="2" fill="#2563EB" transform="rotate(6 63 55)"/><rect x="108" y="42" width="58" height="46" rx="2" fill="#F8FAFC" stroke="#CBD5E1" transform="rotate(3 137 65)"/><rect x="181" y="46" width="58" height="46" rx="2" fill="#DC2626"/><rect x="254" y="42" width="58" height="46" rx="2" fill="#16A34A" transform="rotate(-3 283 65)"/><rect x="328" y="32" width="58" height="46" rx="2" fill="#FACC15" transform="rotate(-6 357 55)"/></svg>`,
  },
  {
    id: 'asset-dhaka-pattern',
    title: 'Dhaka Topi Diamond Strip',
    category: 'nepali-cultural',
    tags: ['dhaka', 'nepali', 'pattern', 'traditional', 'ribbon'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 100" width="420" height="100"><rect x="10" y="15" width="400" height="70" rx="6" fill="#991B1B"/><polygon points="60,22 95,50 60,78 25,50" fill="#F59E0B"/><polygon points="135,22 170,50 135,78 100,50" fill="#FEF3C7"/><polygon points="210,22 245,50 210,78 175,50" fill="#F59E0B"/><polygon points="285,22 320,50 285,78 250,50" fill="#FEF3C7"/><polygon points="360,22 395,50 360,78 325,50" fill="#F59E0B"/><circle cx="60" cy="50" r="8" fill="#7F1D1D"/><circle cx="135" cy="50" r="8" fill="#B91C1C"/><circle cx="210" cy="50" r="8" fill="#7F1D1D"/><circle cx="285" cy="50" r="8" fill="#B91C1C"/><circle cx="360" cy="50" r="8" fill="#7F1D1D"/></svg>`,
  },
  {
    id: 'asset-pagoda-temple',
    title: 'Nepali Pagoda Crest',
    category: 'nepali-cultural',
    tags: ['temple', 'kathmandu', 'heritage', 'nepal', 'gold'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><line x1="120" y1="22" x2="120" y2="54" stroke="#D97706" stroke-width="6"/><polygon points="120,42 170,84 70,84" fill="#B45309"/><polygon points="120,74 190,122 50,122" fill="#D97706"/><polygon points="120,110 208,162 32,162" fill="#92400E"/><rect x="64" y="162" width="112" height="44" fill="#78350F"/><rect x="104" y="176" width="32" height="30" rx="4" fill="#FDE68A"/><rect x="44" y="206" width="152" height="14" rx="4" fill="#451A03"/></svg>`,
  },
  {
    id: 'asset-sacred-kalash',
    title: 'Mangal Kalash Pot',
    category: 'nepali-cultural',
    tags: ['kalash', 'vivah', 'wedding', 'puja', 'nepali'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 82 C94 50 68 58 64 82 C92 84 106 94 120 96 Z" fill="#16A34A"/><path d="M120 82 C146 50 172 58 176 82 C148 84 134 94 120 96 Z" fill="#22C55E"/><circle cx="120" cy="64" r="24" fill="#92400E"/><circle cx="120" cy="146" r="56" fill="#D97706"/><rect x="86" y="86" width="68" height="18" rx="6" fill="#F59E0B"/><path d="M104 146 H136 M120 130 V162" stroke="#FEF08A" stroke-width="6" stroke-linecap="round"/><rect x="82" y="198" width="76" height="14" rx="5" fill="#B45309"/></svg>`,
  },
  {
    id: 'asset-swastika-shubh',
    title: 'Shubh Festival Crest',
    category: 'nepali-cultural',
    tags: ['shubh', 'nepali', 'dashain', 'tihar', 'emblem'],
    svg: badgeSvg('#DC2626', '#991B1B', '<circle cx="120" cy="108" r="34" fill="none" stroke="#FDE047" stroke-width="6"/><text x="120" y="122" text-anchor="middle" fill="#FEF08A" font-size="38" font-weight="800">शुभ</text>', 'FESTIVAL'),
  },
  {
    id: 'asset-namaste-crest',
    title: 'Namaste Greeting Seal',
    category: 'nepali-cultural',
    tags: ['namaste', 'welcome', 'nepali', 'hindi', 'greeting'],
    svg: badgeSvg('#F97316', '#C2410C', '<path d="M120 58 C108 92 98 118 98 134 H120 Z" fill="#FFFBEB"/><path d="M120 58 C132 92 142 118 142 134 H120 Z" fill="#FDE68A"/>', 'NAMASTE'),
  },
  {
    id: 'asset-marigold-toran',
    title: 'Sayapatri Marigold Garland',
    category: 'nepali-cultural',
    tags: ['sayapatri', 'tihar', 'wedding', 'garland', 'flower'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120" width="420" height="120"><path d="M20 20 Q120 96 210 34 Q300 96 400 20" fill="none" stroke="#15803D" stroke-width="6"/>${[45, 95, 148, 210, 272, 325, 375].map((cx, i) => `<circle cx="${cx}" cy="${[42, 66, 56, 36, 56, 66, 42][i]}" r="18" fill="${i % 2 === 0 ? '#F97316' : '#FACC15'}" stroke="#EA580C" stroke-width="3"/>`).join('')}</svg>`,
  },
  {
    id: 'asset-laligurans',
    title: 'Laligurans Rhododendron',
    category: 'nepali-cultural',
    tags: ['laligurans', 'nepal', 'flower', 'crimson'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="120" cy="70" rx="28" ry="42" fill="#E11D48" opacity="0.9" transform="rotate(${a} 120 120)"/>`).join('')}<circle cx="120" cy="120" r="20" fill="#FDE047"/></svg>`,
  },
  {
    id: 'asset-sun-moon-nepal',
    title: 'Crimson Sun & Crescent',
    category: 'nepali-cultural',
    tags: ['nepal', 'sun', 'moon', 'heritage'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="92" fill="#DC143C"/><path d="M78 88 A44 44 0 0 0 162 88 A34 34 0 0 1 78 88 Z" fill="#FFFFFF"/><polygon points="120,122 130,148 158,142 138,162 154,184 128,174 120,200 112,174 86,184 102,162 82,142 110,148" fill="#FFFFFF"/></svg>`,
  },
  {
    id: 'asset-gold-paan-leaf',
    title: 'Subha Vivah Leaf Crest',
    category: 'nepali-cultural',
    tags: ['wedding', 'vivah', 'nepali', 'gold'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 26 C188 74 196 154 120 208 C44 154 52 74 120 26 Z" fill="#FEF3C7" stroke="#D97706" stroke-width="8"/><path d="M120 42 V194 M120 96 L156 76 M120 132 L84 112 M120 156 L152 138" stroke="#D97706" stroke-width="5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-conch-shankha',
    title: 'Sacred Shankha Shell',
    category: 'nepali-cultural',
    tags: ['shankha', 'puja', 'temple', 'nepali'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M40 142 C48 82 104 46 164 62 C202 72 212 114 186 144 C156 176 92 184 40 142 Z" fill="#FFFBEB" stroke="#D97706" stroke-width="7"/><path d="M90 88 C118 82 142 96 146 122 C132 138 106 138 94 122" fill="none" stroke="#F59E0B" stroke-width="6"/></svg>`,
  },
  {
    id: 'asset-nepali-corner-arch',
    title: 'Royal Wedding Archway',
    category: 'nepali-cultural',
    tags: ['arch', 'wedding', 'invitation', 'gold'],
    svg: frameSvg('<path d="M90 920 V420 Q90 120 500 80 Q910 120 910 420 V920" fill="none" stroke="#D97706" stroke-width="18"/><path d="M125 900 V430 Q125 160 500 122 Q875 160 875 430 V900" fill="none" stroke="#F59E0B" stroke-width="6" stroke-dasharray="16 10"/>'),
  },

  // ======================== 2. SHAPES & BADGES (16) ========================
  {
    id: 'asset-ribbon-banner',
    title: 'Ribbon Headline Banner',
    category: 'shapes-badges',
    tags: ['banner', 'ribbon', 'title', 'label'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 140" width="420" height="140"><defs><linearGradient id="rb1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#E11D48"/><stop offset="50%" stop-color="#F43F5E"/><stop offset="100%" stop-color="#BE123C"/></linearGradient></defs><polygon points="12,34 74,34 74,110 12,110 38,72" fill="#9F1239"/><polygon points="408,34 346,34 346,110 408,110 382,72" fill="#9F1239"/><rect x="52" y="18" width="316" height="84" rx="10" fill="url(#rb1)"/><rect x="62" y="27" width="296" height="66" rx="6" fill="none" stroke="#FFE4E6" stroke-width="2" stroke-dasharray="6 4"/></svg>`,
  },
  {
    id: 'asset-badge-sale-burst',
    title: 'Mega Sale Starburst',
    category: 'shapes-badges',
    tags: ['sale', 'promo', 'offer', 'business', 'discount'],
    svg: badgeSvg('#EF4444', '#B91C1C', '', 'SALE!', 'burst'),
  },
  {
    id: 'asset-badge-new-pill',
    title: 'NEW Release Pill',
    category: 'shapes-badges',
    tags: ['new', 'launch', 'badge', 'modern'],
    svg: badgeSvg('#10B981', '#047857', '', 'NEW', 'pill'),
  },
  {
    id: 'asset-badge-vip-crown',
    title: 'VIP Gold Crown Shield',
    category: 'shapes-badges',
    tags: ['vip', 'crown', 'gold', 'luxury'],
    svg: badgeSvg('#F59E0B', '#B45309', '<polygon points="75,112 90,72 120,96 150,72 165,112" fill="#FFFBEB"/>', 'VIP', 'shield'),
  },
  {
    id: 'asset-badge-50-off',
    title: '50% OFF Sticker',
    category: 'shapes-badges',
    tags: ['discount', 'offer', '50', 'shop'],
    svg: badgeSvg('#8B5CF6', '#6D28D9', '<text x="120" y="114" text-anchor="middle" fill="#FDE047" font-size="44" font-weight="900">50%</text>', 'OFF', 'burst'),
  },
  {
    id: 'asset-badge-5-stars',
    title: 'Five Star Rating Pill',
    category: 'shapes-badges',
    tags: ['rating', 'stars', 'review', 'quality'],
    svg: badgeSvg('#0F172A', '#334155', '<text x="120" y="132" text-anchor="middle" fill="#FBBF24" font-size="34">★★★★★</text>', '', 'pill'),
  },
  {
    id: 'asset-speech-bubble',
    title: 'Comic Speech Bubble',
    category: 'shapes-badges',
    tags: ['speech', 'quote', 'talk', 'comic'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220" width="280" height="220"><path d="M40 30 H240 Q260 30 260 50 V140 Q260 160 240 160 H120 L74 198 L82 160 H40 Q20 160 20 140 V50 Q20 30 40 30 Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="8"/></svg>`,
  },
  {
    id: 'asset-thought-cloud',
    title: 'Thought Bubble Cloud',
    category: 'shapes-badges',
    tags: ['thought', 'cloud', 'caption', 'bubble'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220" width="280" height="220"><path d="M76 142 C48 142 32 122 38 98 C28 74 52 50 80 58 C94 32 138 28 158 52 C188 38 224 58 218 88 C246 96 244 142 208 142 Z" fill="#EFF6FF" stroke="#2563EB" stroke-width="7"/><circle cx="72" cy="172" r="14" fill="#EFF6FF" stroke="#2563EB" stroke-width="6"/><circle cx="46" cy="196" r="8" fill="#EFF6FF" stroke="#2563EB" stroke-width="5"/></svg>`,
  },
  {
    id: 'asset-price-tag',
    title: 'Kraft Price Label Tag',
    category: 'shapes-badges',
    tags: ['price', 'tag', 'shop', 'label'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 160" width="280" height="160"><polygon points="24,80 76,28 256,28 256,132 76,132" fill="#FEF3C7" stroke="#D97706" stroke-width="7"/><circle cx="64" cy="80" r="12" fill="#FFFFFF" stroke="#D97706" stroke-width="5"/></svg>`,
  },
  {
    id: 'asset-laurel-crest',
    title: 'Award Laurel Wreath',
    category: 'shapes-badges',
    tags: ['award', 'winner', 'laurel', 'gold', 'certificate'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><g fill="#D97706">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${64 - i * 4}" cy="${165 - i * 26}" rx="16" ry="9" transform="rotate(${-35 + i * 12} ${64 - i * 4} ${165 - i * 26})"/><ellipse cx="${176 + i * 4}" cy="${165 - i * 26}" rx="16" ry="9" transform="rotate(${35 - i * 12} ${176 + i * 4} ${165 - i * 26})"/>`).join('')}</g><text x="120" y="132" text-anchor="middle" fill="#B45309" font-size="34" font-weight="900">#1</text></svg>`,
  },
  {
    id: 'asset-glass-card-panel',
    title: 'Glassmorphic Text Backdrop',
    category: 'shapes-badges',
    tags: ['panel', 'card', 'glass', 'ui', 'backdrop'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220"><rect x="12" y="12" width="376" height="196" rx="28" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="4"/></svg>`,
  },
  {
    id: 'asset-blob-organic',
    title: 'Pastel Organic Blob',
    category: 'shapes-badges',
    tags: ['blob', 'abstract', 'pastel', 'modern'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 240" width="260" height="240"><path d="M62 46 C114 14 198 22 222 86 C246 150 206 214 134 218 C62 222 18 176 22 114 C26 78 34 64 62 46 Z" fill="#FBCFE8" opacity="0.85"/></svg>`,
  },
  {
    id: 'asset-halftone-dots',
    title: 'Memphis Dot Grid',
    category: 'shapes-badges',
    tags: ['dots', 'memphis', 'grid', 'pattern', 'geometric'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="#6366F1">${[30, 75, 120, 165, 210].flatMap((x) => [30, 75, 120, 165, 210].map((y) => `<circle cx="${x}" cy="${y}" r="8"/>`)).join('')}</svg>`,
  },
  {
    id: 'asset-neon-pill-badge',
    title: 'Cyber Gradient Pill',
    category: 'shapes-badges',
    tags: ['neon', 'gradient', 'tech', 'pill'],
    svg: badgeSvg('#EC4899', '#6366F1', '', 'FEATURED', 'pill'),
  },
  {
    id: 'asset-trophy-gold',
    title: 'Champion Gold Trophy',
    category: 'shapes-badges',
    tags: ['trophy', 'winner', 'award', 'celebration'],
    svg: badgeSvg('#0F172A', '#1E293B', '<path d="M84 74 H156 V114 C156 140 138 156 120 156 C102 156 84 140 84 114 Z" fill="#FBBF24"/><rect x="112" y="156" width="16" height="26" fill="#F59E0B"/><rect x="88" y="182" width="64" height="14" rx="4" fill="#D97706"/>'),
  },
  {
    id: 'asset-bookmark-flag',
    title: 'Vertical Corner Ribbon',
    category: 'shapes-badges',
    tags: ['ribbon', 'corner', 'bookmark', 'tag'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 260" width="140" height="260"><polygon points="20,10 120,10 120,240 70,196 20,240" fill="#2563EB"/><polygon points="30,20 110,20 110,220 70,184 30,220" fill="none" stroke="#93C5FD" stroke-width="3"/></svg>`,
  },

  // ======================== 3. SOCIAL & EVENTS (16) ========================
  {
    id: 'asset-verified-seal',
    title: 'Premium Verified Seal',
    category: 'social-events',
    tags: ['badge', 'verified', 'business', 'seal', 'promo'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><linearGradient id="vs1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#1D4ED8"/></linearGradient></defs><circle cx="120" cy="120" r="95" fill="url(#vs1)"/><circle cx="120" cy="120" r="80" fill="none" stroke="#DBEAFE" stroke-width="4" stroke-dasharray="6 4"/><path d="M78 122 L107 151 L164 90" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'asset-confetti-burst',
    title: 'Celebration Confetti',
    category: 'social-events',
    tags: ['birthday', 'party', 'celebration', 'sparkles'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320"><circle cx="54" cy="70" r="10" fill="#F43F5E"/><circle cx="264" cy="84" r="12" fill="#3B82F6"/><circle cx="160" cy="40" r="9" fill="#F59E0B"/><rect x="85" y="130" width="22" height="10" rx="4" fill="#10B981" transform="rotate(28 96 135)"/><rect x="210" y="160" width="24" height="10" rx="4" fill="#A855F7" transform="rotate(-35 222 165)"/><polygon points="150,210 160,235 186,235 165,250 173,275 150,260 127,275 135,250 114,235 140,235" fill="#FBBF24"/><path d="M40 220 Q72 190 95 230" fill="none" stroke="#EC4899" stroke-width="8" stroke-linecap="round"/><path d="M225 235 Q255 205 285 245" fill="none" stroke="#06B6D4" stroke-width="8" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-wedding-rings',
    title: 'Interlocked Wedding Rings',
    category: 'social-events',
    tags: ['wedding', 'rings', 'love', 'bride', 'groom'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 180" width="260" height="180"><circle cx="96" cy="96" r="52" fill="none" stroke="#F59E0B" stroke-width="14"/><circle cx="164" cy="96" r="52" fill="none" stroke="#D97706" stroke-width="14"/><polygon points="164,22 184,38 164,54 144,38" fill="#BAE6FD" stroke="#0284C7" stroke-width="3"/></svg>`,
  },
  {
    id: 'asset-birthday-cake',
    title: 'Birthday Candle Cake',
    category: 'social-events',
    tags: ['birthday', 'cake', 'party', 'happy'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><rect x="114" y="54" width="12" height="34" rx="3" fill="#60A5FA"/><path d="M120 30 C128 42 128 52 120 56 C112 52 112 42 120 30 Z" fill="#FACC15"/><rect x="64" y="88" width="112" height="44" rx="10" fill="#FBCFE8"/><rect x="44" y="132" width="152" height="62" rx="12" fill="#F472B6"/><rect x="32" y="194" width="176" height="14" rx="7" fill="#9D174D"/></svg>`,
  },
  {
    id: 'asset-balloons-trio',
    title: 'Pastel Party Balloons',
    category: 'social-events',
    tags: ['balloons', 'birthday', 'party', 'pastel'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260" width="240" height="260"><path d="M74 148 Q84 195 110 240" stroke="#94A3B8" stroke-width="3" fill="none"/><path d="M168 148 Q154 195 120 240" stroke="#94A3B8" stroke-width="3" fill="none"/><path d="M120 135 V245" stroke="#94A3B8" stroke-width="3" fill="none"/><ellipse cx="74" cy="96" rx="36" ry="48" fill="#F472B6"/><ellipse cx="168" cy="96" rx="36" ry="48" fill="#38BDF8"/><ellipse cx="120" cy="78" rx="40" ry="52" fill="#FBBF24"/></svg>`,
  },
  {
    id: 'asset-party-bunting',
    title: 'Festival Bunting Flags',
    category: 'social-events',
    tags: ['bunting', 'banner', 'birthday', 'party'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120" width="420" height="120"><path d="M10 18 Q210 56 410 18" fill="none" stroke="#475569" stroke-width="4"/><polygon points="32,23 86,32 52,86" fill="#F43F5E"/><polygon points="104,35 158,38 128,96" fill="#F59E0B"/><polygon points="182,40 238,40 210,98" fill="#10B981"/><polygon points="262,38 316,35 292,96" fill="#3B82F6"/><polygon points="334,32 388,23 368,86" fill="#A855F7"/></svg>`,
  },
  {
    id: 'asset-save-the-date',
    title: 'Save The Date Stamp',
    category: 'social-events',
    tags: ['wedding', 'invitation', 'save the date', 'stamp'],
    svg: badgeSvg('#FFF1F2', '#FFE4E6', '<circle cx="120" cy="120" r="88" fill="none" stroke="#BE123C" stroke-width="5" stroke-dasharray="10 6"/><text x="120" y="106" text-anchor="middle" fill="#9F1239" font-size="24" font-weight="800">SAVE THE</text><text x="120" y="148" text-anchor="middle" fill="#BE123C" font-size="38" font-weight="900">DATE</text>'),
  },
  {
    id: 'asset-subscribe-cta',
    title: 'YouTube Subscribe Button',
    category: 'social-events',
    tags: ['youtube', 'subscribe', 'social', 'video'],
    svg: badgeSvg('#EF4444', '#DC2626', '<polygon points="56,104 56,136 84,120" fill="#FFFFFF"/><text x="148" y="129" text-anchor="middle" fill="#FFFFFF" font-size="23" font-weight="900">SUBSCRIBE</text>', '', 'pill'),
  },
  {
    id: 'asset-live-now',
    title: 'LIVE Stream Badge',
    category: 'social-events',
    tags: ['live', 'stream', 'broadcast', 'social'],
    svg: badgeSvg('#DC2626', '#991B1B', '<circle cx="62" cy="120" r="14" fill="#FFFFFF"/>', 'LIVE', 'pill'),
  },
  {
    id: 'asset-like-heart',
    title: 'Social Heart Bubble',
    category: 'social-events',
    tags: ['like', 'heart', 'instagram', 'love'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><rect x="20" y="24" width="200" height="172" rx="44" fill="#F43F5E"/><polygon points="96,196 120,224 144,196" fill="#F43F5E"/><path d="M120 154 C74 126 64 90 88 74 C104 64 116 74 120 84 C124 74 136 64 152 74 C176 90 166 126 120 154 Z" fill="#FFFFFF"/></svg>`,
  },
  {
    id: 'asset-gift-box',
    title: 'Celebration Gift Box',
    category: 'social-events',
    tags: ['gift', 'present', 'birthday', 'shop'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><rect x="44" y="96" width="152" height="110" rx="10" fill="#EC4899"/><rect x="34" y="72" width="172" height="32" rx="8" fill="#F472B6"/><rect x="108" y="72" width="24" height="134" fill="#FDE047"/><path d="M120 72 C88 40 62 56 84 72 Z M120 72 C152 40 178 56 156 72 Z" fill="#FACC15"/></svg>`,
  },
  {
    id: 'asset-grand-opening',
    title: 'Grand Opening Crest',
    category: 'social-events',
    tags: ['business', 'opening', 'launch', 'banner'],
    svg: badgeSvg('#0F766E', '#115E59', '<text x="120" y="108" text-anchor="middle" fill="#99F6E4" font-size="22" font-weight="800">GRAND</text><text x="120" y="146" text-anchor="middle" fill="#FFFFFF" font-size="28" font-weight="900">OPENING</text>'),
  },
  {
    id: 'asset-podcast-mic',
    title: 'Podcast Mic Sticker',
    category: 'social-events',
    tags: ['podcast', 'audio', 'voice', 'social'],
    svg: badgeSvg('#7C3AED', '#4C1D95', '<rect x="102" y="64" width="36" height="62" rx="18" fill="#FFFFFF"/><path d="M84 114 A36 36 0 0 0 156 114 M120 150 V174 M98 174 H142" stroke="#FFFFFF" stroke-width="8" fill="none" stroke-linecap="round"/>'),
  },
  {
    id: 'asset-champagne-toast',
    title: 'Party Champagne Glasses',
    category: 'social-events',
    tags: ['cheers', 'party', 'wedding', 'new year'],
    svg: iconSvg('<path d="M72 48 L96 122 Q80 144 64 134 Z M168 48 L144 122 Q160 144 176 134 Z" fill="#FDE68A"/><line x1="80" y1="138" x2="68" y2="188"/><line x1="54" y1="188" x2="82" y2="188"/><line x1="160" y1="138" x2="172" y2="188"/><line x1="158" y1="188" x2="186" y2="188"/>', '#D97706', 7),
  },
  {
    id: 'asset-music-badge',
    title: 'Music Equalizer Emblem',
    category: 'social-events',
    tags: ['music', 'reel', 'tiktok', 'song'],
    svg: badgeSvg('#EC4899', '#9333EA', '<circle cx="96" cy="148" r="18" fill="#FFFFFF"/><circle cx="152" cy="136" r="18" fill="#FFFFFF"/><path d="M110 148 V78 L166 64 V136" stroke="#FFFFFF" stroke-width="10" fill="none" stroke-linecap="round"/>'),
  },
  {
    id: 'asset-qr-welcome',
    title: 'Scan Me Card Badge',
    category: 'social-events',
    tags: ['qr', 'business', 'scan', 'menu'],
    svg: badgeSvg('#0F172A', '#334155', '<rect x="86" y="72" width="24" height="24" stroke="#FFFFFF" stroke-width="6" fill="none"/><rect x="130" y="72" width="24" height="24" stroke="#FFFFFF" stroke-width="6" fill="none"/><rect x="86" y="116" width="24" height="24" stroke="#FFFFFF" stroke-width="6" fill="none"/>', 'SCAN ME'),
  },

  // ======================== 4. FRAMES & BORDERS (16) ========================
  {
    id: 'asset-ornate-frame',
    title: 'Ornate Gold Corner Frame',
    category: 'frames',
    tags: ['frame', 'border', 'wedding', 'poster', 'gold'],
    svg: frameSvg('<rect x="28" y="28" width="944" height="944" rx="22" fill="none" stroke="#D97706" stroke-width="10"/><rect x="48" y="48" width="904" height="904" rx="14" fill="none" stroke="#F59E0B" stroke-width="3" stroke-dasharray="14 8"/><circle cx="52" cy="52" r="18" fill="#F59E0B"/><circle cx="948" cy="52" r="18" fill="#F59E0B"/><circle cx="52" cy="948" r="18" fill="#F59E0B"/><circle cx="948" cy="948" r="18" fill="#F59E0B"/>'),
  },
  {
    id: 'asset-polaroid-border',
    title: 'Minimal Studio Double Border',
    category: 'frames',
    tags: ['frame', 'minimal', 'white', 'gallery'],
    svg: frameSvg('<rect x="20" y="20" width="960" height="960" fill="none" stroke="#FFFFFF" stroke-width="18"/><rect x="52" y="52" width="896" height="896" fill="none" stroke="#0F172A" stroke-width="4" opacity="0.5"/>'),
  },
  {
    id: 'asset-polaroid-tape-frame',
    title: 'Polaroid + Kraft Tape Overlay',
    category: 'frames',
    tags: ['polaroid', 'tape', 'frame', 'scrapbook'],
    svg: frameSvg('<rect x="65" y="75" width="870" height="870" fill="none" stroke="#FFFFFF" stroke-width="44"/><rect x="65" y="810" width="870" height="135" fill="#FFFFFF"/><rect x="115" y="25" width="210" height="62" rx="4" fill="#FDE68A" fill-opacity="0.88" transform="rotate(-12 220 56)"/><rect x="675" y="25" width="210" height="62" rx="4" fill="#FDE68A" fill-opacity="0.88" transform="rotate(12 780 56)"/>'),
  },
  {
    id: 'asset-gold-leaf-frame',
    title: 'Gold Leaf Art Deco Frame',
    category: 'frames',
    tags: ['gold leaf', 'luxury', 'wedding', 'art deco'],
    svg: frameSvg('<defs><linearGradient id="glf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FEF08A"/><stop offset="50%" stop-color="#D97706"/><stop offset="100%" stop-color="#92400E"/></linearGradient></defs><rect x="24" y="24" width="952" height="952" fill="none" stroke="url(#glf1)" stroke-width="26"/><path d="M54 150 V54 H150 M850 54 H946 V150 M54 850 V946 H150 M850 946 H946 V850" fill="none" stroke="#FFFBEB" stroke-width="8"/>'),
  },
  {
    id: 'asset-neon-glow-frame',
    title: 'Cyber Neon Glow Border',
    category: 'frames',
    tags: ['neon', 'cyber', 'glow', 'youtube'],
    svg: frameSvg('<rect x="34" y="34" width="932" height="932" rx="44" fill="none" stroke="#EC4899" stroke-width="18" opacity="0.35"/><rect x="34" y="34" width="932" height="932" rx="44" fill="none" stroke="#38BDF8" stroke-width="8"/>'),
  },
  {
    id: 'asset-stamp-scalloped-frame',
    title: 'Postage Stamp Border',
    category: 'frames',
    tags: ['stamp', 'vintage', 'border', 'kraft'],
    svg: frameSvg('<rect x="34" y="34" width="932" height="932" fill="none" stroke="#FFFFFF" stroke-width="28" stroke-dasharray="16 24" stroke-linecap="round"/><rect x="64" y="64" width="872" height="872" fill="none" stroke="#94A3B8" stroke-width="4"/>'),
  },
  {
    id: 'asset-filmstrip-frame',
    title: '35mm Cinema Filmstrip Border',
    category: 'frames',
    tags: ['film', 'cinema', 'retro', 'photo'],
    svg: frameSvg('<rect x="16" y="16" width="968" height="968" fill="none" stroke="#0F172A" stroke-width="32"/><rect x="16" y="16" width="968" height="88" fill="#0F172A"/><rect x="16" y="896" width="968" height="88" fill="#0F172A"/>' + [60, 180, 300, 420, 540, 660, 780, 900].map((x) => `<rect x="${x}" y="38" width="44" height="44" rx="6" fill="#FFFFFF"/><rect x="${x}" y="918" width="44" height="44" rx="6" fill="#FFFFFF"/>`).join('')),
  },
  {
    id: 'asset-botanical-corner-frame',
    title: 'Sage Botanical Corner Frame',
    category: 'frames',
    tags: ['botanical', 'leaf', 'wedding', 'pastel'],
    svg: frameSvg('<rect x="44" y="44" width="912" height="912" rx="28" fill="none" stroke="#6EE7B7" stroke-width="8"/><circle cx="78" cy="78" r="26" fill="#10B981"/><circle cx="922" cy="78" r="26" fill="#10B981"/><circle cx="78" cy="922" r="26" fill="#10B981"/><circle cx="922" cy="922" r="26" fill="#10B981"/>'),
  },
  {
    id: 'asset-dashed-stitch-frame',
    title: 'Craft Stitched Outline',
    category: 'frames',
    tags: ['stitch', 'craft', 'dashed', 'scrapbook'],
    svg: frameSvg('<rect x="30" y="30" width="940" height="940" rx="34" fill="none" stroke="#F43F5E" stroke-width="8" stroke-dasharray="28 18" stroke-linecap="round"/>'),
  },
  {
    id: 'asset-prism-gradient-frame',
    title: 'Aurora Gradient Frame',
    category: 'frames',
    tags: ['gradient', 'aurora', 'social', 'instagram'],
    svg: frameSvg('<defs><linearGradient id="apf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F43F5E"/><stop offset="50%" stop-color="#8B5CF6"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient></defs><rect x="26" y="26" width="948" height="948" rx="48" fill="none" stroke="url(#apf1)" stroke-width="26"/>'),
  },
  {
    id: 'asset-diamond-geometric-frame',
    title: 'Royal Diamond Frame',
    category: 'frames',
    tags: ['diamond', 'geometric', 'wedding', 'minimal'],
    svg: frameSvg('<polygon points="500,34 966,500 500,966 34,500" fill="none" stroke="#F59E0B" stroke-width="14"/><polygon points="500,76 924,500 500,924 76,500" fill="none" stroke="#FDE68A" stroke-width="5"/>'),
  },
  {
    id: 'asset-circle-wreath-frame',
    title: 'Minimal Circular Frame',
    category: 'frames',
    tags: ['circle', 'portrait', 'avatar', 'badge'],
    svg: frameSvg('<circle cx="500" cy="500" r="445" fill="none" stroke="#FFFFFF" stroke-width="24"/><circle cx="500" cy="500" r="415" fill="none" stroke="#94A3B8" stroke-width="5" stroke-dasharray="14 10"/>'),
  },
  {
    id: 'asset-arch-oval-frame',
    title: 'Portrait Oval Frame',
    category: 'frames',
    tags: ['oval', 'portrait', 'keepsake', 'wedding'],
    svg: frameSvg('<ellipse cx="500" cy="500" rx="370" ry="455" fill="none" stroke="#D97706" stroke-width="20"/><ellipse cx="500" cy="500" rx="345" ry="430" fill="none" stroke="#FEF08A" stroke-width="4"/>'),
  },
  {
    id: 'asset-vintage-corners',
    title: 'Vintage Photo Corners',
    category: 'frames',
    tags: ['corners', 'vintage', 'album', 'photo'],
    svg: frameSvg('<polygon points="20,20 200,20 20,200" fill="#1E293B"/><polygon points="980,20 800,20 980,200" fill="#1E293B"/><polygon points="20,980 200,980 20,800" fill="#1E293B"/><polygon points="980,980 800,980 980,800" fill="#1E293B"/>'),
  },
  {
    id: 'asset-ink-brush-frame',
    title: 'Sketch Ink Frame',
    category: 'frames',
    tags: ['sketch', 'ink', 'hand-drawn', 'poster'],
    svg: frameSvg('<path d="M40 50 Q500 28 960 44 Q972 500 956 960 Q500 976 44 958 Q28 500 40 50 Z" fill="none" stroke="#0F172A" stroke-width="14" stroke-linecap="round"/>'),
  },
  {
    id: 'asset-widescreen-matte',
    title: 'Cinema 21:9 Matte Bars',
    category: 'frames',
    tags: ['cinema', 'letterbox', 'film', 'video'],
    svg: frameSvg('<rect x="0" y="0" width="1280" height="84" fill="#000000"/><rect x="0" y="636" width="1280" height="84" fill="#000000"/>', '0 0 1280 720'),
  },

  // ======================== 5. NATURE & BOTANICAL (15) ========================
  {
    id: 'asset-monstera-leaf',
    title: 'Tropical Monstera Leaf',
    category: 'nature-botanical',
    tags: ['leaf', 'tropical', 'green', 'summer'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 22 C175 40 205 98 188 158 C176 196 144 214 120 214 C96 214 64 196 52 158 C35 98 65 40 120 22 Z" fill="#10B981"/><path d="M120 34 V224" stroke="#065F46" stroke-width="7" stroke-linecap="round"/><path d="M120 82 L66 64 M120 120 L56 108 M120 82 L174 64 M120 120 L184 108" stroke="#ECFDF5" stroke-width="8" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-sakura-blossom',
    title: 'Sakura Cherry Blossom',
    category: 'nature-botanical',
    tags: ['flower', 'sakura', 'pink', 'spring'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">${[0, 72, 144, 216, 288].map((a) => `<path d="M120 120 C94 82 96 42 120 32 C144 42 146 82 120 120 Z" fill="#FBCFE8" stroke="#EC4899" stroke-width="3" transform="rotate(${a} 120 120)"/>`).join('')}<circle cx="120" cy="120" r="16" fill="#F43F5E"/></svg>`,
  },
  {
    id: 'asset-sunflower',
    title: 'Golden Sunflower Bloom',
    category: 'nature-botanical',
    tags: ['sunflower', 'summer', 'yellow', 'nature'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="120" cy="54" rx="16" ry="38" fill="${i % 2 === 0 ? '#FACC15' : '#F59E0B'}" transform="rotate(${i * 30} 120 120)"/>`).join('')}<circle cx="120" cy="120" r="38" fill="#78350F"/></svg>`,
  },
  {
    id: 'asset-eucalyptus-sprig',
    title: 'Eucalyptus Wedding Sprig',
    category: 'nature-botanical',
    tags: ['eucalyptus', 'wedding', 'sage', 'leaf'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 218 Q112 124 124 24" stroke="#047857" stroke-width="5" fill="none"/><ellipse cx="88" cy="166" rx="22" ry="14" fill="#34D399" transform="rotate(-24 88 166)"/><ellipse cx="152" cy="144" rx="22" ry="14" fill="#10B981" transform="rotate(24 152 144)"/><ellipse cx="88" cy="112" rx="20" ry="13" fill="#6EE7B7" transform="rotate(-20 88 112)"/><ellipse cx="150" cy="86" rx="19" ry="12" fill="#34D399" transform="rotate(22 150 86)"/><ellipse cx="118" cy="48" rx="14" ry="20" fill="#6EE7B7"/></svg>`,
  },
  {
    id: 'asset-golden-sun',
    title: 'Radiant Golden Sun',
    category: 'nature-botanical',
    tags: ['sun', 'summer', 'warm', 'day'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">${Array.from({ length: 12 }, (_, i) => `<line x1="120" y1="22" x2="120" y2="48" stroke="#F59E0B" stroke-width="10" stroke-linecap="round" transform="rotate(${i * 30} 120 120)"/>`).join('')}<circle cx="120" cy="120" r="54" fill="#FBBF24"/></svg>`,
  },
  {
    id: 'asset-crescent-stars',
    title: 'Crescent Moon & Stars',
    category: 'nature-botanical',
    tags: ['moon', 'night', 'stars', 'dream'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M148 44 A74 74 0 1 0 198 158 A58 58 0 1 1 148 44 Z" fill="#FDE047"/><polygon points="168,60 174,76 190,82 174,88 168,104 162,88 146,82 162,76" fill="#FEF08A"/></svg>`,
  },
  {
    id: 'asset-fluffy-cloud',
    title: 'Soft Dreamy Cloud',
    category: 'nature-botanical',
    tags: ['cloud', 'sky', 'pastel', 'weather'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180"><path d="M68 148 H214 C238 148 254 130 250 106 C246 84 226 72 204 76 C194 40 144 32 120 62 C98 48 64 62 60 92 C36 96 28 128 50 142 C56 146 62 148 68 148 Z" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="6"/></svg>`,
  },
  {
    id: 'asset-pastel-rainbow',
    title: 'Boho Pastel Rainbow',
    category: 'nature-botanical',
    tags: ['rainbow', 'kids', 'pastel', 'boho'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180" fill="none" stroke-linecap="round"><path d="M36 150 A104 104 0 0 1 244 150" stroke="#FDA4AF" stroke-width="20"/><path d="M58 150 A82 82 0 0 1 222 150" stroke="#FDE047" stroke-width="20"/><path d="M80 150 A60 60 0 0 1 200 150" stroke="#6EE7B7" stroke-width="20"/><path d="M102 150 A38 38 0 0 1 178 150" stroke="#93C5FD" stroke-width="20"/></svg>`,
  },
  {
    id: 'asset-butterfly',
    title: 'Iridescent Butterfly',
    category: 'nature-botanical',
    tags: ['butterfly', 'spring', 'nature', 'cute'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 110 C70 40 26 60 36 112 C44 146 88 142 120 124 Z" fill="#A855F7"/><path d="M120 110 C170 40 214 60 204 112 C196 146 152 142 120 124 Z" fill="#EC4899"/><path d="M120 124 C78 138 56 178 82 194 C104 206 118 172 120 142 Z" fill="#C084FC"/><path d="M120 124 C162 138 184 178 158 194 C136 206 122 172 120 142 Z" fill="#F472B6"/><rect x="114" y="84" width="12" height="84" rx="6" fill="#1E293B"/></svg>`,
  },
  {
    id: 'asset-ocean-waves',
    title: 'Minimal Ocean Waves',
    category: 'nature-botanical',
    tags: ['ocean', 'waves', 'travel', 'beach'],
    svg: iconSvg('<path d="M24 102 Q60 72 96 102 T168 102 T216 102"/><path d="M24 146 Q60 116 96 146 T168 146 T216 146"/>', '#0EA5E9', 14),
  },
  {
    id: 'asset-pine-trees',
    title: 'Alpine Pine Silhouette',
    category: 'nature-botanical',
    tags: ['forest', 'tree', 'mountain', 'winter'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="120,26 176,100 64,100" fill="#065F46"/><polygon points="120,66 192,150 48,150" fill="#047857"/><polygon points="120,108 206,194 34,194" fill="#10B981"/><rect x="108" y="194" width="24" height="28" fill="#78350F"/></svg>`,
  },
  {
    id: 'asset-rose-bloom',
    title: 'Crimson Velvet Rose',
    category: 'nature-botanical',
    tags: ['rose', 'love', 'wedding', 'valentine'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 140 V218 M120 176 Q156 154 166 176" stroke="#15803D" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="120" cy="96" r="56" fill="#E11D48"/><path d="M90 96 C90 66 150 66 150 96 C150 122 104 128 104 100 C104 84 134 84 132 102" fill="none" stroke="#FFE4E6" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-maple-leaf',
    title: 'Autumn Maple Leaf',
    category: 'nature-botanical',
    tags: ['autumn', 'fall', 'maple', 'leaf'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="120,24 142,66 190,56 168,100 210,126 156,144 164,174 126,158 126,216 114,216 114,158 76,174 84,144 30,126 72,100 50,56 98,66" fill="#EA580C"/></svg>`,
  },
  {
    id: 'asset-feather-quill',
    title: 'Light Boho Feather',
    category: 'nature-botanical',
    tags: ['feather', 'boho', 'aesthetic', 'light'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M190 36 C112 44 64 100 52 178 C118 168 178 120 190 36 Z" fill="#FDE68A" stroke="#D97706" stroke-width="5"/><path d="M36 204 L182 48" stroke="#92400E" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-sparkle-cluster',
    title: 'Magic 4-Point Sparkles',
    category: 'nature-botanical',
    tags: ['sparkle', 'magic', 'star', 'shine'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="#FBBF24"><path d="M108 26 L124 88 L186 104 L124 120 L108 182 L92 120 L30 104 L92 88 Z"/><path d="M182 146 L190 174 L218 182 L190 190 L182 218 L174 190 L146 182 L174 174 Z" fill="#FDE047"/></svg>`,
  },

  // ======================== 6. ARROWS & ICONS (15) ========================
  {
    id: 'asset-arrow-curved',
    title: 'Curved Pointer Arrow',
    category: 'arrows-icons',
    tags: ['arrow', 'pointer', 'callout', 'tutorial'],
    svg: iconSvg('<path d="M36 168 Q92 46 196 86"/><polyline points="164,54 202,88 162,116"/>', '#EF4444', 14),
  },
  {
    id: 'asset-arrow-right-bold',
    title: 'Bold Direction Arrow',
    category: 'arrows-icons',
    tags: ['arrow', 'next', 'direction', 'swipe'],
    svg: iconSvg('<line x1="34" y1="120" x2="196" y2="120"/><polyline points="138,62 198,120 138,178"/>', '#2563EB', 16),
  },
  {
    id: 'asset-arrow-swirl',
    title: 'Hand-Drawn Loop Arrow',
    category: 'arrows-icons',
    tags: ['loop', 'doodle', 'arrow', 'sketch'],
    svg: iconSvg('<path d="M36 160 C84 166 130 130 112 96 C94 64 56 102 96 122 C134 140 182 104 198 62"/><polyline points="166,68 200,58 208,94"/>', '#0F172A', 12),
  },
  {
    id: 'asset-double-chevron',
    title: 'Swipe Right Chevrons',
    category: 'arrows-icons',
    tags: ['swipe', 'story', 'chevron', 'next'],
    svg: iconSvg('<polyline points="54,60 114,120 54,180"/><polyline points="124,60 184,120 124,180"/>', '#10B981', 16),
  },
  {
    id: 'asset-location-pin',
    title: 'Map Location Pin',
    category: 'arrows-icons',
    tags: ['map', 'location', 'venue', 'address'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 26 C76 26 42 60 42 104 C42 158 120 218 120 218 C120 218 198 158 198 104 C198 60 164 26 120 26 Z" fill="#EF4444"/><circle cx="120" cy="102" r="28" fill="#FFFFFF"/></svg>`,
  },
  {
    id: 'asset-camera-shutter',
    title: 'Studio Camera Icon',
    category: 'arrows-icons',
    tags: ['camera', 'photo', 'studio', 'shoot'],
    svg: iconSvg('<path d="M32 80 H72 L92 54 H148 L168 80 H208 V190 H32 Z" fill="#EFF6FF"/><circle cx="120" cy="132" r="34"/>', '#1D4ED8', 12),
  },
  {
    id: 'asset-lightning-bolt',
    title: 'Electric Flash Bolt',
    category: 'arrows-icons',
    tags: ['flash', 'sale', 'fast', 'energy'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="134,20 50,132 114,132 98,220 190,104 124,104" fill="#FACC15" stroke="#EA580C" stroke-width="8" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'asset-compass-rose',
    title: 'Travel Compass Icon',
    category: 'arrows-icons',
    tags: ['travel', 'compass', 'explore', 'trek'],
    svg: iconSvg('<circle cx="120" cy="120" r="88"/><polygon points="154,86 134,134 86,154 106,106" fill="#EF4444"/>', '#0F172A', 10),
  },
  {
    id: 'asset-clock-event',
    title: 'Event Time Clock',
    category: 'arrows-icons',
    tags: ['time', 'schedule', 'event', 'invite'],
    svg: iconSvg('<circle cx="120" cy="120" r="86" fill="#FEF3C7"/><polyline points="120,66 120,120 160,144"/>', '#D97706', 12),
  },
  {
    id: 'asset-mail-envelope',
    title: 'Invitation Envelope',
    category: 'arrows-icons',
    tags: ['mail', 'invite', 'rsvp', 'email'],
    svg: iconSvg('<rect x="28" y="58" width="184" height="124" rx="14" fill="#FFF1F2"/><polyline points="32,64 120,132 208,64"/>', '#E11D48', 11),
  },
  {
    id: 'asset-phone-call',
    title: 'Contact Phone Icon',
    category: 'arrows-icons',
    tags: ['phone', 'contact', 'business', 'whatsapp'],
    svg: iconSvg('<path d="M58 46 H94 L108 86 L86 102 A104 104 0 0 0 138 154 L154 132 L194 146 V182 C194 192 184 200 172 198 C94 188 42 136 42 58 C42 50 50 46 58 46 Z" fill="#DCFCE7"/>', '#16A34A', 10),
  },
  {
    id: 'asset-search-zoom',
    title: 'Search Loupe Icon',
    category: 'arrows-icons',
    tags: ['search', 'zoom', 'find', 'ui'],
    svg: iconSvg('<circle cx="104" cy="104" r="56"/><line x1="146" y1="146" x2="202" y2="202"/>', '#3B82F6', 16),
  },
  {
    id: 'asset-calendar-date',
    title: 'Event Calendar Icon',
    category: 'arrows-icons',
    tags: ['calendar', 'date', 'event', 'wedding'],
    svg: iconSvg('<rect x="36" y="52" width="168" height="150" rx="16" fill="#FFFFFF"/><line x1="36" y1="98" x2="204" y2="98"/><line x1="80" y1="34" x2="80" y2="68"/><line x1="160" y1="34" x2="160" y2="68"/>', '#7C3AED', 12),
  },
  {
    id: 'asset-checkmark-circle',
    title: 'Success Check Icon',
    category: 'arrows-icons',
    tags: ['done', 'check', 'approved', 'yes'],
    svg: iconSvg('<circle cx="120" cy="120" r="88" fill="#DCFCE7"/><polyline points="74,124 106,154 168,88"/>', '#16A34A', 14),
  },
  {
    id: 'asset-diamond-gem',
    title: 'Sparkling Diamond Icon',
    category: 'arrows-icons',
    tags: ['diamond', 'luxury', 'jewel', 'premium'],
    svg: iconSvg('<polygon points="62,48 178,48 212,96 120,196 28,96" fill="#E0F2FE"/><line x1="28" y1="96" x2="212" y2="96"/><polyline points="62,48 92,96 120,196 148,96 178,48"/>', '#0284C7', 9),
  },

  // ======================== 7. STICKERS & TAPE (15) ========================
  {
    id: 'asset-kraft-tape',
    title: 'Kraft Masking Tape Strip',
    category: 'stickers',
    tags: ['tape', 'polaroid', 'scrapbook', 'kraft'],
    svg: tapeSvg('#FDE68A', '<line x1="40" y1="60" x2="320" y2="60" stroke="#F59E0B" stroke-opacity="0.2" stroke-width="24"/>'),
  },
  {
    id: 'asset-pink-washi-tape',
    title: 'Pastel Blush Washi Tape',
    category: 'stickers',
    tags: ['washi', 'tape', 'pastel', 'pink'],
    svg: tapeSvg('#FBCFE8', '<circle cx="90" cy="60" r="8" fill="#FFFFFF" opacity="0.65"/><circle cx="150" cy="60" r="8" fill="#FFFFFF" opacity="0.65"/><circle cx="210" cy="60" r="8" fill="#FFFFFF" opacity="0.65"/><circle cx="270" cy="60" r="8" fill="#FFFFFF" opacity="0.65"/>', 3),
  },
  {
    id: 'asset-mint-striped-tape',
    title: 'Mint Striped Washi Tape',
    category: 'stickers',
    tags: ['washi', 'tape', 'mint', 'stripe'],
    svg: tapeSvg('#A7F3D0', '<g stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="8"><line x1="70" y1="26" x2="50" y2="94"/><line x1="120" y1="26" x2="100" y2="94"/><line x1="170" y1="26" x2="150" y2="94"/><line x1="220" y1="26" x2="200" y2="94"/><line x1="270" y1="26" x2="250" y2="94"/></g>', -2),
  },
  {
    id: 'asset-gold-foil-tape',
    title: 'Gold Leaf Foil Tape',
    category: 'stickers',
    tags: ['gold', 'foil', 'tape', 'luxury'],
    svg: tapeSvg('#F59E0B', '<rect x="30" y="26" width="300" height="68" fill="#FDE68A" fill-opacity="0.35"/>', 2),
  },
  {
    id: 'asset-wax-seal-crimson',
    title: 'Crimson Wax Seal',
    category: 'stickers',
    tags: ['wax', 'seal', 'wedding', 'letter'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 26 C158 22 198 48 206 94 C216 144 186 196 134 208 C84 218 32 184 28 130 C24 72 74 30 120 26 Z" fill="#991B1B"/><circle cx="120" cy="118" r="64" fill="#B91C1C" stroke="#7F1D1D" stroke-width="6"/><path d="M120 144 C94 126 88 104 102 94 C112 86 118 94 120 100 C122 94 128 86 138 94 C152 104 146 126 120 144 Z" fill="#FCA5A5"/></svg>`,
  },
  {
    id: 'asset-wax-seal-gold',
    title: 'Antique Gold Wax Seal',
    category: 'stickers',
    tags: ['wax', 'seal', 'gold', 'royal'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M124 24 C172 28 208 64 206 116 C204 170 166 210 112 206 C58 202 26 164 30 110 C34 54 78 20 124 24 Z" fill="#B45309"/><circle cx="118" cy="116" r="62" fill="#D97706" stroke="#78350F" stroke-width="5"/><polygon points="118,80 128,104 154,104 134,118 142,144 118,128 94,144 102,118 82,104 108,104" fill="#FEF3C7"/></svg>`,
  },
  {
    id: 'asset-paperclip',
    title: 'Steel Paperclip',
    category: 'stickers',
    tags: ['paperclip', 'office', 'note', 'scrapbook'],
    svg: iconSvg('<path d="M90 176 V76 A32 32 0 0 1 154 76 V164 A20 20 0 0 1 114 164 V86 A8 8 0 0 1 130 86 V150"/>', '#64748B', 11),
  },
  {
    id: 'asset-pushpin-red',
    title: 'Red Thumbtack Pushpin',
    category: 'stickers',
    tags: ['pin', 'board', 'note', 'photo'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="116,136 124,136 120,210" fill="#64748B"/><ellipse cx="120" cy="128" rx="48" ry="18" fill="#DC2626"/><rect x="96" y="72" width="48" height="56" rx="10" fill="#EF4444"/><ellipse cx="120" cy="68" rx="38" ry="14" fill="#F87171"/></svg>`,
  },
  {
    id: 'asset-coffee-ring',
    title: 'Coffee Cup Stain Ring',
    category: 'stickers',
    tags: ['coffee', 'vintage', 'journal', 'paper'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="78" fill="none" stroke="#92400E" stroke-opacity="0.32" stroke-width="14"/><circle cx="124" cy="118" r="74" fill="none" stroke="#78350F" stroke-opacity="0.22" stroke-width="5"/></svg>`,
  },
  {
    id: 'asset-sticker-wow',
    title: 'Comic WOW! Sticker',
    category: 'stickers',
    tags: ['wow', 'comic', 'sticker', 'fun'],
    svg: badgeSvg('#FACC15', '#EAB308', '<text x="120" y="136" text-anchor="middle" fill="#DC2626" stroke="#FFFFFF" stroke-width="3" font-size="46" font-weight="900">WOW!</text>', '', 'burst'),
  },
  {
    id: 'asset-sticker-love',
    title: 'Hand-Crafted LOVE Seal',
    category: 'stickers',
    tags: ['love', 'heart', 'wedding', 'valentine'],
    svg: badgeSvg('#F43F5E', '#E11D48', '', 'LOVE', 'circle'),
  },
  {
    id: 'asset-sticker-smiley',
    title: 'Happy Sunshine Face',
    category: 'stickers',
    tags: ['smile', 'happy', 'emoji', 'cute'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="92" fill="#FDE047" stroke="#0F172A" stroke-width="8"/><circle cx="88" cy="96" r="12" fill="#0F172A"/><circle cx="152" cy="96" r="12" fill="#0F172A"/><path d="M78 138 Q120 178 162 138" fill="none" stroke="#0F172A" stroke-width="10" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-doodle-heart',
    title: 'White Outline Doodle Heart',
    category: 'stickers',
    tags: ['heart', 'doodle', 'cute', 'sketch'],
    svg: iconSvg('<path d="M120 194 C54 148 36 104 58 70 C78 42 110 56 120 76 C130 56 162 42 182 70 C204 104 186 148 120 194 Z" fill="#FB7185" fill-opacity="0.25"/>', '#F43F5E', 12),
  },
  {
    id: 'asset-sticker-2026',
    title: '2026 Milestone Badge',
    category: 'stickers',
    tags: ['2026', 'year', 'memory', 'album'],
    svg: badgeSvg('#2563EB', '#4F46E5', '', '2026', 'pill'),
  },
  {
    id: 'asset-tape-corner-check',
    title: 'Checkered Pastel Tape',
    category: 'stickers',
    tags: ['tape', 'checker', 'pastel', 'retro'],
    svg: tapeSvg('#DDD6FE', '<g fill="#A78BFA" fill-opacity="0.55"><rect x="40" y="24" width="32" height="36"/><rect x="104" y="24" width="32" height="36"/><rect x="168" y="24" width="32" height="36"/><rect x="232" y="24" width="32" height="36"/><rect x="72" y="60" width="32" height="36"/><rect x="136" y="60" width="32" height="36"/><rect x="200" y="60" width="32" height="36"/><rect x="264" y="60" width="32" height="36"/></g>', 4),
  },

  // ======================== 8. VIDEO OVERLAYS & HUD (15) ========================
  {
    id: 'asset-video-rec-hud',
    title: 'Cinema Viewfinder HUD',
    category: 'video-overlays',
    tags: ['video', 'hud', 'camera', 'overlay', 'cinema'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><path d="M40 120 L40 40 L120 40" fill="none" stroke="#FFFFFF" stroke-width="6"/><path d="M1160 40 L1240 40 L1240 120" fill="none" stroke="#FFFFFF" stroke-width="6"/><path d="M40 600 L40 680 L120 680" fill="none" stroke="#FFFFFF" stroke-width="6"/><path d="M1160 680 L1240 680 L1240 600" fill="none" stroke="#FFFFFF" stroke-width="6"/><circle cx="88" cy="84" r="12" fill="#EF4444"/><text x="114" y="92" fill="#FFFFFF" font-family="monospace" font-size="28" font-weight="bold">REC · 4K</text><line x1="615" y1="360" x2="665" y2="360" stroke="#FFFFFF" stroke-width="2" opacity="0.65"/><line x1="640" y1="335" x2="640" y2="385" stroke="#FFFFFF" stroke-width="2" opacity="0.65"/></svg>`,
  },
  {
    id: 'asset-video-lower-third',
    title: 'Glass Lower-Third Bar',
    category: 'video-overlays',
    tags: ['video', 'lower-third', 'caption', 'overlay', 'news'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 220" width="1280" height="220"><defs><linearGradient id="ltbar" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#0F172A" stop-opacity="0.92"/><stop offset="85%" stop-color="#1E3A8A" stop-opacity="0.82"/><stop offset="100%" stop-color="#1E3A8A" stop-opacity="0"/></linearGradient></defs><rect x="60" y="40" width="760" height="120" rx="14" fill="url(#ltbar)"/><rect x="60" y="40" width="12" height="120" rx="6" fill="#3B82F6"/></svg>`,
  },
  {
    id: 'asset-bokeh-light',
    title: 'Warm Bokeh Light Leak',
    category: 'video-overlays',
    tags: ['video', 'bokeh', 'light', 'glow', 'wedding'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><defs><radialGradient id="bk1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FDE68A" stop-opacity="0.55"/><stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/></radialGradient><radialGradient id="bk2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FBCFE8" stop-opacity="0.45"/><stop offset="100%" stop-color="#EC4899" stop-opacity="0"/></radialGradient></defs><circle cx="210" cy="140" r="140" fill="url(#bk1)"/><circle cx="1090" cy="560" r="170" fill="url(#bk2)"/><circle cx="960" cy="150" r="95" fill="url(#bk1)"/><circle cx="360" cy="590" r="110" fill="url(#bk2)"/></svg>`,
  },
  {
    id: 'asset-audio-waveform',
    title: 'Audio Spectrum Bars',
    category: 'video-overlays',
    tags: ['audio', 'waveform', 'music', 'podcast'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120" width="420" height="120" fill="#38BDF8">${[24, 52, 86, 40, 96, 68, 100, 56, 82, 42, 92, 64, 34].map((h, i) => `<rect x="${20 + i * 30}" y="${60 - h / 2}" width="14" height="${h}" rx="7"/>`).join('')}</svg>`,
  },
  {
    id: 'asset-film-burn-leak',
    title: 'Amber Film Burn Overlay',
    category: 'video-overlays',
    tags: ['film burn', 'vintage', 'overlay', 'leak'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><defs><linearGradient id="fb1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EF4444" stop-opacity="0.65"/><stop offset="35%" stop-color="#F97316" stop-opacity="0.4"/><stop offset="70%" stop-color="#FACC15" stop-opacity="0"/></linearGradient></defs><rect width="1280" height="720" fill="url(#fb1)"/></svg>`,
  },
  {
    id: 'asset-vhs-scanlines',
    title: 'Retro VHS Glitch Grid',
    category: 'video-overlays',
    tags: ['vhs', 'retro', 'glitch', 'scanline'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><rect x="24" y="42" width="180" height="44" rx="6" fill="#000000" fill-opacity="0.65"/><text x="44" y="74" fill="#22C55E" font-family="monospace" font-size="28" font-weight="bold">PLAY ▶</text><text x="980" y="680" fill="#FFFFFF" font-family="monospace" font-size="28">SP 00:04:12</text></svg>`,
  },
  {
    id: 'asset-news-ticker',
    title: 'Breaking News Ticker Bar',
    category: 'video-overlays',
    tags: ['news', 'ticker', 'banner', 'broadcast'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 140" width="1280" height="140"><rect x="0" y="40" width="1280" height="72" fill="#0F172A" fill-opacity="0.9"/><rect x="0" y="40" width="240" height="72" fill="#DC2626"/><text x="120" y="86" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-weight="900" font-size="30">LIVE NEWS</text></svg>`,
  },
  {
    id: 'asset-countdown-badge',
    title: 'Cinema 3-2-1 Countdown Ring',
    category: 'video-overlays',
    tags: ['countdown', 'intro', 'timer', 'video'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="96" fill="#0F172A" fill-opacity="0.55" stroke="#FFFFFF" stroke-width="6"/><circle cx="120" cy="120" r="76" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3" stroke-dasharray="10 8"/><line x1="120" y1="20" x2="120" y2="220" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="2"/><line x1="20" y1="120" x2="220" y2="120" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="2"/><text x="120" y="146" text-anchor="middle" fill="#FFFFFF" font-family="monospace" font-size="84" font-weight="bold">3</text></svg>`,
  },
  {
    id: 'asset-endcard-youtube',
    title: 'YouTube End Screen Grid',
    category: 'video-overlays',
    tags: ['endcard', 'youtube', 'outro', 'video'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><rect x="100" y="180" width="440" height="248" rx="22" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-dasharray="18 12"/><rect x="740" y="180" width="440" height="248" rx="22" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-dasharray="18 12"/><circle cx="640" cy="540" r="78" fill="none" stroke="#EF4444" stroke-width="8"/></svg>`,
  },
  {
    id: 'asset-spotlight-glow',
    title: 'Soft Radial Vignette Glow',
    category: 'video-overlays',
    tags: ['spotlight', 'glow', 'flare', 'lighting'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><defs><radialGradient id="sp1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.5"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs><circle cx="500" cy="500" r="480" fill="url(#sp1)"/></svg>`,
  },
  {
    id: 'asset-play-glass',
    title: 'Glass Play Button Icon',
    category: 'video-overlays',
    tags: ['play', 'button', 'video', 'thumbnail'],
    svg: badgeSvg('#1E293B', '#0F172A', '<polygon points="98,80 98,160 166,120" fill="#FFFFFF"/>'),
  },
  {
    id: 'asset-battery-hud',
    title: 'Camera Focus Grid Reticle',
    category: 'video-overlays',
    tags: ['focus', 'grid', 'camera', 'thirds'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="2"><line x1="426" y1="0" x2="426" y2="720"/><line x1="853" y1="0" x2="853" y2="720"/><line x1="0" y1="240" x2="1280" y2="240"/><line x1="0" y1="480" x2="1280" y2="480"/></svg>`,
  },
  {
    id: 'asset-gold-dust-overlay',
    title: 'Gold Sparkle Dust',
    category: 'video-overlays',
    tags: ['sparkle', 'gold', 'wedding', 'particles'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" fill="#FDE68A">${[[120, 180, 10], [260, 80, 6], [420, 290, 12], [680, 140, 8], [860, 260, 11], [150, 560, 9], [340, 740, 14], [610, 620, 7], [840, 820, 12], [910, 520, 8], [500, 480, 10]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" opacity="0.75"/>`).join('')}</svg>`,
  },
  {
    id: 'asset-neon-lower-third',
    title: 'Neon Pink Lower-Third',
    category: 'video-overlays',
    tags: ['neon', 'lower-third', 'creator', 'youtube'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 200" width="1280" height="200"><rect x="64" y="42" width="680" height="104" rx="52" fill="#EC4899" fill-opacity="0.88" stroke="#FBCFE8" stroke-width="4"/></svg>`,
  },
  {
    id: 'asset-chapter-pill',
    title: 'Video Chapter Indicator',
    category: 'video-overlays',
    tags: ['chapter', 'pill', 'tutorial', 'video'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 100" width="420" height="100"><rect x="12" y="12" width="396" height="76" rx="38" fill="#0F172A" fill-opacity="0.82" stroke="#38BDF8" stroke-width="4"/><circle cx="52" cy="50" r="14" fill="#38BDF8"/></svg>`,
  },

  // ======================== 9. 58 EXPANSION VECTOR PACK ========================
  // Nepali & Cultural Expansion (8)
  {
    id: 'asset-khukuri-crest',
    title: 'Heritage Crossed Blades Crest',
    category: 'nepali-cultural',
    tags: ['nepal', 'crest', 'heritage', 'emblem'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="96" fill="#7F1D1D" stroke="#F59E0B" stroke-width="8"/><path d="M62 174 L168 58 Q182 80 144 122 L80 184 Z" fill="#F8FAFC"/><path d="M178 174 L72 58 Q58 80 96 122 L160 184 Z" fill="#E2E8F0"/><circle cx="120" cy="120" r="18" fill="#F59E0B"/></svg>`,
  },
  {
    id: 'asset-swayambhu-eyes',
    title: 'Wisdom Eyes Crest',
    category: 'nepali-cultural',
    tags: ['kathmandu', 'buddha', 'wisdom', 'nepal', 'peace'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180"><path d="M22 72 Q68 38 118 72 Q68 102 22 72 Z" fill="#FFFBEB" stroke="#0F172A" stroke-width="6"/><path d="M162 72 Q212 38 258 72 Q212 102 162 72 Z" fill="#FFFBEB" stroke="#0F172A" stroke-width="6"/><circle cx="70" cy="70" r="14" fill="#1E3A8A"/><circle cx="210" cy="70" r="14" fill="#1E3A8A"/><circle cx="140" cy="48" r="10" fill="#DC2626"/><path d="M138 92 C122 104 128 124 144 126 C154 128 156 144 140 154" fill="none" stroke="#D97706" stroke-width="8" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-nepal-flag-crest',
    title: 'Twin Pennant Crimson Seal',
    category: 'nepali-cultural',
    tags: ['nepal', 'pennant', 'crimson', 'culture'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M56 30 L186 92 L112 92 L192 168 L56 168 Z" fill="#DC143C" stroke="#003893" stroke-width="10" stroke-linejoin="round"/><line x1="56" y1="24" x2="56" y2="216" stroke="#1E293B" stroke-width="8" stroke-linecap="round"/><circle cx="96" cy="76" r="12" fill="#FFFFFF"/><circle cx="102" cy="138" r="14" fill="#FFFFFF"/></svg>`,
  },
  {
    id: 'asset-panchakanya-kalash',
    title: 'Royal Gold Toran Arch',
    category: 'nepali-cultural',
    tags: ['toran', 'vivah', 'wedding', 'gold', 'arch'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180" width="360" height="180"><path d="M24 162 V88 C24 36 96 18 180 18 C264 18 336 36 336 88 V162" fill="none" stroke="#D97706" stroke-width="12" stroke-linecap="round"/><path d="M48 162 V96 C48 56 108 42 180 42 C252 42 312 56 312 96 V162" fill="none" stroke="#F59E0B" stroke-width="5" stroke-dasharray="10 6"/><circle cx="180" cy="30" r="14" fill="#DC2626" stroke="#FDE047" stroke-width="4"/></svg>`,
  },
  {
    id: 'asset-rudraksha-mala',
    title: 'Sacred Bead Ring',
    category: 'nepali-cultural',
    tags: ['spiritual', 'beads', 'ring', 'hindi', 'nepali'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">${Array.from({ length: 16 }).map((_, i) => { const a = (i * Math.PI * 2) / 16; const cx = (120 + Math.cos(a) * 84).toFixed(1); const cy = (120 + Math.sin(a) * 84).toFixed(1); return `<circle cx="${cx}" cy="${cy}" r="13" fill="${i % 4 === 0 ? '#D97706' : '#92400E'}" stroke="#FDE68A" stroke-width="2"/>`; }).join('')}</svg>`,
  },
  {
    id: 'asset-sitar-melody',
    title: 'Classical Music Crest',
    category: 'nepali-cultural',
    tags: ['music', 'sangeet', 'wedding', 'mehendi'],
    svg: badgeSvg('#7C3AED', '#4C1D95', '<path d="M104 148 V78 L156 64 V134" stroke="#FDE047" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="92" cy="148" r="16" fill="#FDE047"/><circle cx="144" cy="134" r="16" fill="#FDE047"/>', 'SANGEET'),
  },
  {
    id: 'asset-nepali-dhaka-badge',
    title: 'Dhaka Hexagon Medallion',
    category: 'nepali-cultural',
    tags: ['dhaka', 'nepali', 'traditional', 'pattern'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="120,18 208,68 208,172 120,222 32,172 32,68" fill="#991B1B" stroke="#F59E0B" stroke-width="8"/><polygon points="120,44 184,80 184,160 120,196 56,160 56,80" fill="none" stroke="#FEF3C7" stroke-width="4"/><polygon points="120,76 156,120 120,164 84,120" fill="#FACC15"/></svg>`,
  },
  {
    id: 'asset-hindi-shubh-labh',
    title: 'Festive Shubh Labh Tag',
    category: 'nepali-cultural',
    tags: ['diwali', 'hindi', 'nepali', 'shubh', 'festival'],
    svg: badgeSvg('#E11D48', '#9F1239', '', 'शुभ लाभ', 'pill'),
  },

  // Shapes & Badges Expansion (10)
  {
    id: 'asset-shape-glass-card',
    title: 'Frosted Glass Card Frame',
    category: 'shapes-badges',
    tags: ['glass', 'ui', 'card', 'modern'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260"><rect x="12" y="12" width="376" height="236" rx="28" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="4"/></svg>`,
  },
  {
    id: 'asset-shape-sunburst-24',
    title: '24-Point Gold Starburst',
    category: 'shapes-badges',
    tags: ['starburst', 'seal', 'gold', 'badge'],
    svg: badgeSvg('#F59E0B', '#D97706', '', 'TOP', 'burst'),
  },
  {
    id: 'asset-shape-ribbon-scroll',
    title: 'Classic Royal Banner Scroll',
    category: 'shapes-badges',
    tags: ['banner', 'ribbon', 'title', 'scroll'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120" width="420" height="120"><polygon points="10,32 76,32 76,96 10,96 34,64" fill="#1E3A8A"/><polygon points="410,32 344,32 344,96 410,96 386,64" fill="#1E3A8A"/><rect x="56" y="18" width="308" height="72" rx="8" fill="#2563EB" stroke="#DBEAFE" stroke-width="4"/></svg>`,
  },
  {
    id: 'asset-badge-100pct',
    title: '100% Authentic Stamp',
    category: 'shapes-badges',
    tags: ['100%', 'quality', 'seal', 'guarantee'],
    svg: badgeSvg('#059669', '#047857', '', '100%', 'burst'),
  },
  {
    id: 'asset-badge-vip-crown',
    title: 'VIP Luxury Crest',
    category: 'shapes-badges',
    tags: ['vip', 'gold', 'luxury', 'event'],
    svg: badgeSvg('#111827', '#334155', '<polygon points="84,114 78,76 104,96 120,66 136,96 162,76 156,114" fill="#FACC15"/>', 'VIP', 'shield'),
  },
  {
    id: 'asset-shape-arch-double',
    title: 'Minimalist Arch Outline',
    category: 'shapes-badges',
    tags: ['arch', 'minimal', 'wedding', 'frame'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" width="240" height="300"><path d="M24 276 V120 A96 96 0 0 1 216 120 V276 Z" fill="none" stroke="#0F172A" stroke-width="8"/><path d="M40 264 V122 A80 80 0 0 1 200 122 V264 Z" fill="none" stroke="#94A3B8" stroke-width="3"/></svg>`,
  },
  {
    id: 'asset-shape-emerald-gem',
    title: 'Faceted Emerald Hexagon',
    category: 'shapes-badges',
    tags: ['gem', 'diamond', 'hexagon', 'shape'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="120,18 208,68 208,172 120,222 32,172 32,68" fill="#10B981"/><polygon points="120,52 178,86 178,154 120,188 62,154 62,86" fill="#34D399"/><polygon points="120,18 178,86 120,52 62,86" fill="#A7F3D0" opacity="0.7"/></svg>`,
  },
  {
    id: 'asset-shape-blob-pastel',
    title: 'Pastel Blush Organic Blob',
    category: 'shapes-badges',
    tags: ['blob', 'pastel', 'organic', 'background'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 240" width="260" height="240"><path d="M56 44 C106 10 198 18 228 74 C258 130 232 204 166 222 C100 240 28 202 20 142 C12 82 22 68 56 44 Z" fill="#FBCFE8" opacity="0.88"/></svg>`,
  },
  {
    id: 'asset-shape-blob-mint',
    title: 'Mint Sage Organic Shape',
    category: 'shapes-badges',
    tags: ['blob', 'mint', 'pastel', 'organic'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 240" width="260" height="240"><path d="M74 28 C142 12 226 42 238 106 C250 170 192 224 122 224 C52 224 14 176 24 114 C34 52 38 36 74 28 Z" fill="#A7F3D0" opacity="0.86"/></svg>`,
  },
  {
    id: 'asset-shape-speech-cloud',
    title: 'Comic Dialogue Bubble',
    category: 'shapes-badges',
    tags: ['bubble', 'speech', 'quote', 'caption'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220"><rect x="18" y="18" width="284" height="142" rx="34" fill="#FFFFFF" stroke="#0F172A" stroke-width="10"/><polygon points="78,158 58,204 122,158" fill="#FFFFFF" stroke="#0F172A" stroke-width="10" stroke-linejoin="round"/><rect x="70" y="148" width="60" height="16" fill="#FFFFFF"/></svg>`,
  },

  // Social & Events Expansion (8)
  {
    id: 'asset-event-grand-opening',
    title: 'Grand Opening Ribbon Badge',
    category: 'social-events',
    tags: ['business', 'opening', 'launch', 'promo'],
    svg: badgeSvg('#DC2626', '#991B1B', '', 'OPENING', 'pill'),
  },
  {
    id: 'asset-event-save-date-heart',
    title: 'Save The Date Heart Seal',
    category: 'social-events',
    tags: ['wedding', 'save the date', 'couple', 'love'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 240" width="260" height="240"><path d="M130 212 C42 152 18 96 48 52 C74 16 116 32 130 62 C144 32 186 16 212 52 C242 96 218 152 130 212 Z" fill="#F43F5E" stroke="#FFE4E6" stroke-width="8"/><text x="130" y="114" text-anchor="middle" fill="#FFFFFF" font-family="serif" font-weight="700" font-size="22">SAVE THE</text><text x="130" y="142" text-anchor="middle" fill="#FFFBEB" font-family="serif" font-weight="800" font-size="28">DATE</text></svg>`,
  },
  {
    id: 'asset-event-happy-anniversary',
    title: 'Golden Anniversary Crest',
    category: 'social-events',
    tags: ['anniversary', 'wedding', 'gold', 'celebration'],
    svg: badgeSvg('#D97706', '#92400E', '<text x="120" y="110" text-anchor="middle" fill="#FEF3C7" font-size="24" font-weight="800">HAPPY</text>', '25TH', 'circle'),
  },
  {
    id: 'asset-social-subscribe-red',
    title: 'YouTube Subscribe Pill',
    category: 'social-events',
    tags: ['youtube', 'subscribe', 'social', 'video'],
    svg: badgeSvg('#EF4444', '#B91C1C', '', 'SUBSCRIBE', 'pill'),
  },
  {
    id: 'asset-social-verified-blue',
    title: 'Verified Creator Check',
    category: 'social-events',
    tags: ['verified', 'social', 'badge', 'check'],
    svg: badgeSvg('#3B82F6', '#1D4ED8', '<polyline points="82,124 108,150 162,92" fill="none" stroke="#FFFFFF" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>', '', 'burst'),
  },
  {
    id: 'asset-event-flash-sale',
    title: '50% OFF Mega Sale Burst',
    category: 'social-events',
    tags: ['sale', 'discount', 'business', 'shop'],
    svg: badgeSvg('#EA580C', '#C2410C', '<text x="120" y="110" text-anchor="middle" fill="#FEF08A" font-size="38" font-weight="900">50%</text>', 'OFF SALE', 'burst'),
  },
  {
    id: 'asset-event-graduation-cap',
    title: 'Graduation Celebration Cap',
    category: 'social-events',
    tags: ['graduation', 'school', 'celebration', 'congrats'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><polygon points="120,44 220,96 120,148 20,96" fill="#0F172A"/><path d="M62 122 V168 Q120 198 178 168 V122 L120 152 Z" fill="#1E293B"/><line x1="202" y1="104" x2="202" y2="176" stroke="#F59E0B" stroke-width="7"/><circle cx="202" cy="182" r="10" fill="#FACC15"/></svg>`,
  },
  {
    id: 'asset-event-champagne-toast',
    title: 'Celebration Champagne Glasses',
    category: 'social-events',
    tags: ['party', 'wedding', 'new year', 'toast'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><g stroke="#D97706" stroke-width="6" fill="#FEF3C7"><path d="M56 54 L94 42 L106 112 Q84 128 70 112 Z"/><path d="M184 54 L146 42 L134 112 Q156 128 170 112 Z"/></g><line x1="88" y1="118" x2="72" y2="194" stroke="#B45309" stroke-width="6"/><line x1="152" y1="118" x2="168" y2="194" stroke="#B45309" stroke-width="6"/><line x1="52" y1="196" x2="94" y2="196" stroke="#B45309" stroke-width="7" stroke-linecap="round"/><line x1="146" y1="196" x2="188" y2="196" stroke="#B45309" stroke-width="7" stroke-linecap="round"/></svg>`,
  },

  // Frames & Borders Expansion (8)
  {
    id: 'asset-frame-gold-victorian',
    title: 'Royal Gold Ornamental Frame',
    category: 'frames',
    tags: ['gold', 'wedding', 'luxury', 'frame'],
    svg: frameSvg('<rect x="28" y="28" width="944" height="944" rx="24" fill="none" stroke="#D97706" stroke-width="18"/><rect x="58" y="58" width="884" height="884" rx="16" fill="none" stroke="#F59E0B" stroke-width="6" stroke-dasharray="18 10"/><circle cx="58" cy="58" r="26" fill="#FEF08A" stroke="#D97706" stroke-width="8"/><circle cx="942" cy="58" r="26" fill="#FEF08A" stroke="#D97706" stroke-width="8"/><circle cx="58" cy="942" r="26" fill="#FEF08A" stroke="#D97706" stroke-width="8"/><circle cx="942" cy="942" r="26" fill="#FEF08A" stroke="#D97706" stroke-width="8"/>'),
  },
  {
    id: 'asset-frame-pastel-scallop',
    title: 'Pastel Dotted Scrapbook Border',
    category: 'frames',
    tags: ['pastel', 'scrapbook', 'cute', 'border'],
    svg: frameSvg('<rect x="24" y="24" width="952" height="952" rx="48" fill="none" stroke="#F472B6" stroke-width="16" stroke-dasharray="4 28" stroke-linecap="round"/><rect x="52" y="52" width="896" height="896" rx="34" fill="none" stroke="#FBCFE8" stroke-width="6"/>'),
  },
  {
    id: 'asset-frame-film-negative',
    title: 'Classic 35mm Film Frame',
    category: 'frames',
    tags: ['film', 'cinema', 'polaroid', 'retro'],
    svg: frameSvg(`<rect x="12" y="12" width="976" height="976" fill="none" stroke="#0F172A" stroke-width="64"/>${Array.from({ length: 12 }).map((_, i) => `<rect x="${48 + i * 78}" y="22" width="38" height="24" rx="4" fill="#FFFFFF"/><rect x="${48 + i * 78}" y="954" width="38" height="24" rx="4" fill="#FFFFFF"/>`).join('')}`),
  },
  {
    id: 'asset-frame-gallery-double',
    title: 'Minimal Museum Mat Border',
    category: 'frames',
    tags: ['minimal', 'gallery', 'portfolio', 'clean'],
    svg: frameSvg('<rect x="24" y="24" width="952" height="952" fill="none" stroke="#1E293B" stroke-width="14"/><rect x="54" y="54" width="892" height="892" fill="none" stroke="#94A3B8" stroke-width="3"/>'),
  },
  {
    id: 'asset-frame-neon-cyber',
    title: 'Neon Cyan-Pink Glow Frame',
    category: 'frames',
    tags: ['neon', 'gaming', 'youtube', 'modern'],
    svg: frameSvg('<defs><linearGradient id="nf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#EC4899"/></linearGradient></defs><rect x="26" y="26" width="948" height="948" rx="40" fill="none" stroke="url(#nf1)" stroke-width="18"/>'),
  },
  {
    id: 'asset-frame-crimson-wedding',
    title: 'Nepali Crimson Wedding Frame',
    category: 'frames',
    tags: ['crimson', 'nepali', 'wedding', 'vivah'],
    svg: frameSvg('<rect x="22" y="22" width="956" height="956" rx="18" fill="none" stroke="#991B1B" stroke-width="24"/><rect x="48" y="48" width="904" height="904" rx="12" fill="none" stroke="#FACC15" stroke-width="6"/><polygon points="500,12 528,44 500,76 472,44" fill="#FACC15"/><polygon points="500,924 528,956 500,988 472,956" fill="#FACC15"/>'),
  },
  {
    id: 'asset-frame-floral-corners',
    title: 'Botanical Corner Filigree',
    category: 'frames',
    tags: ['botanical', 'wedding', 'corners', 'leaf'],
    svg: frameSvg('<path d="M40 240 C40 90 90 40 240 40" fill="none" stroke="#059669" stroke-width="12" stroke-linecap="round"/><path d="M960 240 C960 90 910 40 760 40" fill="none" stroke="#059669" stroke-width="12" stroke-linecap="round"/><path d="M40 760 C40 910 90 960 240 960" fill="none" stroke="#059669" stroke-width="12" stroke-linecap="round"/><path d="M960 760 C960 910 910 960 760 960" fill="none" stroke="#059669" stroke-width="12" stroke-linecap="round"/><circle cx="72" cy="72" r="18" fill="#F43F5E"/><circle cx="928" cy="72" r="18" fill="#F43F5E"/><circle cx="72" cy="928" r="18" fill="#F43F5E"/><circle cx="928" cy="928" r="18" fill="#F43F5E"/>'),
  },
  {
    id: 'asset-frame-arch-portrait',
    title: 'Portrait Arch Gold Mask',
    category: 'frames',
    tags: ['arch', 'portrait', 'wedding', 'gold'],
    svg: frameSvg('<path d="M120 940 V420 A380 380 0 0 1 880 420 V940 Z" fill="none" stroke="#D97706" stroke-width="20"/>'),
  },

  // Nature & Botanical Expansion (6)
  {
    id: 'asset-nature-sakura',
    title: 'Spring Sakura Blossom',
    category: 'nature-botanical',
    tags: ['flower', 'sakura', 'pink', 'pastel'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">${[0, 72, 144, 216, 288].map((a) => `<path d="M120 120 C94 82 96 42 120 34 C144 42 146 82 120 120 Z" fill="#FBCFE8" stroke="#EC4899" stroke-width="3" transform="rotate(${a} 120 120)"/>`).join('')}<circle cx="120" cy="120" r="16" fill="#F43F5E"/></svg>`,
  },
  {
    id: 'asset-nature-olive-branch',
    title: 'Golden Laurel Branch',
    category: 'nature-botanical',
    tags: ['laurel', 'leaf', 'wedding', 'gold'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M60 200 Q100 110 186 42" fill="none" stroke="#D97706" stroke-width="6" stroke-linecap="round"/>${[[82, 162, -25], [104, 130, 35], [122, 102, -30], [148, 76, 30], [164, 54, -20]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="9" fill="#F59E0B" transform="rotate(${r} ${x} ${y})"/>`).join('')}</svg>`,
  },
  {
    id: 'asset-nature-monstera',
    title: 'Tropical Monstera Leaf',
    category: 'nature-botanical',
    tags: ['leaf', 'tropical', 'green', 'summer'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 26 C188 46 210 124 176 176 C144 218 96 218 64 176 C30 124 52 46 120 26 Z" fill="#059669"/><line x1="120" y1="36" x2="120" y2="216" stroke="#A7F3D0" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'asset-nature-crescent-stars',
    title: 'Dreamy Moon & Sparkles',
    category: 'nature-botanical',
    tags: ['moon', 'night', 'stars', 'dream'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M138 36 A80 80 0 1 0 204 160 A64 64 0 0 1 138 36 Z" fill="#FACC15"/><polygon points="174,56 180,72 196,78 180,84 174,100 168,84 152,78 168,72" fill="#FDE047"/></svg>`,
  },
  {
    id: 'asset-nature-butterfly',
    title: 'Pastel Monarch Butterfly',
    category: 'nature-botanical',
    tags: ['butterfly', 'nature', 'spring', 'cute'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 118 C82 54 24 44 30 98 C34 134 78 144 120 128 Z" fill="#A855F7"/><path d="M120 118 C158 54 216 44 210 98 C206 134 162 144 120 128 Z" fill="#A855F7"/><path d="M120 128 C78 136 52 178 78 196 C100 208 116 176 120 144 Z" fill="#C084FC"/><path d="M120 128 C162 136 188 178 162 196 C140 208 124 176 120 144 Z" fill="#C084FC"/><rect x="115" y="78" width="10" height="84" rx="5" fill="#1E293B"/></svg>`,
  },
  {
    id: 'asset-nature-rainbow',
    title: 'Pastel Rainbow Arc',
    category: 'nature-botanical',
    tags: ['rainbow', 'pastel', 'kids', 'sky'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200" fill="none" stroke-linecap="round"><path d="M36 170 A124 124 0 0 1 284 170" stroke="#FB7185" stroke-width="18"/><path d="M58 170 A102 102 0 0 1 262 170" stroke="#FBBF24" stroke-width="18"/><path d="M80 170 A80 80 0 0 1 240 170" stroke="#34D399" stroke-width="18"/><path d="M102 170 A58 58 0 0 1 218 170" stroke="#60A5FA" stroke-width="18"/></svg>`,
  },

  // Arrows & Icons Expansion (6)
  {
    id: 'asset-icon-curved-arrow',
    title: 'Curved Callout Arrow',
    category: 'arrows-icons',
    tags: ['arrow', 'pointer', 'callout', 'note'],
    svg: iconSvg('<path d="M46 178 Q84 62 186 76"/><polyline points="154,48 192,78 158,108"/>', '#2563EB', 14),
  },
  {
    id: 'asset-icon-sparkles-trio',
    title: 'Magic AI Sparkle Trio',
    category: 'arrows-icons',
    tags: ['sparkle', 'magic', 'ai', 'stars'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="#F59E0B"><path d="M104 34 L120 88 L174 104 L120 120 L104 174 L88 120 L34 104 L88 88 Z"/><path d="M182 142 L190 166 L214 174 L190 182 L182 206 L174 182 L150 174 L174 166 Z"/></svg>`,
  },
  {
    id: 'asset-icon-location-pin',
    title: 'Map Location Marker',
    category: 'arrows-icons',
    tags: ['location', 'map', 'travel', 'venue'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><path d="M120 26 C76 26 44 58 44 102 C44 158 120 218 120 218 C120 218 196 158 196 102 C196 58 164 26 120 26 Z" fill="#EF4444"/><circle cx="120" cy="98" r="30" fill="#FFFFFF"/></svg>`,
  },
  {
    id: 'asset-icon-camera-pro',
    title: 'Studio Camera Badge',
    category: 'arrows-icons',
    tags: ['camera', 'photo', 'studio', 'icon'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><rect x="28" y="68" width="184" height="126" rx="22" fill="#0F172A"/><polygon points="78,68 94,42 146,42 162,68" fill="#1E293B"/><circle cx="120" cy="131" r="38" fill="#38BDF8" stroke="#FFFFFF" stroke-width="8"/><circle cx="120" cy="131" r="16" fill="#0284C7"/></svg>`,
  },
  {
    id: 'asset-icon-calendar-date',
    title: 'Event Calendar Icon',
    category: 'arrows-icons',
    tags: ['calendar', 'date', 'event', 'invite'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><rect x="34" y="48" width="172" height="162" rx="20" fill="#FFFFFF" stroke="#1E293B" stroke-width="10"/><path d="M34 94 H206" stroke="#1E293B" stroke-width="10"/><rect x="34" y="48" width="172" height="46" rx="14" fill="#EF4444"/><text x="120" y="168" text-anchor="middle" fill="#0F172A" font-size="60" font-weight="800">14</text></svg>`,
  },
  {
    id: 'asset-icon-phone-ring',
    title: 'Contact Phone Icon',
    category: 'arrows-icons',
    tags: ['phone', 'call', 'business', 'card'],
    svg: badgeSvg('#16A34A', '#15803D', '<path d="M84 82 C78 92 84 120 104 140 C124 160 152 166 162 160 L172 142 L148 130 L138 140 C124 134 110 120 104 106 L114 96 L102 72 Z" fill="#FFFFFF"/>'),
  },

  // Stickers & Washi Tape Expansion (7)
  {
    id: 'asset-tape-rose-dots',
    title: 'Rose Polka Washi Tape',
    category: 'stickers',
    tags: ['tape', 'rose', 'pastel', 'polaroid'],
    svg: tapeSvg('#FBCFE8', '<g fill="#F43F5E" fill-opacity="0.45"><circle cx="72" cy="48" r="7"/><circle cx="132" cy="72" r="7"/><circle cx="192" cy="46" r="7"/><circle cx="252" cy="72" r="7"/><circle cx="304" cy="48" r="7"/></g>', 3),
  },
  {
    id: 'asset-tape-gold-foil',
    title: 'Gold Foil Masking Tape',
    category: 'stickers',
    tags: ['tape', 'gold', 'luxury', 'scrapbook'],
    svg: tapeSvg('#FDE047', '<line x1="36" y1="60" x2="324" y2="60" stroke="#D97706" stroke-width="4" stroke-dasharray="14 10"/>', -5),
  },
  {
    id: 'asset-tape-mint-grid',
    title: 'Mint Grid Washi Tape',
    category: 'stickers',
    tags: ['tape', 'mint', 'grid', 'pastel'],
    svg: tapeSvg('#A7F3D0', '<g stroke="#059669" stroke-opacity="0.35" stroke-width="2"><line x1="40" y1="45" x2="320" y2="45"/><line x1="40" y1="75" x2="320" y2="75"/></g>', -3),
  },
  {
    id: 'asset-sticker-memories',
    title: 'Polaroid Memories Stamp',
    category: 'stickers',
    tags: ['memories', 'album', 'stamp', 'retro'],
    svg: badgeSvg('#7C3AED', '#6D28D9', '', 'MEMORIES', 'pill'),
  },
  {
    id: 'asset-sticker-bestday',
    title: 'Best Day Ever Badge',
    category: 'stickers',
    tags: ['best day', 'happy', 'birthday', 'sticker'],
    svg: badgeSvg('#F97316', '#EA580C', '<text x="120" y="110" text-anchor="middle" fill="#FFFBEB" font-size="24" font-weight="800">BEST DAY</text>', 'EVER!'),
  },
  {
    id: 'asset-sticker-new-drop',
    title: 'Neon NEW! Tag',
    category: 'stickers',
    tags: ['new', 'badge', 'promo', 'sticker'],
    svg: badgeSvg('#06B6D4', '#2563EB', '', 'NEW!', 'burst'),
  },
  {
    id: 'asset-sticker-hand-heart',
    title: 'Cute Korean Finger Heart',
    category: 'stickers',
    tags: ['heart', 'love', 'cute', 'kawaii'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="92" fill="#FFF1F2" stroke="#FDA4AF" stroke-width="6"/><path d="M120 112 C94 84 68 58 84 42 C96 30 114 48 120 62 C126 48 144 30 156 42 C172 58 146 84 120 112 Z" fill="#F43F5E"/><rect x="92" y="114" width="56" height="72" rx="22" fill="#FDBA74" stroke="#EA580C" stroke-width="5"/></svg>`,
  },

  // Video Overlays & HUD Expansion (5)
  {
    id: 'asset-video-sub-box',
    title: 'Cinema Subtitle Matte Box',
    category: 'video-overlays',
    tags: ['subtitle', 'caption', 'box', 'video'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 180" width="1000" height="180"><rect x="40" y="24" width="920" height="132" rx="28" fill="#0F172A" fill-opacity="0.78" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="4"/></svg>`,
  },
  {
    id: 'asset-video-cinematic-bars',
    title: 'Anamorphic 2.39:1 Letterbox',
    category: 'video-overlays',
    tags: ['cinema', 'letterbox', 'film', 'video'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><rect x="0" y="0" width="1280" height="92" fill="#000000"/><rect x="0" y="628" width="1280" height="92" fill="#000000"/></svg>`,
  },
  {
    id: 'asset-video-battery-cam',
    title: 'Camcorder Battery & Audio HUD',
    category: 'video-overlays',
    tags: ['hud', 'camera', 'battery', 'vlog'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120" width="360" height="120"><rect x="24" y="34" width="88" height="44" rx="8" fill="none" stroke="#FFFFFF" stroke-width="5"/><rect x="32" y="42" width="60" height="28" rx="4" fill="#22C55E"/><rect x="114" y="48" width="10" height="16" rx="2" fill="#FFFFFF"/><text x="150" y="66" fill="#FFFFFF" font-family="monospace" font-size="28" font-weight="bold">HD 60FPS</text></svg>`,
  },
  {
    id: 'asset-video-live-pill',
    title: 'Live Broadcast Indicator',
    category: 'video-overlays',
    tags: ['live', 'stream', 'broadcast', 'video'],
    svg: badgeSvg('#EF4444', '#DC2626', '<circle cx="62" cy="120" r="12" fill="#FFFFFF"/>', 'LIVE', 'pill'),
  },
  {
    id: 'asset-video-vlog-date',
    title: 'Travel Vlog Stamp Overlay',
    category: 'video-overlays',
    tags: ['vlog', 'travel', 'date', 'video'],
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120" width="420" height="120"><rect x="12" y="16" width="396" height="88" rx="16" fill="#0F172A" fill-opacity="0.7" stroke="#F59E0B" stroke-width="4"/><text x="210" y="72" text-anchor="middle" fill="#FEF3C7" font-family="monospace" font-size="34" font-weight="bold">VLOG · EP.01</text></svg>`,
  },
];

export const PREMADE_BACKGROUND_PRESETS: PremadeBackgroundPreset[] = [
  {
    id: 'bg-wedding-cream',
    title: 'Wedding Ivory & Gold',
    useCase: 'Wedding',
    tags: ['wedding', 'invitation', 'gold', 'cream', 'vivah'],
    background: {
      type: 'gradient3',
      color1: '#FFFDF7',
      color2: '#FEF3C7',
      color3: '#FDE68A',
      gradientAngle: 145,
    },
    previewCss: 'linear-gradient(145deg, #FFFDF7, #FEF3C7, #FDE68A)',
  },
  {
    id: 'bg-wedding-rose',
    title: 'Blush Silk Romance',
    useCase: 'Wedding',
    tags: ['wedding', 'rose', 'pastel', 'romantic'],
    background: {
      type: 'gradient3',
      color1: '#FFF1F2',
      color2: '#FCE7F3',
      color3: '#FBCFE8',
      gradientAngle: 135,
    },
    previewCss: 'linear-gradient(135deg, #FFF1F2, #FCE7F3, #FBCFE8)',
  },
  {
    id: 'bg-poster-crimson',
    title: 'Festive Crimson Gold',
    useCase: 'Poster',
    tags: ['poster', 'nepali', 'festival', 'dashain', 'banner'],
    background: {
      type: 'gradient2',
      color1: '#991B1B',
      color2: '#450A0A',
      gradientAngle: 160,
    },
    previewCss: 'linear-gradient(160deg, #991B1B, #450A0A)',
  },
  {
    id: 'bg-biz-navy',
    title: 'Executive Slate Navy',
    useCase: 'Business Card',
    tags: ['business', 'card', 'corporate', 'clean'],
    background: {
      type: 'gradient2',
      color1: '#0F172A',
      color2: '#1E3A8A',
      gradientAngle: 135,
    },
    previewCss: 'linear-gradient(135deg, #0F172A, #1E3A8A)',
  },
  {
    id: 'bg-social-aurora',
    title: 'Social Neon Aurora',
    useCase: 'Social',
    tags: ['social', 'instagram', 'youtube', 'modern'],
    background: {
      type: 'gradient3',
      color1: '#312E81',
      color2: '#7C3AED',
      color3: '#EC4899',
      gradientAngle: 125,
    },
    previewCss: 'linear-gradient(125deg, #312E81, #7C3AED, #EC4899)',
  },
  {
    id: 'bg-banner-sunrise',
    title: 'Himalayan Sunrise',
    useCase: 'Banner',
    tags: ['banner', 'flex', 'sunrise', 'nepal', 'travel'],
    background: {
      type: 'gradient3',
      color1: '#1E293B',
      color2: '#EA580C',
      color3: '#FACC15',
      gradientAngle: 180,
    },
    previewCss: 'linear-gradient(180deg, #1E293B, #EA580C, #FACC15)',
  },
  {
    id: 'bg-print-linen',
    title: 'Warm Archival Linen',
    useCase: 'Print',
    tags: ['print', 'collage', 'family', 'texture'],
    background: {
      type: 'texture',
      color1: '#FAF7F2',
      color2: '#E7E5E4',
      textureType: 'linen',
    },
    previewCss: '#FAF7F2',
  },
  {
    id: 'bg-grid-blueprint',
    title: 'Studio Blueprint Grid',
    useCase: 'Business Card',
    tags: ['grid', 'tech', 'portfolio', 'clean'],
    background: {
      type: 'pattern',
      color1: '#EFF6FF',
      color2: '#BFDBFE',
      patternType: 'grid',
    },
    previewCss: 'linear-gradient(135deg, #EFF6FF, #DBEAFE)',
  },
  {
    id: 'bg-pastel-mint',
    title: 'Soft Matcha Mint',
    useCase: 'Social',
    tags: ['pastel', 'mint', 'calm', 'aesthetic'],
    background: {
      type: 'gradient3',
      color1: '#ECFDF5',
      color2: '#D1FAE5',
      color3: '#A7F3D0',
      gradientAngle: 140,
    },
    previewCss: 'linear-gradient(140deg, #ECFDF5, #D1FAE5, #A7F3D0)',
  },
  {
    id: 'bg-pastel-lavender',
    title: 'Dreamy Lavender Mist',
    useCase: 'Social',
    tags: ['pastel', 'lavender', 'dreamy', 'quote'],
    background: {
      type: 'gradient3',
      color1: '#F5F3FF',
      color2: '#EDE9FE',
      color3: '#DDD6FE',
      gradientAngle: 135,
    },
    previewCss: 'linear-gradient(135deg, #F5F3FF, #EDE9FE, #DDD6FE)',
  },
  {
    id: 'bg-royal-emerald',
    title: 'Royal Emerald Velvet',
    useCase: 'Wedding',
    tags: ['wedding', 'emerald', 'green', 'luxury'],
    background: {
      type: 'gradient2',
      color1: '#064E3B',
      color2: '#022C22',
      gradientAngle: 145,
    },
    previewCss: 'linear-gradient(145deg, #064E3B, #022C22)',
  },
  {
    id: 'bg-obsidian-matte',
    title: 'Obsidian Matte Charcoal',
    useCase: 'Poster',
    tags: ['dark', 'black', 'luxury', 'tech'],
    background: {
      type: 'gradient2',
      color1: '#18181B',
      color2: '#09090B',
      gradientAngle: 155,
    },
    previewCss: 'linear-gradient(155deg, #18181B, #09090B)',
  },
  {
    id: 'bg-pastel-peach',
    title: 'Peach Sunset Cream',
    useCase: 'Social',
    tags: ['pastel', 'peach', 'warm', 'instagram'],
    background: {
      type: 'gradient3',
      color1: '#FFF7ED',
      color2: '#FFEDD5',
      color3: '#FED7AA',
      gradientAngle: 140,
    },
    previewCss: 'linear-gradient(140deg, #FFF7ED, #FFEDD5, #FED7AA)',
  },
  {
    id: 'bg-pastel-sky',
    title: 'Himalayan Sky Mist',
    useCase: 'Social',
    tags: ['pastel', 'sky', 'blue', 'calm'],
    background: {
      type: 'gradient3',
      color1: '#F0F9FF',
      color2: '#E0F2FE',
      color3: '#BAE6FD',
      gradientAngle: 135,
    },
    previewCss: 'linear-gradient(135deg, #F0F9FF, #E0F2FE, #BAE6FD)',
  },
  {
    id: 'bg-pastel-butter',
    title: 'Soft Buttercream Gold',
    useCase: 'Wedding',
    tags: ['pastel', 'butter', 'yellow', 'invite'],
    background: {
      type: 'gradient3',
      color1: '#FEFCE8',
      color2: '#FEF9C3',
      color3: '#FDE68A',
      gradientAngle: 150,
    },
    previewCss: 'linear-gradient(150deg, #FEFCE8, #FEF9C3, #FDE68A)',
  },
  {
    id: 'bg-terrazzo-studio',
    title: 'Nordic Terrazzo Speckle',
    useCase: 'Print',
    tags: ['terrazzo', 'texture', 'print', 'craft'],
    background: {
      type: 'texture',
      color1: '#FAF9F6',
      color2: '#E2E8F0',
      textureType: 'terrazzo',
    },
    previewCss: '#FAF9F6',
  },
  {
    id: 'bg-checker-pastel',
    title: 'Retro Pastel Checker',
    useCase: 'Social',
    tags: ['checker', 'pattern', 'retro', 'cute'],
    background: {
      type: 'pattern',
      color1: '#FDF2F8',
      color2: '#F472B6',
      patternType: 'checker',
    },
    previewCss: 'linear-gradient(135deg, #FDF2F8, #FBCFE8)',
  },
  {
    id: 'bg-nepali-haldi',
    title: 'Festive Marigold Haldi',
    useCase: 'Wedding',
    tags: ['haldi', 'wedding', 'marigold', 'nepali'],
    background: {
      type: 'gradient3',
      color1: '#FEF3C7',
      color2: '#FCD34D',
      color3: '#F59E0B',
      gradientAngle: 135,
    },
    previewCss: 'linear-gradient(135deg, #FEF3C7, #FCD34D, #F59E0B)',
  },
];

export function recolorSvgDataUrl(url: string, tintColor: string): string {
  if (!url || !tintColor || !url.startsWith('data:image/svg+xml')) return url;
  try {
    const commaIdx = url.indexOf(',');
    if (commaIdx === -1) return url;
    const meta = url.slice(0, commaIdx);
    const body = url.slice(commaIdx + 1);
    let markup = meta.includes(';base64') ? atob(body) : decodeURIComponent(body);
    markup = markup
      .replace(/fill=(['"])(?!none|url\(|transparent)[^'"]*\1/gi, `fill="${tintColor}"`)
      .replace(/stroke=(['"])(?!none|url\(|transparent)[^'"]*\1/gi, `stroke="${tintColor}"`);
    return svgMarkupToDataUrl(markup);
  } catch {
    return url;
  }
}

