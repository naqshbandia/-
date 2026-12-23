import { doc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { db, isFirestoreOfflineError } from '../firebase';
import { KHANQAH_POLL_HTML_URL } from '../data/appConfig';

export type PollOptionId =
  | 'opt_5_10'
  | 'opt_10_20'
  | 'opt_plan'
  | 'opt_attend'
  | 'opt_1'
  | 'opt_2'
  | 'opt_3'
  | 'opt_4'
  | 'opt_5'
  | 'opt_6';

export const ALLOWED_POLL_OPTION_IDS = new Set<PollOptionId>([
  'opt_5_10',
  'opt_10_20',
  'opt_plan',
  'opt_attend',
  'opt_1',
  'opt_2',
  'opt_3',
  'opt_4',
  'opt_5',
  'opt_6',
]);

const FALLBACK_OPTION_IDS: PollOptionId[] = [
  'opt_1',
  'opt_2',
  'opt_3',
  'opt_4',
  'opt_5',
  'opt_6',
];

export interface PollOptionDef {
  id: PollOptionId;
  label: string;
}

export interface KhanqahPollConfig {
  pollId: string;
  enabled: boolean;
  startDate: string;
  endDate: string;
  endTime: string;
  startMs: number | null;
  endMs: number | null;
  multiSelect: boolean;
  badge: string;
  title: string;
  venue: string;
  time: string;
  question: string;
  options: PollOptionDef[];
}

const POLL_CONFIG_CACHE_KEY = 'kdf_active_poll_config_v3';
const TIME_24_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parsePktStartMs(dateStr: string): number | null {
  const clean = (dateStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const ms = Date.parse(`${clean}T00:00:00+05:00`);
  return Number.isFinite(ms) ? ms : null;
}

export function parsePktEndMs(dateStr: string, endTimeStr: string = '23:59'): number | null {
  const clean = (dateStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const cleanTime = TIME_24_REGEX.test((endTimeStr || '').trim())
    ? (endTimeStr || '').trim()
    : '23:59';
  // Default 23:59:59 PKT = رات 12:00 بجے تک
  const ms = Date.parse(`${clean}T${cleanTime}:59+05:00`);
  return Number.isFinite(ms) ? ms : null;
}

export const DEFAULT_SHAB_ISLAHI_POLL: KhanqahPollConfig = {
  pollId: 'shab-e-islahi-2026-12-24',
  enabled: true,
  startDate: '',
  endDate: '2026-12-24',
  endTime: '23:59',
  startMs: null,
  endMs: parsePktEndMs('2026-12-24', '23:59'),
  multiSelect: true,
  badge: 'NEW نیا',
  title: '🌹 شبِ اصلاحی مجلس ذکر 🌹\nبروز جمعرات، 24 دسمبر 2026ء',
  venue: 'بمقام: مسجد اسلام دین نہر غوڑہ نزد اکرامی آڈہ میراخیل بنوں',
  time: 'بعد نماز عصر تا اشراق',
  question: 'آپ نے کتنے احباب کو اس مبارک مجلس کی دعوت دی ہے؟',
  options: [
    { id: 'opt_5_10', label: '1️⃣ 5 سے 10 احباب کو دعوت دی ہے۔' },
    { id: 'opt_10_20', label: '2️⃣ 10 سے 20 احباب کو دعوت دی ہے۔' },
    { id: 'opt_plan', label: '3️⃣ ابھی مزید احباب کو دعوت دینے اور اشتہار شیئر کرنے کا ارادہ ہے، ان شاء اللہ۔' },
    { id: 'opt_attend', label: '4️⃣ ان شاء اللہ ہم خود تشریف لائیں گے۔' },
  ],
};

function sanitizePollId(raw: string): string {
  const clean = (raw || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '-').replace(/-+/g, '-');
  return clean.slice(0, 128);
}

export function isPollActiveAt(poll: KhanqahPollConfig, nowMs: number = Date.now()): boolean {
  if (!poll || !poll.enabled || !poll.pollId || poll.options.length === 0) return false;
  if (poll.startMs !== null && nowMs < poll.startMs) return false;
  if (poll.endMs !== null && nowMs > poll.endMs) return false;
  return true;
}

export function fromFirestorePollConfigDoc(
  data: Record<string, unknown> | undefined
): KhanqahPollConfig | null {
  if (!data) return null;
  const pollId = sanitizePollId(String(data.pollId || ''));
  if (!pollId) return null;

  const usedIds = new Set<PollOptionId>();
  const options: PollOptionDef[] = [];
  for (let i = 1; i <= 6; i++) {
    const rawId = String(data[`opt${i}Id`] || '').trim() as PollOptionId;
    const rawLabel = String(data[`opt${i}Label`] || '').replace(/\s+/g, ' ').trim();
    if (!rawLabel) continue;
    const optId: PollOptionId =
      ALLOWED_POLL_OPTION_IDS.has(rawId) && !usedIds.has(rawId)
        ? rawId
        : FALLBACK_OPTION_IDS.find((cand) => !usedIds.has(cand)) || 'opt_1';
    if (usedIds.has(optId)) continue;
    usedIds.add(optId);
    options.push({ id: optId, label: rawLabel.slice(0, 160) });
  }

  const startDate = String(data.startDate || '').trim();
  const endDate = String(data.endDate || '').trim();
  const rawEndTime = String(data.endTime || '').trim();
  const endTime = TIME_24_REGEX.test(rawEndTime) ? rawEndTime : '23:59';

  return {
    pollId,
    enabled: Boolean(data.enabled),
    startDate,
    endDate,
    endTime,
    startMs: parsePktStartMs(startDate),
    endMs: parsePktEndMs(endDate, endTime),
    multiSelect: data.multiSelect !== false,
    badge: String(data.badge || '').trim().slice(0, 24),
    title: String(data.title || '').trim().slice(0, 160) || 'خانقاہ دارالفلاح پول',
    venue: String(data.venue || '').trim().slice(0, 180),
    time: String(data.time || '').trim().slice(0, 100),
    question: String(data.question || '').trim().slice(0, 240) || 'اپنی رائے منتخب فرمائیں:',
    options,
  };
}

export function subscribeActivePollConfig(
  onPollConfig: (poll: KhanqahPollConfig, isFromCloud: boolean) => void
): Unsubscribe {
  const ref = doc(db, 'pollConfigs', 'active');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const parsed = fromFirestorePollConfigDoc(snap.data() as Record<string, unknown>);
        if (parsed) {
          saveCachedKhanqahPolls([parsed]);
          onPollConfig(parsed, true);
          return;
        }
      }
      const cached = loadCachedKhanqahPolls();
      onPollConfig(cached[0] || DEFAULT_SHAB_ISLAHI_POLL, false);
    },
    (error) => {
      if (isFirestoreOfflineError(error)) return;
      const code = (error as { code?: string })?.code;
      if (code === 'permission-denied') return;
      console.warn('Poll config listener warning:', error);
    }
  );
}

