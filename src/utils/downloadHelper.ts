import { BayanItem } from '../data/bayanatData';
import type { BookItem, NewsPosterItem } from './archiveService';
import { getAndroidBridge } from './nativeAutoSilent';
import { getCachedOfflineBlob, saveBlobToOfflineCache } from './offlineManager';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';

export interface DownloadPopupEventDetail {
  status: 'success' | 'error';
  title: string;
  fileName?: string;
  category?: 'bayan' | 'book' | 'poster' | 'timetable' | 'file';
  message?: string;
}

export function emitDownloadPopup(detail: DownloadPopupEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('kdf-download-popup', { detail }));
}

const activeDownloads = new Set<string>();
const listeners = new Set<(activeIds: Set<string>) => void>();

export function subscribeToDownloads(callback: (activeIds: Set<string>) => void) {
  listeners.add(callback);
  callback(new Set(activeDownloads));
  return () => {
    listeners.delete(callback);
  };
}

function notifyListeners() {
  const current = new Set(activeDownloads);
  listeners.forEach((cb) => cb(current));
}

export function isBayanDownloading(bayanId: string): boolean {
  return activeDownloads.has(bayanId);
}

function sanitizeFilename(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
}

function uint8ToBase64Chunked(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function fetchBlobWithProgress(
  url: string,
  acceptHeader: string,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const response = await fetch(url, {
    method: 'GET',
    mode: 'cors',
    redirect: 'follow',
    headers: { Accept: acceptHeader },
  });

  if (!response.ok) {
    throw new Error(`HTTP error ${response.status}`);
  }

  const totalStr = response.headers.get('content-length');
  const totalBytes = totalStr ? Number(totalStr) : 0;

  if (response.body && totalBytes > 0 && onProgress) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onProgress(Math.min(99, Math.round((loaded / totalBytes) * 100)));
      }
    }
    const parts: BlobPart[] = chunks.map((c) => {
      const copy = new Uint8Array(c.byteLength);
      copy.set(c);
      return copy.buffer;
    });
    onProgress(100);
    return new Blob(parts, { type: mimeType });
  }

  const rawBlob = await response.blob();
  onProgress?.(100);
  return new Blob([rawBlob], { type: mimeType || rawBlob.type });
}

async function saveBlobToDeviceStorage(
  blob: Blob,
  filename: string,
  mimeType: string
): Promise<boolean> {
  const bridge = getAndroidBridge();
  // Native Android bridge handles files up to 12 MB cleanly over Binder/WebView
  if (
    bridge &&
    typeof bridge.saveBase64FileToDownloads === 'function' &&
    blob.size <= 12 * 1024 * 1024
  ) {
    try {
      const ab = await blob.arrayBuffer();
      const base64 = uint8ToBase64Chunked(new Uint8Array(ab));
      const saved = bridge.saveBase64FileToDownloads(base64, filename, mimeType);
      if (saved) return true;
    } catch {}
  }

  // On iOS Safari, navigator.share({ files }) lets the user Save to Files / Downloads reliably
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  const isIOS = /iphone|ipad|ipod/.test(ua);
  if (isIOS && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return true;
      }
    } catch {}
  }

  // Web / Desktop / Chrome Android standard Blob URL download with 60s safe revoke window
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.style.display = 'none';
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    try {
      document.body.removeChild(link);
    } catch {}
    URL.revokeObjectURL(blobUrl);
  }, 60000);

  return true;
}

function triggerDirectAnchorFallback(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try {
      document.body.removeChild(a);
    } catch {}
  }, 3000);
}

