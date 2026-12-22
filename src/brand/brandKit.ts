/**
 * Khanqah Darul Falah (خانقاہ دارالفلاح) — Chocolate Brown + Gold Islamic Brand Kit
 * ---------------------------------------------------------------------------------
 * Official reusable Chocolate Brown & Gold Brand Identity:
 *   - گہرا چاکلیٹ براؤن (Deep Chocolate Brown): #2C1A12
 *   - شاہی موکا براؤن (Royal Mocha Brown):     #43281C
 *   - شاہی گولڈ (Royal Gold):                   #D4AF37
 *   - ہلکا گولڈ (Light Gold):                  #E8C76A
 *   - گرم کریم (Warm Cream):                    #F8F0E3
 *
 * Strictly additive & non-invasive: preserves all existing app designs,
 * pages, layouts, buttons, features, and functionality untouched.
 */

export const KDF_BRAND_IDENTITY = {
  kitNameUrdu: 'خانقاہ دارالفلاح — چاکلیٹ براؤن و گولڈ اسلامی برانڈ کٹ',
  kitNameEnglish: 'Khanqah Darul Falah — Chocolate Brown & Gold Islamic Brand Kit',
  nameUrdu: 'خانقاہ دارالفلاح',
  nameArabic: 'خانقاہ دار الفلاح',
  nameEnglish: 'Khanqah Darul Falah',
  sheikhTitleUrdu: 'شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندی مجددی دامت برکاتہم',
  sheikhTitleEnglish:
    'Sheikh-ul-Hadees Hazrat Maulana Peer Muhammad Jamshed Naqshbandi Mujaddidi (D.B.)',
  locationUrdu: 'بنوں و مضافات',
  heritageDirection:
    'Deep Chocolate Brown (#2C1A12) & Royal Mocha (#43281C) wood-carved sanctuary surfaces illuminated with Royal Gold (#D4AF37), Light Gold (#E8C76A), and Warm Cream (#F8F0E3) parchment.',
} as const;

/**
 * 1. Chocolate Brown + Gold Color Palette & Design Tokens
 */
export const KDF_BRAND_COLORS = {
  // Primary Emerald Green & Royal Gold Identity Colors
  deepChocolate: '#09150f', // گہرا زمرد بیک گراؤنڈ
  royalMocha: '#064326',    // اسلامی سبز
  royalGold: '#F5B942',     // شاہی سنہری
  lightGold: '#F4A944',     // اورنج گولڈ
  warmCream: '#f0faf4',     // ہلکا سبز کریم

  // Semantic Surface & Contrast Pairings
  antiqueGold: '#C49A45',   // اینٹیک گولڈ
  espressoShadow: '#03150c',
  creamSurface: '#f0faf4',
  creamBorder: 'rgba(6, 67, 38, 0.25)',
  inkOnCream: '#064326',
  mutedInkOnCream: '#095c34',
  inkOnChocolate: '#FFFFFF',
  mutedInkOnChocolate: '#f0faf4',
  inkOnGold: '#09150f',

  // Backward-compatible aliases
  premiumGold: '#F5B942',
  deepGold: '#C49A45',
  cream: '#f0faf4',
  islamicCream: '#f0faf4',
  royalGreen: '#064326',
  islamicGreen: '#064326',
  deepEmerald: '#09150f',
} as const;

export const KDF_CHOCOLATE_GOLD_COLOR_RULES = {
  ratioRule:
    '60% Base (#2C1A12 / #F8F0E3) · 25% Mocha & Gold Framing (#43281C / #D4AF37) · 15% Light Gold Highlights (#E8C76A)',
  rulesUrdu: [
    'گہرے چاکلیٹ براؤن (#2C1A12) اور شاہی موکا (#43281C) پس منظر پر عام تحریر گرم کریم (#F8F0E3) میں اور عنوانات و حاشیے شاہی گولڈ (#D4AF37) و ہلکا گولڈ (#E8C76A) میں رکھیں۔',
    'گرم کریم (#F8F0E3) پس منظر پر تحریر گہرے چاکلیٹ براؤن (#2C1A12) میں اور بارڈرز شاہی گولڈ (#D4AF37) میں استعمال کریں۔',
    'ٹھوس گولڈ (#D4AF37 / #E8C76A) بٹنوں اور بیجز پر تحریر ہمیشہ گہرے چاکلیٹ براؤن (#2C1A12) رنگ میں رکھیں تاکہ پڑھنے میں مکمل وضاحت رہے۔',
    'لکڑی اور سونے کا روایتی توازن: گہرا چاکلیٹ براؤن (#2C1A12) مرکزی وقار کے لیے، موکا براؤن (#43281C) کارڈز کے لیے، اور شاہی و ہلکا گولڈ (#D4AF37 / #E8C76A) خطاطی و بارڈرز کے لیے۔',
  ],
  rulesEnglish: [
    'Dark Timber Sanctuary: Use Deep Chocolate (#2C1A12) & Royal Mocha (#43281C) surfaces with Warm Cream (#F8F0E3) ink and Royal/Light Gold (#D4AF37 / #E8C76A) accents.',
    'Light Manuscript Mode: Use Warm Cream (#F8F0E3) backgrounds with Deep Chocolate (#2C1A12) ink and Royal Gold (#D4AF37) frames.',
    'Metallic Gold Buttons & Badges: Pair #D4AF37 / #E8C76A fills with Deep Chocolate (#2C1A12) text for AAA readability.',
    'Carved Walnut & Gilded Brass Balance: #2C1A12 base -> #43281C surface -> #D4AF37 frame -> #E8C76A highlight.',
  ],
} as const;

