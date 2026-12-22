import {
  JamaatKey,
  JamaatScheduleItem,
  PrayerCache,
  resolveJamaatTime24,
} from './prayerEngine';

export interface AutoSilentSlot {
  key: JamaatKey;
  labelUrdu: string;
  start: string;
  end: string;
  enabled: boolean;
}

export type PrayerSilentMode = 'vibrate';

export interface StoredAutoSilentConfig {
  masterEnabled: boolean;
  customized: boolean;
  silentMode: PrayerSilentMode;
  slots: AutoSilentSlot[];
}

export interface NativeAutoSilentStatus {
  isNative: boolean;
  dndGranted: boolean;
  exactAlarmGranted: boolean;
  batteryOptIgnored: boolean;
  enabled: boolean;
  silentMode: PrayerSilentMode;
  activeCount: number;
  currentlySilent: boolean;
}

export interface SafeMobileStatus {
  isNative: boolean;
  sdkInt: number;
  privateDnsSupported: boolean;
  privateDnsActive: boolean;
  privateDnsServer: string;
}

export const AUTO_SILENT_STORAGE_KEY = 'khanqah_auto_silent_user_config_v1';

interface AndroidBridge {
  isNativeAndroid?: () => boolean;
  checkLiveUpdate?: () => void;
  forceLiveRefresh?: () => void;
  getAppVersionCode?: () => number;
  getAppVersionName?: () => string;
  checkApkUpdate?: () => void;
  downloadAndInstallApkUpdate?: () => void;
  installDownloadedApkAgain?: () => void;
  saveApkToSystemDownloads?: () => void;
  uninstallOldAppToInstallNew?: () => void;
  isDndPermissionGranted?: () => boolean;
  requestDndPermission?: () => void;
  hasExactAlarmPermission?: () => boolean;
  requestExactAlarmPermission?: () => void;
  hasNotificationPermission?: () => boolean;
  requestNotificationPermission?: () => void;
  openNotificationSettings?: () => void;
  sendTestNotification?: () => boolean;
  showUpdateNotification?: (title: string, body: string, subText: string) => void;
  saveAutoSilentSchedule?: (jsonConfig: string) => string;
  getAutoSilentConfigJson?: () => string;
  getAutoSilentStatus?: () => string;
  setSilentNow?: (silent: boolean) => boolean;
  isIgnoringBatteryOptimizations?: () => boolean;
  requestBatteryOptimizationExemption?: () => void;
  openAppBatterySettings?: () => void;
  openDndSettings?: () => void;
  openAutoSilentSettings?: () => void;
  openSoundSettings?: () => void;
  getSafeMobileStatus?: () => string;
  openPrivateDnsSettings?: (hostname: string) => void;
  hasLocationPermission?: () => boolean;
  requestNativeLocation?: () => void;
  openAppLocationSettings?: () => void;
  openDeviceLocationSettings?: () => void;
  isPrayerBeepEnabled?: () => boolean;
  setPrayerBeepEnabled?: (enabled: boolean) => void;
  testPrayerBeep?: () => void;
  downloadRemoteFileToDownloads?: (
    url: string,
    fileName: string,
    mimeType: string,
    displayTitle: string
  ) => boolean;
  saveBase64FileToDownloads?: (base64Data: string, fileName: string, mimeType: string) => boolean;
  shareBase64File?: (base64Data: string, fileName: string, mimeType: string, shareText: string) => boolean;
  openExternalUrl?: (url: string) => void;
  exitApp?: () => void;
}

export function getAndroidBridge(): AndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Android?: AndroidBridge };
  return w.Android || null;
}

export function getNativeSafeMobileStatus(): SafeMobileStatus {
  const bridge = getAndroidBridge();
  const fallback: SafeMobileStatus = {
    isNative: isRunningInNativeApk(),
    sdkInt: 0,
    privateDnsSupported: true,
    privateDnsActive: false,
    privateDnsServer: '',
  };
  if (!bridge || typeof bridge.getSafeMobileStatus !== 'function') {
    return fallback;
  }
  try {
    const parsed = JSON.parse(bridge.getSafeMobileStatus());
    return {
      isNative: Boolean(parsed?.isNative ?? true),
      sdkInt: Number(parsed?.sdkInt || 0),
      privateDnsSupported: Boolean(parsed?.privateDnsSupported ?? true),
      privateDnsActive: Boolean(parsed?.privateDnsActive),
      privateDnsServer: String(parsed?.privateDnsServer || ''),
    };
  } catch {
    return fallback;
  }
}

