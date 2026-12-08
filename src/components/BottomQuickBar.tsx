import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import {
  ColorfulAutoSilentIcon,
  ColorfulDonationIcon,
  ColorfulSafeMobileIcon,
} from './FolderArtworkIcons';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getAppExtraStrings,
  getAutoSilentLabels,
  getDir,
  getDonationLabels,
} from '../data/translations';

interface BottomQuickBarProps {
  isDark: boolean;
  lang?: AppLanguage;
  onOpenDonations: () => void;
  onOpenAutoSilent: () => void;
  onOpenSafeMobile: () => void;
  onOpenOfflineManager: () => void;
  isOfflineActive?: boolean;
}

interface DockLabels {
  donations: string;
  autoSilent: string;
  safeMobile: string;
  offline: string;
}

function getCompactDockLabels(lang: AppLanguage): DockLabels {
  switch (lang) {
    case 'ps':
      return {
        donations: 'عطیات و صدقه',
        autoSilent: 'آټو سائلنټ',
        safeMobile: 'سیف موبایل',
        offline: 'آف لائن موډ',
      };
    case 'ar':
      return {
        donations: 'التبرعات',
        autoSilent: 'صامت الصلاة',
        safeMobile: 'حماية الهاتف',
        offline: 'بدون إنترنت',
      };
    case 'fa':
      return {
        donations: 'صدقات و کمک',
        autoSilent: 'حالت بی‌صدا',
        safeMobile: 'حالت امن',
        offline: 'حالت آفلاین',
      };
    case 'ur':
      return {
        donations: 'عطیات و صدقہ',
        autoSilent: 'آٹو سائلنٹ',
        safeMobile: 'سیف موبائل',
        offline: 'آف لائن موڈ',
      };
    default:
      return {
        donations: 'Donations',
        autoSilent: 'Auto Silent',
        safeMobile: 'Safe Mode',
        offline: 'Offline',
      };
  }
}

export const BottomQuickBar: React.FC<BottomQuickBarProps> = ({
  isDark,
  lang = DEFAULT_LANGUAGE,
  onOpenDonations,
  onOpenAutoSilent,
  onOpenSafeMobile,
  onOpenOfflineManager,
  isOfflineActive = false,
}) => {
  const dir = getDir(lang);
  const ex = getAppExtraStrings(lang);
  const donationLabels = getDonationLabels(lang);
  const autoSilentLabels = getAutoSilentLabels(lang);
  const labels = getCompactDockLabels(lang);

  const itemBaseClass = `group relative min-h-[48px] py-1 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] cursor-pointer ${
    isDark
      ? 'hover:bg-[#F5B942]/12 text-[#f0faf4]/90 hover:text-[#F5B942]'
      : 'hover:bg-[#064326]/8 text-[#064326]/90 hover:text-[#064326]'
  }`;

  return (
    <nav
      aria-label={labels.donations}
      dir={dir}
      className={`fixed bottom-0 left-0 right-0 z-[35] border-t backdrop-blur-md transition-colors duration-200 pb-[env(safe-area-inset-bottom)] ${
        isDark
          ? 'bg-[#09150f]/86 border-[#C49A45]/65 shadow-[0_-8px_26px_rgba(0,0,0,0.45)]'
          : 'bg-[#f0faf4]/84 border-[#C49A45]/65 shadow-[0_-6px_22px_rgba(6,67,38,0.12)]'
      }`}
    >
      {/* Subtle watermark-like royal gold shimmer top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#F5B942]/75 to-transparent"
      />

      <div className="max-w-3xl mx-auto px-1.5 sm:px-3 py-1 grid grid-cols-4 items-center gap-1 sm:gap-2">
        {/* 1. Donations & Sadaqah */}
        <button
          type="button"
          onClick={onOpenDonations}
          title={donationLabels.folderTitle}
          aria-label={donationLabels.folderTitle}
          className={itemBaseClass}
        >
          <span className="opacity-92 group-hover:opacity-100 group-hover:-translate-y-0.5 transition-transform duration-150">
            <ColorfulDonationIcon className="w-6 h-6 sm:w-7 sm:h-7" />
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold leading-tight truncate max-w-full tracking-tight">
            {labels.donations}
          </span>
        </button>

        {/* 2. Prayer Auto Silent */}
        <button
          type="button"
          onClick={onOpenAutoSilent}
          title={autoSilentLabels.folderTitle}
          aria-label={autoSilentLabels.folderTitle}
          className={itemBaseClass}
        >
          <span className="opacity-92 group-hover:opacity-100 group-hover:-translate-y-0.5 transition-transform duration-150">
            <ColorfulAutoSilentIcon className="w-6 h-6 sm:w-7 sm:h-7" />
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold leading-tight truncate max-w-full tracking-tight">
            {labels.autoSilent}
          </span>
        </button>

        {/* 3. Safe Mobile / Safety Mode */}
        <button
          type="button"
          onClick={onOpenSafeMobile}
          title={ex.drawerSafeMobileTitle}
          aria-label={ex.drawerSafeMobileTitle}
          className={itemBaseClass}
        >
          <span className="opacity-92 group-hover:opacity-100 group-hover:-translate-y-0.5 transition-transform duration-150">
            <ColorfulSafeMobileIcon className="w-6 h-6 sm:w-7 sm:h-7" />
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold leading-tight truncate max-w-full tracking-tight">
            {labels.safeMobile}
          </span>
        </button>

        {/* 4. Offline Mode */}
        <button
          type="button"
          onClick={onOpenOfflineManager}
          title={ex.offlineBtnLabel}
          aria-label={ex.offlineBtnLabel}
          className={`${itemBaseClass} ${
            isOfflineActive
              ? isDark
                ? 'bg-[#F5B942]/16 ring-1 ring-[#F5B942]/55 text-[#F5B942]'
                : 'bg-[#F5B942]/20 ring-1 ring-[#C49A45]/60 text-[#064326]'
              : ''
          }`}
        >
          <span className="relative opacity-92 group-hover:opacity-100 group-hover:-translate-y-0.5 transition-transform duration-150">
            <span
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center border shadow-xs ${
                isOfflineActive
                  ? 'bg-gradient-to-br from-[#F5B942] to-[#C49A45] text-[#09150f] border-[#fef08a]'
                  : 'bg-gradient-to-br from-[#095c34] to-[#064326] text-[#F5B942] border-[#C49A45]/80'
              }`}
            >
              {isOfflineActive ? (
                <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.3]" />
              ) : (
                <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.3]" />
              )}
            </span>
            {isOfflineActive && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#09150f]"
              />
            )}
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold leading-tight truncate max-w-full tracking-tight">
            {labels.offline}
          </span>
        </button>
      </div>
    </nav>
  );
};