export const KDF_BRAND_GRADIENTS = {
  chocolateSanctuarySurface:
    'linear-gradient(155deg, #43281C 0%, #2C1A12 58%, #1A0E09 100%)',
  royalGoldBezel:
    'linear-gradient(135deg, #E8C76A 0%, #D4AF37 52%, #9E781F 100%)',
  goldHairline:
    'linear-gradient(90deg, transparent 0%, #E8C76A 50%, transparent 100%)',
  warmCreamParchment:
    'linear-gradient(180deg, #FFFBF4 0%, #F8F0E3 100%)',
} as const;

export const KDF_BRAND_ELEVATION = {
  cardSubtle:
    '0 8px 24px -10px rgba(44, 26, 18, 0.28), 0 0 0 1px rgba(212, 175, 55, 0.36)',
  chocolateGoldBezel:
    '0 16px 36px -14px rgba(26, 14, 9, 0.72), 0 0 0 1px rgba(232, 199, 106, 0.45)',
  goldGlow:
    '0 0 20px rgba(212, 175, 55, 0.38)',
} as const;

export const KDF_BRAND_RADII = {
  sm: '0.625rem',
  md: '0.875rem',
  lg: '1.25rem',
  xl: '1.5rem',
  mihrabTop: '1.75rem 1.75rem 1rem 1rem',
} as const;

/**
 * 2. Multilingual Font Standards (Urdu, Arabic, English)
 */
export const KDF_BRAND_TYPOGRAPHY = {
  urdu: {
    labelUrdu: 'اردو فونٹ معیار',
    fontFamily:
      "'Noto Nastaliq Urdu', 'Tajawal', 'Noto Sans Arabic', system-ui, -apple-system, sans-serif",
    direction: 'rtl' as const,
    displayLineHeight: 1.9,
    bodyLineHeight: 2.0,
    letterSpacing: 'normal',
    recommendedWeights: [400, 600, 700] as const,
  },
  arabic: {
    labelUrdu: 'عربی فونٹ معیار',
    fontFamily: "'Amiri', 'Noto Sans Arabic', 'Tajawal', serif",
    calligraphyFontFamily: "'Amiri', 'Noto Sans Arabic', 'Tajawal', serif",
    direction: 'rtl' as const,
    displayLineHeight: 1.7,
    verseLineHeight: 1.95,
    letterSpacing: 'normal',
    recommendedWeights: [400, 700] as const,
  },
  english: {
    labelUrdu: 'انگریزی فونٹ معیار',
    fontFamily: "'DM Sans', 'Tajawal', system-ui, -apple-system, sans-serif",
    editorialSerifFamily: "'Amiri', Georgia, serif",
    direction: 'ltr' as const,
    displayLineHeight: 1.25,
    bodyLineHeight: 1.6,
    letterSpacing: '-0.01em',
    numeralVariant: 'tabular-nums' as const,
    recommendedWeights: [400, 500, 600, 700] as const,
  },
  scale: {
    ceremonialDisplay: 'clamp(1.5rem, 3vw, 2.25rem)',
    sectionTitle: '1.125rem',
    cardTitle: '0.9375rem',
    body: '0.875rem',
    caption: '0.75rem',
    micro: '0.6875rem',
  },
} as const;

/**
 * 3. Chocolate Brown + Gold Logo Style & Icon Usage Guidelines
 */
