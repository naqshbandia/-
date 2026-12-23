import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Headphones,
  Bell,
  MessageCircle,
  Landmark,
  Radio,
  Play,
  Download,
  Loader2,
  Clock,
  CheckCircle2,
  ArrowLeft,
  Share2,
  Youtube,
  Facebook,
  Smartphone,
  RotateCw,
  Eye,
  MapPin,
  LocateFixed,
  CalendarDays,
  X,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  LayoutGrid,
  Moon,
  Vibrate,
} from 'lucide-react';
import { BannuTimetableModal } from './BannuTimetableModal';
import { HijriCalendarModal } from './HijriCalendarModal';
import { LocationPickerModal } from './LocationPickerModal';
import {
  formatHijriDate,
  getHijriPartsForDate,
  HIJRI_OFFSET_EVENT,
  loadHijriOffsetDays,
} from '../utils/hijriCalendar';
import { CommentsBox, CommentsModal, AllCommentsModal } from './CommentsBox';
import { CompactSignInBar } from './UserAuthAndAdminList';
import { ShabIslahiPollCard } from './ShabIslahiPollCard';
import { ScrollRevealItem } from './ScrollRevealItem';
import { CommentTargetType, makeCommentTargetId } from '../utils/commentsService';
import {
  initPrayerBeepAudioUnlock,
  playPrayerBeep,
} from '../utils/prayerBeep';
import {
  PcFolderIcon,
  ColorfulBooksLibraryIcon,
  ColorfulIshteharatIcon,
  ColorfulKhanqahIcon,
  ColorfulSheikhBookIcon,
  ColorfulTermsIcon,
  ColorfulPrivacyIcon,
  ColorfulContactIcon,
} from './FolderArtworkIcons';
import {
  SHEIKH_GLASS_BANNER_URL,
  WHATSAPP_DIRECT_CHAT_URL,
  DEVELOPER_WHATSAPP_URL,
  getAppGiftWhatsAppShareUrl,
} from '../data/appConfig';
import { CombinedInstallStats } from '../utils/installStatsService';
import { BAYANAT_DATABASE, BayanItem } from '../data/bayanatData';
import {
  downloadSingleBayan,
  downloadSingleBook,
  downloadSinglePoster,
  subscribeToDownloads,
} from '../utils/downloadHelper';
import {
  BookItem,
  NewsPosterItem,
  ArchiveFolderSummary,
  isBayanNew,
  isBookNew,
  isPosterNew,
  getBayanTimestampMs,
  getTimestampMsFromMtime,
  formatBayanDateUrdu,
  formatBookDateUrdu,
  formatPosterDateUrdu,
  formatBookSize,
  shareBayanOnWhatsApp,
  shareBookOnWhatsApp,
  sharePosterOnWhatsApp,
} from '../utils/archiveService';
import {
  PrayerCache,
  JamaatKey,
  JamaatScheduleItem,
  UserPrayerLocation,
  PRAYER_CACHE_KEY,
  parseAladhanPayload,
  computeNawafilTimings,
  computeOfflineFallbackPrayerCache,
  getBannuDayPrayerCache,
  loadUserPrayerLocation,
  saveUserPrayerLocation,
  fetchPrayerCacheForCoords,
  resolveJamaatTime24,
  getNextFarzKey,
  formatTo12Hour,
} from '../utils/prayerEngine';
import {
  AutoSilentSlot,
  PrayerSilentMode,
  getAndroidBridge,
  getNativeAutoSilentStatus,
  loadAutoSilentConfig,
  LocationFailureReason,
  LocationRequestError,
  requestCurrentCoordinates,
} from '../utils/nativeAutoSilent';
import {
  loadCachedKhanqahSchedule,
  fetchKhanqahScheduleFromGitHubHtml,
  subscribeKhanqahSchedule,
} from '../utils/khanqahScheduleService';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getDir,
  getDateLocale,
  getFarzLabel,
  getJamaatLabel,
  getNawafilLabel,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  isDark: boolean;
  lang?: AppLanguage;
  bayanatList?: BayanItem[];
  booksList?: BookItem[];
  booksCount?: number;
  postersList?: NewsPosterItem[];
  postersCount?: number;
  archiveFolders?: ArchiveFolderSummary[];
  onRefreshBlogger?: () => void;
  isRefreshingBlogger?: boolean;
  onOpenLibrary: () => void;
  onOpenLibraryFolder?: (folderId: string) => void;
  onOpenBooks?: () => void;
  onOpenBookReader?: (book: BookItem) => void;
  onOpenNews?: () => void;
  onOpenWhatsAppGroups: () => void;
  onOpenIntroKhanqah: () => void;
  onOpenIntroSheikh: () => void;
  onOpenContact: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  onPlayAudio: (bayan: BayanItem) => void;
  onNotify: (msg: string) => void;
  currentPlayingBayanId?: string | null;
  installStats?: CombinedInstallStats & { refreshStats: () => void };
}

const NOTIFY_EMAIL_KEY = 'khanqah_live_notify_email_v1';

const SlidingBayanTitle: React.FC<{ text: string }> = React.memo(({ text }) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [shouldSlide, setShouldSlide] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      const vp = viewportRef.current;
      const sp = spanRef.current;
      if (!vp || !sp) return;
      setShouldSlide(sp.scrollWidth > vp.clientWidth + 4);
    };

    const raf = window.requestAnimationFrame(checkOverflow);
    window.addEventListener('resize', checkOverflow, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', checkOverflow);
    };
  }, [text]);

  const durationSec = Math.max(10, Math.min(28, Math.round(text.length * 0.22)));

  return (
    <div
      ref={viewportRef}
      className={`flex-1 min-w-0 overflow-hidden ${shouldSlide ? 'urdu-ticker-viewport' : ''}`}
    >
      <span
        ref={spanRef}
        dir="rtl"
        style={shouldSlide ? { animationDuration: `${durationSec}s` } : undefined}
        className={`text-[11.5px] sm:text-[12.5px] font-bold leading-snug whitespace-nowrap ${
          shouldSlide ? 'urdu-ticker-track' : 'block text-right'
        }`}
      >
        {text}
      </span>
    </div>
  );
});