export async function downloadSingleBayan(
  bayan: BayanItem,
  onNotify?: (message: string) => void,
  onProgress?: (percent: number) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const rawTitle = pickLocalizedText(lang, bayan.urduTitle, bayan.title) || 'bayan';
  let filename = sanitizeFilename(bayan.filename || rawTitle);
  if (!filename.toLowerCase().endsWith('.mp3')) {
    filename += '.mp3';
  }

  if (activeDownloads.has(bayan.id)) {
    onNotify?.(`${ex.dlAlreadyRunning} ${rawTitle}`);
    return false;
  }

  activeDownloads.add(bayan.id);
  notifyListeners();
  onNotify?.(`${ex.dlStarted} ${rawTitle}...`);

  try {
    // 1. Check offline cache first (instant offline device-memory save)
    const cachedBlob = await getCachedOfflineBlob(bayan.audioUrl);
    if (cachedBlob && cachedBlob.size > 0) {
      const mp3Blob = new Blob([cachedBlob], { type: 'audio/mpeg' });
      await saveBlobToDeviceStorage(mp3Blob, filename, 'audio/mpeg');
      onProgress?.(100);
      onNotify?.(`${ex.dlCompletedMemory} ${rawTitle}`);
      emitDownloadPopup({
        status: 'success',
        title: rawTitle,
        fileName: filename,
        category: 'bayan',
        message: ex.dlPopupSavedNote,
      });
      return true;
    }

    // 2. Native Android APK DownloadManager for large remote MP3 streams
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.downloadRemoteFileToDownloads === 'function') {
      const queued = bridge.downloadRemoteFileToDownloads(
        bayan.audioUrl,
        filename,
        'audio/mpeg',
        rawTitle
      );
      if (queued) {
        onNotify?.(`${ex.dlAndroidStartedMsg} ${rawTitle}`);
        emitDownloadPopup({
          status: 'success',
          title: rawTitle,
          fileName: filename,
          category: 'bayan',
          message: `${ex.dlAndroidStartedMsg} ${filename}`,
        });
        return true;
      }
    }

    // 3. Direct fetch with live progress + cache persistence + 60s safe Blob download
    const mp3Blob = await fetchBlobWithProgress(
      bayan.audioUrl,
      'audio/mpeg,audio/*,*/*',
      'audio/mpeg',
      onProgress
    );
    saveBlobToOfflineCache(bayan.audioUrl, mp3Blob, 'audio/mpeg').catch(() => {});
    await saveBlobToDeviceStorage(mp3Blob, filename, 'audio/mpeg');

    onNotify?.(`${ex.dlCompletedMemory} ${rawTitle}`);
    emitDownloadPopup({
      status: 'success',
      title: rawTitle,
      fileName: filename,
      category: 'bayan',
      message: ex.dlPopupSavedNote,
    });
    return true;
  } catch (err) {
    console.warn('Direct MP3 blob fetch failed, triggering browser download fallback:', err);
    try {
      triggerDirectAnchorFallback(bayan.audioUrl, filename);
      onNotify?.(`${ex.dlBrowserStarted} ${rawTitle}`);
      emitDownloadPopup({
        status: 'success',
        title: rawTitle,
        fileName: filename,
        category: 'bayan',
        message: ex.dlBrowserStartedMsg,
      });
      return true;
    } catch {
      onNotify?.(ex.dlFailed);
      emitDownloadPopup({
        status: 'error',
        title: rawTitle,
        fileName: filename,
        category: 'bayan',
        message: ex.dlPopupFallbackErrorNote,
      });
      return false;
    }
  } finally {
    activeDownloads.delete(bayan.id);
    notifyListeners();
  }
}

export async function downloadFolderBayanat(
  folderTitle: string,
  bayans: BayanItem[],
  onProgress?: (current: number, total: number, filename: string) => void,
  onComplete?: () => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
) {
  if (!bayans || bayans.length === 0) return;

  for (let i = 0; i < bayans.length; i++) {
    const bayan = bayans[i];
    const cleanTitle = pickLocalizedText(lang, bayan.urduTitle, bayan.title);
    onProgress?.(i + 1, bayans.length, cleanTitle);

    await downloadSingleBayan(bayan, undefined, undefined, lang);
    await new Promise((resolve) => setTimeout(resolve, 1400));
  }

  onComplete?.();
}

