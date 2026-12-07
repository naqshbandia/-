import { useState, useEffect, useCallback } from 'react';
import { BayanItem } from '../data/bayanatData';
import type { BookItem, NewsPosterItem } from './archiveService';

export const OFFLINE_MEDIA_CACHE_NAME = 'kdf-offline-media-v1';
export const MANUAL_OFFLINE_MODE_KEY = 'kdf_manual_offline_mode_v1';
export const OFFLINE_SNAPSHOT_KEY = 'kdf_offline_data_snapshot_v1';
const OFFLINE_EVENT_NAME = 'kdf-offline-state-changed';

export interface OfflineCacheStats {
  totalFiles: number;
  audioCount: number;
  docImageCount: number;
  estimatedBytes: number;
}

export interface OfflineDownloadProgress {
  phase: 'metadata' | 'media' | 'done';
  current: number;
  total: number;
  currentTitle: string;
  bytesSaved: number;
  failedCount: number;
  skippedCount: number;
}

export interface OfflineDownloadResult {
  completed: number;
  skipped: number;
  failed: number;
  bytesSaved: number;
  aborted: boolean;
}

export interface OfflineMetadataSnapshot {
  savedAt: number;
  bayanatCount: number;
  booksCount: number;
  postersCount: number;
  tickerMessage?: string;
}

const objectUrlByMediaUrl = new Map<string, string>();

export function getManualOfflineMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MANUAL_OFFLINE_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setManualOfflineMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MANUAL_OFFLINE_MODE_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent(OFFLINE_EVENT_NAME));
  } catch {}
}

export function notifyOfflineStateChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OFFLINE_EVENT_NAME));
}

export function isCacheStorageAvailable(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

function normalizeCacheUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl, window.location.origin).href;
  } catch {
    return rawUrl;
  }
}

export async function saveBlobToOfflineCache(
  url: string,
  blob: Blob,
  mimeType?: string
): Promise<boolean> {
  if (!isCacheStorageAvailable() || !url) return false;
  try {
    const cache = await window.caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const resolvedUrl = normalizeCacheUrl(url);
    const headers = new Headers();
    headers.set('Content-Type', mimeType || blob.type || 'application/octet-stream');
    headers.set('X-KDF-Cached-At', String(Date.now()));
    headers.set('X-KDF-Byte-Length', String(blob.size));
    const response = new Response(blob, {
      status: 200,
      statusText: 'OK',
      headers,
    });
    await cache.put(resolvedUrl, response);
    notifyOfflineStateChanged();
    return true;
  } catch {
    return false;
  }
}

export async function getCachedOfflineBlob(url: string): Promise<Blob | null> {
  if (!isCacheStorageAvailable() || !url) return null;
  try {
    const cache = await window.caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const resolvedUrl = normalizeCacheUrl(url);
    let match = await cache.match(resolvedUrl);
    if (!match) {
      match = await cache.match(url);
    }
    if (!match) return null;
    return await match.blob();
  } catch {
    return null;
  }
}

