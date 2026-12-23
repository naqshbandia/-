/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  X,
  Home,
  UserCheck,
  Headphones,
  HeartHandshake,
  PhoneCall,
  Globe,
  Info,
  MessageCircle,
  Youtube,
  Facebook,
  ChevronLeft,
  Sun,
  Moon,
  RotateCw,
  Download,
  BookOpen,
  Bell,
  FileText,
  ShieldCheck,
  Landmark,
  Palette,
  Check,
  BellOff,
  SunMoon,
  WifiOff,
  Languages,
  Sparkles,
  LayoutGrid,
  Share2,
  ChevronDown,
} from 'lucide-react';
import {
  OFFICIAL_APK_URL,
  URDU_BOOKS_URL,
  NEWS_UPDATES_URL,
  DEVELOPER_WHATSAPP_URL,
  getAppGiftWhatsAppShareUrl,
} from '../data/appConfig';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  LANGUAGE_OPTIONS,
  UI_STRINGS,
  getDir,
  getDonationLabels,
  getAutoSilentLabels,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';
import {
  getAndroidBridge,
  getNativeNotificationGranted,
  isRunningInNativeApk,
} from '../utils/nativeAutoSilent';
import { ISLAMIC_THEMES, IslamicThemePalette } from '../utils/themeService';
import { DisplayModePreference } from '../utils/displayModeService';
import { recordApkDownloadClick } from '../utils/installStatsService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onGoHome?: () => void;
  onOpenIntroKhanqah: () => void;
  onOpenIntroSheikh: () => void;
  onOpenAllBayanat: () => void;
  onOpenIslahiBayanat: () => void;
  onOpenBooks?: () => void;
  onOpenNews?: () => void;
  onOpenUrl?: (url: string) => void;
  onOpenWhatsAppGroups?: () => void;
  onOpenDonations?: () => void;
  onOpenAutoSilent?: () => void;
  onOpenSafeMobile?: () => void;
  onOpenContact: () => void;
  onOpenWebsite: () => void;
  onOpenTerms?: () => void;
  onOpenPrivacy?: () => void;
  onOpenAbout: () => void;
  onOpenAppFeatures?: () => void;
  onOpenMoreApps?: () => void;
  onChangeLang?: (lang: AppLanguage) => void;
  onNotify?: (msg: string) => void;
  isDark: boolean;
  displayMode?: DisplayModePreference;
  onSelectDisplayMode?: (mode: DisplayModePreference) => void;
  onToggleTheme: () => void;
  onRefreshBlogger?: () => void;
  isRefreshingBlogger?: boolean;
  lang?: AppLanguage;
  themeOverride?: string;
  remoteTheme?: IslamicThemePalette;
  onChangeThemeOverride?: (id: string) => void;
  onOpenOfflineManager?: () => void;
  isOfflineActive?: boolean;
}