export function parseKhanqahPollsHtml(html: string): KhanqahPollConfig[] | null {
  try {
    const parser = new DOMParser();
    const docObj = parser.parseFromString(html, 'text/html');
    const nodes = docObj.querySelectorAll('#khanqah-poll-list .kdf-poll-item, .kdf-poll-item');
    if (!nodes || nodes.length === 0) return null;

    const results: KhanqahPollConfig[] = [];
    nodes.forEach((node) => {
      const pollId = sanitizePollId(node.getAttribute('data-poll-id') || '');
      if (!pollId) return;

      const enabledRaw = (node.getAttribute('data-enabled') || 'true').trim().toLowerCase();
      const enabled = enabledRaw !== 'false' && enabledRaw !== '0' && enabledRaw !== 'off';
      const startDate = (node.getAttribute('data-start-date') || '').trim();
      const endDate = (node.getAttribute('data-end-date') || '').trim();
      const rawEndTime = (node.getAttribute('data-end-time') || '').trim();
      const endTime = TIME_24_REGEX.test(rawEndTime) ? rawEndTime : '23:59';
      const multiRaw = (node.getAttribute('data-multi-select') || 'true').trim().toLowerCase();
      const multiSelect = multiRaw !== 'false' && multiRaw !== '0';
      const badge = (node.getAttribute('data-badge') || 'NEW نیا').trim().slice(0, 24);

      const title = (node.querySelector('.kdf-poll-title')?.textContent || '').replace(/\s+/g, ' ').trim();
      const venue = (node.querySelector('.kdf-poll-venue')?.textContent || '').replace(/\s+/g, ' ').trim();
      const time = (node.querySelector('.kdf-poll-time')?.textContent || '').replace(/\s+/g, ' ').trim();
      const question = (node.querySelector('.kdf-poll-question')?.textContent || '').replace(/\s+/g, ' ').trim();

      const usedIds = new Set<PollOptionId>();
      const options: PollOptionDef[] = [];
      const liNodes = node.querySelectorAll('.kdf-poll-options li');
      liNodes.forEach((li, idx) => {
        if (options.length >= 6) return;
        const label = (li.textContent || '').replace(/\s+/g, ' ').trim();
        if (!label) return;
        const rawId = (li.getAttribute('data-id') || '').trim() as PollOptionId;
        let optId: PollOptionId;
        if (ALLOWED_POLL_OPTION_IDS.has(rawId) && !usedIds.has(rawId)) {
          optId = rawId;
        } else {
          optId =
            FALLBACK_OPTION_IDS.find((cand) => !usedIds.has(cand)) ||
            FALLBACK_OPTION_IDS[Math.min(idx, FALLBACK_OPTION_IDS.length - 1)];
        }
        if (usedIds.has(optId)) return;
        usedIds.add(optId);
        options.push({ id: optId, label });
      });

      if (!title && !question) return;
      if (options.length === 0) return;

      results.push({
        pollId,
        enabled,
        startDate,
        endDate,
        endTime,
        startMs: parsePktStartMs(startDate),
        endMs: parsePktEndMs(endDate, endTime),
        multiSelect,
        badge,
        title: title || 'خانقاہ دارالفلاح پول',
        venue,
        time,
        question: question || 'اپنی رائے منتخب فرمائیں:',
        options,
      });
    });

    return results.length > 0 ? results : null;
  } catch {
    return null;
  }
}

