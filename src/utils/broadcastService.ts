import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, isFirestoreOfflineError } from '../firebase';

export type BroadcastCategory = 'bayan' | 'book' | 'poster' | 'jamaat';

export interface BroadcastMessage {
  broadcastId: string;
  category: BroadcastCategory;
  folderId?: string;
  title: string;
  message: string;
  targetUrl?: string;
  createdAtMs: number;
}

const SEEN_BROADCAST_KEY = 'kdf_last_seen_broadcast_id_v1';
const MIN_CREATED_AT = Timestamp.fromDate(new Date('2024-01-01T00:00:00Z'));

function tsToMs(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    return Number((val as { toMillis: () => number }).toMillis()) || 0;
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return 0;
}

export function getLastSeenBroadcastId(): string {
  try {
    return localStorage.getItem(SEEN_BROADCAST_KEY) || '';
  } catch {
    return '';
  }
}

export function markBroadcastSeen(broadcastId: string): void {
  if (!broadcastId) return;
  try {
    localStorage.setItem(SEEN_BROADCAST_KEY, broadcastId);
  } catch {
    // ignore storage errors
  }
}

export function isBroadcastSeen(broadcastId: string): boolean {
  if (!broadcastId) return true;
  return getLastSeenBroadcastId() === broadcastId;
}

export function tryShowSystemNotification(broadcast: BroadcastMessage): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    new Notification(broadcast.title, {
      body: broadcast.message.slice(0, 180),
      tag: 'kdf-broadcast-' + broadcast.broadcastId,
      icon: './icon-192.png',
    });
  } catch {
    // ignore browsers/webviews that restrict Notification constructor
  }
}

/**
 * Listens for the latest official Khanqah Darul Falah broadcast notification.
 * Only surfaces unseen announcements and degrades gracefully offline.
 */
export function subscribeLatestBroadcast(
  onNewBroadcast: (broadcast: BroadcastMessage) => void
): () => void {
  let isInitialSnapshot = true;

  const q = query(
    collection(db, 'broadcasts'),
    where('createdAt', '>=', MIN_CREATED_AT),
    orderBy('createdAt', 'desc'),
    limit(1)
  );

  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        isInitialSnapshot = false;
        return;
      }
      const d = snap.docs[0];
      const v = d.data();
      const rawCat = String(v.category || 'poster');
      const category: BroadcastCategory =
        rawCat === 'bayan' || rawCat === 'book' || rawCat === 'poster' || rawCat === 'jamaat'
          ? rawCat
          : 'poster';

      const broadcast: BroadcastMessage = {
        broadcastId: String(v.broadcastId || d.id),
        category,
        folderId: v.folderId ? String(v.folderId) : undefined,
        title: String(v.title || 'خانقاہ دارالفلاح اعلان'),
        message: String(v.message || ''),
        targetUrl: v.targetUrl ? String(v.targetUrl) : undefined,
        createdAtMs: tsToMs(v.createdAt) || Date.now(),
      };

      if (!broadcast.broadcastId || !broadcast.message) {
        isInitialSnapshot = false;
        return;
      }

      if (!isBroadcastSeen(broadcast.broadcastId)) {
        onNewBroadcast(broadcast);
        if (!isInitialSnapshot) {
          tryShowSystemNotification(broadcast);
        }
      }
      isInitialSnapshot = false;
    },
    (err) => {
      if (isFirestoreOfflineError(err)) return;
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') return;
      console.warn('Broadcast listener warning:', err);
    }
  );
}