export function getNativeNotificationGranted(): boolean {
  const bridge = getAndroidBridge();
  if (!bridge) return false;
  try {
    if (typeof bridge.hasNotificationPermission === 'function') {
      return Boolean(bridge.hasNotificationPermission());
    }
  } catch {
    // Ignore bridge lookup errors
  }
  return false;
}

export function isRunningInNativeApk(): boolean {
  const bridge = getAndroidBridge();
  if (!bridge) return false;
  try {
    if (typeof bridge.isNativeAndroid === 'function') {
      return Boolean(bridge.isNativeAndroid());
    }
    return typeof bridge.openDndSettings === 'function';
  } catch {
    return false;
  }
}

export function getNativeAutoSilentStatus(): NativeAutoSilentStatus {
  const bridge = getAndroidBridge();
  const defaultStatus: NativeAutoSilentStatus = {
    isNative: isRunningInNativeApk(),
    dndGranted: false,
    exactAlarmGranted: true,
    batteryOptIgnored: true,
    enabled: false,
    silentMode: 'vibrate',
    activeCount: 0,
    currentlySilent: false,
  };
  if (!bridge) return defaultStatus;
  try {
    if (typeof bridge.getAutoSilentStatus === 'function') {
      const parsed = JSON.parse(bridge.getAutoSilentStatus());
      const silentMode: PrayerSilentMode = 'vibrate';
      return {
        isNative: Boolean(parsed?.isNative ?? true),
        dndGranted: Boolean(parsed?.dndGranted),
        exactAlarmGranted: Boolean(parsed?.exactAlarmGranted ?? true),
        batteryOptIgnored: Boolean(parsed?.batteryOptIgnored ?? true),
        enabled: Boolean(parsed?.enabled),
        silentMode,
        activeCount: Number(parsed?.activeCount || 0),
        currentlySilent: Boolean(parsed?.currentlySilent),
      };
    }
    if (typeof bridge.isDndPermissionGranted === 'function') {
      return {
        ...defaultStatus,
        isNative: true,
        dndGranted: Boolean(bridge.isDndPermissionGranted()),
      };
    }
  } catch {
    // Fallback cleanly
  }
  return defaultStatus;
}

