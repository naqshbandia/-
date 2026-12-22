import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Share2,
  ExternalLink,
  ShieldCheck,
  Vibrate,
  CheckCircle2,
} from 'lucide-react';
import { OFFICIAL_APK_URL } from '../data/appConfig';
import { setPrayerBeepEnabled } from '../utils/prayerBeep';
import { BaseModal } from './Modals';
import { CommentsBox } from './CommentsBox';
import { makeCommentTargetId } from '../utils/commentsService';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getAutoSilentLabels,
  getDir,
  getJamaatLabel,
} from '../data/translations';
import {
  JamaatKey,
  JamaatScheduleItem,
  PrayerCache,
} from '../utils/prayerEngine';
import {
  AutoSilentSlot,
  NativeAutoSilentStatus,
  getAndroidBridge,
  getNativeAutoSilentStatus,
  loadAutoSilentConfig,
  saveAndSyncAutoSilentConfig,
} from '../utils/nativeAutoSilent';

export type { AutoSilentSlot };

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
  officialSchedule?: Record<JamaatKey, JamaatScheduleItem>;
  prayerData?: PrayerCache | null;
  onNotify?: (msg: string) => void;
}

const BATTERY_OPT_SESSION_KEY = 'kdf_battery_opt_prompted_v1';

export const AutoSilentModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  officialSchedule,
  prayerData,
  onNotify,
}) => {
  const dir = getDir(lang);
  const t = UI_STRINGS[lang];
  const autoLabels = getAutoSilentLabels(lang);
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';

  const [config, setConfig] = useState(() =>
    loadAutoSilentConfig(officialSchedule, prayerData)
  );
  const [nativeStatus, setNativeStatus] = useState<NativeAutoSilentStatus>(() =>
    getNativeAutoSilentStatus()
  );
  const [savedConfirmOpen, setSavedConfirmOpen] = useState(false);

  const maybePromptBatteryExemptionOnce = useCallback((status: NativeAutoSilentStatus) => {
    if (!status.isNative || !status.dndGranted || status.batteryOptIgnored) return;
    try {
      if (sessionStorage.getItem(BATTERY_OPT_SESSION_KEY) === '1') return;
      sessionStorage.setItem(BATTERY_OPT_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    const bridge = getAndroidBridge();
    bridge?.requestBatteryOptimizationExemption?.();
  }, []);

  const refreshNativeAndSync = useCallback(() => {
    const status = getNativeAutoSilentStatus();
    setNativeStatus(status);
    if (status.isNative && status.dndGranted) {
      const latest = loadAutoSilentConfig(officialSchedule, prayerData);
      setConfig(latest);
      saveAndSyncAutoSilentConfig(latest);
      const updated = getNativeAutoSilentStatus();
      setNativeStatus(updated);
      maybePromptBatteryExemptionOnce(updated);
    }
  }, [officialSchedule, prayerData, maybePromptBatteryExemptionOnce]);

  useEffect(() => {
    if (!isOpen) return;
    const latest = loadAutoSilentConfig(officialSchedule, prayerData);
    setConfig(latest);
    saveAndSyncAutoSilentConfig(latest);
    setPrayerBeepEnabled(true);
    const updated = getNativeAutoSilentStatus();
    setNativeStatus(updated);
    maybePromptBatteryExemptionOnce(updated);

    const handleResume = () => {
      refreshNativeAndSync();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshNativeAndSync();
      }
    };
    window.addEventListener('kdf-native-resume', handleResume);
    window.addEventListener('focus', handleResume);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('kdf-native-resume', handleResume);
      window.removeEventListener('focus', handleResume);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isOpen, officialSchedule, prayerData, refreshNativeAndSync, maybePromptBatteryExemptionOnce]);

  const slots = config.slots;

  const handleToggleMaster = () => {
    const next = {
      ...config,
      silentMode: 'vibrate' as const,
      masterEnabled: !config.masterEnabled,
    };
    setConfig(next);
    const { nativeResult } = saveAndSyncAutoSilentConfig(next);
    setPrayerBeepEnabled(true);
    window.dispatchEvent(new CustomEvent('kdf-autosilent-updated'));
    const updated = getNativeAutoSilentStatus();
    setNativeStatus(updated);
    if (next.masterEnabled) {
      if (nativeResult === 'NO_PERMISSION') {
        getAndroidBridge()?.requestDndPermission?.();
      } else {
        maybePromptBatteryExemptionOnce(updated);
        onNotify?.(
          isUrFamily
            ? 'خودکار نماز وائبریشن موڈ آن کر دیا گیا!'
            : 'Auto Prayer Vibrate mode enabled!'
        );
      }
    } else {
      onNotify?.(
        isUrFamily
          ? 'آٹو وائبریشن شیڈول عارضی طور پر بند کر دیا گیا۔'
          : 'Auto Vibrate schedule paused.'
      );
    }
  };

  const handleToggleSlot = (key: JamaatKey) => {
    const nextSlots = config.slots.map((s) =>
      s.key === key ? { ...s, enabled: !s.enabled } : s
    );
    const next = {
      ...config,
      customized: true,
      slots: nextSlots,
    };
    setConfig(next);
    saveAndSyncAutoSilentConfig(next);
    window.dispatchEvent(new CustomEvent('kdf-autosilent-updated'));
    setNativeStatus(getNativeAutoSilentStatus());
  };

  const handleChangeSlotTime = (
    key: JamaatKey,
    field: 'start' | 'end',
    value: string
  ) => {
    if (!value) return;
    const nextSlots = config.slots.map((s) =>
      s.key === key ? { ...s, [field]: value } : s
    );
    const next = {
      ...config,
      customized: true,
      slots: nextSlots,
    };
    setConfig(next);
    saveAndSyncAutoSilentConfig(next);
    window.dispatchEvent(new CustomEvent('kdf-autosilent-updated'));
    setNativeStatus(getNativeAutoSilentStatus());
  };

  const handleSaveCustomSlots = () => {
    const next = {
      ...config,
      silentMode: 'vibrate' as const,
      masterEnabled: true,
      customized: true,
    };
    setConfig(next);
    setPrayerBeepEnabled(true);
    const { nativeResult } = saveAndSyncAutoSilentConfig(next);
    window.dispatchEvent(new CustomEvent('kdf-autosilent-updated'));
    const updated = getNativeAutoSilentStatus();
    setNativeStatus(updated);
    if (nativeStatus.isNative && nativeResult === 'NO_PERMISSION') {
      onNotify?.(
        isUrFamily
          ? 'براہ کرم پہلے Do Not Disturb کی اجازت (Allow) آن کریں۔'
          : 'Please grant Do Not Disturb (DND) permission first.'
      );
      getAndroidBridge()?.requestDndPermission?.();
    } else {
      maybePromptBatteryExemptionOnce(updated);
      setSavedConfirmOpen(true);
      onNotify?.(
        isUrFamily
          ? 'آپ کے وائبریشن موڈ کے اوقات آٹومیٹکلی سیٹ ہو گئے، آپ بے فکر رہیں ✓'
          : 'Your Prayer Auto-Vibrate times have been saved automatically ✓'
      );
    }
  };

  const handleAllowDndPermission = () => {
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.requestDndPermission === 'function') {
      bridge.requestDndPermission();
      onNotify?.(
        isUrFamily
          ? "کھلنے والی فہرست میں 'Khanqah Darul Falah' کو آن (Allow) کر کے بیک آئیں۔"
          : "Enable 'Khanqah Darul Falah' in the opened DND list and return."
      );
    }
  };

  const appShareMessage = useMemo(() => {
    return [
      '📳 *نماز آٹو وائبریشن موڈ — خانقاہ دارالفلاح ایپ (صدقۂ جاریہ)*',
      '',
      'مسجد میں نماز کے دوران موبائل کی گھنٹی سے بچنے کے لیے نیچے دیے گئے لنک سے خانقاہ دارالفلاح ایپ انسٹال کریں، اور ایپ کھول کر *"آٹو وائبریشن موڈ"* میں اپنی نمازوں کا وقت آن کر لیں — موبائل خودکار وائبریشن موڈ پر جا کر وقت پر خود نارمل ہو جائے گا:',
      '',
      '📲 *ایپ ڈاؤنلوڈ لنک (APK):*',
      OFFICIAL_APK_URL,
      '',
      '📌 *نوٹ:* اگر مسجد کے امام صاحب وقتِ جماعت تبدیل کریں تو آپ بھی ایپ میں وقت اپڈیٹ کر لیں۔',
      '🤲 ثواب کی نیت سے اپنے دوست احباب کے ساتھ ضرور شیئر کریں!',
    ].join('\n');
  }, []);

  const handleNativeShareWithFriends = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'خانقاہ دارالفلاح — نماز آٹو سائلنٹ موڈ',
          text: appShareMessage,
          url: OFFICIAL_APK_URL,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = `https://wa.me/?text=${encodeURIComponent(appShareMessage)}`;
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`📳 ${isUrFamily ? 'نماز آٹو وائبریشن موڈ' : 'Prayer Auto Vibrate'} (${autoLabels.folderTitle})`}
      isDark={isDark}
      lang={lang}
      compact
    >
      <div className="space-y-3 text-xs" dir={dir}>
        {/* SINGLE CONCISE INTRO LINE (+ Native DND Permission / ON-OFF when in APK) */}
        {nativeStatus.isNative ? (
          <div
            className={`px-3 py-2.5 rounded-2xl border border-[#C49A45]/70 space-y-2 ${
              isDark
                ? 'bg-[#0c2317] text-[#f0faf4]'
                : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Vibrate
                  className={`w-4 h-4 shrink-0 ${
                    nativeStatus.dndGranted ? 'text-[#25D366]' : 'text-[#F5B942]'
                  }`}
                />
                <span className="font-bold text-[11px] sm:text-xs leading-snug">
                  {nativeStatus.dndGranted
                    ? isUrFamily
                      ? 'نماز کے شروع وقت پر موبائل خودکار سائلنٹ (وائبریشن) اور ختم وقت پر نارمل ہو جائے گا۔'
                      : 'Phone switches to Vibrate at start time and restores normal at end time.'
                    : isUrFamily
                    ? 'ایک بار خودکار وائبریشن کی اجازت دیں'
                    : 'Grant One-Time DND Permission'}
                </span>
              </div>

              {nativeStatus.dndGranted && (
                <button
                  type="button"
                  onClick={handleToggleMaster}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold border cursor-pointer transition-all shrink-0 whitespace-nowrap ${
                    config.masterEnabled
                      ? 'bg-[#25D366] text-[#09150f] border-white/60'
                      : 'bg-neutral-600 text-white border-neutral-400'
                  }`}
                >
                  {config.masterEnabled ? 'ON' : 'OFF'}
                </button>
              )}
            </div>

            {!nativeStatus.dndGranted && (
              <button
                type="button"
                onClick={handleAllowDndPermission}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] hover:brightness-105 text-[#09150f] font-extrabold text-xs border border-[#f0faf4]/50 shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{isUrFamily ? '1 کلک میں اجازت دیں (Allow)' : 'Allow DND Permission (1 Click)'}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}

            {nativeStatus.dndGranted && !nativeStatus.exactAlarmGranted && (
              <button
                type="button"
                onClick={() => getAndroidBridge()?.requestExactAlarmPermission?.()}
                className="w-full py-1.5 px-2.5 rounded-xl bg-[#F5B942]/20 border border-[#F5B942] text-[#065f46] dark:text-[#F5B942] font-bold text-[10.5px] cursor-pointer"
              >
                {isUrFamily
                  ? '⏱️ عین وقت پر سائلنٹ کے لیے Alarms اجازت آن کریں'
                  : '⏱️ Enable Exact Alarms Permission for on-time silencing'}
              </button>
            )}
          </div>
        ) : (
          <p className="px-2 py-1 text-center text-[11.5px] sm:text-xs font-semibold leading-relaxed text-[#064326] dark:text-[#f0faf4]/90">
            {isUrFamily
              ? 'نمازوں کے اوقات سیٹ کر دیں؛ شروع وقت پر موبائل خودکار وائبریشن (سائلنٹ) ہو جائے گا اور ختم وقت پر نارمل ہو جائے گا۔'
              : 'Set prayer times below; your phone will automatically switch to Vibrate at start time and return to normal at end time.'}
          </p>
        )}

        {/* 6-PRAYER SCHEDULE */}
        <div
          className={`p-2.5 sm:p-3 rounded-2xl border-2 border-[#C49A45]/60 space-y-2.5 shadow-sm overflow-hidden ${
            isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-white text-[#064326]'
          }`}
        >
          <div className="pb-1.5 border-b border-[#C49A45]/30 text-center">
            <span className="font-extrabold text-[12.5px] sm:text-sm text-[#064326] dark:text-[#F5B942] whitespace-nowrap">
              {isUrFamily ? '🕌 تمام 6 نمازوں کے اوقات' : '🕌 All 6 Prayer Auto-Vibrate Times'}
            </span>
          </div>

          <div className="space-y-2">
            {slots.map((slot) => (
              <div
                key={slot.key}
                className={`p-2.5 rounded-xl border space-y-2 overflow-hidden transition-opacity ${
                  slot.enabled ? 'opacity-100' : 'opacity-50'
                } ${
                  isDark
                    ? 'bg-[#0c2317] border-[#C49A45]/35'
                    : 'bg-[#f0faf4] border-[#C49A45]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-xs sm:text-sm truncate">
                    {isUrFamily ? slot.labelUrdu : getJamaatLabel(lang, slot.key)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleSlot(slot.key)}
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold cursor-pointer shadow-xs shrink-0 ${
                      slot.enabled
                        ? 'bg-[#25D366] text-[#09150f]'
                        : 'bg-neutral-500 text-white'
                    }`}
                  >
                    {slot.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div
                  className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5 w-full min-w-0"
                  dir="ltr"
                >
                  <label className="min-w-0 flex flex-col gap-0.5">
                    <span className="text-[10px] font-bold text-[#064326]/75 dark:text-[#F5B942]/85 text-center leading-none">
                      {isUrFamily ? 'شروع وقت' : 'Start'}
                    </span>
                    <input
                      type="time"
                      value={slot.start}
                      onChange={(e) => handleChangeSlotTime(slot.key, 'start', e.target.value)}
                      className={`w-full min-w-0 px-1.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-extrabold tabular-nums text-center ${
                        isDark
                          ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4]'
                          : 'bg-white border-[#C49A45]/45 text-[#064326]'
                      }`}
                    />
                  </label>

                  <span className="pb-1.5 opacity-70 font-bold text-xs shrink-0">→</span>

                  <label className="min-w-0 flex flex-col gap-0.5">
                    <span className="text-[10px] font-bold text-[#064326]/75 dark:text-[#F5B942]/85 text-center leading-none">
                      {isUrFamily ? 'ختم وقت' : 'End'}
                    </span>
                    <input
                      type="time"
                      value={slot.end}
                      onChange={(e) => handleChangeSlotTime(slot.key, 'end', e.target.value)}
                      className={`w-full min-w-0 px-1.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-extrabold tabular-nums text-center ${
                        isDark
                          ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4]'
                          : 'bg-white border-[#C49A45]/45 text-[#064326]'
                      }`}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveCustomSlots}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] font-extrabold text-xs sm:text-sm border border-[#f0faf4]/40 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            {isUrFamily ? '✓ وائبریشن شیڈول محفوظ کریں' : '✓ Save Auto-Vibrate Schedule'}
          </button>
        </div>

        {/* IMPORTANT IMAM NAMAZ TIME NOTE */}
        <div
          className={`p-3 rounded-2xl border-2 text-center space-y-1.5 ${
            isDark
              ? 'bg-[#0c2317] border-[#F5B942]/75 text-[#f0faf4]'
              : 'bg-[#f0faf4] border-[#C49A45] text-[#064326]'
          }`}
        >
          <div className="font-extrabold text-[#065f46] dark:text-[#F5B942] text-xs sm:text-[13px]">
            {isUrFamily
              ? '📌 اہم نوٹ: مسجد کے امام صاحب کے وقت کی تبدیلی کا خیال رکھیں'
              : '📌 Important Note: Keep Track of Your Mosque Imam Timings'}
          </div>
          <p className="text-[11.5px] sm:text-xs leading-relaxed opacity-95">
            {isUrFamily
              ? 'اگر آپ کی مسجد کے امام صاحب کسی نماز کی جماعت کا وقت تبدیل فرمائیں، تو آپ بھی اپنے موبائل میں اس نماز کا وقت ضرور تبدیل کر لیں تاکہ ہر نماز میں موبائل بروقت خاموش رہے۔'
              : "If your mosque's Imam changes Jamaat times for any prayer, please update that slot above so your phone silences right on time."}
          </p>
        </div>

        {/* SINGLE CLEAN SHARE BUTTON */}
        <div
          className={`p-3 rounded-2xl border-2 border-[#C49A45]/50 space-y-2 ${
            isDark ? 'bg-[#09150f]' : 'bg-[#f0faf4]'
          }`}
        >
          <p className="text-[11px] opacity-85 text-center leading-relaxed">
            {isUrFamily
              ? '🤲 ثواب کی نیت سے اپنے دوست احباب کے ساتھ شیئر کریں تاکہ وہ بھی ایپ انسٹال کر کے نمازوں کے دوران خودکار وائبریشن موڈ آن کر سکیں۔'
              : '🤲 Share with friends & family as Sadaqah Jariyah so they can install the app and enable Auto-Vibrate in the mosque.'}
          </p>
          <button
            type="button"
            onClick={handleNativeShareWithFriends}
            className="w-full py-2.5 px-3 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] font-extrabold text-xs border border-[#F5B942]/70 flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#F5B942] shrink-0" />
            <span>{isUrFamily ? 'دوستوں کے ساتھ ایپ شیئر کریں' : 'Share App with Friends'}</span>
          </button>
        </div>

        {/* PUBLIC COMMENTS ON AUTO-SILENT MODE */}
        <CommentsBox
          targetId={makeCommentTargetId('auto_silent', 'auto_silent_mode')}
          targetType="auto_silent"
          targetTitle={autoLabels.folderTitle}
          isDark={isDark}
          lang={lang}
          onNotify={onNotify}
        />
      </div>

      {/* REASSURING AUTO-SILENT CONFIRMATION POPUP */}
      {savedConfirmOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          dir={dir}
          onClick={() => setSavedConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border-2 border-[#F5B942] p-5 text-center space-y-3.5 shadow-2xl ${
              isDark
                ? 'bg-gradient-to-b from-[#0c2317] to-[#09150f] text-[#f0faf4]'
                : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            <div className="w-14 h-14 mx-auto rounded-full bg-[#25D366]/20 border-2 border-[#25D366] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-[#25D366]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-extrabold text-[#064326] dark:text-[#F5B942]">
                {isUrFamily ? 'شیڈول محفوظ ہو گیا ✓' : 'Schedule Saved ✓'}
              </h3>
              <p className="text-xs sm:text-sm font-bold leading-relaxed text-[#064326] dark:text-[#f0faf4]">
                {isUrFamily
                  ? 'ماشاءاللہ! آپ کے وائبریشن موڈ کے اوقات آٹومیٹکلی سیٹ ہو گئے، آپ بے فکر رہیں ✓'
                  : 'Your prayer vibrate mode timings are set automatically ✓'}
              </p>
            </div>

            <p className="text-[11px] leading-relaxed opacity-85">
              {isUrFamily
                ? 'ان شاء اللہ مقررہ نماز کا وقت شروع ہوتے ہی موبائل خودکار وائبریشن موڈ پر چلا جائے گا اور وقت پورا ہونے پر خود نارمل موڈ پر واپس آ جائے گا۔'
                : 'InshaAllah your phone will automatically switch to Vibrate mode at prayer start and return to normal when the window completes.'}
            </p>

            <button
              type="button"
              onClick={() => setSavedConfirmOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] font-extrabold text-xs sm:text-sm border border-[#f0faf4]/40 shadow-md active:scale-95 transition-all cursor-pointer"
            >
              {t.modalOkClose} ✓
            </button>
          </div>
        </div>
      )}
    </BaseModal>
  );
};
