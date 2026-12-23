import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { Check, MapPin, Clock, RefreshCw, Share2, Users, CalendarClock } from 'lucide-react';
import { db, isFirestoreOfflineError } from '../firebase';
import { getOrCreateDeviceId } from '../utils/installStatsService';
import {
  ALLOWED_POLL_OPTION_IDS,
  DEFAULT_SHAB_ISLAHI_POLL,
  KhanqahPollConfig,
  PollOptionId,
  fetchKhanqahPollsFromHtml,
  loadCachedKhanqahPolls,
  pickFirstActivePoll,
  subscribeActivePollConfig,
} from '../utils/khanqahPollService';

export const SHAB_ISLAHI_POLL_ID = DEFAULT_SHAB_ISLAHI_POLL.pollId;

const MIN_POLL_DATE = Timestamp.fromDate(new Date('2024-01-01T00:00:00Z'));

function formatEndLabel(endDate: string, endTime: string): string {
  if (!endDate) return '';
  if (!endTime || endTime === '23:59') {
    return `آخری تاریخ: ${endDate} (رات 12 بجے تک)`;
  }
  const [hhStr, mmStr] = endTime.split(':');
  const h24 = Number(hhStr);
  const mm = mmStr || '00';
  if (!Number.isFinite(h24)) return `آخری تاریخ: ${endDate} (${endTime})`;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `آخری تاریخ: ${endDate} (${h12}:${mm} ${period} تک)`;
}

interface PollTallyState {
  counts: Record<string, number>;
  totalVoters: number;
  syncedAt: number;
}

function voteStorageKey(pollId: string): string {
  return `kdf_poll_vote_${pollId}_v1`;
}

function tallyStorageKey(pollId: string): string {
  return `kdf_poll_tally_${pollId}_v1`;
}

function sanitizeChoices(raw: unknown, allowedIds?: Set<PollOptionId>): PollOptionId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<PollOptionId>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const id = item as PollOptionId;
    if (!ALLOWED_POLL_OPTION_IDS.has(id)) continue;
    if (allowedIds && !allowedIds.has(id)) continue;
    seen.add(id);
  }
  return Array.from(seen).slice(0, 6);
}

function loadLocalChoices(pollId: string, allowedIds: Set<PollOptionId>): PollOptionId[] {
  try {
    const raw = localStorage.getItem(voteStorageKey(pollId));
    if (!raw) return [];
    return sanitizeChoices(JSON.parse(raw), allowedIds);
  } catch {
    return [];
  }
}

function saveLocalChoices(pollId: string, choices: PollOptionId[]): void {
  try {
    localStorage.setItem(voteStorageKey(pollId), JSON.stringify(choices));
  } catch {
    // ignore storage errors
  }
}

function loadLocalTally(pollId: string): PollTallyState {
  try {
    const raw = localStorage.getItem(tallyStorageKey(pollId));
    if (!raw) return { counts: {}, totalVoters: 0, syncedAt: 0 };
    const parsed = JSON.parse(raw) as Partial<PollTallyState>;
    const cleanCounts: Record<string, number> = {};
    if (parsed?.counts && typeof parsed.counts === 'object') {
      for (const [k, v] of Object.entries(parsed.counts)) {
        if (ALLOWED_POLL_OPTION_IDS.has(k as PollOptionId)) {
          cleanCounts[k] = Math.max(0, Number(v) || 0);
        }
      }
    }
    return {
      counts: cleanCounts,
      totalVoters: Math.max(0, Number(parsed?.totalVoters) || 0),
      syncedAt: Number(parsed?.syncedAt) || 0,
    };
  } catch {
    return { counts: {}, totalVoters: 0, syncedAt: 0 };
  }
}

function saveLocalTally(pollId: string, tally: PollTallyState): void {
  try {
    localStorage.setItem(tallyStorageKey(pollId), JSON.stringify(tally));
  } catch {
    // ignore storage errors
  }
}

interface ShabIslahiPollCardProps {
  isDark: boolean;
  onNotify?: (msg: string) => void;
}