export function shiftMinutes24(time24: string, deltaMinutes: number): string {
  const [hStr, mStr] = (time24 || '12:00').split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return time24;
  let total = (h * 60 + m + deltaMinutes) % (24 * 60);
  if (total < 0) total += 24 * 60;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function buildDefaultAutoSilentSlots(
  officialSchedule?: Record<JamaatKey, JamaatScheduleItem>,
  prayerData?: PrayerCache | null
): AutoSilentSlot[] {
  const specs: {
    key: JamaatKey;
    labelUrdu: string;
    fallback: string;
    before: number;
    after: number;
  }[] = [
    { key: 'Fajr', labelUrdu: '🌅 فجر (Fajr)', fallback: '06:00', before: -10, after: 20 },
    { key: 'Dhuhr', labelUrdu: '☀️ ظہر (Dhuhr)', fallback: '13:30', before: -10, after: 20 },
    { key: 'Asr', labelUrdu: '🌤️ عصر (Asr)', fallback: '16:00', before: -10, after: 20 },
    { key: 'Maghrib', labelUrdu: '🌇 مغرب (Maghrib)', fallback: '17:20', before: -5, after: 20 },
    { key: 'Isha', labelUrdu: '🌙 عشاء (Isha)', fallback: '19:00', before: -10, after: 25 },
    { key: 'Jummah', labelUrdu: '🕌 جمعہ (Jummah)', fallback: '13:30', before: -30, after: 30 },
  ];

  return specs.map((spec) => {
    const base24 =
      officialSchedule && officialSchedule[spec.key]
        ? resolveJamaatTime24(spec.key, officialSchedule[spec.key], prayerData || null)
        : spec.fallback;
    return {
      key: spec.key,
      labelUrdu: spec.labelUrdu,
      start: shiftMinutes24(base24, spec.before),
      end: shiftMinutes24(base24, spec.after),
      enabled: true,
    };
  });
}

export function loadAutoSilentConfig(
  officialSchedule?: Record<JamaatKey, JamaatScheduleItem>,
  prayerData?: PrayerCache | null
): StoredAutoSilentConfig {
  const defaults = buildDefaultAutoSilentSlots(officialSchedule, prayerData);

  // Check current origin's localStorage first
  let localParsed: Partial<StoredAutoSilentConfig> | null = null;
  try {
    const raw = localStorage.getItem(AUTO_SILENT_STORAGE_KEY);
    if (raw) {
      localParsed = JSON.parse(raw) as Partial<StoredAutoSilentConfig>;
    }
  } catch {
    localParsed = null;
  }

  // CRITICAL: WebView loads https://naqshbandia.github.io online and http://localhost offline.
  // Those two origins have separate localStorage stores, so always treat native SharedPreferences as source of truth
  // whenever the current origin hasn't explicitly customized yet (or when running inside native APK).
  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.getAutoSilentConfigJson === 'function') {
    try {
      const nativeRaw = bridge.getAutoSilentConfigJson();
      if (nativeRaw) {
        const nativeObj = JSON.parse(nativeRaw) as {
          hasSaved?: boolean;
          enabled?: boolean;
          silentMode?: string;
          slots?: AutoSilentSlot[];
        };
        const nativeMode: PrayerSilentMode = 'vibrate';
        if (nativeObj?.hasSaved && Array.isArray(nativeObj.slots) && nativeObj.slots.length > 0) {
          const byKey = new Map<string, AutoSilentSlot>();
          for (const s of nativeObj.slots) {
            if (s && s.key) byKey.set(s.key, s);
          }
          const mergedFromNative = defaults.map((def) => {
            const saved = byKey.get(def.key);
            if (!saved) return def;
            return {
              key: def.key,
              labelUrdu: def.labelUrdu,
              start: saved.start || def.start,
              end: saved.end || def.end,
              enabled: saved.enabled !== false,
            };
          });
          const resolved: StoredAutoSilentConfig = {
            masterEnabled: nativeObj.enabled !== false,
            customized: true,
            silentMode: nativeMode,
            slots: mergedFromNative,
          };
          try {
            localStorage.setItem(AUTO_SILENT_STORAGE_KEY, JSON.stringify(resolved));
          } catch {
            // Ignore storage errors
          }
          return resolved;
        }
      }
    } catch {
      // Fallback cleanly to localStorage below
    }
  }

  try {
    if (!localParsed) {
      return {
        masterEnabled: true,
        customized: false,
        silentMode: 'vibrate',
        slots: defaults,
      };
    }
    const masterEnabled = localParsed.masterEnabled !== false;
    const customized = Boolean(localParsed.customized);
    const silentMode: PrayerSilentMode = 'vibrate';
    if (!customized || !Array.isArray(localParsed.slots) || localParsed.slots.length === 0) {
      return {
        masterEnabled,
        customized: false,
        silentMode,
        slots: defaults,
      };
    }
    // Merge saved overrides with canonical slot keys so nothing is ever missing
    const byKey = new Map<string, AutoSilentSlot>();
    for (const s of localParsed.slots) {
      if (s && s.key) byKey.set(s.key, s);
    }
    const mergedSlots = defaults.map((def) => {
      const saved = byKey.get(def.key);
      if (!saved) return def;
      return {
        key: def.key,
        labelUrdu: def.labelUrdu,
        start: saved.start || def.start,
        end: saved.end || def.end,
        enabled: saved.enabled !== false,
      };
    });
    return {
      masterEnabled,
      customized: true,
      silentMode,
      slots: mergedSlots,
    };
  } catch {
    return {
      masterEnabled: true,
      customized: false,
      silentMode: 'vibrate',
      slots: defaults,
    };
  }
}