export async function isUrlCachedOffline(url: string): Promise<boolean> {
  if (!isCacheStorageAvailable() || !url) return false;
  try {
    const cache = await window.caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const resolvedUrl = normalizeCacheUrl(url);
    const match = (await cache.match(resolvedUrl)) || (await cache.match(url));
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function resolvePlayableAudioUrl(
  url: string
): Promise<{ src: string; isOfflineCached: boolean }> {
  if (!url) return { src: '', isOfflineCached: false };
  const existingObj = objectUrlByMediaUrl.get(url);
  if (existingObj) {
    return { src: existingObj, isOfflineCached: true };
  }
  const cachedBlob = await getCachedOfflineBlob(url);
  if (cachedBlob && cachedBlob.size > 0) {
    const objUrl = URL.createObjectURL(cachedBlob);
    objectUrlByMediaUrl.set(url, objUrl);
    return { src: objUrl, isOfflineCached: true };
  }
  return { src: url, isOfflineCached: false };
}

export async function listCachedOfflineUrls(): Promise<Set<string>> {
  const result = new Set<string>();
  if (!isCacheStorageAvailable()) return result;
  try {
    const cache = await window.caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const keys = await cache.keys();
    for (const req of keys) {
      result.add(req.url);
    }
  } catch {}
  return result;
}

export async function getOfflineCacheStats(): Promise<OfflineCacheStats> {
  const empty: OfflineCacheStats = {
    totalFiles: 0,
    audioCount: 0,
    docImageCount: 0,
    estimatedBytes: 0,
  };
  if (!isCacheStorageAvailable()) return empty;

  try {
    const cache = await window.caches.open(OFFLINE_MEDIA_CACHE_NAME);
    const keys = await cache.keys();
    let audioCount = 0;
    let docImageCount = 0;
    let estimatedBytes = 0;

    for (const req of keys) {
      const lower = req.url.toLowerCase();
      if (lower.endsWith('.mp3') || lower.includes('.mp3?')) {
        audioCount++;
      } else {
        docImageCount++;
      }
      try {
        const res = await cache.match(req);
        if (res) {
          const hdrLen = Number(res.headers.get('X-KDF-Byte-Length') || res.headers.get('content-length') || 0);
          if (hdrLen > 0) {
            estimatedBytes += hdrLen;
          } else {
            const b = await res.clone().blob();
            estimatedBytes += b.size;
          }
        }
      } catch {}
    }

    return {
      totalFiles: keys.length,
      audioCount,
      docImageCount,
      estimatedBytes,
    };
  } catch {
    return empty;
  }
}

export async function clearOfflineMediaCache(): Promise<void> {
  objectUrlByMediaUrl.forEach((objUrl) => {
    try {
      URL.revokeObjectURL(objUrl);
    } catch {}
  });
  objectUrlByMediaUrl.clear();

  if (isCacheStorageAvailable()) {
    try {
      await window.caches.delete(OFFLINE_MEDIA_CACHE_NAME);
    } catch {}
  }
  try {
    window.localStorage.removeItem(OFFLINE_SNAPSHOT_KEY);
  } catch {}
  notifyOfflineStateChanged();
}

export function saveOfflineMetadataSnapshot(snapshot: OfflineMetadataSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {}
}

export function loadOfflineMetadataSnapshot(): OfflineMetadataSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineMetadataSnapshot;
  } catch {
    return null;
  }
}

async function fetchAndCacheUrl(
  url: string,
  mimeHint: string,
  signal?: AbortSignal
): Promise<{ ok: boolean; skipped: boolean; bytes: number }> {
  if (!url || !isCacheStorageAvailable()) {
    return { ok: false, skipped: false, bytes: 0 };
  }
  const already = await isUrlCachedOffline(url);
  if (already) {
    return { ok: true, skipped: true, bytes: 0 };
  }

  const res = await fetch(url, {
    method: 'GET',
    mode: 'cors',
    redirect: 'follow',
    signal,
  });
  if (!res.ok) {
    return { ok: false, skipped: false, bytes: 0 };
  }
  const blob = await res.blob();
  if (blob.size <= 0) {
    return { ok: false, skipped: false, bytes: 0 };
  }
  const typedBlob = new Blob([blob], { type: blob.type || mimeHint });
  const saved = await saveBlobToOfflineCache(url, typedBlob, typedBlob.type);
  return { ok: saved, skipped: false, bytes: saved ? typedBlob.size : 0 };
}

