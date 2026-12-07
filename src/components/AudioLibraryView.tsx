import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, FolderOpen, Layers } from 'lucide-react';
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
      itemsPerPage: isSingleFocus ? 10 : 6,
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
          className="w-full rounded-[16px] border-2 border-[#C49A45] bg-[#f0faf4] dark:bg-[#0c2317] overflow-hidden shadow-md"
          style={{ minHeight: '220px' }}
        >
          <div className="bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-[#F5B942] px-4 py-2.5 border-b-[3px] border-[#F5B942] text-center text-sm font-bold">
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
  const [selectedFolderId, setSelectedFolderId] = useState<string>(initialFolderId);
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  const iframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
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
  }, [onPauseFloatingAudio]);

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

  const displayedFolders = useMemo(() => {
    if (selectedFolderId === 'all') return folderGroups;
    return folderGroups.filter((f) => f.id === selectedFolderId);
  }, [folderGroups, selectedFolderId]);

  const toggleCollapse = (folderId: string) => {
    setCollapsedFolders((prev) => ({
      ...prev,
      [folderId]: !prev[folderId],
    }));
  };

  return (
    <div
      className="kdf-app-canvas flex-1 w-full h-full flex flex-col overflow-y-auto select-none transition-colors duration-200 font-modern"
      dir={dir}
    >
      <div className="w-full max-w-md sm:max-w-xl mx-auto px-3 sm:px-4 py-3 space-y-4 pb-24">
        {/* Royal Charcoal & Gold Audio Library Banner */}
        <section className="relative rounded-2xl p-[2px] bg-gradient-to-r from-[#C49A45] via-[#F5B942] to-[#C49A45] shadow-md">
          <div className="rounded-[14px] bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {onGoHome && (
                <button
                  type="button"
                  onClick={onGoHome}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F5B942]/20 border border-[#C49A45]/75 text-[#F5B942] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  title={t.drawerItemHome}
                >
                  <ArrowRight className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
              )}

              <div className="shrink-0">
                <PcFolderIcon variant="primary" className="w-10 h-10" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-base font-extrabold text-[#F5B942] truncate">
                    {t.audioLibraryTitle}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-black/35 border border-[#C49A45]/80 text-[#f0faf4] text-[10px] font-bold tabular-nums font-dm">
                    {folderGroups.length} {ex.searchFilterFolders} · {bayanatList.length}
                  </span>
                </div>
                <p className="text-[10.5px] text-[#f0faf4]/80 truncate">
                  {ex.dashboardAllFoldersSub}
                </p>
              </div>
            </div>

            {selectedFolderId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedFolderId('all')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] text-[11px] font-extrabold shadow-xs cursor-pointer transition-all active:scale-95 shrink-0"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{ex.searchFilterFolders} ({folderGroups.length})</span>
              </button>
            )}
          </div>
        </section>

        {displayedFolders.map((folder, idx) => {
          const isCollapsed = Boolean(collapsedFolders[folder.id]);
          const isSingle = displayedFolders.length === 1;
          const folderTitle = pickLocalizedText(lang, folder.urdu, folder.title);

          return (
            <ScrollRevealItem key={folder.id} index={idx}>
              <div
                className={`rounded-2xl border-2 overflow-hidden transition-all duration-300 ${
                  isDark
                    ? 'bg-[#0c2317] border-[#C49A45]/60 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.65)]'
                    : 'bg-[#f0faf4] border-[#C49A45]/75 shadow-[0_10px_24px_-12px_rgba(69,48,34,0.22)]'
                }`}
              >
                {/* Premium Folder Toggle Strip */}
                <button
                  type="button"
                  onClick={() => toggleCollapse(folder.id)}
                  className="w-full px-3 py-2 bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white border-b border-[#F5B942]/50 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:brightness-110"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PcFolderIcon variant="archive" className="w-8 h-8 shrink-0" />
                    <div className="min-w-0 text-start">
                      <div className="text-xs sm:text-sm font-extrabold text-[#F5B942] truncate">
                        {folderTitle}
                      </div>
                      <div className="text-[10px] text-[#f0faf4]/75 font-dm tabular-nums flex items-center gap-1.5">
                        <FolderOpen className="w-3 h-3 text-[#F4A944] shrink-0" />
                        <span>
                          {folder.count > 0
                            ? `${folder.count} ${ex.dashboardFolderTracksCount}`
                            : ex.searchFilterBayanat}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-lg bg-white/10 border border-[#C49A45]/60 text-[#F5B942] flex items-center justify-center shrink-0">
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="p-2 sm:p-2.5 space-y-2.5 kdf-view-slide-up">
                    <FolderHtmlWidgetFrame
                      folder={folder}
                      isSingleFocus={isSingle}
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
