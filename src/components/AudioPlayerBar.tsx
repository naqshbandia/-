import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Download, X, Loader2, Share2, CheckCircle2 } from 'lucide-react';
import { BayanItem } from '../data/bayanatData';
import { downloadSingleBayan, subscribeToDownloads } from '../utils/downloadHelper';
import { shareBayanOnWhatsApp } from '../utils/archiveService';
import { resolvePlayableAudioUrl } from '../utils/offlineManager';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getDir,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  currentBayan: BayanItem | null;
  onClose: () => void;
  onNotify?: (message: string) => void;
  isDark: boolean;
  lang?: AppLanguage;
}

export const AudioPlayerBar: React.FC<Props> = ({
  currentBayan,
  onClose,
  onNotify,
  isDark,
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isPlayingOffline, setIsPlayingOffline] = useState(false);
  const [activeDownloadIds, setActiveDownloadIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const unsub = subscribeToDownloads((ids) => setActiveDownloadIds(ids));
    return unsub;
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (currentBayan && audioRef.current) {
      resolvePlayableAudioUrl(currentBayan.audioUrl).then(({ src, isOfflineCached }) => {
        if (cancelled || !audioRef.current) return;
        setIsPlayingOffline(isOfflineCached);
        audioRef.current.src = src;
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      });
    } else {
      setIsPlayingOffline(false);
    }
    return () => {
      cancelled = true;
    };
  }, [currentBayan]);

  if (!currentBayan) return null;

  const displayTitle = pickLocalizedText(lang, currentBayan.urduTitle, currentBayan.title);
  const displayCollection = pickLocalizedText(lang, currentBayan.collectionUrdu, currentBayan.collectionTitle);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length;
    const nextSpeed = speeds[nextIdx];
    setPlaybackRate(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const handleDownload = () => {
    downloadSingleBayan(
      currentBayan,
      (msg) => {
        if (onNotify) onNotify(msg);
      },
      undefined,
      lang
    );
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className={`fixed bottom-[58px] sm:bottom-[64px] left-0 right-0 z-40 border-t-2 border-[#F5B942] shadow-2xl p-2 sm:p-3 transition-colors ${
        isDark
          ? 'bg-gradient-to-t from-[#03150c] to-[#0c2317] text-[#f0faf4]'
          : 'bg-gradient-to-t from-[#e2f2e9] to-[#f0faf4] text-[#064326]'
      }`}
      dir={dir}
    >
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div className="max-w-4xl mx-auto flex flex-col gap-1.5">
        {/* Title and Controls Row */}
        <div className="flex items-center justify-between gap-2">
          {/* Audio Info */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] flex items-center justify-center shadow-md shrink-0 active:scale-95 transition-all cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-[#09150f]" /> : <Play className="w-4 h-4 fill-[#09150f] ml-0.5" />}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm sm:text-base font-bold font-lalezar truncate leading-tight">
                  {displayTitle}
                </h4>
                {isPlayingOffline && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[9px] font-bold shrink-0">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>{ex.offlineActiveBadge}</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] font-lalezar text-[#C49A45] dark:text-[#F5B942] truncate">
                {displayCollection}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
            <button
              onClick={toggleSpeed}
              className="px-2 py-0.5 rounded bg-[#C49A45]/20 text-[#C49A45] dark:text-[#F5B942] text-[10px] font-dm font-bold border border-[#C49A45]/50 cursor-pointer"
              title={ex.audioSpeedTooltip}
            >
              {playbackRate}x
            </button>

            <button
              onClick={toggleMute}
              className="p-1.5 rounded text-[#C49A45] hover:text-[#F5B942] cursor-pointer"
              title={isMuted ? ex.audioUnmuteTooltip : ex.audioMuteTooltip}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Direct Memory Download Button - NO OTHER PAGE OPENED */}
            <button
              onClick={handleDownload}
              disabled={activeDownloadIds.has(currentBayan.id)}
              className={`px-2.5 py-1 text-white font-lalezar text-xs rounded-md shadow flex items-center gap-1 transition-all active:scale-95 cursor-pointer border border-[#C49A45]/60 ${
                activeDownloadIds.has(currentBayan.id)
                  ? 'bg-[#C49A45] text-[#09150f] cursor-wait opacity-90'
                  : 'bg-[#064326] hover:bg-[#095c34]'
              }`}
              title={t.downloadLabel}
            >
              {activeDownloadIds.has(currentBayan.id) ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.loadingLabel}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.downloadLabel}</span>
                </>
              )}
            </button>

            {/* WhatsApp Share Button */}
            <button
              onClick={() => shareBayanOnWhatsApp(currentBayan)}
              className="px-2.5 py-1 bg-[#25D366] hover:bg-[#1faa4e] text-white font-lalezar text-xs rounded-md shadow flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
              title={t.shareLabel}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{t.shareLabel}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded text-red-500 hover:text-red-400 cursor-pointer"
              title={t.closeBtn}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Seek Bar and Timers */}
        <div className="flex items-center gap-2 text-[10px] opacity-75 font-dm" dir="ltr">
          <span>{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1.5 bg-[#C49A45]/35 rounded-lg appearance-none cursor-pointer accent-[#F5B942]"
          />
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};