const LiveClockCrystalBox: React.FC<{
  hijriDate?: string;
  hijriLoading: string;
  locationLabel?: string;
  lang: AppLanguage;
  onLocationClick?: () => void;
  onHijriClick?: () => void;
}> = React.memo(({ hijriLoading, locationLabel, lang, onLocationClick, onHijriClick }) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [hijriOffset, setHijriOffset] = useState<number>(() => loadHijriOffsetDays());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOffsetUpdate = () => setHijriOffset(loadHijriOffsetDays());
    window.addEventListener(HIJRI_OFFSET_EVENT, handleOffsetUpdate);
    return () => window.removeEventListener(HIJRI_OFFSET_EVENT, handleOffsetUpdate);
  }, []);

  const liveHijriDate = formatHijriDate(now, lang, hijriOffset);

  const formattedClock = now.toLocaleTimeString('en-US', {
    hour12: true,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div
      className="relative max-w-md mx-auto w-full mt-1 mb-2 -translate-y-1.5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#071529] via-[#0e2a4d] to-[#081930] border-2 border-[#F5B942] ring-1 ring-[#38bdf8]/40 ring-inset px-4 py-3.5 sm:px-6 sm:py-4 text-center shadow-[0_0_24px_rgba(56,189,248,0.28),0_16px_28px_-8px_rgba(0,0,0,0.75)]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.24), transparent 62%), radial-gradient(circle at 85% 100%, rgba(245, 185, 66, 0.16), transparent 55%), linear-gradient(135deg, #071529 0%, #0e2a4d 52%, #081930 100%)',
      }}
    >
      {/* Subtle celestial sky-blue & royal gold top shimmer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#38bdf8]/16 via-[#F5B942]/8 to-transparent"
      />
      <div className="relative z-10">
        <div
          className="text-3xl sm:text-4xl font-extrabold text-[#FFFFFF] tracking-wider tabular-nums font-dm leading-tight drop-shadow-[0_2px_10px_rgba(56,189,248,0.45)]"
          dir="ltr"
        >
          {formattedClock}
        </div>
        <div className="mt-1 flex items-center justify-center">
          <button
            type="button"
            onClick={onHijriClick}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-full hover:bg-[#F5B942]/15 text-sm sm:text-base font-bold text-[#F5B942] font-arabic drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)] transition-colors cursor-pointer"
            title={pickLocalizedText(lang, '12 اسلامی مہینوں کا شیڈول دیکھیں', 'Open 12-Month Islamic Calendar')}
          >
            <Moon className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
            <span>{liveHijriDate || hijriLoading}</span>
          </button>
        </div>
        <div className="text-[11.5px] sm:text-xs font-semibold text-[#e0f2fe] mt-0.5 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.4)]">
          {now.toLocaleDateString(getDateLocale(lang), {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </div>
        <div className="mt-1.5 flex items-center justify-center">
          <button
            type="button"
            onClick={onLocationClick}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-[#061120]/70 hover:bg-[#061120]/90 border border-[#38bdf8]/60 text-[11px] font-bold text-[#e0f2fe] drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] cursor-pointer transition-colors"
            title={getAppExtraStrings(lang).dashboardLocationChange}
          >
            <MapPin className="w-3 h-3 text-[#38bdf8] shrink-0" />
            <span className="truncate max-w-[210px]">
              {locationLabel || pickLocalizedText(lang, 'بنوں و مضافات', 'Bannu & Surroundings')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});

const InlineNewsPostersShowcase: React.FC<{
  posters: NewsPosterItem[];
  isDark: boolean;
  lang: AppLanguage;
  activeDownloadIds: Set<string>;
  onNotify: (msg: string) => void;
  onOpenAllNews?: () => void;
}> = React.memo(({ posters, isDark, lang, activeDownloadIds, onNotify, onOpenAllNews }) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const isUrFamily = lang === 'ur' || lang === 'ps' || lang === 'fa' || lang === 'ar';

  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingSlide, setExitingSlide] = useState<{
    poster: NewsPosterItem;
    seq: number;
  } | null>(null);
  const [fullscreenPoster, setFullscreenPoster] = useState<NewsPosterItem | null>(null);
  const pauseAutoUntilRef = useRef(0);
  const touchStartXRef = useRef(0);
  const slideSeqRef = useRef(0);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex((prev) => (posters.length > 0 ? prev % posters.length : 0));
  }, [posters.length]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const transitionToSlide = (computeNext: (prev: number) => number) => {
    setActiveIndex((prev) => {
      const next = computeNext(prev);
      if (next !== prev && posters[prev]) {
        const seq = slideSeqRef.current + 1;
        slideSeqRef.current = seq;
        setExitingSlide({ poster: posters[prev], seq });
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = window.setTimeout(() => {
          setExitingSlide(null);
        }, 1000);
      }
      return next;
    });
  };

  // Auto-slide every 4.8 seconds directly on the main dashboard page with slow Zoom-In/Zoom-Out
  useEffect(() => {
    if (posters.length <= 1 || fullscreenPoster) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseAutoUntilRef.current) return;
      transitionToSlide((prev) => (prev + 1) % posters.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [posters, fullscreenPoster]);

  // Android back button closes fullscreen preview cleanly
  useEffect(() => {
    if (!fullscreenPoster) return;
    const handleBackIntercept = (e: Event) => {
      e.preventDefault();
      setFullscreenPoster(null);
    };
    window.addEventListener('kdf-back-intercept', handleBackIntercept);
    return () => window.removeEventListener('kdf-back-intercept', handleBackIntercept);
  }, [fullscreenPoster]);

  const currentPoster = posters[activeIndex] || posters[0];
  if (!currentPoster) return null;

  const handleNext = () => {
    if (posters.length <= 1) return;
    pauseAutoUntilRef.current = Date.now() + 6500;
    transitionToSlide((prev) => (prev + 1) % posters.length);
  };

  const handlePrev = () => {
    if (posters.length <= 1) return;
    pauseAutoUntilRef.current = Date.now() + 6500;
    transitionToSlide((prev) => (prev - 1 + posters.length) % posters.length);
  };

  return (
    <>
      <div
        className={`rounded-2xl border-2 border-[#C49A45]/80 overflow-hidden shadow-lg transition-colors ${
          isDark
            ? 'bg-[#0c2317] text-[#f0faf4]'
            : 'bg-white text-[#064326]'
        }`}
      >
        {/* Top Royal Header Bar */}
        <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white px-3 py-2.5 border-b-[2px] border-[#F5B942] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ColorfulIshteharatIcon className="w-8 h-8 shrink-0" />
            <div className="min-w-0 text-start">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#F5B942] truncate">
                {ex.dashboardLatestNewsTitle}
              </h3>
              <p className="text-[10px] text-[#f0faf4]/85 truncate font-medium">
                {currentPoster.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="px-2 py-0.5 rounded-full bg-black/45 border border-[#C49A45] text-[#f0faf4] text-[10px] font-bold tabular-nums font-dm"
              dir="ltr"
            >
              {activeIndex + 1} / {posters.length}
            </span>
            {onOpenAllNews && (
              <button
                type="button"
                onClick={onOpenAllNews}
                className="px-2 py-1 rounded-lg bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] text-[10px] font-extrabold cursor-pointer transition-all active:scale-95 whitespace-nowrap"
              >
                {isUrFamily ? 'تمام +' : 'View All +'}
              </button>
            )}
          </div>
        </div>

        {/* Open Auto-Sliding Poster Image (Pure White Stage for Crisp Poster Visibility) */}
        <div
          className="relative w-full h-[320px] sm:h-[400px] bg-white flex items-center justify-center overflow-hidden select-none"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const endX = e.changedTouches[0].clientX;
            if (touchStartXRef.current - endX > 45) handleNext();
            if (endX - touchStartXRef.current > 45) handlePrev();
          }}
        >
          {exitingSlide && (
            <img
              key={`dash-exit-${exitingSlide.poster.id}-${exitingSlide.seq}`}
              src={exitingSlide.poster.imageUrl}
              alt={exitingSlide.poster.title}
              decoding="async"
              aria-hidden="true"
              className="kdf-poster-zoom-out absolute inset-0 w-full h-full object-contain p-2 sm:p-3 z-0"
            />
          )}
          <img
            key={`dash-active-${currentPoster.id}-${activeIndex}`}
            src={currentPoster.imageUrl}
            alt={currentPoster.title}
            onClick={() => setFullscreenPoster(currentPoster)}
            decoding="async"
            className="kdf-poster-zoom-in relative z-10 w-full h-full object-contain p-2 sm:p-3 cursor-zoom-in"
          />

          {isPosterNew(currentPoster) && (
            <span className="khanqah-new-neon-badge absolute z-20 top-2.5 start-2.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold">
              {t.newBadge}
            </span>
          )}

          <button
            type="button"
            onClick={() => setFullscreenPoster(currentPoster)}
            className="absolute z-20 top-2.5 end-2.5 px-2.5 py-1 rounded-xl bg-black/70 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors shadow-sm"
            title={isUrFamily ? 'فل اسکرین دیکھیں' : 'Fullscreen'}
          >
            <Maximize2 className="w-3 h-3" />
            <span>{isUrFamily ? 'فل اسکرین' : 'Fullscreen'}</span>
          </button>

          {posters.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute z-20 start-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center justify-center cursor-pointer transition-colors shadow-md"
                aria-label={pickLocalizedText(lang, 'پچھلا اشتہار', 'Previous Poster')}
              >
                <ChevronRight className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute z-20 end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center justify-center cursor-pointer transition-colors shadow-md"
                aria-label={pickLocalizedText(lang, 'اگلا اشتہار', 'Next Poster')}
              >
                <ChevronLeft className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
              </button>
            </>
          )}
        </div>

        {/* Dot Indicators */}
        {posters.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 py-1.5 border-t border-[#C49A45]/25">
            {posters.map((p, idx) => (
              <button
                key={`dash-dot-${p.id}`}
                type="button"
                onClick={() => {
                  pauseAutoUntilRef.current = Date.now() + 6500;
                  transitionToSlide(() => idx);
                }}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'w-5 bg-[#F5B942]'
                    : 'w-2 bg-gray-400/60 hover:bg-[#C49A45]/70'
                }`}
                aria-label={p.title}
              />
            ))}
          </div>
        )}

        {/* Compact Action Row: Download · Share · View All + */}
        <div className="px-2.5 pb-2.5 pt-1.5 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => downloadSinglePoster(currentPoster, onNotify, lang)}
            disabled={activeDownloadIds.has(currentPoster.id)}
            className="h-9 px-2 rounded-xl bg-gradient-to-r from-[#09150f] to-[#064326] hover:brightness-110 text-[#f0faf4] border border-[#F5B942] text-[10.5px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 active:scale-95 transition-all whitespace-nowrap"
          >
            {activeDownloadIds.has(currentPoster.id) ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{t.downloadLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => sharePosterOnWhatsApp(currentPoster)}
            className="h-9 px-2 rounded-xl bg-gradient-to-r from-[#25d366] to-[#128c7e] hover:brightness-105 text-white border border-[#0e6f63] text-[10.5px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.shareLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => (onOpenAllNews ? onOpenAllNews() : setFullscreenPoster(currentPoster))}
            className="h-9 px-1.5 sm:px-2 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] border border-[#f0faf4]/60 text-[10px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap shadow-xs overflow-hidden"
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isUrFamily ? 'تمام اشتہارات' : 'View All +'}</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox directly on Dashboard */}
      {fullscreenPoster && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-3 sm:p-5 animate-in fade-in duration-150"
          dir={dir}
        >
          <div className="w-full max-w-4xl flex items-center justify-between gap-2 text-white">
            <h3 className="text-xs sm:text-base font-bold text-[#F5B942] truncate">
              {fullscreenPoster.title}
            </h3>
            <button
              type="button"
              onClick={() => setFullscreenPoster(null)}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              aria-label={t.closeBtn}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 w-full max-w-4xl flex items-center justify-center my-2 min-h-0">
            <img
              key={`dash-fs-${fullscreenPoster.id}`}
              src={fullscreenPoster.imageUrl}
              alt={fullscreenPoster.title}
              decoding="async"
              className="kdf-poster-zoom-in max-w-full max-h-full object-contain rounded-xl shadow-2xl"
            />

            {posters.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const idx = posters.findIndex((p) => p.id === fullscreenPoster.id);
                    const prevIdx = ((idx >= 0 ? idx : 0) - 1 + posters.length) % posters.length;
                    setFullscreenPoster(posters[prevIdx]);
                    setActiveIndex(prevIdx);
                  }}
                  className="absolute start-1 sm:start-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45] flex items-center justify-center cursor-pointer shadow-lg"
                >
                  <ChevronRight className={`w-5 h-5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = posters.findIndex((p) => p.id === fullscreenPoster.id);
                    const nextIdx = (idx >= 0 ? idx + 1 : 0) % posters.length;
                    setFullscreenPoster(posters[nextIdx]);
                    setActiveIndex(nextIdx);
                  }}
                  className="absolute end-1 sm:end-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45] flex items-center justify-center cursor-pointer shadow-lg"
                >
                  <ChevronLeft className={`w-5 h-5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
              </>
            )}
          </div>

          <div className="w-full max-w-md grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => downloadSinglePoster(fullscreenPoster, onNotify, lang)}
              disabled={activeDownloadIds.has(fullscreenPoster.id)}
              className="h-10 rounded-xl bg-gradient-to-r from-[#09150f] to-[#064326] text-[#f0faf4] border border-[#F5B942] text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
            >
              {activeDownloadIds.has(fullscreenPoster.id) ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{t.downloadLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => sharePosterOnWhatsApp(fullscreenPoster)}
              className="h-10 rounded-xl bg-[#25D366] text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t.shareLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setFullscreenPoster(null)}
              className="h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-bold flex items-center justify-center cursor-pointer"
            >
              {t.closeBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
});

const InlineBooksShowcase: React.FC<{
  books: BookItem[];
  isDark: boolean;
  lang: AppLanguage;
  activeDownloadIds: Set<string>;
  onNotify: (msg: string) => void;
  onOpenBookReader?: (book: BookItem) => void;
  onOpenAllBooks?: () => void;
}> = React.memo(
  ({
    books,
    isDark,
    lang,
    activeDownloadIds,
    onNotify,
    onOpenBookReader,
    onOpenAllBooks,
  }) => {
    const t = UI_STRINGS[lang];
    const ex = getAppExtraStrings(lang);
    const dir = getDir(lang);
    const isUrFamily = lang === 'ur' || lang === 'ps' || lang === 'fa' || lang === 'ar';

    const [activeIndex, setActiveIndex] = useState(0);
    const [exitingSlide, setExitingSlide] = useState<{
      book: BookItem;
      seq: number;
    } | null>(null);
    const [fullscreenBook, setFullscreenBook] = useState<BookItem | null>(null);
    const [failedCoverIds, setFailedCoverIds] = useState<Set<string>>(() => new Set());
    const pauseAutoUntilRef = useRef(0);
    const touchStartXRef = useRef(0);
    const slideSeqRef = useRef(0);
    const exitTimerRef = useRef<number | null>(null);

    useEffect(() => {
      setActiveIndex((prev) => (books.length > 0 ? prev % books.length : 0));
    }, [books.length]);

    useEffect(() => {
      return () => {
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      };
    }, []);

    const transitionToSlide = (computeNext: (prev: number) => number) => {
      setActiveIndex((prev) => {
        const next = computeNext(prev);
        if (next !== prev && books[prev]) {
          const seq = slideSeqRef.current + 1;
          slideSeqRef.current = seq;
          setExitingSlide({ book: books[prev], seq });
          if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
          exitTimerRef.current = window.setTimeout(() => {
            setExitingSlide(null);
          }, 900);
        }
        return next;
      });
    };

    // Auto-slide every 6 seconds with smooth Zoom-In/Zoom-Out
    useEffect(() => {
      if (books.length <= 1 || fullscreenBook) return;
      const timer = window.setInterval(() => {
        if (document.hidden || Date.now() < pauseAutoUntilRef.current) return;
        transitionToSlide((prev) => (prev + 1) % books.length);
      }, 6000);
      return () => window.clearInterval(timer);
    }, [books, fullscreenBook]);

    // Android back button closes fullscreen preview cleanly
    useEffect(() => {
      if (!fullscreenBook) return;
      const handleBackIntercept = (e: Event) => {
        e.preventDefault();
        setFullscreenBook(null);
      };
      window.addEventListener('kdf-back-intercept', handleBackIntercept);
      return () => window.removeEventListener('kdf-back-intercept', handleBackIntercept);
    }, [fullscreenBook]);

    const currentBook = books[activeIndex] || books[0];
    if (!currentBook) return null;

    const markCoverFailed = (bookId: string) => {
      setFailedCoverIds((prev) => {
        if (prev.has(bookId)) return prev;
        const next = new Set(prev);
        next.add(bookId);
        return next;
      });
    };

    const handleNext = () => {
      if (books.length <= 1) return;
      pauseAutoUntilRef.current = Date.now() + 6500;
      transitionToSlide((prev) => (prev + 1) % books.length);
    };

    const handlePrev = () => {
      if (books.length <= 1) return;
      pauseAutoUntilRef.current = Date.now() + 6500;
      transitionToSlide((prev) => (prev - 1 + books.length) % books.length);
    };

    const openBook = (book: BookItem) => {
      if (onOpenBookReader) {
        onOpenBookReader(book);
      } else if (onOpenAllBooks) {
        onOpenAllBooks();
      }
    };

    const renderCoverContent = (
      book: BookItem,
      extraClass: string,
      onClick?: () => void,
      isHidden = false
    ) => {
      const bookTitle = pickLocalizedText(lang, book.urduTitle, book.title);
      const collectionLabel = pickLocalizedText(lang, book.collectionUrdu, book.collectionTitle);
      const hasCover = Boolean(book.coverUrl) && !failedCoverIds.has(book.id);

      if (hasCover) {
        return (
          <img
            src={book.coverUrl}
            alt={bookTitle}
            onClick={onClick}
            decoding="async"
            aria-hidden={isHidden || undefined}
            onError={() => markCoverFailed(book.id)}
            className={`${extraClass} object-contain`}
          />
        );
      }

      return (
        <div
          onClick={onClick}
          aria-hidden={isHidden || undefined}
          className={`${extraClass} flex items-center justify-center`}
        >
          <div className="h-[92%] aspect-[3/4] max-w-[82%] rounded-xl overflow-hidden border-2 border-[#C49A45] shadow-xl bg-gradient-to-br from-[#064326] via-[#0c2f1d] to-[#09150f] p-4 flex flex-col items-center justify-between text-center">
            <div className="w-full h-px bg-gradient-to-r from-transparent via-[#F5B942]/80 to-transparent" />
            <div className="space-y-2.5 flex flex-col items-center">
              <ColorfulBooksLibraryIcon className="w-16 h-16 shrink-0" />
              <h4 className="text-sm sm:text-base font-extrabold text-[#F5B942] leading-snug line-clamp-3">
                {bookTitle}
              </h4>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-black/35 border border-[#C49A45]/55 text-[10px] font-bold text-[#f0faf4] line-clamp-1">
                {collectionLabel}
              </span>
            </div>
            <div className="w-full h-px bg-gradient-to-r from-transparent via-[#F5B942]/80 to-transparent" />
          </div>
        </div>
      );
    };

    const currentTitle = pickLocalizedText(lang, currentBook.urduTitle, currentBook.title);
    const isDownloading = activeDownloadIds.has(currentBook.id);

    return (
      <>
        <div
          className={`rounded-2xl border-2 border-[#C49A45]/80 overflow-hidden shadow-lg transition-colors ${
            isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-white text-[#064326]'
          }`}
        >
          {/* Top Royal Header Bar */}
          <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white px-3 py-2.5 border-b-[2px] border-[#F5B942] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ColorfulBooksLibraryIcon className="w-8 h-8 shrink-0" />
              <div className="min-w-0 text-start">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#F5B942] truncate">
                  {ex.dashboardLatestBooksTitle}
                </h3>
                <p className="text-[10px] text-[#f0faf4]/85 truncate font-medium">
                  {currentTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className="px-2 py-0.5 rounded-full bg-black/45 border border-[#C49A45] text-[#f0faf4] text-[10px] font-bold tabular-nums font-dm"
                dir="ltr"
              >
                {activeIndex + 1} / {books.length}
              </span>
              {onOpenAllBooks && (
                <button
                  type="button"
                  onClick={onOpenAllBooks}
                  className="px-2 py-1 rounded-lg bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] text-[10px] font-extrabold cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                >
                  {isUrFamily ? 'تمام +' : 'View All +'}
                </button>
              )}
            </div>
          </div>

          {/* Open Auto-Sliding Book Cover Stage (Pure White Stage matching Announcements) */}
          <div
            className="relative w-full h-[320px] sm:h-[400px] bg-white flex items-center justify-center overflow-hidden select-none"
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const endX = e.changedTouches[0].clientX;
              if (touchStartXRef.current - endX > 45) handleNext();
              if (endX - touchStartXRef.current > 45) handlePrev();
            }}
          >
            {exitingSlide && (
              <React.Fragment key={`dash-book-exit-${exitingSlide.book.id}-${exitingSlide.seq}`}>
                {renderCoverContent(
                  exitingSlide.book,
                  'kdf-poster-zoom-out absolute inset-0 w-full h-full p-2 sm:p-3 z-0',
                  undefined,
                  true
                )}
              </React.Fragment>
            )}
            <React.Fragment key={`dash-book-active-${currentBook.id}-${activeIndex}`}>
              {renderCoverContent(
                currentBook,
                'kdf-poster-zoom-in relative z-10 w-full h-full p-2 sm:p-3 cursor-pointer',
                () => openBook(currentBook)
              )}
            </React.Fragment>

            {isBookNew(currentBook) && (
              <span className="khanqah-new-neon-badge absolute z-20 top-2.5 start-2.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold">
                {t.newBadge}
              </span>
            )}

            <button
              type="button"
              onClick={() => setFullscreenBook(currentBook)}
              className="absolute z-20 top-2.5 end-2.5 px-2.5 py-1 rounded-xl bg-black/70 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors shadow-sm"
              title={isUrFamily ? 'فل اسکرین دیکھیں' : 'Fullscreen'}
            >
              <Maximize2 className="w-3 h-3" />
              <span>{isUrFamily ? 'فل اسکرین' : 'Fullscreen'}</span>
            </button>

            {books.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute z-20 start-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center justify-center cursor-pointer transition-colors shadow-md"
                  aria-label={pickLocalizedText(lang, 'پچھلی کتاب', 'Previous Book')}
                >
                  <ChevronRight className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute z-20 end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center justify-center cursor-pointer transition-colors shadow-md"
                  aria-label={pickLocalizedText(lang, 'اگلی کتاب', 'Next Book')}
                >
                  <ChevronLeft className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
              </>
            )}
          </div>

          {/* Dot Indicators */}
          {books.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 overflow-x-auto border-t border-[#C49A45]/25">
              {books.map((b, idx) => (
                <button
                  key={`dash-book-dot-${b.id}`}
                  type="button"
                  onClick={() => {
                    pauseAutoUntilRef.current = Date.now() + 6500;
                    transitionToSlide(() => idx);
                  }}
                  className={`h-2 shrink-0 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'w-5 bg-[#F5B942]'
                      : 'w-2 bg-gray-400/60 hover:bg-[#C49A45]/70'
                  }`}
                  aria-label={pickLocalizedText(lang, b.urduTitle, b.title)}
                />
              ))}
            </div>
          )}

          {/* Compact Action Row: Read/View · Download · All Books */}
          <div className="px-2.5 pb-2.5 pt-1.5 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => openBook(currentBook)}
              className="h-9 px-2 rounded-xl bg-gradient-to-r from-[#09150f] to-[#064326] hover:brightness-110 text-[#f0faf4] border border-[#F5B942] text-[10.5px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{ex.libraryReadBookBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadSingleBook(currentBook, onNotify, lang)}
              disabled={isDownloading}
              className="h-9 px-2 rounded-xl bg-gradient-to-r from-[#25d366] to-[#128c7e] hover:brightness-105 text-white border border-[#0e6f63] text-[10.5px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 active:scale-95 transition-all whitespace-nowrap"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Download className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isDownloading ? t.loadingLabel : t.downloadLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => (onOpenAllBooks ? onOpenAllBooks() : openBook(currentBook))}
              className="h-9 px-1.5 sm:px-2 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] border border-[#f0faf4]/60 text-[10px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap shadow-xs overflow-hidden"
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isUrFamily ? 'تمام کتب' : 'View All +'}</span>
            </button>
          </div>
        </div>

        {/* Fullscreen Lightbox directly on Dashboard */}
        {fullscreenBook && (
          <div
            className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-3 sm:p-5 animate-in fade-in duration-150"
            dir={dir}
          >
            <div className="w-full max-w-4xl flex items-center justify-between gap-2 text-white">
              <h3 className="text-xs sm:text-base font-bold text-[#F5B942] truncate">
                {pickLocalizedText(lang, fullscreenBook.urduTitle, fullscreenBook.title)}
              </h3>
              <button
                type="button"
                onClick={() => setFullscreenBook(null)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
                aria-label={t.closeBtn}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative flex-1 w-full max-w-4xl flex items-center justify-center my-2 min-h-0">
              {renderCoverContent(
                fullscreenBook,
                'kdf-poster-zoom-in max-w-full max-h-full w-full h-full rounded-xl shadow-2xl',
                () => {
                  const target = fullscreenBook;
                  setFullscreenBook(null);
                  openBook(target);
                }
              )}

              {books.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = books.findIndex((b) => b.id === fullscreenBook.id);
                      const prevIdx = ((idx >= 0 ? idx : 0) - 1 + books.length) % books.length;
                      setFullscreenBook(books[prevIdx]);
                      setActiveIndex(prevIdx);
                    }}
                    className="absolute start-1 sm:start-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45] flex items-center justify-center cursor-pointer shadow-lg"
                  >
                    <ChevronRight className={`w-5 h-5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = books.findIndex((b) => b.id === fullscreenBook.id);
                      const nextIdx = (idx >= 0 ? idx + 1 : 0) % books.length;
                      setFullscreenBook(books[nextIdx]);
                      setActiveIndex(nextIdx);
                    }}
                    className="absolute end-1 sm:end-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45] flex items-center justify-center cursor-pointer shadow-lg"
                  >
                    <ChevronLeft className={`w-5 h-5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                </>
              )}
            </div>

            <div className="w-full max-w-md grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = fullscreenBook;
                  setFullscreenBook(null);
                  openBook(target);
                }}
                className="h-10 rounded-xl bg-gradient-to-r from-[#09150f] to-[#064326] text-[#f0faf4] border border-[#F5B942] text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{ex.libraryReadBookBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSingleBook(fullscreenBook, onNotify, lang)}
                disabled={activeDownloadIds.has(fullscreenBook.id)}
                className="h-10 rounded-xl bg-gradient-to-r from-[#25d366] to-[#128c7e] text-white border border-[#0e6f63] text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
              >
                {activeDownloadIds.has(fullscreenBook.id) ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{t.downloadLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenBook(null)}
                className="h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-bold flex items-center justify-center cursor-pointer"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }
);

export const SmartDashboardHome: React.FC<Props> = ({
  isDark,
  lang = DEFAULT_LANGUAGE,
  bayanatList = BAYANAT_DATABASE,
  booksList = [],
  booksCount = 5,
  postersList = [],
  postersCount = 4,
  archiveFolders = [],
  onRefreshBlogger,
  isRefreshingBlogger = false,
  onOpenLibrary,
  onOpenLibraryFolder,
  onOpenBooks,
  onOpenBookReader,
  onOpenNews,
  onOpenIntroKhanqah,
  onOpenIntroSheikh,
  onOpenContact,
  onOpenTerms,
  onOpenPrivacy,
  onPlayAudio,
  onNotify,
  currentPlayingBayanId,
  installStats,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const [minuteNowMs, setMinuteNowMs] = useState<number>(() => Date.now());
  const [glassBannerError, setGlassBannerError] = useState(false);

  // Pull-to-Refresh (replaces top Refresh button) — ref-driven for zero-lag mobile scrolling
  const pullIndicatorRef = useRef<HTMLDivElement | null>(null);
  const pullIconRef = useRef<SVGSVGElement | null>(null);
  const pullLabelRef = useRef<HTMLSpanElement | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const pullStartXRef = useRef<number | null>(null);
  const pullDistanceRef = useRef(0);
  const isPullingRef = useRef(false);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const PULL_THRESHOLD = 62;

  // Active Prayer Section Tab: Farz | Nawafil
  const [prayerTab, setPrayerTab] = useState<'farz' | 'nawafil'>('farz');
  const [userLocation, setUserLocation] = useState<UserPrayerLocation>(() =>
    loadUserPrayerLocation()
  );
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [isBannuChartOpen, setIsBannuChartOpen] = useState(false);
  const [isHijriCalendarOpen, setIsHijriCalendarOpen] = useState(false);
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState(false);
  const [locationFailureReason, setLocationFailureReason] =
    useState<LocationFailureReason | null>(null);
  const [commentTarget, setCommentTarget] = useState<{
    targetId: string;
    targetType: CommentTargetType;
    targetTitle: string;
  } | null>(null);
  const [isAllCommentsOpen, setIsAllCommentsOpen] = useState(false);

  // Prayer Cache State (uses cached GPS timings OR exact today's Bannu Permanent Calendar)
  const [prayerData, setPrayerData] = useState<PrayerCache | null>(() => {
    const loc = loadUserPrayerLocation();
    const todayKey = new Date().toDateString();
    try {
      const savedRaw = localStorage.getItem(PRAYER_CACHE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as PrayerCache;
        if (loc.mode === 'auto') {
          return parsed.fetchedDateKey === todayKey
            ? { ...parsed, hijriDate: formatHijriDate(new Date()) }
            : computeOfflineFallbackPrayerCache();
        }
        return getBannuDayPrayerCache(new Date());
      }
    } catch {
      // Ignore parse error
    }
    return loc.mode === 'auto'
      ? computeOfflineFallbackPrayerCache()
      : getBannuDayPrayerCache();
  });

  // Khanqah Darul Falah Official Jama'at Schedule (Admin-only via GitHub khanqah-jamaat.html)
  const [khanqahOfficialSchedule, setKhanqahOfficialSchedule] = useState<
    Record<JamaatKey, JamaatScheduleItem>
  >(() => loadCachedKhanqahSchedule());
  const [isKhanqahSyncedHtml, setIsKhanqahSyncedHtml] = useState(false);
  const hasCloudScheduleRef = useRef(false);
  const [isRefreshingKhanqah, setIsRefreshingKhanqah] = useState(false);

  // Live Notification Form State
  const [showNotifyForm, setShowNotifyForm] = useState(false);
  const [notifyEmailInput, setNotifyEmailInput] = useState('');
  const [savedNotifyEmail, setSavedNotifyEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(NOTIFY_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });

  // Download tracking
  const [activeDownloadIds, setActiveDownloadIds] = useState<Set<string>>(new Set());

  // Hidden Automatic Auto-Silent Beep + Active Silent Mode Status Banner
  const [autoSilentTick, setAutoSilentTick] = useState(0);
  const [activeSilentBanner, setActiveSilentBanner] = useState<{
    windowId: string;
    labelUrdu: string;
    end12: string;
    silentMode: PrayerSilentMode;
  } | null>(null);
  const [dismissedSilentWindowId, setDismissedSilentWindowId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeToDownloads((ids) => setActiveDownloadIds(ids));
    return unsub;
  }, []);

  useEffect(() => {
    const cleanupUnlock = initPrayerBeepAudioUnlock();
    const bumpAutoSilent = () => setAutoSilentTick((v) => v + 1);
    window.addEventListener('kdf-autosilent-updated', bumpAutoSilent);
    window.addEventListener('kdf-native-resume', bumpAutoSilent);
    window.addEventListener('kdf-prayers-updated', bumpAutoSilent);
    window.addEventListener('focus', bumpAutoSilent);
    return () => {
      cleanupUnlock();
      window.removeEventListener('kdf-autosilent-updated', bumpAutoSilent);
      window.removeEventListener('kdf-native-resume', bumpAutoSilent);
      window.removeEventListener('kdf-prayers-updated', bumpAutoSilent);
      window.removeEventListener('focus', bumpAutoSilent);
    };
  }, []);

  // Automatically monitor Auto-Silent windows: play hidden gentle beep when a prayer window begins & display active silent banner
  useEffect(() => {
    const parseHHMM = (val: string): number | null => {
      if (!val || !val.includes(':')) return null;
      const [hStr, mStr] = val.split(':');
      const h = parseInt(hStr, 10);
      const m = parseInt(mStr, 10);
      if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
      return h * 60 + m;
    };

    const findActiveSlot = (slots: AutoSilentSlot[], now: Date) => {
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const dayOfWeek = now.getDay(); // 5 = Friday
      let best: { slot: AutoSilentSlot; endScore: number; windowId: string } | null = null;
      const todayKey = now.toDateString();

      for (const slot of slots) {
        if (!slot.enabled) continue;
        const startMins = parseHHMM(slot.start);
        const endMins = parseHHMM(slot.end);
        if (startMins === null || endMins === null || startMins === endMins) continue;
        const isFridayOnly = slot.key === 'Jummah';

        let inWindow = false;
        let endScore = endMins;
        let windowDateKey = todayKey;

        if (endMins > startMins) {
          if (!isFridayOnly || dayOfWeek === 5) {
            inWindow = nowMins >= startMins && nowMins < endMins;
          }
        } else {
          // Midnight-spanning window (started today vs started yesterday)
          const yesterday = new Date(now.getTime() - 86400000);
          if (nowMins >= startMins && (!isFridayOnly || dayOfWeek === 5)) {
            inWindow = true;
            endScore = endMins + 1440;
          } else if (nowMins < endMins && (!isFridayOnly || yesterday.getDay() === 5)) {
            inWindow = true;
            windowDateKey = yesterday.toDateString();
          }
        }

        if (inWindow && (!best || endScore > best.endScore)) {
          best = {
            slot,
            endScore,
            windowId: `${windowDateKey}_${slot.key}_${slot.start}_${slot.end}`,
          };
        }
      }
      return best;
    };

    const checkAutoSilentWindow = () => {
      const cfg = loadAutoSilentConfig(khanqahOfficialSchedule, prayerData);
      if (!cfg.masterEnabled) {
        setActiveSilentBanner(null);
        return;
      }

      const now = new Date();
      const active = findActiveSlot(cfg.slots, now);
      if (!active) {
        setActiveSilentBanner(null);
        return;
      }

      const end12 = formatTo12Hour(active.slot.end);
      setActiveSilentBanner({
        windowId: active.windowId,
        labelUrdu: active.slot.labelUrdu,
        end12,
        silentMode: cfg.silentMode,
      });

      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const nowHHMM = `${hh}:${mm}`;
      const beepSessionKey = `kdf_autosilent_beeped_${active.windowId}`;
      let alreadyBeeped = false;
      try {
        alreadyBeeped = sessionStorage.getItem(beepSessionKey) === '1';
      } catch {}

      if (!alreadyBeeped && active.slot.start === nowHHMM) {
        try {
          sessionStorage.setItem(beepSessionKey, '1');
        } catch {}
        // Avoid duplicate vibration if native PrayerSilentService already entered Vibrate mode
        const nativeAlreadySilenced = getNativeAutoSilentStatus().currentlySilent;
        if (!nativeAlreadySilenced) {
          try {
            navigator.vibrate?.([150, 80, 150]);
          } catch {}
        }
      }
    };

    checkAutoSilentWindow();
    const interval = window.setInterval(checkAutoSilentWindow, 15000);
    return () => window.clearInterval(interval);
  }, [khanqahOfficialSchedule, prayerData, autoSilentTick]);

  const syncKhanqahScheduleFromHtml = async (notify = false) => {
    setIsRefreshingKhanqah(true);
    try {
      // Only fall back to static HTML when Firestore hasn't delivered an admin schedule yet
      if (hasCloudScheduleRef.current) {
        if (notify) onNotify(t.khanqahScheduleRefreshed);
        return;
      }
      const parsed = await fetchKhanqahScheduleFromGitHubHtml();
      if (parsed && !hasCloudScheduleRef.current) {
        setKhanqahOfficialSchedule(parsed);
        setIsKhanqahSyncedHtml(true);
        if (notify) {
          onNotify(t.khanqahScheduleRefreshed);
        }
      } else if (notify) {
        onNotify(t.khanqahScheduleCached);
      }
    } finally {
      setIsRefreshingKhanqah(false);
    }
  };

  // Subscribe live to Admin Panel Firestore Khanqah Jama'at schedule (with HTML fallback if unset)
  useEffect(() => {
    const unsub = subscribeKhanqahSchedule((schedule, isFromCloud) => {
      if (isFromCloud) {
        hasCloudScheduleRef.current = true;
        setKhanqahOfficialSchedule(schedule);
        setIsKhanqahSyncedHtml(true);
      } else if (!hasCloudScheduleRef.current) {
        setKhanqahOfficialSchedule(schedule);
        void syncKhanqahScheduleFromHtml(false);
      }
    });

    const onRefreshTrigger = () => {
      if (!hasCloudScheduleRef.current) void syncKhanqahScheduleFromHtml(false);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !hasCloudScheduleRef.current) {
        void syncKhanqahScheduleFromHtml(false);
      }
    };
    window.addEventListener('online', onRefreshTrigger);
    window.addEventListener('kdf-network-online', onRefreshTrigger);
    window.addEventListener('kdf-native-resume', onRefreshTrigger);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      try {
        unsub();
      } catch {}
      window.removeEventListener('online', onRefreshTrigger);
      window.removeEventListener('kdf-network-online', onRefreshTrigger);
      window.removeEventListener('kdf-native-resume', onRefreshTrigger);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Refresh prayer highlights & 7-day NEW window only once per minute (avoids re-rendering full dashboard every second)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMinuteNowMs(Date.now());
    }, 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const persistPrayerCache = (nextCache: PrayerCache) => {
    setPrayerData(nextCache);
    try {
      localStorage.setItem(PRAYER_CACHE_KEY, JSON.stringify(nextCache));
    } catch {}
    window.dispatchEvent(new CustomEvent('kdf-prayers-updated'));
  };

  // Sync exact Official Permanent Bannu Schedule with Pakistan Ruet-e-Hilal Hijri Date
  const syncBannuSchedule = async () => {
    const baseBannu = getBannuDayPrayerCache(new Date());
    persistPrayerCache(baseBannu);
  };

  // Refresh coordinate-based prayer timings for a given lat/lng
  const refreshCoordsPrayerTimes = async (
    lat: number,
    lng: number,
    knownCityName?: string
  ) => {
    const { cache, cityName } = await fetchPrayerCacheForCoords(lat, lng, knownCityName);
    const updatedLoc: UserPrayerLocation = {
      mode: 'auto',
      lat,
      lng,
      cityName,
      updatedAt: Date.now(),
    };
    saveUserPrayerLocation(updatedLoc);
    setUserLocation(updatedLoc);
    persistPrayerCache(cache);
    return cityName;
  };

  // Request live GPS / device location & automatically configure prayer timings worldwide
  const handleDetectGpsLocation = async (notifyUser = true) => {
    if (isLocatingGps) return;
    setIsLocatingGps(true);
    try {
      const { lat, lng } = await requestCurrentCoordinates();
      const cityName = await refreshCoordsPrayerTimes(lat, lng);
      setLocationFailureReason(null);
      setIsLocationPickerOpen(false);
      if (notifyUser) {
        onNotify(pickLocalizedText(lang, `📍 لوکیشن سیٹ ہو گئی: ${cityName}`, `📍 Location set: ${cityName}`));
      }
    } catch (err) {
      if (notifyUser) {
        const reason: LocationFailureReason =
          err instanceof LocationRequestError
            ? err.reason
            : err &&
              typeof err === 'object' &&
              'code' in err &&
              (err as { code?: number }).code === 1
            ? 'PERMISSION_DENIED'
            : 'PERMISSION_DENIED';
        setLocationFailureReason(reason);
        setIsLocationPickerOpen(true);
      }
    } finally {
      setIsLocatingGps(false);
    }
  };

  const handleUseBannuOnHome = () => {
    const nextLoc: UserPrayerLocation = {
      mode: 'bannu',
      cityName: pickLocalizedText(lang, 'بنوں و مضافات', 'Bannu & Surroundings'),
      updatedAt: Date.now(),
    };
    saveUserPrayerLocation(nextLoc);
    setUserLocation(nextLoc);
    syncBannuSchedule();
    onNotify(
      pickLocalizedText(
        lang,
        'بنوں و مضافات کا دائمی نقشہ ہوم اسکرین پر فعال ہو گیا',
        'Permanent Bannu & Surroundings timetable activated on Home screen'
      )
    );
  };

  useEffect(() => {
    const loc = loadUserPrayerLocation();
    if (loc.mode === 'auto' && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
      refreshCoordsPrayerTimes(loc.lat, loc.lng, loc.cityName);
      // Silently refresh GPS coordinates if permission is already granted
      const checkAndRefreshPermittedGps = async () => {
        try {
          const bridge = getAndroidBridge();
          if (bridge && typeof bridge.hasLocationPermission === 'function') {
            if (bridge.hasLocationPermission()) {
              handleDetectGpsLocation(false);
            }
            return;
          }
          if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
            const perm = await navigator.permissions.query({
              name: 'geolocation' as PermissionName,
            });
            if (perm.state === 'granted') {
              handleDetectGpsLocation(false);
            }
          }
        } catch {
          // Ignore permissions query quirks
        }
      };
      checkAndRefreshPermittedGps();
    } else {
      syncBannuSchedule();
    }
  }, []);

  // Derived Prayer Lists
  const nawafilList = useMemo(() => computeNawafilTimings(prayerData), [prayerData]);

  const khanqahCards = useMemo(() => {
    const order: JamaatKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Jummah'];
    return order.map((key) => {
      const item = khanqahOfficialSchedule[key];
      const time24 = resolveJamaatTime24(key, item, prayerData);
      return {
        ...item,
        resolved24: time24,
        resolved12: formatTo12Hour(time24),
      };
    });
  }, [khanqahOfficialSchedule, prayerData]);

  const currentMinuteBucket = Math.floor(minuteNowMs / 60000);

  const nextPrayerKey = useMemo(
    () => (prayerData ? getNextFarzKey(prayerData.prayers, new Date(currentMinuteBucket * 60000)) : null),
    [prayerData, currentMinuteBucket]
  );

  // Only show newly uploaded bayanat, books & posters within the last 7 days (disappear automatically after 7 days)
  const latestUploadedItems = useMemo(() => {
    const refNowMs = currentMinuteBucket * 60000;
    type LatestEntry =
      | { kind: 'bayan'; item: BayanItem; ts: number }
      | { kind: 'book'; item: BookItem; ts: number }
      | { kind: 'poster'; item: NewsPosterItem; ts: number };

    const entries: LatestEntry[] = [];
    for (const b of bayanatList) {
      if ((b.urduTitle || b.title).trim().length > 0 && isBayanNew(b, refNowMs)) {
        entries.push({ kind: 'bayan', item: b, ts: getBayanTimestampMs(b) });
      }
    }
    for (const book of booksList) {
      if ((book.urduTitle || book.title).trim().length > 0 && isBookNew(book, refNowMs)) {
        entries.push({
          kind: 'book',
          item: book,
          ts: getTimestampMsFromMtime(book.mtime),
        });
      }
    }
    for (const poster of postersList) {
      if (poster.title.trim().length > 0 && isPosterNew(poster, refNowMs)) {
        entries.push({
          kind: 'poster',
          item: poster,
          ts: getTimestampMsFromMtime(poster.mtime),
        });
      }
    }
    entries.sort((a, b) => b.ts - a.ts);
    return entries.slice(0, 12);
  }, [bayanatList, booksList, postersList, currentMinuteBucket]);

  const handleSaveNotify = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = notifyEmailInput.trim();
    if (!trimmed.includes('@') || !trimmed.includes('.')) {
      onNotify(t.invalidEmailToast);
      return;
    }
    try {
      localStorage.setItem(NOTIFY_EMAIL_KEY, trimmed);
    } catch {}
    setSavedNotifyEmail(trimmed);
    setShowNotifyForm(false);
    setNotifyEmailInput('');
    onNotify(t.savedEmailToast);
  };

  const handleClearNotify = () => {
    try {
      localStorage.removeItem(NOTIFY_EMAIL_KEY);
    } catch {}
    setSavedNotifyEmail('');
    onNotify(t.clearedEmailToast);
  };

  // Native App-Only Utility Cards (Automatic Books Library + News/Ishteharat; all audio folders are already listed below)
  const coreFolders = useMemo(
    () => [
      ...(onOpenBooks
        ? [
            {
              id: 'books-library',
              label: ex.dashboardLatestBooksTitle,
              subLabel: `${booksCount} ${pickLocalizedText(lang, 'کتب · پڑھیں و ڈاؤنلوڈ', 'Books · Read & Download')}`,
              renderIcon: () => <ColorfulBooksLibraryIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
              onClick: onOpenBooks,
            },
          ]
        : []),
      ...(onOpenNews
        ? [
            {
              id: 'news-updates',
              label: ex.dashboardLatestNewsTitle,
              subLabel: `${postersCount} ${pickLocalizedText(lang, 'اشتہارات · تازہ پوسٹرز', 'Posters · Latest Updates')}`,
              renderIcon: () => <ColorfulIshteharatIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
              onClick: onOpenNews,
            },
          ]
        : []),
    ],
    [
      booksCount,
      postersCount,
      onOpenBooks,
      onOpenNews,
      lang,
      ex.dashboardLatestBooksTitle,
      ex.dashboardLatestNewsTitle,
    ]
  );

  const audioArchiveFolders = useMemo(
    () => archiveFolders.filter((f) => f.mediatype === 'audio'),
    [archiveFolders]
  );

  const triggerPullRefresh = () => {
    if (isPullRefreshing) return;
    setIsPullRefreshing(true);
    pullDistanceRef.current = 44;
    if (pullIndicatorRef.current) {
      pullIndicatorRef.current.style.height = '44px';
      pullIndicatorRef.current.style.opacity = '1';
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(18);
      } catch {
        // Ignore unsupported haptic API
      }
    }
    try {
      onRefreshBlogger?.();
      void syncKhanqahScheduleFromHtml(true);
    } finally {
      window.setTimeout(() => {
        setIsPullRefreshing(false);
        pullDistanceRef.current = 0;
        if (pullIndicatorRef.current) {
          pullIndicatorRef.current.style.height = '0px';
          pullIndicatorRef.current.style.opacity = '0';
        }
      }, 900);
    }
  };

  const applyPullIndicatorDom = (distance: number) => {
    const ind = pullIndicatorRef.current;
    if (ind) {
      ind.style.height = distance > 4 ? `${Math.max(40, distance)}px` : '0px';
      ind.style.opacity = distance > 4 ? String(Math.min(1, Math.max(0.25, distance / PULL_THRESHOLD))) : '0';
    }
    const ico = pullIconRef.current;
    if (ico && !isPullRefreshing) {
      ico.style.transform = `rotate(${Math.min(360, distance * 5)}deg)`;
    }
    const lbl = pullLabelRef.current;
    if (lbl && !isPullRefreshing) {
      lbl.textContent =
        distance >= PULL_THRESHOLD
          ? isUrFamily
            ? 'چھوڑیں — تازہ کریں'
            : 'Release to refresh'
          : isUrFamily
            ? 'نیچے کھینچ کر تازہ کریں'
            : 'Pull down to refresh';
    }
  };

  const getWindowScrollTop = () => {
    if (typeof window === 'undefined') return 0;
    return Math.max(
      window.scrollY || 0,
      document.documentElement?.scrollTop || 0,
      document.body?.scrollTop || 0
    );
  };

  const handleTouchStartPull = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isPullRefreshing || e.touches.length !== 1) return;
    if (getWindowScrollTop() > 2) {
      pullStartYRef.current = null;
      pullStartXRef.current = null;
      return;
    }
    pullStartYRef.current = e.touches[0].clientY;
    pullStartXRef.current = e.touches[0].clientX;
    isPullingRef.current = false;
  };

  const handleTouchMovePull = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null || isPullRefreshing || e.touches.length !== 1) return;
    if (getWindowScrollTop() > 2) {
      pullStartYRef.current = null;
      pullStartXRef.current = null;
      if (pullDistanceRef.current !== 0) {
        pullDistanceRef.current = 0;
        applyPullIndicatorDom(0);
      }
      return;
    }
    const deltaY = e.touches[0].clientY - pullStartYRef.current;
    const deltaX = Math.abs(e.touches[0].clientX - (pullStartXRef.current ?? e.touches[0].clientX));
    // Never hijack upward scrolling or horizontal carousel swipes
    if (deltaY <= 12 || deltaX > deltaY) {
      if (pullDistanceRef.current !== 0) {
        pullDistanceRef.current = 0;
        applyPullIndicatorDom(0);
      }
      return;
    }
    isPullingRef.current = true;
    const damped = Math.min(82, (deltaY - 12) * 0.45);
    pullDistanceRef.current = damped;
    applyPullIndicatorDom(damped);
  };

  const handleTouchEndPull = () => {
    if (pullStartYRef.current === null) return;
    const shouldRefresh = isPullingRef.current && pullDistanceRef.current >= PULL_THRESHOLD;
    pullStartYRef.current = null;
    pullStartXRef.current = null;
    isPullingRef.current = false;
    if (shouldRefresh) {
      triggerPullRefresh();
    } else if (pullDistanceRef.current !== 0) {
      pullDistanceRef.current = 0;
      applyPullIndicatorDom(0);
    }
  };

  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';
  const activeSpin = isPullRefreshing || isRefreshingBlogger;

  return (
    <div
      onTouchStart={handleTouchStartPull}
      onTouchMove={handleTouchMovePull}
      onTouchEnd={handleTouchEndPull}
      onTouchCancel={handleTouchEndPull}
      className="kdf-app-canvas flex-1 w-full transition-colors duration-200"
      dir={dir}
    >
      {/* Hidden Pull-Down Refresh Indicator (reveals only when pulling down from top) */}
      <div
        ref={pullIndicatorRef}
        aria-hidden={!isPullRefreshing}
        className="w-full flex items-center justify-center overflow-hidden transition-[height,opacity] duration-150"
        style={{
          height: isPullRefreshing ? '44px' : '0px',
          opacity: isPullRefreshing ? 1 : 0,
        }}
      >
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold shadow-xs ${
            isDark
              ? 'bg-[#0c2317] border-[#F5B942]/65 text-[#F5B942]'
              : 'bg-white border-[#064326]/20 text-[#064326]'
          }`}
        >
          <RotateCw
            ref={pullIconRef}
            className={`w-3.5 h-3.5 text-[#C49A45] ${activeSpin ? 'animate-spin' : ''}`}
          />
          <span ref={pullLabelRef}>
            {activeSpin
              ? isUrFamily
                ? 'تازہ ہو رہا ہے...'
                : 'Refreshing...'
              : isUrFamily
                ? 'نیچے کھینچ کر تازہ کریں'
                : 'Pull down to refresh'}
          </span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3 sm:px-5 py-3 pb-20 sm:pb-24 space-y-3">
        {/* 1. Top Sheikh Title Calligraphy Logo (Zero Green Backdrop — Tight Multi-Color Animated Rotating Glow Border) */}
        <section className="flex justify-center">
          <div className="kdf-sheikh-ambient-aura relative w-full max-w-xl rounded-2xl p-[3.5px] overflow-hidden">
            <span aria-hidden="true" className="kdf-sheikh-glow-spinner" />
            <div className="relative z-[1] rounded-[13px] overflow-hidden bg-transparent">
              {!glassBannerError ? (
                <img
                  src={SHEIKH_GLASS_BANNER_URL}
                  alt={t.sheikhFullTitle}
                  decoding="async"
                  onError={() => setGlassBannerError(true)}
                  className="w-full h-auto block"
                />
              ) : (
                <div className="py-5 px-4 text-center text-[#064326] dark:text-[#f0faf4] bg-white/85 dark:bg-[#09150f]/85">
                  <p className="text-lg sm:text-xl font-bold text-[#064326] dark:text-[#F5B942]">
                    {t.appName} ({t.appSubtitle})
                  </p>
                  <p className="text-xs sm:text-sm mt-1">
                    {t.sheikhFullTitle}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 1B. Quick-Access Royal Buttons directly below Top Logo: تعارفِ خانقاہ & تعارفِ شیخ */}
        <section
          aria-label={`${t.footerFolderKhanqah} / ${t.footerFolderSheikh}`}
          className="grid grid-cols-2 gap-2.5"
        >
          <button
            type="button"
            onClick={onOpenIntroKhanqah}
            className={`group relative overflow-hidden rounded-2xl border-2 border-[#C49A45]/85 px-2.5 py-2 flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer ${
              isDark
                ? 'bg-gradient-to-br from-[#0c2317] via-[#064326] to-[#09150f] text-white hover:border-[#F5B942]'
                : 'bg-gradient-to-br from-[#064326] via-[#095c34] to-[#03150c] text-white hover:border-[#F5B942]'
            }`}
          >
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F5B942]/70 to-transparent" />
            <div className="shrink-0 group-hover:scale-105 transition-transform">
              <ColorfulKhanqahIcon className="w-11 h-11 sm:w-12 sm:h-12" />
            </div>
            <div className="min-w-0 text-start">
              <div className="text-[11.5px] sm:text-xs font-extrabold leading-tight truncate text-[#f0faf4]">
                {t.footerFolderKhanqah}
              </div>
              <div className="text-[9.5px] text-[#F5B942] font-medium truncate mt-0.5">
                {t.footerFolderKhanqahSub}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenIntroSheikh}
            className={`group relative overflow-hidden rounded-2xl border-2 border-[#C49A45]/85 px-2.5 py-2 flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer ${
              isDark
                ? 'bg-gradient-to-br from-[#0c2317] via-[#064326] to-[#09150f] text-white hover:border-[#F5B942]'
                : 'bg-gradient-to-br from-[#064326] via-[#095c34] to-[#03150c] text-white hover:border-[#F5B942]'
            }`}
          >
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F5B942]/70 to-transparent" />
            <div className="shrink-0 group-hover:scale-105 transition-transform">
              <ColorfulSheikhBookIcon className="w-11 h-11 sm:w-12 sm:h-12" />
            </div>
            <div className="min-w-0 text-start">
              <div className="text-[11.5px] sm:text-xs font-extrabold leading-tight truncate text-[#f0faf4]">
                {t.footerFolderSheikh}
              </div>
              <div className="text-[9.5px] text-[#F5B942] font-medium truncate mt-0.5">
                {t.footerFolderSheikhSub}
              </div>
            </div>
          </button>
        </section>

        {/* 2. Compact Single-Line Sign-In / Registration Strip (Name + Mobile + Device ID) */}
        <CompactSignInBar isDark={isDark} onNotify={onNotify} lang={lang} />

        {/* 2B. Shab-e-Islahi Interactive WhatsApp-Style Poll */}
        <ShabIslahiPollCard isDark={isDark} onNotify={onNotify} />

        {/* 3. Standalone Smart Clock & Prayer Timings Display Box */}
        <section className="islamic-panel-pattern border-2 border-[#F5B942] rounded-3xl p-4 sm:p-5 text-white shadow-xl space-y-3.5">
          {/* Elevated Royal Clock Box: Isolated 1-second Clock, Hijri Date, Weekday & Location */}
          <LiveClockCrystalBox
            hijriDate={prayerData?.hijriDate}
            hijriLoading={t.hijriLoading}
            locationLabel={
              userLocation.mode === 'auto'
                ? prayerData?.locationLabel || userLocation.cityName || ex.locationAutoGpsBtn
                : pickLocalizedText(lang, 'بنوں و مضافات', 'Bannu & Surroundings')
            }
            lang={lang}
            onLocationClick={() => {
              setLocationFailureReason(null);
              setIsLocationPickerOpen(true);
            }}
            onHijriClick={() => setIsHijriCalendarOpen(true)}
          />

          {/* Interactive Location Auto-Detect, 12-Month Gregorian Chart & 12-Month Islamic Hijri Schedule */}
          <div className="space-y-2 pt-0.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDetectGpsLocation(true)}
                disabled={isLocatingGps}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-65 ${
                  userLocation.mode === 'auto'
                    ? 'bg-[#F5B942]/18 border-[#F5B942] text-[#F5B942] shadow-[0_0_12px_rgba(245,185,66,0.25)]'
                    : 'bg-white/[0.08] hover:bg-white/[0.15] border-[#C49A45]/60 text-[#f0faf4]'
                }`}
              >
                {isLocatingGps ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[#F5B942]" />
                ) : (
                  <LocateFixed className="w-4 h-4 shrink-0 text-[#F5B942]" />
                )}
                <span className="truncate">
                  {isLocatingGps
                    ? t.loadingLabel
                    : userLocation.mode === 'auto'
                    ? ex.dashboardLocationChange
                    : ex.locationAutoGpsBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsBannuChartOpen(true)}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                  userLocation.mode === 'bannu'
                    ? 'bg-gradient-to-r from-[#C49A45]/35 via-[#F5B942]/30 to-[#C49A45]/35 border-[#F5B942] text-[#f0faf4] shadow-[0_0_14px_rgba(245,185,66,0.28)]'
                    : 'bg-white/[0.08] hover:bg-white/[0.15] border-[#C49A45]/60 text-[#f0faf4]'
                }`}
              >
                <CalendarDays className="w-4 h-4 shrink-0 text-[#F5B942]" />
                <span className="truncate">{ex.dashboardPermanentChartBtn}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsHijriCalendarOpen(true)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#F5B942]/65 bg-[#071529]/55 hover:bg-[#0e2a4d]/75 text-[#F5B942] text-[11.5px] sm:text-xs font-extrabold flex items-center justify-center gap-2 transition-all active:scale-[0.99] shadow-xs cursor-pointer"
            >
              <Moon className="w-4 h-4 text-[#F5B942] shrink-0" />
              <span className="truncate">
                {pickLocalizedText(
                  lang,
                  `12 اسلامی (قمری) مہینوں کا شیڈول (${getHijriPartsForDate(new Date()).year}ھ)`,
                  `12-Month Islamic (Hijri) Calendar (${getHijriPartsForDate(new Date()).year} AH)`
                )}
              </span>
            </button>
          </div>

          {activeSilentBanner && dismissedSilentWindowId !== activeSilentBanner.windowId && (
            <div className="rounded-2xl border-2 border-[#F5B942] bg-gradient-to-r from-[#C49A45]/25 via-[#F4A944]/20 to-[#C49A45]/25 px-3 py-2.5 flex items-center justify-between gap-2 shadow-[0_0_16px_rgba(245,185,66,0.3)] animate-pulse">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#F5B942] text-[#09150f] flex items-center justify-center shrink-0 shadow-xs">
                  <Vibrate className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#f0faf4] leading-snug">
                    {`📳 ${pickLocalizedText(
                      lang,
                      `${activeSilentBanner.labelUrdu} — اب موبائل وائبریشن موڈ پر ہے`,
                      `${activeSilentBanner.labelUrdu} — Device Vibrate Mode Active`
                    )}`}
                  </div>
                  <div className="text-[10.5px] text-[#f0faf4]/90 font-bold mt-0.5">
                    {pickLocalizedText(lang, 'اختتام: ', 'Restores at ')}
                    <span dir="ltr" className="tabular-nums text-[#F5B942]">{activeSilentBanner.end12}</span>{' '}
                    ✓
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissedSilentWindowId(activeSilentBanner.windowId)}
                aria-label={t.closeBtn}
                className="w-6 h-6 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 2 Tab Buttons Right Above Prayer Cards */}
          <div className="pt-2.5 border-t border-[#C49A45]/30 space-y-3">
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                onClick={() => setPrayerTab('farz')}
                className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  prayerTab === 'farz'
                    ? 'bg-[#F5B942] text-[#09150f] border-[#F5B942] shadow-md'
                    : 'bg-white/[0.06] text-[#f0faf4] border-[#C49A45]/40 hover:bg-white/10'
                }`}
              >
                {t.tabFarz}
              </button>
              <button
                onClick={() => setPrayerTab('nawafil')}
                className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  prayerTab === 'nawafil'
                    ? 'bg-[#F5B942] text-[#09150f] border-[#F5B942] shadow-md'
                    : 'bg-white/[0.06] text-[#f0faf4] border-[#C49A45]/40 hover:bg-white/10'
                }`}
              >
                {t.tabNawafil}
              </button>
            </div>

            {/* TAB 1: Farz Prayers */}
            {prayerTab === 'farz' && (
              prayerData ? (
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {prayerData.prayers.map((p) => {
                    const isNext = nextPrayerKey === p.key;
                    return (
                      <div
                        key={p.key}
                        className={`rounded-xl py-2.5 px-1 text-center border transition-colors ${
                          isNext
                            ? 'bg-[#F5B942]/20 border-[#F5B942] text-white'
                            : 'bg-[#064326]/55 border-[#C49A45]/30 text-[#f0faf4]'
                        }`}
                      >
                        <div className="text-[11px] sm:text-xs font-bold text-[#F5B942]">
                          {getFarzLabel(lang, p.key)}
                          {isNext && (
                            <span className="block text-[9px] text-[#F4A944] mt-0.5">
                              {t.nextPrayer}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] sm:text-xs font-bold tabular-nums mt-1 font-dm" dir="ltr">
                          {p.start12}
                        </div>
                        <div
                          className="text-[9px] sm:text-[10px] text-[#f0faf4]/70 tabular-nums mt-0.5 font-dm"
                          dir="ltr"
                        >
                          {t.untilPrefix} {p.end12}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-xs text-[#f0faf4]/70 py-3">
                  {t.farzLoading}
                </div>
              )
            )}

            {/* TAB 2: Nawafil & Sunnah */}
            {prayerTab === 'nawafil' && (
              nawafilList.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                    {nawafilList.map((item) => (
                      <div
                        key={item.key}
                        className={`rounded-xl py-2.5 px-1 text-center border transition-colors ${
                          item.isProhibited
                            ? 'bg-rose-500/15 border-rose-400/50 text-rose-100'
                            : 'bg-[#064326]/55 border-[#C49A45]/35 text-[#f0faf4]'
                        }`}
                      >
                        <div
                          className={`text-[11px] sm:text-xs font-bold ${
                            item.isProhibited ? 'text-rose-300' : 'text-[#F5B942]'
                          }`}
                        >
                          {getNawafilLabel(lang, item.key)}
                        </div>
                        <div className="text-[11px] sm:text-xs font-bold tabular-nums mt-1 font-dm" dir="ltr">
                          {item.start12}
                        </div>
                        <div
                          className="text-[9px] sm:text-[10px] text-[#f0faf4]/75 tabular-nums mt-0.5 font-dm"
                          dir="ltr"
                        >
                          {t.untilPrefix} {item.end12}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-center text-[#f0faf4]/75">
                    {t.sunriseLabel}{' '}
                    <span className="tabular-nums text-[#F5B942] font-dm" dir="ltr">
                      {formatTo12Hour(prayerData?.sunrise24 || '06:00')}
                    </span>
                    <span aria-hidden="true"> · </span>
                    {t.zawalNote}
                  </p>
                </div>
              ) : (
                <div className="text-center text-xs text-[#f0faf4]/70 py-3">
                  {t.nawafilLoading}
                </div>
              )
            )}

            {/* Official Khanqah Darul Falah Jama'at Schedule — Single Row */}
            <div className="pt-2.5 border-t border-[#C49A45]/30 space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Landmark className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                  <span className="text-[11px] sm:text-xs font-bold text-[#F5B942] truncate">
                    {t.khanqahScheduleTitle}
                  </span>
                  {isKhanqahSyncedHtml && (
                    <span className="px-1.5 py-0.5 rounded bg-[#F5B942]/18 border border-[#F5B942]/50 text-[#F5B942] text-[9px] font-bold shrink-0">
                      {t.officialBadge}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => syncKhanqahScheduleFromHtml(true)}
                  disabled={isRefreshingKhanqah}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-[#C49A45]/45 text-[10px] text-[#f0faf4] cursor-pointer disabled:opacity-50 shrink-0"
                  title={t.refreshBtn}
                >
                  <RotateCw className={`w-3 h-3 text-[#F5B942] ${isRefreshingKhanqah ? 'animate-spin' : ''}`} />
                  <span>{t.refreshBtn}</span>
                </button>
              </div>

              {/* Single-line 6-card horizontal strip */}
              <div className="grid grid-cols-6 gap-0.5 sm:gap-1.5">
                {khanqahCards.map((item) => (
                  <div
                    key={`khanqah-row-${item.key}`}
                    className="rounded-lg py-1.5 px-0.5 sm:px-1 text-center border bg-[#09150f]/90 border-[#C49A45]/45 text-[#f0faf4] overflow-hidden"
                  >
                    <div className="text-[9.5px] sm:text-xs font-bold text-[#F5B942] whitespace-nowrap">
                      {getJamaatLabel(lang, item.key)}
                    </div>
                    <div
                      className="text-[8px] sm:text-xs font-bold text-[#f0faf4] tabular-nums mt-0.5 whitespace-nowrap tracking-tighter sm:tracking-normal font-dm"
                      dir="ltr"
                    >
                      {item.resolved12}
                    </div>
                    <div className="text-[7.5px] sm:text-[9px] text-[#C49A45] whitespace-nowrap">
                      {item.mode === 'custom' || item.key === 'Jummah'
                        ? t.fixedBadge
                        : `+${item.offsetMinutes} ${t.minuteUnit}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <CommentsBox
            targetId={makeCommentTargetId('prayer_timings', 'prayer_clock_section')}
            targetType="prayer_timings"
            targetTitle={pickLocalizedText(
              lang,
              'اوقاتِ نماز، جماعت شیڈول اور گھڑی',
              'Prayer Times, Jamaat Schedule & Clock'
            )}
            isDark={true}
            variant="panel-dark"
            lang={lang}
            onNotify={onNotify}
          />
        </section>

        {/* 3A. Standalone Live Audio Broadcast Box (Mixlr) */}
        <section
          className={`rounded-3xl border-2 border-[#C49A45]/80 shadow-md overflow-hidden transition-colors ${
            isDark
              ? 'bg-gradient-to-br from-[#0c2317] via-[#09150f] to-[#113423] text-[#f0faf4]'
              : 'bg-[#f0faf4] text-[#064326]'
          }`}
        >
          <div className="p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#064326] border border-[#F5B942]/70 text-[#F5B942] flex items-center justify-center shrink-0 shadow-sm">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-[#064326] dark:text-[#F5B942]">
                    {t.mixlrTitle}
                  </h2>
                  <p className="text-[11px] opacity-80 leading-snug">
                    {t.mixlrSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNotify(t.mixlrOfflineToast)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] border border-[#F5B942]/75 text-[11px] font-bold shadow-sm transition-all active:scale-95 shrink-0 cursor-pointer min-h-[38px]"
              >
                <Headphones className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                <span>{t.mixlrBtn}</span>
              </button>
            </div>

            {/* Live Notification Email Bar */}
            <div className="border-t border-[#C49A45]/25 pt-2.5 text-center">
              {savedNotifyEmail && !showNotifyForm ? (
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#064326] dark:text-[#F5B942] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.liveNotifyActive} {savedNotifyEmail}</span>
                  <button
                    onClick={() => {
                      setNotifyEmailInput(savedNotifyEmail);
                      setShowNotifyForm(true);
                    }}
                    className="text-[#065f46] dark:text-[#F4A944] hover:underline text-[10.5px] cursor-pointer"
                  >
                    {t.changeBtn}
                  </button>
                  <span aria-hidden="true" className="opacity-40">·</span>
                  <button
                    onClick={handleClearNotify}
                    className="text-rose-600 dark:text-rose-300 hover:underline text-[10.5px] cursor-pointer"
                  >
                    {t.turnOffBtn}
                  </button>
                </div>
              ) : !showNotifyForm ? (
                <button
                  onClick={() => setShowNotifyForm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl border border-[#064326]/35 dark:border-[#C49A45]/75 text-[#064326] dark:text-[#F5B942] hover:bg-[#064326] hover:text-[#f0faf4] dark:hover:bg-[#F5B942] dark:hover:text-[#09150f] text-[11px] font-bold transition-all cursor-pointer min-h-[36px]"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{t.enableLiveNotifyBtn}</span>
                </button>
              ) : (
                <form
                  onSubmit={handleSaveNotify}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl border ${
                    isDark ? 'bg-black/30 border-[#C49A45]/35' : 'bg-white border-[#C49A45]/35'
                  }`}
                >
                  <input
                    type="email"
                    value={notifyEmailInput}
                    onChange={(e) => setNotifyEmailInput(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    required
                    dir="ltr"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white text-[#09150f] text-xs outline-none placeholder-gray-500 border border-[#C49A45]/35"
                  />
                  <div className="flex items-center gap-1.5 justify-end">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-[#064326] dark:bg-[#F5B942] hover:brightness-110 text-[#f0faf4] dark:text-[#09150f] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
                    >
                      {t.turnOnBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNotifyForm(false)}
                      className="px-3 py-1.5 rounded-lg text-[11px] opacity-75 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
                    >
                      {t.laterBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* 3B. Compact Box: Latest Uploaded Bayanat & Books (7-day window only; hides automatically after 7 days) */}
        {latestUploadedItems.length > 0 && (
        <section
          className={`rounded-3xl border-2 border-[#C49A45]/75 p-3 sm:p-4 shadow-md space-y-2.5 transition-colors ${
            isDark
              ? 'bg-[#0c2317] text-[#f0faf4]'
              : 'bg-[#f0faf4] text-[#064326]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C49A45]/25 pb-2">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-[#F5B942]/15 text-[#F5B942]' : 'bg-[#064326] text-[#F5B942]'
                }`}
              >
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-[13px] sm:text-sm font-bold text-[#064326] dark:text-[#F5B942]">
                  {pickLocalizedText(
                    lang,
                    'تازہ ترین اپلوڈ شدہ بیانات، کتب و اشتہارات',
                    t.latestBayanatTitle
                  )}
                </h2>
                <p className="text-[10px] opacity-75">
                  {pickLocalizedText(
                    lang,
                    'نئے بیانات، کتب اور اشتہارات (اپلوڈ ہونے کے 7 دن تک "نیا" نشان کے ساتھ)',
                    t.latestBayanatSub
                  )}
                </p>
              </div>
            </div>

            <button
              onClick={onOpenLibrary}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#064326] dark:text-[#F5B942] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>{t.viewAllBayanat}</span>
              <ArrowLeft className={`w-3.5 h-3.5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {latestUploadedItems.map((entry) => {
              if (entry.kind === 'poster') {
                const poster = entry.item;
                const isDownloading = activeDownloadIds.has(poster.id);
                const dateLabel = formatPosterDateUrdu(poster);
                const sizeLabel = formatBookSize(poster.size);

                return (
                  <div
                    key={`latest-poster-${poster.id}`}
                    className={`p-2.5 rounded-2xl border flex flex-col gap-1.5 transition-all ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/50 hover:border-[#F5B942]'
                        : 'bg-white border-[#C49A45]/45 hover:border-[#F5B942]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenNews?.()}
                      className={`w-full cursor-pointer space-y-1 ${
                        dir === 'ltr' ? 'text-left' : 'text-right'
                      }`}
                      title={poster.title}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="khanqah-new-neon-badge px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wide shrink-0 whitespace-nowrap leading-none">
                          {t.newBadge}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#064326] text-[#F5B942] border border-[#C49A45]/50 text-[9px] font-bold shrink-0">
                          {ex.dlPosterLabel}
                        </span>
                        <SlidingBayanTitle text={poster.title} />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] opacity-80 truncate">
                        <span className="text-[#065f46] dark:text-[#F5B942] font-semibold truncate">
                          {ex.dashboardLatestNewsTitle}
                        </span>
                        {dateLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0 font-dm">{dateLabel}</span>
                          </>
                        )}
                        {sizeLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0 font-dm" dir="ltr">
                              {sizeLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#C49A45]/20">
                      <button
                        type="button"
                        onClick={() => onOpenNews?.()}
                        className="h-8 px-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] dark:bg-[#F5B942] dark:text-[#09150f] flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                        title={pickLocalizedText(lang, 'اشتہار دیکھیں', 'View Poster')}
                      >
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>{pickLocalizedText(lang, 'دیکھیں', 'View')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadSinglePoster(poster, onNotify, lang)}
                        disabled={isDownloading}
                        className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                          isDark
                            ? 'bg-white/10 hover:bg-[#C49A45] hover:text-[#09150f] text-[#f0faf4]'
                            : 'bg-[#064326]/10 hover:bg-[#064326] text-[#064326] hover:text-white'
                        }`}
                        title={t.downloadLabel}
                      >
                        {isDownloading ? (
                          <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                        ) : (
                          <Download className="w-3 h-3 shrink-0" />
                        )}
                        <span>{isDownloading ? t.loadingLabel : t.downloadLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => sharePosterOnWhatsApp(poster)}
                        className="h-8 px-1.5 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] text-white flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                        title={t.shareLabel}
                      >
                        <Share2 className="w-3 h-3 shrink-0" />
                        <span>{t.shareLabel}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setCommentTarget({
                          targetId: makeCommentTargetId(
                            'poster',
                            poster.collectionId ? `${poster.collectionId}__${poster.filename}` : poster.id
                          ),
                          targetType: 'poster',
                          targetTitle: poster.title,
                        })
                      }
                      className={`w-full h-7 px-2 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-bold cursor-pointer transition-all active:scale-95 ${
                        isDark
                          ? 'bg-[#09150f] border-[#C49A45]/45 text-[#F5B942] hover:bg-[#F5B942]/15'
                          : 'bg-[#f0faf4] border-[#C49A45]/65 text-[#064326] hover:bg-[#F5B942]/15'
                      }`}
                    >
                      <MessageSquare className="w-3 h-3 text-[#F5B942] shrink-0" />
                      <span>{ex.commentsHeading}</span>
                    </button>
                  </div>
                );
              }

              if (entry.kind === 'book') {
                const book = entry.item;
                const isDownloading = activeDownloadIds.has(book.id);
                const dateLabel = formatBookDateUrdu(book);
                const sizeLabel = formatBookSize(book.size);
                const fullTitle = pickLocalizedText(lang, book.urduTitle, book.title);

                return (
                  <div
                    key={`latest-book-${book.id}`}
                    className={`p-2.5 rounded-2xl border flex flex-col gap-1.5 transition-all ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/50 hover:border-[#F5B942]'
                        : 'bg-white border-[#C49A45]/45 hover:border-[#F5B942]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onOpenBookReader ? onOpenBookReader(book) : onOpenBooks?.()
                      }
                      className={`w-full cursor-pointer space-y-1 ${
                        dir === 'ltr' ? 'text-left' : 'text-right'
                      }`}
                      title={fullTitle}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="khanqah-new-neon-badge px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wide shrink-0 whitespace-nowrap leading-none">
                          {t.newBadge}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#064326] text-[#F5B942] border border-[#C49A45]/50 text-[9px] font-bold shrink-0">
                          {ex.dlBookLabel}
                        </span>
                        <SlidingBayanTitle text={fullTitle} />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] opacity-80 truncate">
                        <span className="text-[#065f46] dark:text-[#F5B942] font-semibold truncate">
                          {pickLocalizedText(lang, book.collectionUrdu, book.collectionTitle)}
                        </span>
                        {dateLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0 font-dm">{dateLabel}</span>
                          </>
                        )}
                        {sizeLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0 font-dm" dir="ltr">
                              {sizeLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#C49A45]/20">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenBookReader ? onOpenBookReader(book) : onOpenBooks?.()
                        }
                        className="h-8 px-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] dark:bg-[#F5B942] dark:text-[#09150f] flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                        title={ex.libraryReadBookBtn}
                      >
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>{ex.libraryReadBookBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadSingleBook(book, onNotify, lang)}
                        disabled={isDownloading}
                        className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                          isDark
                            ? 'bg-white/10 hover:bg-[#C49A45] hover:text-[#09150f] text-[#f0faf4]'
                            : 'bg-[#064326]/10 hover:bg-[#064326] text-[#064326] hover:text-white'
                        }`}
                        title={t.downloadLabel}
                      >
                        {isDownloading ? (
                          <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                        ) : (
                          <Download className="w-3 h-3 shrink-0" />
                        )}
                        <span>{isDownloading ? t.loadingLabel : t.downloadLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => shareBookOnWhatsApp(book)}
                        className="h-8 px-1.5 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] text-white flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                        title={t.shareLabel}
                      >
                        <Share2 className="w-3 h-3 shrink-0" />
                        <span>{t.shareLabel}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setCommentTarget({
                          targetId: makeCommentTargetId(
                            'book',
                            book.collectionId ? `${book.collectionId}__${book.filename}` : book.id
                          ),
                          targetType: 'book',
                          targetTitle: fullTitle,
                        })
                      }
                      className={`w-full h-7 px-2 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-bold cursor-pointer transition-all active:scale-95 ${
                        isDark
                          ? 'bg-[#09150f] border-[#C49A45]/45 text-[#F5B942] hover:bg-[#F5B942]/15'
                          : 'bg-[#f0faf4] border-[#C49A45]/65 text-[#064326] hover:bg-[#F5B942]/15'
                      }`}
                    >
                      <MessageSquare className="w-3 h-3 text-[#F5B942] shrink-0" />
                      <span>{ex.commentsHeading}</span>
                    </button>
                  </div>
                );
              }

              const bayan = entry.item;
              const isPlaying = currentPlayingBayanId === bayan.id;
              const isDownloading = activeDownloadIds.has(bayan.id);
              const showNeonNew = isBayanNew(bayan, currentMinuteBucket * 60000);
              const dateLabel = formatBayanDateUrdu(bayan);
              const fullTitle = pickLocalizedText(lang, bayan.urduTitle, bayan.title);

              return (
                <div
                  key={`latest-bayan-${bayan.id}`}
                  className={`p-2.5 rounded-2xl border flex flex-col gap-1.5 transition-all ${
                    isPlaying
                      ? isDark
                        ? 'bg-[#064326] border-[#F5B942] shadow-md'
                        : 'bg-[#e2f2e9] border-[#064326] shadow-md'
                      : isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/40 hover:border-[#F5B942]'
                      : 'bg-white border-[#C49A45]/35 hover:border-[#F5B942]'
                  }`}
                >
                  {/* Top Row: Animated Red Neon NEW Badge + Complete Single-Line Title (auto-slides if overflow) */}
                  <button
                    onClick={() => onPlayAudio(bayan)}
                    className={`w-full cursor-pointer space-y-1 ${dir === 'ltr' ? 'text-left' : 'text-right'}`}
                    title={fullTitle}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {showNeonNew && (
                        <span className="khanqah-new-neon-badge px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wide shrink-0 whitespace-nowrap leading-none">
                          {t.newBadge}
                        </span>
                      )}
                      <SlidingBayanTitle text={fullTitle} />
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] opacity-80 truncate">
                      <span className="text-[#065f46] dark:text-[#F5B942] font-semibold truncate">
                        {pickLocalizedText(lang, bayan.collectionUrdu, bayan.collectionTitle)}
                      </span>
                      {dateLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums shrink-0 font-dm">{dateLabel}</span>
                        </>
                      )}
                      {bayan.length && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0 font-dm">
                            <Clock className="w-2.5 h-2.5" />
                            {Math.max(1, Math.floor(parseFloat(bayan.length) / 60))} {t.minuteUnit}
                          </span>
                        </>
                      )}
                    </div>
                  </button>

                  {/* Bottom Row: Play, Download & Share Buttons BELOW the title (compact single-line) */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#C49A45]/20">
                    <button
                      onClick={() => onPlayAudio(bayan)}
                      className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                        isPlaying
                          ? 'bg-[#F4A944] text-[#09150f]'
                          : 'bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] dark:bg-[#F5B942] dark:text-[#09150f]'
                      }`}
                      title={t.playLabel}
                    >
                      <Play className="w-3 h-3 fill-current shrink-0" />
                      <span>{isPlaying ? t.playingLabel : t.playLabel}</span>
                    </button>

                    <button
                      onClick={() => downloadSingleBayan(bayan, onNotify, undefined, lang)}
                      disabled={isDownloading}
                      className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                        isDark
                          ? 'bg-white/10 hover:bg-[#C49A45] hover:text-[#09150f] text-[#f0faf4]'
                          : 'bg-[#064326]/10 hover:bg-[#064326] text-[#064326] hover:text-white'
                      }`}
                      title={t.downloadLabel}
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                      ) : (
                        <Download className="w-3 h-3 shrink-0" />
                      )}
                      <span>{isDownloading ? t.loadingLabel : t.downloadLabel}</span>
                    </button>

                    <button
                      onClick={() => shareBayanOnWhatsApp(bayan)}
                      className="h-8 px-1.5 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] text-white flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                      title={t.shareLabel}
                    >
                      <Share2 className="w-3 h-3 shrink-0" />
                      <span>{t.shareLabel}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCommentTarget({
                        targetId: makeCommentTargetId(
                          'audio_item',
                          `${bayan.collectionId}__${bayan.filename}`
                        ),
                        targetType: 'audio_item',
                        targetTitle: fullTitle,
                      })
                    }
                    className={`w-full h-7 px-2 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-bold cursor-pointer transition-all active:scale-95 ${
                      isDark
                        ? 'bg-[#09150f] border-[#C49A45]/45 text-[#F5B942] hover:bg-[#F5B942]/15'
                        : 'bg-[#f0faf4] border-[#C49A45]/65 text-[#064326] hover:bg-[#F5B942]/15'
                    }`}
                  >
                    <MessageSquare className="w-3 h-3 text-[#F5B942] shrink-0" />
                    <span>{ex.commentsHeading}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* 4. Dynamic Grid Folders with Staggered Scroll-Reveal */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[15px] sm:text-lg font-extrabold text-[#064326] dark:text-[#F5B942]">
              {t.foldersHeading}
            </h2>
          </div>

          {/* 1. Latest News / Announcements Showcase above Audio Folders */}
          {coreFolders
            .filter((item) => item.id !== 'books-library')
            .map((item, idx) => (
              <ScrollRevealItem key={item.id} index={idx}>
                {item.id === 'news-updates' && postersList.length > 0 ? (
                  <InlineNewsPostersShowcase
                    posters={postersList}
                    isDark={isDark}
                    lang={lang}
                    activeDownloadIds={activeDownloadIds}
                    onNotify={onNotify}
                    onOpenAllNews={onOpenNews}
                  />
                ) : (
                  <button
                    onClick={item.onClick}
                    className={`khanqah-folder-card group w-full px-4 py-3 min-h-[82px] rounded-2xl border-2 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/45 hover:bg-[#113423] hover:border-[#F5B942] text-[#f0faf4] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.65)]'
                        : 'bg-[#f0faf4] border-[#C49A45]/45 hover:bg-white hover:border-[#F5B942] text-[#064326] shadow-xs'
                    }`}
                  >
                    <div className="khanqah-folder-icon shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                      {item.renderIcon()}
                    </div>
                    <div className="flex flex-wrap items-baseline justify-center gap-x-1.5 gap-y-0.5 leading-snug">
                      <span className="text-[14px] sm:text-[15.5px] font-extrabold text-[#064326] dark:text-[#F5B942]">
                        {item.label}
                      </span>
                      <span className="text-[10.5px] sm:text-[11.5px] opacity-80 font-medium text-[#064326] dark:text-[#f0faf4]">
                        ({item.subLabel})
                      </span>
                    </div>
                  </button>
                )}
              </ScrollRevealItem>
            ))}

          {/* 2. All Archive.org Audio Library Folders — 3 Centered Compact Boxes per Row */}
          {audioArchiveFolders.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1 pb-1 border-b border-[#064326]/10 dark:border-[#C49A45]/25">
                <div className="flex items-center gap-2 min-w-0">
                  <PcFolderIcon variant="archive" className="w-5 h-5 shrink-0" />
                  <span className="text-[13.5px] sm:text-[15px] font-extrabold text-[#064326] dark:text-[#F5B942] truncate">
                    {ex.dashboardAllFoldersTitle}
                  </span>
                  <span className="text-[11px] font-semibold text-[#064326]/65 dark:text-[#f0faf4]/65 tabular-nums font-dm">
                    · {audioArchiveFolders.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="text-[11.5px] font-bold text-[#064326] dark:text-[#F5B942] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.viewAllBayanat} {dir === 'ltr' ? '→' : '←'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                {audioArchiveFolders.map((folder, idx) => (
                  <ScrollRevealItem key={`dash-arch-${folder.id}`} index={idx}>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLibraryFolder ? onOpenLibraryFolder(folder.id) : onOpenLibrary()
                      }
                      className={`group w-full h-full rounded-xl sm:rounded-2xl border px-1.5 py-2.5 sm:px-2.5 sm:py-3 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C49A45] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] ${
                        isDark
                          ? 'bg-[#0c2317] border-[#C49A45]/35 hover:bg-[#113020] text-[#f0faf4] shadow-sm'
                          : 'bg-white border-[#064326]/15 hover:shadow-md text-[#064326]'
                      }`}
                    >
                      <div className="shrink-0 mx-auto transition-transform duration-200 group-hover:scale-105">
                        <PcFolderIcon variant="archive" className="w-9 h-9 sm:w-11 sm:h-11" />
                      </div>
                      <div className="w-full space-y-0.5 min-w-0">
                        <span className="block text-[10px] sm:text-xs font-extrabold leading-tight text-[#064326] dark:text-[#F5B942] line-clamp-2 break-words">
                          {pickLocalizedText(lang, folder.urdu, folder.title)}
                        </span>
                        <span className="block text-[9px] sm:text-[10px] opacity-70 tabular-nums font-medium font-dm truncate">
                          {folder.itemCount > 0
                            ? `${folder.itemCount} ${ex.dashboardFolderTracksCount}`
                            : ex.searchFilterFolders}
                        </span>
                      </div>
                    </button>
                  </ScrollRevealItem>
                ))}
              </div>

              <CommentsBox
                targetId={makeCommentTargetId('audio_folder', 'all_audio_folders_general')}
                targetType="audio_folder"
                targetTitle={`${t.audioLibraryTitle} (${audioArchiveFolders.length})`}
                isDark={isDark}
                lang={lang}
                onNotify={onNotify}
              />
            </div>
          )}

          {/* 3. Books Library Showcase placed BELOW all Audio Library Folders */}
          {coreFolders
            .filter((item) => item.id === 'books-library')
            .map((item, idx) => (
              <div key={item.id} className="pt-2">
                <ScrollRevealItem index={idx}>
                  {booksList.length > 0 ? (
                    <InlineBooksShowcase
                      books={booksList}
                      isDark={isDark}
                      lang={lang}
                      activeDownloadIds={activeDownloadIds}
                      onNotify={onNotify}
                      onOpenBookReader={onOpenBookReader}
                      onOpenAllBooks={onOpenBooks}
                    />
                  ) : (
                    <button
                      onClick={item.onClick}
                      className={`khanqah-folder-card group w-full px-4 py-3 min-h-[82px] rounded-2xl border-2 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] ${
                        isDark
                          ? 'bg-[#0c2317] border-[#C49A45]/45 hover:bg-[#113423] hover:border-[#F5B942] text-[#f0faf4] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.65)]'
                          : 'bg-[#f0faf4] border-[#C49A45]/45 hover:bg-white hover:border-[#F5B942] text-[#064326] shadow-xs'
                      }`}
                    >
                      <div className="khanqah-folder-icon shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                        {item.renderIcon()}
                      </div>
                      <div className="flex flex-wrap items-baseline justify-center gap-x-1.5 gap-y-0.5 leading-snug">
                        <span className="text-[14px] sm:text-[15.5px] font-extrabold text-[#064326] dark:text-[#F5B942]">
                          {item.label}
                        </span>
                        <span className="text-[10.5px] sm:text-[11.5px] opacity-80 font-medium text-[#064326] dark:text-[#f0faf4]">
                          ({item.subLabel})
                        </span>
                      </div>
                    </button>
                  )}
                </ScrollRevealItem>
              </div>
            ))}
        </section>

        {/* 5. Compact Deep-Brown & Gold Folder-Style Footer Boxes + Developer Bar */}
        <footer
          className={`rounded-3xl border-2 border-[#C49A45]/60 p-3.5 sm:p-4 space-y-3.5 ${
            isDark
              ? 'bg-[#0c2317] text-[#f0faf4]'
              : 'bg-[#f0faf4] text-[#064326] shadow-xs'
          }`}
        >
          {/* Terms, Privacy Policy & Contact Us in One Sleek Horizontal Row (Side Icon + Label) */}
          <ScrollRevealItem index={0}>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={onOpenTerms}
                title={t.footerFolderTerms}
                className="khanqah-folder-card group w-full rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#0c2317] via-[#064326] to-[#0c2317] hover:brightness-110 text-[#f0faf4] border border-[#F5B942]/70 px-1.5 sm:px-3 py-2 min-h-[50px] flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm cursor-pointer transition-all active:scale-[0.98]"
              >
                <span className="khanqah-folder-icon flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ColorfulTermsIcon className="w-5 h-5 sm:w-7 sm:h-7" />
                </span>
                <span className="min-w-0 text-start leading-tight">
                  <span className="block text-[10px] sm:text-xs font-extrabold text-[#F5B942] truncate">
                    {t.footerFolderTerms}
                  </span>
                  <span className="hidden sm:block text-[9.5px] text-[#f0faf4]/75 font-medium truncate mt-0.5">
                    {t.footerFolderTermsSub}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenPrivacy}
                title={t.footerFolderPrivacy}
                className="khanqah-folder-card group w-full rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#0c2317] via-[#064326] to-[#0c2317] hover:brightness-110 text-[#f0faf4] border border-[#F5B942]/70 px-1.5 sm:px-3 py-2 min-h-[50px] flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm cursor-pointer transition-all active:scale-[0.98]"
              >
                <span className="khanqah-folder-icon flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ColorfulPrivacyIcon className="w-5 h-5 sm:w-7 sm:h-7" />
                </span>
                <span className="min-w-0 text-start leading-tight">
                  <span className="block text-[10px] sm:text-xs font-extrabold text-[#F5B942] truncate">
                    {t.footerFolderPrivacy}
                  </span>
                  <span className="hidden sm:block text-[9.5px] text-[#f0faf4]/75 font-medium truncate mt-0.5">
                    {t.footerFolderPrivacySub}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenContact}
                title={t.footerFolderContact}
                className="khanqah-folder-card group w-full rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#0c2317] via-[#064326] to-[#0c2317] hover:brightness-110 text-[#f0faf4] border border-[#F5B942]/70 px-1.5 sm:px-3 py-2 min-h-[50px] flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm cursor-pointer transition-all active:scale-[0.98]"
              >
                <span className="khanqah-folder-icon flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ColorfulContactIcon className="w-5 h-5 sm:w-7 sm:h-7" />
                </span>
                <span className="min-w-0 text-start leading-tight">
                  <span className="block text-[10px] sm:text-xs font-extrabold text-[#F5B942] truncate">
                    {t.footerFolderContact}
                  </span>
                  <span className="hidden sm:block text-[9.5px] text-[#f0faf4]/75 font-medium truncate mt-0.5">
                    {t.footerFolderContactSub}
                  </span>
                </span>
              </button>
            </div>
          </ScrollRevealItem>

          {/* All App Public Comments Hub Button */}
          <button
            type="button"
            onClick={() => setIsAllCommentsOpen(true)}
            className="w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-[#064326] via-[#095c34] to-[#064326] hover:brightness-110 text-[#f0faf4] border-2 border-[#F5B942] shadow-sm flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer active:scale-[0.99] transition-all"
          >
            <MessageSquare className="w-4 h-4 text-[#F5B942] shrink-0" />
            <span>{ex.commentsHeading}</span>
          </button>

          {/* Public Live Install & Archive.org Download Counter (No Play Store needed) */}
          {installStats && (
            <div
              className={`rounded-2xl border p-3 space-y-2 ${
                isDark
                  ? 'bg-[#09150f] border-[#C49A45]/40 text-[#f0faf4]'
                  : 'bg-white border-[#C49A45]/40 text-[#064326]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                  <span className="text-[11.5px] font-bold text-[#064326] dark:text-[#F5B942]">
                    {pickLocalizedText(lang, 'ایپ ڈاؤنلوڈز اور انسٹال شماریات', 'App Downloads & Install Statistics')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={installStats.refreshStats}
                    className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    title={t.refreshBtn}
                  >
                    <RotateCw
                      className={`w-3.5 h-3.5 ${installStats.isLoading ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div
                  className={`rounded-xl p-2.5 border ${
                    isDark ? 'bg-[#0c2317] border-[#C49A45]/30' : 'bg-[#f0faf4] border-[#C49A45]/30'
                  }`}
                >
                  <div className="text-lg sm:text-xl font-extrabold tabular-nums font-dm text-[#064326] dark:text-[#F5B942]">
                    {installStats.totalInstalledDevices}
                  </div>
                  <div className="text-[11px] font-bold opacity-85 mt-0.5">
                    {pickLocalizedText(lang, 'انسٹال شدہ ڈیوائسز', 'Installed Devices')}
                  </div>
                </div>

                <div
                  className={`rounded-xl p-2.5 border ${
                    isDark ? 'bg-[#0c2317] border-[#C49A45]/30' : 'bg-[#f0faf4] border-[#C49A45]/30'
                  }`}
                >
                  <div className="text-lg sm:text-xl font-extrabold tabular-nums font-dm text-[#065f46] dark:text-[#F4A944]">
                    {installStats.allTimeDownloads ?? '—'}
                  </div>
                  <div className="text-[11px] font-bold opacity-85 mt-0.5">
                    {ex.dashboardTotalDownloads}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Compact Centered Gift App Share + Developer Bar */}
          <div className="pt-2.5 border-t border-[#C49A45]/25 text-center text-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href={getAppGiftWhatsAppShareUrl()}
                target="_blank"
                rel="noreferrer"
                onClick={() => onNotify(t.giftShareToast)}
                className="py-2 px-3.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 border border-[#F5B942]/70 shadow-xs transition-all active:scale-95"
                title={t.giftShareAppBtn}
              >
                <Share2 className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                <span>{t.giftShareAppBtn}</span>
              </a>
            </div>

            <div className="flex justify-center">
              <a
                href={DEVELOPER_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
                  isDark
                    ? 'bg-[#0c2317] border-[#25D366]/55 text-[#F5B942] hover:bg-[#25D366] hover:text-white'
                    : 'bg-white border-[#25D366]/55 text-[#064326] hover:bg-[#25D366] hover:text-white'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.devCtaBtn}</span>
              </a>
            </div>

            <div>
              <a
                href={DEVELOPER_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                dir={dir}
                className="inline-flex items-center justify-center gap-1.5 text-[11.5px] font-medium hover:text-[#25D366] transition-colors cursor-pointer"
                title={pickLocalizedText(lang, 'واٹس ایپ پر براہِ راست رابطہ کریں', 'Contact on WhatsApp')}
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                <span className="opacity-80">
                  {pickLocalizedText(lang, 'دعاگو اور دعا جو:', 'With Duas & Prayers:')}
                </span>
                <b className="text-[#064326] dark:text-[#F5B942] underline decoration-[#C49A45] underline-offset-4">
                  {pickLocalizedText(lang, 'ابو حماد گرافکس ڈیزائنر', 'Abu Hammad Graphics Designer')}
                </b>
              </a>
            </div>
          </div>
        </footer>

        {/* Bottom Social Icons & Copyright outside the Footer Box */}
        <div className="pt-1 px-2 text-center space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={WHATSAPP_DIRECT_CHAT_URL}
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-xl bg-[#25D366] text-white hover:opacity-90 transition-opacity flex items-center justify-center shadow-xs"
              title="WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
            <a
              href="https://youtube.com/@peermolanamuhammadjamshedn1391"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-xl bg-[#FF0000] text-white hover:opacity-90 transition-opacity flex items-center justify-center shadow-xs"
              title="YouTube"
            >
              <Youtube className="w-4 h-4" />
            </a>
            <a
              href="https://www.facebook.com/profile.php?id=100068373408345"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-xl bg-[#1877F2] text-white hover:opacity-90 transition-opacity flex items-center justify-center shadow-xs"
              title="Facebook"
            >
              <Facebook className="w-4 h-4" />
            </a>
          </div>

          <p className="text-[11px] sm:text-xs font-bold text-[#064326] dark:text-[#F5B942]">
            {t.copyrightLine}
          </p>
        </div>
      </div>

      {/* Official Interactive 12-Month Permanent Calendar for Bannu & Surroundings */}
      <BannuTimetableModal
        isOpen={isBannuChartOpen}
        onClose={() => setIsBannuChartOpen(false)}
        isBannuActiveOnHome={userLocation.mode === 'bannu'}
        onUseBannuOnHome={() => {
          handleUseBannuOnHome();
          setIsBannuChartOpen(false);
        }}
        hijriDate={formatHijriDate(new Date(), lang)}
        lang={lang}
      />

      {/* Interactive 12-Month Islamic (Hijri) Lunar Calendar Schedule */}
      <HijriCalendarModal
        isOpen={isHijriCalendarOpen}
        onClose={() => setIsHijriCalendarOpen(false)}
        lang={lang}
        onNotify={onNotify}
      />

      {/* Smart Location Fallback & Worldwide City Selector */}
      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        failureReason={locationFailureReason}
        currentCityLabel={
          userLocation.mode === 'auto'
            ? prayerData?.locationLabel || userLocation.cityName || ex.locationAutoGpsBtn
            : pickLocalizedText(lang, 'بنوں و مضافات', 'Bannu & Surroundings')
        }
        onSelectCoordinates={async (lat, lng, cityName) => {
          const resolvedName = await refreshCoordsPrayerTimes(lat, lng, cityName);
          setLocationFailureReason(null);
          onNotify(pickLocalizedText(lang, `📍 لوکیشن سیٹ ہو گئی: ${resolvedName}`, `📍 Location set: ${resolvedName}`));
        }}
        onRetryGps={() => handleDetectGpsLocation(true)}
        onSelectBannuPermanent={handleUseBannuOnHome}
        isDark={isDark}
        lang={lang}
      />

      {commentTarget && (
        <CommentsModal
          isOpen={Boolean(commentTarget)}
          onClose={() => setCommentTarget(null)}
          targetId={commentTarget.targetId}
          targetType={commentTarget.targetType}
          targetTitle={commentTarget.targetTitle}
          isDark={isDark}
          lang={lang}
          onNotify={onNotify}
        />
      )}

      <AllCommentsModal
        isOpen={isAllCommentsOpen}
        onClose={() => setIsAllCommentsOpen(false)}
        isDark={isDark}
        lang={lang}
        onNotify={onNotify}
      />
    </div>
  );
};