export const ShabIslahiPollCard: React.FC<ShabIslahiPollCardProps> = ({ isDark, onNotify }) => {
  const deviceId = useMemo(() => getOrCreateDeviceId(), []);
  const [polls, setPolls] = useState<KhanqahPollConfig[]>(() => loadCachedKhanqahPolls());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const hasCloudPollRef = React.useRef(false);

  // Live Admin Panel subscription (highest priority) + fallback to khanqah-poll.html
  useEffect(() => {
    let cancelled = false;
    const unsub = subscribeActivePollConfig((cloudPoll, isFromCloud) => {
      if (cancelled) return;
      if (isFromCloud) {
        hasCloudPollRef.current = true;
        setPolls([cloudPoll]);
      } else if (!hasCloudPollRef.current) {
        void fetchKhanqahPollsFromHtml().then((loaded) => {
          if (!cancelled && !hasCloudPollRef.current && loaded && loaded.length > 0) {
            setPolls(loaded);
          }
        });
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const activePoll = useMemo(() => pickFirstActivePoll(polls, nowMs), [polls, nowMs]);

  // Automatically hide/switch poll the moment midnight (12:00 AM PKT) passes or start time arrives
  useEffect(() => {
    const upcomingBoundaries: number[] = [];
    for (const p of polls) {
      if (!p.enabled) continue;
      if (p.startMs !== null && p.startMs > nowMs) upcomingBoundaries.push(p.startMs);
      if (p.endMs !== null && p.endMs >= nowMs) upcomingBoundaries.push(p.endMs + 1000);
    }
    const onFocusOrVis = () => setNowMs(Date.now());
    document.addEventListener('visibilitychange', onFocusOrVis);
    window.addEventListener('focus', onFocusOrVis);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (upcomingBoundaries.length > 0) {
      const nextBoundary = Math.min(...upcomingBoundaries);
      const waitMs = Math.max(1000, Math.min(nextBoundary - nowMs, 24 * 60 * 60 * 1000));
      timer = setTimeout(() => setNowMs(Date.now()), waitMs);
    }

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onFocusOrVis);
      window.removeEventListener('focus', onFocusOrVis);
    };
  }, [polls, nowMs]);

  const pollId = activePoll?.pollId || '';
  const allowedIds = useMemo(
    () => new Set<PollOptionId>((activePoll?.options || []).map((o) => o.id)),
    [activePoll]
  );

  const [savedChoices, setSavedChoices] = useState<PollOptionId[]>([]);
  const [draftChoices, setDraftChoices] = useState<PollOptionId[]>([]);
  const [tally, setTally] = useState<PollTallyState>({ counts: {}, totalVoters: 0, syncedAt: 0 });
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusNote, setStatusNote] = useState<string>('');

  // Load cached state whenever active poll changes
  useEffect(() => {
    if (!pollId) return;
    const localChoices = loadLocalChoices(pollId, allowedIds);
    setSavedChoices(localChoices);
    setDraftChoices(localChoices);
    setTally(loadLocalTally(pollId));
    setStatusNote('');
  }, [pollId, allowedIds]);

  const hasUnsavedChanges = useMemo(() => {
    if (draftChoices.length !== savedChoices.length) return true;
    const savedSet = new Set(savedChoices);
    return draftChoices.some((c) => !savedSet.has(c));
  }, [draftChoices, savedChoices]);

  const fetchTallies = useCallback(async () => {
    if (!pollId) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    setIsSyncing(true);
    try {
      const q = query(
        collection(db, 'polls', pollId, 'votes'),
        where('updatedAt', '>=', MIN_POLL_DATE),
        limit(500)
      );
      const snap = await getDocs(q);
      const counts: Record<string, number> = {};
      let myServerChoices: PollOptionId[] = [];

      for (const d of snap.docs) {
        const data = d.data();
        const choices = sanitizeChoices(data.choices, allowedIds);
        choices.forEach((cid) => {
          counts[cid] = (counts[cid] || 0) + 1;
        });
        if (d.id === deviceId || data.deviceId === deviceId) {
          myServerChoices = choices;
        }
      }

      const nextTally: PollTallyState = {
        counts,
        totalVoters: snap.size,
        syncedAt: Date.now(),
      };
      setTally(nextTally);
      saveLocalTally(pollId, nextTally);

      if (myServerChoices.length > 0) {
        setSavedChoices(myServerChoices);
        setDraftChoices(myServerChoices);
        saveLocalChoices(pollId, myServerChoices);
      }
      setStatusNote('');
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        setStatusNote('سگنل کم ہے — محفوظ نتائج دکھائے جا رہے ہیں');
      }
    } finally {
      setIsSyncing(false);
    }
  }, [pollId, allowedIds, deviceId]);

  useEffect(() => {
    if (!pollId) return;
    void fetchTallies();
  }, [pollId, fetchTallies]);

  const handleToggleOption = (optId: PollOptionId) => {
    if (!activePoll) return;
    if (activePoll.multiSelect) {
      setDraftChoices((prev) =>
        prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
      );
    } else {
      setDraftChoices([optId]);
    }
  };

  const handleSubmitVote = async () => {
    if (!activePoll || !pollId) return;
    if (draftChoices.length === 0) {
      onNotify?.('براہِ کرم کم از کم ایک جواب منتخب کریں');
      return;
    }

    const prevSaved = savedChoices;
    const nextChoices = sanitizeChoices(draftChoices, allowedIds);
    setIsSubmitting(true);

    const nextCounts: Record<string, number> = { ...tally.counts };
    prevSaved.forEach((cid) => {
      nextCounts[cid] = Math.max(0, (nextCounts[cid] || 0) - 1);
    });
    nextChoices.forEach((cid) => {
      nextCounts[cid] = (nextCounts[cid] || 0) + 1;
    });
    const nextTotal = prevSaved.length > 0 ? tally.totalVoters : tally.totalVoters + 1;
    const optimisticTally: PollTallyState = {
      counts: nextCounts,
      totalVoters: nextTotal,
      syncedAt: Date.now(),
    };

    setSavedChoices(nextChoices);
    saveLocalChoices(pollId, nextChoices);
    setTally(optimisticTally);
    saveLocalTally(pollId, optimisticTally);

    try {
      await setDoc(doc(db, 'polls', pollId, 'votes', deviceId), {
        pollId,
        deviceId,
        choices: nextChoices,
        updatedAt: serverTimestamp(),
      });
      setStatusNote('');
      onNotify?.('✓ ماشاء اللہ! آپ کا ووٹ کامیابی سے درج ہو گیا');
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        setStatusNote('آف لائن محفوظ — سگنل آتے ہی خودبخود جمع ہو جائے گا');
        onNotify?.('ووٹ محفوظ کر لیا گیا؛ سگنل ملتے ہی اپڈیٹ ہو جائے گا');
      } else {
        onNotify?.('ووٹ محفوظ کرنے میں دشواری پیش آئی');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const waShareUrl = useMemo(() => {
    if (!activePoll) return '';
    const lines = [
      `🌙 ${activePoll.title}`,
      activePoll.venue ? `📍 ${activePoll.venue}` : '',
      activePoll.time ? `🕰️ ${activePoll.time}` : '',
      '',
      activePoll.question,
      ...activePoll.options.map((o) => `▫️ ${o.label}`),
      '',
      'ایپ کھول کر اپنا ووٹ درج فرمائیں:',
    ].filter((l, idx) => l !== '' || idx === 3 || idx === activePoll.options.length + 5);
    return 'https://api.whatsapp.com/send?text=' + encodeURIComponent(lines.join('\n'));
  }, [activePoll]);

  // If disabled or expired past midnight (12:00 AM PKT), automatically hide the poll!
  if (!activePoll) return null;

  const titleLines = (activePoll.title || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <section
      dir="rtl"
      className={`rounded-3xl border-2 shadow-md overflow-hidden transition-colors ${
        isDark
          ? 'bg-gradient-to-br from-[#0e2d1e] via-[#0b2417] to-[#081c12] border-[#25D366]/45 text-[#e9f7ee]'
          : 'bg-[#dcf8c6] border-[#1fa855]/45 text-[#111b21]'
      }`}
    >
      {/* Top Poll Header (WhatsApp-style crisp message block) */}
      <div
        className={`px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2 border-b ${
          isDark ? 'border-white/10 bg-[#071f14]/50' : 'border-[#1fa855]/20 bg-[#d3f3bc]'
        }`}
      >
        <div className="flex-1 min-w-0">
          {activePoll.badge && (
            <div className="mb-1 flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-red-600 text-white text-[9.5px] font-black leading-none">
                {activePoll.badge}
              </span>
              {activePoll.endDate && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                    isDark ? 'text-[#a7f3d0]' : 'text-[#0b5c2b]'
                  }`}
                >
                  <CalendarClock className="w-3 h-3 shrink-0" />
                  {formatEndLabel(activePoll.endDate, activePoll.endTime)}
                </span>
              )}
            </div>
          )}
          <div
            className={`text-[15.5px] sm:text-[16.5px] font-extrabold leading-relaxed ${
              isDark ? 'text-[#fefdf9]' : 'text-[#0b141a]'
            }`}
          >
            {titleLines.map((line, i) => (
              <div key={i} className={i === 0 ? 'text-center' : ''}>
                {line}
              </div>
            ))}
          </div>
          {activePoll.time && (
            <div
              className={`mt-0.5 flex items-center gap-1.5 text-[13.5px] font-bold ${
                isDark ? 'text-[#bbf7d0]' : 'text-[#0b141a]'
              }`}
            >
              <Clock className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#4ade80]' : 'text-[#0b5c2b]'}`} />
              <span>{activePoll.time}</span>
            </div>
          )}
          {activePoll.venue && (
            <div
              className={`mt-0.5 flex items-start gap-1.5 text-[13px] font-bold leading-snug ${
                isDark ? 'text-[#bbf7d0]' : 'text-[#0b141a]'
              }`}
            >
              <MapPin className={`w-3.5 h-3.5 mt-1 shrink-0 ${isDark ? 'text-[#4ade80]' : 'text-[#0b5c2b]'}`} />
              <span>{activePoll.venue}</span>
            </div>
          )}
          <div
            className={`mt-1.5 text-[14.5px] sm:text-[15px] font-extrabold leading-relaxed ${
              isDark ? 'text-[#fde68a]' : 'text-[#0b141a]'
            }`}
          >
            {activePoll.question}
          </div>
          <div
            className={`mt-1 flex items-center gap-1.5 text-[11.5px] font-bold ${
              isDark ? 'text-[#a7f3d0]/85' : 'text-[#54656f]'
            }`}
          >
            <span className="inline-flex items-center -space-x-1 rtl:space-x-reverse">
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center ${
                  isDark ? 'bg-white/15 text-[#4ade80]' : 'bg-[#54656f]/20 text-[#54656f]'
                }`}
              >
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
              {activePoll.multiSelect && (
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                    isDark
                      ? 'bg-[#0e2d1e] border-[#0e2d1e] text-[#4ade80]'
                      : 'bg-[#d3f3bc] border-[#d3f3bc] text-[#54656f]'
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              )}
            </span>
            <span>
              {activePoll.multiSelect ? 'ایک یا زیادہ منتخب کریں (Select one or more)' : 'صرف ایک منتخب کریں'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchTallies()}
          disabled={isSyncing}
          className={`p-2 rounded-xl border shrink-0 cursor-pointer ${
            isDark
              ? 'border-[#4ade80]/35 text-[#4ade80] hover:bg-white/10'
              : 'border-[#0b5c2b]/25 text-[#0b5c2b] hover:bg-black/5'
          }`}
          aria-label="تازہ نتائج"
          title="تازہ نتائج"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Poll Body (WhatsApp-style circular checkboxes + bottom progress bar + count) */}
      <div className="px-3.5 py-3 space-y-3">
        {activePoll.options.map((opt) => {
          const isSelected = draftChoices.includes(opt.id);
          const count = tally.counts[opt.id] || 0;
          const pct = tally.totalVoters > 0 ? Math.round((count / tally.totalVoters) * 100) : 0;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleToggleOption(opt.id)}
              className={`w-full text-right rounded-2xl px-2.5 py-2 transition-all cursor-pointer ${
                isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Circular WhatsApp Checkbox */}
                <span
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#00a884] border-[#00a884] text-white'
                      : isDark
                        ? 'border-[#8696a0] bg-transparent'
                        : 'border-[#54656f] bg-transparent'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>

                {/* Option Text + Bottom Progress Bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[13.5px] sm:text-[14px] font-bold leading-snug ${
                        isDark ? 'text-[#f0faf4]' : 'text-[#111b21]'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span
                      className={`text-[12.5px] font-extrabold tabular-nums shrink-0 ${
                        isDark ? 'text-[#4ade80]' : 'text-[#0b5c2b]'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <div
                    className={`mt-2 h-2 w-full rounded-full overflow-hidden ${
                      isDark ? 'bg-white/15' : 'bg-[#0b5c2b]/15'
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-[#00a884] transition-all duration-300"
                      style={{ width: `${tally.totalVoters > 0 ? Math.max(pct > 0 ? 4 : 0, pct) : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Footer Actions & Total Voters */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${
            isDark ? 'border-white/10' : 'border-[#1fa855]/25'
          }`}
        >
          <div
            className={`flex items-center gap-1.5 text-[11.5px] font-bold ${
              isDark ? 'text-[#bbf7d0]' : 'text-[#0b5c2b]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>کل شرکاء: {tally.totalVoters}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSubmitVote()}
              disabled={isSubmitting || (!hasUnsavedChanges && savedChoices.length > 0)}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-extrabold transition-all cursor-pointer ${
                !hasUnsavedChanges && savedChoices.length > 0
                  ? isDark
                    ? 'bg-[#116b3f] text-[#d1fae5] border border-[#34d399]/50 cursor-default'
                    : 'bg-[#0b5c2b]/15 text-[#0b5c2b] border border-[#0b5c2b]/35 cursor-default'
                  : 'bg-[#00a884] text-white shadow-xs active:scale-95'
              }`}
            >
              {isSubmitting
                ? 'محفوظ ہو رہا ہے...'
                : !hasUnsavedChanges && savedChoices.length > 0
                  ? '✓ آپ کا ووٹ درج ہے'
                  : savedChoices.length > 0
                    ? '✓ ووٹ اپڈیٹ کریں'
                    : '✓ ووٹ درج کریں'}
            </button>
            <a
              href={waShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#25D366] text-[#062914] text-[11.5px] font-extrabold shadow-xs active:scale-95"
            >
              <Share2 className="w-3.5 h-3.5" />
              واٹس ایپ شیئر
            </a>
          </div>
        </div>

        {statusNote && (
          <div className={`text-[11px] font-bold ${isDark ? 'text-[#fde68a]' : 'text-[#0b5c2b]'}`}>
            {statusNote}
          </div>
        )}
      </div>
    </section>
  );
};
