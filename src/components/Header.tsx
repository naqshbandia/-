/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Menu,
  Search,
  Home,
  RotateCw,
} from 'lucide-react';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getDir,
} from '../data/translations';
import { DisplayModePreference } from '../utils/displayModeService';

interface Props {
  onToggleMenu: () => void;
  onToggleSearch: () => void;
  isSearchOpen: boolean;
  isDark: boolean;
  displayMode?: DisplayModePreference;
  onToggleTheme?: () => void;
  isDashboard?: boolean;
  onGoHome?: () => void;
  lang?: AppLanguage;
  onChangeLang?: (lang: AppLanguage) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onOpenOfflineManager?: () => void;
  isOfflineActive?: boolean;
}

export const Header: React.FC<Props> = ({
  onToggleMenu,
  onToggleSearch,
  isSearchOpen,
  isDark,
  isDashboard = true,
  onGoHome,
  lang = DEFAULT_LANGUAGE,
  onRefresh,
  isRefreshing = false,
}) => {
  const t = UI_STRINGS[lang];
  const dir = getDir(lang);

  return (
    <header
      className={`sticky top-0 z-30 shadow-sm border-b select-none transition-colors duration-200 ${
        isDark
          ? 'bg-[#09150f]/95 backdrop-blur-xs text-[#f0faf4] border-[#F5B942]/45'
          : 'bg-[#f0faf4]/95 backdrop-blur-xs text-[#064326] border-[#C49A45]/35'
      }`}
    >
      {/* Clean single compact header: Menu, App Title, Refresh & Search only */}
      <div
        className="w-full max-w-5xl mx-auto px-2.5 sm:px-3 h-13 flex items-center justify-between gap-2"
        dir={dir}
      >
        {/* Start: Three-line hamburger menu button */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            onClick={onToggleMenu}
            className={`min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl active:scale-95 transition-all flex items-center justify-center cursor-pointer ${
              isDark
                ? 'text-[#F5B942] hover:text-white hover:bg-[#064326]/80'
                : 'text-[#064326] hover:bg-[#C49A45]/15'
            }`}
            title={t.headerMenuTitle}
            aria-label={t.headerMenuTitle}
          >
            <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {!isDashboard && onGoHome && (
            <button
              onClick={onGoHome}
              className={`min-w-[36px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl active:scale-95 transition-all flex items-center justify-center cursor-pointer ${
                isDark
                  ? 'text-[#F4A944] hover:text-white hover:bg-[#064326]/80'
                  : 'text-[#064326] hover:bg-[#C49A45]/15'
              }`}
              title={t.headerHomeTitle}
              aria-label={t.headerHomeTitle}
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}
        </div>

        {/* Center: App Name with Official Emblem Logo (plenty of space so full title displays cleanly) */}
        <button
          onClick={onGoHome}
          className="flex items-center justify-center text-center px-1.5 flex-1 gap-2 min-w-0 cursor-pointer"
          title={t.headerHomeTitle}
        >
          <span className="relative p-[2.5px] rounded-xl overflow-hidden shadow-[0_0_16px_rgba(0,212,255,0.75)] shrink-0">
            <span aria-hidden="true" className="kdf-header-emblem-spinner" />
            <img
              src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
              alt={t.appName}
              className="relative z-[1] w-7 h-7 sm:w-8 sm:h-8 rounded-[10px] object-cover block"
            />
          </span>
          <h1 className="text-[16px] sm:text-lg font-extrabold font-lalezar tracking-wide truncate text-[#064326] dark:text-[#F5B942]">
            {t.appName}
          </h1>
        </button>

        {/* End: Refresh and Search buttons only */}
        <div className="flex items-center gap-1 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className={`min-w-[36px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
                isDark
                  ? 'text-[#F5B942] hover:text-white hover:bg-[#064326]/80'
                  : 'text-[#064326] hover:bg-[#C49A45]/15'
              } ${isRefreshing ? 'opacity-70' : ''}`}
              title={t.refreshBtn}
              aria-label={t.refreshBtn}
            >
              <RotateCw className={`w-4 h-4 sm:w-5 sm:h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}

          <button
            onClick={onToggleSearch}
            className={`min-w-[36px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
              isSearchOpen
                ? 'bg-[#F5B942] text-[#09150f] shadow-xs'
                : isDark
                ? 'text-[#F5B942] hover:text-white hover:bg-[#064326]/80'
                : 'text-[#064326] hover:bg-[#C49A45]/15'
            }`}
            title={t.headerSearchTitle}
            aria-label={t.headerSearchTitle}
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
