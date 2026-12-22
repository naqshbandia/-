import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { db, auth, ADMIN_EMAILS, OperationType, handleFirestoreError, isFirestoreOfflineError } from '../firebase';
import { getOrCreateDeviceId } from './installStatsService';

export type CommentTargetType =
  | 'audio_folder'
  | 'audio_item'
  | 'book'
  | 'poster'
  | 'prayer_timings'
  | 'auto_silent'
  | 'general';

export interface PublicCommentItem {
  id: string;
  targetId: string;
  targetType: CommentTargetType;
  targetTitle: string;
  authorName: string;
  text: string;
  deviceId: string;
  isAdminReply: boolean;
  createdAtMs: number;
}

const AUTHOR_NAME_STORAGE_KEY = 'kdf_comment_author_name_v1';
const COMMENTS_COLLECTION = 'comments';
const MIN_QUERY_DATE = new Date(Date.UTC(2024, 0, 1));

const TARGET_PREFIX_MAP: Record<CommentTargetType, string> = {
  audio_folder: 'af',
  audio_item: 'ai',
  book: 'bk',
  poster: 'ps',
  prayer_timings: 'pt',
  auto_silent: 'as',
  general: 'gn',
};

export const COMMENT_TYPE_LABELS_UR: Record<CommentTargetType, string> = {
  audio_folder: 'آڈیو فولڈر',
  audio_item: 'آڈیو بیان',
  book: 'اسلامی کتاب',
  poster: 'اشتہار / اعلان',
  prayer_timings: 'اوقاتِ نماز و گھڑی',
  auto_silent: 'آٹو سائلنٹ موڈ',
  general: 'ایپ و خانقاہ',
};

/**
 * Computes a deterministic dual-32-bit FNV-1a 16-char hex digest so any Unicode/Urdu/URL ID
 * maps consistently across all devices to a safe Firestore-compliant ASCII targetId.
 */
function hashStringHex64(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}`;
}

export function makeCommentTargetId(targetType: CommentTargetType, rawId: string): string {
  const prefix = TARGET_PREFIX_MAP[targetType] || 'gn';
  const cleaned = String(rawId || '').trim();
  const asciiOnly = cleaned.replace(/[^a-zA-Z0-9_\-:.]/g, '');
  if (asciiOnly === cleaned && asciiOnly.length >= 2 && asciiOnly.length <= 115) {
    return `${prefix}:${asciiOnly}`.slice(0, 128);
  }
  const digest = hashStringHex64(cleaned || targetType);
  const shortAscii = asciiOnly.slice(0, 48);
  return shortAscii ? `${prefix}:${shortAscii}_${digest}` : `${prefix}:item_${digest}`;
}

export function loadSavedCommentAuthorName(): string {
  try {
    return localStorage.getItem(AUTHOR_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCommentAuthorName(name: string): void {
  try {
    const clean = name.trim().slice(0, 50);
    if (clean) {
      localStorage.setItem(AUTHOR_NAME_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function isDisallowedSpamText(text: string): boolean {
  const lower = text.toLowerCase();
  if (/https?:\/\/|www\.|\.com\/|\.xyz|\.ru/i.test(lower)) {
    return true;
  }
  return false;
}

function parseTimestampMs(raw: unknown): number {
  if (raw && typeof raw === 'object' && 'toMillis' in raw && typeof (raw as Timestamp).toMillis === 'function') {
    return (raw as Timestamp).toMillis();
  }
  if (raw instanceof Date) return raw.getTime();
  return Date.now();
}

function checkIsAdminUser(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return ADMIN_EMAILS.has(user.email.toLowerCase());
}

export function subscribeCurrentAdminState(callback: (isAdmin: boolean) => void): () => void {
  callback(checkIsAdminUser(auth.currentUser));
  return onAuthStateChanged(auth, (user) => {
    callback(checkIsAdminUser(user));
  });
}

export async function postPublicComment(params: {
  targetId: string;
  targetType: CommentTargetType;
  targetTitle: string;
  authorName: string;
  text: string;
}): Promise<void> {
  const cleanTargetId = params.targetId.trim().slice(0, 128);
  if (!/^[a-zA-Z0-9_\-:.]{2,128}$/.test(cleanTargetId)) {
    throw new Error('غلط آئٹم شناخت');
  }

  const cleanTitle = (params.targetTitle || COMMENT_TYPE_LABELS_UR[params.targetType] || 'خانقاہ دارالفلاح')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);

  const cleanAuthor = (params.authorName || 'عقیدت مند صارف')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);

  const cleanText = params.text.replace(/\r\n/g, '\n').trim();
  if (cleanText.length < 2) {
    throw new Error('براہِ کرم کم از کم 2 حروف پر مشتمل کمنٹ لکھیں');
  }
  if (cleanText.length > 600) {
    throw new Error('کمنٹ زیادہ سے زیادہ 600 حروف کا ہو سکتا ہے');
  }
  if (isDisallowedSpamText(cleanText)) {
    throw new Error('براہِ کرم ویب لنکس کے بغیر مناسب اور بامقصد کمنٹ تحریر کریں');
  }

  saveCommentAuthorName(cleanAuthor);

  const deviceId = getOrCreateDeviceId();
  const isAdminReply = checkIsAdminUser(auth.currentUser);

  const payload = {
    targetId: cleanTargetId,
    targetType: params.targetType,
    targetTitle: cleanTitle || 'خانقاہ دارالفلاح',
    authorName: cleanAuthor || 'عقیدت مند صارف',
    text: cleanText,
    deviceId,
    isAdminReply,
    createdAt: serverTimestamp(),
  };

  try {
    await addDoc(collection(db, COMMENTS_COLLECTION), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COMMENTS_COLLECTION);
  }
}

export async function deletePublicComment(commentId: string): Promise<void> {
  if (!commentId || !/^[a-zA-Z0-9_\-]+$/.test(commentId)) return;
  try {
    await deleteDoc(doc(db, COMMENTS_COLLECTION, commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COMMENTS_COLLECTION}/${commentId}`);
  }
}

