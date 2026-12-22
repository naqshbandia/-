import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Layers,
  Search,
  X,
  LayoutGrid,
  List,
} from 'lucide-react';
import { BayanItem } from '../data/bayanatData';
import {
  ARCHIVE_COLLECTIONS,
  ArchiveFolderSummary,
} from '../utils/archiveService';
import {
  FallbackFolderTrack,
  generateFolderWidgetHtml,
} from '../utils/folderHtmlGenerator';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getAppExtraStrings,
  getDir,
  pickLocalizedText,
} from '../data/translations';
import { CommentsBox, CommentsModal } from './CommentsBox';
import { makeCommentTargetId } from '../utils/commentsService';
import { PcFolderIcon } from './FolderArtworkIcons';
import { ScrollRevealItem } from './ScrollRevealItem';

interface Props {
  onPlayAudio?: (bayan: BayanItem) => void;
  onPauseFloatingAudio?: () => void;
  onNotify?: (message: string) => void;
  onNavigateUrl?: (url: string) => void;
  onSwitchToWebView?: () => void;
  onGoHome?: () => void;
  isDark: boolean;
  currentPlayingBayanId?: string | null;
  bayanatList?: BayanItem[];
  archiveFolders?: ArchiveFolderSummary[];
  initialFolderId?: string;
  lang?: AppLanguage;
}

export interface FolderInfo {
  id: string;
  title: string;
  urdu: string;
  category: string;
  count: number;
}

interface FolderHtmlFrameProps {
  folder: FolderInfo;
  isSingleFocus: boolean;
  registerIframeRef: (folderId: string, el: HTMLIFrameElement | null) => void;
  iframeHeight: number;
  fallbackTracks: FallbackFolderTrack[];
  lang: AppLanguage;
}

