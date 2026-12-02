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

interface Props {
  isOpen: boolean;
  onClose: () => void;
  failureReason: LocationFailureReason | null;
  currentCityLabel: string;
  onSelectCoordinates: (lat: number, lng: number, cityName: string) => Promise<void>;
  onRetryGps: () => Promise<void>;
  onSelectBannuPermanent: () => void;
  isDark: boolean;
}

export const LocationPickerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  failureReason,
  currentCityLabel,
  onSelectCoordinates,
  onRetryGps,
  onSelectBannuPermanent,
  isDark,
}) => {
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
          title: 'پرانے ایپ ورژن میں آٹو GPS اجازت شامل نہیں',
          body: 'آپ کے موبائل میں ایپ کا پرانا APK انسٹال ہے اس لیے موبائل GPS کی اجازت نہیں مانگ سکا۔ اوپر سبز/سنہری پٹی میں "اپڈیٹ کریں" دبا کر نیا ایپ انسٹال کریں — یا ابھی نیچے سے خودکار انٹرنیٹ لوکیشن یا اپنا شہر منتخب کر لیں!',
          showUpdateHint: true,
        };
      case 'PERMISSION_PERMANENTLY_DENIED':
        return {
          title: 'موبائل سیٹنگز سے لوکیشن کی اجازت بند ہے',
          body: 'نیچے "ایپ اجازت کھولیں" بٹن دبائیں، پھر Permissions → Location کو Allow کر کے واپس آئیں — یا نیچے سے اپنا شہر منتخب کریں۔',
          showAppSettingsBtn: Boolean(bridge?.openAppLocationSettings),
        };
      case 'LOCATION_DISABLED':
        return {
          title: 'موبائل کا GPS / Location بٹن بند ہے',
          body: 'براہِ کرم موبائل کا Location (GPS) آن کر کے دوبارہ کوشش کریں، یا نیچے سے اپنا شہر منتخب کریں۔',
          showDeviceLocationBtn: Boolean(bridge?.openDeviceLocationSettings),
        };
      case 'TIMEOUT':
        return {
          title: 'GPS سگنل فوری موصول نہیں ہوا',
          body: 'اندرونی کمرے میں سگنل کمزور ہونے کی وجہ سے GPS وقت پر نہیں ملا۔ آپ نیچے سے خودکار انٹرنیٹ لوکیشن یا اپنا شہر 1 کلک میں سیٹ کر سکتے ہیں۔',
        };
      default:
        return {
          title: 'GPS لوکیشن کی اجازت نہیں ملی',
          body: 'موبائل یا براؤزر نے GPS کی اجازت روکی ہوئی ہے۔ آپ نیچے دی گئی خودکار انٹرنیٹ لوکیشن استعمال کر سکتے ہیں یا اپنا شہر خود منتخب کر سکتے ہیں۔',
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
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md max-h-[88vh] rounded-3xl border-2 border-[#d4af37] shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#081b11] text-emerald-50' : 'bg-[#f8fbf9] text-[#0f2419]'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#064326] via-[#095932] to-[#064326] text-white px-4 py-3 border-b border-[#d4af37]/60 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-5 h-5 text-[#00ff99] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#fef08a] leading-tight">
                لوکیشن اور شہر کا انتخاب
              </h2>
              <p className="text-[11px] text-emerald-100/85 truncate">
                موجودہ فعال: {currentCityLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
            aria-label="بند کریں"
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
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] text-white border border-[#d4af37] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <DownloadCloud className="w-3.5 h-3.5 text-[#00ff99]" />
                    <span>نیا ایپ APK ابھی اپڈیٹ کریں</span>
                  </button>
                )}

                {failureInfo.showAppSettingsBtn && bridge?.openAppLocationSettings && (
                  <button
                    type="button"
                    onClick={() => bridge.openAppLocationSettings?.()}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] text-white border border-[#d4af37] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#00ff99]" />
                    <span>ایپ لوکیشن اجازت کھولیں</span>
                  </button>
                )}

                {failureInfo.showDeviceLocationBtn && bridge?.openDeviceLocationSettings && (
                  <button
                    type="button"
                    onClick={() => bridge.openDeviceLocationSettings?.()}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] text-white border border-[#d4af37] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-[#00ff99]" />
                    <span>موبائل GPS آن کریں</span>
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
                  <span>GPS دوبارہ آزمائیں</span>
                </button>
              </div>
            </div>
          )}

          {/* Auto Internet IP Location Card */}
          <div
            className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
              isDark
                ? 'bg-[#0d2719] border-[#00ff99]/35'
                : 'bg-white border-emerald-800/20 shadow-2xs'
            }`}
          >
            <div className="min-w-0 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0284c7] dark:text-[#00ff99] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold opacity-75">
                  انٹرنیٹ کے ذریعے خودکار لوکیشن:
                </div>
                <div className="text-xs sm:text-sm font-extrabold truncate">
                  {ipLookupState === 'loading'
                    ? 'شہر تلاش کیا جا رہا ہے...'
                    : ipLookupState === 'ready' && ipLocation
                    ? ipLocation.cityName
                    : 'انٹرنیٹ لوکیشن دستیاب نہیں — نیچے سے شہر چُنیں'}
                </div>
              </div>
            </div>

            {ipLookupState === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#00ff99] shrink-0" />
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
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#d4af37] text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {isApplyingCity === 'ip-auto' ? 'سیٹ ہو رہا...' : 'یہ لگائیں'}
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
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#d4af37]/20 via-[#facc15]/18 to-[#d4af37]/20 border border-[#d4af37] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:brightness-105"
          >
            <CalendarDays className="w-4 h-4 text-[#b45309] dark:text-[#facc15] shrink-0" />
            <span>بنوں و مضافات (آفیشل دائمی نقشہ) فعال کریں</span>
          </button>

          {/* Search Worldwide Cities */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 opacity-55 absolute top-1/2 -translate-y-1/2 right-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="اپنا شہر لکھیں (مثلاً Peshawar, Lahore, Makkah, بنوں)..."
                className={`w-full min-h-[42px] pr-9 pl-3 py-2 rounded-xl border text-xs sm:text-sm outline-none focus:ring-2 focus:ring-[#d4af37] ${
                  isDark
                    ? 'bg-[#0c2417] border-[#d4af37]/35 text-white placeholder:text-emerald-200/45'
                    : 'bg-white border-emerald-900/20 text-[#0f2419] placeholder:text-emerald-900/45'
                }`}
              />
              {isSearching && (
                <Loader2 className="w-4 h-4 animate-spin text-[#d4af37] absolute top-1/2 -translate-y-1/2 left-3" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {cities.map((city) => {
                const busy = isApplyingCity === city.id;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() =>
                      handleApplyCity(city.id, city.lat, city.lng, city.labelUrdu)
                    }
                    disabled={Boolean(isApplyingCity)}
                    className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-right text-[11px] sm:text-xs font-bold flex items-center justify-between gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                      isDark
                        ? 'bg-[#0e2a1b] border-[#d4af37]/25 hover:border-[#d4af37] text-emerald-50'
                        : 'bg-white border-emerald-900/15 hover:border-[#064326] text-[#11261b]'
                    }`}
                  >
                    <span className="truncate">{city.labelUrdu}</span>
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[#00ff99]" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#d4af37]" />
                    )}
                  </button>
                );
              })}
            </div>

            {cities.length === 0 && !isSearching && (
              <p className="text-center text-xs opacity-70 py-2">
                کوئی شہر نہیں ملا — براہِ کرم انگریزی یا اردو میں قریبی بڑا شہر لکھیں
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