export function subscribeTargetComments(
  targetId: string,
  onData: (items: PublicCommentItem[]) => void,
  onError?: (errMsg: string) => void
): () => void {
  if (!targetId || targetId.length < 2) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COMMENTS_COLLECTION),
    where('targetId', '==', targetId),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: PublicCommentItem[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          targetId: String(data.targetId || targetId),
          targetType: (String(data.targetType || 'general') as CommentTargetType),
          targetTitle: String(data.targetTitle || ''),
          authorName: String(data.authorName || 'عقیدت مند'),
          text: String(data.text || ''),
          deviceId: String(data.deviceId || ''),
          isAdminReply: Boolean(data.isAdminReply),
          createdAtMs: parseTimestampMs(data.createdAt),
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => {
      if (!isFirestoreOfflineError(error)) {
        try {
          handleFirestoreError(error, OperationType.LIST, COMMENTS_COLLECTION);
        } catch {
          // Structured JSON already logged by handleFirestoreError
        }
      }
      onError?.('کمنٹس لوڈ کرنے میں عارضی مسئلہ پیش آیا');
    }
  );
}

export function subscribeAllRecentComments(
  onData: (items: PublicCommentItem[]) => void,
  onError?: (errMsg: string) => void
): () => void {
  const q = query(
    collection(db, COMMENTS_COLLECTION),
    where('createdAt', '>=', Timestamp.fromDate(MIN_QUERY_DATE)),
    orderBy('createdAt', 'desc'),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: PublicCommentItem[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          targetId: String(data.targetId || ''),
          targetType: (String(data.targetType || 'general') as CommentTargetType),
          targetTitle: String(data.targetTitle || ''),
          authorName: String(data.authorName || 'عقیدت مند'),
          text: String(data.text || ''),
          deviceId: String(data.deviceId || ''),
          isAdminReply: Boolean(data.isAdminReply),
          createdAtMs: parseTimestampMs(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      if (!isFirestoreOfflineError(error)) {
        try {
          handleFirestoreError(error, OperationType.LIST, COMMENTS_COLLECTION);
        } catch {
          // Structured JSON already logged by handleFirestoreError
        }
      }
      onError?.('تازہ کمنٹس لوڈ کرنے میں عارضی مسئلہ پیش آیا');
    }
  );
}

export function formatCommentRelativeTimeUr(tsMs: number): string {
  if (!tsMs) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 60) return 'ابھی';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} منٹ پہلے`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} گھنٹے پہلے`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} دن پہلے`;
  try {
    return new Date(tsMs).toLocaleDateString('ur-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return new Date(tsMs).toLocaleDateString();
  }
}
