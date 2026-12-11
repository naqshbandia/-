/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  RotateCw,
  LayoutGrid,
  Download,
  Share2,
  Info,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  MORE_APPS_ARCHIVE_DOWNLOAD_BASE,
  MORE_APPS_ARCHIVE_METADATA_URL,
  DEVELOPER_WHATSAPP_URL,
} from '../data/appConfig';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getDir,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
  onNotify?: (msg: string) => void;
}

interface ArchiveFileEntry {
  name?: string;
  size?: string | number;
  mtime?: string | number;
  format?: string;
}

interface MoreAppItem {
  id: string;
  rawFileName: string;
  displayName: string;
  urduTitle?: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  iconUrl?: string;
  iconKind: 'custom-image' | 'kdf' | 'area-calc' | 'chack-calc' | 'generic';
  introUrdu: string;
  introEnglish: string;
  highlightsUrdu: string[];
  highlightsEnglish: string[];
}

const CACHE_STORAGE_KEY = 'kdf_more_apps_archive_cache_v1';

const FALLBACK_ARCHIVE_FILES: ArchiveFileEntry[] = [
  {
    name: ' Abu-Hamad Area calculator.apk',
    size: 9094286,
  },
  {
    name: ' Chack Calculator.apk',
    size: 129652,
  },
  {
    name: 'Khanqah-Darul-Falah (1).apk',
    size: 7400927,
  },
];

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'APK';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}

function normalizeLookupKey(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/\(\d+\)/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toLowerCase();
}

