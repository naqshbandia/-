import { useEffect, useState, useCallback } from 'react';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  increment,
  serverTimestamp,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError, isFirestoreOfflineError } from '../firebase';
import { verifyUserIsAdmin } from './khanqahScheduleService';
import {
  ARCHIVE_APK_IDENTIFIER,
  ARCHIVE_APK_VIEWS_API,
  ARCHIVE_APK_SEARCH_API,
} from '../data/appConfig';

const DEVICE_ID_STORAGE_KEY = 'khanqah_device_uuid_v1';
const STATS_CACHE_KEY = 'khanqah_app_stats_cache_v1';
const ARCHIVE_STATS_CACHE_KEY = 'khanqah_archive_apk_stats_v1';
const HEARTBEAT_MS_KEY = 'kdf_last_heartbeat_ms_v1';
const REGISTRATION_STORAGE_KEY = 'kdf_user_registration_v1';
const HEARTBEAT_INTERVAL_MS = 6 * 60 * 60 * 1000;
const APP_VERSION = '1.0.0';

export interface UserRegistrationLocal {
  deviceId: string;
  fullName: string;
  phoneNumber: string;
  registeredAt: number;
  updatedAt: number;
}

export interface AdminRegistrationRecord {
  deviceId: string;
  fullName: string;
  phoneNumber: string;
  platform: DevicePlatform;
  installMode: InstallMode;
  installed: boolean;
  appVersion: string;
  createdAtMs: number;
  updatedAtMs: number;
  lastActiveAtMs: number;
}

export interface AdminDeviceRecord {
  deviceId: string;
  platform: DevicePlatform;
  installMode: InstallMode;
  installed: boolean;
  apkDownloaded: boolean;
  appVersion: string;
  createdAtMs: number;
  updatedAtMs: number;
  lastActiveAtMs: number;
}

export interface AdminRegistrySnapshot {
  registrations: AdminRegistrationRecord[];
  devices: AdminDeviceRecord[];
  counts: {
    registeredCount: number;
    devicesCount: number;
    installedCount: number;
    apkCount: number;
    pwaCount: number;
    active7dCount: number;
    inactive30dCount: number;
  };
}

export type DevicePlatform = 'android' | 'ios' | 'desktop';
export type InstallMode = 'pwa_standalone' | 'apk_webview' | 'web_browser';

export interface FirestoreAppStats {
  totalInstalledDevices: number;
  totalPwaInstalls: number;
  totalApkClicks: number;
  totalWebUsers: number;
}

export interface ArchiveApkStats {
  allTimeDownloads: number | null;
  last30DaysDownloads: number | null;
  last7DaysDownloads: number | null;
  fetchedAt: number;
}

export interface CombinedInstallStats extends FirestoreAppStats, ArchiveApkStats {
  currentDeviceInstalled: boolean;
  currentInstallMode: InstallMode;
  isLoading: boolean;
}

const DEFAULT_FIRESTORE_STATS: FirestoreAppStats = {
  totalInstalledDevices: 0,
  totalPwaInstalls: 0,
  totalApkClicks: 0,
  totalWebUsers: 0,
};

const DEFAULT_ARCHIVE_STATS: ArchiveApkStats = {
  allTimeDownloads: null,
  last30DaysDownloads: null,
  last7DaysDownloads: null,
  fetchedAt: 0,
};

