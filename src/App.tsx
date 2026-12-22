import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  X,
  Smartphone,
  Download,
  RefreshCw,
  AlertTriangle,
  Bell,
} from 'lucide-react';
import { Header } from './components/Header';
import { SmartSearchBar } from './components/SmartSearchBar';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { SmartDashboardHome } from './components/SmartDashboardHome';
import { WebViewContainer } from './components/WebViewContainer';
import { AudioLibraryView } from './components/AudioLibraryView';
import { BooksLibraryView } from './components/BooksLibraryView';
import { NewsUpdatesView } from './components/NewsUpdatesView';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { FloatingSocialAndWhatsApp } from './components/FloatingSocialAndWhatsApp';
import { BottomQuickBar } from './components/BottomQuickBar';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import {
  IntroKhanqahModal,
  IntroSheikhModal,
  ContactModal,
  AboutAppModal,
  WhatsAppGroupsModal,
  DonationModal,
  TermsModal,
  PrivacyPolicyModal,
  ExitAppConfirmModal,
} from './components/Modals';
import { MoreAppsModal } from './components/MoreAppsModal';
import { AppFeaturesModal } from './components/AppFeaturesModal';
import { OFFICIAL_WEBSITE_URL, HAFTAWAR_BAYANAT_URL } from './data/appConfig';
import { BayanItem } from './data/bayanatData';
import {
  BookItem,
  useArchiveBayanat,
  useArchiveBooks,
  useArchiveNewsPosters,
  getTimestampMsFromMtime,
  getBayanTimestampMs,
  isTimestampNew,
  isBayanNew,
  isBookNew,
} from './utils/archiveService';
import { useBloggerTabs } from './utils/bloggerService';
import { useAppInstallStats } from './utils/installStatsService';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  LANG_STORAGE_KEY,
  isValidAppLanguage,
  getDir,
  UI_STRINGS,
  getAppExtraStrings,
  pickLocalizedText,
} from './data/translations';
import {
  PrayerCache,
  PRAYER_CACHE_KEY,
  JamaatKey,
  JamaatScheduleItem,
  computeOfflineFallbackPrayerCache,
} from './utils/prayerEngine';
import {
  loadCachedKhanqahSchedule,
  loadCachedTickerMessage,
  subscribeKhanqahSchedule,
  fetchKhanqahScheduleFromGitHubHtml,
} from './utils/khanqahScheduleService';
import {
  DisplayModePreference,
  loadDisplayModePreference,
  saveDisplayModePreference,
  resolveIsDarkForMode,
  startAmbientLightWatcher,
} from './utils/displayModeService';
import {
  getAndroidBridge,
  isRunningInNativeApk,
  syncAutoSilentFromAppBoot,
} from './utils/nativeAutoSilent';
import {
  IslamicThemePalette,
  loadLocalThemeOverride,
  saveLocalThemeOverride,
  loadCachedRemoteTheme,
  getThemePaletteById,
  fetchKhanqahRemoteTheme,
  applyIslamicThemeToDocument,
} from './utils/themeService';
import {
  useOfflineStatus,
  saveOfflineMetadataSnapshot,
} from './utils/offlineManager';
import { DownloadPopupEventDetail } from './utils/downloadHelper';
import {
  BroadcastMessage,
  subscribeLatestBroadcast,
  markBroadcastSeen,
} from './utils/broadcastService';

const AutoSilentModal = lazy(() =>
  import('./components/AutoSilentModal').then((m) => ({ default: m.AutoSilentModal }))
);
const SafeMobileModal = lazy(() =>
  import('./components/SafeMobileModal').then((m) => ({ default: m.SafeMobileModal }))
);
const OfflineManagerModal = lazy(() =>
  import('./components/OfflineManagerModal').then((m) => ({ default: m.OfflineManagerModal }))
);

type ActiveView = 'dashboard' | 'library' | 'books' | 'news' | 'webview';

interface ApkUpdateInfo {
  versionName?: string;
  versionCode?: number;
  notes?: string;
  available?: boolean;
}

interface ApkDownloadProgress {
  progress: number;
  status: 'idle' | 'downloading' | 'installing' | 'error';
}

