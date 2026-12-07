import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Newspaper,
  Download,
  Share2,
  RotateCw,
  Loader2,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  X,
  Maximize2,
  Calendar,
  Search,
  LayoutGrid,
  MessageSquare,
} from 'lucide-react';
import { CommentsBox, CommentsModal } from './CommentsBox';
import { makeCommentTargetId } from '../utils/commentsService';
import { ColorfulIshteharatIcon } from './FolderArtworkIcons';
import { ScrollRevealItem } from './ScrollRevealItem';
import {
  NewsPosterItem,
  isPosterNew,
  formatPosterDateUrdu,
  formatBookSize,
  sharePosterOnWhatsApp,
  normalizeSearchText,
} from '../utils/archiveService';
import {
  downloadSinglePoster,
  subscribeToDownloads,
} from '../utils/downloadHelper';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getAppExtraStrings,
  getDir,
} from '../data/translations';

interface Props {
  posters: NewsPosterItem[];
  isSyncing: boolean;
  onRefreshPosters: () => void;
  onGoHome: () => void;
  onNotify: (msg: string) => void;
  isDark: boolean;
  lang?: AppLanguage;
}

export const NewsUpdatesView: React.FC<Props> = ({
  posters,
  isSyncing,
  onRefreshPosters,
  onGoHome,
  onNotify,
  isDark,
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingSlide, setExitingSlide] = useState<{
    poster: NewsPosterItem;
    seq: number;
  } | null>(null);
  const [fullscreenPoster, setFullscreenPoster] = useState<NewsPosterItem | null>(null);
  const [commentingPoster, setCommentingPoster] = useState<NewsPosterItem | null>(null);
  const [activeDownloadIds, setActiveDownloadIds] = useState<Set<string>>(new Set());
  const pauseAutoUntilRef = useRef(0);
  const touchStartXRef = useRef(0);
  const slideSeqRef = useRef(0);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeToDownloads((ids) => setActiveDownloadIds(ids));
    return unsub;
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const filteredPosters = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    if (!q) return posters;
    return posters.filter((p) =>
      normalizeSearchText(`${p.title} ${p.filename}`).includes(q)
    );
  }, [posters, searchQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filteredPosters.length]);

  const transitionToSlide = (computeNext: (prev: number) => number) => {
    setActiveIndex((prev) => {
      const next = computeNext(prev);
      if (next !== prev && filteredPosters[prev]) {
        const seq = slideSeqRef.current + 1;
        slideSeqRef.current = seq;
        setExitingSlide({ poster: filteredPosters[prev], seq });
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = window.setTimeout(() => {
          setExitingSlide(null);
        }, 1000);
      }
      return next;
    });
  };

  // Auto slide featured poster every 4.8 seconds with gentle Zoom-In/Zoom-Out
  useEffect(() => {
    if (filteredPosters.length <= 1 || fullscreenPoster || showAllGrid) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseAutoUntilRef.current) return;
      transitionToSlide((prev) => (prev + 1) % filteredPosters.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [filteredPosters, fullscreenPoster, showAllGrid]);

  // Mobile Back button steps smoothly: Fullscreen -> All Grid -> Slider -> Home
  useEffect(() => {
    if (!fullscreenPoster && !showAllGrid) return;
    const handleBackIntercept = (e: Event) => {
      e.preventDefault();
      if (fullscreenPoster) {
        setFullscreenPoster(null);
      } else if (showAllGrid) {
        setShowAllGrid(false);
        setSearchQuery('');
      }
    };
    window.addEventListener('kdf-back-intercept', handleBackIntercept);
    return () => window.removeEventListener('kdf-back-intercept', handleBackIntercept);
  }, [fullscreenPoster, showAllGrid]);

  const currentPoster = filteredPosters[activeIndex] || posters[0] || null;

  const handleNext = () => {
    if (!filteredPosters.length) return;
    pauseAutoUntilRef.current = Date.now() + 6500;
    transitionToSlide((prev) => (prev + 1) % filteredPosters.length);
  };

  const handlePrev = () => {
    if (!filteredPosters.length) return;
    pauseAutoUntilRef.current = Date.now() + 6500;
    transitionToSlide((prev) => (prev - 1 + filteredPosters.length) % filteredPosters.length);
  };

  const handleFullscreenNext = () => {
    if (!fullscreenPoster || filteredPosters.length <= 1) return;
    const idx = filteredPosters.findIndex((p) => p.id === fullscreenPoster.id);
    const nextIdx = (idx >= 0 ? idx + 1 : 0) % filteredPosters.length;
    setFullscreenPoster(filteredPosters[nextIdx]);
    setActiveIndex(nextIdx);
  };

  const handleFullscreenPrev = () => {
    if (!fullscreenPoster || filteredPosters.length <= 1) return;
    const idx = filteredPosters.findIndex((p) => p.id === fullscreenPoster.id);
    const prevIdx = ((idx >= 0 ? idx : 0) - 1 + filteredPosters.length) % filteredPosters.length;
    setFullscreenPoster(filteredPosters[prevIdx]);
    setActiveIndex(prevIdx);
  };

  return (
    <div
      className="kdf-app-canvas flex-1 w-full h-full overflow-y-auto transition-colors duration-200"
      dir={dir}
    >
      <div className="max-w-4xl mx-auto px-3 sm:px-5 py-3 space-y-3 pb-24">
        {/* Clean Header Strip: اشتہارات اور اعلانات + تازہ کریں بٹن سائیڈ میں */}
        <section className="relative rounded-2xl p-[2px] bg-gradient-to-r from-[#C49A45] via-[#F5B942] to-[#C49A45] shadow-md">
          <div className="rounded-[14px] bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={showAllGrid ? () => setShowAllGrid(false) : onGoHome}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F5B942]/20 border border-[#C49A45]/75 text-[#F5B942] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                title={showAllGrid ? ex.libraryBackHome : t.drawerItemHome}
              >
                <ArrowRight className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
              </button>

              <div className="shrink-0">
                <ColorfulIshteharatIcon className="w-10 h-10" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-base font-extrabold text-[#F5B942] truncate">
                    {ex.dashboardLatestNewsTitle}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-black/35 border border-[#C49A45]/80 text-[#f0faf4] text-[10.5px] font-bold tabular-nums font-dm">
                    {posters.length}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshPosters}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] border border-[#f0faf4]/60 text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-60 transition-all active:scale-95 shrink-0"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? t.loadingLabel : t.refreshBtn}</span>
            </button>
          </div>
        </section>

        {/* MODE 1: Full-Width Clean Sliding Showcase (Default) */}
        {!showAllGrid && currentPoster && (
          <section
            className={`rounded-3xl border-2 border-[#C49A45]/85 overflow-hidden shadow-xl ${
              isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            {/* Title + Slide Index Strip */}
            <div className="px-3.5 py-2 bg-[#064326] text-white border-b border-[#F5B942]/80 flex items-center justify-between gap-2 text-xs font-bold">
              <span className="truncate text-[#f0faf4]">{currentPoster.title}</span>
              <span
                className="px-2.5 py-0.5 rounded-full bg-black/35 text-[#F5B942] border border-[#C49A45]/75 text-[11px] tabular-nums shrink-0 font-dm"
                dir="ltr"
              >
                {activeIndex + 1} / {filteredPosters.length}
              </span>
            </div>

            {/* Full Prominent Sliding Poster Image */}
            <div
              className="relative w-full h-[54vh] min-h-[340px] max-h-[560px] bg-gradient-to-b from-[#03150c] via-[#0c2317] to-[#03150c] flex items-center justify-center overflow-hidden select-none"
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                const endX = e.changedTouches[0].clientX;
                if (touchStartXRef.current - endX > 45) handleNext();
                if (endX - touchStartXRef.current > 45) handlePrev();
              }}
            >
              {exitingSlide && (
                <img
                  key={`news-exit-${exitingSlide.poster.id}-${exitingSlide.seq}`}
                  src={exitingSlide.poster.imageUrl}
                  alt={exitingSlide.poster.title}
                  decoding="async"
                  aria-hidden="true"
                  className="kdf-poster-zoom-out absolute inset-0 w-full h-full object-contain p-2 sm:p-3 z-0"
                />
              )}
              <img
                key={`news-active-${currentPoster.id}-${activeIndex}`}
                src={currentPoster.imageUrl}
                alt={currentPoster.title}
                onClick={() => setFullscreenPoster(currentPoster)}
                decoding="async"
                className="kdf-poster-zoom-in relative z-10 w-full h-full object-contain p-2 sm:p-3 cursor-zoom-in"
              />

              {isPosterNew(currentPoster) && (
                <span className="khanqah-new-neon-badge absolute top-3 start-3 px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold">
                  {t.newBadge}
                </span>
              )}

              <button
                type="button"
                onClick={() => setFullscreenPoster(currentPoster)}
                className="absolute top-3 end-3 px-2.5 py-1.5 rounded-xl bg-black/70 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center gap-1 text-[10.5px] font-bold cursor-pointer transition-colors"
                title={isUrFamily ? 'فل اسکرین دیکھیں' : 'Fullscreen'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isUrFamily ? 'فل اسکرین' : 'Fullscreen'}</span>
              </button>

              {filteredPosters.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute start-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center justify-center cursor-pointer transition-colors shadow-md"
                    aria-label="پچھلا اشتہار"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute end-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#C49A45]/75 flex items-center justify-center cursor-pointer transition-colors shadow-md"
                    aria-label="اگلا اشتہار"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Pagination Dots */}
            {filteredPosters.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 py-2 border-t border-[#C49A45]/25">
                {filteredPosters.map((p, idx) => (
                  <button
                    key={`dot-${p.id}`}
                    type="button"
                    onClick={() => {
                      pauseAutoUntilRef.current = Date.now() + 6500;
                      transitionToSlide(() => idx);
                    }}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex
                        ? 'w-5 bg-[#F5B942]'
                        : 'w-2 bg-gray-400/60 hover:bg-[#C49A45]/70'
                    }`}
                    aria-label={p.title}
                  />
                ))}
              </div>
            )}

            {/* ONE Single Line of 3 Action Buttons: Download · Share · View+All */}
            <div className="px-2.5 pb-3 pt-1.5 grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => downloadSinglePoster(currentPoster, onNotify, lang)}
                disabled={activeDownloadIds.has(currentPoster.id)}
                className="h-10 px-2 rounded-xl bg-gradient-to-r from-[#09150f] to-[#064326] hover:brightness-110 text-[#f0faf4] border border-[#F5B942] text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 active:scale-95 transition-all whitespace-nowrap"
              >
                {activeDownloadIds.has(currentPoster.id) ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{t.downloadLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => sharePosterOnWhatsApp(currentPoster)}
                className="h-10 px-2 rounded-xl bg-gradient-to-r from-[#25d366] to-[#128c7e] hover:brightness-105 text-white border border-[#0e6f63] text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.shareLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAllGrid(true)}
                className="h-10 px-2 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] border border-[#f0faf4]/60 text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap shadow-xs"
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>{isUrFamily ? 'تمام اشتہارات +' : 'View All +'}</span>
              </button>
            </div>

            <div className="px-2.5 pb-3">
              <CommentsBox
                targetId={makeCommentTargetId(
                  'poster',
                  currentPoster.collectionId
                    ? `${currentPoster.collectionId}__${currentPoster.filename}`
                    : currentPoster.id
                )}
                targetType="poster"
                targetTitle={currentPoster.title}
                isDark={isDark}
                lang={lang}
                onNotify={onNotify}
              />
            </div>
          </section>
        )}

        {/* Empty State if zero posters */}
        {!currentPoster && (
          <div
            className={`rounded-3xl border border-[#C49A45]/50 p-8 text-center space-y-2 ${
              isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            <Newspaper className="w-10 h-10 mx-auto text-[#F5B942] opacity-85" />
            <p className="font-bold text-sm">{ex.libraryNoItems}</p>
          </div>
        )}

        {/* MODE 2: View+All Gallery with ScrollReveal */}
        {showAllGrid && (
          <div className="space-y-3">
            {/* Search & Back-to-Slider Bar inside View All Folder */}
            <div
              className={`rounded-2xl border border-[#C49A45]/60 p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 ${
                isDark ? 'bg-[#0c2317]' : 'bg-[#f0faf4]'
              }`}
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#C49A45] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={ex.searchPlaceholder}
                  className={`w-full ps-9 pe-8 py-1.5 rounded-full border text-xs outline-none transition-colors ${
                    isDark
                      ? 'bg-[#09150f] border-[#C49A45]/50 text-[#f0faf4] placeholder-[#f0faf4]/45 focus:border-[#F5B942]'
                      : 'bg-white border-[#C49A45]/60 text-[#064326] placeholder-[#064326]/45 focus:border-[#064326]'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 -translate-y-1/2 end-2 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowAllGrid(false);
                  setSearchQuery('');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] border border-[#F5B942]/75 text-xs font-bold cursor-pointer shrink-0"
              >
                {isUrFamily ? 'سلائیڈر ویو پر واپس جائیں' : 'Back to Slider'}
              </button>
            </div>

            {filteredPosters.length === 0 ? (
              <div
                className={`rounded-3xl border border-[#C49A45]/50 p-8 text-center space-y-2 ${
                  isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
                }`}
              >
                <Newspaper className="w-10 h-10 mx-auto text-[#F5B942] opacity-85" />
                <p className="font-bold text-sm">{ex.searchNoResults}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {filteredPosters.map((poster, idx) => {
                  const isDownloading = activeDownloadIds.has(poster.id);
                  const isNew = isPosterNew(poster);
                  const dateLabel = formatPosterDateUrdu(poster);
                  const sizeLabel = formatBookSize(poster.size);

                  return (
                    <ScrollRevealItem key={poster.id} index={idx}>
                      <article
                        className={`khanqah-folder-card rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-all shadow-sm hover:shadow-md ${
                          idx === activeIndex
                            ? 'border-[#F5B942] ring-1 ring-[#F5B942]/50'
                            : isDark
                            ? 'border-[#C49A45]/45'
                            : 'border-[#C49A45]/55'
                        } ${
                          isDark
                            ? 'bg-[#0c2317] text-[#f0faf4]'
                            : 'bg-gradient-to-b from-[#f0faf4] to-[#e2f2e9] text-[#064326]'
                        }`}
                      >
                        <div className="p-2.5 sm:p-3 space-y-2">
                          <div
                            onClick={() => setFullscreenPoster(poster)}
                            className="relative h-72 sm:h-96 w-full rounded-xl overflow-hidden border border-[#C49A45]/55 cursor-zoom-in bg-[#03150c]"
                          >
                            <img
                              src={poster.imageUrl}
                              alt={poster.title}
                              className="w-full h-full object-contain p-1.5 hover:scale-[1.02] transition-transform duration-300"
                              loading="lazy"
                              decoding="async"
                            />
                            {isNew && (
                              <span className="khanqah-new-neon-badge absolute top-2 start-2 px-2 py-0.5 rounded text-[9.5px] font-extrabold">
                                {t.newBadge}
                              </span>
                            )}
                            {sizeLabel && (
                              <span
                                className="absolute bottom-2 end-2 px-2 py-0.5 rounded bg-black/80 text-[#F5B942] border border-[#C49A45]/60 text-[9.5px] font-bold tabular-nums font-dm"
                                dir="ltr"
                              >
                                {sizeLabel}
                              </span>
                            )}
                          </div>

                          <div className="space-y-0.5 px-0.5">
                            <h2 className="text-sm sm:text-base font-bold leading-snug text-[#064326] dark:text-[#F5B942]">
                              {poster.title}
                            </h2>
                            {dateLabel && (
                              <div className="flex items-center gap-1 text-[11px] opacity-75 tabular-nums font-dm">
                                <Calendar className="w-3 h-3" />
                                <span>{dateLabel}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Download & Share in One Single Row + Comment Trigger */}
                        <div className="px-2 pb-2 pt-1.5 border-t border-[#C49A45]/25 space-y-1.5">
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => downloadSinglePoster(poster, onNotify, lang)}
                              disabled={isDownloading}
                              className="h-8 px-1.5 rounded-xl bg-gradient-to-r from-[#09150f] to-[#064326] hover:brightness-110 text-[#f0faf4] border border-[#F5B942] text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              {isDownloading ? (
                                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                              ) : (
                                <Download className="w-3 h-3 shrink-0" />
                              )}
                              <span>{t.downloadLabel}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => sharePosterOnWhatsApp(poster)}
                              className="h-8 px-1.5 rounded-xl bg-gradient-to-r from-[#25d366] to-[#128c7e] hover:brightness-105 text-white border border-[#0e6f63] text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Share2 className="w-3 h-3 shrink-0" />
                              <span>{t.shareLabel}</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setCommentingPoster(poster)}
                            className={`w-full h-7 px-2 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-bold cursor-pointer transition-all active:scale-95 ${
                              isDark
                                ? 'bg-[#09150f] border-[#C49A45]/50 text-[#F5B942] hover:bg-[#F5B942]/15'
                                : 'bg-white border-[#C49A45]/70 text-[#064326] hover:bg-[#F5B942]/15'
                            }`}
                          >
                            <MessageSquare className="w-3 h-3 text-[#F5B942] shrink-0" />
                            <span>{ex.commentsHeading}</span>
                          </button>
                        </div>
                      </article>
                    </ScrollRevealItem>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fullscreen Poster Lightbox */}
      {fullscreenPoster && (
        <div
          className="fixed inset-0 z-50 bg-black/94 backdrop-blur-xs flex flex-col p-3"
          dir={dir}
        >
          <div className="flex items-center justify-between gap-2 pb-2 text-white">
            <h3 className="text-xs sm:text-sm font-bold text-[#F5B942] truncate">
              {fullscreenPoster.title}
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => downloadSinglePoster(fullscreenPoster, onNotify, lang)}
                className="px-2.5 py-1.5 rounded-lg bg-[#064326] border border-[#F5B942] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.downloadLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => sharePosterOnWhatsApp(fullscreenPoster)}
                className="px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.shareLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setCommentingPoster(fullscreenPoster)}
                className="px-2.5 py-1.5 rounded-lg bg-[#F5B942] text-[#09150f] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{ex.commentsHeading}</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenPoster(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                title={t.closeBtn}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden"
            onClick={() => setFullscreenPoster(null)}
          >
            <img
              key={`news-fs-${fullscreenPoster.id}`}
              src={fullscreenPoster.imageUrl}
              alt={fullscreenPoster.title}
              onClick={(e) => e.stopPropagation()}
              className="kdf-poster-zoom-in max-w-full max-h-full object-contain rounded-lg"
            />

            {filteredPosters.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFullscreenPrev();
                  }}
                  className="absolute start-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#F5B942]/70 flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Previous"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFullscreenNext();
                  }}
                  className="absolute end-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-[#F5B942] text-white hover:text-[#09150f] border border-[#F5B942]/70 flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Next"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {commentingPoster && (
        <CommentsModal
          isOpen={Boolean(commentingPoster)}
          onClose={() => setCommentingPoster(null)}
          targetId={makeCommentTargetId(
            'poster',
            commentingPoster.collectionId
              ? `${commentingPoster.collectionId}__${commentingPoster.filename}`
              : commentingPoster.id
          )}
          targetType="poster"
          targetTitle={commentingPoster.title}
          isDark={isDark}
          lang={lang}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
