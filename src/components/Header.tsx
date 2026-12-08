/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Sun,
  Moon,
  SunMoon,
  Home,
  Globe,
  Check,
  ChevronDown,
  RotateCw,
  WifiOff,
  Wifi,
} from 'lucide-react';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  LANGUAGE_OPTIONS,
  UI_STRINGS,
  getDir,
  getAppExtraStrings,
} from '../data/translations';
import { DisplayModePreference } from '../utils/displayModeService';

interface Props {
  onToggleMenu: () => void;
  onToggleSearch: () => void;
  isSearchOpen: boolean;
  isDark: boolean;
  displayMode?: DisplayModePreference;
  onToggleTheme: () => void;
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
  displayMode = 'auto',
  onToggleTheme,
  isDashboard = true,
  onGoHome,
  lang = DEFAULT_LANGUAGE,
  onChangeLang,
  onRefresh,
  isRefreshing = false,
  onOpenOfflineManager,
  isOfflineActive = false,
}) => {
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang) || LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!isLangMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isLangMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-30 shadow-sm border-b select-none transition-colors duration-200 ${
        isDark
          ? 'bg-[#09150f]/95 backdrop-blur-xs text-[#f0faf4] border-[#F5B942]/45'
          : 'bg-[#f0faf4]/95 backdrop-blur-xs text-[#064326] border-[#C49A45]/35'
      }`}
    >
      {/* Sleek single compact line matching Premium Islamic Smart Dashboard */}
      <div
        className="w-full max-w-5xl mx-auto px-2.5 sm:px-3 h-13 flex items-center justify-between gap-1"
        dir={dir}
      >
        {/* Start: Three-line hamburger menu button */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            onClick={onToggleMenu}
            className={`min-w-[36px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl active:scale-95 transition-all flex items-center justify-center cursor-pointer ${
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

        {/* Center: App Name with Official Emblem Logo */}
        <button
          onClick={onGoHome}
          className="flex items-center justify-center text-center px-1 sm:px-1.5 flex-1 gap-1.5 sm:gap-2 min-w-0 cursor-pointer"
          title={t.headerHomeTitle}
        >
          <span className="relative p-[2.5px] rounded-xl overflow-hidden shadow-[0_0_16px_rgba(0,212,255,0.75)] shrink-0">
            <span aria-hidden="true" className="kdf-header-emblem-spinner" />
            <img
              src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
              alt={t.appName}
              className="relative z-[1] w-6 h-6 sm:w-8 sm:h-8 rounded-[10px] object-cover block"
            />
          </span>
          <h1 className="text-[14px] sm:text-lg font-extrabold font-lalezar tracking-wide truncate text-[#064326] dark:text-[#F5B942]">
            {t.appName}
          </h1>
        </button>

        {/* End: Language Switcher, Theme Switcher, Refresh, and Search button */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          {/* Top-Bar Language Switcher (Default Urdu, switchable to 14 languages) */}
          {onChangeLang && (
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setIsLangMenuOpen((prev) => !prev)}
                className={`h-8 sm:h-9 px-1.5 sm:px-2 rounded-lg active:scale-95 transition-all flex items-center justify-center gap-1 border text-[10.5px] sm:text-[11px] font-bold cursor-pointer ${
                  isLangMenuOpen
                    ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                    : isDark
                    ? 'bg-[#0c2317] border-[#C49A45]/55 text-[#F5B942] hover:bg-[#064326]'
                    : 'bg-white border-[#C49A45]/45 text-[#064326] hover:bg-[#F5B942]/15'
                }`}
                title={t.headerLanguageLabel}
                aria-label={t.headerLanguageLabel}
                aria-expanded={isLangMenuOpen}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap leading-none">
                  {currentLangOption.shortLabel}
                </span>
                <ChevronDown
                  className={`w-3 h-3 shrink-0 opacity-75 transition-transform duration-150 ${
                    isLangMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isLangMenuOpen && (
                <div
                  className={`absolute top-full end-0 mt-1.5 w-56 rounded-2xl border-2 border-[#F5B942] shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150 ${
                    isDark
                      ? 'bg-[#09150f] text-[#f0faf4]'
                      : 'bg-[#f0faf4] text-[#064326]'
                  }`}
                >
                  <div
                    className={`px-3 py-1.5 text-[10.5px] font-bold border-b border-[#C49A45]/35 ${
                      isDark ? 'bg-[#064326] text-[#F5B942]' : 'bg-[#e2f2e9] text-[#064326]'
                    }`}
                  >
                    {t.headerLanguageLabel}
                  </div>
                  <div className="p-1 space-y-0.5 max-h-[65vh] overflow-y-auto">
                    {LANGUAGE_OPTIONS.map((option) => {
                      const isActive = lang === option.code;
                      return (
                        <button
                          key={option.code}
                          type="button"
                          onClick={() => {
                            onChangeLang(option.code);
                            setIsLangMenuOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#064326] text-[#F5B942] border border-[#F5B942]/60'
                              : isDark
                              ? 'hover:bg-[#0c2317] text-[#f0faf4]'
                              : 'hover:bg-[#e2f2e9] text-[#064326]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
                            <span className="truncate">{option.nativeLabel}</span>
                            <span
                              className={`text-[10px] font-sans font-medium shrink-0 ${
                                isActive ? 'text-[#f0faf4]/80' : 'opacity-60'
                              }`}
                            >
                              {option.englishHint}
                            </span>
                          </div>
                          {isActive && (
                            <Check className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            onClick={onToggleTheme}
            className={`h-8 sm:h-9 px-1.5 sm:px-2 rounded-lg active:scale-95 transition-all flex items-center justify-center gap-1 border text-[10px] font-bold cursor-pointer ${
              isDark
                ? 'bg-[#0c2317] border-[#C49A45]/55 text-[#F5B942] hover:text-white hover:bg-[#064326]'
                : 'bg-white border-[#C49A45]/45 text-[#064326] hover:bg-[#F5B942]/15'
            }`}
            title={
              displayMode === 'auto'
                ? `${ex.drawerDisplayAuto} (${t.headerThemeLight} / ${t.headerThemeDark})`
                : isDark
                ? t.headerThemeLight
                : t.headerThemeDark
            }
            aria-label={t.headerThemeDark}
          >
            {displayMode === 'auto' ? (
              <>
                <SunMoon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="hidden xs:inline whitespace-nowrap">{ex.drawerDisplayAuto}</span>
              </>
            ) : isDark ? (
              <Moon className="w-4 h-4 text-[#F5B942]" />
            ) : (
              <Sun className="w-4 h-4 text-[#F4A944]" />
            )}
          </button>

          {onOpenOfflineManager && (
            <button
              type="button"
              onClick={onOpenOfflineManager}
              className={`h-8 sm:h-9 px-1.5 sm:px-2 rounded-lg active:scale-95 transition-all flex items-center justify-center gap-1 border text-[10px] font-bold cursor-pointer ${
                isOfflineActive
                  ? 'bg-[#F5B942] text-[#09150f] border-[#F5B942] shadow-xs'
                  : isDark
                  ? 'bg-[#0c2317] border-[#C49A45]/55 text-[#F5B942] hover:bg-[#064326]'
                  : 'bg-white border-[#C49A45]/45 text-[#064326] hover:bg-[#F5B942]/15'
              }`}
              title={ex.offlineBtnLabel}
              aria-label={ex.offlineBtnLabel}
            >
              {isOfflineActive ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              )}
              <span className="hidden md:inline whitespace-nowrap">
                {isOfflineActive ? ex.offlineActiveBadge : ex.offlineBtnLabel}
              </span>
            </button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className={`min-w-[34px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
                isDark
                  ? 'text-[#F5B942] hover:text-white hover:bg-[#064326]/80'
                  : 'text-[#064326] hover:bg-[#C49A45]/15'
              } ${isRefreshing ? 'opacity-70' : ''}`}
              title={t.refreshBtn}
              aria-label={t.refreshBtn}
            >
              <RotateCw className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}

          <button
            onClick={onToggleSearch}
            className={`min-w-[34px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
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
