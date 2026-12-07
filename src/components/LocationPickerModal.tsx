import React, { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  LocateFixed,
  Search,
  Globe,
  Settings,
  Loader2,
  CalendarDays,
  AlertCircle,
  DownloadCloud,
} from 'lucide-react';
import {
  CityLocationPreset,
  PRESET_WORLD_CITIES,
  resolveCoordsViaIp,
  searchWorldCities,
} from '../utils/prayerEngine';
import {
  LocationFailureReason,
  getAndroidBridge,
  isRunningInNativeApk,
} from '../utils/nativeAutoSilent';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getAppExtraStrings,
  getDir,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  failureReason: LocationFailureReason | null;
  currentCityLabel: string;
  onSelectCoordinates: (lat: number, lng: number, cityName: string) => Promise<void>;
  onRetryGps: () => Promise<void>;
  onSelectBannuPermanent: () => void;
  isDark: boolean;
  lang?: AppLanguage;
}

const EN_CITY_NAMES: Record<string, string> = {
  peshawar: 'Peshawar, Pakistan',
  kohat: 'Kohat, Pakistan',
  karak: 'Karak, Pakistan',
  lakki: 'Lakki Marwat, Pakistan',
  dikhan: 'Dera Ismail Khan, Pakistan',
  tank: 'Tank, Pakistan',
  islamabad: 'Islamabad, Pakistan',
  rawalpindi: 'Rawalpindi, Pakistan',
  lahore: 'Lahore, Pakistan',
  karachi: 'Karachi, Pakistan',
  multan: 'Multan, Pakistan',
  faisalabad: 'Faisalabad, Pakistan',
  quetta: 'Quetta, Pakistan',
  abbottabad: 'Abbottabad, Pakistan',
  swat: 'Swat (Mingora), Pakistan',
  mardan: 'Mardan, Pakistan',
  nowshera: 'Nowshera, Pakistan',
  muzaffarabad: 'Muzaffarabad, Kashmir',
  makkah: 'Makkah, Saudi Arabia',
  madinah: 'Madinah, Saudi Arabia',
  riyadh: 'Riyadh, Saudi Arabia',
  jeddah: 'Jeddah, Saudi Arabia',
  dubai: 'Dubai, UAE',
  abudhabi: 'Abu Dhabi, UAE',
  doha: 'Doha, Qatar',
  kuwait: 'Kuwait City, Kuwait',
  muscat: 'Muscat, Oman',
  london: 'London, UK',
  birmingham: 'Birmingham, UK',
  manchester: 'Manchester, UK',
  istanbul: 'Istanbul, Turkey',
  newyork: 'New York, USA',
  toronto: 'Toronto, Canada',
  kualalumpur: 'Kuala Lumpur, Malaysia',
};