export async function downloadSingleBook(
  book: BookItem,
  onNotify?: (message: string) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const rawTitle = pickLocalizedText(lang, book.urduTitle, book.title) || 'book';
  let filename = sanitizeFilename(book.filename || rawTitle);
  if (!filename.toLowerCase().endsWith('.pdf')) {
    filename += '.pdf';
  }

  if (activeDownloads.has(book.id)) {
    onNotify?.(`${ex.dlAlreadyRunning} ${rawTitle}`);
    return false;
  }

  activeDownloads.add(book.id);
  notifyListeners();
  onNotify?.(`${ex.dlStarted} ${rawTitle}...`);

  try {
    const cachedBlob = await getCachedOfflineBlob(book.pdfUrl);
    if (cachedBlob && cachedBlob.size > 0) {
      const pdfBlob = new Blob([cachedBlob], { type: 'application/pdf' });
      await saveBlobToDeviceStorage(pdfBlob, filename, 'application/pdf');
      onNotify?.(`${ex.dlCompletedMemory} ${rawTitle}`);
      emitDownloadPopup({
        status: 'success',
        title: rawTitle,
        fileName: filename,
        category: 'book',
        message: ex.dlPopupSavedNote,
      });
      return true;
    }

    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.downloadRemoteFileToDownloads === 'function') {
      const queued = bridge.downloadRemoteFileToDownloads(
        book.pdfUrl,
        filename,
        'application/pdf',
        rawTitle
      );
      if (queued) {
        onNotify?.(`${ex.dlAndroidStartedMsg} ${rawTitle}`);
        emitDownloadPopup({
          status: 'success',
          title: rawTitle,
          fileName: filename,
          category: 'book',
          message: `${ex.dlAndroidStartedMsg} ${filename}`,
        });
        return true;
      }
    }

    const pdfBlob = await fetchBlobWithProgress(
      book.pdfUrl,
      'application/pdf,*/*',
      'application/pdf'
    );
    saveBlobToOfflineCache(book.pdfUrl, pdfBlob, 'application/pdf').catch(() => {});
    await saveBlobToDeviceStorage(pdfBlob, filename, 'application/pdf');

    onNotify?.(`${ex.dlCompletedMemory} ${rawTitle}`);
    emitDownloadPopup({
      status: 'success',
      title: rawTitle,
      fileName: filename,
      category: 'book',
      message: ex.dlPopupSavedNote,
    });
    return true;
  } catch (err) {
    console.warn('Direct PDF blob fetch failed, triggering anchor fallback:', err);
    try {
      triggerDirectAnchorFallback(book.pdfUrl, filename);
      onNotify?.(`${ex.dlBrowserStarted} ${rawTitle}`);
      emitDownloadPopup({
        status: 'success',
        title: rawTitle,
        fileName: filename,
        category: 'book',
        message: ex.dlBrowserStartedMsg,
      });
      return true;
    } catch {
      onNotify?.(ex.dlFailed);
      emitDownloadPopup({
        status: 'error',
        title: rawTitle,
        fileName: filename,
        category: 'book',
        message: ex.dlPopupFallbackErrorNote,
      });
      return false;
    }
  } finally {
    activeDownloads.delete(book.id);
    notifyListeners();
  }
}

export async function downloadSinglePoster(
  poster: NewsPosterItem,
  onNotify?: (message: string) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const rawTitle = (poster.title || 'ishtehar').trim();
  const filename = sanitizeFilename(poster.filename || `${rawTitle}.png`);
  const lowerName = filename.toLowerCase();
  const mimeType =
    lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')
      ? 'image/jpeg'
      : lowerName.endsWith('.webp')
      ? 'image/webp'
      : 'image/png';

  if (activeDownloads.has(poster.id)) {
    onNotify?.(`${ex.dlAlreadyRunning} ${rawTitle}`);
    return false;
  }

  activeDownloads.add(poster.id);
  notifyListeners();
  onNotify?.(`${ex.dlStarted} ${rawTitle}...`);

  try {
    const cachedBlob = await getCachedOfflineBlob(poster.imageUrl);
    if (cachedBlob && cachedBlob.size > 0) {
      await saveBlobToDeviceStorage(cachedBlob, filename, mimeType);
      onNotify?.(`${ex.dlCompletedMemory} ${rawTitle}`);
      emitDownloadPopup({
        status: 'success',
        title: rawTitle,
        fileName: filename,
        category: 'poster',
        message: ex.dlPopupSavedNote,
      });
      return true;
    }

    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.downloadRemoteFileToDownloads === 'function') {
      const queued = bridge.downloadRemoteFileToDownloads(
        poster.imageUrl,
        filename,
        mimeType,
        rawTitle
      );
      if (queued) {
        onNotify?.(`${ex.dlAndroidStartedMsg} ${rawTitle}`);
        emitDownloadPopup({
          status: 'success',
          title: rawTitle,
          fileName: filename,
          category: 'poster',
          message: `${ex.dlAndroidStartedMsg} ${filename}`,
        });
        return true;
      }
    }

    const imgBlob = await fetchBlobWithProgress(poster.imageUrl, 'image/*,*/*', mimeType);
    saveBlobToOfflineCache(poster.imageUrl, imgBlob, mimeType).catch(() => {});
    await saveBlobToDeviceStorage(imgBlob, filename, mimeType);

    onNotify?.(`${ex.dlCompletedMemory} ${rawTitle}`);
    emitDownloadPopup({
      status: 'success',
      title: rawTitle,
      fileName: filename,
      category: 'poster',
      message: ex.dlPopupSavedNote,
    });
    return true;
  } catch {
    try {
      triggerDirectAnchorFallback(poster.imageUrl, filename);
      onNotify?.(`${ex.dlBrowserStarted} ${rawTitle}`);
      emitDownloadPopup({
        status: 'success',
        title: rawTitle,
        fileName: filename,
        category: 'poster',
        message: ex.dlBrowserStartedMsg,
      });
      return true;
    } catch {
      onNotify?.(ex.dlFailed);
      emitDownloadPopup({
        status: 'error',
        title: rawTitle,
        fileName: filename,
        category: 'poster',
        message: ex.dlPopupFallbackErrorNote,
      });
      return false;
    }
  } finally {
    activeDownloads.delete(poster.id);
    notifyListeners();
  }
}
