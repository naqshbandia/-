import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Download,
  Share2,
  Search,
  RotateCw,
  Loader2,
  ArrowRight,
  FileText,
  X,
  Eye,
  Calendar,
  MessageSquare,
} from 'lucide-react';
import { CommentsBox, CommentsModal } from './CommentsBox';
import { makeCommentTargetId } from '../utils/commentsService';
import { ColorfulBooksLibraryIcon } from './FolderArtworkIcons';
import { ScrollRevealItem } from './ScrollRevealItem';
import {
  BookItem,
  isBookNew,
  formatBookDateUrdu,
  formatBookSize,
  shareBookOnWhatsApp,
  normalizeSearchText,
} from '../utils/archiveService';
import {
  downloadSingleBook,
  subscribeToDownloads,
} from '../utils/downloadHelper';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getAppExtraStrings,
  getDir,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  books: BookItem[];
  isSyncing: boolean;
  onRefreshBooks: () => void;
  onGoHome: () => void;
  onNotify: (msg: string) => void;
  isDark: boolean;
  lang?: AppLanguage;
  initialBookId?: string | null;
  onClearInitialBook?: () => void;
}

export const BooksLibraryView: React.FC<Props> = ({
  books,
  isSyncing,
  onRefreshBooks,
  onGoHome,
  onNotify,
  isDark,
  lang = DEFAULT_LANGUAGE,
  initialBookId = null,
  onClearInitialBook,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [activeDownloadIds, setActiveDownloadIds] = useState<Set<string>>(new Set());
  const [brokenCovers, setBrokenCovers] = useState<Set<string>>(new Set());
  const [readingBook, setReadingBook] = useState<BookItem | null>(null);
  const [isReaderLoading, setIsReaderLoading] = useState(true);
  const [commentingBook, setCommentingBook] = useState<BookItem | null>(null);

  useEffect(() => {
    const unsub = subscribeToDownloads((ids) => setActiveDownloadIds(ids));
    return unsub;
  }, []);

  useEffect(() => {
    if (!initialBookId) return;
    const found = books.find((b) => b.id === initialBookId);
    if (found) {
      setIsReaderLoading(true);
      setReadingBook(found);
      onClearInitialBook?.();
    }
  }, [initialBookId, books, onClearInitialBook]);

  useEffect(() => {
    if (!readingBook) return;
    const handleBackIntercept = (e: Event) => {
      e.preventDefault();
      setReadingBook(null);
    };
    window.addEventListener('kdf-back-intercept', handleBackIntercept);
    return () => window.removeEventListener('kdf-back-intercept', handleBackIntercept);
  }, [readingBook]);

  const bookCollections = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number }>();
    for (const b of books) {
      const existing = map.get(b.collectionId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(b.collectionId, {
          id: b.collectionId,
          title: pickLocalizedText(lang, b.collectionUrdu || b.collectionTitle, b.collectionTitle),
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [books, lang]);

  const filteredBooks = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return books.filter((b) => {
      if (selectedCollectionId !== 'all' && b.collectionId !== selectedCollectionId) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeSearchText(
        `${b.urduTitle} ${b.title} ${b.filename} ${b.collectionUrdu}`
      );
      return hay.includes(q);
    });
  }, [books, searchQuery, selectedCollectionId]);

  const handleOpenReader = (book: BookItem) => {
    setIsReaderLoading(true);
    setReadingBook(book);
  };

  const handleMarkCoverBroken = (bookId: string) => {
    setBrokenCovers((prev) => {
      const next = new Set(prev);
      next.add(bookId);
      return next;
    });
  };

  return (
    <div
      className="kdf-app-canvas flex-1 w-full h-full overflow-y-auto transition-colors duration-200"
      dir={dir}
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-5 py-4 pb-24 space-y-4">
        {/* Royal Charcoal & Gold Header Card */}
        <section
          className={`rounded-3xl border-2 border-[#C49A45]/85 overflow-hidden shadow-md ${
            isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
          }`}
        >
          <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white px-4 py-3 border-b-[3px] border-[#F5B942] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onGoHome}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F5B942]/20 border border-[#C49A45]/75 text-[#F5B942] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                title={t.drawerItemHome}
              >
                <ArrowRight className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
              </button>

              <div className="shrink-0">
                <ColorfulBooksLibraryIcon className="w-11 h-11" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-lg font-extrabold text-[#F5B942] truncate">
                    {ex.dashboardLatestBooksTitle}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-black/35 border border-[#C49A45] text-[#f0faf4] text-[10.5px] font-bold tabular-nums font-dm">
                    {books.length} {ex.searchFilterBooks}
                  </span>
                </div>
                <p className="text-[11px] text-[#f0faf4]/80">
                  {t.sheikhFullTitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshBooks}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] border border-[#f0faf4]/60 text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-60 transition-all active:scale-95"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? t.loadingLabel : t.refreshBtn}</span>
            </button>
          </div>

          <div className="p-3 sm:p-4 space-y-2.5">
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#C49A45] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ex.searchPlaceholder}
                className={`w-full ps-9 pe-9 py-2 rounded-full border text-xs sm:text-sm outline-none transition-colors ${
                  isDark
                    ? 'bg-[#09150f] border-[#C49A45]/50 text-[#f0faf4] placeholder-[#f0faf4]/45 focus:border-[#F5B942]'
                    : 'bg-white border-[#C49A45]/60 text-[#064326] placeholder-[#064326]/45 focus:border-[#064326]'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Automatic Archive Collection Filter Pills */}
            {bookCollections.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCollectionId('all')}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border transition-colors cursor-pointer ${
                    selectedCollectionId === 'all'
                      ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                      : isDark
                      ? 'bg-white/5 text-[#f0faf4] border-[#C49A45]/40'
                      : 'bg-white text-[#064326] border-[#C49A45]/50'
                  }`}
                >
                  {ex.searchFilterAll} ({books.length})
                </button>
                {bookCollections.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setSelectedCollectionId(col.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border transition-colors cursor-pointer ${
                      selectedCollectionId === col.id
                        ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                        : isDark
                        ? 'bg-white/5 text-[#f0faf4] border-[#C49A45]/40'
                        : 'bg-white text-[#064326] border-[#C49A45]/50'
                    }`}
                  >
                    {col.title} ({col.count})
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Books Grid */}
        {filteredBooks.length === 0 ? (
          <div
            className={`rounded-3xl border border-[#C49A45]/50 p-8 text-center space-y-2 ${
              isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            <BookOpen className="w-10 h-10 mx-auto text-[#F5B942] opacity-85" />
            <p className="font-bold text-sm">{ex.libraryNoItems}</p>
            <p className="text-xs opacity-75">
              {searchQuery ? ex.searchNoResults : t.refreshBtn}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 pb-6">
            {filteredBooks.map((book, idx) => {
              const isDownloading = activeDownloadIds.has(book.id);
              const isNew = isBookNew(book);
              const dateLabel = formatBookDateUrdu(book);
              const sizeLabel = formatBookSize(book.size);
              const showImage = Boolean(book.coverUrl) && !brokenCovers.has(book.id);

              return (
                <ScrollRevealItem key={book.id} index={idx}>
                  <article
                    className={`khanqah-folder-card rounded-2xl border-2 overflow-hidden p-2.5 sm:p-3 flex flex-col gap-2.5 transition-all shadow-sm hover:shadow-md ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/45 hover:border-[#F5B942] text-[#f0faf4]'
                        : 'bg-gradient-to-b from-[#f0faf4] to-[#e2f2e9] border-[#C49A45]/55 hover:border-[#F5B942] text-[#064326]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Book Cover Thumbnail */}
                      <div
                        onClick={() => handleOpenReader(book)}
                        className="relative w-24 sm:w-28 aspect-[3/4] shrink-0 rounded-xl overflow-hidden border border-[#C49A45]/60 cursor-pointer group bg-gradient-to-br from-[#064326] via-[#0c2317] to-[#09150f] shadow-inner"
                      >
                        {showImage ? (
                          <img
                            src={book.coverUrl}
                            alt={book.urduTitle}
                            onError={() => handleMarkCoverBroken(book.id)}
                            className="relative z-10 w-full h-full object-contain p-1 group-hover:scale-[1.03] transition-transform duration-300"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center islamic-panel-pattern">
                            <div className="w-9 h-9 rounded-xl bg-[#F5B942]/15 border border-[#F5B942] text-[#F5B942] flex items-center justify-center mb-1.5 shadow-sm">
                              <BookOpen className="w-4 h-4" />
                            </div>
                            <p className="text-[10px] font-bold text-[#f0faf4] line-clamp-3 leading-snug">
                              {book.urduTitle}
                            </p>
                          </div>
                        )}

                        {isNew && (
                          <span className="khanqah-new-neon-badge absolute top-1 start-1 z-20 px-1.5 py-0.5 rounded text-[9px] font-extrabold tracking-wide">
                            {t.newBadge}
                          </span>
                        )}

                        {sizeLabel && (
                          <span
                            className="absolute bottom-1 end-1 z-20 px-1.5 py-0.5 rounded bg-black/80 text-[#F5B942] border border-[#C49A45]/60 text-[9px] font-bold tabular-nums font-dm"
                            dir="ltr"
                          >
                            {sizeLabel}
                          </span>
                        )}
                      </div>

                      {/* Title, Metadata & Action Buttons */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1">
                          <h2
                            onClick={() => handleOpenReader(book)}
                            className="text-sm sm:text-base font-bold leading-snug text-[#064326] dark:text-[#F5B942] cursor-pointer"
                          >
                            {book.urduTitle}
                          </h2>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] opacity-80">
                            <span className="inline-flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 text-[#C49A45] shrink-0" />
                              <span>{book.collectionUrdu}</span>
                            </span>
                            {dateLabel && (
                              <span className="inline-flex items-center gap-1 tabular-nums shrink-0 font-dm">
                                <Calendar className="w-3 h-3" />
                                {dateLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenReader(book)}
                              className="h-9 px-2 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] dark:bg-[#F5B942] dark:text-[#09150f] flex items-center justify-center gap-1 text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                              title={ex.libraryReadBookBtn}
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>{ex.libraryReadBookBtn}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => downloadSingleBook(book, onNotify, lang)}
                              disabled={isDownloading}
                              className={`h-9 px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer disabled:opacity-60 ${
                                isDark
                                  ? 'bg-white/10 hover:bg-[#C49A45] hover:text-[#09150f] text-[#f0faf4]'
                                  : 'bg-[#064326]/10 hover:bg-[#064326] text-[#064326] hover:text-white'
                              }`}
                              title={t.downloadLabel}
                            >
                              {isDownloading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <Download className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{isDownloading ? t.loadingLabel : t.downloadLabel}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => shareBookOnWhatsApp(book)}
                              className="h-9 px-2 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] text-white flex items-center justify-center gap-1 text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                              title={t.shareLabel}
                            >
                              <Share2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.shareLabel}</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setCommentingBook(book)}
                            className={`w-full h-8 px-2 rounded-xl border flex items-center justify-center gap-1.5 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
                              isDark
                                ? 'bg-[#09150f] border-[#C49A45]/50 text-[#F5B942] hover:bg-[#F5B942]/15'
                                : 'bg-white border-[#C49A45]/70 text-[#064326] hover:bg-[#F5B942]/15'
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                            <span>{ex.commentsHeading}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </ScrollRevealItem>
              );
            })}
          </div>
        )}

        <div className="pb-6">
          <CommentsBox
            targetId={makeCommentTargetId('book', 'books_library_general')}
            targetType="book"
            targetTitle={ex.dashboardLatestBooksTitle}
            isDark={isDark}
            lang={lang}
            onNotify={onNotify}
          />
        </div>
      </div>

      {/* In-App PDF Book Reader Modal */}
      {readingBook && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col"
          dir={dir}
        >
          <div
            className={`px-3 py-2.5 border-b-2 border-[#F5B942] flex items-center justify-between gap-2 shrink-0 ${
              isDark ? 'bg-[#09150f] text-white' : 'bg-[#064326] text-white'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 text-[#F5B942] shrink-0" />
              <span className="font-bold text-xs sm:text-sm truncate">
                {readingBook.urduTitle}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => downloadSingleBook(readingBook, onNotify, lang)}
                className="px-2.5 py-1.5 rounded-lg bg-[#F5B942] text-[#09150f] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.downloadLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => shareBookOnWhatsApp(readingBook)}
                className="px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.shareLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => setCommentingBook(readingBook)}
                className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-[#f0faf4] border border-[#C49A45]/60 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{ex.commentsHeading}</span>
              </button>

              <button
                type="button"
                onClick={() => setReadingBook(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                title={t.closeBtn}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 bg-slate-900">
            {isReaderLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#f0faf4] pointer-events-none">
                <Loader2 className="w-8 h-8 animate-spin text-[#F5B942]" />
                <span className="text-xs font-bold">{t.loadingLabel}</span>
              </div>
            )}
            <iframe
              src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
                readingBook.pdfUrl
              )}`}
              title={readingBook.urduTitle}
              onLoad={() => setIsReaderLoading(false)}
              className="w-full h-full border-none bg-white"
            />
          </div>
        </div>
      )}

      {commentingBook && (
        <CommentsModal
          isOpen={Boolean(commentingBook)}
          onClose={() => setCommentingBook(null)}
          targetId={makeCommentTargetId(
            'book',
            commentingBook.collectionId
              ? `${commentingBook.collectionId}__${commentingBook.filename}`
              : commentingBook.id
          )}
          targetType="book"
          targetTitle={commentingBook.urduTitle || commentingBook.title}
          isDark={isDark}
          lang={lang}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