function cleanDisplayName(rawFileName: string): string {
  const withoutExt = rawFileName.trim().replace(/\.apk$/i, '');
  const withoutCopyNum = withoutExt.replace(/\s*\(\d+\)\s*$/, '').trim();
  return withoutCopyNum
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveKnownAppProfile(normalizedKey: string, cleanName: string): {
  urduTitle?: string;
  iconKind: MoreAppItem['iconKind'];
  introUrdu: string;
  introEnglish: string;
  highlightsUrdu: string[];
  highlightsEnglish: string[];
} {
  if (normalizedKey.includes('area') && (normalizedKey.includes('hamad') || normalizedKey.includes('calc'))) {
    return {
      urduTitle: 'ابو حماد رقبہ کیلکولیٹر',
      iconKind: 'area-calc',
      introUrdu:
        'زمین کی پیمائش اور مثلث رقبہ معلوم کرنے کی مکمل آف لائن دو لسانی (اردو / انگلش) ایپ۔ کنال، مرلہ، سرسائی، مربع فٹ اور ایکڑ کی درست تبدیلی، ایچ ڈی PDF/JPG رپورٹ اور واٹس ایپ شیئرنگ کی سہولت کے ساتھ۔',
      introEnglish:
        'Offline bilingual (Urdu / English) land surveying and triangle area calculator app with accurate Kanal, Marla, Sarsai, and square feet conversions, HD PDF/JPG reports, and one-tap WhatsApp sharing.',
      highlightsUrdu: [
        'کنال، مرلہ، سرسائی اور مربع فٹ کا فوری حساب',
        'ایچ ڈی PDF اور JPG رپورٹ محفوظ و شیئر کریں',
        'انٹرنیٹ کے بغیر مکمل آف لائن کام کرتی ہے',
      ],
      highlightsEnglish: [
        'Instant Kanal, Marla, Sarsai & Sq.Ft land conversion',
        'Export & share HD PDF / JPG measurement reports',
        'Works 100% offline in Urdu & English',
      ],
    };
  }

  if (normalizedKey.includes('chack') || normalizedKey.includes('check') || normalizedKey.includes('calculator')) {
    return {
      urduTitle: 'چک / حساب کیلکولیٹر',
      iconKind: 'chack-calc',
      introUrdu:
        'روزمرہ حساب کتاب، فوری رقم کی جانچ پڑتال اور تیز رفتار جمع، تفریق، ضرب و تقسیم کے لیے ہلکی پھلکی اور انتہائی تیز اینڈرائڈ کیلکولیٹر ایپ۔',
      introEnglish:
        'Ultra-lightweight and fast Android calculator app built for quick everyday arithmetic, instant amount checks, and smooth offline calculations.',
      highlightsUrdu: [
        'انتہائی کم سائز اور تیز رفتار کارکردگی',
        'روزمرہ کاروباری اور ذاتی حساب کے لیے آسان انٹرفیس',
        'بغیر انٹرنیٹ مکمل آف لائن استعمال',
      ],
      highlightsEnglish: [
        'Ultra-compact size with instant launch speed',
        'Clean keypad for quick daily & business checks',
        '100% offline with zero clutter',
      ],
    };
  }

  if (normalizedKey.includes('khanqah') || normalizedKey.includes('darul falah')) {
    return {
      urduTitle: 'خانقاہ دارالفلاح آفیشل ایپ',
      iconKind: 'kdf',
      introUrdu:
        'شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندی مجددی (دامت برکاتہم) کے اصلاحی بیانات، دروسِ قرآن، اسلامی کتب، دائمی اوقاتِ نماز، آٹو سائلنٹ اور سیف موبائل کی جامع آفیشل ایپ۔',
      introEnglish:
        'Official app of Khanqah Darul Falah featuring Islahi Bayanat audio library, Islamic Urdu books, prayer timetables, masjid Auto-Silent, Safe Mobile mode, and 14-language support.',
      highlightsUrdu: [
        'اصلاحی بیانات، آڈیو لائبریری اور اسلامی کتب',
        'بنوں و عالمی اوقاتِ نماز اور مسجد آٹو سائلنٹ',
        'آف لائن موڈ اور 14 زبانوں کی سپورٹ',
      ],
      highlightsEnglish: [
        'Audio Bayanat folders & Islamic Urdu PDF books',
        'Prayer timetables & automatic Masjid Silent mode',
        'Offline support & 14 global languages',
      ],
    };
  }

  return {
    iconKind: 'generic',
    introUrdu: `${cleanName} — ابو حماد گرافکس (Abu-Hamad Grfx) کی تیار کردہ آفیشل اینڈرائڈ ایپ۔ ڈاؤنلوڈ بٹن دبا کر براہِ راست اپنے موبائل میں انسٹال کریں۔`,
    introEnglish: `${cleanName} — Official Android application developed by Abu-Hamad Grfx. Tap Download APK below to install directly on your Android device.`,
    highlightsUrdu: [
      'براہِ راست محفوظ APK ڈاؤنلوڈ لنک',
      'تیز رفتار اور صارف دوست موبائل ڈیزائن',
    ],
    highlightsEnglish: [
      'Direct verified APK download from Archive.org',
      'Fast, clean, and mobile-friendly interface',
    ],
  };
}

function buildMoreAppsList(files: ArchiveFileEntry[]): MoreAppItem[] {
  const imageMap = new Map<string, string>();
  const imageExts = /\.(png|jpg|jpeg|webp|svg)$/i;

  for (const f of files) {
    if (!f.name || !imageExts.test(f.name)) continue;
    const key = normalizeLookupKey(f.name);
    if (key && !imageMap.has(key)) {
      imageMap.set(key, `${MORE_APPS_ARCHIVE_DOWNLOAD_BASE}/${encodeURIComponent(f.name)}`);
    }
  }

  const apkFiles = files.filter(
    (f) => typeof f.name === 'string' && f.name.toLowerCase().endsWith('.apk')
  );

  return apkFiles.map((file, idx) => {
    const rawFileName = file.name || `app-${idx}.apk`;
    const displayName = cleanDisplayName(rawFileName);
    const normalizedKey = normalizeLookupKey(rawFileName);
    const sizeBytes = Number(file.size) || 0;
    const matchedImageUrl = imageMap.get(normalizedKey);
    const profile = resolveKnownAppProfile(normalizedKey, displayName);

    return {
      id: `${normalizedKey || idx}-${sizeBytes}`,
      rawFileName,
      displayName,
      urduTitle: profile.urduTitle,
      sizeBytes,
      sizeLabel: `${formatFileSize(sizeBytes)} · APK`,
      downloadUrl: `${MORE_APPS_ARCHIVE_DOWNLOAD_BASE}/${encodeURIComponent(rawFileName)}`,
      iconUrl: matchedImageUrl,
      iconKind: matchedImageUrl ? 'custom-image' : profile.iconKind,
      introUrdu: profile.introUrdu,
      introEnglish: profile.introEnglish,
      highlightsUrdu: profile.highlightsUrdu,
      highlightsEnglish: profile.highlightsEnglish,
    };
  });
}

function loadCachedApps(): MoreAppItem[] {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArchiveFileEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const list = buildMoreAppsList(parsed);
        if (list.length > 0) return list;
      }
    }
  } catch {}
  return buildMoreAppsList(FALLBACK_ARCHIVE_FILES);
}

