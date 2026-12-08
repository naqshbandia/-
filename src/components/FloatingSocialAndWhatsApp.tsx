import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ExternalLink,
  Facebook,
  Globe,
  Megaphone,
  MessageCircle,
  Users,
  X,
  Youtube,
} from 'lucide-react';
import {
  BLOGGER_HOME_URL,
  OFFICIAL_WHATSAPP_LINKS,
  WHATSAPP_DIRECT_CHAT_URL,
} from '../data/appConfig';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getDir,
  getAppExtraStrings,
  pickLocalizedText,
  UI_STRINGS,
} from '../data/translations';

interface FloatingSocialAndWhatsAppProps {
  hasActiveAudio: boolean;
  hideOverlays?: boolean;
  onOpenWebsiteInApp?: (url: string) => void;
  lang?: AppLanguage;
}

export const FloatingSocialAndWhatsApp: React.FC<FloatingSocialAndWhatsAppProps> = ({
  hasActiveAudio,
  hideOverlays = false,
  onOpenWebsiteInApp,
  lang = DEFAULT_LANGUAGE,
}) => {
  const ex = getAppExtraStrings(lang);
  const t = UI_STRINGS[lang];
  const dir = getDir(lang);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isWhatsAppGroupsOpen, setIsWhatsAppGroupsOpen] = useState(false);

  // Close menus automatically if modals/drawers open
  useEffect(() => {
    if (hideOverlays) {
      setIsMenuOpen(false);
      setIsWhatsAppGroupsOpen(false);
    }
  }, [hideOverlays]);

  // Support Escape key and Android back button interception
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isWhatsAppGroupsOpen) {
          setIsWhatsAppGroupsOpen(false);
        } else {
          setIsMenuOpen(false);
        }
      }
    };

    const handleBackIntercept = (e: Event) => {
      e.preventDefault();
      if (isWhatsAppGroupsOpen) {
        setIsWhatsAppGroupsOpen(false);
      } else {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('kdf-back-intercept', handleBackIntercept);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('kdf-back-intercept', handleBackIntercept);
    };
  }, [isMenuOpen, isWhatsAppGroupsOpen]);

  if (hideOverlays) return null;

  const closeAll = () => {
    setIsWhatsAppGroupsOpen(false);
    setIsMenuOpen(false);
  };

  const handleToggleMain = () => {
    if (isMenuOpen) {
      closeAll();
    } else {
      setIsMenuOpen(true);
    }
  };

  return (
    <>
      {/* Subtle Click-Outside Backdrop when launcher menu is expanded */}
      {isMenuOpen && (
        <div
          aria-hidden="true"
          onClick={closeAll}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] transition-opacity duration-200"
        />
      )}

      {/* Fixed Bottom-Right Interactive Launcher Container */}
      <div
        dir="ltr"
        className={`fixed right-3 sm:right-5 z-40 flex flex-col items-end transition-all duration-200 ${
          hasActiveAudio ? 'bottom-[166px] sm:bottom-[178px]' : 'bottom-[74px] sm:bottom-[82px]'
        }`}
      >
        {/* Upward Expanding Vertical Menu (Opens bottom -> top along right edge) */}
        {isMenuOpen && (
          <nav
            aria-label={ex.floatingLauncherTooltip}
            className="mb-3 flex flex-col items-end gap-2.5"
          >
            {/* 1. Facebook Page */}
            <div
              style={{ animationDelay: '160ms' }}
              className="kdf-dial-up relative flex items-center justify-end"
            >
              {!isWhatsAppGroupsOpen && (
                <a
                  href="https://www.facebook.com/profile.php?id=100068373408345"
                  target="_blank"
                  rel="noreferrer"
                  onClick={closeAll}
                  dir={dir}
                  className="mr-2.5 px-3 py-1.5 rounded-xl bg-[#09150f]/95 border border-[#C49A45]/75 text-[#f0faf4] text-xs font-bold whitespace-nowrap shadow-lg hover:border-[#F5B942] transition-colors"
                >
                  {ex.floatingFacebook}
                </a>
              )}
              <a
                href="https://www.facebook.com/profile.php?id=100068373408345"
                target="_blank"
                rel="noreferrer"
                onClick={closeAll}
                title={ex.floatingFacebook}
                aria-label={ex.floatingFacebook}
                className="w-11 h-11 rounded-full bg-[#1877F2] text-white border-[1.5px] border-white/90 hover:border-[#F5B942] shadow-[0_6px_18px_rgba(0,0,0,0.48)] flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]"
              >
                <Facebook className="w-5 h-5 shrink-0" />
              </a>
            </div>

            {/* 2. YouTube Channel */}
            <div
              style={{ animationDelay: '120ms' }}
              className="kdf-dial-up relative flex items-center justify-end"
            >
              {!isWhatsAppGroupsOpen && (
                <a
                  href="https://youtube.com/@peermolanamuhammadjamshedn1391"
                  target="_blank"
                  rel="noreferrer"
                  onClick={closeAll}
                  dir={dir}
                  className="mr-2.5 px-3 py-1.5 rounded-xl bg-[#09150f]/95 border border-[#C49A45]/75 text-[#f0faf4] text-xs font-bold whitespace-nowrap shadow-lg hover:border-[#F5B942] transition-colors"
                >
                  {ex.floatingYoutube}
                </a>
              )}
              <a
                href="https://youtube.com/@peermolanamuhammadjamshedn1391"
                target="_blank"
                rel="noreferrer"
                onClick={closeAll}
                title={ex.floatingYoutube}
                aria-label={ex.floatingYoutube}
                className="w-11 h-11 rounded-full bg-[#FF0000] text-white border-[1.5px] border-white/90 hover:border-[#F5B942] shadow-[0_6px_18px_rgba(0,0,0,0.48)] flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]"
              >
                <Youtube className="w-5 h-5 shrink-0" />
              </a>
            </div>

            {/* 3. Official Website / Blogger */}
            <div
              style={{ animationDelay: '80ms' }}
              className="kdf-dial-up relative flex items-center justify-end"
            >
              {!isWhatsAppGroupsOpen && (
                <button
                  type="button"
                  onClick={() => {
                    closeAll();
                    if (onOpenWebsiteInApp) {
                      onOpenWebsiteInApp(BLOGGER_HOME_URL);
                    } else {
                      window.open(BLOGGER_HOME_URL, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  dir={dir}
                  className="mr-2.5 px-3 py-1.5 rounded-xl bg-[#09150f]/95 border border-[#C49A45]/75 text-[#F5B942] text-xs font-bold whitespace-nowrap shadow-lg hover:border-[#F5B942] transition-colors cursor-pointer"
                >
                  {ex.floatingWebsite}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  closeAll();
                  if (onOpenWebsiteInApp) {
                    onOpenWebsiteInApp(BLOGGER_HOME_URL);
                  } else {
                    window.open(BLOGGER_HOME_URL, '_blank', 'noopener,noreferrer');
                  }
                }}
                title={ex.floatingWebsite}
                aria-label={ex.floatingWebsite}
                className="w-11 h-11 rounded-full bg-[#064326] text-[#F5B942] border-[1.5px] border-[#F5B942] shadow-[0_6px_18px_rgba(0,0,0,0.48)] flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] cursor-pointer"
              >
                <Globe className="w-5 h-5 shrink-0" />
              </button>
            </div>

            {/* 4. Direct WhatsApp Chat */}
            <div
              style={{ animationDelay: '40ms' }}
              className="kdf-dial-up relative flex items-center justify-end"
            >
              {!isWhatsAppGroupsOpen && (
                <a
                  href={WHATSAPP_DIRECT_CHAT_URL}
                  target="_blank"
                  rel="noreferrer"
                  onClick={closeAll}
                  dir={dir}
                  className="mr-2.5 px-3 py-1.5 rounded-xl bg-[#09150f]/95 border border-[#25D366]/75 text-[#f0faf4] text-xs font-bold whitespace-nowrap shadow-lg hover:border-[#25D366] transition-colors"
                >
                  WhatsApp
                </a>
              )}
              <a
                href={WHATSAPP_DIRECT_CHAT_URL}
                target="_blank"
                rel="noreferrer"
                onClick={closeAll}
                title="WhatsApp"
                aria-label="WhatsApp"
                className="w-11 h-11 rounded-full bg-[#25D366] text-white border-[1.5px] border-white/95 hover:border-[#F5B942] shadow-[0_6px_18px_rgba(0,0,0,0.48)] flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942]"
              >
                <MessageCircle className="w-5 h-5 fill-white shrink-0" />
              </a>
            </div>

            {/* 5. WhatsApp Channel & Groups Expander + Cascading Side Ribbon Drawer */}
            <div
              style={{ animationDelay: '0ms' }}
              className="kdf-dial-up relative flex items-center justify-end"
            >
              {isWhatsAppGroupsOpen && (
                <div
                  role="region"
                  aria-label={ex.floatingWaGroups}
                  dir={dir}
                  className="absolute right-full mr-2.5 bottom-0 w-[min(276px,calc(100vw-84px))] max-h-[min(66vh,400px)] overflow-y-auto no-scrollbar flex flex-col gap-1.5 z-50"
                >
                  {OFFICIAL_WHATSAPP_LINKS.map((waItem, idx) => {
                    const isChannel = waItem.type === 'channel';
                    const itemTitle = pickLocalizedText(lang, waItem.title, waItem.subTitle);
                    const itemBadge = pickLocalizedText(
                      lang,
                      waItem.badge,
                      isChannel ? ex.floatingWaChannel : ex.floatingWaGroups
                    );
                    return (
                      <a
                        key={waItem.id}
                        href={waItem.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={closeAll}
                        style={{ animationDelay: `${idx * 45}ms` }}
                        className={`kdf-dial-left group min-h-[44px] px-3 py-2 rounded-2xl border shadow-[0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-between gap-2 transition-transform duration-150 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] ${
                          isChannel
                            ? 'bg-gradient-to-l from-[#128C7E] via-[#0e6f63] to-[#09150f] border-[#F5B942] text-[#f0faf4]'
                            : 'bg-gradient-to-l from-[#0c2317] via-[#09150f] to-[#03150c] border-[#C49A45]/85 hover:border-[#F5B942] text-[#f0faf4]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border ${
                              isChannel
                                ? 'bg-[#25D366] text-white border-white/80'
                                : 'bg-[#064326] text-[#F5B942] border-[#C49A45]'
                            }`}
                          >
                            {isChannel ? (
                              <Megaphone className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </span>
                          <div className={`min-w-0 ${dir === 'ltr' ? 'text-left' : 'text-right'}`}>
                            <div className="text-[11.5px] sm:text-xs font-extrabold leading-tight truncate text-[#f0faf4] group-hover:text-[#F5B942]">
                              {itemTitle}
                            </div>
                            <div className="text-[9.5px] leading-tight truncate text-[#F4A944]/90">
                              {itemBadge}
                            </div>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-[#F5B942] shrink-0 opacity-85 group-hover:opacity-100" />
                      </a>
                    );
                  })}
                </div>
              )}

              {/* Expander Chip + Button */}
              {!isWhatsAppGroupsOpen && (
                <button
                  type="button"
                  onClick={() => setIsWhatsAppGroupsOpen(true)}
                  dir={dir}
                  className="mr-2.5 px-3 py-1.5 rounded-xl bg-gradient-to-l from-[#064326] to-[#09150f] border border-[#F5B942] text-[#F5B942] text-xs font-extrabold whitespace-nowrap shadow-lg flex items-center gap-1 hover:brightness-110 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>{ex.floatingWaGroups}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsWhatsAppGroupsOpen((prev) => !prev)}
                aria-expanded={isWhatsAppGroupsOpen}
                title={ex.floatingWaGroups}
                aria-label={ex.floatingWaGroups}
                className={`w-11 h-11 rounded-full text-white border-[1.5px] shadow-[0_6px_18px_rgba(0,0,0,0.48)] flex items-center justify-center transition-all duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] cursor-pointer ${
                  isWhatsAppGroupsOpen
                    ? 'bg-[#064326] border-[#F5B942] text-[#F5B942] ring-2 ring-[#F5B942]/45'
                    : 'bg-[#128C7E] border-[#F5B942]/90 hover:border-[#F5B942]'
                }`}
              >
                <Users className="w-5 h-5 shrink-0" />
              </button>
            </div>
          </nav>
        )}

        {/* Primary Floating Bottom-Right Trigger Button */}
        <div className="relative flex items-center justify-center">
          {!isMenuOpen && (
            <span
              aria-hidden="true"
              className="kdf-wa-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/65"
            />
          )}
          <button
            type="button"
            onClick={handleToggleMain}
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? t.closeBtn : ex.floatingLauncherTooltip}
            title={isMenuOpen ? t.closeBtn : ex.floatingLauncherTooltip}
            className={`group relative w-12 h-12 sm:w-14 sm:h-14 rounded-full shadow-[0_8px_22px_rgba(0,0,0,0.52)] flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] cursor-pointer ${
              isMenuOpen
                ? 'bg-[#064326] hover:bg-[#095c34] text-[#F5B942] border-2 border-[#F5B942]'
                : 'bg-[#25D366] hover:bg-[#1faa52] text-white border-[2.5px] border-white'
            }`}
          >
            {isMenuOpen ? (
              <X className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            ) : (
              <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7 fill-white text-white shrink-0" />
            )}

            {!isMenuOpen && (
              <span
                dir={dir}
                className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-full mr-3 px-3 py-1.5 rounded-xl bg-[#09150f] border border-[#F5B942] text-[#f0faf4] text-xs font-bold whitespace-nowrap shadow-xl"
              >
                {ex.floatingLauncherTooltip}
              </span>
            )}
          </button>
        </div>
      </div>
    </>
  );
};