export const HamburgerDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  onGoHome,
  onOpenIntroKhanqah,
  onOpenIntroSheikh,
  onOpenAllBayanat,
  onOpenIslahiBayanat,
  onOpenBooks,
  onOpenNews,
  onOpenUrl,
  onOpenWhatsAppGroups,
  onOpenDonations,
  onOpenAutoSilent,
  onOpenSafeMobile,
  onOpenContact,
  onOpenWebsite,
  onOpenTerms,
  onOpenPrivacy,
  onOpenAbout,
  onOpenAppFeatures,
  onOpenMoreApps,
  onChangeLang,
  onNotify,
  isDark,
  displayMode = 'light',
  onSelectDisplayMode,
  onToggleTheme,
  onRefreshBlogger,
  isRefreshingBlogger = false,
  lang = DEFAULT_LANGUAGE,
  themeOverride = 'auto',
  remoteTheme = ISLAMIC_THEMES[0],
  onChangeThemeOverride,
  onOpenOfflineManager,
  isOfflineActive = false,
}) => {
  const inNativeApk = isRunningInNativeApk();
  const [notifGranted, setNotifGranted] = React.useState<boolean>(() =>
    inNativeApk ? getNativeNotificationGranted() : false
  );
  const [showAllLanguages, setShowAllLanguages] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen || !inNativeApk) return;
    const syncNotif = () => setNotifGranted(getNativeNotificationGranted());
    syncNotif();
    window.addEventListener('kdf-native-resume', syncNotif);
    window.addEventListener('focus', syncNotif);
    return () => {
      window.removeEventListener('kdf-native-resume', syncNotif);
      window.removeEventListener('focus', syncNotif);
    };
  }, [isOpen, inNativeApk]);

  if (!isOpen) return null;
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const donationLabels = getDonationLabels(lang);
  const autoSilentLabels = getAutoSilentLabels(lang);
  const dir = getDir(lang);

  const rowClass = `w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all group cursor-pointer ${
    dir === 'ltr' ? 'text-left' : 'text-right'
  } ${
    isDark
      ? 'hover:bg-[#113423] text-[#f0faf4] border border-transparent hover:border-[#C49A45]/45'
      : 'hover:bg-[#e2f2e9]/70 text-[#064326] border border-transparent hover:border-[#C49A45]/40'
  }`;

  const iconBoxClass =
    'w-8 h-8 shrink-0 rounded-lg bg-[#064326]/12 dark:bg-[#F5B942]/15 text-[#064326] dark:text-[#F5B942] flex items-center justify-center group-hover:bg-[#064326] group-hover:text-[#F5B942] transition-colors';

  const sectionLabelClass =
    'px-3 pt-3 pb-1 text-[11px] font-bold tracking-wide text-[#065f46] dark:text-[#F5B942]/90';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none" dir={dir}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className={`absolute inset-y-0 ${dir === 'ltr' ? 'left-0' : 'right-0'} max-w-[90vw] flex`}>
        <div
          className={`w-80 sm:w-88 ${
            dir === 'ltr'
              ? 'border-r-2 animate-in slide-in-from-left'
              : 'border-l-2 animate-in slide-in-from-right'
          } border-[#F5B942] shadow-2xl flex flex-col justify-between duration-200 transition-colors overflow-hidden ${
            isDark
              ? 'bg-[#09150f] text-[#f0faf4]'
              : 'bg-[#f0faf4] text-[#064326]'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white p-4 border-b border-[#F5B942]/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <img
                src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
                alt={t.appName}
                className="w-10 h-10 rounded-xl shadow-md object-cover shrink-0 border border-[#F5B942]/75"
              />
              <div>
                <h3 className="text-lg font-extrabold font-lalezar leading-tight text-[#f0faf4]">
                  {t.appName}
                </h3>
                <p className="text-[10px] text-[#F5B942] font-dm font-semibold tracking-wide">
                  KHANQAH DAR-UL-FALAH
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#F5B942] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title={t.drawerCloseTitle}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Listed Menu */}
          <div className="flex-1 overflow-y-auto px-2 pb-4 divide-y divide-[#C49A45]/15">
            {/* Primary Quick Cards: Language, About App, App Features, More Apps, Share App Link */}
            <div className="py-2.5 px-1 space-y-2">
              {/* Language Selector Card (Urdu / English + All 14 Languages) */}
              {onChangeLang && (
                <div
                  className={`p-2.5 rounded-2xl border space-y-2 ${
                    isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/40'
                      : 'bg-white border-[#C49A45]/35 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#064326] dark:text-[#F5B942]">
                      <Languages className="w-4 h-4 text-[#047857] dark:text-[#6ee7b7]" />
                      <span>{pickLocalizedText(lang, 'زبان (Language)', 'Language')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAllLanguages((prev) => !prev)}
                      className="text-[10.5px] font-bold inline-flex items-center gap-0.5 text-[#065f46] dark:text-[#F5B942]/90 hover:underline cursor-pointer"
                    >
                      <span>
                        {pickLocalizedText(
                          lang,
                          showAllLanguages ? 'کم زبانیں' : 'مزید زبانیں (14)',
                          showAllLanguages ? 'Less' : 'More (14)'
                        )}
                      </span>
                      <ChevronDown
                        className={`w-3 h-3 transition-transform ${
                          showAllLanguages ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {/* Quick 2-Button Segmented Toggle: Urdu | English */}
                  <div
                    className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${
                      isDark
                        ? 'bg-[#09150f] border-[#C49A45]/30'
                        : 'bg-[#f4f7f6] border-[#C49A45]/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onChangeLang('ur')}
                      className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                        lang === 'ur'
                          ? 'bg-[#047857] text-white shadow-xs'
                          : isDark
                          ? 'text-[#f0faf4]/80 hover:bg-white/5'
                          : 'text-[#064326] hover:bg-white'
                      }`}
                    >
                      اردو
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeLang('en')}
                      className={`py-2 px-2 rounded-lg text-xs font-extrabold font-dm transition-all cursor-pointer ${
                        lang === 'en'
                          ? 'bg-[#047857] text-white shadow-xs'
                          : isDark
                          ? 'text-[#f0faf4]/80 hover:bg-white/5'
                          : 'text-[#064326] hover:bg-white'
                      }`}
                    >
                      English
                    </button>
                  </div>

                  {/* Expandable Full 14-Language Grid */}
                  {showAllLanguages && (
                    <div className="grid grid-cols-2 gap-1 pt-1 max-h-44 overflow-y-auto">
                      {LANGUAGE_OPTIONS.map((option) => {
                        const isActive = lang === option.code;
                        return (
                          <button
                            key={option.code}
                            type="button"
                            onClick={() => {
                              onChangeLang(option.code);
                              setShowAllLanguages(false);
                            }}
                            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-between gap-1 border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]/70'
                                : isDark
                                ? 'bg-[#09150f]/70 border-white/10 text-[#f0faf4] hover:border-[#C49A45]/45'
                                : 'bg-[#f0faf4] border-[#C49A45]/20 text-[#064326] hover:bg-[#e2f2e9]'
                            }`}
                          >
                            <span className="truncate">{option.nativeLabel}</span>
                            {isActive && <Check className="w-3 h-3 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* About App (Introduction) */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAbout();
                }}
                className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer ${
                  dir === 'ltr' ? 'text-left' : 'text-right'
                } ${
                  isDark
                    ? 'bg-[#0c2317] border-[#C49A45]/35 hover:border-[#F5B942]/70 text-[#f0faf4]'
                    : 'bg-white border-[#C49A45]/30 hover:border-[#047857]/50 text-[#064326] shadow-2xs'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-[#047857] dark:text-[#6ee7b7] flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-[13px] font-extrabold truncate">
                  {pickLocalizedText(lang, 'تعارف (ایپ کا تعارف)', 'About App (Introduction)')}
                </span>
              </button>

              {/* App Features */}
              {onOpenAppFeatures && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAppFeatures();
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer ${
                    dir === 'ltr' ? 'text-left' : 'text-right'
                  } ${
                    isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/35 hover:border-[#F5B942]/70 text-[#f0faf4]'
                      : 'bg-white border-[#C49A45]/30 hover:border-[#047857]/50 text-[#064326] shadow-2xs'
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-teal-500/15 text-[#047857] dark:text-[#5eead4] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <span className="text-xs sm:text-[13px] font-extrabold truncate">
                    {pickLocalizedText(lang, 'ایپ کی خصوصیات', 'App Features')}
                  </span>
                </button>
              )}

              {/* More Apps (Highlighted Emerald Card matching Screenshot 1) */}
              {onOpenMoreApps && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMoreApps();
                  }}
                  className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer ${
                    dir === 'ltr' ? 'text-left' : 'text-right'
                  } ${
                    isDark
                      ? 'bg-emerald-950/65 border-emerald-500/50 hover:bg-emerald-900/60 text-[#ecfdf5]'
                      : 'bg-[#ecfdf5] border-emerald-500/45 hover:bg-[#d1fae5] text-[#064326] shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#047857] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <LayoutGrid className="w-4 h-4" />
                    </span>
                    <span className="text-xs sm:text-[13px] font-extrabold truncate">
                      {pickLocalizedText(lang, 'مزید ایپس (More Apps)', 'More Apps')}
                    </span>
                  </div>
                  <ChevronLeft
                    className={`w-4 h-4 opacity-60 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`}
                  />
                </button>
              )}

              {/* Share App Link (Warm Gold Card matching Screenshot 1) */}
              <a
                href={getAppGiftWhatsAppShareUrl()}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  if (onNotify) onNotify(t.giftShareToast);
                }}
                className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border transition-all active:scale-[0.99] ${
                  dir === 'ltr' ? 'text-left' : 'text-right'
                } ${
                  isDark
                    ? 'bg-[#2a2110]/85 border-[#F5B942]/55 hover:bg-[#3a2e16] text-[#FDE68A]'
                    : 'bg-[#FFFBEA] border-[#F5B942]/75 hover:bg-[#FEF3C7] text-[#78350F] shadow-2xs'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Share2 className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-[13px] font-extrabold truncate">
                  {pickLocalizedText(lang, 'ایپ لنک شیئر کریں', 'Share App Link')}
                </span>
              </a>
            </div>

            {/* Quick Controls Bar */}
            <div className="py-2.5 px-1 space-y-2">
              {/* 3-Way Smart Display Mode Selector (Auto / Light Normal / Dark) */}
              <div
                className={`p-1.5 rounded-xl border space-y-1.5 ${
                  isDark ? 'bg-[#0c2317] border-[#C49A45]/40' : 'bg-white border-[#C49A45]/35'
                }`}
              >
                <div className="flex items-center justify-between px-1 text-[10.5px] font-bold">
                  <span className="text-[#064326] dark:text-[#F5B942] flex items-center gap-1">
                    <SunMoon className="w-3.5 h-3.5" />
                    <span>{ex.drawerDisplaySection}</span>
                  </span>
                  <span className="text-[9.5px] opacity-75">
                    {isDark ? ex.drawerDisplayDesktop : ex.drawerDisplayMobile}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'auto' as const, label: ex.drawerDisplayAuto, icon: SunMoon },
                    { id: 'light' as const, label: t.headerThemeLight, icon: Sun },
                    { id: 'dark' as const, label: t.headerThemeDark, icon: Moon },
                  ].map((opt) => {
                    const IconComp = opt.icon;
                    const active = displayMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onSelectDisplayMode
                            ? onSelectDisplayMode(opt.id)
                            : onToggleTheme()
                        }
                        className={`py-1.5 px-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#064326] text-[#F5B942] border-[#F5B942] shadow-2xs'
                            : isDark
                            ? 'bg-white/5 text-[#f0faf4] border-transparent hover:border-[#C49A45]/45'
                            : 'bg-[#f0faf4] text-[#064326] border-[#C49A45]/25 hover:bg-[#e2f2e9]'
                        }`}
                      >
                        <IconComp className="w-3.5 h-3.5 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {onRefreshBlogger && (
                <button
                  onClick={onRefreshBlogger}
                  disabled={isRefreshingBlogger}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#F5B942] hover:bg-[#113423]'
                      : 'bg-white border-[#C49A45]/40 text-[#064326] hover:bg-[#e2f2e9]/60'
                  }`}
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isRefreshingBlogger ? 'animate-spin' : ''}`} />
                  <span>{isRefreshingBlogger ? t.refreshingBtn : t.drawerUpdate}</span>
                </button>
              )}

              {/* Direct Official APK Download Button */}
              <a
                href={OFFICIAL_APK_URL}
                download="Khanqah-Darul-Falah.apk"
                onClick={() => recordApkDownloadClick()}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#064326] hover:opacity-95 text-[#f0faf4] font-lalezar text-xs border border-[#F5B942]/75 shadow-sm active:scale-95 transition-all"
              >
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-[#F5B942]" />
                  <span>{t.drawerDownloadApk}</span>
                </div>
                <span className="text-[10px] bg-[#F5B942] text-[#09150f] px-2 py-0.5 rounded font-dm font-bold">
                  APK
                </span>
              </a>

              {/* Native Notification Permission & Live Update Alert Control */}
              {inNativeApk && (
                <div
                  className={`p-2.5 rounded-xl border space-y-1.5 ${
                    isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#f0faf4]'
                      : 'bg-white border-[#C49A45]/35 text-[#064326]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="flex items-center gap-1.5 text-[#064326] dark:text-[#F5B942]">
                      <Bell className="w-3.5 h-3.5 shrink-0" />
                      <span>{ex.drawerNotificationsTitle}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                        notifGranted
                          ? 'bg-[#25D366] text-white'
                          : 'bg-[#F4A944] text-[#09150f]'
                      }`}
                    >
                      {notifGranted ? 'ON ✅' : 'Allow'}
                    </span>
                  </div>

                  {notifGranted ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => getAndroidBridge()?.sendTestNotification?.()}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-[#064326] hover:bg-[#095c34] text-white text-[10.5px] font-bold border border-[#F5B942]/60 cursor-pointer active:scale-95 transition-all"
                      >
                        🔔 {ex.drawerTestBeepBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => getAndroidBridge()?.openNotificationSettings?.()}
                        className="py-1.5 px-2.5 rounded-lg border border-[#C49A45]/50 text-[10.5px] font-bold cursor-pointer hover:bg-black/10"
                      >
                        Settings
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => getAndroidBridge()?.requestNotificationPermission?.()}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-[#F5B942] hover:brightness-105 text-[#09150f] text-[11px] font-extrabold cursor-pointer active:scale-95 transition-all"
                    >
                      🔔 {ex.drawerNotificationsTitle}
                    </button>
                  )}
                </div>
              )}

              {/* Islamic Background Color Style Selector */}
              {onChangeThemeOverride && (
                <div
                  className={`p-2 rounded-xl border space-y-1.5 ${
                    isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/40'
                      : 'bg-white border-[#C49A45]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                    <span className="flex items-center gap-1.5 text-[#064326] dark:text-[#F5B942]">
                      <Palette className="w-3.5 h-3.5" />
                      <span>{ex.drawerIslamicTheme}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeThemeOverride('auto')}
                      className={`px-2 py-0.5 rounded-md text-[10px] border transition-colors cursor-pointer ${
                        themeOverride === 'auto'
                          ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                          : 'border-[#C49A45]/40 opacity-75 hover:opacity-100'
                      }`}
                    >
                      {ex.drawerDisplayAuto}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {ISLAMIC_THEMES.map((themeItem) => {
                      const isSelected =
                        themeOverride === themeItem.id ||
                        (themeOverride === 'auto' && remoteTheme.id === themeItem.id);
                      return (
                        <button
                          key={themeItem.id}
                          type="button"
                          onClick={() => onChangeThemeOverride(themeItem.id)}
                          title={pickLocalizedText(lang, themeItem.nameUrdu, themeItem.nameEnglish)}
                          className={`h-7 rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#F5B942] scale-105 shadow-xs'
                              : 'border-white/40 dark:border-black/40 opacity-85 hover:opacity-100'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${themeItem.primary} 55%, ${themeItem.accent} 55%)`,
                          }}
                        >
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Section 1 */}
            <div className="pb-2">
              <div className={sectionLabelClass}>{t.drawerSec1}</div>
              <div className="space-y-0.5 font-lalezar text-xs sm:text-[13px]">
                {onGoHome && (
                  <button
                    onClick={() => {
                      onClose();
                      onGoHome();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><Home className="w-4 h-4" /></span>
                      <span className="font-bold truncate">{t.drawerItemHome}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                <button
                  onClick={() => {
                    onClose();
                    onOpenAllBayanat();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><Headphones className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemAllBayanat}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>

                <button
                  onClick={() => {
                    onClose();
                    onOpenIslahiBayanat();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><HeartHandshake className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemGoldAudio}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>

                {(onOpenBooks || onOpenUrl) && (
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenBooks) {
                        onOpenBooks();
                      } else if (onOpenUrl) {
                        onOpenUrl(URDU_BOOKS_URL);
                      }
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><BookOpen className="w-4 h-4" /></span>
                      <span className="font-bold truncate">{t.drawerItemBooks}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {(onOpenNews || onOpenUrl) && (
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenNews) {
                        onOpenNews();
                      } else if (onOpenUrl) {
                        onOpenUrl(NEWS_UPDATES_URL);
                      }
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><Bell className="w-4 h-4" /></span>
                      <span className="font-bold truncate">{t.drawerItemNews}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                <button
                  onClick={() => {
                    onClose();
                    onOpenWebsite();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><Globe className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemWebsite}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>

                {onOpenDonations && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenDonations();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><HeartHandshake className="w-4 h-4 text-rose-500" /></span>
                      <span className="font-bold truncate">{donationLabels.drawerLabel}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {onOpenAutoSilent && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenAutoSilent();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><BellOff className="w-4 h-4 text-[#00c975] dark:text-[#00ff99]" /></span>
                      <span className="font-bold truncate">{autoSilentLabels.drawerLabel}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {onOpenSafeMobile && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenSafeMobile();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><ShieldCheck className="w-4 h-4 text-[#F5B942]" /></span>
                      <span className="font-bold truncate">{ex.drawerSafeMobileTitle}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {onOpenOfflineManager && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenOfflineManager();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><WifiOff className="w-4 h-4 text-[#F5B942]" /></span>
                      <span className="font-bold truncate">
                        {ex.offlineBtnLabel} {isOfflineActive ? `(${ex.offlineActiveBadge})` : ''}
                      </span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            {/* Section 2 */}
            <div className="pb-2">
              <div className={sectionLabelClass}>{t.drawerSec2}</div>
              <div className="space-y-0.5 font-lalezar text-xs sm:text-[13px]">
                <button
                  onClick={() => {
                    onClose();
                    onOpenIntroKhanqah();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><Landmark className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemIntroKhanqah}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>

                <button
                  onClick={() => {
                    onClose();
                    onOpenIntroSheikh();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><UserCheck className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemIntroSheikh}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>

                {onOpenTerms && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenTerms();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><FileText className="w-4 h-4" /></span>
                      <span className="font-bold truncate">{t.drawerItemTerms}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {onOpenPrivacy && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenPrivacy();
                    }}
                    className={rowClass}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={iconBoxClass}><ShieldCheck className="w-4 h-4" /></span>
                      <span className="font-bold truncate">{t.drawerItemPrivacy}</span>
                    </div>
                    <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            {/* Section 3 */}
            <div className="pb-1">
              <div className={sectionLabelClass}>{t.drawerSec3}</div>
              <div className="space-y-0.5 font-lalezar text-xs sm:text-[13px]">
                <button
                  onClick={() => {
                    onClose();
                    if (onOpenWhatsAppGroups) {
                      onOpenWhatsAppGroups();
                    } else {
                      onOpenContact();
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all group border cursor-pointer ${
                    dir === 'ltr' ? 'text-left' : 'text-right'
                  } ${
                    isDark
                      ? 'border-emerald-600/40 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-100'
                      : 'border-emerald-600/25 bg-emerald-50 hover:bg-emerald-100 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 shrink-0 rounded-lg bg-[#25D366] text-white flex items-center justify-center">
                      <MessageCircle className="w-4 h-4 fill-white" />
                    </span>
                    <span className="font-bold truncate">{t.drawerItemWaGroups}</span>
                  </div>
                  <span className="text-[10px] font-sans font-bold bg-[#25D366] text-white px-2 py-0.5 rounded shrink-0">
                    {t.drawerJoinTag}
                  </span>
                </button>

                <button
                  onClick={() => {
                    onClose();
                    onOpenContact();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><PhoneCall className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemContact}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>

                <button
                  onClick={() => {
                    onClose();
                    onOpenAbout();
                  }}
                  className={rowClass}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={iconBoxClass}><Info className="w-4 h-4" /></span>
                    <span className="font-bold truncate">{t.drawerItemAbout}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 opacity-40 group-hover:opacity-100 shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Social Media Links */}
          <div
            className={`p-3 border-t border-[#C49A45]/40 space-y-1.5 shrink-0 ${
              isDark ? 'bg-[#03150c]' : 'bg-[#e2f2e9]'
            }`}
          >
            <div className="flex items-center justify-center gap-5">
              <button
                onClick={() => {
                  onClose();
                  if (onOpenWhatsAppGroups) {
                    onOpenWhatsAppGroups();
                  } else {
                    onOpenContact();
                  }
                }}
                className="text-[#25D366] hover:scale-110 transition-transform p-1.5 cursor-pointer"
                title={ex.floatingWaGroups}
              >
                <MessageCircle className="w-5 h-5 fill-[#25D366]" />
              </button>
              <a
                href="https://youtube.com/@peermolanamuhammadjamshedn1391"
                target="_blank"
                rel="noreferrer"
                className="text-[#FF0000] hover:scale-110 transition-transform p-1.5"
                title={ex.floatingYoutube}
              >
                <Youtube className="w-5 h-5 fill-[#FF0000]" />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=100068373408345"
                target="_blank"
                rel="noreferrer"
                className="text-[#1877F2] hover:scale-110 transition-transform p-1.5"
                title={ex.floatingFacebook}
              >
                <Facebook className="w-5 h-5 fill-[#1877F2]" />
              </a>
            </div>
            <div className="text-[10.5px] text-center space-y-1">
              <p className="opacity-80 font-dm" dir="ltr">
                Khanqah Darul Falah © 2026
              </p>
              <a
                href={DEVELOPER_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                dir={dir}
                className="inline-flex items-center justify-center gap-1 font-bold text-[#064326] dark:text-[#F5B942] underline decoration-[#C49A45] underline-offset-2 hover:text-[#25D366] transition-colors"
                title={ex.contactSendWaBtn}
              >
                <MessageCircle className="w-3 h-3 text-[#25D366] shrink-0" />
                <span>
                  {pickLocalizedText(
                    lang,
                    'دعاگو اور دعا جو: ابو حماد گرافکس ڈیزائنر',
                    'With Duas & Prayers: Abu Hammad Graphics Designer',
                  )}
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