export const LocationPickerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  failureReason,
  currentCityLabel,
  onSelectCoordinates,
  onRetryGps,
  onSelectBannuPermanent,
  isDark,
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [cities, setCities] = useState<CityLocationPreset[]>(PRESET_WORLD_CITIES.slice(0, 12));
  const [isSearching, setIsSearching] = useState(false);
  const [isApplyingCity, setIsApplyingCity] = useState<string | null>(null);
  const [isRetryingGps, setIsRetryingGps] = useState(false);

  const [ipLookupState, setIpLookupState] = useState<
    'idle' | 'loading' | 'ready' | 'failed'
  >('idle');
  const [ipLocation, setIpLocation] = useState<{
    lat: number;
    lng: number;
    cityName: string;
  } | null>(null);

  const isNative = isRunningInNativeApk();
  const bridge = getAndroidBridge();

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setCities(PRESET_WORLD_CITIES.slice(0, 12));

    let active = true;
    setIpLookupState('loading');
    resolveCoordsViaIp().then((res) => {
      if (!active) return;
      if (res) {
        setIpLocation(res);
        setIpLookupState('ready');
      } else {
        setIpLookupState('failed');
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setCities(PRESET_WORLD_CITIES.slice(0, 12));
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      const results = await searchWorldCities(trimmed);
      if (!cancelled) {
        setCities(results);
        setIsSearching(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, isOpen]);

  if (!isOpen) return null;

  const getFailureExplanation = (): {
    title: string;
    body: string;
    showUpdateHint?: boolean;
    showAppSettingsBtn?: boolean;
    showDeviceLocationBtn?: boolean;
  } | null => {
    if (!failureReason) return null;

    switch (failureReason) {
      case 'OLD_APK_NO_GPS':
        return {
          title: isUrFamily
            ? 'پرانے ایپ ورژن میں آٹو GPS اجازت شامل نہیں'
            : 'Older APK version lacks GPS permission',
          body: isUrFamily
            ? 'آپ کے موبائل میں ایپ کا پرانا APK انسٹال ہے اس لیے موبائل GPS کی اجازت نہیں مانگ سکا۔ اوپر سنہری پٹی میں "اپڈیٹ کریں" دبا کر نیا ایپ انسٹال کریں — یا ابھی نیچے سے خودکار انٹرنیٹ لوکیشن یا اپنا شہر منتخب کر لیں!'
            : 'Your installed APK is an older build without GPS prompt. Please install the latest APK update or select your city / IP location below.',
          showUpdateHint: true,
        };
      case 'PERMISSION_PERMANENTLY_DENIED':
        return {
          title: isUrFamily
            ? 'موبائل سیٹنگز سے لوکیشن کی اجازت بند ہے'
            : 'Location permission is blocked in Settings',
          body: isUrFamily
            ? 'نیچے "ایپ اجازت کھولیں" بٹن دبائیں، پھر Permissions → Location کو Allow کر کے واپس آئیں — یا نیچے سے اپنا شہر منتخب کریں۔'
            : 'Tap Open App Permissions below and allow Location, or pick your city below.',
          showAppSettingsBtn: Boolean(bridge?.openAppLocationSettings),
        };
      case 'LOCATION_DISABLED':
        return {
          title: isUrFamily
            ? 'موبائل کا GPS / Location بٹن بند ہے'
            : 'Device GPS / Location is turned off',
          body: isUrFamily
            ? 'براہِ کرم موبائل کا Location (GPS) آن کر کے دوبارہ کوشش کریں، یا نیچے سے اپنا شہر منتخب کریں۔'
            : 'Please enable device Location (GPS) and retry, or select your city below.',
          showDeviceLocationBtn: Boolean(bridge?.openDeviceLocationSettings),
        };
      case 'TIMEOUT':
        return {
          title: isUrFamily ? 'GPS سگنل فوری موصول نہیں ہوا' : 'GPS Signal Timed Out',
          body: isUrFamily
            ? 'اندرونی کمرے میں سگنل کمزور ہونے کی وجہ سے GPS وقت پر نہیں ملا۔ آپ نیچے سے خودکار انٹرنیٹ لوکیشن یا اپنا شہر 1 کلک میں سیٹ کر سکتے ہیں۔'
            : 'Weak indoor GPS signal. You can use automatic IP location or select your city below.',
        };
      default:
        return {
          title: isUrFamily ? 'GPS لوکیشن کی اجازت نہیں ملی' : 'GPS Location Permission Unavailable',
          body: isUrFamily
            ? 'موبائل یا براؤزر نے GPS کی اجازت روکی ہوئی ہے۔ آپ نیچے دی گئی خودکار انٹرنیٹ لوکیشن استعمال کر سکتے ہیں یا اپنا شہر خود منتخب کر سکتے ہیں۔'
            : 'GPS permission was denied. You can apply the automatic IP location or select any city below.',
          showAppSettingsBtn: Boolean(isNative && bridge?.openAppLocationSettings),
        };
    }
  };

  const failureInfo = getFailureExplanation();

  const handleApplyCity = async (
    id: string,
    lat: number,
    lng: number,
    cityName: string
  ) => {
    if (isApplyingCity) return;
    setIsApplyingCity(id);
    try {
      await onSelectCoordinates(lat, lng, cityName);
      onClose();
    } finally {
      setIsApplyingCity(null);
    }
  };

  const handleRetryClick = async () => {
    if (isRetryingGps) return;
    setIsRetryingGps(true);
    try {
      await onRetryGps();
    } finally {
      setIsRetryingGps(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md max-h-[88vh] rounded-3xl border-2 border-[#C49A45] shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#064326] via-[#0c2317] to-[#064326] text-white px-4 py-3 border-b border-[#C49A45]/70 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-5 h-5 text-[#F5B942] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#F5B942] leading-tight">
                {ex.locationModalTitle}
              </h2>
              <p className="text-[11px] text-[#f0faf4]/80 truncate">
                {currentCityLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
            aria-label={t.closeBtn}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* Why GPS failed + Direct Settings / APK Fix */}
          {failureInfo && (
            <div
              className={`rounded-2xl border p-3 space-y-2 ${
                isDark
                  ? 'bg-amber-500/12 border-amber-400/45 text-amber-100'
                  : 'bg-amber-50 border-amber-400/70 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <div className="font-extrabold">{failureInfo.title}</div>
                  <p className="opacity-90">{failureInfo.body}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {failureInfo.showUpdateHint && bridge?.downloadAndInstallApkUpdate && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      bridge.downloadAndInstallApkUpdate?.();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] text-white border border-[#F5B942] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <DownloadCloud className="w-3.5 h-3.5 text-[#F5B942]" />
                    <span>{ex.bannerUpgradeBtn}</span>
                  </button>
                )}

                {failureInfo.showAppSettingsBtn && bridge?.openAppLocationSettings && (
                  <button
                    type="button"
                    onClick={() => bridge.openAppLocationSettings?.()}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] text-white border border-[#F5B942] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#F5B942]" />
                    <span>{isUrFamily ? 'ایپ لوکیشن اجازت کھولیں' : 'Open App Permissions'}</span>
                  </button>
                )}

                {failureInfo.showDeviceLocationBtn && bridge?.openDeviceLocationSettings && (
                  <button
                    type="button"
                    onClick={() => bridge.openDeviceLocationSettings?.()}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] text-white border border-[#F5B942] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-[#F5B942]" />
                    <span>{isUrFamily ? 'موبائل GPS آن کریں' : 'Enable Device GPS'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRetryClick}
                  disabled={isRetryingGps}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    isDark
                      ? 'bg-white/10 border-white/25 text-white hover:bg-white/15'
                      : 'bg-white border-amber-500/50 text-amber-950 hover:bg-amber-100/60'
                  }`}
                >
                  {isRetryingGps ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LocateFixed className="w-3.5 h-3.5" />
                  )}
                  <span>{ex.locationAutoGpsBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Auto Internet IP Location Card */}
          <div
            className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
              isDark
                ? 'bg-[#0c2317] border-[#C49A45]/45'
                : 'bg-white border-[#C49A45]/30 shadow-2xs'
            }`}
          >
            <div className="min-w-0 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#F5B942] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold opacity-75">
                  {ex.locationAutoGpsBtn}
                </div>
                <div className="text-xs sm:text-sm font-extrabold truncate">
                  {ipLookupState === 'loading'
                    ? t.loadingLabel
                    : ipLookupState === 'ready' && ipLocation
                    ? ipLocation.cityName
                    : isUrFamily
                      ? 'انٹرنیٹ لوکیشن دستیاب نہیں — نیچے سے شہر چُنیں'
                      : 'Auto IP location unavailable — select city below'}
                </div>
              </div>
            </div>

            {ipLookupState === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#F5B942] shrink-0" />
            ) : (
              ipLookupState === 'ready' &&
              ipLocation && (
                <button
                  type="button"
                  onClick={() =>
                    handleApplyCity(
                      'ip-auto',
                      ipLocation.lat,
                      ipLocation.lng,
                      ipLocation.cityName
                    )
                  }
                  disabled={Boolean(isApplyingCity)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] border border-[#f0faf4]/40 text-[11px] font-extrabold shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {isApplyingCity === 'ip-auto' ? t.loadingLabel : ex.locationApplyBtn}
                </button>
              )
            )}
          </div>

          {/* Official Bannu 1-Click Option */}
          <button
            type="button"
            onClick={() => {
              onSelectBannuPermanent();
              onClose();
            }}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#C49A45]/20 via-[#F5B942]/18 to-[#C49A45]/20 border border-[#F5B942] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:brightness-105"
          >
            <CalendarDays className="w-4 h-4 text-[#b45309] dark:text-[#F5B942] shrink-0" />
            <span>{ex.bannuModalTitle}</span>
          </button>

          {/* Search Worldwide Cities */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 opacity-55 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ex.locationSearchPh}
                className={`w-full min-h-[42px] ps-9 pe-3 py-2 rounded-xl border text-xs sm:text-sm outline-none focus:ring-2 focus:ring-[#F5B942] ${
                  isDark
                    ? 'bg-[#09150f] border-[#C49A45]/40 text-[#f0faf4] placeholder:text-[#f0faf4]/45'
                    : 'bg-white border-[#C49A45]/25 text-[#064326] placeholder:text-[#064326]/45'
                }`}
              />
              {isSearching && (
                <Loader2 className="w-4 h-4 animate-spin text-[#F5B942] absolute top-1/2 -translate-y-1/2 end-3" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {cities.map((city) => {
                const busy = isApplyingCity === city.id;
                const enName = EN_CITY_NAMES[city.id] || city.labelUrdu;
                const cityLabel = pickLocalizedText(lang, city.labelUrdu, enName);
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() =>
                      handleApplyCity(city.id, city.lat, city.lng, cityLabel)
                    }
                    disabled={Boolean(isApplyingCity)}
                    className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-start text-[11px] sm:text-xs font-bold flex items-center justify-between gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/35 hover:border-[#F5B942] text-[#f0faf4]'
                        : 'bg-white border-[#C49A45]/25 hover:border-[#064326] text-[#064326]'
                    }`}
                  >
                    <span className="truncate">{cityLabel}</span>
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[#F5B942]" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#F5B942]" />
                    )}
                  </button>
                );
              })}
            </div>

            {cities.length === 0 && !isSearching && (
              <p className="text-center text-xs opacity-70 py-2">
                {ex.searchNoResults}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
