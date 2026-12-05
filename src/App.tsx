/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { SmartSearchBar } from './components/SmartSearchBar';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { SmartDashboardHome } from './components/SmartDashboardHome';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import {
  IntroKhanqahModal,
  IntroSheikhModal,
  ContactModal,
  AboutAppModal,
  WhatsAppGroupsModal,
  TermsModal,
  PrivacyPolicyModal,
  DonationModal,
  ExitAppConfirmModal,
} from './components/Modals';

const WebViewContainer = lazy(() =>
  import('./components/WebViewContainer').then((m) => ({ default: m.WebViewContainer }))
);
const AudioLibraryView = lazy(() =>
  import('./components/AudioLibraryView').then((m) => ({ default: m.AudioLibraryView }))
);
const BooksLibraryView = lazy(() =>
  import('./components/BooksLibraryView').then((m) => ({ default: m.BooksLibraryView }))
);
const NewsUpdatesView = lazy(() =>
  import('./components/NewsUpdatesView').then((m) => ({ default: m.NewsUpdatesView }))
);
const AutoSilentModal = lazy(() =>
  import('./components/AutoSilentModal').then((m) => ({ default: m.AutoSilentModal }))
);
const SafeMobileModal = lazy(() =>
  import('./components/SafeMobileModal').then((m) => ({ default: m.SafeMobileModal }))
);
import { loadCachedKhanqahSchedule } from './utils/khanqahScheduleService';
import { PRAYER_CACHE_KEY, PrayerCache } from './utils/prayerEngine';
import { getAndroidBridge, syncAutoSilentFromAppBoot } from './utils/nativeAutoSilent';
import { BayanItem } from './data/bayanatData';
import { 
  GOLD_LIBRARY_URL, 
  BLOGGER_HOME_URL 
} from './data/appConfig';
import { useBloggerTabs } from './utils/bloggerService';
import { useArchiveBayanat, useArchiveBooks, useArchiveNewsPosters } from './utils/archiveService';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import {
  DownloadCloud,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  X,
} from 'lucide-react';
import type { DownloadPopupEventDetail } from './utils/downloadHelper';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getDir,
} from './data/translations';
import {
  IslamicThemePalette,
  applyIslamicThemeToDocument,
  fetchKhanqahRemoteTheme,
  getThemePaletteById,
  loadCachedRemoteTheme,
  loadLocalThemeOverride,
  saveLocalThemeOverride,
} from './utils/themeService';
import { useAppInstallStats } from './utils/installStatsService';
import {
  DisplayModePreference,
  loadDisplayModePreference,
  resolveIsDarkForMode,
  saveDisplayModePreference,
  startAmbientLightWatcher,
} from './utils/displayModeService';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="h-screen w-screen flex flex-col items-center justify-center p-6 text-center bg-[#09150f] text-emerald-50 space-y-4"
        >
          <div className="rounded-2xl border-2 border-[#d4af37] bg-[#0c2317] p-6 max-w-sm w-full space-y-3 shadow-xl">
            <h2 className="text-lg font-bold text-[#d4af37]">خانقاہ دارالفلاح</h2>
            <p className="text-xs text-emerald-100/85">
              صفحہ لوڈ کرنے میں عارضی مسئلہ پیش آیا۔ براہِ کرم دوبارہ لوڈ کریں۔
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#d4af37] text-xs font-bold cursor-pointer"
            >
              دوبارہ لوڈ کریں
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}

