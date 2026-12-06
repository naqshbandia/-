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
  Megaphone,
  Users,
  Eye,
  MapPin,
  LocateFixed,
  CalendarDays,
  X,
  MessageSquare,
} from 'lucide-react';
import { BannuTimetableModal } from './BannuTimetableModal';
import { LocationPickerModal } from './LocationPickerModal';
import { CommentsBox, CommentsModal, AllCommentsModal } from './CommentsBox';
import { CommentTargetType, makeCommentTargetId } from '../utils/commentsService';
import {
  initPrayerBeepAudioUnlock,
  playPrayerBeep,
} from '../utils/prayerBeep';
import {
  PcFolderIcon,
  ColorfulBooksLibraryIcon,
  ColorfulIshteharatIcon,
  ColorfulAutoSilentIcon,
  ColorfulWhatsAppIcon,
  ColorfulDonationIcon,
  ColorfulSafeMobileIcon,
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
  loadCachedTickerMessage,
  fetchKhanqahTickerMessage,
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
  getDonationLabels,
  getAutoSilentLabels,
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
  onOpenDonations: () => void;
  onOpenAutoSilent?: () => void;
  onOpenSafeMobile?: () => void;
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
}> = React.memo(({ hijriDate, hijriLoading, locationLabel, lang, onLocationClick }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedClock = now.toLocaleTimeString('en-US', {
    hour12: true,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="relative max-w-md mx-auto w-full mt-1 mb-2 -translate-y-1.5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#38bdf8] via-[#0284c7] to-[#0369a1] border-2 border-[#d4af37] ring-1 ring-[#fef08a]/50 ring-inset px-4 py-3.5 sm:px-6 sm:py-4 text-center shadow-[0_0_20px_rgba(255,255,255,0.55),0_16px_28px_-8px_rgba(0,0,0,0.7)]">
      {/* Subtle top glass shine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent"
      />
      <div className="relative z-10">
        <div
          className="text-3xl sm:text-4xl font-extrabold text-white tracking-wider tabular-nums font-sans leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.38)]"
          dir="ltr"
        >
          {formattedClock}
        </div>
        <div className="text-sm sm:text-base font-bold text-[#fef08a] mt-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
          {hijriDate || hijriLoading}
        </div>
        <div className="text-[11.5px] sm:text-xs font-semibold text-sky-50 mt-0.5 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
          {now.toLocaleDateString(getDateLocale(lang), {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </div>
        <div className="mt-1 flex items-center justify-center">
          <button
            type="button"
            onClick={onLocationClick}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-black/18 hover:bg-black/28 border border-white/25 text-[11px] font-bold text-[#fef08a] drop-shadow-[0_1px_3px_rgba(0,0,0,0.4)] cursor-pointer transition-colors"
            title="شہر یا لوکیشن تبدیل کریں"
          >
            <MapPin className="w-3 h-3 text-[#00ff99] shrink-0" />
            <span className="truncate max-w-[210px]">
              {locationLabel || 'بنوں و مضافات'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});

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
  onOpenWhatsAppGroups,
  onOpenDonations,
  onOpenAutoSilent,
  onOpenSafeMobile,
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
  const donationLabels = getDonationLabels(lang);
  const autoSilentLabels = getAutoSilentLabels(lang);
  const dir = getDir(lang);
  const [minuteNowMs, setMinuteNowMs] = useState<number>(() => Date.now());
  const [glassBannerError, setGlassBannerError] = useState(false);
  const [tickerMessage, setTickerMessage] = useState<string>(() => loadCachedTickerMessage());

  // Active Prayer Section Tab: Farz | Nawafil | Jama'at
  const [prayerTab, setPrayerTab] = useState<'farz' | 'nawafil' | 'jamaat'>('farz');
  const [userLocation, setUserLocation] = useState<UserPrayerLocation>(() =>
    loadUserPrayerLocation()
  );
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [isBannuChartOpen, setIsBannuChartOpen] = useState(false);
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
            ? parsed
            : computeOfflineFallbackPrayerCache();
        }
        return getBannuDayPrayerCache(
          new Date(),
          parsed.fetchedDateKey === todayKey ? parsed.hijriDate : undefined
        );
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
        // Avoid double-beep if native PrayerSilentService already entered DND with native tone
        const nativeAlreadySilenced = getNativeAutoSilentStatus().currentlySilent;
        if (!nativeAlreadySilenced) {
          playPrayerBeep();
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
      const parsed = await fetchKhanqahScheduleFromGitHubHtml();
      if (parsed) {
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

  // Fetch Official Khanqah Darul Falah Jama'at times & Ticker Message from GitHub HTML on mount and focus
  useEffect(() => {
    syncKhanqahScheduleFromHtml(false);
    fetchKhanqahTickerMessage().then((msg) => {
      if (msg) setTickerMessage(msg);
    });

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchKhanqahTickerMessage().then((msg) => {
          if (msg) setTickerMessage(msg);
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisible);
    return () => document.removeEventListener('visibilitychange', handleVisible);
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

  // Sync Hijri date & exact Official Permanent Bannu Schedule
  const syncBannuSchedule = async () => {
    const baseBannu = getBannuDayPrayerCache(new Date(), prayerData?.hijriDate);
    persistPrayerCache(baseBannu);
    try {
      const res = await fetch(
        'https://api.aladhan.com/v1/timingsByCity?city=Bannu&country=Pakistan&method=1&school=1'
      );
      if (!res.ok) return;
      const json = await res.json();
      const parsed = parseAladhanPayload(json);
      if (parsed?.hijriDate) {
        persistPrayerCache(getBannuDayPrayerCache(new Date(), parsed.hijriDate));
      }
    } catch {
      // Offline: exact printed 366-day Bannu calendar remains intact
    }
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
        onNotify(`📍 لوکیشن سیٹ ہو گئی: ${cityName}`);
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
      cityName: 'بنوں و مضافات',
      updatedAt: Date.now(),
    };
    saveUserPrayerLocation(nextLoc);
    setUserLocation(nextLoc);
    syncBannuSchedule();
    onNotify('بنوں و مضافات کا دائمی نقشہ ہوم اسکرین پر فعال ہو گیا');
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

  const tickerDurationSeconds = useMemo(
    () => Math.max(20, Math.min(60, Math.round(tickerMessage.length * 0.28))),
    [tickerMessage]
  );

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

  // Native App-Only Utility Cards (Archive.org MP3 Library + Automatic Books Library + News/Ishteharat + WhatsApp + Donations + Auto-Silent)
  const coreFolders = useMemo(
    () => [
      {
        id: 'audio-library',
        label: t.audioLibraryTitle,
        subLabel: `${bayanatList.length} ${t.audioLibrarySubSuffix}`,
        renderIcon: () => <PcFolderIcon variant="primary" className="w-13 h-13 sm:w-15 sm:h-15" />,
        onClick: onOpenLibrary,
      },
      ...(onOpenBooks
        ? [
            {
              id: 'books-library',
              label: 'کتب لائبریری (PDF)',
              subLabel: `${booksCount} کتب · پڑھیں و ڈاؤنلوڈ`,
              renderIcon: () => <ColorfulBooksLibraryIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
              onClick: onOpenBooks,
            },
          ]
        : []),
      ...(onOpenNews
        ? [
            {
              id: 'news-updates',
              label: 'اشتہارات و تازہ اعلانات',
              subLabel: `${postersCount} اشتہارات · تازہ پوسٹرز`,
              renderIcon: () => <ColorfulIshteharatIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
              onClick: onOpenNews,
            },
          ]
        : []),
      {
        id: 'whatsapp-groups',
        label: t.whatsappGroupsTitle,
        subLabel: t.whatsappGroupsSub,
        renderIcon: () => <ColorfulWhatsAppIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
        onClick: onOpenWhatsAppGroups,
      },
      {
        id: 'donations-sadaqah',
        label: donationLabels.folderTitle,
        subLabel: donationLabels.folderSub,
        renderIcon: () => <ColorfulDonationIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
        onClick: onOpenDonations,
      },
      ...(onOpenAutoSilent
        ? [
            {
              id: 'auto-silent-mode',
              label: autoSilentLabels.folderTitle,
              subLabel: autoSilentLabels.folderSub,
              renderIcon: () => <ColorfulAutoSilentIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
              onClick: onOpenAutoSilent,
            },
          ]
        : []),
      ...(onOpenSafeMobile
        ? [
            {
              id: 'safe-mobile-guard',
              label: 'پاک موبائل سیفٹی',
              subLabel: 'فحاشی، گندے ایڈز و ویڈیوز بلاک کریں',
              renderIcon: () => <ColorfulSafeMobileIcon className="w-13 h-13 sm:w-15 sm:h-15" />,
              onClick: onOpenSafeMobile,
            },
          ]
        : []),
    ],
    [
      bayanatList.length,
      booksCount,
      postersCount,
      onOpenLibrary,
      onOpenBooks,
      onOpenNews,
      onOpenWhatsAppGroups,
      onOpenDonations,
      onOpenAutoSilent,
      onOpenSafeMobile,
      t.audioLibraryTitle,
      t.audioLibrarySubSuffix,
      t.whatsappGroupsTitle,
      t.whatsappGroupsSub,
      donationLabels.folderTitle,
      donationLabels.folderSub,
      autoSilentLabels.folderTitle,
      autoSilentLabels.folderSub,
    ]
  );

  const audioArchiveFolders = useMemo(
    () => archiveFolders.filter((f) => f.mediatype === 'audio'),
    [archiveFolders]
  );

  return (
    <div
      className="kdf-app-canvas flex-1 w-full h-full overflow-y-auto transition-colors duration-200"
      dir={dir}
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-5 py-3 space-y-3">
        {/* 1. Top Sheikh Title Calligraphy Banner (Luxury Emerald & Gold Stepped Bezel around intact Glass PNG) */}
        <section className="relative rounded-3xl p-[3px] bg-gradient-to-br from-[#d4af37] via-[#f7e7a9] to-[#9b7420] shadow-[0_14px_32px_-12px_rgba(6,67,38,0.5)]">
          <div
            className={`relative rounded-[21px] overflow-hidden p-2.5 sm:p-3.5 transition-colors ${
              isDark
                ? 'bg-gradient-to-b from-[#042414] via-[#073b22] to-[#041e11]'
                : 'bg-gradient-to-b from-[#063c22] via-[#0a4d2c] to-[#052d19]'
            }`}
          >
            {/* Subtle radial gold glow & top hairline highlight */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(212,175,55,0.2),transparent_72%)]" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f7e7a9]/70 to-transparent" />

            {/* Ornamental Gold Corner Brackets */}
            <span className="pointer-events-none absolute top-2 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#d4af37]/80 rounded-tr-sm" />
            <span className="pointer-events-none absolute top-2 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#d4af37]/80 rounded-tl-sm" />
            <span className="pointer-events-none absolute bottom-2 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#d4af37]/80 rounded-br-sm" />
            <span className="pointer-events-none absolute bottom-2 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#d4af37]/80 rounded-bl-sm" />

            {!glassBannerError ? (
              <div className="relative mx-auto max-w-2xl rounded-2xl p-[2px] bg-gradient-to-r from-[#b08d43] via-[#f6e29b] to-[#b08d43] shadow-lg">
                <div className="rounded-[14px] overflow-hidden bg-gradient-to-b from-[#f8fbf9] to-[#edf4f0] px-2.5 py-2 sm:px-4 sm:py-2.5 flex items-center justify-center">
                  <img
                    src={SHEIKH_GLASS_BANNER_URL}
                    alt={t.sheikhFullTitle}
                    decoding="async"
                    onError={() => setGlassBannerError(true)}
                    className="max-h-36 sm:max-h-44 md:max-h-48 w-full object-contain mx-auto drop-shadow-xs"
                  />
                </div>
              </div>
            ) : (
              <div className="py-5 px-4 text-center text-white">
                <p className="text-lg sm:text-xl font-bold text-[#f7e7a9]">
                  {t.appName} ({t.appSubtitle})
                </p>
                <p className="text-xs sm:text-sm text-emerald-100 mt-1">
                  {t.sheikhFullTitle}
                </p>
              </div>
            )}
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
            className={`group relative overflow-hidden rounded-2xl border-2 border-[#d4af37]/85 px-2.5 py-2 flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer ${
              isDark
                ? 'bg-gradient-to-br from-[#07361f] via-[#0a4729] to-[#052414] text-white hover:border-[#f7e7a9]'
                : 'bg-gradient-to-br from-[#064326] via-[#095530] to-[#04321c] text-white hover:border-[#f7e7a9]'
            }`}
          >
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f7e7a9]/60 to-transparent" />
            <div className="shrink-0 group-hover:scale-105 transition-transform">
              <ColorfulKhanqahIcon className="w-11 h-11 sm:w-12 sm:h-12" />
            </div>
            <div className="min-w-0 text-start">
              <div className="text-[11.5px] sm:text-xs font-extrabold leading-tight truncate text-[#fef9e7]">
                {t.footerFolderKhanqah}
              </div>
              <div className="text-[9.5px] text-[#d4af37] font-medium truncate mt-0.5">
                {t.footerFolderKhanqahSub}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenIntroSheikh}
            className={`group relative overflow-hidden rounded-2xl border-2 border-[#d4af37]/85 px-2.5 py-2 flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer ${
              isDark
                ? 'bg-gradient-to-br from-[#07361f] via-[#0a4729] to-[#052414] text-white hover:border-[#f7e7a9]'
                : 'bg-gradient-to-br from-[#064326] via-[#095530] to-[#04321c] text-white hover:border-[#f7e7a9]'
            }`}
          >
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f7e7a9]/60 to-transparent" />
            <div className="shrink-0 group-hover:scale-105 transition-transform">
              <ColorfulSheikhBookIcon className="w-11 h-11 sm:w-12 sm:h-12" />
            </div>
            <div className="min-w-0 text-start">
              <div className="text-[11.5px] sm:text-xs font-extrabold leading-tight truncate text-[#fef9e7]">
                {t.footerFolderSheikh}
              </div>
              <div className="text-[9.5px] text-[#d4af37] font-medium truncate mt-0.5">
                {t.footerFolderSheikhSub}
              </div>
            </div>
          </button>
        </section>

        {/* 2. Single-Line Urdu Scrolling Ticker Bar (Synced from GitHub khanqah-message.html) */}
        <section
          aria-label={t.tickerBadge}
          className={`rounded-2xl border-2 border-[#d4af37]/80 shadow-sm overflow-hidden flex items-center transition-colors ${
            isDark ? 'bg-[#0c2317] text-emerald-50' : 'bg-white text-[#064326]'
          }`}
        >
          <div className="bg-[var(--kdf-primary,#064326)] text-[var(--kdf-accent,#d4af37)] px-3 py-2.5 flex items-center gap-1.5 text-xs font-bold shrink-0 border-e border-[var(--kdf-accent,#d4af37)]/40">
            <Megaphone className="w-3.5 h-3.5 text-[var(--kdf-led,#00ff99)] shrink-0" />
            <span>{t.tickerBadge}</span>
          </div>

          <div className="urdu-ticker-viewport flex-1 min-w-0 py-2 px-1">
            <span
              dir="rtl"
              style={{ animationDuration: `${tickerDurationSeconds}s` }}
              className="urdu-ticker-track text-xs sm:text-sm font-bold text-[#064326] dark:text-[#d4af37]"
            >
              {tickerMessage}
            </span>
          </div>
        </section>

        {/* 3. Standalone Smart Clock & Prayer Timings Display Box */}
        <section className="islamic-panel-pattern border-2 border-[#d4af37] rounded-3xl p-4 sm:p-5 text-white shadow-xl space-y-3.5">
          {/* Elevated Floating Sky-Blue Crystal Box: Isolated 1-second Clock, Hijri Date, Weekday & Location */}
          <LiveClockCrystalBox
            hijriDate={prayerData?.hijriDate}
            hijriLoading={t.hijriLoading}
            locationLabel={
              userLocation.mode === 'auto'
                ? prayerData?.locationLabel || userLocation.cityName || 'موجودہ لوکیشن'
                : 'بنوں و مضافات'
            }
            lang={lang}
            onLocationClick={() => {
              setLocationFailureReason(null);
              setIsLocationPickerOpen(true);
            }}
          />

          {/* Interactive Location Auto-Detect & Official Bannu 12-Month Chart Action Row */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => handleDetectGpsLocation(true)}
              disabled={isLocatingGps}
              className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-65 ${
                userLocation.mode === 'auto'
                  ? 'bg-[#00ff99]/18 border-[#00ff99]/70 text-[#00ff99] shadow-[0_0_12px_rgba(0,255,153,0.2)]'
                  : 'bg-white/[0.08] hover:bg-white/[0.15] border-[#d4af37]/50 text-amber-100'
              }`}
            >
              {isLocatingGps ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[#00ff99]" />
              ) : (
                <LocateFixed className="w-4 h-4 shrink-0 text-[#00ff99]" />
              )}
              <span className="truncate">
                {isLocatingGps
                  ? 'لوکیشن تلاش جاری...'
                  : userLocation.mode === 'auto'
                  ? 'لوکیشن اپڈیٹ کریں'
                  : 'میری لوکیشن (آٹو)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsBannuChartOpen(true)}
              className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                userLocation.mode === 'bannu'
                  ? 'bg-gradient-to-r from-[#d4af37]/30 via-[#facc15]/25 to-[#d4af37]/30 border-[#facc15] text-[#fef08a] shadow-[0_0_14px_rgba(250,204,21,0.28)]'
                  : 'bg-white/[0.08] hover:bg-white/[0.15] border-[#d4af37]/50 text-[#fef08a]'
              }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0 text-[#facc15]" />
              <span className="truncate">بنوں و مضافات</span>
            </button>
          </div>

          {activeSilentBanner && dismissedSilentWindowId !== activeSilentBanner.windowId && (
            <div className="rounded-2xl border-2 border-[#facc15] bg-gradient-to-r from-[#d4af37]/25 via-[#00ff99]/20 to-[#d4af37]/25 px-3 py-2.5 flex items-center justify-between gap-2 shadow-[0_0_16px_rgba(250,204,21,0.35)] animate-pulse">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#facc15] text-[#051a0f] flex items-center justify-center shrink-0 shadow-xs">
                  <Bell className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#fef08a] leading-snug">
                    🔔 {activeSilentBanner.labelUrdu} — اب موبائل سائلنٹ موڈ پر ہے
                  </div>
                  <div className="text-[10.5px] text-emerald-50 font-bold mt-0.5">
                    <span dir="ltr" className="tabular-nums text-[#00ff99]">{activeSilentBanner.end12}</span>{' '}
                    پر خودکار سائلنٹ سے نکل جائے گا ✓
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissedSilentWindowId(activeSilentBanner.windowId)}
                aria-label="بند کریں"
                className="w-6 h-6 rounded-full bg-black/25 hover:bg-black/40 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 3 Tab Buttons Right Above Prayer Cards */}
          <div className="pt-2.5 border-t border-[#d4af37]/20 space-y-3">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                onClick={() => setPrayerTab('farz')}
                className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  prayerTab === 'farz'
                    ? 'bg-[#d4af37] text-[#051a0f] border-[#d4af37] shadow-md'
                    : 'bg-white/[0.06] text-emerald-100 border-[#d4af37]/30 hover:bg-white/10'
                }`}
              >
                {t.tabFarz}
              </button>
              <button
                onClick={() => setPrayerTab('nawafil')}
                className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  prayerTab === 'nawafil'
                    ? 'bg-[#d4af37] text-[#051a0f] border-[#d4af37] shadow-md'
                    : 'bg-white/[0.06] text-emerald-100 border-[#d4af37]/30 hover:bg-white/10'
                }`}
              >
                {t.tabNawafil}
              </button>
              <button
                onClick={() => setPrayerTab('jamaat')}
                className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  prayerTab === 'jamaat'
                    ? 'bg-[#d4af37] text-[#051a0f] border-[#d4af37] shadow-md'
                    : 'bg-white/[0.06] text-emerald-100 border-[#d4af37]/30 hover:bg-white/10'
                }`}
              >
                {t.tabJamaat}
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
                            ? 'bg-[#d4af37]/20 border-[#d4af37] text-white'
                            : 'bg-[#d4af37]/[0.08] border-[#d4af37]/20 text-emerald-50'
                        }`}
                      >
                        <div className="text-[11px] sm:text-xs font-bold text-[#d4af37]">
                          {getFarzLabel(lang, p.key)}
                          {isNext && (
                            <span className="block text-[9px] text-[#00ff99] mt-0.5">
                              {t.nextPrayer}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] sm:text-xs font-bold tabular-nums mt-1" dir="ltr">
                          {p.start12}
                        </div>
                        <div
                          className="text-[9px] sm:text-[10px] text-emerald-100/70 tabular-nums mt-0.5"
                          dir="ltr"
                        >
                          {t.untilPrefix} {p.end12}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-xs text-emerald-200/70 py-3">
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
                            : 'bg-[#d4af37]/[0.08] border-[#d4af37]/25 text-emerald-50'
                        }`}
                      >
                        <div
                          className={`text-[11px] sm:text-xs font-bold ${
                            item.isProhibited ? 'text-rose-300' : 'text-[#d4af37]'
                          }`}
                        >
                          {getNawafilLabel(lang, item.key)}
                        </div>
                        <div className="text-[11px] sm:text-xs font-bold tabular-nums mt-1" dir="ltr">
                          {item.start12}
                        </div>
                        <div
                          className="text-[9px] sm:text-[10px] text-emerald-100/75 tabular-nums mt-0.5"
                          dir="ltr"
                        >
                          {t.untilPrefix} {item.end12}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-center text-emerald-100/75">
                    {t.sunriseLabel}{' '}
                    <span className="tabular-nums text-[#d4af37]" dir="ltr">
                      {formatTo12Hour(prayerData?.sunrise24 || '06:00')}
                    </span>
                    <span aria-hidden="true"> · </span>
                    {t.zawalNote}
                  </p>
                </div>
              ) : (
                <div className="text-center text-xs text-emerald-200/70 py-3">
                  {t.nawafilLoading}
                </div>
              )
            )}

            {/* TAB 3: Official Khanqah Darul Falah Jamaat Times */}
            {prayerTab === 'jamaat' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Landmark className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                    <span className="text-xs font-bold text-[#d4af37] truncate">
                      {t.khanqahScheduleTitle}
                    </span>
                    {isKhanqahSyncedHtml && (
                      <span className="px-1.5 py-0.5 rounded bg-[#00ff99]/15 border border-[#00ff99]/35 text-[#00ff99] text-[9px] font-bold shrink-0">
                        {t.officialBadge}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => syncKhanqahScheduleFromHtml(true)}
                    disabled={isRefreshingKhanqah}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-[#d4af37]/30 text-[10px] text-amber-100 cursor-pointer disabled:opacity-50 shrink-0"
                    title={t.refreshBtn}
                  >
                    <RotateCw className={`w-3 h-3 text-[#d4af37] ${isRefreshingKhanqah ? 'animate-spin' : ''}`} />
                    <span>{t.refreshBtn}</span>
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-0.5 sm:gap-1.5">
                  {khanqahCards.map((item) => (
                    <div
                      key={`jamaat-tab-${item.key}`}
                      className="rounded-lg sm:rounded-xl py-2 px-0.5 sm:px-1 text-center border bg-[#d4af37]/[0.10] border-[#d4af37]/35 text-emerald-50 overflow-hidden"
                    >
                      <div className="text-[9.5px] sm:text-xs font-bold text-[#d4af37] whitespace-nowrap">
                        {getJamaatLabel(lang, item.key)}
                      </div>
                      <div
                        className="text-[8px] sm:text-xs font-bold text-[#00ff99] tabular-nums mt-0.5 sm:mt-1 whitespace-nowrap tracking-tighter sm:tracking-normal"
                        dir="ltr"
                      >
                        {item.resolved12}
                      </div>
                      <div className="text-[7.5px] sm:text-[9px] text-emerald-100/75 mt-0.5 whitespace-nowrap">
                        {item.mode === 'custom' || item.key === 'Jummah'
                          ? t.fixedBadge
                          : `+${item.offsetMinutes} ${t.minuteUnit}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Official Khanqah Darul Falah Jama'at Schedule — Single Row (shown below Farz & Nawafil tabs) */}
            {prayerTab !== 'jamaat' && (
              <div className="pt-2.5 border-t border-[#d4af37]/25 space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Landmark className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-[#d4af37] truncate">
                      {t.khanqahScheduleTitle}
                    </span>
                    {isKhanqahSyncedHtml && (
                      <span className="px-1.5 py-0.5 rounded bg-[#00ff99]/15 border border-[#00ff99]/35 text-[#00ff99] text-[9px] font-bold shrink-0">
                        {t.officialBadge}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => syncKhanqahScheduleFromHtml(true)}
                    disabled={isRefreshingKhanqah}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-[#d4af37]/30 text-[10px] text-amber-100 cursor-pointer disabled:opacity-50 shrink-0"
                    title={t.refreshBtn}
                  >
                    <RotateCw className={`w-3 h-3 text-[#d4af37] ${isRefreshingKhanqah ? 'animate-spin' : ''}`} />
                    <span>{t.refreshBtn}</span>
                  </button>
                </div>

                {/* Single-line 6-card horizontal strip */}
                <div className="grid grid-cols-6 gap-0.5 sm:gap-1.5">
                  {khanqahCards.map((item) => (
                    <div
                      key={`khanqah-row-${item.key}`}
                      className="rounded-lg py-1.5 px-0.5 sm:px-1 text-center border bg-[#042414]/90 border-[#d4af37]/35 text-emerald-50 overflow-hidden"
                    >
                      <div className="text-[9.5px] sm:text-xs font-bold text-[#d4af37] whitespace-nowrap">
                        {getJamaatLabel(lang, item.key)}
                      </div>
                      <div
                        className="text-[8px] sm:text-xs font-bold text-[#00ff99] tabular-nums mt-0.5 whitespace-nowrap tracking-tighter sm:tracking-normal"
                        dir="ltr"
                      >
                        {item.resolved12}
                      </div>
                      <div className="text-[7.5px] sm:text-[9px] text-emerald-100/70 whitespace-nowrap">
                        {item.mode === 'custom' || item.key === 'Jummah'
                          ? t.fixedBadge
                          : `+${item.offsetMinutes} ${t.minuteUnit}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <CommentsBox
            targetId={makeCommentTargetId('prayer_timings', 'prayer_clock_section')}
            targetType="prayer_timings"
            targetTitle="اوقاتِ نماز، جماعت شیڈول اور گھڑی"
            isDark={true}
            variant="panel-dark"
            lang={lang}
            onNotify={onNotify}
          />
        </section>

        {/* 3A. Standalone Live Audio Broadcast Box (Mixlr) */}
        <section
          className={`rounded-3xl border-2 border-[#d4af37]/75 shadow-md overflow-hidden transition-colors ${
            isDark
              ? 'bg-gradient-to-br from-[#0b1f14] via-[#08170f] to-[#0f291c] text-emerald-50'
              : 'bg-white text-[#11261b]'
          }`}
        >
          <div className="p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#064326] border border-[#d4af37]/60 text-[#00ff99] flex items-center justify-center shrink-0 shadow-sm">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-[#064326] dark:text-[#d4af37]">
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
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#d4af37]/65 text-[11px] font-bold shadow-sm transition-all active:scale-95 shrink-0 cursor-pointer min-h-[38px]"
              >
                <Headphones className="w-3.5 h-3.5 text-[#00ff99] shrink-0" />
                <span>{t.mixlrBtn}</span>
              </button>
            </div>

            {/* Live Notification Email Bar */}
            <div className="border-t border-[#d4af37]/20 pt-2.5 text-center">
              {savedNotifyEmail && !showNotifyForm ? (
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#064326] dark:text-[#00ff99] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.liveNotifyActive} {savedNotifyEmail}</span>
                  <button
                    onClick={() => {
                      setNotifyEmailInput(savedNotifyEmail);
                      setShowNotifyForm(true);
                    }}
                    className="text-[#8c6514] dark:text-[#d4af37] hover:underline text-[10.5px] cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl border border-[#064326]/35 dark:border-[#d4af37]/70 text-[#064326] dark:text-[#d4af37] hover:bg-[#064326] hover:text-white dark:hover:bg-[#d4af37] dark:hover:text-[#051a0f] text-[11px] font-bold transition-all cursor-pointer min-h-[36px]"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{t.enableLiveNotifyBtn}</span>
                </button>
              ) : (
                <form
                  onSubmit={handleSaveNotify}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl border ${
                    isDark ? 'bg-black/30 border-[#d4af37]/30' : 'bg-[#f4f7f6] border-emerald-900/15'
                  }`}
                >
                  <input
                    type="email"
                    value={notifyEmailInput}
                    onChange={(e) => setNotifyEmailInput(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    required
                    dir="ltr"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white text-[#11261b] text-xs outline-none placeholder-gray-500 border border-emerald-900/15"
                  />
                  <div className="flex items-center gap-1.5 justify-end">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-[#064326] dark:bg-[#00ff99] hover:bg-[#095c34] dark:hover:bg-[#33ffad] text-white dark:text-[#051a0f] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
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
          className={`rounded-3xl border-2 border-[#d4af37]/60 p-3 sm:p-4 shadow-md space-y-2.5 transition-colors ${
            isDark
              ? 'bg-[#0b1f14] text-emerald-50'
              : 'bg-white text-[#11261b]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4af37]/20 pb-2">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-[#d4af37]/15 text-[#d4af37]' : 'bg-[#ebf2ee] text-[#064326]'
                }`}
              >
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-[13px] sm:text-sm font-bold text-[#064326] dark:text-[#d4af37]">
                  {lang === 'ur' ? 'تازہ ترین اپلوڈ شدہ بیانات، کتب و اشتہارات' : t.latestBayanatTitle}
                </h2>
                <p className="text-[10px] opacity-75">
                  {lang === 'ur'
                    ? 'نئے بیانات، کتب اور اشتہارات (اپلوڈ ہونے کے 7 دن تک "نیا" نشان کے ساتھ)'
                    : t.latestBayanatSub}
                </p>
              </div>
            </div>

            <button
              onClick={onOpenLibrary}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#064326] dark:text-[#00ff99] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>{t.viewAllBayanat}</span>
              <ArrowLeft className={`w-3.5 h-3.5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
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
                        ? 'bg-[#0e2418] border-[#d4af37]/45 hover:border-[#d4af37]'
                        : 'bg-[#fffdf6] border-[#d4af37]/45 hover:border-[#d4af37]'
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
                        <span className="px-1.5 py-0.5 rounded bg-[#007300] text-[#fff7b2] text-[9px] font-bold shrink-0">
                          اشتہار
                        </span>
                        <SlidingBayanTitle text={poster.title} />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] opacity-75 truncate">
                        <span className="text-[#8c6514] dark:text-[#d4af37] font-semibold truncate">
                          اشتہارات و تازہ اعلانات
                        </span>
                        {dateLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0">{dateLabel}</span>
                          </>
                        )}
                        {sizeLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0" dir="ltr">
                              {sizeLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-emerald-900/10 dark:border-[#d4af37]/20">
                      <button
                        type="button"
                        onClick={() => onOpenNews?.()}
                        className="h-8 px-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white dark:bg-[#d4af37] dark:text-[#051a0f] flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                        title="اشتہار دیکھیں"
                      >
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>دیکھیں</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadSinglePoster(poster, onNotify)}
                        disabled={isDownloading}
                        className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                          isDark
                            ? 'bg-white/10 hover:bg-emerald-600 text-white'
                            : 'bg-emerald-900/10 hover:bg-[#064326] text-[#064326] hover:text-white'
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
                          ? 'bg-[#081a10] border-[#d4af37]/40 text-[#d4af37] hover:bg-[#d4af37]/15'
                          : 'bg-[#fdfaf2] border-[#d4af37]/65 text-[#064326] hover:bg-amber-50'
                      }`}
                    >
                      <MessageSquare className="w-3 h-3 text-[#d4af37] shrink-0" />
                      <span>کمنٹ</span>
                    </button>
                  </div>
                );
              }

              if (entry.kind === 'book') {
                const book = entry.item;
                const isDownloading = activeDownloadIds.has(book.id);
                const dateLabel = formatBookDateUrdu(book);
                const sizeLabel = formatBookSize(book.size);
                const fullTitle = book.urduTitle || book.title;

                return (
                  <div
                    key={`latest-book-${book.id}`}
                    className={`p-2.5 rounded-2xl border flex flex-col gap-1.5 transition-all ${
                      isDark
                        ? 'bg-[#0e2418] border-[#d4af37]/45 hover:border-[#d4af37]'
                        : 'bg-[#fffdf6] border-[#d4af37]/45 hover:border-[#d4af37]'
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
                        <span className="px-1.5 py-0.5 rounded bg-[#064326] text-[#d4af37] text-[9px] font-bold shrink-0">
                          کتاب PDF
                        </span>
                        <SlidingBayanTitle text={fullTitle} />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] opacity-75 truncate">
                        <span className="text-[#8c6514] dark:text-[#d4af37] font-semibold truncate">
                          {book.collectionUrdu}
                        </span>
                        {dateLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0">{dateLabel}</span>
                          </>
                        )}
                        {sizeLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0" dir="ltr">
                              {sizeLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-emerald-900/10 dark:border-[#d4af37]/20">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenBookReader ? onOpenBookReader(book) : onOpenBooks?.()
                        }
                        className="h-8 px-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white dark:bg-[#d4af37] dark:text-[#051a0f] flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                        title="کتاب پڑھیں"
                      >
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>پڑھیں</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadSingleBook(book, onNotify)}
                        disabled={isDownloading}
                        className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                          isDark
                            ? 'bg-white/10 hover:bg-emerald-600 text-white'
                            : 'bg-emerald-900/10 hover:bg-[#064326] text-[#064326] hover:text-white'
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
                          ? 'bg-[#081a10] border-[#d4af37]/40 text-[#d4af37] hover:bg-[#d4af37]/15'
                          : 'bg-[#fdfaf2] border-[#d4af37]/65 text-[#064326] hover:bg-amber-50'
                      }`}
                    >
                      <MessageSquare className="w-3 h-3 text-[#d4af37] shrink-0" />
                      <span>کمنٹ</span>
                    </button>
                  </div>
                );
              }

              const bayan = entry.item;
              const isPlaying = currentPlayingBayanId === bayan.id;
              const isDownloading = activeDownloadIds.has(bayan.id);
              const showNeonNew = isBayanNew(bayan, currentMinuteBucket * 60000);
              const dateLabel = formatBayanDateUrdu(bayan);
              const fullTitle = bayan.urduTitle || bayan.title;

              return (
                <div
                  key={`latest-bayan-${bayan.id}`}
                  className={`p-2.5 rounded-2xl border flex flex-col gap-1.5 transition-all ${
                    isPlaying
                      ? isDark
                        ? 'bg-[#0f3822] border-[#00ff99] shadow-md'
                        : 'bg-[#ebf2ee] border-[#064326] shadow-md'
                      : isDark
                      ? 'bg-[#0e2418] border-[#d4af37]/30 hover:border-[#d4af37]'
                      : 'bg-[#f8faf9] border-emerald-900/15 hover:border-[#d4af37]'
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

                    <div className="flex items-center gap-1.5 text-[10px] opacity-75 truncate">
                      <span className="text-[#8c6514] dark:text-[#d4af37] font-semibold truncate">
                        {bayan.collectionUrdu}
                      </span>
                      {dateLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums shrink-0">{dateLabel}</span>
                        </>
                      )}
                      {bayan.length && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0">
                            <Clock className="w-2.5 h-2.5" />
                            {Math.max(1, Math.floor(parseFloat(bayan.length) / 60))} {t.minuteUnit}
                          </span>
                        </>
                      )}
                    </div>
                  </button>

                  {/* Bottom Row: Play, Download & Share Buttons BELOW the title (compact single-line) */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-emerald-900/10 dark:border-[#d4af37]/20">
                    <button
                      onClick={() => onPlayAudio(bayan)}
                      className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                        isPlaying
                          ? 'bg-[#00ff99] text-[#051a0f]'
                          : 'bg-[#064326] hover:bg-[#095c34] text-white dark:bg-[#d4af37] dark:text-[#051a0f]'
                      }`}
                      title={t.playLabel}
                    >
                      <Play className="w-3 h-3 fill-current shrink-0" />
                      <span>{isPlaying ? t.playingLabel : t.playLabel}</span>
                    </button>

                    <button
                      onClick={() => downloadSingleBayan(bayan, onNotify)}
                      disabled={isDownloading}
                      className={`h-8 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[10px] sm:text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                        isDark
                          ? 'bg-white/10 hover:bg-emerald-600 text-white'
                          : 'bg-emerald-900/10 hover:bg-[#064326] text-[#064326] hover:text-white'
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
                        ? 'bg-[#081a10] border-[#d4af37]/40 text-[#d4af37] hover:bg-[#d4af37]/15'
                        : 'bg-[#fdfaf2] border-[#d4af37]/65 text-[#064326] hover:bg-amber-50'
                    }`}
                  >
                    <MessageSquare className="w-3 h-3 text-[#d4af37] shrink-0" />
                    <span>کمنٹ</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* 4. Dynamic Grid Folders */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-[14px] sm:text-base font-bold text-[#064326] dark:text-[#d4af37]">
              {t.foldersHeading}
            </h2>

            {onRefreshBlogger && (
              <button
                onClick={onRefreshBlogger}
                disabled={isRefreshingBlogger}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-60 ${
                  isDark
                    ? 'bg-[#0e2217] border-[#d4af37]/40 text-[#d4af37] hover:bg-[#133021]'
                    : 'bg-white border-[#064326]/25 text-[#064326] hover:bg-emerald-50 shadow-2xs'
                }`}
                title={t.refreshFoldersTitle}
              >
                <RotateCw className={`w-3 h-3 ${isRefreshingBlogger ? 'animate-spin' : ''}`} />
                <span>{t.refreshBtn}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
            {coreFolders.map((item, idx) => {
              const total = coreFolders.length;
              const rem = total % 3;
              const spanClass =
                rem === 1 && idx === total - 1
                  ? 'col-span-6 px-4'
                  : rem === 2 && idx >= total - 2
                  ? 'col-span-3 px-2.5'
                  : 'col-span-2 px-1.5';
              return (
                <button
                  key={item.id}
                  onClick={item.onClick}
                  className={`khanqah-folder-card group ${spanClass} min-h-[104px] sm:min-h-[116px] py-2 rounded-2xl border flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] ${
                    isDark
                      ? 'bg-[#0e2217] border-[#d4af37]/30 hover:bg-[#122e1f] hover:border-[#d4af37]/70 text-emerald-50 shadow-sm'
                      : 'bg-white border-emerald-950/10 hover:bg-[#f9fbfa] hover:border-[#d4af37]/60 text-[#11261b] shadow-xs'
                  }`}
                >
                  <div className="khanqah-folder-icon flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    {item.renderIcon()}
                  </div>
                  <span className="text-[10.5px] sm:text-[11.5px] font-extrabold leading-tight line-clamp-2 mt-0.5">
                    {item.label}
                  </span>
                  <span className="text-[8.5px] sm:text-[9px] opacity-70 font-medium leading-tight line-clamp-1">
                    {item.subLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* All Archive.org Audio Library Folders (HD PC File-Manager Folders with Mic Emblem) */}
          {audioArchiveFolders.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[12px] sm:text-[13px] font-bold text-[#064326] dark:text-[#d4af37] flex items-center gap-1.5">
                  <PcFolderIcon variant="archive" className="w-5 h-5" />
                  <span>آڈیو لائبریری کے تمام فولڈرز ({audioArchiveFolders.length})</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="text-[11px] font-bold text-[#064326] dark:text-[#00ff99] hover:underline cursor-pointer"
                >
                  سب ایک ساتھ کھولیں ←
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
                {audioArchiveFolders.map((folder, idx) => {
                  const total = audioArchiveFolders.length;
                  const rem = total % 3;
                  const spanClass =
                    rem === 1 && idx === total - 1
                      ? 'col-span-6 px-4'
                      : rem === 2 && idx >= total - 2
                      ? 'col-span-3 px-2.5'
                      : 'col-span-2 px-1.5';
                  return (
                    <button
                      key={`dash-arch-${folder.id}`}
                      type="button"
                      onClick={() =>
                        onOpenLibraryFolder ? onOpenLibraryFolder(folder.id) : onOpenLibrary()
                      }
                      className={`khanqah-folder-card group ${spanClass} rounded-2xl border py-2 flex flex-col items-center justify-center text-center gap-0.5 cursor-pointer min-h-[100px] sm:min-h-[108px] transition-all active:scale-[0.97] ${
                        isDark
                          ? 'bg-[#081c11] border-[#d4af37]/35 hover:border-[#d4af37] text-emerald-50'
                          : 'bg-gradient-to-b from-[#fffdf8] to-[#f4f8f5] border-[#064326]/20 hover:border-[#d4af37] text-[#11261b] shadow-2xs'
                      }`}
                    >
                      <div className="flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                        <PcFolderIcon variant="archive" className="w-12 h-12 sm:w-14 sm:h-14" />
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-extrabold leading-tight line-clamp-2 text-[#064326] dark:text-[#d4af37] mt-0.5">
                        {folder.urdu}
                      </span>
                      <span className="text-[8px] sm:text-[8.5px] opacity-70 tabular-nums leading-tight">
                        {folder.itemCount > 0 ? `${folder.itemCount} بیانات` : 'آرکائیو فولڈر'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <CommentsBox
                targetId={makeCommentTargetId('audio_folder', 'all_audio_folders_general')}
                targetType="audio_folder"
                targetTitle="آڈیو لائبریری اور تمام فولڈرز"
                isDark={isDark}
                lang={lang}
                onNotify={onNotify}
              />
            </div>
          )}
        </section>

        {/* 5. Compact Emerald-Green Folder-Style Footer Boxes + Developer Bar */}
        <footer
          className={`rounded-3xl border-2 border-[#d4af37]/45 p-3.5 sm:p-4 space-y-3.5 ${
            isDark
              ? 'bg-[#0b1c13] text-emerald-50'
              : 'bg-white text-[#11261b] shadow-xs'
          }`}
        >
          {/* Compact Emerald-Green Box Folders */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenTerms}
              className="khanqah-folder-card group rounded-2xl bg-[var(--kdf-primary,#064326)] hover:opacity-95 text-white border border-[var(--kdf-accent,#d4af37)]/70 p-2 flex flex-col items-center justify-center text-center gap-1 shadow-sm cursor-pointer min-h-[88px]"
            >
              <div className="khanqah-folder-icon flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ColorfulTermsIcon className="w-10 h-10" />
              </div>
              <span className="text-[10.5px] sm:text-[11px] font-bold leading-tight">
                {t.footerFolderTerms}
              </span>
              <span className="text-[8.5px] text-emerald-100/75 leading-none">
                {t.footerFolderTermsSub}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPrivacy}
              className="khanqah-folder-card group rounded-2xl bg-[var(--kdf-primary,#064326)] hover:opacity-95 text-white border border-[var(--kdf-accent,#d4af37)]/70 p-2 flex flex-col items-center justify-center text-center gap-1 shadow-sm cursor-pointer min-h-[88px]"
            >
              <div className="khanqah-folder-icon flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ColorfulPrivacyIcon className="w-10 h-10" />
              </div>
              <span className="text-[10.5px] sm:text-[11px] font-bold leading-tight">
                {t.footerFolderPrivacy}
              </span>
              <span className="text-[8.5px] text-emerald-100/75 leading-none">
                {t.footerFolderPrivacySub}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenContact}
              className="khanqah-folder-card group rounded-2xl bg-[var(--kdf-primary,#064326)] hover:opacity-95 text-white border border-[var(--kdf-accent,#d4af37)]/70 p-2 flex flex-col items-center justify-center text-center gap-1 shadow-sm cursor-pointer min-h-[88px]"
            >
              <div className="khanqah-folder-icon flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ColorfulContactIcon className="w-10 h-10" />
              </div>
              <span className="text-[10.5px] sm:text-[11px] font-bold leading-tight">
                {t.footerFolderContact}
              </span>
              <span className="text-[8.5px] text-emerald-100/75 leading-none">
                {t.footerFolderContactSub}
              </span>
            </button>
          </div>

          {/* All App Public Comments Hub Button */}
          <button
            type="button"
            onClick={() => setIsAllCommentsOpen(true)}
            className="w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-[#064326] via-[#095c34] to-[#064326] hover:brightness-110 text-white border-2 border-[#d4af37] shadow-sm flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer active:scale-[0.99] transition-all"
          >
            <MessageSquare className="w-4 h-4 text-[#d4af37] shrink-0" />
            <span>کمنٹ</span>
          </button>

          {/* Public Live Install & Archive.org Download Counter (No Play Store needed) */}
          {installStats && (
            <div
              className={`rounded-2xl border p-3 space-y-2 ${
                isDark
                  ? 'bg-[#08150e] border-[#d4af37]/30 text-emerald-50'
                  : 'bg-[#f6faf7] border-emerald-900/15 text-[#11261b]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#064326] dark:text-[#00ff99] shrink-0" />
                  <span className="text-[11.5px] font-bold text-[#064326] dark:text-[#d4af37]">
                    ایپ ڈاؤنلوڈز اور انسٹال شماریات
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={installStats.refreshStats}
                    className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    title="تازہ کریں"
                  >
                    <RotateCw
                      className={`w-3.5 h-3.5 ${installStats.isLoading ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div
                  className={`rounded-xl p-2 border ${
                    isDark ? 'bg-[#0e2318] border-[#d4af37]/20' : 'bg-white border-emerald-900/10'
                  }`}
                >
                  <div className="text-base sm:text-lg font-extrabold tabular-nums text-[#064326] dark:text-[#00ff99]">
                    {installStats.totalInstalledDevices}
                  </div>
                  <div className="text-[10px] font-bold opacity-80">انسٹال شدہ موبائلز</div>
                </div>

                <div
                  className={`rounded-xl p-2 border ${
                    isDark ? 'bg-[#0e2318] border-[#d4af37]/20' : 'bg-white border-emerald-900/10'
                  }`}
                >
                  <div className="text-base sm:text-lg font-extrabold tabular-nums text-[#8c6514] dark:text-[#d4af37]">
                    {installStats.allTimeDownloads ?? '—'}
                  </div>
                  <div className="text-[10px] font-bold opacity-80">کل APK ڈاؤنلوڈز</div>
                </div>

                <div
                  className={`rounded-xl p-2 border ${
                    isDark ? 'bg-[#0e2318] border-[#d4af37]/20' : 'bg-white border-emerald-900/10'
                  }`}
                >
                  <div className="text-base sm:text-lg font-extrabold tabular-nums text-[#064326] dark:text-emerald-200 flex items-center justify-center gap-1">
                    <Users className="w-3.5 h-3.5 opacity-75" />
                    <span>{installStats.totalWebUsers}</span>
                  </div>
                  <div className="text-[10px] font-bold opacity-80">مجموعی ڈیوائسز</div>
                </div>
              </div>

              {(installStats.last7DaysDownloads !== null ||
                installStats.last30DaysDownloads !== null) && (
                <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] opacity-75">
                  {installStats.last7DaysDownloads !== null && (
                    <span>گزشتہ 7 دن: {installStats.last7DaysDownloads}</span>
                  )}
                  {installStats.last30DaysDownloads !== null && (
                    <span>گزشتہ 30 دن: {installStats.last30DaysDownloads}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Compact Centered Social Icons + Gift App Share + Developer Bar */}
          <div className="pt-2.5 border-t border-emerald-900/10 dark:border-white/10 text-center text-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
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

              <a
                href={getAppGiftWhatsAppShareUrl()}
                target="_blank"
                rel="noreferrer"
                onClick={() => onNotify(t.giftShareToast)}
                className="py-2 px-3.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 border border-[#d4af37]/60 shadow-xs transition-all active:scale-95"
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
                    ? 'bg-[#0e291b] border-[#25D366]/50 text-[#00ff99] hover:bg-[#25D366] hover:text-white'
                    : 'bg-[#ebf2ee] border-[#25D366]/50 text-[#064326] hover:bg-[#25D366] hover:text-white'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.devCtaBtn}</span>
              </a>
            </div>

            <div className="space-y-1">
              <p className="font-bold text-[#064326] dark:text-[#d4af37]">
                {t.copyrightLine}
              </p>
              <a
                href={DEVELOPER_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                dir="ltr"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium hover:text-[#25D366] transition-colors cursor-pointer"
                title="WhatsApp"
              >
                <span className="opacity-75">Developed by</span>
                <b className="text-[#064326] dark:text-[#00ff99] underline decoration-[#d4af37]/70 underline-offset-4">
                  Abu-HamadGrfx
                </b>
              </a>
            </div>
          </div>
        </footer>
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
        hijriDate={prayerData?.hijriDate}
      />

      {/* Smart Location Fallback & Worldwide City Selector */}
      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        failureReason={locationFailureReason}
        currentCityLabel={
          userLocation.mode === 'auto'
            ? prayerData?.locationLabel || userLocation.cityName || 'موجودہ لوکیشن'
            : 'بنوں و مضافات'
        }
        onSelectCoordinates={async (lat, lng, cityName) => {
          const resolvedName = await refreshCoordsPrayerTimes(lat, lng, cityName);
          setLocationFailureReason(null);
          onNotify(`📍 لوکیشن سیٹ ہو گئی: ${resolvedName}`);
        }}
        onRetryGps={() => handleDetectGpsLocation(true)}
        onSelectBannuPermanent={handleUseBannuOnHome}
        isDark={isDark}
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