function isValidStoredDeviceId(val: string | null): val is string {
  return !!val && val.length >= 16 && val.length <= 64 && /^[a-zA-Z0-9_\-]+$/.test(val);
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (isValidStoredDeviceId(existing)) {
      return existing;
    }
    let randomPart = '';
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      randomPart = crypto.randomUUID().replace(/-/g, '');
    } else {
      randomPart = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}${Math.random()
        .toString(36)
        .slice(2, 10)}`;
    }
    const created = `kdf_${randomPart}`.slice(0, 40);
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return `kdf_fallback_${Date.now().toString(36)}_device`;
  }
}

export function detectDeviceContext(): {
  platform: DevicePlatform;
  installMode: InstallMode;
  installed: boolean;
} {
  if (typeof window === 'undefined') {
    return { platform: 'android', installMode: 'web_browser', installed: false };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();

  let platform: DevicePlatform = 'desktop';
  if (/iphone|ipad|ipod/.test(uaLower)) {
    platform = 'ios';
  } else if (/android/.test(uaLower)) {
    platform = 'android';
  }

  const isStandalonePWA =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const winWithAndroid = window as unknown as {
    Android?: { isNativeAndroid?: () => boolean };
  };
  const isNativeBridge = Boolean(
    typeof winWithAndroid.Android?.isNativeAndroid === 'function' &&
      winWithAndroid.Android.isNativeAndroid()
  );

  const searchParams = new URLSearchParams(window.location.search);
  const isApkParam = searchParams.get('source') === 'apk' || searchParams.get('apk') === '1';
  const isAndroidReferrer = (document.referrer || '').startsWith('android-app://');
  const isAndroidWebView =
    /\bwv\b/.test(uaLower) || (/android/.test(uaLower) && /version\/[\d.]+/.test(uaLower));

  if (isNativeBridge || isApkParam || isAndroidReferrer || isAndroidWebView) {
    return { platform: 'android', installMode: 'apk_webview', installed: true };
  }

  if (isStandalonePWA) {
    return { platform, installMode: 'pwa_standalone', installed: true };
  }

  return { platform, installMode: 'web_browser', installed: false };
}

function loadCachedFirestoreStats(): FirestoreAppStats {
  try {
    const raw = localStorage.getItem(STATS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FirestoreAppStats>;
      return {
        totalInstalledDevices: Number(parsed.totalInstalledDevices) || 0,
        totalPwaInstalls: Number(parsed.totalPwaInstalls) || 0,
        totalApkClicks: Number(parsed.totalApkClicks) || 0,
        totalWebUsers: Number(parsed.totalWebUsers) || 0,
      };
    }
  } catch {}
  return DEFAULT_FIRESTORE_STATS;
}

function saveCachedFirestoreStats(stats: FirestoreAppStats): void {
  try {
    localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(stats));
  } catch {}
}

function loadCachedArchiveStats(): ArchiveApkStats {
  try {
    const raw = localStorage.getItem(ARCHIVE_STATS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ArchiveApkStats>;
      return {
        allTimeDownloads: typeof parsed.allTimeDownloads === 'number' ? parsed.allTimeDownloads : null,
        last30DaysDownloads:
          typeof parsed.last30DaysDownloads === 'number' ? parsed.last30DaysDownloads : null,
        last7DaysDownloads:
          typeof parsed.last7DaysDownloads === 'number' ? parsed.last7DaysDownloads : null,
        fetchedAt: typeof parsed.fetchedAt === 'number' ? parsed.fetchedAt : 0,
      };
    }
  } catch {}
  return DEFAULT_ARCHIVE_STATS;
}

function saveCachedArchiveStats(stats: ArchiveApkStats): void {
  try {
    localStorage.setItem(ARCHIVE_STATS_CACHE_KEY, JSON.stringify(stats));
  } catch {}
}

export async function fetchArchiveOrgApkStats(): Promise<ArchiveApkStats> {
  // 1. Primary: Archive.org Views/Downloads Short API (CORS-enabled JSON)
  try {
    const res = await fetch(`${ARCHIVE_APK_VIEWS_API}?_t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as Record<
        string,
        { all_time?: number; last_30day?: number; last_7day?: number; have_data?: boolean }
      >;
      const entry = json?.[ARCHIVE_APK_IDENTIFIER];
      if (entry && typeof entry.all_time === 'number') {
        const stats: ArchiveApkStats = {
          allTimeDownloads: entry.all_time,
          last30DaysDownloads: typeof entry.last_30day === 'number' ? entry.last_30day : null,
          last7DaysDownloads: typeof entry.last_7day === 'number' ? entry.last_7day : null,
          fetchedAt: Date.now(),
        };
        saveCachedArchiveStats(stats);
        return stats;
      }
    }
  } catch {}

  // 2. Secondary fallback: Archive.org Advanced Search stats API
  try {
    const res2 = await fetch(`${ARCHIVE_APK_SEARCH_API}&_t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (res2.ok) {
      const json2 = (await res2.json()) as {
        response?: { docs?: { downloads?: number; month?: number; week?: number }[] };
      };
      const firstDoc = json2?.response?.docs?.[0];
      if (firstDoc && typeof firstDoc.downloads === 'number') {
        const stats: ArchiveApkStats = {
          allTimeDownloads: firstDoc.downloads,
          last30DaysDownloads: typeof firstDoc.month === 'number' ? firstDoc.month : null,
          last7DaysDownloads: typeof firstDoc.week === 'number' ? firstDoc.week : null,
          fetchedAt: Date.now(),
        };
        saveCachedArchiveStats(stats);
        return stats;
      }
    }
  } catch {}

  return loadCachedArchiveStats();
}

let syncInFlight: Promise<void> | null = null;

export async function syncDeviceInstallState(options?: {
  forceInstalled?: boolean;
  markApkClicked?: boolean;
}): Promise<void> {
  if (syncInFlight) {
    await syncInFlight.catch(() => {});
  }

  const run = async () => {
    const deviceId = getOrCreateDeviceId();
    const ctx = detectDeviceContext();
    const installMode: InstallMode = options?.forceInstalled
      ? ctx.installMode === 'apk_webview'
        ? 'apk_webview'
        : 'pwa_standalone'
      : ctx.installMode;
    const isInstalledNow = Boolean(options?.forceInstalled || ctx.installed);
    const isApkClickNow = Boolean(options?.markApkClicked);

    const deviceRef = doc(db, 'appDevices', deviceId);
    const summaryRef = doc(db, 'appStats', 'summary');

    let deviceSnap;
    let summarySnap;
    try {
      [deviceSnap, summarySnap] = await Promise.all([getDoc(deviceRef), getDoc(summaryRef)]);
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, `appDevices/${deviceId}`);
      } catch {
        return;
      }
      return;
    }

    const batch = writeBatch(db);

    if (!deviceSnap.exists()) {
      batch.set(deviceRef, {
        deviceId,
        platform: ctx.platform,
        installMode,
        installed: isInstalledNow,
        apkDownloaded: isApkClickNow,
        appVersion: APP_VERSION,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });

      if (!summarySnap.exists()) {
        batch.set(summaryRef, {
          totalInstalledDevices: isInstalledNow ? 1 : 0,
          totalPwaInstalls: installMode === 'pwa_standalone' && isInstalledNow ? 1 : 0,
          totalApkClicks: isApkClickNow ? 1 : 0,
          totalWebUsers: 1,
          lastDeviceId: deviceId,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(summaryRef, {
          totalInstalledDevices: increment(isInstalledNow ? 1 : 0),
          totalPwaInstalls: increment(installMode === 'pwa_standalone' && isInstalledNow ? 1 : 0),
          totalApkClicks: increment(isApkClickNow ? 1 : 0),
          totalWebUsers: increment(1),
          lastDeviceId: deviceId,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        try {
          localStorage.setItem(HEARTBEAT_MS_KEY, String(Date.now()));
        } catch {}
      } catch (error) {
        if (isFirestoreOfflineError(error)) {
          return;
        }
        try {
          handleFirestoreError(error, OperationType.WRITE, `appDevices/${deviceId}`);
        } catch {}
      }
      return;
    }

    const prev = deviceSnap.data() as {
      installed?: boolean;
      apkDownloaded?: boolean;
    };
    const needInstallFlip = prev.installed === false && isInstalledNow;
    const needApkFlip = prev.apkDownloaded === false && isApkClickNow;

    if (!needInstallFlip && !needApkFlip) {
      let shouldBeat = false;
      try {
        const lastRaw = localStorage.getItem(HEARTBEAT_MS_KEY);
        const lastMs = lastRaw ? Number(lastRaw) : 0;
        if (!lastMs || Number.isNaN(lastMs) || Date.now() - lastMs >= HEARTBEAT_INTERVAL_MS) {
          shouldBeat = true;
        }
      } catch {
        shouldBeat = false;
      }

      if (!shouldBeat) return;

      try {
        await updateDoc(deviceRef, {
          appVersion: APP_VERSION,
          updatedAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
        });
        try {
          localStorage.setItem(HEARTBEAT_MS_KEY, String(Date.now()));
        } catch {}

        const savedReg = loadSavedUserRegistration();
        if (savedReg && savedReg.deviceId === deviceId) {
          await updateDoc(doc(db, 'registrations', deviceId), {
            installed: prev.installed === true || isInstalledNow,
            installMode,
            appVersion: APP_VERSION,
            updatedAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
          }).catch(() => {});
        }
      } catch {
        // Silent best-effort heartbeat
      }
      return;
    }

    const deviceUpdate: Record<string, unknown> = {
      appVersion: APP_VERSION,
      updatedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
    };
    if (needInstallFlip) {
      deviceUpdate.installed = true;
      deviceUpdate.installMode = installMode;
    }
    if (needApkFlip) {
      deviceUpdate.apkDownloaded = true;
    }

    batch.update(deviceRef, deviceUpdate);

    if (!summarySnap.exists()) {
      batch.set(summaryRef, {
        totalInstalledDevices: needInstallFlip ? 1 : 0,
        totalPwaInstalls: needInstallFlip && installMode === 'pwa_standalone' ? 1 : 0,
        totalApkClicks: needApkFlip ? 1 : 0,
        totalWebUsers: 1,
        lastDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(summaryRef, {
        totalInstalledDevices: increment(needInstallFlip ? 1 : 0),
        totalPwaInstalls: increment(
          needInstallFlip && installMode === 'pwa_standalone' ? 1 : 0
        ),
        totalApkClicks: increment(needApkFlip ? 1 : 0),
        lastDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      try {
        localStorage.setItem(HEARTBEAT_MS_KEY, String(Date.now()));
      } catch {}
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        return;
      }
      try {
        handleFirestoreError(error, OperationType.UPDATE, `appDevices/${deviceId}`);
      } catch {}
    }
  };

  syncInFlight = run().finally(() => {
    syncInFlight = null;
  });
  await syncInFlight;
}

export async function recordApkDownloadClick(): Promise<void> {
  await syncDeviceInstallState({ markApkClicked: true });
}

export async function recordPwaInstalledEvent(): Promise<void> {
  await syncDeviceInstallState({ forceInstalled: true });
}

function normalizePhoneDigits(raw: string): string {
  const urduDigits = '۰۱۲۳۴۵۶۷۸۹';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return raw
    .replace(/[۰-۹]/g, (d) => String(urduDigits.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadSavedUserRegistration(): UserRegistrationLocal | null {
  try {
    const raw = localStorage.getItem(REGISTRATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserRegistrationLocal>;
    const storedDeviceId = typeof parsed?.deviceId === 'string' ? parsed.deviceId : null;
    if (
      parsed &&
      typeof parsed.fullName === 'string' &&
      parsed.fullName.trim().length >= 2 &&
      typeof parsed.phoneNumber === 'string' &&
      parsed.phoneNumber.trim().length >= 7 &&
      isValidStoredDeviceId(storedDeviceId)
    ) {
      return {
        deviceId: storedDeviceId,
        fullName: parsed.fullName.trim(),
        phoneNumber: parsed.phoneNumber.trim(),
        registeredAt: Number(parsed.registeredAt) || Date.now(),
        updatedAt: Number(parsed.updatedAt) || Date.now(),
      };
    }
  } catch {}
  return null;
}

export async function submitUserRegistration(input: {
  fullName: string;
  phoneNumber: string;
}): Promise<UserRegistrationLocal> {
  const cleanName = input.fullName.replace(/\s+/g, ' ').trim();
  const cleanPhone = normalizePhoneDigits(input.phoneNumber);

  if (cleanName.length < 2 || cleanName.length > 60) {
    throw new Error('براہ کرم اپنا صحیح نام (کم از کم 2 حروف) درج کریں۔');
  }
  if (!/^[+0-9\-\s()]{7,20}$/.test(cleanPhone)) {
    throw new Error('براہ کرم درست موبائل نمبر درج کریں (مثلاً 03001234567)۔');
  }

  const deviceId = getOrCreateDeviceId();
  const ctx = detectDeviceContext();
  const existingLocal = loadSavedUserRegistration();
  const regRef = doc(db, 'registrations', deviceId);

  const basePayload = {
    deviceId,
    fullName: cleanName,
    phoneNumber: cleanPhone,
    platform: ctx.platform,
    installMode: ctx.installMode,
    installed: ctx.installed,
    appVersion: APP_VERSION,
  };

  try {
    if (existingLocal && existingLocal.deviceId === deviceId) {
      try {
        await updateDoc(regRef, {
          ...basePayload,
          updatedAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const code = (err as { code?: string })?.code;
        if (code === 'not-found' || msg.includes('No document to update')) {
          await setDoc(regRef, {
            ...basePayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
          });
        } else {
          throw err;
        }
      }
    } else {
      try {
        await setDoc(regRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
        });
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'permission-denied') {
          await updateDoc(regRef, {
            ...basePayload,
            updatedAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
          });
        } else {
          throw err;
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registrations/${deviceId}`);
  }

  // Ensure device record is also synced without blocking user feedback
  syncDeviceInstallState().catch(() => {});

  const now = Date.now();
  const saved: UserRegistrationLocal = {
    deviceId,
    fullName: cleanName,
    phoneNumber: cleanPhone,
    registeredAt: existingLocal?.registeredAt || now,
    updatedAt: now,
  };
  try {
    localStorage.setItem(REGISTRATION_STORAGE_KEY, JSON.stringify(saved));
    localStorage.setItem(HEARTBEAT_MS_KEY, String(now));
  } catch {}

  return saved;
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function fetchAdminRegistrySnapshot(): Promise<AdminRegistrySnapshot> {
  const isAdmin = await verifyUserIsAdmin(auth.currentUser);
  if (!isAdmin) {
    throw new Error('صرف تصدیق شدہ ایڈمن ہی صارفین اور ڈیوائسز کی فہرست دیکھ سکتا ہے۔');
  }

  let regSnap;
  let devSnap;
  try {
    const regQ = query(collection(db, 'registrations'), orderBy('updatedAt', 'desc'), limit(300));
    const devQ = query(collection(db, 'appDevices'), orderBy('updatedAt', 'desc'), limit(300));
    [regSnap, devSnap] = await Promise.all([getDocs(regQ), getDocs(devQ)]);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'registrations|appDevices');
  }

  const registrations: AdminRegistrationRecord[] = regSnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      deviceId: String(data.deviceId || d.id),
      fullName: String(data.fullName || ''),
      phoneNumber: String(data.phoneNumber || ''),
      platform: (data.platform as DevicePlatform) || 'android',
      installMode: (data.installMode as InstallMode) || 'web_browser',
      installed: Boolean(data.installed),
      appVersion: String(data.appVersion || APP_VERSION),
      createdAtMs: tsToMs(data.createdAt),
      updatedAtMs: tsToMs(data.updatedAt),
      lastActiveAtMs: tsToMs(data.lastActiveAt) || tsToMs(data.updatedAt),
    };
  });

  const devices: AdminDeviceRecord[] = devSnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      deviceId: String(data.deviceId || d.id),
      platform: (data.platform as DevicePlatform) || 'android',
      installMode: (data.installMode as InstallMode) || 'web_browser',
      installed: Boolean(data.installed),
      apkDownloaded: Boolean(data.apkDownloaded),
      appVersion: String(data.appVersion || APP_VERSION),
      createdAtMs: tsToMs(data.createdAt),
      updatedAtMs: tsToMs(data.updatedAt),
      lastActiveAtMs: tsToMs(data.lastActiveAt) || tsToMs(data.updatedAt),
    };
  });

  const now = Date.now();
  const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

  let installedCount = 0;
  let apkCount = 0;
  let pwaCount = 0;
  let active7dCount = 0;
  let inactive30dCount = 0;

  for (const dev of devices) {
    if (dev.installed) installedCount += 1;
    if (dev.installMode === 'apk_webview') apkCount += 1;
    if (dev.installMode === 'pwa_standalone') pwaCount += 1;
    if (dev.lastActiveAtMs > 0) {
      const age = now - dev.lastActiveAtMs;
      if (age <= SEVEN_DAYS) active7dCount += 1;
      if (age > THIRTY_DAYS) inactive30dCount += 1;
    }
  }

  return {
    registrations,
    devices,
    counts: {
      registeredCount: registrations.length,
      devicesCount: devices.length,
      installedCount,
      apkCount,
      pwaCount,
      active7dCount,
      inactive30dCount,
    },
  };
}