const FolderHtmlWidgetFrame: React.FC<FolderHtmlFrameProps> = ({
  folder,
  isSingleFocus,
  registerIframeRef,
  iframeHeight,
  fallbackTracks,
  lang,
}) => {
  const t = UI_STRINGS[lang];
  const displayFolderTitle = pickLocalizedText(lang, folder.urdu, folder.title);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [shouldRenderFrame, setShouldRenderFrame] = useState<boolean>(isSingleFocus);

  useEffect(() => {
    if (isSingleFocus || shouldRenderFrame) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRenderFrame(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRenderFrame(true);
          io.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isSingleFocus, shouldRenderFrame]);

  const srcDocHtml = useMemo(() => {
    if (!shouldRenderFrame) return '';
    return generateFolderWidgetHtml({
      archiveId: folder.id,
      title: displayFolderTitle,
      itemsPerPage: isSingleFocus ? 12 : 6,
      embedId: folder.id,
      fallbackTracks,
    });
  }, [folder.id, displayFolderTitle, isSingleFocus, shouldRenderFrame, fallbackTracks]);

  const setRef = useCallback(
    (el: HTMLIFrameElement | null) => {
      registerIframeRef(folder.id, el);
    },
    [folder.id, registerIframeRef]
  );

  return (
    <div ref={hostRef} className="w-full">
      {shouldRenderFrame ? (
        <iframe
          ref={setRef}
          srcDoc={srcDocHtml}
          title={displayFolderTitle}
          scrolling="no"
          sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
          className="w-full border-0 block bg-transparent overflow-hidden transition-[height] duration-200"
          style={{ height: `${Math.max(200, iframeHeight)}px` }}
        />
      ) : (
        <div
          className="w-full rounded-[16px] border border-[#C49A45]/60 bg-white dark:bg-[#0c2317] overflow-hidden shadow-xs"
          style={{ minHeight: '220px' }}
        >
          <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-[#F5B942] px-4 py-2.5 border-b-2 border-[#F5B942] text-center text-sm font-bold">
            {displayFolderTitle}
          </div>
          <div className="py-12 text-center text-xs text-[#064326] dark:text-[#f0faf4]/80">
            {t.loadingLabel}
          </div>
        </div>
      )}
    </div>
  );
};

export const AudioLibraryView: React.FC<Props> = ({
  onPauseFloatingAudio,
  onNotify,
  onGoHome,
  isDark,
  bayanatList = [],
  archiveFolders,
  initialFolderId = 'all',
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';

  const [selectedFolderId, setSelectedFolderId] = useState<string>(initialFolderId);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  const iframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [iframeHeights, setIframeHeights] = useState<Record<string, number>>({});
  const [commentTarget, setCommentTarget] = useState<{
    targetId: string;
    targetTitle: string;
  } | null>(null);

  useEffect(() => {
    setSelectedFolderId(initialFolderId || 'all');
  }, [initialFolderId]);

  const registerIframeRef = useCallback((folderId: string, el: HTMLIFrameElement | null) => {
    if (el) {
      iframeRefs.current.set(folderId, el);
    } else {
      iframeRefs.current.delete(folderId);
    }
  }, []);

  // Coordinate auto-resize height + cross-folder audio playback
  useEffect(() => {
    const handleMessage = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'kdf-iframe-height' && typeof data.id === 'string') {
        const nextH = Math.ceil(Number(data.height) || 0);
        if (nextH > 40) {
          setIframeHeights((prev) => {
            if (prev[data.id] === nextH) return prev;
            return { ...prev, [data.id]: nextH };
          });
        }
      } else if (data.type === 'kdf-audio-play' && typeof data.id === 'string') {
        onPauseFloatingAudio?.();
        iframeRefs.current.forEach((frame, fid) => {
          if (fid !== data.id) {
            try {
              frame.contentWindow?.postMessage(
                { type: 'kdf-pause-all', exceptId: data.id },
                '*'
              );
            } catch {
              // Ignore
            }
          }
        });
      } else if (data.type === 'kdf-open-comments' && typeof data.rawItemId === 'string') {
        const rawItemId = data.rawItemId.trim();
        if (rawItemId) {
          setCommentTarget({
            targetId: makeCommentTargetId('audio_item', rawItemId),
            targetTitle:
              typeof data.itemTitle === 'string' && data.itemTitle.trim()
                ? data.itemTitle.trim()
                : ex.dlBayanLabel,
          });
        }
      }
    };

    const handlePauseFromOutside = () => {
      iframeRefs.current.forEach((frame) => {
        try {
          frame.contentWindow?.postMessage({ type: 'kdf-pause-all', exceptId: '__none__' }, '*');
        } catch {
          // Ignore
        }
      });
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('kdf-pause-folder-iframes', handlePauseFromOutside);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('kdf-pause-folder-iframes', handlePauseFromOutside);
    };
  }, [onPauseFloatingAudio, ex.dlBayanLabel]);

  // Build ordered folder list merging all Archive audio collections & discovered folders
  const folderGroups = useMemo<FolderInfo[]>(() => {
    const map = new Map<string, FolderInfo>();

    for (const [id, meta] of Object.entries(ARCHIVE_COLLECTIONS)) {
      map.set(id, {
        id,
        title: meta.title,
        urdu: meta.urdu,
        category: meta.category,
        count: 0,
      });
    }

    if (Array.isArray(archiveFolders)) {
      for (const af of archiveFolders) {
        if (af.mediatype !== 'audio') continue;
        const existing = map.get(af.id);
        if (existing) {
          existing.urdu = af.urdu || existing.urdu;
          existing.count = Math.max(existing.count, af.itemCount || 0);
        } else {
          map.set(af.id, {
            id: af.id,
            title: af.title,
            urdu: af.urdu || af.title,
            category: af.category || 'Islahi',
            count: af.itemCount || 0,
          });
        }
      }
    }

    const bayanatCounts = new Map<string, number>();
    for (const b of bayanatList) {
      bayanatCounts.set(b.collectionId, (bayanatCounts.get(b.collectionId) || 0) + 1);
      if (!map.has(b.collectionId)) {
        map.set(b.collectionId, {
          id: b.collectionId,
          title: b.collectionTitle,
          urdu: b.collectionUrdu,
          category: b.category,
          count: 0,
        });
      }
    }
    bayanatCounts.forEach((cnt, cid) => {
      const entry = map.get(cid);
      if (entry) {
        entry.count = Math.max(entry.count, cnt);
      }
    });

    return Array.from(map.values());
  }, [bayanatList, archiveFolders]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const f of folderGroups) {
      if (f.category) set.add(f.category);
    }
    return Array.from(set);
  }, [folderGroups]);

  const tracksByFolder = useMemo(() => {
    const map = new Map<string, FallbackFolderTrack[]>();
    for (const b of bayanatList) {
      const list = map.get(b.collectionId) || [];
      list.push({
        name: b.filename,
        title: b.urduTitle || b.title,
        size: b.size,
        mtime: b.mtime,
      });
      map.set(b.collectionId, list);
    }
    return map;
  }, [bayanatList]);

  const filteredDirectoryFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return folderGroups.filter((f) => {
      if (selectedCategory !== 'all' && f.category !== selectedCategory) return false;
      if (!q) return true;
      return `${f.urdu} ${f.title} ${f.category}`.toLowerCase().includes(q);
    });
  }, [folderGroups, selectedCategory, searchQuery]);

  const selectedFolder = useMemo(
    () =>
      selectedFolderId !== 'all'
        ? folderGroups.find((f) => f.id === selectedFolderId) || null
        : null,
    [folderGroups, selectedFolderId]
  );

  const selectedFolderIndex = useMemo(
    () => (selectedFolder ? folderGroups.findIndex((f) => f.id === selectedFolder.id) : -1),
    [folderGroups, selectedFolder]
  );

  const prevFolder = selectedFolderIndex > 0 ? folderGroups[selectedFolderIndex - 1] : null;
  const nextFolder =
    selectedFolderIndex >= 0 && selectedFolderIndex < folderGroups.length - 1
      ? folderGroups[selectedFolderIndex + 1]
      : null;

  const openFolder = (folderId: string) => {
    setSelectedFolderId(folderId);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCollapse = (folderId: string) => {
    setCollapsedFolders((prev) => ({
      ...prev,
      [folderId]: !prev[folderId],
    }));
  };

  const categoryLabel = (cat: string) => {
    if (!isUrFamily) return cat;
    const map: Record<string, string> = {
      Islahi: 'اصلاحی',
      Tafseer: 'تفسیر و قرآن',
      Hadees: 'حدیث و سنت',
      Zikr: 'ذکر و اذکار',
      Dua: 'دعائیں',
      Seerat: 'سیرت',
      Fiqh: 'فقہ و مسائل',
      Ramazan: 'رمضان المبارک',
      Jummah: 'خطباتِ جمعہ',
    };
    return map[cat] || cat;
  };

  const totalAudioCount = useMemo(
    () =>
      Math.max(
        bayanatList.length,
        folderGroups.reduce((sum, f) => sum + (f.count || 0), 0)
      ),
    [bayanatList.length, folderGroups]
  );

  return (
    <div
      ref={scrollContainerRef}
      className="kdf-app-canvas flex-1 w-full h-full flex flex-col overflow-y-auto transition-colors duration-200 font-modern"
      dir={dir}
    >
      <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 py-3 sm:py-4 space-y-4 pb-24">
        {/* Structured Portal Header (Inspired by eMahad Academic Portal) */}
        <section
          className={`rounded-2xl border overflow-hidden shadow-sm transition-colors ${
            isDark
              ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#f0faf4]'
              : 'bg-white border-[#064326]/15 text-[#064326]'
          }`}
        >
          <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white px-4 py-3.5 border-b-2 border-[#C49A45] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {onGoHome && (
                <button
                  type="button"
                  onClick={onGoHome}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F5B942]/20 border border-[#C49A45]/60 text-[#F5B942] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  title={t.drawerItemHome}
                >
                  <ArrowRight className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
              )}

              <div className="shrink-0">
                <PcFolderIcon variant="primary" className="w-10 h-10 sm:w-11 sm:h-11" />
              </div>

              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-[#F5B942] truncate">
                  {selectedFolder
                    ? pickLocalizedText(lang, selectedFolder.urdu, selectedFolder.title)
                    : t.audioLibraryTitle}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#f0faf4]/80 font-dm tabular-nums">
                  <span>
                    {folderGroups.length} {ex.searchFilterFolders}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {totalAudioCount} {ex.dashboardFolderTracksCount}
                  </span>
                </div>
              </div>
            </div>

            {selectedFolder ? (
              <button
                type="button"
                onClick={() => openFolder('all')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] text-xs font-extrabold cursor-pointer transition-all active:scale-95 shrink-0 whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{isUrFamily ? 'تمام فولڈرز' : 'All Folders'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-white/15 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-[#F5B942] text-[#09150f]'
                      : 'text-[#f0faf4]/80 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>{isUrFamily ? 'ڈائریکٹری' : 'Directory'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-[#F5B942] text-[#09150f]'
                      : 'text-[#f0faf4]/80 hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" />
                  <span>{isUrFamily ? 'تمام فہرست' : 'All Lists'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Breadcrumb Bar when inside a single folder OR Search & Filter Bar on Directory */}
          {selectedFolder ? (
            <div
              className={`px-4 py-2.5 text-xs flex flex-wrap items-center gap-1.5 ${
                isDark ? 'text-[#f0faf4]/80 bg-[#09150f]/55' : 'text-[#064326]/80 bg-[#f7faf8]'
              }`}
            >
              {onGoHome && (
                <>
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="hover:underline cursor-pointer font-semibold"
                  >
                    {t.drawerItemHome}
                  </button>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <button
                type="button"
                onClick={() => openFolder('all')}
                className="hover:underline cursor-pointer font-semibold"
              >
                {t.audioLibraryTitle}
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-[#064326] dark:text-[#F5B942] truncate">
                {pickLocalizedText(lang, selectedFolder.urdu, selectedFolder.title)}
              </span>
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-2.5">
              {/* Search Folders */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#C49A45] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isUrFamily
                      ? 'آڈیو فولڈر یا موضوع تلاش کریں...'
                      : 'Search audio folders or topics...'
                  }
                  className={`w-full ps-10 pe-9 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-colors ${
                    isDark
                      ? 'bg-[#09150f] border-[#C49A45]/40 text-[#f0faf4] placeholder-[#f0faf4]/45 focus:border-[#F5B942]'
                      : 'bg-[#f7faf8] border-[#064326]/15 text-[#064326] placeholder-[#064326]/45 focus:border-[#064326] focus:bg-white'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    aria-label={t.closeBtn}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Filter Segmented Strip */}
              {categories.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                      selectedCategory === 'all'
                        ? 'bg-[#064326] text-[#F5B942] dark:bg-[#F5B942] dark:text-[#09150f]'
                        : isDark
                        ? 'bg-white/5 text-[#f0faf4]/80 hover:bg-white/10'
                        : 'bg-[#edf5f0] text-[#064326] hover:bg-[#dcebe2]'
                    }`}
                  >
                    {ex.searchFilterAll} ({folderGroups.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                        selectedCategory === cat
                          ? 'bg-[#064326] text-[#F5B942] dark:bg-[#F5B942] dark:text-[#09150f]'
                          : isDark
                          ? 'bg-white/5 text-[#f0faf4]/80 hover:bg-white/10'
                          : 'bg-[#edf5f0] text-[#064326] hover:bg-[#dcebe2]'
                      }`}
                    >
                      {categoryLabel(cat)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Focused Single-Folder Audio Page */}
        {selectedFolder ? (
          <div className="max-w-3xl mx-auto space-y-4 kdf-view-slide-up">
            <div
              className={`rounded-2xl border overflow-hidden shadow-sm ${
                isDark
                  ? 'bg-[#0c2317] border-[#C49A45]/45'
                  : 'bg-white border-[#064326]/15'
              }`}
            >
              <div className="p-2.5 sm:p-3.5 space-y-3">
                <FolderHtmlWidgetFrame
                  folder={selectedFolder}
                  isSingleFocus={true}
                  registerIframeRef={registerIframeRef}
                  iframeHeight={iframeHeights[selectedFolder.id] || 460}
                  fallbackTracks={tracksByFolder.get(selectedFolder.id) || []}
                  lang={lang}
                />
                <CommentsBox
                  targetId={makeCommentTargetId('audio_folder', selectedFolder.id)}
                  targetType="audio_folder"
                  targetTitle={pickLocalizedText(lang, selectedFolder.urdu, selectedFolder.title)}
                  isDark={isDark}
                  lang={lang}
                  onNotify={onNotify}
                />
              </div>
            </div>

            {/* Previous / Next Audio Folder Navigation */}
            {(prevFolder || nextFolder) && (
              <div className="grid grid-cols-2 gap-3">
                {prevFolder ? (
                  <button
                    type="button"
                    onClick={() => openFolder(prevFolder.id)}
                    className={`rounded-2xl border px-3.5 py-3 flex items-center gap-2.5 cursor-pointer transition-all hover:border-[#C49A45] ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/35 text-[#f0faf4]'
                        : 'bg-white border-[#064326]/15 text-[#064326]'
                    }`}
                  >
                    <ChevronRight
                      className={`w-4 h-4 text-[#C49A45] shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`}
                    />
                    <div className="min-w-0 text-start">
                      <div className="text-[10px] opacity-65">
                        {isUrFamily ? 'پچھلا فولڈر' : 'Previous'}
                      </div>
                      <div className="text-xs sm:text-sm font-bold truncate">
                        {pickLocalizedText(lang, prevFolder.urdu, prevFolder.title)}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextFolder ? (
                  <button
                    type="button"
                    onClick={() => openFolder(nextFolder.id)}
                    className={`rounded-2xl border px-3.5 py-3 flex items-center justify-end gap-2.5 cursor-pointer transition-all hover:border-[#C49A45] ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/35 text-[#f0faf4]'
                        : 'bg-white border-[#064326]/15 text-[#064326]'
                    }`}
                  >
                    <div className="min-w-0 text-end">
                      <div className="text-[10px] opacity-65">
                        {isUrFamily ? 'اگلا فولڈر' : 'Next'}
                      </div>
                      <div className="text-xs sm:text-sm font-bold truncate">
                        {pickLocalizedText(lang, nextFolder.urdu, nextFolder.title)}
                      </div>
                    </div>
                    <ChevronLeft
                      className={`w-4 h-4 text-[#C49A45] shrink-0 ${dir === 'ltr' ? 'rotate-180' : ''}`}
                    />
                  </button>
                ) : (
                  <div />
                )}
              </div>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          /* eMahad-Style Structured Directory Grid */
          filteredDirectoryFolders.length === 0 ? (
            <div
              className={`rounded-2xl border p-10 text-center space-y-2 ${
                isDark
                  ? 'bg-[#0c2317] border-[#C49A45]/35 text-[#f0faf4]'
                  : 'bg-white border-[#064326]/15 text-[#064326]'
              }`}
            >
              <FolderOpen className="w-10 h-10 mx-auto text-[#C49A45]" />
              <p className="text-sm font-bold">
                {isUrFamily ? 'کوئی فولڈر نہیں ملا' : 'No folders found'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="text-xs font-bold text-[#064326] dark:text-[#F5B942] underline cursor-pointer"
              >
                {ex.searchFilterAll}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {filteredDirectoryFolders.map((folder, idx) => {
                const folderTitle = pickLocalizedText(lang, folder.urdu, folder.title);
                return (
                  <ScrollRevealItem key={`dir-grid-${folder.id}`} index={idx}>
                    <button
                      type="button"
                      onClick={() => openFolder(folder.id)}
                      className={`group w-full h-full rounded-xl sm:rounded-2xl border px-1.5 py-2.5 sm:px-3 sm:py-3.5 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C49A45] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B942] ${
                        isDark
                          ? 'bg-[#0c2317] border-[#C49A45]/35 hover:bg-[#113020] text-[#f0faf4] shadow-sm'
                          : 'bg-white border-[#064326]/15 hover:shadow-md text-[#064326]'
                      }`}
                    >
                      <div className="shrink-0 mx-auto transition-transform duration-200 group-hover:scale-105">
                        <PcFolderIcon variant="archive" className="w-9 h-9 sm:w-12 sm:h-12" />
                      </div>

                      <div className="w-full space-y-0.5 min-w-0">
                        <h3 className="text-[10px] sm:text-xs font-extrabold leading-tight text-[#064326] dark:text-[#F5B942] line-clamp-2 break-words">
                          {folderTitle}
                        </h3>
                        <p className="text-[9px] sm:text-[10px] opacity-70 tabular-nums font-dm truncate">
                          {folder.count > 0
                            ? `${folder.count} ${ex.dashboardFolderTracksCount}`
                            : categoryLabel(folder.category)}
                        </p>
                      </div>
                    </button>
                  </ScrollRevealItem>
                );
              })}
            </div>
          )
        ) : (
          /* Expanded Accordion List Mode */
          <div className="max-w-3xl mx-auto space-y-4">
            {filteredDirectoryFolders.map((folder, idx) => {
              const isCollapsed = Boolean(collapsedFolders[folder.id]);
              const folderTitle = pickLocalizedText(lang, folder.urdu, folder.title);

              return (
                <ScrollRevealItem key={folder.id} index={idx}>
                  <div
                    className={`rounded-2xl border overflow-hidden transition-all duration-300 ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/45 shadow-sm'
                        : 'bg-white border-[#064326]/15 shadow-xs'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCollapse(folder.id)}
                      className="w-full px-3.5 py-2.5 bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white border-b border-[#C49A45]/45 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:brightness-110"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PcFolderIcon variant="archive" className="w-8 h-8 shrink-0" />
                        <div className="min-w-0 text-start">
                          <div className="text-xs sm:text-sm font-extrabold text-[#F5B942] truncate">
                            {folderTitle}
                          </div>
                          <div className="text-[10.5px] text-[#f0faf4]/75 font-dm tabular-nums">
                            {categoryLabel(folder.category)}
                            {folder.count > 0
                              ? ` · ${folder.count} ${ex.dashboardFolderTracksCount}`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <span className="w-7 h-7 rounded-lg bg-white/10 border border-[#C49A45]/50 text-[#F5B942] flex items-center justify-center shrink-0">
                        {isCollapsed ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronUp className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="p-2.5 sm:p-3 space-y-2.5 kdf-view-slide-up">
                        <FolderHtmlWidgetFrame
                          folder={folder}
                          isSingleFocus={false}
                          registerIframeRef={registerIframeRef}
                          iframeHeight={iframeHeights[folder.id] || 420}
                          fallbackTracks={tracksByFolder.get(folder.id) || []}
                          lang={lang}
                        />
                        <CommentsBox
                          targetId={makeCommentTargetId('audio_folder', folder.id)}
                          targetType="audio_folder"
                          targetTitle={folderTitle}
                          isDark={isDark}
                          lang={lang}
                          onNotify={onNotify}
                        />
                      </div>
                    )}
                  </div>
                </ScrollRevealItem>
              );
            })}
          </div>
        )}
      </div>

      {commentTarget && (
        <CommentsModal
          isOpen={Boolean(commentTarget)}
          onClose={() => setCommentTarget(null)}
          targetId={commentTarget.targetId}
          targetType="audio_item"
          targetTitle={commentTarget.targetTitle}
          isDark={isDark}
          lang={lang}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
