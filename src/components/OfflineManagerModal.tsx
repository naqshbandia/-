import React, { useRef, useState } from 'react';
import {
  WifiOff,
  Wifi,
  DownloadCloud,
  FolderDown,
  Trash2,
  X,
  PauseCircle,
  CheckCircle2,
  HardDrive,
  Music,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { BayanItem } from '../data/bayanatData';
import type { ArchiveFolderSummary, BookItem, NewsPosterItem } from '../utils/archiveService';
import {
  useOfflineStatus,
  downloadOfflineBundle,
  clearOfflineMediaCache,
  formatBytesCompact,
  OfflineDownloadProgress,
} from '../utils/offlineManager';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getDir,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  lang?: AppLanguage;
  bayanat: BayanItem[];
  books: BookItem[];
  posters: NewsPosterItem[];
  folders: ArchiveFolderSummary[];
  tickerMessage?: string;
  onNotify?: (msg: string) => void;
}

export const OfflineManagerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isDark,
  lang = DEFAULT_LANGUAGE,
  bayanat,
  books,
  posters,
  folders,
  tickerMessage,
  onNotify,
}) => {
  const dir = getDir(lang);
  const ex = getAppExtraStrings(lang);
  const {
    isOnline,
    manualOfflineMode,
    cachedUrls,
    stats,
    setManualOfflineMode,
    refreshOfflineStats,
  } = useOfflineStatus();

  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState<OfflineDownloadProgress | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (!isOpen) return null;

  const startBundleDownload = async (
    mode: 'essential' | 'all' | 'folder',
    folderId?: string
  ) => {
    if (isDownloading) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setIsDownloading(true);
    setActiveFolderId(folderId || mode);

    const res = await downloadOfflineBundle({
      mode,
      folderId,
      bayanat,
      books,
      posters,
      tickerMessage,
      signal: ctrl.signal,
      onProgress: (p) => setProgress(p),
    });

    setIsDownloading(false);
    setActiveFolderId(null);
    abortRef.current = null;
    await refreshOfflineStats();

    if (res.aborted) {
      onNotify?.(ex.offlinePausedToast);
    } else {
      onNotify?.(ex.offlineDoneToast);
    }
  };

  const handlePause = () => {
    abortRef.current?.abort();
  };

  const handleClear = async () => {
    if (isDownloading) return;
    await clearOfflineMediaCache();
    setProgress(null);
    onNotify?.(ex.offlineClearedToast);
  };

  const progressPct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs"
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl border-2 border-[#F5B942] shadow-2xl overflow-hidden ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-[#064326] via-[#03150c] to-[#09150f] text-white px-4 py-3.5 border-b border-[#F5B942]/45 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#F5B942]/20 border border-[#F5B942]/60 flex items-center justify-center shrink-0">
              {manualOfflineMode || !isOnline ? (
                <WifiOff className="w-5 h-5 text-[#F5B942]" />
              ) : (
                <DownloadCloud className="w-5 h-5 text-[#F5B942]" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-lalezar font-bold text-base sm:text-lg text-[#F5B942] truncate">
                {ex.offlineModalTitle}
              </h3>
              <p className="text-[11px] text-[#f0faf4]/85 leading-snug">
                {ex.offlineModalSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f0faf4] cursor-pointer shrink-0"
            aria-label={ex.dlPopupClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Manual Offline Mode Switch Card */}
          <div
            className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
              manualOfflineMode || !isOnline
                ? 'bg-[#F5B942]/15 border-[#F5B942]'
                : isDark
                ? 'bg-[#0c2317] border-[#C49A45]/35'
                : 'bg-white border-[#C49A45]/35'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {manualOfflineMode || !isOnline ? (
                <WifiOff className="w-5 h-5 text-[#F5B942] shrink-0" />
              ) : (
                <Wifi className="w-5 h-5 text-emerald-500 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-lalezar font-bold text-sm">{ex.offlineToggleLabel}</p>
                <p className="text-[11px] opacity-80 leading-snug">{ex.offlineToggleHint}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setManualOfflineMode(!manualOfflineMode)}
              className={`px-3.5 py-2 rounded-xl font-lalezar text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                manualOfflineMode
                  ? 'bg-[#F5B942] text-[#09150f] border-[#F5B942] shadow-md'
                  : 'bg-[#064326] text-white border-[#C49A45]/60 hover:bg-[#095c34]'
              }`}
            >
              {manualOfflineMode ? `${ex.offlineActiveBadge} ✓` : ex.onlineBadge}
            </button>
          </div>

          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div
              className={`rounded-xl p-3 border text-center ${
                isDark ? 'bg-[#0c2317] border-[#C49A45]/30' : 'bg-white border-[#C49A45]/30'
              }`}
            >
              <Music className="w-4 h-4 text-[#F5B942] mx-auto mb-1" />
              <div className="text-base font-extrabold font-dm text-[#F5B942]">
                {stats.audioCount} / {bayanat.length}
              </div>
              <div className="text-[10px] opacity-75">{ex.offlineStatsAudio}</div>
            </div>

            <div
              className={`rounded-xl p-3 border text-center ${
                isDark ? 'bg-[#0c2317] border-[#C49A45]/30' : 'bg-white border-[#C49A45]/30'
              }`}
            >
              <BookOpen className="w-4 h-4 text-[#F5B942] mx-auto mb-1" />
              <div className="text-base font-extrabold font-dm text-[#F5B942]">
                {stats.docImageCount}
              </div>
              <div className="text-[10px] opacity-75">{ex.offlineStatsDocs}</div>
            </div>

            <div
              className={`rounded-xl p-3 border text-center ${
                isDark ? 'bg-[#0c2317] border-[#C49A45]/30' : 'bg-white border-[#C49A45]/30'
              }`}
            >
              <HardDrive className="w-4 h-4 text-[#F5B942] mx-auto mb-1" />
              <div className="text-base font-extrabold font-dm text-[#F5B942]" dir="ltr">
                {formatBytesCompact(stats.estimatedBytes)}
              </div>
              <div className="text-[10px] opacity-75">{ex.offlineStatsSize}</div>
            </div>
          </div>

          {/* Helpful Duration Notice */}
          <div className="rounded-xl p-3 bg-[#F5B942]/10 border border-[#C49A45]/40 flex items-start gap-2 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 text-[#F5B942] shrink-0 mt-0.5" />
            <span>{ex.offlineNoticeMinutes}</span>
          </div>

          {/* Live Progress Bar */}
          {progress && (
            <div
              className={`rounded-xl p-3.5 border space-y-2 ${
                isDark ? 'bg-[#03150c] border-[#F5B942]/50' : 'bg-white border-[#F5B942]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate flex-1">
                  {progress.phase === 'done' ? ex.offlineDoneToast : progress.currentTitle}
                </span>
                <span className="font-dm text-[#F5B942] shrink-0 mx-2" dir="ltr">
                  {progress.current} / {progress.total} ({progressPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/25 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#F5B942] to-[#F4A944] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              {progress.bytesSaved > 0 && (
                <p className="text-[11px] opacity-75 font-dm" dir="ltr">
                  +{formatBytesCompact(progress.bytesSaved)} saved
                </p>
              )}
            </div>
          )}

          {/* Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => startBundleDownload('essential')}
              className="py-3 px-4 rounded-xl bg-[#064326] hover:bg-[#095c34] disabled:opacity-60 text-white border border-[#C49A45]/70 font-lalezar text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <DownloadCloud className="w-4 h-4 text-[#F5B942] shrink-0" />
              <span>{ex.offlineCacheEssentialBtn}</span>
            </button>

            {isDownloading ? (
              <button
                type="button"
                onClick={handlePause}
                className="py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-lalezar text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <PauseCircle className="w-4 h-4 shrink-0" />
                <span>{ex.offlinePauseBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startBundleDownload('all')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#F4A944] hover:brightness-105 text-[#09150f] font-lalezar text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
              >
                <DownloadCloud className="w-4 h-4 shrink-0" />
                <span>{ex.offlineCacheAllBtn}</span>
              </button>
            )}
          </div>

          {/* Folder-by-folder Cache List */}
          <div className="space-y-2">
            <h4 className="font-lalezar font-bold text-sm text-[#C49A45] dark:text-[#F5B942]">
              {ex.offlineFolderListTitle}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {folders.map((folder) => {
                const tracks = bayanat.filter((b) => b.collectionId === folder.id);
                const cachedCount = tracks.filter((b) => cachedUrls.has(b.audioUrl)).length;
                const allCached = tracks.length > 0 && cachedCount >= tracks.length;
                const folderName = pickLocalizedText(lang, folder.urdu, folder.title);
                const isThisRunning = isDownloading && activeFolderId === folder.id;

                return (
                  <div
                    key={folder.id}
                    className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                      isDark ? 'bg-[#0c2317] border-[#C49A45]/30' : 'bg-white border-[#C49A45]/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-lalezar font-bold text-xs truncate">{folderName}</p>
                      <p className="text-[10px] opacity-75 font-dm">
                        {cachedCount} / {tracks.length} {ex.dashboardFolderTracksCount}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isDownloading || tracks.length === 0 || allCached}
                      onClick={() => startBundleDownload('folder', folder.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-lalezar font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-all ${
                        allCached
                          ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 cursor-default'
                          : isThisRunning
                          ? 'bg-[#F5B942] text-[#09150f]'
                          : 'bg-[#064326] hover:bg-[#095c34] text-white border border-[#C49A45]/50 disabled:opacity-50'
                      }`}
                    >
                      {allCached ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{ex.offlineAlreadyCached}</span>
                        </>
                      ) : (
                        <>
                          <FolderDown className="w-3.5 h-3.5 text-[#F5B942]" />
                          <span>{isThisRunning ? `${progressPct}%` : ex.offlineFolderCacheBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-4 py-3 border-t flex items-center justify-between gap-2 shrink-0 ${
            isDark ? 'bg-[#03150c] border-[#C49A45]/35' : 'bg-[#e2f2e9] border-[#C49A45]/35'
          }`}
        >
          <button
            type="button"
            disabled={isDownloading || stats.totalFiles === 0}
            onClick={handleClear}
            className="px-3 py-1.5 rounded-xl bg-red-600/15 hover:bg-red-600/25 disabled:opacity-40 text-red-500 border border-red-500/40 font-lalezar text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{ex.offlineClearBtn}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#F5B942] text-[#09150f] font-lalezar text-xs font-extrabold cursor-pointer"
          >
            {ex.dlPopupClose}
          </button>
        </div>
      </div>
    </div>
  );
};