export const KDF_ICON_AND_LOGO_GUIDELINES = {
  officialAssets: {
    primaryEmblemWebp: 'kdf-logo-v4.webp',
    highResEmblemPng: 'kdf-icon-512-v4.png',
    pwaLauncherPng: 'kdf-icon-192-v4.png',
    appleTouchPng: 'kdf-apple-touch-v4.png',
    faviconPng: 'kdf-favicon-v4.png',
    sheikhCalligraphyBannerWebp: 'sheikh-glass-banner.webp',
    sheikhCalligraphyBannerPng: 'sheikh-glass-banner.png',
  },
  logoStyle: {
    bezelGradient: KDF_BRAND_GRADIENTS.royalGoldBezel,
    bezelWidthPx: 2,
    innerBackingColor: KDF_BRAND_COLORS.deepChocolate,
    minimumSizePx: {
      headerEmblem: 24,
      drawerEmblem: 40,
      splashOrModalEmblem: 64,
    },
    clearSpaceRatio: 0.2,
    approvedBackdrops: [
      KDF_BRAND_COLORS.deepChocolate,
      KDF_BRAND_COLORS.royalMocha,
      KDF_BRAND_COLORS.warmCream,
    ],
    prohibitionsUrdu: [
      'لوگو یا شیخ صاحب کے خطاطی بینر کو کھینچ کر یا کاٹ کر تناسب خراب نہ کریں۔',
      'سنہری لوگو کے پیچھے ہمیشہ گہرا چاکلیٹ براؤن (#2C1A12)، شاہی موکا (#43281C) یا گرم کریم (#F8F0E3) بیک گراؤنڈ استعمال کریں۔',
    ],
  },
  iconRules: {
    uiStrokeWidth: 1.85,
    primaryColorOnDark: KDF_BRAND_COLORS.royalGold,
    highlightColorOnDark: KDF_BRAND_COLORS.lightGold,
    primaryColorOnLight: KDF_BRAND_COLORS.deepChocolate,
    accentColorOnLight: KDF_BRAND_COLORS.royalMocha,
    badgeStyle:
      'Carved Chocolate Brown (#2C1A12 -> #43281C) medallion with Royal Gold (#D4AF37) rim and Light Gold (#E8C76A) icon, or solid Gold gradient medallion with Deep Chocolate glyph.',
    folderArtworkConvention:
      'Custom 3D gradient SVG emblems with unique useId() defs and soft grounded shadow.',
  },
} as const;

/**
 * 4. Traditional Islamic Architectural Geometric Patterns (Offline-safe SVG URIs)
 */
export const KDF_ARCHITECTURAL_PATTERNS = {
  goldOnChocolateLatticeDataUri:
    "url(\"data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23D4AF37' stroke-opacity='0.12' stroke-width='1'%3E%3Crect x='18' y='18' width='36' height='36'/%3E%3Crect x='18' y='18' width='36' height='36' transform='rotate(45 36 36)'/%3E%3Ccircle cx='36' cy='36' r='10'/%3E%3C/g%3E%3C/svg%3E\")",
  chocolateOnCreamLatticeDataUri:
    "url(\"data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%232C1A12' stroke-opacity='0.06' stroke-width='1'%3E%3Crect x='18' y='18' width='36' height='36'/%3E%3Crect x='18' y='18' width='36' height='36' transform='rotate(45 36 36)'/%3E%3Ccircle cx='36' cy='36' r='10'/%3E%3C/g%3E%3C/svg%3E\")",
} as const;

/**
 * 5. Reusable Chocolate Brown + Gold Brand Style Presets (mapped to src/index.css)
 */
export const KDF_BRAND_STYLES = {
  chocolateSurface: 'kdf-brand-chocolate-surface',
  mochaSurface: 'kdf-brand-mocha-surface',
  creamSurface: 'kdf-brand-cream-surface',
  goldFrame: 'kdf-brand-gold-frame',
  chocolateLogoFrame: 'kdf-brand-chocolate-logo-frame',
  chocolateIconBadge: 'kdf-brand-chocolate-icon-badge',
  goldText: 'kdf-brand-gold-text',
  geometricLattice: 'kdf-brand-geometric-lattice',
  mihrabPanel: 'kdf-brand-mihrab-panel',
  archDivider: 'kdf-brand-arch-divider',
  luxuryButton: 'kdf-brand-luxury-btn',
  urduTypography: 'kdf-font-urdu',
  arabicTypography: 'kdf-font-arabic',
  englishTypography: 'kdf-font-english',
  tabularNumerals: 'kdf-tabular-numerals',
} as const;

/**
 * Synchronizes the immutable Chocolate Brown + Gold Brand Kit CSS custom properties on :root.
 * Safe to call on app mount and theme transitions; never overrides existing
 * active app theme colors (--kdf-primary, --kdf-dark-bg, etc.).
 */
export function applyBrandKitTokens(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  // Primary Chocolate Brown + Gold Brand Kit Tokens
  root.style.setProperty('--kdf-brand-deep-chocolate', KDF_BRAND_COLORS.deepChocolate);
  root.style.setProperty('--kdf-brand-royal-mocha', KDF_BRAND_COLORS.royalMocha);
  root.style.setProperty('--kdf-brand-royal-gold', KDF_BRAND_COLORS.royalGold);
  root.style.setProperty('--kdf-brand-light-gold', KDF_BRAND_COLORS.lightGold);
  root.style.setProperty('--kdf-brand-warm-cream', KDF_BRAND_COLORS.warmCream);

  // Supporting & Alias Tokens
  root.style.setProperty('--kdf-brand-antique-gold', KDF_BRAND_COLORS.antiqueGold);
  root.style.setProperty('--kdf-brand-cream-surface', KDF_BRAND_COLORS.creamSurface);
  root.style.setProperty('--kdf-brand-cream-border', KDF_BRAND_COLORS.creamBorder);
  root.style.setProperty('--kdf-brand-ink-on-cream', KDF_BRAND_COLORS.inkOnCream);
  root.style.setProperty('--kdf-brand-gold', KDF_BRAND_COLORS.royalGold);
  root.style.setProperty('--kdf-brand-cream', KDF_BRAND_COLORS.warmCream);
}