export function loadCachedKhanqahPolls(): KhanqahPollConfig[] {
  try {
    const raw = localStorage.getItem(POLL_CONFIG_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KhanqahPollConfig[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p) => {
          const endTime = TIME_24_REGEX.test((p.endTime || '').trim()) ? p.endTime.trim() : '23:59';
          return {
            ...p,
            endTime,
            startMs: parsePktStartMs(p.startDate || ''),
            endMs: parsePktEndMs(p.endDate || '', endTime),
          };
        });
      }
    }
  } catch {
    // ignore cache errors
  }
  return [DEFAULT_SHAB_ISLAHI_POLL];
}

function saveCachedKhanqahPolls(polls: KhanqahPollConfig[]): void {
  try {
    localStorage.setItem(POLL_CONFIG_CACHE_KEY, JSON.stringify(polls));
  } catch {
    // ignore storage errors
  }
}

export async function fetchKhanqahPollsFromHtml(): Promise<KhanqahPollConfig[] | null> {
  const candidateUrls = [
    `${KHANQAH_POLL_HTML_URL}?_t=${Date.now()}`,
    `${import.meta.env.BASE_URL}khanqah-poll.html?_t=${Date.now()}`,
  ];

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const html = await res.text();
      const parsed = parseKhanqahPollsHtml(html);
      if (parsed && parsed.length > 0) {
        saveCachedKhanqahPolls(parsed);
        return parsed;
      }
    } catch {
      // try next fallback source
    }
  }
  return null;
}

export function pickFirstActivePoll(
  polls: KhanqahPollConfig[],
  nowMs: number = Date.now()
): KhanqahPollConfig | null {
  return polls.find((p) => isPollActiveAt(p, nowMs)) || null;
}