export async function deleteAdminRegistration(deviceId: string): Promise<void> {
  const isAdmin = await verifyUserIsAdmin(auth.currentUser);
  if (!isAdmin) {
    throw new Error('صرف تصدیق شدہ ایڈمن ہی ریکارڈ حذف کر سکتا ہے۔');
  }
  try {
    await deleteDoc(doc(db, 'registrations', deviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `registrations/${deviceId}`);
  }
}

export function useAppInstallStats(): CombinedInstallStats & { refreshStats: () => void } {
  const ctx = detectDeviceContext();
  const [fsStats, setFsStats] = useState<FirestoreAppStats>(() => loadCachedFirestoreStats());
  const [archiveStats, setArchiveStats] = useState<ArchiveApkStats>(() =>
    loadCachedArchiveStats()
  );
  const [isLoading, setIsLoading] = useState(true);

  const refreshArchive = useCallback(async () => {
    const next = await fetchArchiveOrgApkStats();
    setArchiveStats(next);
  }, []);

  useEffect(() => {
    syncDeviceInstallState();
    refreshArchive().finally(() => setIsLoading(false));

    const onInstalled = () => {
      recordPwaInstalledEvent();
    };
    window.addEventListener('appinstalled', onInstalled);

    const summaryRef = doc(db, 'appStats', 'summary');
    const unsub = onSnapshot(
      summaryRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<FirestoreAppStats>;
          const next: FirestoreAppStats = {
            totalInstalledDevices: Number(data.totalInstalledDevices) || 0,
            totalPwaInstalls: Number(data.totalPwaInstalls) || 0,
            totalApkClicks: Number(data.totalApkClicks) || 0,
            totalWebUsers: Number(data.totalWebUsers) || 0,
          };
          saveCachedFirestoreStats(next);
          setFsStats(next);
        }
        setIsLoading(false);
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          try {
            handleFirestoreError(error, OperationType.GET, 'appStats/summary');
          } catch {}
        }
        setIsLoading(false);
      }
    );

    return () => {
      window.removeEventListener('appinstalled', onInstalled);
      unsub();
    };
  }, [refreshArchive]);

  const refreshStats = useCallback(() => {
    setIsLoading(true);
    Promise.all([syncDeviceInstallState(), refreshArchive()]).finally(() =>
      setIsLoading(false)
    );
  }, [refreshArchive]);

  return {
    ...fsStats,
    ...archiveStats,
    currentDeviceInstalled: ctx.installed,
    currentInstallMode: ctx.installMode,
    isLoading,
    refreshStats,
  };
}