declare global {
  interface Window {
    __kdfHandleNativeBack?: () => void;
  }
}

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [currentUrl, setCurrentUrl] = useState<string>(OFFICIAL_WEBSITE_URL);
  const [selectedFolderId, setSelectedFolderId] = useState<string | undefined>(undefined);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  const [lang, setLang] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (isValidAppLanguage(saved)) return saved;
    } catch {}
    return DEFAULT_LANGUAGE;
  });

  const [displayMode, setDisplayMode] = useState<DisplayModePreference>(() =>
    loadDisplayModePreference()
  );
  const [ambientLux, setAmbientLux] = useState<number | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() =>
    resolveIsDarkForMode(loadDisplayModePreference(), null)
  );

  const [themeOverride, setThemeOverride] = useState<string>(() => loadLocalThemeOverride());
  const [remoteTheme, setRemoteTheme] = useState<IslamicThemePalette>(() =>
    loadCachedRemoteTheme()
  );

  // Navigation & Modal states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isIntroKhanqahOpen, setIsIntroKhanqahOpen] = useState(false);
  const [isIntroSheikhOpen, setIsIntroSheikhOpen] = useState(false);
  const [isWhatsAppGroupsOpen, setIsWhatsAppGroupsOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isAppFeaturesOpen, setIsAppFeaturesOpen] = useState(false);
  const [isMoreAppsOpen, setIsMoreAppsOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [isAutoSilentOpen, setIsAutoSilentOpen] = useState(false);
  const [isSafeMobileOpen, setIsSafeMobileOpen] = useState(false);
  const [isOfflineManagerOpen, setIsOfflineManagerOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [isApkReplaceGuideOpen, setIsApkReplaceGuideOpen] = useState(false);

  // Audio player & notification states
  const [currentBayan, setCurrentBayan] = useState<BayanItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [downloadPopup, setDownloadPopup] = useState<DownloadPopupEventDetail | null>(null);
  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastMessage | null>(null);

  // Native APK OTA update state
  const [apkUpdateInfo, setApkUpdateInfo] = useState<ApkUpdateInfo | null>(null);
  const [apkDownloadProgress, setApkDownloadProgress] = useState<ApkDownloadProgress>({
    progress: 0,
    status: 'idle',
  });

  // Schedule & prayer cache state
  const [cachedKhanqahSchedule, setCachedKhanqahSchedule] = useState<
    Record<JamaatKey, JamaatScheduleItem>
  >(() => loadCachedKhanqahSchedule());
  const [cachedPrayerData, setCachedPrayerData] = useState<PrayerCache | null>(() => {
    try {
      const raw = localStorage.getItem(PRAYER_CACHE_KEY);
      if (raw) return JSON.parse(raw) as PrayerCache;
    } catch {}
    return computeOfflineFallbackPrayerCache();
  });

  // Data hooks
  const {
    bayanat,
    archiveFolders,
    isSyncingArchive,
    syncArchive,
  } = useArchiveBayanat();
  const {
    books,
    isSyncingBooks,
    syncBooks,
  } = useArchiveBooks();
  const {
    posters,
    isSyncingPosters,
    syncPosters,
  } = useArchiveNewsPosters();
  const {
    tabs: bloggerTabs,
    isRefreshing: isRefreshingBlogger,
    refreshPosts: refreshBloggerPosts,
  } = useBloggerTabs();
  const installStats = useAppInstallStats();
  const offlineStatus = useOfflineStatus();

  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);

  const showNotification = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // Language persistence & document dir/lang sync
  const handleChangeLang = useCallback((nextLang: AppLanguage) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  // Display mode + ambient light watcher + dark class resolution
  useEffect(() => {
    const resolved = resolveIsDarkForMode(displayMode, ambientLux);
    setIsDark(resolved);
    document.documentElement.classList.toggle('dark', resolved);
  }, [displayMode, ambientLux]);

  useEffect(() => {
    if (displayMode !== 'auto') return;
    const handle = startAmbientLightWatcher((lux) => {
      setAmbientLux(lux);
    });
    const timer = window.setInterval(() => {
      setIsDark(resolveIsDarkForMode('auto', ambientLux));
    }, 60_000);
    return () => {
      handle?.stop();
      window.clearInterval(timer);
    };
  }, [displayMode, ambientLux]);

  const handleSelectDisplayMode = useCallback((mode: DisplayModePreference) => {
    setDisplayMode(mode);
    saveDisplayModePreference(mode);
  }, []);

  const handleToggleTheme = useCallback(() => {
    const next: DisplayModePreference = isDark ? 'light' : 'dark';
    setDisplayMode(next);
    saveDisplayModePreference(next);
  }, [isDark]);

  // Islamic Theme Palette application & remote fetch
  const activeTheme: IslamicThemePalette =
    themeOverride && themeOverride !== 'auto'
      ? getThemePaletteById(themeOverride)
      : remoteTheme;

  useEffect(() => {
    applyIslamicThemeToDocument(activeTheme, isDark);
  }, [activeTheme, isDark]);

  useEffect(() => {
    fetchKhanqahRemoteTheme()
      .then((fetched) => {
        if (fetched) setRemoteTheme(fetched);
      })
      .catch(() => {});
  }, []);

  const handleChangeThemeOverride = useCallback((id: string) => {
    setThemeOverride(id);
    saveLocalThemeOverride(id);
  }, []);

  // Keep offline metadata snapshot fresh
  useEffect(() => {
    saveOfflineMetadataSnapshot({
      savedAt: Date.now(),
      bayanatCount: bayanat.length,
      booksCount: books.length,
      postersCount: posters.length,
      tickerMessage: loadCachedTickerMessage(),
    });
  }, [bayanat.length, books.length, posters.length]);

  // Subscribe to official Khanqah schedule & auto-sync on boot, resume, and internet reconnect
  useEffect(() => {
    const syncRemoteNow = () => {
      fetchKhanqahScheduleFromGitHubHtml()
        .then((sched) => {
          if (sched) {
            setCachedKhanqahSchedule(sched);
          }
        })
        .catch(() => {});
      fetchKhanqahRemoteTheme()
        .then((remote) => {
          if (remote && loadLocalThemeOverride() === 'auto') {
            applyIslamicThemeToDocument(remote, resolveIsDarkForMode(loadDisplayModePreference()));
          }
        })
        .catch(() => {});
      const bridge = getAndroidBridge();
      bridge?.checkLiveUpdate?.();
      bridge?.checkApkUpdate?.();
    };

    const unsub = subscribeKhanqahSchedule((sched) => {
      setCachedKhanqahSchedule(sched);
    });
    syncRemoteNow();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncRemoteNow();
    };
    window.addEventListener('online', syncRemoteNow);
    window.addEventListener('kdf-network-online', syncRemoteNow);
    window.addEventListener('kdf-native-resume', syncRemoteNow);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      unsub();
      window.removeEventListener('online', syncRemoteNow);
      window.removeEventListener('kdf-network-online', syncRemoteNow);
      window.removeEventListener('kdf-native-resume', syncRemoteNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const onPrayerUpdate = () => {
      try {
        const raw = localStorage.getItem(PRAYER_CACHE_KEY);
        if (raw) setCachedPrayerData(JSON.parse(raw) as PrayerCache);
      } catch {}
    };
    window.addEventListener('storage', onPrayerUpdate);
    return () => window.removeEventListener('storage', onPrayerUpdate);
  }, []);

  useEffect(() => {
    if (isRunningInNativeApk()) {
      syncAutoSilentFromAppBoot(cachedKhanqahSchedule, cachedPrayerData);
    }
  }, [cachedKhanqahSchedule, cachedPrayerData]);

  // Listen for download popup notifications & APK update events
  useEffect(() => {
    const onDownloadPopup = (e: Event) => {
      const custom = e as CustomEvent<DownloadPopupEventDetail>;
      if (custom.detail) {
        setDownloadPopup(custom.detail);
      }
    };
    const onApkUpdateAvailable = (e: Event) => {
      const custom = e as CustomEvent<ApkUpdateInfo>;
      if (custom.detail && custom.detail.available !== false) {
        setApkUpdateInfo(custom.detail);
      }
    };
    const onApkDownloadProgress = (e: Event) => {
      const custom = e as CustomEvent<ApkDownloadProgress>;
      if (custom.detail) {
        setApkDownloadProgress(custom.detail);
      }
    };

    window.addEventListener('kdf-download-popup', onDownloadPopup);
    window.addEventListener('kdf-apk-update-available', onApkUpdateAvailable);
    window.addEventListener('kdf-apk-download-progress', onApkDownloadProgress);

    return () => {
      window.removeEventListener('kdf-download-popup', onDownloadPopup);
      window.removeEventListener('kdf-apk-update-available', onApkUpdateAvailable);
      window.removeEventListener('kdf-apk-download-progress', onApkDownloadProgress);
    };
  }, []);

  // Live official Khanqah Darul Falah broadcast notification listener
  useEffect(() => {
    const unsub = subscribeLatestBroadcast((broadcast) => {
      setActiveBroadcast(broadcast);
    });
    return () => {
      try {
        unsub();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  // Navigation handlers
  const handleGoHome = useCallback(() => {
    setSelectedFolderId(undefined);
    setSelectedBookId(null);
    setActiveView('dashboard');
  }, []);

  const handleOpenLibrary = useCallback(() => {
    setSelectedFolderId(undefined);
    setActiveView('library');
  }, []);

  const handleOpenLibraryFolder = useCallback((folderId: string) => {
    setSelectedFolderId(folderId);
    setActiveView('library');
  }, []);

  const handleOpenBooks = useCallback(() => {
    setSelectedBookId(null);
    setActiveView('books');
  }, []);

  const handleOpenBookReader = useCallback((book: BookItem) => {
    setSelectedBookId(book.id);
    setActiveView('books');
  }, []);

  const handleOpenNews = useCallback(() => {
    setActiveView('news');
  }, []);

  const handleOpenUrl = useCallback((url: string) => {
    setCurrentUrl(url);
    setActiveView('webview');
  }, []);

  const handleDismissBroadcast = useCallback(() => {
    if (activeBroadcast?.broadcastId) {
      markBroadcastSeen(activeBroadcast.broadcastId);
    }
    setActiveBroadcast(null);
  }, [activeBroadcast]);

  const broadcastDisplay = useMemo(() => {
    if (!activeBroadcast) return null;

    // Strip any raw Archive.org / GitHub / HTTPS links from the in-app notification text
    const cleanedMessage = activeBroadcast.message
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/[:：]\s*$/gm, '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line !== '/-/')
      .join('\n')
      .trim();

    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const isFreshBroadcast =
      activeBroadcast.createdAtMs > 0 && Date.now() - activeBroadcast.createdAtMs <= SEVEN_DAYS_MS;

    let itemTitle = '';
    let itemTypeLabel = '';
    let isNew = isFreshBroadcast;
    let latestBook: BookItem | null = null;

    if (activeBroadcast.category === 'bayan' && bayanat.length > 0) {
      const pool = activeBroadcast.folderId
        ? bayanat.filter((b) => b.collectionId === activeBroadcast.folderId)
        : bayanat;
      const list = pool.length > 0 ? pool : bayanat;
      const newest = [...list].sort((a, b) => getBayanTimestampMs(b) - getBayanTimestampMs(a))[0];
      if (newest) {
        itemTitle = newest.urduTitle || newest.title || '';
        itemTypeLabel = pickLocalizedText(lang, 'تازہ بیان', 'Latest Bayan');
        if (isBayanNew(newest)) isNew = true;
      }
    } else if (activeBroadcast.category === 'book' && books.length > 0) {
      const newest = [...books].sort(
        (a, b) => getTimestampMsFromMtime(b.mtime) - getTimestampMsFromMtime(a.mtime)
      )[0];
      if (newest) {
        itemTitle = newest.urduTitle || newest.title || '';
        itemTypeLabel = pickLocalizedText(lang, 'تازہ کتاب', 'Latest Book');
        latestBook = newest;
        if (isBookNew(newest)) isNew = true;
      }
    } else if (activeBroadcast.category === 'poster' && posters.length > 0) {
      const newest = [...posters].sort(
        (a, b) => getTimestampMsFromMtime(b.mtime) - getTimestampMsFromMtime(a.mtime)
      )[0];
      if (newest) {
        itemTitle = newest.title || '';
        itemTypeLabel = pickLocalizedText(lang, 'تازہ اشتہار', 'Latest Poster');
        if (isTimestampNew(newest.mtime)) isNew = true;
      }
    }

    return {
      cleanedMessage: cleanedMessage || activeBroadcast.title,
      itemTitle,
      itemTypeLabel,
      isNew,
      latestBook,
    };
  }, [activeBroadcast, bayanat, books, posters, lang]);

  const handleOpenBroadcastTarget = useCallback(() => {
    if (!activeBroadcast) return;
    markBroadcastSeen(activeBroadcast.broadcastId);
    const target = activeBroadcast;
    const matchedBook = broadcastDisplay?.latestBook || null;
    setActiveBroadcast(null);
    if (target.category === 'bayan') {
      if (target.folderId) {
        handleOpenLibraryFolder(target.folderId);
      } else {
        handleOpenLibrary();
      }
    } else if (target.category === 'book') {
      if (matchedBook) {
        handleOpenBookReader(matchedBook);
      } else {
        handleOpenBooks();
      }
    } else if (target.category === 'poster') {
      handleOpenNews();
    } else {
      handleGoHome();
    }
  }, [
    activeBroadcast,
    broadcastDisplay,
    handleOpenLibraryFolder,
    handleOpenLibrary,
    handleOpenBookReader,
    handleOpenBooks,
    handleOpenNews,
    handleGoHome,
  ]);

  const handleRefreshAll = useCallback(() => {
    syncArchive();
    syncBooks(showNotification);
    syncPosters(showNotification);
    refreshBloggerPosts(showNotification);
    showNotification(
      pickLocalizedText(
        lang,
        'تازہ ترین بیانات، کتب اور اعلانات اپڈیٹ ہو رہے ہیں...',
        'Refreshing latest bayanat, books, and announcements...'
      )
    );
  }, [syncArchive, syncBooks, syncPosters, refreshBloggerPosts, lang, showNotification]);

  // Hardware back button handler for Native Android WebView
  const handleNativeBackPress = useCallback(() => {
    const interceptEvent = new CustomEvent('kdf-back-intercept', {
      cancelable: true,
    });
    const notCancelled = window.dispatchEvent(interceptEvent);
    if (!notCancelled) return;

    if (downloadPopup) {
      setDownloadPopup(null);
      return;
    }
    if (isApkReplaceGuideOpen) {
      setIsApkReplaceGuideOpen(false);
      return;
    }
    if (isExitConfirmOpen) {
      setIsExitConfirmOpen(false);
      return;
    }
    if (isSearchOpen) {
      setIsSearchOpen(false);
      return;
    }
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
      return;
    }
    if (isIntroKhanqahOpen) {
      setIsIntroKhanqahOpen(false);
      return;
    }
    if (isIntroSheikhOpen) {
      setIsIntroSheikhOpen(false);
      return;
    }
    if (isWhatsAppGroupsOpen) {
      setIsWhatsAppGroupsOpen(false);
      return;
    }
    if (isContactOpen) {
      setIsContactOpen(false);
      return;
    }
    if (isAboutOpen) {
      setIsAboutOpen(false);
      return;
    }
    if (isAppFeaturesOpen) {
      setIsAppFeaturesOpen(false);
      return;
    }
    if (isMoreAppsOpen) {
      setIsMoreAppsOpen(false);
      return;
    }
    if (isTermsOpen) {
      setIsTermsOpen(false);
      return;
    }
    if (isPrivacyOpen) {
      setIsPrivacyOpen(false);
      return;
    }
    if (isDonationOpen) {
      setIsDonationOpen(false);
      return;
    }
    if (isAutoSilentOpen) {
      setIsAutoSilentOpen(false);
      return;
    }
    if (isSafeMobileOpen) {
      setIsSafeMobileOpen(false);
      return;
    }
    if (isOfflineManagerOpen) {
      setIsOfflineManagerOpen(false);
      return;
    }

    if (activeView !== 'dashboard') {
      handleGoHome();
      return;
    }

    setIsExitConfirmOpen(true);
  }, [
    activeView,
    downloadPopup,
    isApkReplaceGuideOpen,
    isExitConfirmOpen,
    isSearchOpen,
    isDrawerOpen,
    isIntroKhanqahOpen,
    isIntroSheikhOpen,
    isWhatsAppGroupsOpen,
    isContactOpen,
    isAboutOpen,
    isAppFeaturesOpen,
    isMoreAppsOpen,
    isTermsOpen,
    isPrivacyOpen,
    isDonationOpen,
    isAutoSilentOpen,
    isSafeMobileOpen,
    isOfflineManagerOpen,
    handleGoHome,
  ]);

  useEffect(() => {
    window.__kdfHandleNativeBack = handleNativeBackPress;
    return () => {
      delete window.__kdfHandleNativeBack;
    };
  }, [handleNativeBackPress]);

  const handleStayHomeFromExit = useCallback(() => {
    setIsExitConfirmOpen(false);
    handleGoHome();
  }, [handleGoHome]);

  const handleConfirmExitApp = useCallback(() => {
    setIsExitConfirmOpen(false);
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.exitApp === 'function') {
      bridge.exitApp();
    } else {
      window.history.back();
    }
  }, []);

  const isAnySyncing =
    isSyncingArchive || isSyncingBooks || isSyncingPosters || isRefreshingBlogger;
  const hasAnyModalOpen =
    isDrawerOpen ||
    isSearchOpen ||
    isIntroKhanqahOpen ||
    isIntroSheikhOpen ||
    isWhatsAppGroupsOpen ||
    isContactOpen ||
    isAboutOpen ||
    isAppFeaturesOpen ||
    isMoreAppsOpen ||
    isTermsOpen ||
    isPrivacyOpen ||
    isDonationOpen ||
    isAutoSilentOpen ||
    isSafeMobileOpen ||
    isOfflineManagerOpen ||
    isExitConfirmOpen ||
    isApkReplaceGuideOpen;

  return (
    <div
      dir={dir}
      className={`min-h-screen flex flex-col font-lalezar transition-colors duration-200 ${
        isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f4f7f6] text-[#09150f]'
      }`}
    >
      {/* Top App Header */}
      <Header
        onToggleMenu={() => setIsDrawerOpen((prev) => !prev)}
        onToggleSearch={() => setIsSearchOpen((prev) => !prev)}
        isSearchOpen={isSearchOpen}
        isDark={isDark}
        displayMode={displayMode}
        onToggleTheme={handleToggleTheme}
        isDashboard={activeView === 'dashboard'}
        onGoHome={handleGoHome}
        lang={lang}
        onChangeLang={handleChangeLang}
        onRefresh={handleRefreshAll}
        isRefreshing={isAnySyncing}
        onOpenOfflineManager={() => setIsOfflineManagerOpen(true)}
        isOfflineActive={offlineStatus.isOfflineActive}
      />

      {/* Official Admin Broadcast Notification Banner */}
      {activeBroadcast && broadcastDisplay && (
        <div
          role="alert"
          className={`px-3 py-2.5 border-b shadow-sm ${
            isDark
              ? 'bg-gradient-to-r from-[#063820] via-[#0a4a2b] to-[#063820] border-[#F5B942]/55 text-[#f0faf4]'
              : 'bg-gradient-to-r from-[#064326] via-[#0b5a34] to-[#064326] border-[#C49A45]/70 text-[#fefdf9]'
          }`}
        >
          <div className="max-w-5xl mx-auto flex items-start gap-2.5">
            <div className="relative w-8 h-8 rounded-full bg-[#F5B942]/20 border border-[#F5B942]/60 flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="w-4 h-4 text-[#F5B942]" />
              {broadcastDisplay.isNew && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-[#064326] animate-pulse" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {broadcastDisplay.isNew && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-red-600 text-white text-[9.5px] font-black tracking-wide leading-none">
                    {pickLocalizedText(lang, 'NEW نیا', 'NEW')}
                  </span>
                )}
                <span className="text-[13px] font-extrabold text-[#F5B942] leading-snug">
                  {activeBroadcast.title}
                </span>
              </div>
              {broadcastDisplay.itemTitle && (
                <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-[#042b18]/80 border border-[#F5B942]/40 text-[12px] text-[#fefdf9] font-bold leading-snug">
                  <span className="text-[#F5B942]">{broadcastDisplay.itemTypeLabel}: </span>
                  <span>«{broadcastDisplay.itemTitle}»</span>
                </div>
              )}
              <p className="text-[12px] leading-relaxed text-[#f0faf4]/95 whitespace-pre-line mt-1">
                {broadcastDisplay.cleanedMessage}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={handleOpenBroadcastTarget}
                  className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] text-[11.5px] font-extrabold shadow-xs cursor-pointer"
                >
                  {activeBroadcast.category === 'bayan'
                    ? pickLocalizedText(lang, 'فولڈر کھولیں', 'Open Folder')
                    : activeBroadcast.category === 'book'
                      ? pickLocalizedText(lang, 'کتاب کھولیں', 'Open Book')
                      : activeBroadcast.category === 'poster'
                        ? pickLocalizedText(lang, 'اشتہار دیکھیں', 'View Poster')
                        : pickLocalizedText(lang, 'اوقاتِ نماز دیکھیں', 'View Timings')}
                </button>
                <button
                  type="button"
                  onClick={handleDismissBroadcast}
                  className="px-2.5 py-1 rounded-lg border border-[#F5B942]/45 text-[#f0faf4] text-[11px] font-bold hover:bg-white/10 cursor-pointer"
                >
                  {pickLocalizedText(lang, 'بند کریں', 'Dismiss')}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissBroadcast}
              className="p-1 rounded-lg text-[#f0faf4]/80 hover:text-white cursor-pointer shrink-0"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Native Android APK OTA Update Banner */}
      {apkUpdateInfo && (
        <div
          className={`px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
            isDark
              ? 'bg-[#0c2317] border-[#F5B942]/45 text-[#f0faf4]'
              : 'bg-[#fef7e6] border-[#C49A45]/50 text-[#09150f]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#F5B942] shrink-0" />
            <span>
              {pickLocalizedText(
                lang,
                `نیا اینڈرائڈ ایپ ورژن (${apkUpdateInfo.versionName || 'نیا اپڈیٹ'}) دستیاب ہے`,
                `New Android App Update (${apkUpdateInfo.versionName || 'Latest'}) is available`
              )}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {apkDownloadProgress.status === 'downloading' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#064326] text-[#F5B942] border border-[#C49A45]/50">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                {apkDownloadProgress.progress}%
              </span>
            ) : (
              <button
                type="button"
                onClick={() => getAndroidBridge()?.downloadAndInstallApkUpdate?.()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] font-extrabold shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {pickLocalizedText(lang, 'ابھی اپڈیٹ کریں', 'Update Now')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsApkReplaceGuideOpen(true)}
              className="px-2 py-1 rounded-lg border border-[#C49A45]/50 text-[#C49A45] hover:bg-[#C49A45]/10 cursor-pointer"
            >
              {pickLocalizedText(lang, 'انسٹال مسئلہ؟', 'Help')}
            </button>
            <button
              type="button"
              onClick={() => setApkUpdateInfo(null)}
              className="p-1 rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Smart Unified Search Modal */}
      <SmartSearchBar
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigateUrl={handleOpenUrl}
        onPlayAudio={(bayan) => setCurrentBayan(bayan)}
        onOpenBookReader={handleOpenBookReader}
        onOpenNews={handleOpenNews}
        onOpenLibraryFolder={handleOpenLibraryFolder}
        onNotify={showNotification}
        isDark={isDark}
        bayanatList={bayanat}
        booksList={books}
        postersList={posters}
        bloggerTabs={bloggerTabs}
        lang={lang}
      />

      {/* Side Hamburger Drawer */}
      <HamburgerDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onGoHome={handleGoHome}
        onOpenIntroKhanqah={() => setIsIntroKhanqahOpen(true)}
        onOpenIntroSheikh={() => setIsIntroSheikhOpen(true)}
        onOpenAllBayanat={handleOpenLibrary}
        onOpenIslahiBayanat={() => handleOpenUrl(HAFTAWAR_BAYANAT_URL)}
        onOpenBooks={handleOpenBooks}
        onOpenNews={handleOpenNews}
        onOpenUrl={handleOpenUrl}
        onOpenWhatsAppGroups={() => setIsWhatsAppGroupsOpen(true)}
        onOpenDonations={() => setIsDonationOpen(true)}
        onOpenAutoSilent={() => setIsAutoSilentOpen(true)}
        onOpenSafeMobile={() => setIsSafeMobileOpen(true)}
        onOpenContact={() => setIsContactOpen(true)}
        onOpenWebsite={() => handleOpenUrl(OFFICIAL_WEBSITE_URL)}
        onOpenTerms={() => setIsTermsOpen(true)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenAppFeatures={() => setIsAppFeaturesOpen(true)}
        onOpenMoreApps={() => setIsMoreAppsOpen(true)}
        onChangeLang={handleChangeLang}
        onNotify={showNotification}
        isDark={isDark}
        displayMode={displayMode}
        onSelectDisplayMode={handleSelectDisplayMode}
        onToggleTheme={handleToggleTheme}
        onRefreshBlogger={handleRefreshAll}
        isRefreshingBlogger={isAnySyncing}
        lang={lang}
        themeOverride={themeOverride}
        remoteTheme={remoteTheme}
        onChangeThemeOverride={handleChangeThemeOverride}
        onOpenOfflineManager={() => setIsOfflineManagerOpen(true)}
        isOfflineActive={offlineStatus.isOfflineActive}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 relative pb-20">
        {activeView === 'dashboard' && (
          <SmartDashboardHome
            isDark={isDark}
            lang={lang}
            bayanatList={bayanat}
            booksList={books}
            booksCount={books.length}
            postersList={posters}
            postersCount={posters.length}
            archiveFolders={archiveFolders}
            onRefreshBlogger={handleRefreshAll}
            isRefreshingBlogger={isAnySyncing}
            onOpenLibrary={handleOpenLibrary}
            onOpenLibraryFolder={handleOpenLibraryFolder}
            onOpenBooks={handleOpenBooks}
            onOpenBookReader={handleOpenBookReader}
            onOpenNews={handleOpenNews}
            onOpenWhatsAppGroups={() => setIsWhatsAppGroupsOpen(true)}
            onOpenIntroKhanqah={() => setIsIntroKhanqahOpen(true)}
            onOpenIntroSheikh={() => setIsIntroSheikhOpen(true)}
            onOpenContact={() => setIsContactOpen(true)}
            onOpenTerms={() => setIsTermsOpen(true)}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            onPlayAudio={(bayan) => setCurrentBayan(bayan)}
            onNotify={showNotification}
            currentPlayingBayanId={currentBayan?.id || null}
            installStats={installStats}
          />
        )}

        {activeView === 'library' && (
          <AudioLibraryView
            onPlayAudio={(bayan) => setCurrentBayan(bayan)}
            onPauseFloatingAudio={() => setCurrentBayan(null)}
            onNotify={showNotification}
            onNavigateUrl={handleOpenUrl}
            onSwitchToWebView={() => handleOpenUrl(OFFICIAL_WEBSITE_URL)}
            onGoHome={handleGoHome}
            isDark={isDark}
            currentPlayingBayanId={currentBayan?.id || null}
            bayanatList={bayanat}
            archiveFolders={archiveFolders}
            initialFolderId={selectedFolderId}
            lang={lang}
          />
        )}

        {activeView === 'books' && (
          <BooksLibraryView
            books={books}
            isSyncing={isSyncingBooks}
            onRefreshBooks={() => syncBooks(showNotification)}
            onGoHome={handleGoHome}
            onNotify={showNotification}
            isDark={isDark}
            lang={lang}
            initialBookId={selectedBookId}
            onClearInitialBook={() => setSelectedBookId(null)}
          />
        )}

        {activeView === 'news' && (
          <NewsUpdatesView
            posters={posters}
            isSyncing={isSyncingPosters}
            onRefreshPosters={() => syncPosters(showNotification)}
            onGoHome={handleGoHome}
            onNotify={showNotification}
            isDark={isDark}
            lang={lang}
          />
        )}

        {activeView === 'webview' && (
          <WebViewContainer
            currentUrl={currentUrl}
            onUrlChange={setCurrentUrl}
            onBackRequest={handleGoHome}
            onGoHome={handleGoHome}
            isDark={isDark}
          />
        )}
      </main>

      {/* PWA Install Prompt Banner */}
      <PWAInstallBanner isDark={isDark} onNotify={showNotification} lang={lang} />

      {/* Bottom Fixed Quick Action Bar */}
      <BottomQuickBar
        isDark={isDark}
        lang={lang}
        onOpenDonations={() => setIsDonationOpen(true)}
        onOpenAutoSilent={() => setIsAutoSilentOpen(true)}
        onOpenSafeMobile={() => setIsSafeMobileOpen(true)}
        onOpenOfflineManager={() => setIsOfflineManagerOpen(true)}
        isOfflineActive={offlineStatus.isOfflineActive}
      />

      {/* Floating WhatsApp & Social Quick Dial */}
      <FloatingSocialAndWhatsApp
        hasActiveAudio={Boolean(currentBayan)}
        hideOverlays={hasAnyModalOpen}
        onOpenWebsiteInApp={handleOpenUrl}
        lang={lang}
      />

      {/* Global Floating Audio Player */}
      <AudioPlayerBar
        currentBayan={currentBayan}
        onClose={() => setCurrentBayan(null)}
        onNotify={showNotification}
        isDark={isDark}
        lang={lang}
      />

      {/* Information & Feature Modals */}
      <IntroKhanqahModal
        isOpen={isIntroKhanqahOpen}
        onClose={() => setIsIntroKhanqahOpen(false)}
        isDark={isDark}
        lang={lang}
      />
      <IntroSheikhModal
        isOpen={isIntroSheikhOpen}
        onClose={() => setIsIntroSheikhOpen(false)}
        isDark={isDark}
        lang={lang}
      />
      <WhatsAppGroupsModal
        isOpen={isWhatsAppGroupsOpen}
        onClose={() => setIsWhatsAppGroupsOpen(false)}
        isDark={isDark}
        lang={lang}
      />
      <ContactModal
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        isDark={isDark}
        lang={lang}
        onOpenWhatsAppGroups={() => {
          setIsContactOpen(false);
          setIsWhatsAppGroupsOpen(true);
        }}
      />
      <AboutAppModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        isDark={isDark}
        lang={lang}
        installStats={installStats}
      />
      <AppFeaturesModal
        isOpen={isAppFeaturesOpen}
        onClose={() => setIsAppFeaturesOpen(false)}
        isDark={isDark}
        lang={lang}
      />
      <MoreAppsModal
        isOpen={isMoreAppsOpen}
        onClose={() => setIsMoreAppsOpen(false)}
        isDark={isDark}
        lang={lang}
        onNotify={showNotification}
      />
      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        isDark={isDark}
        lang={lang}
      />
      <PrivacyPolicyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        isDark={isDark}
        lang={lang}
      />
      <DonationModal
        isOpen={isDonationOpen}
        onClose={() => setIsDonationOpen(false)}
        isDark={isDark}
        lang={lang}
        onNotify={showNotification}
      />

      <Suspense fallback={null}>
        {isAutoSilentOpen && (
          <AutoSilentModal
            isOpen={isAutoSilentOpen}
            onClose={() => setIsAutoSilentOpen(false)}
            isDark={isDark}
            lang={lang}
            officialSchedule={cachedKhanqahSchedule}
            prayerData={cachedPrayerData}
            onNotify={showNotification}
          />
        )}
        {isSafeMobileOpen && (
          <SafeMobileModal
            isOpen={isSafeMobileOpen}
            onClose={() => setIsSafeMobileOpen(false)}
            isDark={isDark}
            lang={lang}
            onNotify={showNotification}
          />
        )}
        {isOfflineManagerOpen && (
          <OfflineManagerModal
            isOpen={isOfflineManagerOpen}
            onClose={() => setIsOfflineManagerOpen(false)}
            isDark={isDark}
            lang={lang}
            bayanat={bayanat}
            books={books}
            posters={posters}
            folders={archiveFolders}
            tickerMessage={loadCachedTickerMessage()}
            onNotify={showNotification}
          />
        )}
      </Suspense>

      <ExitAppConfirmModal
        isOpen={isExitConfirmOpen}
        onStayHome={handleStayHomeFromExit}
        onConfirmExit={handleConfirmExitApp}
        isDark={isDark}
        lang={lang}
      />

      {/* Android APK Conflict / Replace Guide Modal */}
      {isApkReplaceGuideOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          dir={dir}
          onClick={() => setIsApkReplaceGuideOpen(false)}
        >
          <div
            className={`w-full max-w-md rounded-2xl border-2 border-[#C49A45] shadow-2xl overflow-hidden ${
              isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#09150f]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-4 py-3 border-b border-[#C49A45]/40 flex items-center justify-between ${
                isDark ? 'bg-[#0c2317]' : 'bg-[#e2f2e9]'
              }`}
            >
              <h3 className="text-base font-extrabold text-[#064326] dark:text-[#F5B942] flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#F5B942]" />
                {pickLocalizedText(
                  lang,
                  'نیا APK اپڈیٹ انسٹال کرنے کا طریقہ',
                  'APK Update Installation Guide'
                )}
              </h3>
              <button
                type="button"
                onClick={() => setIsApkReplaceGuideOpen(false)}
                className="p-1 rounded-lg text-[#C49A45] hover:bg-[#F5B942]/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-sm leading-relaxed">
              <p>
                {pickLocalizedText(
                  lang,
                  'اگر موبائل "App not installed" یا پیکیج کنفلکٹ دکھائے تو پہلے پرانی ایپ اَن انسٹال کریں یا فائل کو Downloads فولڈر میں محفوظ کر کے وہاں سے انسٹال کریں۔',
                  'If Android shows a package conflict or "App not installed", save the APK to Downloads first, uninstall the older app version, and install the downloaded APK.'
                )}
              </p>
              <div className="grid grid-cols-1 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => getAndroidBridge()?.saveApkToSystemDownloads?.()}
                  className="py-2.5 px-3 rounded-xl bg-[#064326] text-[#F5B942] font-bold border border-[#C49A45]/60 cursor-pointer"
                >
                  {pickLocalizedText(
                    lang,
                    '1. APK کو Downloads فولڈر میں محفوظ کریں',
                    '1. Save APK to Downloads Folder'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => getAndroidBridge()?.installDownloadedApkAgain?.()}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] font-extrabold cursor-pointer"
                >
                  {pickLocalizedText(
                    lang,
                    '2. ڈاؤنلوڈ شدہ APK دوبارہ انسٹال کریں',
                    '2. Install Downloaded APK Again'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => getAndroidBridge()?.uninstallOldAppToInstallNew?.()}
                  className="py-2.5 px-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold cursor-pointer"
                >
                  {pickLocalizedText(
                    lang,
                    '3. پرانی ایپ اَن انسٹال کریں',
                    '3. Uninstall Older App Version'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Download Success / Error Popup */}
      {downloadPopup && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          dir={dir}
          onClick={() => setDownloadPopup(null)}
        >
          <div
            className={`w-full max-w-sm rounded-2xl border-2 p-4 shadow-2xl space-y-3 ${
              downloadPopup.status === 'success'
                ? 'border-[#C49A45]'
                : 'border-rose-500/70'
            } ${isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#09150f]'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {downloadPopup.status === 'success' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-rose-400 shrink-0" />
                )}
                <h4 className="text-base font-extrabold">
                  {downloadPopup.status === 'success'
                    ? ex.dlPopupSuccessTitle
                    : ex.dlPopupErrorTitle}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDownloadPopup(null)}
                className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
                aria-label={t.closeBtn}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm font-bold break-words">{downloadPopup.title}</p>
            {downloadPopup.fileName && (
              <p className="text-xs opacity-75 break-all">{downloadPopup.fileName}</p>
            )}
            <p className="text-xs opacity-85">
              {downloadPopup.message ||
                (downloadPopup.status === 'success'
                  ? ex.dlPopupSavedNote
                  : ex.dlPopupFallbackErrorNote)}
            </p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDownloadPopup(null)}
                className="px-4 py-1.5 rounded-xl bg-[#064326] text-[#F5B942] border border-[#C49A45]/60 text-xs font-extrabold cursor-pointer"
              >
                {ex.dlPopupClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[90] max-w-[92vw] px-4 py-2.5 rounded-2xl bg-[#064326] text-[#F5B942] border border-[#F5B942]/60 shadow-2xl text-xs sm:text-sm font-bold text-center"
          role="status"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