const AppIconBadge: React.FC<{ app: MoreAppItem }> = ({ app }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (app.iconKind === 'custom-image' && app.iconUrl && !imgFailed) {
    return (
      <img
        src={app.iconUrl}
        alt={app.displayName}
        onError={() => setImgFailed(true)}
        className="w-20 h-20 rounded-2xl object-cover shadow-md border-2 border-[#C49A45]/45 mx-auto"
      />
    );
  }

  if (app.iconKind === 'kdf') {
    return (
      <img
        src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
        alt={app.displayName}
        className="w-20 h-20 rounded-2xl object-cover shadow-md border-2 border-[#C49A45]/55 mx-auto"
      />
    );
  }

  if (app.iconKind === 'area-calc') {
    return (
      <div className="w-20 h-20 rounded-2xl shadow-md border-2 border-[#34d399]/50 mx-auto overflow-hidden bg-gradient-to-br from-[#064326] via-[#042b19] to-[#021a0f] flex flex-col items-center justify-center p-1.5">
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="kdfAreaGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F5B942" />
              <stop offset="100%" stopColor="#B47B1E" />
            </linearGradient>
          </defs>
          {/* Subtle survey grid */}
          <path
            d="M10 16 H70 M10 30 H70 M10 44 H70 M22 6 V54 M40 6 V54 M58 6 V54"
            stroke="#34d399"
            strokeOpacity="0.16"
            strokeWidth="0.7"
          />
          {/* Geometric Triangle & Drafting Compass */}
          <polygon
            points="40,10 62,48 18,48"
            fill="none"
            stroke="url(#kdfAreaGold)"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon
            points="40,20 53,43 27,43"
            fill="#10b981"
            fillOpacity="0.22"
            stroke="#6ee7b7"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="40" y1="8" x2="40" y2="48" stroke="#F5B942" strokeWidth="1.3" strokeDasharray="2 2" />
          <circle cx="40" cy="11" r="2.8" fill="#F5B942" />
          <text
            x="40"
            y="61"
            textAnchor="middle"
            fill="#F0FAF4"
            fontSize="6.7"
            fontWeight="800"
            fontFamily="sans-serif"
            letterSpacing="0.3"
          >
            ABU-HAMAD GRFX
          </text>
          <text
            x="40"
            y="70"
            textAnchor="middle"
            fill="#6ee7b7"
            fontSize="5.2"
            fontWeight="700"
            fontFamily="sans-serif"
            letterSpacing="0.4"
          >
            AREA CALCULATOR
          </text>
        </svg>
      </div>
    );
  }

  if (app.iconKind === 'chack-calc') {
    return (
      <div className="w-20 h-20 rounded-2xl shadow-md border-2 border-[#34d399]/35 mx-auto overflow-hidden bg-[#060f0b] flex items-center justify-center p-1.5">
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <circle cx="40" cy="40" r="32" fill="none" stroke="#FACC15" strokeWidth="3.5" />
          <rect
            x="24"
            y="20"
            width="32"
            height="40"
            rx="4"
            fill="none"
            stroke="#FACC15"
            strokeWidth="2.8"
          />
          <rect x="28" y="24" width="24" height="9" rx="1.5" fill="#99F6E4" />
          <rect x="28" y="37" width="6" height="5" rx="1" fill="#FACC15" />
          <rect x="37" y="37" width="6" height="5" rx="1" fill="#FACC15" />
          <rect x="46" y="37" width="6" height="5" rx="1" fill="#FACC15" />
          <rect x="28" y="45" width="6" height="5" rx="1" fill="#FACC15" />
          <rect x="37" y="45" width="6" height="5" rx="1" fill="#FACC15" />
          <rect x="46" y="45" width="6" height="5" rx="1" fill="#FACC15" />
          <rect x="28" y="52.5" width="15" height="4.5" rx="1" fill="#FACC15" />
          <rect x="46" y="52.5" width="6" height="4.5" rx="1" fill="#FACC15" />
        </svg>
      </div>
    );
  }

  const initials = app.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="w-20 h-20 rounded-2xl shadow-md border-2 border-[#C49A45]/55 mx-auto bg-gradient-to-br from-[#064326] to-[#0c2317] flex flex-col items-center justify-center text-[#F5B942]">
      <span className="text-xl font-extrabold font-dm tracking-wider">{initials || 'APK'}</span>
      <span className="text-[9px] font-bold tracking-widest text-[#f0faf4]/80 mt-0.5">ANDROID</span>
    </div>
  );
};