export function saveAndSyncAutoSilentConfig(
  config: StoredAutoSilentConfig
): { saved: boolean; nativeResult: string } {
  const silentMode: PrayerSilentMode = 'vibrate';
  const normalized: StoredAutoSilentConfig = {
    ...config,
    silentMode,
  };
  try {
    localStorage.setItem(AUTO_SILENT_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }

  const bridge = getAndroidBridge();
  if (!bridge || typeof bridge.saveAutoSilentSchedule !== 'function') {
    return { saved: true, nativeResult: 'WEB_ONLY' };
  }

  try {
    const payload = JSON.stringify({
      enabled: normalized.masterEnabled,
      silentMode: normalized.silentMode,
      slots: normalized.slots,
    });
    const res = bridge.saveAutoSilentSchedule(payload) || 'OK';
    if (normalized.masterEnabled && typeof bridge.setPrayerBeepEnabled === 'function') {
      bridge.setPrayerBeepEnabled(true);
    }
    return { saved: true, nativeResult: res };
  } catch {
    return { saved: true, nativeResult: 'ERROR' };
  }
}

export function syncAutoSilentFromAppBoot(
  officialSchedule?: Record<JamaatKey, JamaatScheduleItem>,
  prayerData?: PrayerCache | null
): NativeAutoSilentStatus {
  const config = loadAutoSilentConfig(officialSchedule, prayerData);
  saveAndSyncAutoSilentConfig(config);
  return getNativeAutoSilentStatus();
}

export type LocationFailureReason =
  | 'OLD_APK_NO_GPS'
  | 'PERMISSION_DENIED'
  | 'PERMISSION_PERMANENTLY_DENIED'
  | 'LOCATION_DISABLED'
  | 'TIMEOUT'
  | 'UNSUPPORTED';

export class LocationRequestError extends Error {
  reason: LocationFailureReason;
  constructor(reason: LocationFailureReason, message?: string) {
    super(message || reason);
    this.reason = reason;
  }
}

export function hasNativeLocationBridge(): boolean {
  const bridge = getAndroidBridge();
  return Boolean(bridge && typeof bridge.requestNativeLocation === 'function');
}

function mapNativeErrorToReason(code?: string): LocationFailureReason {
  switch (code) {
    case 'PERMISSION_PERMANENTLY_DENIED':
      return 'PERMISSION_PERMANENTLY_DENIED';
    case 'PERMISSION_DENIED':
      return 'PERMISSION_DENIED';
    case 'LOCATION_DISABLED':
      return 'LOCATION_DISABLED';
    case 'TIMEOUT':
      return 'TIMEOUT';
    default:
      return 'PERMISSION_DENIED';
  }
}

export function requestCurrentCoordinates(): Promise<{ lat: number; lng: number }> {
  const bridge = getAndroidBridge();

  if (bridge && typeof bridge.requestNativeLocation === 'function') {
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('kdf-native-location', handleNativeLoc as EventListener);
        reject(new LocationRequestError('TIMEOUT'));
      }, 10000);

      const handleNativeLoc = (ev: Event) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener('kdf-native-location', handleNativeLoc as EventListener);
        const detail = (ev as CustomEvent<{ lat?: number; lng?: number; error?: string }>).detail;
        if (detail && typeof detail.lat === 'number' && typeof detail.lng === 'number') {
          resolve({ lat: detail.lat, lng: detail.lng });
          return;
        }
        reject(new LocationRequestError(mapNativeErrorToReason(detail?.error), detail?.error));
      };

      window.addEventListener('kdf-native-location', handleNativeLoc as EventListener);
      try {
        bridge.requestNativeLocation?.();
      } catch (err) {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          window.removeEventListener('kdf-native-location', handleNativeLoc as EventListener);
          reject(
            new LocationRequestError(
              'PERMISSION_DENIED',
              err instanceof Error ? err.message : 'LOCATION_ERROR'
            )
          );
        }
      }
    });
  }

  const runningNativeWithoutLocBridge = isRunningInNativeApk();

  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new LocationRequestError(
          runningNativeWithoutLocBridge ? 'OLD_APK_NO_GPS' : 'UNSUPPORTED'
        )
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (runningNativeWithoutLocBridge) {
          reject(new LocationRequestError('OLD_APK_NO_GPS', err?.message));
          return;
        }
        const reason: LocationFailureReason =
          err?.code === 1
            ? 'PERMISSION_DENIED'
            : err?.code === 2
            ? 'LOCATION_DISABLED'
            : err?.code === 3
            ? 'TIMEOUT'
            : 'PERMISSION_DENIED';
        reject(new LocationRequestError(reason, err?.message));
      },
      { enableHighAccuracy: false, timeout: runningNativeWithoutLocBridge ? 4000 : 9000, maximumAge: 600000 }
    );
  });
}

