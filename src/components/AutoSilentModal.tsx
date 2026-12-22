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

  const handlePreviewVibrate = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([120, 70, 120]);
      } catch {
        // Ignore vibration API errors on unsupported devices
      }
    }
    onNotify?.(
      isUrFamily
        ? '📳 وائبریشن موڈ فعال ہے! نماز کے وقت موبائل صرف وائبریٹ کرے گا۔'
        : '📳 Vibrate Mode active! Phone will vibrate only during prayer.'
    );
  };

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
        {/* CLEAN DO NOT DISTURB STATUS CARD */}
        <div
          className={`p-3 rounded-2xl border-2 border-[#C49A45]/85 space-y-2 shadow-sm ${
            isDark
              ? 'bg-gradient-to-b from-[#0c2317] to-[#09150f] text-[#f0faf4]'
              : 'bg-gradient-to-b from-[#f0faf4] to-white text-[#064326]'
          }`}
        >
          {nativeStatus.isNative ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Vibrate
                    className={`w-4 h-4 shrink-0 ${
                      nativeStatus.dndGranted ? 'text-[#25D366]' : 'text-[#F5B942]'
                    }`}
                  />
                  <span className="font-extrabold text-xs sm:text-[13px] truncate">
                    {nativeStatus.dndGranted
                      ? config.masterEnabled
                        ? isUrFamily ? 'آٹو وائبریشن موڈ فعال ہے ✅' : 'Auto Vibrate Active ✅'
                        : isUrFamily ? 'آٹو وائبریشن عارضی طور پر بند ہے' : 'Auto Vibrate Paused'
                      : isUrFamily ? 'ایک بار خودکار وائبریشن کی اجازت دیں' : 'Grant One-Time DND Permission'}
                  </span>
                </div>

                {nativeStatus.dndGranted && (
                  <button
                    type="button"
                    onClick={handleToggleMaster}
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer transition-all shrink-0 ${
                      config.masterEnabled
                        ? 'bg-[#25D366] text-[#09150f] border-white/60'
                        : 'bg-neutral-600 text-white border-neutral-400'
                    }`}
                  >
                    {config.masterEnabled
                      ? isUrFamily ? 'آن ہے (ON)' : 'ON'
                      : isUrFamily ? 'آف ہے (OFF)' : 'OFF'}
                  </button>
                )}
              </div>

              {!nativeStatus.dndGranted ? (
                <div className="space-y-2">
                  <p className="text-[11px] leading-relaxed opacity-90">
                    {isUrFamily ? (
                      <>
                        صرف ایک بار نیچے <strong>اجازت دیں (Allow)</strong> بٹن دبا کر کھلنے والی فہرست میں{' '}
                        <strong>Khanqah Darul Falah</strong> کو آن کر دیں — اس کے بعد تمام نمازوں میں موبائل آف لائن بھی خودکار{' '}
                        <strong>Do Not Disturb</strong> ہو کر وقت پر واپس <strong>نارمل موڈ</strong> پر آ جایا کرے گا۔
                      </>
                    ) : (
                      <>
                        Tap <strong>Allow Permission</strong> below once and enable{' '}
                        <strong>Khanqah Darul Falah</strong> in the list. Your phone will automatically silence during prayer times offline and restore afterwards.
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleAllowDndPermission}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] hover:brightness-105 text-[#09150f] font-extrabold text-xs border border-[#f0faf4]/50 shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{isUrFamily ? '1 کلک میں اجازت دیں (Allow)' : 'Allow DND Permission (1 Click)'}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11.5px] leading-relaxed opacity-90">
                    {isUrFamily
                      ? <>ہر نماز کا وقت شروع ہوتے ہی ہلکی وائبریشن اور پیغام کے ساتھ موبائل آف لائن بھی خودکار <strong>📳 وائبریشن موڈ</strong> پر چلا جائے گا (رنگ ٹون بند) اور وقت پر واپس <strong>🔊 نارمل موڈ</strong> پر آ جائے گا۔</>
                      : <>At each prayer start, your phone automatically switches to <strong>📳 Vibrate Only</strong> mode (even offline), returning to normal volume when the prayer window ends.</>}
                  </p>

                  {!nativeStatus.exactAlarmGranted && (
                    <button
                      type="button"
                      onClick={() => getAndroidBridge()?.requestExactAlarmPermission?.()}
                      className="w-full py-1.5 px-2.5 rounded-xl bg-[#F5B942]/20 border border-[#F5B942] text-[#065f46] dark:text-[#F5B942] font-bold text-[11px] cursor-pointer"
                    >
                      {isUrFamily
                        ? '⏱️ عین وقت پر سائلنٹ کے لیے Alarms اجازت آن کریں'
                        : '⏱️ Enable Exact Alarms Permission for on-time silencing'}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-1 text-center py-0.5">
              <p className="font-extrabold text-[#064326] dark:text-[#F5B942] text-xs">
                {isUrFamily
                  ? '📳 مسجد میں نماز کے دوران خودکار وائبریشن موڈ'
                  : '📳 Automatic Vibrate Mode in Mosque'}
              </p>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {isUrFamily
                  ? 'آفیشل اینڈرائڈ ایپ میں نماز کے وقت موبائل خودکار صرف وائبریشن موڈ (رنگ ٹون بند) پر چلا جاتا ہے اور نماز کے بعد واپس نارمل ہو جاتا ہے۔'
                  : 'In the official Android app, your phone automatically switches to Vibrate Only mode (ringtone muted) during prayer and restores volume afterwards.'}
              </p>
            </div>
          )}
        </div>

        {/* VIBRATION-ONLY SYSTEM CARD */}
        <div
          className={`p-3 rounded-2xl border-2 border-[#C49A45]/60 space-y-2 shadow-sm ${
            isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-white text-[#064326]'
          }`}
        >
          <button
            type="button"
            onClick={handlePreviewVibrate}
            className="w-full p-3 rounded-xl border-2 border-[#F5B942] bg-[#064326] text-[#F5B942] shadow-md flex flex-col items-center justify-center gap-1 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Vibrate className="w-6 h-6 shrink-0" />
            <span className="font-extrabold text-sm">
              {isUrFamily ? 'وائبریشن موڈ' : 'Vibrate Mode'}
            </span>
            <span className="text-[11px] opacity-90 font-semibold leading-tight text-center">
              {isUrFamily ? 'رنگ بند، صرف وائبریشن' : 'Silent ring, vibrate only'}
            </span>
          </button>
          <p className="text-[10.5px] text-center opacity-85 leading-snug pt-0.5">
            {isUrFamily
              ? '✓ اہم کالز کے لیے صرف وائبریشن آن رہے گی جبکہ گھنٹی (Ringtone) مکمل خاموش رہے گی۔'
              : '✓ Ringtone stays muted while vibration alerts remain active for important calls.'}
          </p>
        </div>

        {/* 6-PRAYER SCHEDULE */}
        <div
          className={`p-3.5 rounded-2xl border-2 border-[#C49A45]/60 space-y-3 shadow-sm ${
            isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-white text-[#064326]'
          }`}
        >
          <div className="pb-1.5 border-b border-[#C49A45]/30 text-center">
            <span className="font-extrabold text-sm text-[#064326] dark:text-[#F5B942]">
              {isUrFamily ? '🕌 تمام 6 نمازوں کے خودکار وائبریشن اوقات' : '🕌 Auto-Vibrate Windows for All 6 Prayers'}
            </span>
          </div>

          <div className="space-y-2">
            {slots.map((slot) => (
              <div
                key={slot.key}
                className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 transition-opacity ${
                  slot.enabled ? 'opacity-100' : 'opacity-50'
                } ${
                  isDark
                    ? 'bg-[#0c2317] border-[#C49A45]/35'
                    : 'bg-[#f0faf4] border-[#C49A45]/35'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-[130px]">
                  <button
                    type="button"
                    onClick={() => handleToggleSlot(slot.key)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer shadow-xs ${
                      slot.enabled
                        ? 'bg-[#25D366] text-[#09150f]'
                        : 'bg-neutral-500 text-white'
                    }`}
                  >
                    {slot.enabled ? 'ON' : 'OFF'}
                  </button>
                  <span className="font-extrabold text-xs sm:text-sm">
                    {isUrFamily ? slot.labelUrdu : getJamaatLabel(lang, slot.key)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs sm:text-sm" dir="ltr">
                  <input
                    type="time"
                    value={slot.start}
                    onChange={(e) => handleChangeSlotTime(slot.key, 'start', e.target.value)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs sm:text-[13px] font-extrabold tabular-nums ${
                      isDark
                        ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4]'
                        : 'bg-white border-[#C49A45]/35 text-[#064326]'
                    }`}
                  />
                  <span className="opacity-70 font-bold">→</span>
                  <input
                    type="time"
                    value={slot.end}
                    onChange={(e) => handleChangeSlotTime(slot.key, 'end', e.target.value)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs sm:text-[13px] font-extrabold tabular-nums ${
                      isDark
                        ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4]'
                        : 'bg-white border-[#C49A45]/35 text-[#064326]'
                    }`}
                  />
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