function AppContent() {
  // Home Screen defaults to the clean Islamic Smart Dashboard
  const [activeView, setActiveView] = useState<'dashboard' | 'library' | 'books' | 'news' | 'webview'>('dashboard');
  const [currentUrl, setCurrentUrl] = useState(GOLD_LIBRARY_URL);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedLibraryFolderId, setSelectedLibraryFolderId] = useState<string>('all');
  const [initialReadingBookId, setInitialReadingBookId] = useState<string | null>(null);

  // App Language state: Always starts in Urdu ('ur'); user can switch anytime during use
  const [lang, setLang] = useState<AppLanguage>(DEFAULT_LANGUAGE);

  // Dynamic Blogger Posts & Libraries (used cleanly in search)
  const { tabs, isRefreshing, refreshPosts } = useBloggerTabs();

  // Dynamic Archive.org Bayanat, Books & News/Ishteharat sync
  const { bayanat, archiveFolders, isSyncingArchive, syncArchive } = useArchiveBayanat();
  const { books, isSyncingBooks, syncBooks } = useArchiveBooks();
  const { posters, isSyncingPosters, syncPosters } = useArchiveNewsPosters();

  // Display mode: 'auto' (Normal/Light outdoors & daytime, Dark indoors & night) | 'light' | 'dark'
  const [displayMode, setDisplayMode] = useState<DisplayModePreference>(() =>
    loadDisplayModePreference()
  );
  const [ambientLux, setAmbientLux] = useState<number | null>(null);
  const [clockTick, setClockTick] = useState<number>(() => Date.now());

  const isDark = resolveIsDarkForMode(displayMode, ambientLux, new Date(clockTick));

  // Watch ambient light sensor (when available) + periodic clock check when in 'auto' mode
  useEffect(() => {
    if (displayMode !== 'auto') return;
    const watcher = startAmbientLightWatcher((lux) => {
      setAmbientLux(lux);
    });
    const timer = window.setInterval(() => {
      setClockTick(Date.now());
    }, 60 * 1000);
    return () => {
      watcher?.stop();
      window.clearInterval(timer);
    };
  }, [displayMode]);

  // Remote & Local Islamic Background Color Palette (synced with GitHub khanqah-theme.html)
  const [remoteTheme, setRemoteTheme] = useState<IslamicThemePalette>(() =>
    loadCachedRemoteTheme()
  );
  const [themeOverride, setThemeOverride] = useState<string>(() =>
    loadLocalThemeOverride()
  );

  const activeTheme =
    themeOverride === 'auto' ? remoteTheme : getThemePaletteById(themeOverride);

  // Sync Tailwind dark class + active Islamic CSS theme variables on document root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    applyIslamicThemeToDocument(activeTheme, isDark);
  }, [isDark, activeTheme]);

  // Fetch active Islamic background theme from GitHub khanqah-theme.html on boot & focus
  useEffect(() => {
    let active = true;
    const syncRemoteTheme = () => {
      fetchKhanqahRemoteTheme().then((parsed) => {
        if (active && parsed) {
          setRemoteTheme(parsed);
        }
      });
    };
    syncRemoteTheme();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncRemoteTheme();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Persistent Archive.org + Firestore App Install & Download Stats
  const installStats = useAppInstallStats();

  // Enforce Mobile Mode only (clean responsive viewport, never zoomed desktop mode)
  useEffect(() => {
    document.documentElement.classList.remove('desktop-mode');
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    if (viewportMeta) {
      viewportMeta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover'
      );
    }
  }, []);

  // Sync HTML lang and direction attribute whenever language changes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = getDir(lang);
  }, [lang]);

  // Toast notification message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [isIntroKhanqahOpen, setIsIntroKhanqahOpen] = useState(false);
  const [isIntroSheikhOpen, setIsIntroSheikhOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isWhatsAppGroupsOpen, setIsWhatsAppGroupsOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [isAutoSilentOpen, setIsAutoSilentOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('open') === 'auto-silent' || window.location.hash === '#auto-silent';
    } catch {
      return false;
    }
  });
  const [isSafeMobileOpen, setIsSafeMobileOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('open') === 'safe-mobile' || window.location.hash === '#safe-mobile';
    } catch {
      return false;
    }
  });
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [apkUpdateInfo, setApkUpdateInfo] = useState<{
    available: boolean;
    versionName: string;
    versionCode: number;
  } | null>(null);
  const [apkDownloadState, setApkDownloadState] = useState<{
    progress: number;
    status: 'idle' | 'downloading' | 'installing' | 'conflict' | 'error';
    savedInDownloads?: boolean;
  }>({ progress: 0, status: 'idle' });
  const [isApkReplaceGuideOpen, setIsApkReplaceGuideOpen] = useState(false);
  const [downloadPopup, setDownloadPopup] = useState<DownloadPopupEventDetail | null>(null);

  useEffect(() => {
    const handleDownloadPopup = (ev: Event) => {
      const detail = (ev as CustomEvent<DownloadPopupEventDetail>).detail;
      if (!detail || !detail.title) return;
      setDownloadPopup(detail);
    };
    window.addEventListener('kdf-download-popup', handleDownloadPopup as EventListener);
    return () => {
      window.removeEventListener('kdf-download-popup', handleDownloadPopup as EventListener);
    };
  }, []);

  const cachedPrayerData = React.useMemo<PrayerCache | null>(() => {
    try {
      const raw = localStorage.getItem(PRAYER_CACHE_KEY);
      return raw ? (JSON.parse(raw) as PrayerCache) : null;
    } catch {
      return null;
    }
  }, [isAutoSilentOpen]);

  const cachedKhanqahSchedule = React.useMemo(
    () => loadCachedKhanqahSchedule(),
    [isAutoSilentOpen]
  );

  // Automatically sync 6-prayer Auto-Silent schedules to native Android AlarmManager on boot, resume & location update
  useEffect(() => {
    const syncNativeSchedule = () => {
      let latestPrayerData = cachedPrayerData;
      try {
        const raw = localStorage.getItem(PRAYER_CACHE_KEY);
        if (raw) latestPrayerData = JSON.parse(raw) as PrayerCache;
      } catch {}
      syncAutoSilentFromAppBoot(cachedKhanqahSchedule, latestPrayerData);
    };
    syncNativeSchedule();
    window.addEventListener('kdf-native-resume', syncNativeSchedule);
    window.addEventListener('kdf-prayers-updated', syncNativeSchedule);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNativeSchedule();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('kdf-native-resume', syncNativeSchedule);
      window.removeEventListener('kdf-prayers-updated', syncNativeSchedule);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [cachedKhanqahSchedule, cachedPrayerData]);

  // Listen for native Play-Store-style In-App APK updates & download progress
  useEffect(() => {
    const handleApkUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        available?: boolean;
        versionName?: string;
        versionCode?: number;
      }>).detail;
      if (!detail) return;
      if (detail.available) {
        setApkUpdateInfo({
          available: true,
          versionName: detail.versionName || '',
          versionCode: Number(detail.versionCode || 0),
        });
      } else {
        setApkUpdateInfo(null);
      }
    };

    const handleApkProgress = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        progress?: number;
        status?: 'idle' | 'downloading' | 'installing' | 'conflict' | 'error';
        savedInDownloads?: boolean;
      }>).detail;
      if (!detail) return;
      const nextStatus = detail.status || 'downloading';
      setApkDownloadState({
        progress: Number(detail.progress || 0),
        status: nextStatus,
        savedInDownloads: Boolean(detail.savedInDownloads),
      });
      if (nextStatus === 'conflict') {
        setIsApkReplaceGuideOpen(true);
      }
    };

    window.addEventListener('kdf-apk-update-available', handleApkUpdate as EventListener);
    window.addEventListener('kdf-apk-download-progress', handleApkProgress as EventListener);

    const timer = window.setTimeout(() => {
      try {
        getAndroidBridge()?.checkApkUpdate?.();
      } catch {
        // Ignore bridge errors on web
      }
    }, 1200);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('kdf-apk-update-available', handleApkUpdate as EventListener);
      window.removeEventListener('kdf-apk-download-progress', handleApkProgress as EventListener);
    };
  }, []);

  // Automatic In-App Settings & UI OTA Auto-Updater (updates Web/PWA & Native WebView seamlessly when online)
  useEffect(() => {
    if (import.meta.env.DEV) return;
    if (typeof window === 'undefined') return;
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return;
    }

    let lastCheck = 0;
    const checkWebBundleUpdate = async () => {
      if (!navigator.onLine) return;
      const now = Date.now();
      if (now - lastCheck < 60 * 1000) return;
      lastCheck = now;

      try {
        const currentScript = document.querySelector('script[type="module"][src*="assets/index"]');
        const currentSrc = currentScript?.getAttribute('src') || '';
        const currentAsset = currentSrc.split('?')[0].split('/').pop() || '';
        if (!currentAsset) return;

        const base = import.meta.env.BASE_URL || '/';
        const res = await fetch(`${base}index.html?_kdf_check=${now}`, { cache: 'no-store' });
        if (!res.ok) return;
        const html = await res.text();
        const match = html.match(/src="[^"]*?(index-[A-Za-z0-9_-]+\.js)"/);
        const remoteAsset = match?.[1] || '';
        if (!remoteAsset || remoteAsset === currentAsset) return;

        try {
          if (sessionStorage.getItem('kdf_auto_reloaded_asset') === remoteAsset) return;
          sessionStorage.setItem('kdf_auto_reloaded_asset', remoteAsset);
        } catch {
          // Ignore sessionStorage restrictions
        }

        try {
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
          }
          if ('caches' in window) {
            const keys = await window.caches.keys();
            await Promise.all(keys.map((k) => window.caches.delete(k)));
          }
        } catch {
          // Ignore cache cleanup errors
        }

        window.location.reload();
      } catch {
        // Ignore network errors cleanly when offline
      }
    };

    const bootTimer = window.setTimeout(checkWebBundleUpdate, 2500);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkWebBundleUpdate();
      }
    };
    window.addEventListener('kdf-native-resume', checkWebBundleUpdate);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(bootTimer);
      window.removeEventListener('kdf-native-resume', checkWebBundleUpdate);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Trigger beautiful native notification whenever a strictly new Bayan, Book, or Poster is uploaded
  useEffect(() => {
    const bridge = getAndroidBridge();
    if (!bridge || typeof bridge.showUpdateNotification !== 'function') return;

    const BASELINE_KEY = 'kdf_upload_notif_baseline_v1';
    try {
      const raw = localStorage.getItem(BASELINE_KEY);
      const latestBayan = bayanat[0]?.id || '';
      const latestBook = books[0]?.id || '';
      const latestPoster = posters[0]?.id || '';

      if (!raw) {
        if (latestBayan || latestBook || latestPoster) {
          localStorage.setItem(
            BASELINE_KEY,
            JSON.stringify({ bayan: latestBayan, book: latestBook, poster: latestPoster })
          );
        }
        return;
      }

      const prev = JSON.parse(raw) as { bayan?: string; book?: string; poster?: string };
      let changed = false;

      if (latestBayan && prev.bayan && latestBayan !== prev.bayan) {
        bridge.showUpdateNotification(
          '🎙️ نیا اصلاحی بیان اپلوڈ ہو گیا',
          bayanat[0]?.urduTitle || bayanat[0]?.title || 'نیا بیان سننے کے لیے ایپ کھولیں',
          'آڈیو بیان لائبریری'
        );
        prev.bayan = latestBayan;
        changed = true;
      } else if (latestBayan && !prev.bayan) {
        prev.bayan = latestBayan;
        changed = true;
      }

      if (latestBook && prev.book && latestBook !== prev.book) {
        bridge.showUpdateNotification(
          '📚 نئی اسلامی کتاب اپلوڈ ہو گئی',
          books[0]?.urduTitle || books[0]?.title || 'نئی کتاب پڑھنے کے لیے ایپ کھولیں',
          'اردو کتب خانہ'
        );
        prev.book = latestBook;
        changed = true;
      } else if (latestBook && !prev.book) {
        prev.book = latestBook;
        changed = true;
      }

      if (latestPoster && prev.poster && latestPoster !== prev.poster) {
        bridge.showUpdateNotification(
          '🖼️ نیا اشتہار / اعلان شامل ہو گیا',
          posters[0]?.title || 'تازہ ترین پیغام دیکھنے کے لیے ایپ کھولیں',
          'خبریں و اعلانات'
        );
        prev.poster = latestPoster;
        changed = true;
      } else if (latestPoster && !prev.poster) {
        prev.poster = latestPoster;
        changed = true;
      }

      if (changed) {
        localStorage.setItem(BASELINE_KEY, JSON.stringify(prev));
      }
    } catch {
      // Ignore storage/notification errors
    }
  }, [bayanat, books, posters]);

  // Audio player state
  const [currentBayan, setCurrentBayan] = useState<BayanItem | null>(null);

  const handleSelectDisplayMode = (nextMode: DisplayModePreference) => {
    setDisplayMode(nextMode);
    saveDisplayModePreference(nextMode);
    if (nextMode === 'auto') {
      showNotification('اسمارٹ آٹو موڈ آن: باہر روشنی/دن میں نارمل اور رات/کمرے میں ڈارک موڈ!');
    } else if (nextMode === 'light') {
      showNotification('نارمل (لائٹ) موڈ فعال ہو گیا — دھوپ اور باہر واضح پڑھائی کے لیے');
    } else {
      showNotification('ڈارک موڈ فعال ہو گیا — کمرے اور رات کے لیے');
    }
  };

  const toggleTheme = () => {
    const order: DisplayModePreference[] = ['auto', 'light', 'dark'];
    const idx = order.indexOf(displayMode);
    const next = order[(idx + 1) % order.length];
    handleSelectDisplayMode(next);
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    setLang(nextLang);
    showNotification(UI_STRINGS[nextLang].toastLangChanged);
  };

  const showNotification = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  // Keyboard shortcut: Escape closes search or menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Mobile Hardware / Gesture Back-Button Navigation:
  // 1) Inside any folder, book reader, poster lightbox, modal, drawer, or search -> returns cleanly toward Home Page instead of exiting.
  // 2) On Home Page -> 1st Back press warns "press again", 2nd Back press shows the Home-or-Exit choice dialog.
  const isExitingRef = useRef(false);
  const lastHomeBackPressRef = useRef(0);
  const backNavStateRef = useRef({
    activeView,
    isMenuOpen,
    isSearchOpen,
    isExitConfirmOpen,
    hasAnyModalOpen: false,
    lang,
  });

  const hasAnyModalOpen =
    isIntroKhanqahOpen ||
    isIntroSheikhOpen ||
    isContactOpen ||
    isAboutOpen ||
    isWhatsAppGroupsOpen ||
    isTermsOpen ||
    isPrivacyOpen ||
    isDonationOpen ||
    isAutoSilentOpen ||
    isSafeMobileOpen ||
    downloadPopup !== null;

  backNavStateRef.current = {
    activeView,
    isMenuOpen,
    isSearchOpen,
    isExitConfirmOpen,
    hasAnyModalOpen,
    lang,
  };

  const armBackGuard = useCallback(() => {
    if (isExitingRef.current) return;
    try {
      if (!window.history.state?.kdfAppTrap) {
        window.history.pushState({ kdfAppTrap: true }, '');
      }
    } catch {
      // Ignore History API restrictions
    }
  }, []);

  // Ensure guard entry is armed whenever user navigates, opens UI, or runs standalone/native
  useEffect(() => {
    const isEmbeddedIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    if (
      isEmbeddedIframe &&
      activeView === 'dashboard' &&
      !hasAnyModalOpen &&
      !isMenuOpen &&
      !isSearchOpen &&
      !isExitConfirmOpen
    ) {
      return;
    }
    armBackGuard();
  }, [activeView, hasAnyModalOpen, isMenuOpen, isSearchOpen, isExitConfirmOpen, armBackGuard]);

  useEffect(() => {
    const handleUserActivation = () => {
      armBackGuard();
    };
    window.addEventListener('pointerdown', handleUserActivation, { passive: true });
    return () => window.removeEventListener('pointerdown', handleUserActivation);
  }, [armBackGuard]);

  const handleBackNavigationStep = useCallback(() => {
    if (isExitingRef.current) return;

    const state = backNavStateRef.current;

    // 1. If exit dialog is open, dismiss back to Home
    if (state.isExitConfirmOpen) {
      setIsExitConfirmOpen(false);
      armBackGuard();
      return;
    }

    // 2. If any info/donation/auto-silent modal is open, close it cleanly
    if (state.hasAnyModalOpen) {
      setIsIntroKhanqahOpen(false);
      setIsIntroSheikhOpen(false);
      setIsContactOpen(false);
      setIsAboutOpen(false);
      setIsWhatsAppGroupsOpen(false);
      setIsTermsOpen(false);
      setIsPrivacyOpen(false);
      setIsDonationOpen(false);
      setIsAutoSilentOpen(false);
      setIsSafeMobileOpen(false);
      setDownloadPopup(null);
      armBackGuard();
      return;
    }

    // 3. If drawer or search bar is open, close them
    if (state.isMenuOpen || state.isSearchOpen) {
      setIsMenuOpen(false);
      setIsSearchOpen(false);
      armBackGuard();
      return;
    }

    // 4. Let nested views (e.g. open book PDF reader or fullscreen poster) handle back first
    const backEvent = new CustomEvent('kdf-back-intercept', { cancelable: true });
    const notCancelled = window.dispatchEvent(backEvent);
    if (!notCancelled) {
      armBackGuard();
      return;
    }

    // 5. Inside any folder / sub-page -> return straight back to Home Page
    if (state.activeView !== 'dashboard') {
      setActiveView('dashboard');
      armBackGuard();
      return;
    }

    // 6. Already on Home Page -> require double Back press, then show Exit vs Home choice
    const now = Date.now();
    if (now - lastHomeBackPressRef.current <= 3500) {
      lastHomeBackPressRef.current = 0;
      setIsExitConfirmOpen(true);
    } else {
      lastHomeBackPressRef.current = now;
      const hint =
        state.lang === 'ps'
          ? 'د وتلو لپاره د بېرته تلو (Back) تڼۍ یو ځل بیا فشار ورکړئ'
          : state.lang === 'ar'
          ? 'اضغط زر الرجوع مرة أخرى للخروج أو العودة للرئيسية'
          : state.lang === 'en'
          ? 'Press Back again to exit or confirm Home'
          : 'ایپ سے باہر نکلنے کے لیے بیک بٹن دوبارہ دبائیں';
      showNotification(hint);
    }
    armBackGuard();
  }, [armBackGuard, showNotification]);

  useEffect(() => {
    const w = window as unknown as { __kdfHandleNativeBack?: () => void };
    w.__kdfHandleNativeBack = handleBackNavigationStep;
    window.addEventListener('popstate', handleBackNavigationStep);
    return () => {
      delete w.__kdfHandleNativeBack;
      window.removeEventListener('popstate', handleBackNavigationStep);
    };
  }, [handleBackNavigationStep]);

  const handleStayHomeFromExit = () => {
    setIsExitConfirmOpen(false);
    setActiveView('dashboard');
    armBackGuard();
  };

  const handleConfirmExitApp = () => {
    isExitingRef.current = true;
    setIsExitConfirmOpen(false);
    setCurrentBayan(null);
    try {
      const bridgeWin = window as unknown as {
        Android?: { exitApp?: () => void };
        ReactNativeWebView?: { postMessage?: (msg: string) => void };
      };
      bridgeWin.Android?.exitApp?.();
      bridgeWin.ReactNativeWebView?.postMessage?.(JSON.stringify({ type: 'EXIT_APP' }));
    } catch {
      // Ignore native bridge absence
    }
    window.close();
    if (window.history.length > 2) {
      window.history.go(-2);
    } else if (window.history.length > 1) {
      window.history.back();
    }
    window.setTimeout(() => {
      isExitingRef.current = false;
      armBackGuard();
      showNotification(
        lang === 'en'
          ? 'Please use your device Home button to minimize or close this tab.'
          : 'ایپ بند کرنے کے لیے اپنے موبائل کا ہوم بٹن یا بیک بٹن استعمال کریں۔'
      );
    }, 600);
  };

  const handleNavigateUrl = (url: string) => {
    setCurrentUrl(url);
    setActiveView('webview');
  };

  const handlePlayAudio = (bayan: BayanItem) => {
    window.dispatchEvent(new CustomEvent('kdf-pause-folder-iframes'));
    setCurrentBayan(bayan);
  };

  // Silent automatic background sync every 10 minutes + on tab focus
  useEffect(() => {
    const interval = setInterval(() => {
      refreshPosts();
      syncArchive();
      syncBooks();
      syncPosters();
    }, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refreshPosts, syncArchive, syncBooks, syncPosters]);

  const handleManualRefresh = () => {
    refreshPosts(showNotification);
    syncArchive();
    syncBooks();
    syncPosters();
  };

  const handleHeaderRefresh = async () => {
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (!isOnline) {
      showNotification('انٹرنیٹ بند ہے — ایپ آف لائن محفوظ ڈیٹا پر چل رہی ہے ✓');
    } else {
      showNotification('ایپ اور تازہ ترین اپڈیٹ ریفریش ہو رہا ہے...');
    }
    handleManualRefresh();

    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.forceLiveRefresh === 'function') {
      bridge.forceLiveRefresh();
      return;
    }
    if (bridge && typeof bridge.checkLiveUpdate === 'function') {
      bridge.checkLiveUpdate();
    }

    if (isOnline) {
      try {
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
        }
        if ('caches' in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        }
      } catch {
        // Ignore cache cleanup errors
      }
      window.setTimeout(() => {
        window.location.reload();
      }, 450);
    }
  };

  const handleOpenLibraryFolder = (folderId = 'all') => {
    setSelectedLibraryFolderId(folderId);
    setActiveView('library');
  };

  const handleChangeThemeOverride = (nextId: string) => {
    setThemeOverride(nextId);
    saveLocalThemeOverride(nextId);
    const chosen = nextId === 'auto' ? remoteTheme : getThemePaletteById(nextId);
    showNotification(`اسلامک بیک گراؤنڈ تھیم تبدیل ہو گئی: ${chosen.nameUrdu}`);
  };

  return (
    <div
      className={`kdf-app-canvas h-screen w-screen flex flex-col select-none overflow-hidden transition-colors duration-200`}
    >
      {/* Sleek single line header */}
      <Header
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        onToggleSearch={() => setIsSearchOpen((prev) => !prev)}
        isSearchOpen={isSearchOpen}
        isDark={isDark}
        displayMode={displayMode}
        onToggleTheme={toggleTheme}
        isDashboard={activeView === 'dashboard'}
        onGoHome={() => setActiveView('dashboard')}
        lang={lang}
        onChangeLang={handleChangeLanguage}
        onRefresh={handleHeaderRefresh}
        isRefreshing={isRefreshing || isSyncingArchive || isSyncingBooks || isSyncingPosters}
      />

      {/* PWA 1-Click Android App Install Banner */}
      <PWAInstallBanner isDark={isDark} onNotify={showNotification} lang={lang} />

      {/* Play-Store-Style 1-Tap In-App APK Update Banner + Conflict Replacement */}
      {apkUpdateInfo?.available && (
        <div
          dir={getDir(lang)}
          className={`w-full px-3 py-2 border-b flex flex-col gap-1.5 shadow-sm z-30 ${
            apkDownloadState.status === 'conflict'
              ? isDark
                ? 'bg-[#2a1d06] border-[#d4af37] text-amber-50'
                : 'bg-[#fff8e6] border-[#d4af37] text-[#3a2500]'
              : isDark
              ? 'bg-[#0b2a1b] border-[#d4af37]/50 text-emerald-50'
              : 'bg-[#edf7f1] border-[#064326]/25 text-[#064326]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <DownloadCloud className="w-4 h-4 shrink-0 text-[#d4af37]" />
              <span className="text-xs sm:text-sm font-bold truncate">
                {apkDownloadState.status === 'conflict'
                  ? 'نیا ایپ آ گیا ہے — پرانی ایپ ہٹا کر انسٹال کریں'
                  : `🆕 نیا ایپ ورژن ${apkUpdateInfo.versionName ? `(${apkUpdateInfo.versionName})` : ''} آ گیا ہے`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {apkDownloadState.status === 'conflict' ? (
                <button
                  type="button"
                  onClick={() => setIsApkReplaceGuideOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#051a0f] text-xs font-extrabold cursor-pointer transition-colors shadow-xs"
                >
                  🗑️ پرانی ہٹائیں و نئی لگائیں
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={apkDownloadState.status === 'downloading'}
                    onClick={() => {
                      setApkDownloadState({ progress: 1, status: 'downloading' });
                      getAndroidBridge()?.downloadAndInstallApkUpdate?.();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#064326] hover:bg-[#095c34] disabled:opacity-75 text-white border border-[#d4af37] text-xs font-bold cursor-pointer transition-colors"
                  >
                    {apkDownloadState.status === 'downloading'
                      ? `ڈاؤنلوڈ... ${apkDownloadState.progress}%`
                      : apkDownloadState.status === 'installing'
                      ? 'انسٹال کھل رہا ہے...'
                      : '⬇️ اپڈیٹ کریں'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsApkReplaceGuideOpen(true)}
                    className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold cursor-pointer transition-colors ${
                      isDark
                        ? 'border-[#d4af37]/50 text-[#d4af37] hover:bg-white/10'
                        : 'border-[#064326]/30 text-[#064326] hover:bg-black/5'
                    }`}
                    title="پرانا ایپ ڈیلیٹ کر کے نیا انسٹال کریں"
                  >
                    پرانا ہٹائیں
                  </button>
                </>
              )}
            </div>
          </div>
          {apkDownloadState.status === 'downloading' && (
            <div className="w-full h-1.5 rounded-full bg-black/15 dark:bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#d4af37] transition-all duration-200"
                style={{ width: `${Math.max(4, Math.min(100, apkDownloadState.progress))}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Smart Search Bar */}
      <div className="relative">
        <SmartSearchBar
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onNavigateUrl={handleNavigateUrl}
          onPlayAudio={handlePlayAudio}
          onOpenBookReader={(book) => {
            setInitialReadingBookId(book.id);
            setActiveView('books');
          }}
          onOpenNews={() => setActiveView('news')}
          onOpenLibraryFolder={(folderId) => handleOpenLibraryFolder(folderId)}
          onNotify={showNotification}
          isDark={isDark}
          bayanatList={bayanat}
          booksList={books}
          postersList={posters}
          bloggerTabs={tabs}
          lang={lang}
        />
      </div>

      {/* Main Content Area: Smart Islamic Dashboard / Audio Library / WebView */}
      <main className="flex-1 w-full relative overflow-hidden flex flex-col">
        {activeView === 'dashboard' ? (
          <SmartDashboardHome
            isDark={isDark}
            lang={lang}
            bayanatList={bayanat}
            booksList={books}
            booksCount={books.length}
            postersList={posters}
            postersCount={posters.length}
            archiveFolders={archiveFolders}
            onRefreshBlogger={handleManualRefresh}
            isRefreshingBlogger={isRefreshing || isSyncingArchive || isSyncingBooks || isSyncingPosters}
            onOpenLibrary={() => handleOpenLibraryFolder('all')}
            onOpenLibraryFolder={(folderId) => handleOpenLibraryFolder(folderId)}
            onOpenBooks={() => {
              setInitialReadingBookId(null);
              setActiveView('books');
            }}
            onOpenBookReader={(book) => {
              setInitialReadingBookId(book.id);
              setActiveView('books');
            }}
            onOpenNews={() => setActiveView('news')}
            onOpenWhatsAppGroups={() => setIsWhatsAppGroupsOpen(true)}
            onOpenDonations={() => setIsDonationOpen(true)}
            onOpenAutoSilent={() => setIsAutoSilentOpen(true)}
            onOpenSafeMobile={() => setIsSafeMobileOpen(true)}
            onOpenIntroKhanqah={() => setIsIntroKhanqahOpen(true)}
            onOpenIntroSheikh={() => setIsIntroSheikhOpen(true)}
            onOpenContact={() => setIsContactOpen(true)}
            onOpenTerms={() => setIsTermsOpen(true)}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            onPlayAudio={handlePlayAudio}
            onNotify={showNotification}
            currentPlayingBayanId={currentBayan?.id || null}
            installStats={installStats}
          />
        ) : (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center p-6 text-xs font-bold text-[#064326] dark:text-[#d4af37]">
                لوڈ ہو رہا ہے...
              </div>
            }
          >
            {activeView === 'library' ? (
              <AudioLibraryView
                onPlayAudio={handlePlayAudio}
                onPauseFloatingAudio={() => setCurrentBayan(null)}
                onNotify={showNotification}
                onNavigateUrl={handleNavigateUrl}
                onSwitchToWebView={() => handleNavigateUrl(GOLD_LIBRARY_URL)}
                isDark={isDark}
                currentPlayingBayanId={currentBayan?.id || null}
                bayanatList={bayanat}
                archiveFolders={archiveFolders}
                initialFolderId={selectedLibraryFolderId}
                lang={lang}
              />
            ) : activeView === 'books' ? (
              <BooksLibraryView
                books={books}
                isSyncing={isSyncingBooks}
                onRefreshBooks={() => syncBooks(showNotification)}
                onGoHome={() => setActiveView('dashboard')}
                onNotify={showNotification}
                isDark={isDark}
                lang={lang}
                initialBookId={initialReadingBookId}
                onClearInitialBook={() => setInitialReadingBookId(null)}
              />
            ) : activeView === 'news' ? (
              <NewsUpdatesView
                posters={posters}
                isSyncing={isSyncingPosters}
                onRefreshPosters={() => syncPosters(showNotification)}
                onGoHome={() => setActiveView('dashboard')}
                onNotify={showNotification}
                isDark={isDark}
                lang={lang}
              />
            ) : (
              <WebViewContainer
                currentUrl={currentUrl}
                onUrlChange={setCurrentUrl}
                onBackRequest={() => setIsAboutOpen(true)}
                onGoHome={() => setActiveView('dashboard')}
                isDark={isDark}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* 3-Line Hamburger Drawer */}
      <HamburgerDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onGoHome={() => setActiveView('dashboard')}
        onOpenIntroKhanqah={() => setIsIntroKhanqahOpen(true)}
        onOpenIntroSheikh={() => setIsIntroSheikhOpen(true)}
        onOpenAllBayanat={() => handleOpenLibraryFolder('all')}
        onOpenBooks={() => setActiveView('books')}
        onOpenNews={() => setActiveView('news')}
        onOpenIslahiBayanat={() => handleNavigateUrl(GOLD_LIBRARY_URL)}
        onOpenUrl={handleNavigateUrl}
        onOpenWhatsAppGroups={() => setIsWhatsAppGroupsOpen(true)}
        onOpenDonations={() => setIsDonationOpen(true)}
        onOpenAutoSilent={() => setIsAutoSilentOpen(true)}
        onOpenSafeMobile={() => setIsSafeMobileOpen(true)}
        onOpenContact={() => setIsContactOpen(true)}
        onOpenWebsite={() => {
          handleNavigateUrl(BLOGGER_HOME_URL);
        }}
        onOpenTerms={() => setIsTermsOpen(true)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        isDark={isDark}
        displayMode={displayMode}
        onSelectDisplayMode={handleSelectDisplayMode}
        onToggleTheme={toggleTheme}
        onRefreshBlogger={handleManualRefresh}
        isRefreshingBlogger={isRefreshing || isSyncingArchive || isSyncingBooks || isSyncingPosters}
        lang={lang}
        themeOverride={themeOverride}
        remoteTheme={remoteTheme}
        onChangeThemeOverride={handleChangeThemeOverride}
      />

      {/* Floating Audio Player with 1-Click Memory Download */}
      <AudioPlayerBar
        currentBayan={currentBayan}
        onClose={() => setCurrentBayan(null)}
        onNotify={showNotification}
        isDark={isDark}
        lang={lang}
      />

      {/* Real-time Download & Sync Toast Notification */}
      {toastMessage && (
        <div
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] w-[max-content] max-w-[92vw] sm:max-w-md bg-[#064326] text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-[#d4af37] flex items-center gap-2.5 font-lalezar text-xs sm:text-sm animate-in slide-in-from-top-3 duration-200"
          dir={getDir(lang)}
        >
          <DownloadCloud className="w-5 h-5 text-[#00ff99] shrink-0" />
          <span className="leading-snug text-center">{toastMessage}</span>
        </div>
      )}

      {/* Information Modals */}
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
        onOpenWhatsAppGroups={() => setIsWhatsAppGroupsOpen(true)}
      />

      <AboutAppModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        isDark={isDark}
        lang={lang}
        installStats={installStats}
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

      {isAutoSilentOpen && (
        <Suspense fallback={null}>
          <AutoSilentModal
            isOpen={isAutoSilentOpen}
            onClose={() => setIsAutoSilentOpen(false)}
            isDark={isDark}
            lang={lang}
            officialSchedule={cachedKhanqahSchedule}
            prayerData={cachedPrayerData}
            onNotify={showNotification}
          />
        </Suspense>
      )}

      {isSafeMobileOpen && (
        <Suspense fallback={null}>
          <SafeMobileModal
            isOpen={isSafeMobileOpen}
            onClose={() => setIsSafeMobileOpen(false)}
            isDark={isDark}
            lang={lang}
            onNotify={showNotification}
          />
        </Suspense>
      )}

      <ExitAppConfirmModal
        isOpen={isExitConfirmOpen}
        onStayHome={handleStayHomeFromExit}
        onConfirmExit={handleConfirmExitApp}
        isDark={isDark}
        lang={lang}
      />

      {/* New APK Replace Guide Modal (Downloads Backup + Clean Uninstall Old App Flow) */}
      {isApkReplaceGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          dir={getDir(lang)}
          onClick={() => setIsApkReplaceGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-3xl border-2 border-[#d4af37] p-5 space-y-3.5 shadow-2xl ${
              isDark ? 'bg-[#092014] text-emerald-50' : 'bg-white text-[#11261b]'
            }`}
          >
            <div className="space-y-1 text-center">
              <div className="text-base sm:text-lg font-extrabold text-[#064326] dark:text-[#d4af37]">
                🆕 نیا ایپ آ گیا ہے ({apkUpdateInfo?.versionName || 'تازہ ورژن'})
              </div>
              <p className="text-xs opacity-85 leading-relaxed">
                اگر پرانی ایپ پر نیا ورژن براہِ راست انسٹال نہ ہو (Package Conflict آئے)، تو نیا ایپ محفوظ کر کے پرانی ایپ ہٹا دیں اور نئی انسٹال کر لیں:
              </p>
            </div>

            <div
              className={`rounded-2xl border p-3 text-xs space-y-2 leading-relaxed ${
                isDark ? 'bg-[#0e2a1b] border-[#d4af37]/35' : 'bg-[#f6faf7] border-emerald-900/15'
              }`}
            >
              <div>
                <b className="text-[#064326] dark:text-[#00ff99]">1️⃣ نیا ایپ محفوظ ہو رہا ہے:</b> نیا APK آپ کے موبائل کے <b>Downloads</b> فولڈر اور اوپر اسٹیٹس بار نوٹیفکیشن میں خودکار محفوظ ہو جائے گا۔
              </div>
              <div>
                <b className="text-[#064326] dark:text-[#00ff99]">2️⃣ پرانا ایپ ڈیلیٹ کریں:</b> نیچے سرخ/سنہری بٹن دبا کر پرانی ایپ (Uninstall) ہٹا دیں۔
              </div>
              <div>
                <b className="text-[#064326] dark:text-[#00ff99]">3️⃣ نیا ایپ انسٹال کریں:</b> پرانا ہٹنے کے فوراً بعد اوپر ڈاؤنلوڈ نوٹیفکیشن یا <b>File Manager → Downloads</b> میں <b>Khanqah-Darul-Falah.apk</b> پر کلک کر کے انسٹال کر لیں۔
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsApkReplaceGuideOpen(false);
                  getAndroidBridge()?.uninstallOldAppToInstallNew?.();
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#991b1b] hover:brightness-110 text-white border border-[#facc15] text-xs sm:text-sm font-extrabold cursor-pointer shadow-md active:scale-[0.98] transition-all"
              >
                🗑️ نیا Downloads میں محفوظ کر کے پرانا ایپ ڈیلیٹ کریں
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsApkReplaceGuideOpen(false);
                    getAndroidBridge()?.installDownloadedApkAgain?.();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#d4af37]/60 text-xs font-bold cursor-pointer"
                >
                  🔁 دوبارہ انسٹال کوشش
                </button>
                <button
                  type="button"
                  onClick={() => setIsApkReplaceGuideOpen(false)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                    isDark
                      ? 'border-white/20 hover:bg-white/10'
                      : 'border-emerald-950/15 hover:bg-black/5'
                  }`}
                >
                  بند کریں
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Download Complete / Error Pop-up Modal */}
      {downloadPopup && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          dir={getDir(lang)}
          onClick={() => setDownloadPopup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-sm rounded-3xl border-2 p-5 text-center space-y-3.5 shadow-2xl animate-in zoom-in-95 duration-200 ${
              downloadPopup.status === 'success'
                ? isDark
                  ? 'bg-gradient-to-b from-[#072616] to-[#04150c] border-[#d4af37] text-emerald-50'
                  : 'bg-white border-[#064326] text-[#11261b]'
                : isDark
                ? 'bg-gradient-to-b from-[#2b1014] to-[#17080a] border-rose-400 text-rose-50'
                : 'bg-white border-rose-500 text-[#11261b]'
            }`}
          >
            <button
              type="button"
              onClick={() => setDownloadPopup(null)}
              aria-label="بند کریں"
              className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div
              className={`w-14 h-14 mx-auto rounded-full border-2 flex items-center justify-center ${
                downloadPopup.status === 'success'
                  ? 'bg-[#00c853]/20 border-[#00c853] text-[#00c853]'
                  : 'bg-rose-500/20 border-rose-400 text-rose-400'
              }`}
            >
              {downloadPopup.status === 'success' ? (
                <CheckCircle2 className="w-8 h-8" />
              ) : (
                <AlertCircle className="w-8 h-8" />
              )}
            </div>

            <div className="space-y-1.5">
              <h3
                className={`text-base sm:text-lg font-extrabold ${
                  downloadPopup.status === 'success'
                    ? 'text-[#064326] dark:text-[#00ff99]'
                    : 'text-rose-600 dark:text-rose-300'
                }`}
              >
                {downloadPopup.status === 'success'
                  ? 'آپ کا ڈاؤنلوڈ کامیاب ہو گیا ✓'
                  : 'ڈاؤنلوڈ مکمل نہیں ہو سکا'}
              </h3>

              <div
                className={`px-3 py-2 rounded-xl border text-xs font-bold leading-snug ${
                  isDark
                    ? 'bg-black/25 border-[#d4af37]/35 text-[#fef08a]'
                    : 'bg-emerald-50 border-emerald-800/20 text-[#064326]'
                }`}
              >
                {downloadPopup.title}
                {downloadPopup.fileName && downloadPopup.fileName !== downloadPopup.title && (
                  <div className="text-[10.5px] opacity-75 font-mono mt-0.5 truncate" dir="ltr">
                    {downloadPopup.fileName}
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs leading-relaxed opacity-90 flex items-start justify-center gap-1.5">
              {downloadPopup.status === 'success' && (
                <FolderOpen className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              )}
              <span>
                {downloadPopup.message ||
                  (downloadPopup.status === 'success'
                    ? 'فائل آپ کے موبائل کی میموری (Downloads فولڈر) میں محفوظ کر دی گئی ہے، براہِ کرم میموری میں چیک کریں۔'
                    : 'ڈاؤنلوڈ مکمل نہیں ہو سکا — براہِ کرم انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔')}
              </span>
            </p>

            <button
              type="button"
              onClick={() => setDownloadPopup(null)}
              className={`w-full py-2.5 px-4 rounded-xl font-extrabold text-xs sm:text-sm border shadow-md active:scale-95 transition-all cursor-pointer ${
                downloadPopup.status === 'success'
                  ? 'bg-[#064326] hover:bg-[#095c34] text-white border-[#d4af37]'
                  : 'bg-rose-700 hover:bg-rose-600 text-white border-rose-300'
              }`}
            >
              ٹھیک ہے ✓
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
