export type AppLanguage = 'en' | 'ne' | 'hi';

export const LANGUAGE_OPTIONS: { id: AppLanguage; label: string; nativeLabel: string }[] = [
  { id: 'en', label: 'English (Default)', nativeLabel: 'English' },
  { id: 'ne', label: 'Nepali', nativeLabel: 'नेपाली' },
  { id: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export interface TranslationStrings {
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  startCreating: string;
  designStudio: string;
  videoStudio: string;
  bulkImageTools: string;
  trySamplePhotos: string;
  openStudio: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  selectFiles: string;
  folder: string;
  restoreSession: string;
  sessionDetected: string;
  navAutoLayouts: string;
  navPrintTiff: string;
  navBulkStudio: string;
  navPrivacy: string;
  collageStudio: string;
  passportStudio: string;
  bulkStudio: string;
  shortCollage: string;
  shortDesign: string;
  shortVideo: string;
  shortPassport: string;
  shortBulk: string;
  pastelThemesLabel: string;
  newProject: string;
  preview: string;
  open: string;
  save: string;
  exportBtn: string;
  settings: string;
  shortcuts: string;
  themes: string;
  photosCount: string;
  // Landing page sections
  landingBadge130: string;
  landingDesc130: string;
  landingBadgeDesign: string;
  landingDescDesign: string;
  landingBadgeFormats: string;
  landingDescFormats: string;
  landingDescPhotos: string;
  landingSec1Title: string;
  landingSec1Desc: string;
  landingCard1Title: string;
  landingCard1Desc: string;
  landingCard2Title: string;
  landingCard2Desc: string;
  landingCard3Title: string;
  landingCard3Desc: string;
  landingSec2Title: string;
  landingSec2Desc: string;
  landingSec3Title: string;
  landingSec3Desc: string;
  launchCollageStudio: string;
  openBulkStudioBtn: string;
  // Sidebar tabs
  tabPhotos: string;
  tabAssets: string;
  tabThemes: string;
  tabLayouts: string;
  tabBackdrop: string;
  tabShapes: string;
  tabEnhance: string;
  tabAiEdit: string;
  tabText: string;
  tabStickers: string;
  tabLayers: string;
  tabPassport: string;
  tabBulk: string;
  // Design Studio tabs & UI
  designTabStart: string;
  designTabDraw: string;
  designTabShapes: string;
  designTabText: string;
  designTabAssets: string;
  designTabPhotos: string;
  designTabBg: string;
  designTabLayers: string;
  designPresetsTitle: string;
  designStartersTitle: string;
  designDrawToolsTitle: string;
  designClearStrokes: string;
  designSendCollage: string;
  designSendVideo: string;
  designExportBtn: string;
  designBgTitle: string;
  // Video Studio UI
  videoTabMedia: string;
  videoTabText: string;
  videoTabInspector: string;
  videoTabAi: string;
  videoExportBtn: string;
  videoPlayBtn: string;
  videoPauseBtn: string;
  videoSplitBtn: string;
  videoDuplicateBtn: string;
  videoDeleteBtn: string;
  videoAddTextBtn: string;
  videoAddSubtitleBtn: string;
  videoImportCollageBtn: string;
  // Passport Studio UI
  passportTemplatesTitle: string;
  passportStageTitle: string;
  passportSheetTitle: string;
  passportPremade: string;
  passportCustom: string;
  passportSingleView: string;
  passportSheetView: string;
  passportRemoveBg: string;
  passportEnhance: string;
  passportDownloadSingle: string;
  passportDownloadSheet: string;
  passportSendCollage: string;
  // Canvas toolbar
  swapDrag: string;
  freeMoveResize: string;
  shuffleLayout: string;
  guides: string;
  fit: string;
  dropPhoto: string;
  // Right sidebar
  canvasSettings: string;
  spacingPadding: string;
  photoGap: string;
  outerPadding: string;
  selectedPhotoCell: string;
  selectPhotoCell: string;
  highResExport: string;
  borderFrameStyle: string;
  polaroidCaption: string;
  borderThickness: string;
  customBorderColors: string;
  // AI Editing
  aiPromptEditTitle: string;
  aiPromptPlaceholder: string;
  applyAiEdit: string;
  generateAiArt: string;
  aiArtPlaceholder: string;
  // Settings Modal
  settingsTitle: string;
  languageLabel: string;
  languageDesc: string;
  studioThemeLabel: string;
  aiEditingSettings: string;
  aiDefaultBgEngine: string;
  aiModelInfo: string;
  developerTitle: string;
  developerName: string;
  developerRole: string;
  developerNote: string;
  close: string;
  // Bulk Studio
  bulkTitle: string;
  bulkSubtitle: string;
  toCollage: string;
  processImages: string;
  downloadAllZip: string;
  bulkResizeSection: string;
  bulkFormatSection: string;
  bulkEffectsSection: string;
  // Export Modal & Sharing
  exportModalTitle: string;
  exportModalSubtitle: string;
  shareDirectTitle: string;
  shareSystemBtn: string;
  shareWhatsappBtn: string;
  shareEmailBtn: string;
  shareCopyImgBtn: string;
  shareCopied: string;
  // Other modals
  previewTitle: string;
  cropModalTitle: string;
  cropApplyBtn: string;
  shortcutsTitle: string;
  eventsModalTitle: string;
  cancel: string;
  // Layers & Blending
  blendModeLabel: string;
  hideLayer: string;
  showLayer: string;
  showAllLayers: string;
  // PWA & Offline
  pwaInstallBtn: string;
  pwaInstallTitle: string;
  pwaIosGuide: string;
  offlineBadge: string;
  // Top Quick Bar & Right Sidebar & Manual Asset/Shape Customization
  undo: string;
  redo: string;
  duplicate: string;
  deleteBtn: string;
  lockLabel: string;
  unlockLabel: string;
  bringForward: string;
  sendBackward: string;
  flipHorizontal: string;
  flipVertical: string;
  cornerRadiusLabel: string;
  recolorTintLabel: string;
  tintColorLabel: string;
  widthScaleLabel: string;
  heightScaleLabel: string;
  positionXLabel: string;
  positionYLabel: string;
  sizeLabel: string;
  rotationLabel: string;
  opacityLabel: string;
  shadowBlurLabel: string;
  shadowColorLabel: string;
  fillColorLabel: string;
  gradient2Label: string;
  borderColorLabel: string;
  textOnElementLabel: string;
  fontFamilyLabel: string;
  fontSizeLabel: string;
  textColorLabel: string;
  alignmentLabel: string;
  resetLabel: string;
  backgroundTabTitle: string;
  bgZoomLabel: string;
  bgRotateLabel: string;
  bgPanXLabel: string;
  bgPanYLabel: string;
  bgBlurLabel: string;
  bgFitContain: string;
  bgFillCover: string;
  // Assets & Shapes & Modals
  assetsLibraryTitle: string;
  searchAssetsPlaceholder: string;
  allCategories: string;
  uploadCustomAsset: string;
  generateAiAssetBtn: string;
  quickInspectorTitle: string;
  eventsWeddingTemplates: string;
  applyTemplateBtn: string;
  addTextBtn: string;
  addShapeBtn: string;
  uploadFontBtn: string;
  customQrLabel: string;
  zoomLabel: string;
  panLabel: string;
  brightnessLabel: string;
  contrastLabel: string;
  saturationLabel: string;
  filterLabel: string;
  shapeMaskLabel: string;
  aspectRatioLabel: string;
  pagesTitle: string;
  addPageBtn: string;
  toolsDrawerLabel: string;
  propertiesDrawerLabel: string;
  offlineFallbackNotice: string;
  // Firebase Auth, Cloud Save & Homepage Directory
  googleLoginBtn: string;
  emailLoginBtn: string;
  accountBtn: string;
  signInTitle: string;
  createAccountBtn: string;
  signOutBtn: string;
  saveToCloudBtn: string;
  savedToCloudMsg: string;
  cloudAccountTitle: string;
  cloudAccountSubtitle: string;
  cloudProjectsTitle: string;
  noCloudProjectsDesc: string;
  verifyEmailTitle: string;
  verifyEmailDesc: string;
  resendVerificationBtn: string;
  refreshStatusBtn: string;
  forgotPasswordBtn: string;
  emailPlaceholder: string;
  passwordPlaceholder: string;
  namePlaceholder: string;
  syncPrefsBtn: string;
  loadPrefsBtn: string;
  studiosDirectoryTitle: string;
  studiosDirectorySubtitle: string;
  photoEditorTitle: string;
  photoEditorDesc: string;
  openStudioArrow: string;
}

const EN: TranslationStrings = {
  tagline: '100 Photos. One Canvas. Unlimited Creativity.',
  heroTitle: 'Create Beautiful Photo Collages Instantly.',
  heroSubtitle:
    'Upload up to 100 photos, customize shapes, custom fonts, background removal, and AI editing, and export print-ready TIFF, PNG, JPEG, or WebP — completely free.',
  startCreating: 'START CREATING',
  designStudio: 'Design Studio',
  videoStudio: 'Video Studio',
  bulkImageTools: 'BULK IMAGE TOOLS',
  trySamplePhotos: 'Try Sample Photos',
  openStudio: 'Open Studio',
  dropzoneTitle: 'Drop up to 100 photos here or paste from clipboard',
  dropzoneSubtitle: 'JPG, PNG, WebP, TIFF, AVIF, GIF · Local-first · Zero watermarks',
  selectFiles: 'Select Files',
  folder: 'Folder',
  restoreSession: 'Restore Previous Session',
  sessionDetected: 'Unsaved local studio session detected',
  navAutoLayouts: 'Auto Layouts',
  navPrintTiff: 'Print & TIFF',
  navBulkStudio: 'Bulk Studio',
  navPrivacy: 'Privacy',
  collageStudio: 'Collage Studio',
  passportStudio: 'Passport ID',
  bulkStudio: 'Bulk Studio',
  shortCollage: 'Collage',
  shortDesign: 'Design',
  shortVideo: 'Video',
  shortPassport: 'Passport',
  shortBulk: 'Bulk',
  pastelThemesLabel: 'Pastel Themes',
  newProject: 'New',
  preview: 'Preview',
  open: 'Open',
  save: 'Save',
  exportBtn: 'Export',
  settings: 'Settings',
  shortcuts: 'Shortcuts',
  themes: 'Studio Themes',
  photosCount: 'photos',
  landingBadge130: '130+ Assets',
  landingDesc130: 'Vectors, Polaroid & Gold frames, shapes & brushes',
  landingBadgeDesign: 'Design Studio',
  landingDescDesign: 'From-scratch graphic editor with Nepali/English AI tools',
  landingBadgeFormats: '8 Formats',
  landingDescFormats: 'TIFF (600 DPI), PNG, JPEG, WebP, AVIF, BMP, SVG, MP4',
  landingDescPhotos: 'Zero accounts, zero paywalls, zero watermarks',
  landingSec1Title: '01. Complete Collage, Shape & Typography Studio',
  landingSec1Desc:
    'Combine 23 adaptive layouts, 24 vector photo mask shapes, custom uploaded fonts (.ttf/.otf/.woff2), and local or online AI background removal in one workspace.',
  landingCard1Title: '23 Layouts & All Shapes',
  landingCard1Desc:
    'Arch Gallery, Hexagon Hive, Heart Mosaic, Diamond Grid, Scrapbook, Polaroid, Filmstrip, and Custom Manual Grids with full layer control.',
  landingCard2Title: 'BG Remover & Photo Enhancer',
  landingCard2Desc:
    'Remove backgrounds locally (Edge Flood, Chroma Key, Contrast) or with Online AI segmentation. Enhance highlights, shadows, clarity, and tone.',
  landingCard3Title: 'Bulk Studio & Custom Fonts',
  landingCard3Desc:
    'Upload custom font files or Google Fonts, process 100 photos in batches, and download as TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG, or ZIP.',
  landingSec2Title: '02. Print-Lab TIFF & Multi-Format Output',
  landingSec2Desc:
    'Export uncompressed 32-bit RGBA TIFFs with embedded DPI resolution tags alongside PNG, JPEG, WebP, AVIF, BMP, SVG, and ICO up to 12K or tiled ZIPs.',
  landingSec3Title: '03. Local-First by Default, Online AI Optional',
  landingSec3Desc:
    'Every collage layout, filter, TIFF export, and local background removal executes inside your browser. Online AI editing is always ready when you need it.',
  launchCollageStudio: 'Launch Collage Studio',
  openBulkStudioBtn: 'Open Bulk Studio',
  tabPhotos: 'Photos',
  tabAssets: 'Assets',
  tabThemes: 'Themes',
  tabLayouts: 'Layouts',
  tabBackdrop: 'Backdrop',
  tabShapes: 'Shapes',
  tabEnhance: 'Enhance',
  tabAiEdit: 'AI Edit',
  tabText: 'Text',
  tabStickers: 'Stickers',
  tabLayers: 'Layers',
  tabPassport: 'Passport',
  tabBulk: 'Bulk',
  designTabStart: 'Start',
  designTabDraw: 'Draw',
  designTabShapes: 'Shapes',
  designTabText: 'Text',
  designTabAssets: 'Assets',
  designTabPhotos: 'Photos',
  designTabBg: 'Bg',
  designTabLayers: 'Layers',
  designPresetsTitle: 'Canvas Artboard Size',
  designStartersTitle: 'Quick Scratch Starters',
  designDrawToolsTitle: 'Brush & Freehand Tools',
  designClearStrokes: 'Clear All Strokes',
  designSendCollage: 'To Collage',
  designSendVideo: 'To Video',
  designExportBtn: 'Export Design',
  designBgTitle: 'Canvas Background',
  videoTabMedia: 'Media',
  videoTabText: 'Text & Sub',
  videoTabInspector: 'Edit Clip',
  videoTabAi: 'AI Video',
  videoExportBtn: 'Export Video',
  videoPlayBtn: 'Play',
  videoPauseBtn: 'Pause',
  videoSplitBtn: 'Split',
  videoDuplicateBtn: 'Duplicate',
  videoDeleteBtn: 'Delete',
  videoAddTextBtn: 'Add Text Clip',
  videoAddSubtitleBtn: 'Add Subtitle',
  videoImportCollageBtn: 'Import Collage Page',
  passportTemplatesTitle: 'ID Size & Templates',
  passportStageTitle: 'Photo Adjust & Preview',
  passportSheetTitle: 'Print Sheet & Export',
  passportPremade: 'Premade',
  passportCustom: 'Custom Size',
  passportSingleView: 'Single Photo',
  passportSheetView: 'Print Sheet',
  passportRemoveBg: 'Remove BG',
  passportEnhance: 'Auto Enhance',
  passportDownloadSingle: 'Download Single',
  passportDownloadSheet: 'Download Print Sheet',
  passportSendCollage: 'Send to Collage',
  swapDrag: 'Swap Drag',
  freeMoveResize: 'Free Move / Resize',
  shuffleLayout: 'Shuffle Layout',
  guides: 'Guides',
  fit: 'Fit',
  dropPhoto: 'Drop photo',
  canvasSettings: 'Canvas Settings',
  spacingPadding: 'Spacing & Padding',
  photoGap: 'Photo Gap',
  outerPadding: 'Outer Padding',
  selectedPhotoCell: 'Selected Photo & Cell',
  selectPhotoCell: 'Select a Photo Cell',
  highResExport: 'High-Res Export (TIFF / PNG / JPG)',
  borderFrameStyle: 'Border & Frame Style',
  polaroidCaption: 'Polaroid Caption',
  borderThickness: 'Border Thickness',
  customBorderColors: 'Custom Border Colors',
  aiPromptEditTitle: 'AI Prompt Photo Editor',
  aiPromptPlaceholder: 'Describe edit (e.g. "Warm golden hour, remove background, crisp portrait")...',
  applyAiEdit: 'Apply AI Edit to Photo',
  generateAiArt: 'Create AI Vector Graphic',
  aiArtPlaceholder: 'Describe artwork or backdrop (e.g. "Mountain sunrise minimalist poster")...',
  settingsTitle: 'Studio Settings & Developer',
  languageLabel: 'Interface Language',
  languageDesc: 'Choose English (Default), Nepali (नेपाली), or Hindi (हिन्दी).',
  studioThemeLabel: 'Workspace Theme',
  aiEditingSettings: 'AI Editing Engine',
  aiDefaultBgEngine: 'Default Background Remover',
  aiModelInfo: 'Powered by Gemini 4 Hydrogen + Local Pixel Engine (zero watermarks, no login)',
  developerTitle: 'Developer & Studio Info',
  developerName: 'Rahul Shah',
  developerRole: 'Lead Developer & AI Studio Architect',
  developerNote:
    'HereCollage is built for effortless 100-photo collages, print-ready TIFF exports, local & AI photo editing, and bulk processing with full Nepali, Hindi, and English support.',
  close: 'Done',
  bulkTitle: 'Bulk Image Studio',
  bulkSubtitle: 'Process up to 100 images · TIFF, PNG, JPG & AI tools',
  toCollage: 'To Collage',
  processImages: 'Process Images',
  downloadAllZip: 'Download All as ZIP',
  bulkResizeSection: '1. Bulk Resize & Crop',
  bulkFormatSection: '2. Format, DPI & Naming',
  bulkEffectsSection: '3. Batch AI & Adjustments',
  exportModalTitle: 'High-Resolution Export Studio',
  exportModalSubtitle:
    'Rendered locally from original source photos · TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG, ICO · Zero watermarks',
  shareDirectTitle: 'Share Directly After Export',
  shareSystemBtn: 'Share File',
  shareWhatsappBtn: 'WhatsApp',
  shareEmailBtn: 'Email',
  shareCopyImgBtn: 'Copy Image',
  shareCopied: 'Copied!',
  previewTitle: 'Before & After Preview & Metadata',
  cropModalTitle: 'Precision Photo Crop & Ratio Tool',
  cropApplyBtn: 'Apply Crop',
  shortcutsTitle: 'Studio Keyboard Shortcuts & Tips',
  eventsModalTitle: 'Wedding, Event & Business Designer',
  cancel: 'Cancel',
  blendModeLabel: 'Blend Mode',
  hideLayer: 'Hide Layer',
  showLayer: 'Show Layer',
  showAllLayers: 'Show All Hidden',
  pwaInstallBtn: 'Install App',
  pwaInstallTitle: 'Install HereCollage Offline App',
  pwaIosGuide: 'Tap the browser Share icon and select "Add to Home Screen" to use HereCollage offline anytime.',
  offlineBadge: 'Offline Mode — All local tools & AI fallbacks active',
  undo: 'Undo',
  redo: 'Redo',
  duplicate: 'Duplicate',
  deleteBtn: 'Delete',
  lockLabel: 'Lock',
  unlockLabel: 'Unlock',
  bringForward: 'Bring Forward',
  sendBackward: 'Send Backward',
  flipHorizontal: 'Flip H',
  flipVertical: 'Flip V',
  cornerRadiusLabel: 'Corner Radius',
  recolorTintLabel: 'Recolor / Tint Asset',
  tintColorLabel: 'Tint Color',
  widthScaleLabel: 'Width Scale',
  heightScaleLabel: 'Height Scale',
  positionXLabel: 'Position X',
  positionYLabel: 'Position Y',
  sizeLabel: 'Size',
  rotationLabel: 'Rotation',
  opacityLabel: 'Opacity',
  shadowBlurLabel: 'Shadow Blur',
  shadowColorLabel: 'Shadow Color',
  fillColorLabel: 'Fill Color',
  gradient2Label: 'Gradient End',
  borderColorLabel: 'Border Color',
  textOnElementLabel: 'Text Inside Shape / Asset',
  fontFamilyLabel: 'Font Family',
  fontSizeLabel: 'Font Size',
  textColorLabel: 'Text Color',
  alignmentLabel: 'Alignment',
  resetLabel: 'Reset',
  backgroundTabTitle: 'Backdrop & Image Transform',
  bgZoomLabel: 'BG Zoom',
  bgRotateLabel: 'BG Rotation',
  bgPanXLabel: 'BG Pan X',
  bgPanYLabel: 'BG Pan Y',
  bgBlurLabel: 'BG Blur',
  bgFitContain: 'Fit',
  bgFillCover: 'Fill Cover',
  assetsLibraryTitle: 'Creative Assets Library',
  searchAssetsPlaceholder: 'Search 180+ icons, frames, shapes, textures...',
  allCategories: 'All',
  uploadCustomAsset: 'Import Image / SVG',
  generateAiAssetBtn: 'AI Generate Asset',
  quickInspectorTitle: 'Quick Edit',
  eventsWeddingTemplates: 'Wedding, Events & Business',
  applyTemplateBtn: 'Apply Template',
  addTextBtn: 'Add Text',
  addShapeBtn: 'Add Shape',
  uploadFontBtn: 'Upload Font',
  customQrLabel: 'Custom QR / Logo',
  zoomLabel: 'Zoom',
  panLabel: 'Pan',
  brightnessLabel: 'Brightness',
  contrastLabel: 'Contrast',
  saturationLabel: 'Saturation',
  filterLabel: 'Filter',
  shapeMaskLabel: 'Photo Shape Mask',
  aspectRatioLabel: 'Aspect Ratio',
  pagesTitle: 'Pages',
  addPageBtn: 'Add Page',
  toolsDrawerLabel: 'Tools',
  propertiesDrawerLabel: 'Edit',
  offlineFallbackNotice: 'Running offline local engine',
  googleLoginBtn: 'Google Login',
  emailLoginBtn: 'Email Login',
  accountBtn: 'Cloud Account',
  signInTitle: 'Sign In & Cloud Save',
  createAccountBtn: 'Create Account',
  signOutBtn: 'Sign Out',
  saveToCloudBtn: 'Save Data to Cloud',
  savedToCloudMsg: 'Saved project & user preferences to Firebase Cloud.',
  cloudAccountTitle: 'Firebase Account & Cloud Data',
  cloudAccountSubtitle: 'Save your profile, themes, languages, and project data across devices.',
  cloudProjectsTitle: 'Saved Cloud Projects',
  noCloudProjectsDesc: 'No cloud snapshots yet. Tap "Save Data to Cloud" to store your current studio info.',
  verifyEmailTitle: 'Verify Your Email Address',
  verifyEmailDesc: 'Check your inbox for a verification link to enable cloud saves, or sign in instantly with Google.',
  resendVerificationBtn: 'Resend Verification',
  refreshStatusBtn: 'I Verified, Refresh',
  forgotPasswordBtn: 'Reset Password',
  emailPlaceholder: 'you@example.com',
  passwordPlaceholder: 'Password (6+ characters)',
  namePlaceholder: 'Your Full Name',
  syncPrefsBtn: 'Save Theme & Language',
  loadPrefsBtn: 'Apply Cloud Preferences',
  studiosDirectoryTitle: 'All Creative Workspaces — Tap Any Tool to Launch',
  studiosDirectorySubtitle: 'Every capability below opens its dedicated studio directly with one tap.',
  photoEditorTitle: 'Pro Photo Editor',
  photoEditorDesc: 'Curves, healing brush, background removal, retouching, and layer adjustments.',
  openStudioArrow: 'Open',
};

const NE: TranslationStrings = {
  tagline: '१०० फोटोहरू। एउटै क्यानभास। असीमित सिर्जना।',
  heroTitle: 'आकर्षक फोटो कोलाज तुरुन्तै बनाउनुहोस्।',
  heroSubtitle:
    '१०० सम्म फोटो अपलोड गर्नुहोस्, आकार, कस्टम फन्ट, ब्याकग्राउन्ड रिमुभर र AI एडिटिङ प्रयोग गर्नुहोस्, र प्रिन्ट-रेडी TIFF, PNG, JPEG वा WebP नि:शुल्क डाउनलोड गर्नुहोस्।',
  startCreating: 'सुरु गर्नुहोस्',
  designStudio: 'डिजाइन स्टुडियो',
  videoStudio: 'भिडियो स्टुडियो',
  bulkImageTools: 'बल्क इमेज स्टुडियो',
  trySamplePhotos: 'नमूना फोटो प्रयास गर्नुहोस्',
  openStudio: 'स्टुडियो खोल्नुहोस्',
  dropzoneTitle: 'यहाँ १०० सम्म फोटो तान्नुहोस् वा पेस्ट गर्नुहोस्',
  dropzoneSubtitle: 'JPG, PNG, WebP, TIFF, AVIF, GIF · लोकल-फर्स्ट · वाटरमार्क बिना',
  selectFiles: 'फाइल छान्नुहोस्',
  folder: 'फोल्डर',
  restoreSession: 'अघिल्लो सत्र पुन: खोल्नुहोस्',
  sessionDetected: 'सुरक्षित गरिएको लोकल स्टुडियो सत्र भेटियो',
  navAutoLayouts: 'अटो लेआउट',
  navPrintTiff: 'प्रिन्ट र TIFF',
  navBulkStudio: 'बल्क स्टुडियो',
  navPrivacy: 'गोपनीयता',
  collageStudio: 'कोलाज स्टुडियो',
  passportStudio: 'पासपोर्ट ID',
  bulkStudio: 'बल्क स्टुडियो',
  shortCollage: 'कोलाज',
  shortDesign: 'डिजाइन',
  shortVideo: 'भिडियो',
  shortPassport: 'पासपोर्ट',
  shortBulk: 'बल्क',
  pastelThemesLabel: 'पास्टेल थिमहरू',
  newProject: 'नयाँ',
  preview: 'प्रिभ्यू',
  open: 'खोल्नुहोस्',
  save: 'सेभ',
  exportBtn: 'एक्सपोर्ट',
  settings: 'सेटिङ्स',
  shortcuts: 'सर्टकटहरू',
  themes: 'स्टुडियो थिमहरू',
  photosCount: 'फोटो',
  landingBadge130: '१३०+ एसेट्स',
  landingDesc130: 'भेक्टर, पोलारोइड र गोल्ड फ्रेम, आकार र ब्रशहरू',
  landingBadgeDesign: 'डिजाइन स्टुडियो',
  landingDescDesign: 'नेपाली र अंग्रेजी AI उपकरणसहित सुरुदेखि ग्राफिक डिजाइन',
  landingBadgeFormats: '८ फर्म्याट',
  landingDescFormats: 'TIFF (600 DPI), PNG, JPEG, WebP, AVIF, BMP, SVG, MP4',
  landingDescPhotos: 'बिना लगइन, बिना शुल्क, वाटरमार्क बिना',
  landingSec1Title: '०१. पूर्ण कोलाज, आकार र टाइपोग्राफी स्टुडियो',
  landingSec1Desc:
    '२३ अटो लेआउट, २४ भेक्टर फोटो आकार, कस्टम फन्ट (.ttf/.otf/.woff2), र लोकल वा अनलाइन AI ब्याकग्राउन्ड रिमुभर एउटै कार्यक्षेत्रमा प्रयोग गर्नुहोस्।',
  landingCard1Title: '२३ लेआउट र सबै आकारहरू',
  landingCard1Desc:
    'आर्च ग्यालेरी, हेक्सागन, हार्ट मोजाइक, डायमण्ड ग्रिड, स्क्र्यापबुक, पोलारोइड, फिल्मस्ट्रिप र पूर्ण लेयर नियन्त्रण।',
  landingCard2Title: 'ब्याकग्राउन्ड रिमुभर र फोटो सुधार',
  landingCard2Desc:
    'लोकल (Edge Flood, Chroma Key) वा अनलाइन AI बाट ब्याकग्राउन्ड हटाउनुहोस्। लाइट, क्ल्यारिटी र रङ सुधार्नुहोस्।',
  landingCard3Title: 'बल्क स्टुडियो र कस्टम फन्ट',
  landingCard3Desc:
    'कस्टम फन्ट वा गुगल फन्ट थप्नुहोस्, १०० फोटो एकैपटक एडिट गर्नुहोस् र TIFF, PNG, JPEG, WebP वा ZIP मा डाउनलोड गर्नुहोस्।',
  landingSec2Title: '०२. प्रिन्ट-ल्याब TIFF र बहु-फर्म्याट एक्सपोर्ट',
  landingSec2Desc:
    'DPI ट्याग सहित ३२-बिट TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG र ICO १२K सम्म वा टाइल ZIP मा एक्सपोर्ट गर्नुहोस्।',
  landingSec3Title: '०३. लोकल-फर्स्ट र सुरक्षित, अनलाइन AI वैकल्पिक',
  landingSec3Desc:
    'सबै कोलाज लेआउट, फिल्टर, TIFF एक्सपोर्ट र लोकल ब्याकग्राउन्ड रिमुभर तपाईंको ब्राउजरमै चल्छन्। आवश्यक पर्दा अनलाइन AI सधैँ तयार छ।',
  launchCollageStudio: 'कोलाज स्टुडियो खोल्नुहोस्',
  openBulkStudioBtn: 'बल्क स्टुडियो खोल्नुहोस्',
  tabPhotos: 'फोटो',
  tabAssets: 'एसेट्स',
  tabThemes: 'थिम',
  tabLayouts: 'लेआउट',
  tabBackdrop: 'पृष्ठभूमि',
  tabShapes: 'आकार',
  tabEnhance: 'सुधार',
  tabAiEdit: 'AI एडिट',
  tabText: 'टेक्स्ट',
  tabStickers: 'स्टिकर',
  tabLayers: 'लेयर',
  tabPassport: 'पासपोर्ट',
  tabBulk: 'बल्क',
  designTabStart: 'सुरु',
  designTabDraw: 'कोर्नुहोस्',
  designTabShapes: 'आकार',
  designTabText: 'टेक्स्ट',
  designTabAssets: 'एसेट्स',
  designTabPhotos: 'फोटो',
  designTabBg: 'ब्याकग्राउन्ड',
  designTabLayers: 'लेयर',
  designPresetsTitle: 'क्यानभास साइज',
  designStartersTitle: 'क्विक स्टार्ट टेम्प्लेट',
  designDrawToolsTitle: 'ब्रश र चित्रकला उपकरण',
  designClearStrokes: 'सबै रेखा मेटाउनुहोस्',
  designSendCollage: 'कोलाजमा पठाउनुहोस्',
  designSendVideo: 'भिडियोमा पठाउनुहोस्',
  designExportBtn: 'डिजाइन एक्सपोर्ट',
  designBgTitle: 'क्यानभास पृष्ठभूमि',
  videoTabMedia: 'मिडिया',
  videoTabText: 'टेक्स्ट र सबटाइटल',
  videoTabInspector: 'क्लिप एडिट',
  videoTabAi: 'AI भिडियो',
  videoExportBtn: 'भिडियो एक्सपोर्ट',
  videoPlayBtn: 'प्ले',
  videoPauseBtn: 'रोक्नुहोस्',
  videoSplitBtn: 'काट्नुहोस्',
  videoDuplicateBtn: 'डुप्लिकेट',
  videoDeleteBtn: 'मेटाउनुहोस्',
  videoAddTextBtn: 'टेक्स्ट क्लिप थप्नुहोस्',
  videoAddSubtitleBtn: 'सबटाइटल थप्नुहोस्',
  videoImportCollageBtn: 'कोलाज पेज ल्याउनुहोस्',
  passportTemplatesTitle: 'पासपोर्ट साइज र टेम्प्लेट',
  passportStageTitle: 'फोटो समायोजन र प्रिभ्यू',
  passportSheetTitle: 'प्रिन्ट शीट र एक्सपोर्ट',
  passportPremade: 'तयारी साइज',
  passportCustom: 'कस्टम साइज',
  passportSingleView: 'सिंगल फोटो',
  passportSheetView: 'प्रिन्ट शीट',
  passportRemoveBg: 'ब्याकग्राउन्ड हटाउनुहोस्',
  passportEnhance: 'अटो सुधार',
  passportDownloadSingle: 'सिंगल डाउनलोड',
  passportDownloadSheet: 'प्रिन्ट शीट डाउनलोड',
  passportSendCollage: 'कोलाजमा पठाउनुहोस्',
  swapDrag: 'साट्नुहोस्',
  freeMoveResize: 'सार्नुहोस् / साइज',
  shuffleLayout: 'लेआउट बदल्नुहोस्',
  guides: 'गाइड',
  fit: 'फिट',
  dropPhoto: 'फोटो राख्नुहोस्',
  canvasSettings: 'क्यानभास सेटिङ्स',
  spacingPadding: 'ग्याप र प्याडिङ',
  photoGap: 'फोटो बीचको दूरी',
  outerPadding: 'बाहिरी किनारा',
  selectedPhotoCell: 'छानिएको फोटो र सेल',
  selectPhotoCell: 'फोटो सेल छान्नुहोस्',
  highResExport: 'उच्च-रिजोल्युसन एक्सपोर्ट (TIFF / PNG / JPG)',
  borderFrameStyle: 'बोर्डर र फ्रेम स्टाइल',
  polaroidCaption: 'पोलारोइड क्याप्सन',
  borderThickness: 'बोर्डर मोटाइ',
  customBorderColors: 'कस्टम बोर्डर रङहरू',
  aiPromptEditTitle: 'AI प्रम्प्ट फोटो एडिटर',
  aiPromptPlaceholder: 'कस्तो एडिट चाहनुहुन्छ लेख्नुहोस् (जस्तै: "गोल्डेन आवर लाइट, ब्याकग्राउन्ड हटाउनुहोस्")...',
  applyAiEdit: 'फोटोमा AI एडिट लागू गर्नुहोस्',
  generateAiArt: 'AI भेक्टर ग्राफिक बनाउनुहोस्',
  aiArtPlaceholder: 'चित्र वा पृष्ठभूमिको विवरण लेख्नुहोस् (जस्तै: "हिमालको सूर्योदय पोस्टर")...',
  settingsTitle: 'स्टुडियो सेटिङ्स र डेभलपर',
  languageLabel: 'भाषा छान्नुहोस् (Language)',
  languageDesc: 'अंग्रेजी (डिफल्ट), नेपाली, वा हिन्दी छान्नुहोस्।',
  studioThemeLabel: 'स्टुडियो थिम',
  aiEditingSettings: 'AI एडिटिङ इन्जिन',
  aiDefaultBgEngine: 'डिफल्ट ब्याकग्राउन्ड रिमुभर',
  aiModelInfo: 'Gemini 4 Hydrogen र लोकल पिक्सेल इन्जिनद्वारा सञ्चालित (वाटरमार्क र लगइन बिना)',
  developerTitle: 'डेभलपर र स्टुडियो जानकारी',
  developerName: 'राहुल शाह (Rahul Shah)',
  developerRole: 'मुख्य डेभलपर र AI स्टुडियो आर्किटेक्ट',
  developerNote:
    'HereCollage १००-फोटो कोलाज, प्रिन्ट-रेडी TIFF एक्सपोर्ट, लोकल तथा AI फोटो एडिटिङ र नेपाली, हिन्दी र अंग्रेजी भाषा समर्थनका लागि निर्माण गरिएको हो।',
  close: 'बन्द गर्नुहोस्',
  bulkTitle: 'बल्क इमेज स्टुडियो',
  bulkSubtitle: '१०० सम्म फोटो एकैचोटि प्रोसेस गर्नुहोस् · TIFF, PNG, JPG र AI',
  toCollage: 'कोलाजमा जानुहोस्',
  processImages: 'फोटो प्रोसेस गर्नुहोस्',
  downloadAllZip: 'सबै ZIP मा डाउनलोड',
  bulkResizeSection: '१. साइज र क्रप',
  bulkFormatSection: '२. फर्म्याट, DPI र नाम',
  bulkEffectsSection: '३. ब्याच AI र रङ सुधार',
  exportModalTitle: 'उच्च-रिजोल्युसन एक्सपोर्ट स्टुडियो',
  exportModalSubtitle:
    'मूल फोटोबाट लोकल रूपमा रेन्डर गरिएको · TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG, ICO · वाटरमार्क बिना',
  shareDirectTitle: 'एक्सपोर्ट पछि सिधै सेयर गर्नुहोस्',
  shareSystemBtn: 'फाइल सेयर',
  shareWhatsappBtn: 'व्हाट्सएप',
  shareEmailBtn: 'इमेल',
  shareCopyImgBtn: 'इमेज कपी',
  shareCopied: 'कपी भयो!',
  previewTitle: 'प्रिभ्यू र मेटाडेटा तुलना',
  cropModalTitle: 'फोटो क्रप र अनुपात उपकरण',
  cropApplyBtn: 'क्रप लागू गर्नुहोस्',
  shortcutsTitle: 'स्टुडियो किबोर्ड सर्टकट र टिप्स',
  eventsModalTitle: 'विवाह, कार्यक्रम र व्यवसाय डिजाइनर',
  cancel: 'रद्द गर्नुहोस्',
  blendModeLabel: 'ब्लेन्ड मोड',
  hideLayer: 'लेयर लुकाउनुहोस्',
  showLayer: 'लेयर देखाउनुहोस्',
  showAllLayers: 'सबै देखाउनुहोस्',
  pwaInstallBtn: 'एप इन्स्टल',
  pwaInstallTitle: 'HereCollage अफलाइन एप इन्स्टल गर्नुहोस्',
  pwaIosGuide: 'अफलाइन चलाउन ब्राउजरको Share बटन थिचेर "Add to Home Screen" छान्नुहोस्।',
  offlineBadge: 'अफलाइन मोड — सबै लोकल उपकरण र AI विकल्प सक्रिय छन्',
  undo: 'पूर्ववत',
  redo: 'पुनः',
  duplicate: 'डुप्लिकेट',
  deleteBtn: 'मेटाउनुहोस्',
  lockLabel: 'लक',
  unlockLabel: 'अनलक',
  bringForward: 'अगाडि ल्याउनुहोस्',
  sendBackward: 'पछाडि पठाउनुहोस्',
  flipHorizontal: 'तेर्सो पल्टाउनुहोस्',
  flipVertical: 'ठाडो पल्टाउनुहोस्',
  cornerRadiusLabel: 'कुना गोलाइ',
  recolorTintLabel: 'रङ / टिन्ट बदल्नुहोस्',
  tintColorLabel: 'टिन्ट रङ',
  widthScaleLabel: 'चौडाइ स्केल',
  heightScaleLabel: 'उचाइ स्केल',
  positionXLabel: 'स्थान X',
  positionYLabel: 'स्थान Y',
  sizeLabel: 'आकार (साइज)',
  rotationLabel: 'घुमाउ (Rotation)',
  opacityLabel: 'पारदर्शिता (Opacity)',
  shadowBlurLabel: 'छायाँ ब्लर',
  shadowColorLabel: 'छायाँ रङ',
  fillColorLabel: 'भित्री रङ (Fill)',
  gradient2Label: 'ग्रेडिएन्ट रङ २',
  borderColorLabel: 'बोर्डर रङ',
  textOnElementLabel: 'आकार / एसेट भित्रको टेक्स्ट',
  fontFamilyLabel: 'फन्ट छान्नुहोस्',
  fontSizeLabel: 'फन्ट साइज',
  textColorLabel: 'टेक्स्ट रङ',
  alignmentLabel: 'अलाइनमेन्ट',
  resetLabel: 'रिसेट',
  backgroundTabTitle: 'पृष्ठभूमि र छवि रूपान्तरण',
  bgZoomLabel: 'पृष्ठभूमि जुम',
  bgRotateLabel: 'पृष्ठभूमि घुमाउ',
  bgPanXLabel: 'पृष्ठभूमि X',
  bgPanYLabel: 'पृष्ठभूमि Y',
  bgBlurLabel: 'पृष्ठभूमि ब्लर',
  bgFitContain: 'फिट',
  bgFillCover: 'पूरै भर्नुहोस्',
  assetsLibraryTitle: 'क्रिएटिभ एसेट्स पुस्तकालय',
  searchAssetsPlaceholder: '१८०+ आइकन, फ्रेम, आकार, टेक्स्चर खोज्नुहोस्...',
  allCategories: 'सबै',
  uploadCustomAsset: 'इमेज / SVG अपलोड',
  generateAiAssetBtn: 'AI एसेट बनाउनुहोस्',
  quickInspectorTitle: 'छिटो एडिट',
  eventsWeddingTemplates: 'विवाह, कार्यक्रम र व्यवसाय',
  applyTemplateBtn: 'टेम्प्लेट लागू गर्नुहोस्',
  addTextBtn: 'टेक्स्ट थप्नुहोस्',
  addShapeBtn: 'आकार थप्नुहोस्',
  uploadFontBtn: 'फन्ट अपलोड',
  customQrLabel: 'कस्टम QR / लोगो',
  zoomLabel: 'जुम',
  panLabel: 'सार्नुहोस्',
  brightnessLabel: 'चमक (Brightness)',
  contrastLabel: 'कन्ट्रास्ट',
  saturationLabel: 'रङ गाढापन',
  filterLabel: 'फिल्टर',
  shapeMaskLabel: 'फोटो आकार मास्क',
  aspectRatioLabel: 'अनुपात (Ratio)',
  pagesTitle: 'पेजहरू',
  addPageBtn: 'नयाँ पेज',
  toolsDrawerLabel: 'उपकरणहरू',
  propertiesDrawerLabel: 'एडिट',
  offlineFallbackNotice: 'अफलाइन लोकल इन्जिन सक्रिय',
  googleLoginBtn: 'Google लगइन',
  emailLoginBtn: 'Email लगइन',
  accountBtn: 'क्लाउड खाता',
  signInTitle: 'साइन इन र क्लाउड सेभ',
  createAccountBtn: 'नयाँ खाता बनाउनुहोस्',
  signOutBtn: 'साइन आउट',
  saveToCloudBtn: 'क्लाउडमा डेटा सेभ गर्नुहोस्',
  savedToCloudMsg: 'तपाईंको प्रोजेक्ट र सेटिङहरू Firebase मा सुरक्षित गरियो।',
  cloudAccountTitle: 'Firebase खाता र क्लाउड डेटा',
  cloudAccountSubtitle: 'आफ्नो प्रोफाइल, थिम, भाषा र प्रोजेक्ट जानकारी क्लाउडमा सुरक्षित राख्नुहोस्।',
  cloudProjectsTitle: 'क्लाउडमा सेभ गरिएका प्रोजेक्टहरू',
  noCloudProjectsDesc: 'कुनै क्लाउड प्रोजेक्ट छैन। हालको स्टुडियो डेटा सेभ गर्न "क्लाउडमा डेटा सेभ गर्नुहोस्" थिच्नुहोस्।',
  verifyEmailTitle: 'इमेल प्रमाणित गर्नुहोस्',
  verifyEmailDesc: 'क्लाउड सेभ सक्रिय गर्न तपाईंको इनबक्समा पठाइएको लिङ्क खोल्नुहोस्, वा Google बाट लगइन गर्नुहोस्।',
  resendVerificationBtn: 'लिङ्क पुन: पठाउनुहोस्',
  refreshStatusBtn: 'प्रमाणित भयो, रिफ्रेस गर्नुहोस्',
  forgotPasswordBtn: 'पासवर्ड रिसेट',
  emailPlaceholder: 'you@example.com',
  passwordPlaceholder: 'पासवर्ड (कम्तीमा ६ अक्षर)',
  namePlaceholder: 'तपाईंको पूरा नाम',
  syncPrefsBtn: 'थिम र भाषा सेभ गर्नुहोस्',
  loadPrefsBtn: 'क्लाउड सेटिङ लागू गर्नुहोस्',
  studiosDirectoryTitle: 'सबै क्रिएटिभ स्टुडियोहरू — ट्याप गरेर सिधै खोल्नुहोस्',
  studiosDirectorySubtitle: 'तलको जुनसुकै कार्ड वा टुलमा ट्याप गर्दा सिधै सम्बन्धित स्टुडियो खुल्छ।',
  photoEditorTitle: 'प्रो फोटो एडिटर',
  photoEditorDesc: 'कर्भ्स, हिलिङ ब्रस, ब्याकग्राउन्ड रिमुभर र रिटचिङ।',
  openStudioArrow: 'खोल्नुहोस्',
};

const HI: TranslationStrings = {
  tagline: '100 फ़ोटो। एक कैनवास। असीमित रचनात्मकता।',
  heroTitle: 'तुरंत सुंदर फ़ोटो कोलाज बनाएँ।',
  heroSubtitle:
    '100 तक फ़ोटो अपलोड करें, शेप्स, कस्टम फ़ॉन्ट्स, बैकग्राउंड रिमूवल और AI एडिटिंग का उपयोग करें, और प्रिंट-रेडी TIFF, PNG, JPEG या WebP मुफ़्त डाउनलोड करें।',
  startCreating: 'बनाना शुरू करें',
  designStudio: 'डिज़ाइन स्टूडियो',
  videoStudio: 'वीडियो स्टूडियो',
  bulkImageTools: 'बल्क इमेज स्टूडियो',
  trySamplePhotos: 'सैंपल फ़ोटो आज़माएँ',
  openStudio: 'स्टूडियो खोलें',
  dropzoneTitle: 'यहाँ 100 तक फ़ोटो ड्रॉप करें या क्लिपबोर्ड से पेस्ट करें',
  dropzoneSubtitle: 'JPG, PNG, WebP, TIFF, AVIF, GIF · लोकल-फर्स्ट · बिना वॉटरमार्क',
  selectFiles: 'फ़ाइल चुनें',
  folder: 'फ़ोल्डर',
  restoreSession: 'पिछला सत्र रीस्टोर करें',
  sessionDetected: 'सहेजा गया लोकल स्टूडियो सत्र मिला',
  navAutoLayouts: 'ऑटो लेआउट',
  navPrintTiff: 'प्रिंट और TIFF',
  navBulkStudio: 'बल्क स्टूडियो',
  navPrivacy: 'गोपनीयता',
  collageStudio: 'कोलाज स्टूडियो',
  passportStudio: 'पासपोर्ट ID',
  bulkStudio: 'बल्क स्टूडियो',
  shortCollage: 'कोलाज',
  shortDesign: 'डिज़ाइन',
  shortVideo: 'वीडियो',
  shortPassport: 'पासपोर्ट',
  shortBulk: 'बल्क',
  pastelThemesLabel: 'पेस्टल थीम्स',
  newProject: 'नया',
  preview: 'प्रीव्यू',
  open: 'खोलें',
  save: 'सेव',
  exportBtn: 'एक्सपोर्ट',
  settings: 'सेटिंग्स',
  shortcuts: 'शॉर्टकट्स',
  themes: 'स्टूडियो थीम्स',
  photosCount: 'फ़ोटो',
  landingBadge130: '130+ एसेट्स',
  landingDesc130: 'वेक्टर, पोलारॉइड व गोल्ड फ्रेम्स, शेप्स और ब्रश',
  landingBadgeDesign: 'डिज़ाइन स्टूडियो',
  landingDescDesign: 'हिंदी, नेपाली व अंग्रेज़ी AI टूल्स के साथ स्क्रैच डिज़ाइनर',
  landingBadgeFormats: '8 फ़ॉर्मैट',
  landingDescFormats: 'TIFF (600 DPI), PNG, JPEG, WebP, AVIF, BMP, SVG, MP4',
  landingDescPhotos: 'बिना लॉगिन, बिना शुल्क, बिना वॉटरमार्क',
  landingSec1Title: '01. संपूर्ण कोलाज, शेप्स और टाइपोग्राफी स्टूडियो',
  landingSec1Desc:
    '23 एडैप्टिव लेआउट, 24 वेक्टर फ़ोटो शेप्स, कस्टम फ़ॉन्ट्स (.ttf/.otf/.woff2), और लोकल या ऑनलाइन AI बैकग्राउंड रिमूवल एक ही वर्कस्पेस में उपयोग करें।',
  landingCard1Title: '23 लेआउट और सभी शेप्स',
  landingCard1Desc:
    'आर्च गैलरी, हेक्सागोन, हार्ट मोज़ेक, डायमंड ग्रिड, स्क्रैपबुक, पोलारॉइड, फ़िल्मस्ट्रिप और पूर्ण लेयर कंट्रोल।',
  landingCard2Title: 'बैकग्राउंड रिमूवर और फ़ोटो एन्हांसर',
  landingCard2Desc:
    'लोकल (Edge Flood, Chroma Key) या ऑनलाइन AI से बैकग्राउंड हटाएँ। लाइट, क्लैरिटी और कलर टोन निखारें।',
  landingCard3Title: 'बल्क स्टूडियो और कस्टम फ़ॉन्ट्स',
  landingCard3Desc:
    'कस्टम फ़ॉन्ट या Google फ़ॉन्ट अपलोड करें, 100 फ़ोटो एक साथ प्रोसेस करें और TIFF, PNG, JPEG, WebP या ZIP डाउनलोड करें।',
  landingSec2Title: '02. प्रिंट-लैब TIFF और मल्टी-फ़ॉर्मैट आउटपुट',
  landingSec2Desc:
    'DPI टैग के साथ 32-बिट TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG और ICO 12K तक या टाइल्ड ZIP में एक्सपोर्ट करें।',
  landingSec3Title: '03. लोकल-फ़र्स्ट और सुरक्षित, ऑनलाइन AI वैकल्पिक',
  landingSec3Desc:
    'हर कोलाज लेआउट, फ़िल्टर, TIFF एक्सपोर्ट और लोकल बैकग्राउंड रिमूवल आपके ब्राउज़र में चलता है। ज़रूरत पर ऑनलाइन AI तैयार है।',
  launchCollageStudio: 'कोलाज स्टूडियो खोलें',
  openBulkStudioBtn: 'बल्क स्टूडियो खोलें',
  tabPhotos: 'फ़ोटो',
  tabAssets: 'एसेट्स',
  tabThemes: 'थीम',
  tabLayouts: 'लेआउट',
  tabBackdrop: 'बैकड्रॉप',
  tabShapes: 'शेप्स',
  tabEnhance: 'एन्हांस',
  tabAiEdit: 'AI एडिट',
  tabText: 'टेक्स्ट',
  tabStickers: 'स्टिकर',
  tabLayers: 'लेयर्स',
  tabPassport: 'पासपोर्ट',
  tabBulk: 'बल्क',
  designTabStart: 'शुरू',
  designTabDraw: 'ड्रॉ',
  designTabShapes: 'शेप्स',
  designTabText: 'टेक्स्ट',
  designTabAssets: 'एसेट्स',
  designTabPhotos: 'फ़ोटो',
  designTabBg: 'बैकग्राउंड',
  designTabLayers: 'लेयर्स',
  designPresetsTitle: 'कैनवास साइज़',
  designStartersTitle: 'क्विक स्क्रैच स्टार्टर्स',
  designDrawToolsTitle: 'ब्रश और ड्रॉइंग टूल्स',
  designClearStrokes: 'सभी स्ट्रोक्स साफ़ करें',
  designSendCollage: 'कोलाज में भेजें',
  designSendVideo: 'वीडियो में भेजें',
  designExportBtn: 'डिज़ाइन एक्सपोर्ट',
  designBgTitle: 'कैनवास बैकग्राउंड',
  videoTabMedia: 'मीडिया',
  videoTabText: 'टेक्स्ट व सबटाइटल',
  videoTabInspector: 'क्लिप एडिट',
  videoTabAi: 'AI वीडियो',
  videoExportBtn: 'वीडियो एक्सपोर्ट',
  videoPlayBtn: 'चलाएँ',
  videoPauseBtn: 'रोकें',
  videoSplitBtn: 'स्प्लिट',
  videoDuplicateBtn: 'डुप्लिकेट',
  videoDeleteBtn: 'हटाएँ',
  videoAddTextBtn: 'टेक्स्ट क्लिप जोड़ें',
  videoAddSubtitleBtn: 'सबटाइटल जोड़ें',
  videoImportCollageBtn: 'कोलाज पेज लाएँ',
  passportTemplatesTitle: 'ID साइज़ और टेम्प्लेट्स',
  passportStageTitle: 'फ़ोटो एडजस्ट और प्रीव्यू',
  passportSheetTitle: 'प्रिंट शीट और एक्सपोर्ट',
  passportPremade: 'प्रीमेड',
  passportCustom: 'कस्टम साइज़',
  passportSingleView: 'सिंगल फ़ोटो',
  passportSheetView: 'प्रिंट शीट',
  passportRemoveBg: 'बैकग्राउंड हटाएँ',
  passportEnhance: 'ऑटो एन्हांस',
  passportDownloadSingle: 'सिंगल डाउनलोड',
  passportDownloadSheet: 'प्रिंट शीट डाउनलोड',
  passportSendCollage: 'कोलाज में भेजें',
  swapDrag: 'स्वैप ड्रैग',
  freeMoveResize: 'फ्री मूव / रीसाइज',
  shuffleLayout: 'लेआउट बदलें',
  guides: 'गाइड्स',
  fit: 'फ़िट',
  dropPhoto: 'फ़ोटो डालें',
  canvasSettings: 'कैनवास सेटिंग्स',
  spacingPadding: 'स्पेसिंग और पैडिंग',
  photoGap: 'फ़ोटो गैप',
  outerPadding: 'बाहरी पैडिंग',
  selectedPhotoCell: 'चयनित फ़ोटो और सेल',
  selectPhotoCell: 'कोई फ़ोटो सेल चुनें',
  highResExport: 'हाई-रेज़ एक्सपोर्ट (TIFF / PNG / JPG)',
  borderFrameStyle: 'बॉर्डर और फ़्रेम स्टाइल',
  polaroidCaption: 'पोलारॉइड कैप्शन',
  borderThickness: 'बॉर्डर मोटाई',
  customBorderColors: 'कस्टम बॉर्डर रंग',
  aiPromptEditTitle: 'AI प्रॉम्प्ट फ़ोटो एडिटर',
  aiPromptPlaceholder: 'एडिट लिखें (जैसे: "गर्म गोल्डन आवर, बैकग्राउंड हटाएँ, शार्प पोर्ट्रेट")...',
  applyAiEdit: 'फ़ोटो पर AI एडिट लागू करें',
  generateAiArt: 'AI वेक्टर ग्राफ़िक बनाएँ',
  aiArtPlaceholder: 'आर्टवर्क या बैकग्राउंड लिखें (जैसे: "पहाड़ों का सूर्योदय मिनिमल पोस्टर")...',
  settingsTitle: 'स्टूडियो सेटिंग्स और डेवलपर',
  languageLabel: 'इंटरफ़ेस भाषा (Language)',
  languageDesc: 'अंग्रेज़ी (डिफ़ॉल्ट), नेपाली, या हिन्दी चुनें।',
  studioThemeLabel: 'वर्कस्पेस थीम',
  aiEditingSettings: 'AI एडिटिंग इंजन',
  aiDefaultBgEngine: 'डिफ़ॉल्ट बैकग्राउंड रिमूवर',
  aiModelInfo: 'Gemini 4 Hydrogen और लोकल पिक्सेल इंजन द्वारा संचालित (बिना वॉटरमार्क, बिना लॉगिन)',
  developerTitle: 'डेवलपर और स्टूडियो जानकारी',
  developerName: 'राहुल शाह (Rahul Shah)',
  developerRole: 'मुख्य डेवलपर और AI स्टूडियो आर्किटेक्ट',
  developerNote:
    'HereCollage को आसान 100-फ़ोटो कोलाज, प्रिंट-रेडी TIFF एक्सपोर्ट, लोकल व AI फ़ोटो एडिटिंग और अंग्रेज़ी, नेपाली व हिन्दी भाषा सपोर्ट के साथ बनाया गया है।',
  close: 'हो गया',
  bulkTitle: 'बल्क इमेज स्टूडियो',
  bulkSubtitle: '100 तक इमेज एक साथ प्रोसेस करें · TIFF, PNG, JPG और AI',
  toCollage: 'कोलाज पर जाएँ',
  processImages: 'इमेज प्रोसेस करें',
  downloadAllZip: 'सभी ZIP डाउनलोड करें',
  bulkResizeSection: '1. बल्क रीसाइज़ और क्रॉप',
  bulkFormatSection: '2. फ़ॉर्मैट, DPI और नाम',
  bulkEffectsSection: '3. बैच AI और एडजस्टमेंट्स',
  exportModalTitle: 'हाई-रेज़ोल्यूशन एक्सपोर्ट स्टूडियो',
  exportModalSubtitle:
    'मूल फ़ोटो से लोकल रेंडर किया गया · TIFF, PNG, JPEG, WebP, AVIF, BMP, SVG, ICO · बिना वॉटरमार्क',
  shareDirectTitle: 'एक्सपोर्ट के बाद सीधे शेयर करें',
  shareSystemBtn: 'फ़ाइल शेयर',
  shareWhatsappBtn: 'व्हाट्सएप',
  shareEmailBtn: 'ईमेल',
  shareCopyImgBtn: 'इमेज कॉपी',
  shareCopied: 'कॉपी हो गया!',
  previewTitle: 'प्रीव्यू तुलना और मेटाडेटा',
  cropModalTitle: 'फ़ोटो क्रॉप और रेशियो टूल',
  cropApplyBtn: 'क्रॉप लागू करें',
  shortcutsTitle: 'स्टूडियो कीबोर्ड शॉर्टकट्स और टिप्स',
  eventsModalTitle: 'शादी, इवेंट और बिज़नेस डिज़ाइनर',
  cancel: 'रद्द करें',
  blendModeLabel: 'ब्लेंड मोड',
  hideLayer: 'लेयर छिपाएँ',
  showLayer: 'लेयर दिखाएँ',
  showAllLayers: 'सभी दिखाएँ',
  pwaInstallBtn: 'ऐप इंस्टॉल',
  pwaInstallTitle: 'HereCollage ऑफ़लाइन ऐप इंस्टॉल करें',
  pwaIosGuide: 'ऑफ़लाइन उपयोग के लिए ब्राउज़र के Share बटन पर टैप कर "Add to Home Screen" चुनें।',
  offlineBadge: 'ऑफ़लाइन मोड — सभी लोकल टूल्स और AI विकल्प सक्रिय हैं',
  undo: 'पूर्ववत',
  redo: 'पुनः',
  duplicate: 'डुप्लिकेट',
  deleteBtn: 'हटाएँ',
  lockLabel: 'लॉक',
  unlockLabel: 'अनलॉक',
  bringForward: 'आगे लाएँ',
  sendBackward: 'पीछे भेजें',
  flipHorizontal: 'क्षैतिज पलटें',
  flipVertical: 'लंबवत पलटें',
  cornerRadiusLabel: 'कोने की गोलाई',
  recolorTintLabel: 'रंग / टिंट बदलें',
  tintColorLabel: 'टिंट रंग',
  widthScaleLabel: 'चौड़ाई स्केल',
  heightScaleLabel: 'ऊँचाई स्केल',
  positionXLabel: 'स्थिति X',
  positionYLabel: 'स्थिति Y',
  sizeLabel: 'आकार (Size)',
  rotationLabel: 'रोटेशन',
  opacityLabel: 'पारदर्शिता (Opacity)',
  shadowBlurLabel: 'शैडो ब्लर',
  shadowColorLabel: 'शैडो रंग',
  fillColorLabel: 'फ़िल रंग',
  gradient2Label: 'ग्रेडिएंट रंग 2',
  borderColorLabel: 'बॉर्डर रंग',
  textOnElementLabel: 'शेप / एसेट के अंदर टेक्स्ट',
  fontFamilyLabel: 'फ़ॉन्ट चुनें',
  fontSizeLabel: 'फ़ॉन्ट साइज़',
  textColorLabel: 'टेक्स्ट रंग',
  alignmentLabel: 'अलाइनमेंट',
  resetLabel: 'रीसेट',
  backgroundTabTitle: 'बैकग्राउंड और इमेज ट्रांसफ़ॉर्म',
  bgZoomLabel: 'बैकग्राउंड ज़ूम',
  bgRotateLabel: 'बैकग्राउंड रोटेशन',
  bgPanXLabel: 'बैकग्राउंड X',
  bgPanYLabel: 'बैकग्राउंड Y',
  bgBlurLabel: 'बैकग्राउंड ब्लर',
  bgFitContain: 'फ़िट',
  bgFillCover: 'कवर फ़िल',
  assetsLibraryTitle: 'क्रिएटिव एसेट्स लाइब्रेरी',
  searchAssetsPlaceholder: '180+ आइकन, फ़्रेम, शेप्स, टेक्सचर खोजें...',
  allCategories: 'सभी',
  uploadCustomAsset: 'इमेज / SVG अपलोड',
  generateAiAssetBtn: 'AI एसेट बनाएँ',
  quickInspectorTitle: 'त्वरित एडिट',
  eventsWeddingTemplates: 'शादी, इवेंट और बिज़नेस',
  applyTemplateBtn: 'टेम्प्लेट लागू करें',
  addTextBtn: 'टेक्स्ट जोड़ें',
  addShapeBtn: 'शेप जोड़ें',
  uploadFontBtn: 'फ़ॉन्ट अपलोड',
  customQrLabel: 'कस्टम QR / लोगो',
  zoomLabel: 'ज़ूम',
  panLabel: 'पैन',
  brightnessLabel: 'चमक (Brightness)',
  contrastLabel: 'कंट्रास्ट',
  saturationLabel: 'सैचुरेशन',
  filterLabel: 'फ़िल्टर',
  shapeMaskLabel: 'फ़ोटो शेप मास्क',
  aspectRatioLabel: 'रेशियो',
  pagesTitle: 'पेज',
  addPageBtn: 'नया पेज',
  toolsDrawerLabel: 'टूल्स',
  propertiesDrawerLabel: 'एडिट',
  offlineFallbackNotice: 'ऑफ़लाइन लोकल इंजन सक्रिय',
  googleLoginBtn: 'Google लॉगिन',
  emailLoginBtn: 'Email लॉगिन',
  accountBtn: 'क्लाउड अकाउंट',
  signInTitle: 'साइन इन और क्लाउड सेव',
  createAccountBtn: 'अकाउंट बनाएँ',
  signOutBtn: 'साइन आउट',
  saveToCloudBtn: 'क्लाउड में डेटा सेव करें',
  savedToCloudMsg: 'आपका प्रोजेक्ट और सेटिंग्स Firebase क्लाउड में सेव हो गईं।',
  cloudAccountTitle: 'Firebase अकाउंट और क्लाउड डेटा',
  cloudAccountSubtitle: 'अपनी प्रोफ़ाइल, थीम, भाषा और प्रोजेक्ट जानकारी सभी डिवाइस पर सेव रखें।',
  cloudProjectsTitle: 'सेव किए गए क्लाउड प्रोजेक्ट्स',
  noCloudProjectsDesc: 'अभी कोई क्लाउड स्नैपशॉट नहीं है। वर्तमान स्टूडियो डेटा सेव करने के लिए "क्लाउड में डेटा सेव करें" दबाएँ।',
  verifyEmailTitle: 'अपना ईमेल सत्यापित करें',
  verifyEmailDesc: 'क्लाउड सेव चालू करने के लिए अपने इनबॉक्स में भेजे गए लिंक को खोलें, या Google से तुरंत लॉगिन करें।',
  resendVerificationBtn: 'लिंक फिर से भेजें',
  refreshStatusBtn: 'सत्यापित हो गया, रिफ्रेश करें',
  forgotPasswordBtn: 'पासवर्ड रीसेट',
  emailPlaceholder: 'you@example.com',
  passwordPlaceholder: 'पासवर्ड (कम से कम 6 अक्षर)',
  namePlaceholder: 'आपका पूरा नाम',
  syncPrefsBtn: 'थीम और भाषा सेव करें',
  loadPrefsBtn: 'क्लाउड सेटिंग्स लागू करें',
  studiosDirectoryTitle: 'सभी क्रिएटिव स्टूडियो — टैप करके सीधे खोलें',
  studiosDirectorySubtitle: 'नीचे किसी भी फीचर या कार्ड पर टैप करने पर उसका स्टूडियो तुरंत खुल जाता है।',
  photoEditorTitle: 'प्रो फ़ोटो एडिटर',
  photoEditorDesc: 'कर्व्स, हीलिंग ब्रश, बैकग्राउंड रिमूवर और लेयर एडजस्टमेंट।',
  openStudioArrow: 'खोलें',
};

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: EN,
  ne: NE,
  hi: HI,
};

export function getTranslations(lang: AppLanguage): TranslationStrings {
  return TRANSLATIONS[lang] || EN;
}