export async function downloadOfflineBundle(options: {
  mode: 'essential' | 'all' | 'folder';
  folderId?: string;
  bayanat: BayanItem[];
  books: BookItem[];
  posters: NewsPosterItem[];
  tickerMessage?: string;
  signal?: AbortSignal;
  onProgress?: (prog: OfflineDownloadProgress) => void;
}): Promise<OfflineDownloadResult> {
  const { mode, folderId, bayanat, books, posters, tickerMessage, signal, onProgress } = options;

  saveOfflineMetadataSnapshot({
    savedAt: Date.now(),
    bayanatCount: bayanat.length,
    booksCount: books.length,
    postersCount: posters.length,
    tickerMessage,
  });

  const base = import.meta.env.BASE_URL || '/';
  const queue: Array<{ url: string; title: string; mime: string }> = [
    { url: `${base}kdf-logo-v4.webp?v=6`, title: 'App Logo', mime: 'image/webp' },
    { url: `${base}sheikh-glass-banner.webp`, title: 'Sheikh Banner', mime: 'image/webp' },
  ];

  // Posters & Books
  for (const poster of posters) {
    if (poster.imageUrl) {
      queue.push({
        url: poster.imageUrl,
        title: poster.title || 'Poster',
        mime: 'image/jpeg',
      });
    }
  }
  if (mode === 'essential' || mode === 'all') {
    for (const book of books) {
      if (book.coverUrl) {
        queue.push({
          url: book.coverUrl,
          title: book.urduTitle || book.title,
          mime: 'image/jpeg',
        });
      }
      if (book.pdfUrl) {
        queue.push({
          url: book.pdfUrl,
          title: book.urduTitle || book.title,
          mime: 'application/pdf',
        });
      }
    }
  }

  // Audio Bayanat
  const audioList =
    mode === 'folder' && folderId
      ? bayanat.filter((b) => b.collectionId === folderId)
      : mode === 'all'
      ? bayanat
      : [];

  for (const bayan of audioList) {
    if (bayan.audioUrl) {
      queue.push({
        url: bayan.audioUrl,
        title: bayan.urduTitle || bayan.title,
        mime: 'audio/mpeg',
      });
    }
  }

  let completed = 0;
  let skipped = 0;
  let failed = 0;
  let bytesSaved = 0;
  let aborted = false;

  const total = queue.length;
  onProgress?.({
    phase: 'metadata',
    current: 0,
    total,
    currentTitle: 'Metadata & Schedule',
    bytesSaved: 0,
    failedCount: 0,
    skippedCount: 0,
  });

  for (let i = 0; i < total; i++) {
    if (signal?.aborted) {
      aborted = true;
      break;
    }

    const item = queue[i];
    onProgress?.({
      phase: 'media',
      current: i + 1,
      total,
      currentTitle: item.title,
      bytesSaved,
      failedCount: failed,
      skippedCount: skipped,
    });

    try {
      const res = await fetchAndCacheUrl(item.url, item.mime, signal);
      if (res.skipped) {
        skipped++;
      } else if (res.ok) {
        completed++;
        bytesSaved += res.bytes;
      } else {
        failed++;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        aborted = true;
        break;
      }
      failed++;
    }
  }

  onProgress?.({
    phase: 'done',
    current: aborted ? completed + skipped : total,
    total,
    currentTitle: '',
    bytesSaved,
    failedCount: failed,
    skippedCount: skipped,
  });

  notifyOfflineStateChanged();
  return { completed, skipped, failed, bytesSaved, aborted };
}

export function formatBytesCompact(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export function useOfflineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [manualOfflineMode, setManualState] = useState<boolean>(() =>
    getManualOfflineMode()
  );
  const [cachedUrls, setCachedUrls] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<OfflineCacheStats>({
    totalFiles: 0,
    audioCount: 0,
    docImageCount: 0,
    estimatedBytes: 0,
  });

  const refreshOfflineStats = useCallback(async () => {
    const [urls, st] = await Promise.all([
      listCachedOfflineUrls(),
      getOfflineCacheStats(),
    ]);
    setCachedUrls(urls);
    setStats(st);
  }, []);

  useEffect(() => {
    refreshOfflineStats();
  }, [refreshOfflineStats]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onStateChanged = () => {
      setManualState(getManualOfflineMode());
      refreshOfflineStats();
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener(OFFLINE_EVENT_NAME, onStateChanged);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener(OFFLINE_EVENT_NAME, onStateChanged);
    };
  }, [refreshOfflineStats]);

  const toggleManualOfflineMode = useCallback(() => {
    const next = !getManualOfflineMode();
    setManualOfflineMode(next);
  }, []);

  const updateManualOfflineMode = useCallback((enabled: boolean) => {
    setManualOfflineMode(enabled);
  }, []);

  return {
    isOnline,
    manualOfflineMode,
    isOfflineActive: !isOnline || manualOfflineMode,
    cachedUrls,
    stats,
    toggleManualOfflineMode,
    setManualOfflineMode: updateManualOfflineMode,
    refreshOfflineStats,
  };
}