export const MoreAppsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  onNotify,
}) => {
  const [apps, setApps] = useState<MoreAppItem[]>(() => loadCachedApps());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedIntroId, setExpandedIntroId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const dir = getDir(lang);

  const fetchMoreApps = useCallback(
    async (showToast = false) => {
      setIsRefreshing(true);
      try {
        const res = await fetch(MORE_APPS_ARCHIVE_METADATA_URL, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { files?: ArchiveFileEntry[] };
        if (Array.isArray(json.files)) {
          const parsed = buildMoreAppsList(json.files);
          if (parsed.length > 0) {
            setApps(parsed);
            try {
              localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(json.files));
            } catch {}
            if (showToast && onNotify) {
              onNotify(
                pickLocalizedText(
                  lang,
                  `✅ ایپس کی فہرست اپڈیٹ ہو گئی (${parsed.length} ایپس)`,
                  `✅ Apps list updated (${parsed.length} apps)`
                )
              );
            }
          }
        }
      } catch {
        if (showToast && onNotify) {
          onNotify(
            pickLocalizedText(
              lang,
              'آف لائن یا نیٹ ورک سست ہے، محفوظ شدہ فہرست دکھائی جا رہی ہے',
              'Showing cached apps list (offline or slow network)'
            )
          );
        }
      } finally {
        setIsRefreshing(false);
      }
    },
    [lang, onNotify]
  );

  useEffect(() => {
    if (!isOpen) return;
    fetchMoreApps(false);
  }, [isOpen, fetchMoreApps]);

  if (!isOpen) return null;

  const handleShareApp = async (app: MoreAppItem) => {
    const shareTitle = app.urduTitle
      ? `${app.displayName} (${app.urduTitle})`
      : app.displayName;
    const shareText = pickLocalizedText(
      lang,
      `📲 *${shareTitle}*\n${app.introUrdu}\n\n⬇️ *براہِ راست APK ڈاؤنلوڈ لنک:*\n${app.downloadUrl}\n\n— Abu-Hamad Grfx`,
      `📲 *${app.displayName}*\n${app.introEnglish}\n\n⬇️ *Direct APK Download Link:*\n${app.downloadUrl}\n\n— Abu-Hamad Grfx`
    );

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: app.displayName,
          text: shareText,
          url: app.downloadUrl,
        });
        return;
      } catch {
        // User dismissed or WebView blocked share; fall through cleanly
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}`);
        setCopiedId(app.id);
        window.setTimeout(() => setCopiedId((prev) => (prev === app.id ? null : prev)), 2200);
      }
    } catch {}

    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();

    if (onNotify) {
      onNotify(
        pickLocalizedText(
          lang,
          '✅ ایپ کا شیئر ایبل لنک تیار ہے',
          '✅ Shareable app link ready'
        )
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      dir={dir}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md max-h-[88vh] rounded-3xl border-2 border-[#C49A45] shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f4f7f6] text-[#064326]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header (Matching Screenshot 2) */}
        <div className="bg-gradient-to-r from-[#04361e] via-[#064326] to-[#04361e] text-white px-4 py-3.5 border-b border-[#F5B942]/50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/10 border border-[#F5B942]/45 text-[#6ee7b7] flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </span>
            <h3 className="text-sm sm:text-base font-extrabold truncate text-[#f0faf4]">
              {pickLocalizedText(
                lang,
                'مزید ایپس · ابو حماد گرافکس',
                'More Apps · Abu-Hamad Grfx'
              )}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fetchMoreApps(true)}
              disabled={isRefreshing}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-[#f0faf4] flex items-center justify-center transition-colors cursor-pointer"
              title={pickLocalizedText(lang, 'فہرست تازہ کریں', 'Refresh Apps')}
              aria-label={pickLocalizedText(lang, 'فہرست تازہ کریں', 'Refresh Apps')}
            >
              <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-[#F5B942] flex items-center justify-center transition-colors cursor-pointer"
              title={pickLocalizedText(lang, 'بند کریں', 'Close')}
              aria-label={pickLocalizedText(lang, 'بند کریں', 'Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Apps List */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5">
          {apps.map((app) => {
            const isIntroOpen = expandedIntroId === app.id;
            const isCopied = copiedId === app.id;
            const highlights =
              lang === 'ur' || lang === 'ps' || lang === 'fa' || lang === 'ar'
                ? app.highlightsUrdu
                : app.highlightsEnglish;

            return (
              <div
                key={app.id}
                className={`rounded-2xl border p-4 shadow-sm text-center space-y-3 transition-colors ${
                  isDark
                    ? 'bg-[#0c2317] border-[#C49A45]/40'
                    : 'bg-white border-[#C49A45]/30'
                }`}
              >
                {/* Centered App Icon */}
                <AppIconBadge app={app} />

                {/* App Title & File Size */}
                <div className="space-y-0.5">
                  <h4
                    className="text-base sm:text-lg font-extrabold font-dm tracking-tight text-[#064326] dark:text-[#f0faf4]"
                    dir="ltr"
                  >
                    {app.displayName}
                  </h4>
                  {app.urduTitle && (lang === 'ur' || lang === 'ps' || lang === 'fa' || lang === 'ar') && (
                    <p className="text-xs font-bold text-[#065f46] dark:text-[#F5B942]">
                      {app.urduTitle}
                    </p>
                  )}
                  <p className="text-xs font-dm font-semibold opacity-70" dir="ltr">
                    {app.sizeLabel}
                  </p>
                </div>

                {/* Primary Download APK Button */}
                <div className="space-y-2 pt-0.5">
                  <a
                    href={app.downloadUrl}
                    download={app.rawFileName.trim()}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => {
                      if (onNotify) {
                        onNotify(
                          pickLocalizedText(
                            lang,
                            `⬇️ ڈاؤنلوڈ شروع ہو رہا ہے: ${app.displayName}`,
                            `⬇️ Starting download: ${app.displayName}`
                          )
                        );
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {pickLocalizedText(lang, 'ڈاؤنلوڈ کریں (Download APK)', 'Download APK')}
                    </span>
                  </a>

                  {/* Single Row: Share App Link + App Introduction Button */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleShareApp(app)}
                      className={`py-2.5 px-2.5 rounded-xl border font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer ${
                        isDark
                          ? 'bg-[#2a2110] border-[#F5B942]/55 text-[#F5B942] hover:bg-[#3a2e16]'
                          : 'bg-[#FFFBEA] border-[#F5B942]/70 text-[#854D0E] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      {isCopied ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">
                        {isCopied
                          ? pickLocalizedText(lang, 'لنک کاپی ہو گیا', 'Link Copied')
                          : pickLocalizedText(lang, 'لنک شیئر کریں', 'Share Link')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIntroId((prev) => (prev === app.id ? null : app.id))
                      }
                      className={`py-2.5 px-2.5 rounded-xl border font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer ${
                        isIntroOpen
                          ? 'bg-[#064326] border-[#F5B942] text-[#F5B942]'
                          : isDark
                          ? 'bg-[#09150f] border-[#34d399]/40 text-[#6ee7b7] hover:bg-[#113423]'
                          : 'bg-[#ecfdf5] border-[#10b981]/40 text-[#065f46] hover:bg-[#d1fae5]'
                      }`}
                    >
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {pickLocalizedText(lang, 'تعارف', 'Introduction')}
                      </span>
                      {isIntroOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable Introduction Panel */}
                {isIntroOpen && (
                  <div
                    className={`rounded-xl border p-3 text-xs leading-relaxed space-y-2 animate-in fade-in duration-150 ${
                      dir === 'rtl' ? 'text-right' : 'text-left'
                    } ${
                      isDark
                        ? 'bg-[#09150f]/90 border-[#C49A45]/35 text-[#e6f5ec]'
                        : 'bg-[#f0faf4] border-[#C49A45]/35 text-[#064326]'
                    }`}
                  >
                    <p className="font-semibold">
                      {pickLocalizedText(lang, app.introUrdu, app.introEnglish)}
                    </p>
                    <ul className="space-y-1 pt-0.5">
                      {highlights.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5 opacity-90">
                          <Sparkles className="w-3.5 h-3.5 text-[#F5B942] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}

          {/* Bottom Custom App Promo Card (Matching Screenshot 3) */}
          <div
            className={`rounded-2xl border p-4 text-center space-y-2.5 ${
              isDark
                ? 'bg-emerald-950/45 border-emerald-500/35'
                : 'bg-[#ecfdf5] border-emerald-500/35'
            }`}
          >
            <h4 className="text-sm sm:text-base font-extrabold text-[#064326] dark:text-[#F5B942]">
              {pickLocalizedText(
                lang,
                'اپنے کاروبار کے لیے کسٹم ایپ یا ڈیجیٹل سسٹم بنوائیں',
                'Build a Custom App or Digital System for Your Business'
              )}
            </h4>
            <p className="text-xs leading-relaxed opacity-85">
              {pickLocalizedText(
                lang,
                'رہنمائی، مشورہ یا اپنے کاروبار کے مطابق ویب سائٹ و موبائل ایپ بنوانے کے لیے نیچے واٹس ایپ بٹن پر کلک کریں۔',
                'Tap below to send a direct WhatsApp message for guidance or custom software tailored to your business.'
              )}
            </p>
            <a
              href={DEVELOPER_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>
                {pickLocalizedText(
                  lang,
                  'واٹس ایپ پر پیغام بھیجیں · رابطہ کریں',
                  'Message on WhatsApp · Contact Us'
                )}
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
