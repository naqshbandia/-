import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  detectDeviceContext,
  DevicePlatform,
  getOrCreateDeviceId,
  InstallMode,
} from './installStatsService';
import { verifyUserIsAdmin } from './khanqahScheduleService';

export type DonationStatus = 'new' | 'verified';

export interface SubmitDonationInput {
  donorName: string;
  cityVillage: string;
  pledgeRelation: string;
  otherSheikhName?: string;
  phoneNumber: string;
  helpType: string;
  amount: string;
  screenshotFile?: File | null;
}

export interface DonationRecord {
  donationId: string;
  donorName: string;
  cityVillage: string;
  pledgeRelation: string;
  otherSheikhName?: string;
  phoneNumber: string;
  helpType: string;
  amountPkr: number;
  receiptFileName?: string;
  receiptDataUrl?: string;
  deviceId: string;
  platform: DevicePlatform;
  installMode: InstallMode;
  status: DonationStatus;
  createdAtMs: number;
  verifiedAtMs: number;
}

const MAX_RECEIPT_DATA_URL_LEN = 155_000;

function makeDonationId(): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function'
      ? Array.from(crypto.getRandomValues(new Uint8Array(6)))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')
      : Math.random().toString(36).slice(2, 10);
  return `don_${ts}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 60);
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

async function compressReceiptToDataUrl(file: File): Promise<string | null> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return null;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 640;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            resolve(null);
            return;
          }
          if (w > maxDim || h > maxDim) {
            const scale = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          for (const q of [0.68, 0.52, 0.38]) {
            const url = canvas.toDataURL('image/jpeg', q);
            if (url.length <= MAX_RECEIPT_DATA_URL_LEN) {
              resolve(url);
              return;
            }
          }

          // Smaller resize fallback if screenshot is still dense
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = Math.max(1, Math.round(w * 0.6));
          smallCanvas.height = Math.max(1, Math.round(h * 0.6));
          const sCtx = smallCanvas.getContext('2d');
          if (sCtx) {
            sCtx.fillStyle = '#ffffff';
            sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
            sCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
            const url = smallCanvas.toDataURL('image/jpeg', 0.45);
            if (url.length <= MAX_RECEIPT_DATA_URL_LEN) {
              resolve(url);
              return;
            }
          }
          resolve(null);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function submitDonationToFirestore(
  input: SubmitDonationInput
): Promise<string> {
  const donorName = clampString(input.donorName, 80);
  const cityVillage = clampString(input.cityVillage, 80);
  const pledgeRelation = clampString(input.pledgeRelation, 120);
  const otherSheikhName = clampString(input.otherSheikhName || '', 80);
  const phoneNumber = clampString(input.phoneNumber, 24);
  const helpType = clampString(input.helpType, 60);
  const numericAmount = Math.round(Number(input.amount));
  const amountPkr = Number.isFinite(numericAmount)
    ? Math.max(1, Math.min(100_000_000, numericAmount))
    : 1;

  if (!donorName || !cityVillage || !pledgeRelation || phoneNumber.length < 5 || !helpType) {
    throw new Error('INVALID_DONATION_FIELDS');
  }

  const donationId = makeDonationId();
  const deviceId = getOrCreateDeviceId();
  const ctx = detectDeviceContext();

  let receiptDataUrl: string | null = null;
  let receiptFileName: string | null = null;
  if (input.screenshotFile) {
    receiptFileName = clampString(input.screenshotFile.name || 'receipt.jpg', 120);
    receiptDataUrl = await compressReceiptToDataUrl(input.screenshotFile);
  }

  const payload: Record<string, unknown> = {
    donationId,
    donorName,
    cityVillage,
    pledgeRelation,
    phoneNumber,
    helpType,
    amountPkr,
    deviceId,
    platform: ctx.platform,
    installMode: ctx.installMode,
    status: 'new',
    createdAt: serverTimestamp(),
  };

  if (otherSheikhName) {
    payload.otherSheikhName = otherSheikhName;
  }
  if (receiptFileName) {
    payload.receiptFileName = receiptFileName;
  }
  if (receiptDataUrl) {
    payload.receiptDataUrl = receiptDataUrl;
  }

  try {
    await setDoc(doc(db, 'donations', donationId), payload);
    return donationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `donations/${donationId}`);
  }
}

export async function fetchAdminDonations(): Promise<DonationRecord[]> {
  const isAdmin = await verifyUserIsAdmin(auth.currentUser);
  if (!isAdmin) {
    throw new Error('صرف تصدیق شدہ ایڈمن ہی عطیات کی فہرست دیکھ سکتا ہے۔');
  }

  let snap;
  try {
    const q = query(collection(db, 'donations'), orderBy('createdAt', 'desc'), limit(200));
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donations');
  }

  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      donationId: String(data.donationId || d.id),
      donorName: String(data.donorName || ''),
      cityVillage: String(data.cityVillage || ''),
      pledgeRelation: String(data.pledgeRelation || ''),
      otherSheikhName: data.otherSheikhName ? String(data.otherSheikhName) : undefined,
      phoneNumber: String(data.phoneNumber || ''),
      helpType: String(data.helpType || ''),
      amountPkr: typeof data.amountPkr === 'number' ? data.amountPkr : 0,
      receiptFileName: data.receiptFileName ? String(data.receiptFileName) : undefined,
      receiptDataUrl: data.receiptDataUrl ? String(data.receiptDataUrl) : undefined,
      deviceId: String(data.deviceId || ''),
      platform: (data.platform as DevicePlatform) || 'android',
      installMode: (data.installMode as InstallMode) || 'web_browser',
      status: data.status === 'verified' ? 'verified' : 'new',
      createdAtMs: tsToMs(data.createdAt),
      verifiedAtMs: tsToMs(data.verifiedAt),
    };
  });
}

export async function updateDonationStatus(
  donationId: string,
  status: DonationStatus
): Promise<void> {
  const isAdmin = await verifyUserIsAdmin(auth.currentUser);
  if (!isAdmin) {
    throw new Error('صرف تصدیق شدہ ایڈمن ہی عطیہ کی تصدیق کر سکتا ہے۔');
  }

  try {
    await updateDoc(doc(db, 'donations', donationId), {
      status,
      verifiedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donations/${donationId}`);
  }
}

export async function deleteAdminDonation(donationId: string): Promise<void> {
  const isAdmin = await verifyUserIsAdmin(auth.currentUser);
  if (!isAdmin) {
    throw new Error('صرف تصدیق شدہ ایڈمن ہی ریکارڈ حذف کر سکتا ہے۔');
  }

  try {
    await deleteDoc(doc(db, 'donations', donationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `donations/${donationId}`);
  }
}
