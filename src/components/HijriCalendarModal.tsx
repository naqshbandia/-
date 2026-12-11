/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Moon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getDir,
  pickLocalizedText,
} from '../data/translations';
import {
  buildHijriYearSchedule,
  DEFAULT_PAKISTAN_HIJRI_OFFSET,
  formatHijriDate,
  getHijriPartsForDate,
  HIJRI_MONTHS,
  loadHijriOffsetDays,
  saveHijriOffsetDays,
} from '../utils/hijriCalendar';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lang?: AppLanguage;
  onNotify?: (msg: string) => void;
}

export const HijriCalendarModal: React.FC<Props> = ({
  isOpen,
  onClose,
  lang = DEFAULT_LANGUAGE,
  onNotify,
}) => {
  const dir = getDir(lang);
  const isUrduFamily = lang === 'ur' || lang === 'ps' || lang === 'fa' || lang === 'ar';

  const [offsetDays, setOffsetDays] = useState<number>(() => loadHijriOffsetDays());
  const today = useMemo(() => new Date(), [isOpen]);
  const todayHijri = useMemo(
    () => getHijriPartsForDate(today, offsetDays),
    [today, offsetDays]
  );

  const [selectedYear, setSelectedYear] = useState<number>(todayHijri.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(todayHijri.month);
  const todayRowRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const currentOffset = loadHijriOffsetDays();
    setOffsetDays(currentOffset);
    const currentHijri = getHijriPartsForDate(new Date(), currentOffset);
    setSelectedYear(currentHijri.year);
    setSelectedMonth(currentHijri.month);
  }, [isOpen]);

  const yearSchedule = useMemo(
    () => buildHijriYearSchedule(selectedYear, offsetDays, today),
    [selectedYear, offsetDays, today]
  );

  const activeMonthSchedule =
    yearSchedule[Math.max(0, Math.min(11, selectedMonth - 1))] || yearSchedule[0];

  useEffect(() => {
    if (!isOpen) return;
    if (selectedYear !== todayHijri.year || selectedMonth !== todayHijri.month) return;
    const timer = window.setTimeout(() => {
      todayRowRef.current?.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [isOpen, selectedYear, selectedMonth, todayHijri.year, todayHijri.month, offsetDays]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('kdf-back-intercept', handleBack);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('kdf-back-intercept', handleBack);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChangeOffset = (nextOffset: number) => {
    const saved = saveHijriOffsetDays(nextOffset);
    setOffsetDays(saved);
    const updatedToday = getHijriPartsForDate(new Date(), saved);
    setSelectedYear(updatedToday.year);
    setSelectedMonth(updatedToday.month);
    if (onNotify) {
      const formatted = formatHijriDate(new Date(), lang, saved);
      onNotify(
        pickLocalizedText(
          lang,
          `🌙 ہجری تاریخ اپڈیٹ ہو گئی: ${formatted}`,
          `🌙 Hijri date updated: ${formatted}`
        )
      );
    }
  };

  const todayFormatted = formatHijriDate(today, lang, offsetDays);
  const activeMonthTitle = isUrduFamily
    ? `${activeMonthSchedule.monthMeta.urduName} ${selectedYear}ھ`
    : `${activeMonthSchedule.monthMeta.englishName} ${selectedYear} AH`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-1 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label={pickLocalizedText(lang, '12 اسلامی (قمری) مہینوں کا شیڈول', '12-Month Islamic Hijri Calendar')}
      dir={dir}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[97dvh] flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-[#F5B942] bg-[#f0faf4] text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Royal Emerald & Gold Top Header */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-gradient-to-l from-[#09150f] via-[#064326] to-[#09150f] text-white border-b border-[#F5B942]/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#F5B942]/18 border border-[#F5B942]/55 text-[#F5B942] flex items-center justify-center shrink-0">
              <Moon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-extrabold text-[#F5B942] truncate">
                {pickLocalizedText(
                  lang,
                  `12 اسلامی (قمری) مہینوں کا شیڈول — ${selectedYear}ھ`,
                  `12-Month Islamic Lunar Calendar — ${selectedYear} AH`
                )}
              </h2>
              <p className="text-[10.5px] text-[#f0faf4]/90 font-semibold truncate">
                {pickLocalizedText(lang, `آج کی تاریخ: ${todayFormatted}`, `Today: ${todayFormatted}`)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Year Switcher */}
            <div className="flex items-center rounded-xl bg-white/10 border border-[#F5B942]/45 overflow-hidden" dir="ltr">
              <button
                type="button"
                onClick={() => setSelectedYear((y) => Math.max(1440, y - 1))}
                className="p-1.5 hover:bg-white/15 text-[#F5B942] cursor-pointer"
                title={pickLocalizedText(lang, 'پچھلا سال', 'Previous Year')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-extrabold font-dm text-white tabular-nums">
                {selectedYear}
              </span>
              <button
                type="button"
                onClick={() => setSelectedYear((y) => Math.min(1465, y + 1))}
                className="p-1.5 hover:bg-white/15 text-[#F5B942] cursor-pointer"
                title={pickLocalizedText(lang, 'اگلا سال', 'Next Year')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={pickLocalizedText(lang, 'بند کریں', 'Close')}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 sm:p-3 space-y-2.5 bg-[#e2f2e9]">
          {/* Pakistan Ruet-e-Hilal Calibration Strip */}
          <div className="rounded-2xl bg-white border border-[#C49A45]/45 p-2.5 shadow-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#064326]">
                <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                <span>
                  {pickLocalizedText(
                    lang,
                    'پاکستان / رویتِ ہلال قمری ایڈجسٹمنٹ:',
                    'Pakistan / Ruet-e-Hilal Moon Sighting Adjustment:'
                  )}
                </span>
              </div>

              <div className="flex items-center gap-1" dir="ltr">
                {[-2, -1, 0, 1, 2].map((val) => {
                  const active = offsetDays === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleChangeOffset(val)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-extrabold font-dm border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#064326] text-[#F5B942] border-[#F5B942] shadow-xs'
                          : 'bg-[#f0faf4] text-[#064326] border-[#C49A45]/35 hover:bg-[#d1fae5]'
                      }`}
                    >
                      {val > 0 ? `+${val}` : val}
                    </button>
                  );
                })}
                {offsetDays !== DEFAULT_PAKISTAN_HIJRI_OFFSET && (
                  <button
                    type="button"
                    onClick={() => handleChangeOffset(DEFAULT_PAKISTAN_HIJRI_OFFSET)}
                    className="p-1.5 rounded-lg bg-[#FFFBEA] border border-[#F5B942]/70 text-[#854D0E] hover:bg-[#FEF3C7] cursor-pointer"
                    title={pickLocalizedText(lang, 'پاکستان ڈیفالٹ (-1)', 'Reset Pakistan Default (-1)')}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-[10.5px] text-slate-600 leading-snug">
              {pickLocalizedText(
                lang,
                'پاکستان کی مرکزی رویتِ ہلال کے مطابق ڈیفالٹ (-1 دن) سیٹ کیا گیا ہے تاکہ تاریخ درست رہے۔ اگر کسی مہینے میں چاند کی رویت 29 یا 30 دن کے فرق سے ہو تو آپ یہاں سے ایک کلک میں تاریخ درست کر سکتے ہیں۔',
                'Calibrated to Pakistan Ruet-e-Hilal (-1 day default). If local moon sighting differs by 1 day in any month, adjust here to update the live clock and full 12-month schedule instantly.'
              )}
            </p>
          </div>

          {/* 12 Islamic Months Selector Grid (Muharram to Zil-Hajjah) */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
            {HIJRI_MONTHS.map((m) => {
              const isSelected = selectedMonth === m.month;
              const isCurrentMonth =
                selectedYear === todayHijri.year && todayHijri.month === m.month;
              const schedule = yearSchedule[m.month - 1];
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setSelectedMonth(m.month)}
                  className={`relative px-2 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#064326] text-[#F5B942] border-[#F5B942] shadow-sm scale-[1.01]'
                      : isCurrentMonth
                      ? 'bg-[#FFFBEA] text-[#064326] border-[#F5B942] font-extrabold'
                      : 'bg-white text-[#064326] border-[#C49A45]/30 hover:bg-[#f0faf4]'
                  }`}
                >
                  <div className="text-[11px] sm:text-xs font-extrabold truncate">
                    {m.month}. {isUrduFamily ? m.shortUrduName : m.englishName}
                  </div>
                  <div
                    className={`text-[9.5px] font-dm font-semibold mt-0.5 ${
                      isSelected ? 'text-[#f0faf4]/85' : 'text-slate-500'
                    }`}
                  >
                    {schedule?.totalDays || 29}{' '}
                    {pickLocalizedText(lang, 'دن', 'days')}
                  </div>
                  {isCurrentMonth && (
                    <span
                      className={`absolute -top-1 ${
                        dir === 'rtl' ? 'left-1.5' : 'right-1.5'
                      } px-1.5 py-0.2 rounded-full text-[8.5px] font-extrabold bg-[#F5B942] text-[#09150f]`}
                    >
                      {pickLocalizedText(lang, 'جاری', 'Now')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Month Info Banner */}
          <div className="rounded-2xl bg-gradient-to-l from-[#064326] via-[#095c34] to-[#064326] text-white px-3.5 py-2.5 border border-[#F5B942]/70 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#F5B942] shrink-0" />
              <div>
                <div className="text-sm sm:text-base font-extrabold text-[#F5B942]">
                  {activeMonthTitle}
                </div>
                <div className="text-[10.5px] sm:text-xs text-[#f0faf4]/90">
                  {isUrduFamily
                    ? activeMonthSchedule.gregorianRangeUr
                    : activeMonthSchedule.gregorianRangeEn}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="px-2.5 py-1 rounded-lg bg-[#F5B942]/20 border border-[#F5B942]/50 text-[#F5B942] text-[11px] font-extrabold">
                {activeMonthSchedule.totalDays}{' '}
                {pickLocalizedText(lang, 'قمری ایام', 'Lunar Days')}
              </span>
              {(selectedYear !== todayHijri.year || selectedMonth !== todayHijri.month) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedYear(todayHijri.year);
                    setSelectedMonth(todayHijri.month);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#F5B942] text-[#09150f] text-[11px] font-extrabold cursor-pointer"
                >
                  {pickLocalizedText(lang, 'آج پر جائیں', 'Go to Today')}
                </button>
              )}
            </div>
          </div>

          {/* Full Day-by-Day Islamic Lunar Month Table */}
          <div className="rounded-2xl border-2 border-[#C49A45]/60 bg-white overflow-hidden shadow-md">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center text-[11px] sm:text-xs">
                <thead>
                  <tr className="bg-[#064326] text-[#F5B942] font-extrabold">
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40">
                      {pickLocalizedText(lang, 'قمری تاریخ', 'Hijri')}
                    </th>
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40">
                      {pickLocalizedText(lang, 'دن', 'Day')}
                    </th>
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40">
                      {pickLocalizedText(lang, 'انگریزی تاریخ', 'Gregorian')}
                    </th>
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40 bg-[#312e81] text-white">
                      {pickLocalizedText(lang, 'سحر', 'Sehar')}
                    </th>
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40 bg-[#0ea5e9] text-white">
                      {pickLocalizedText(lang, 'فجر', 'Fajr')}
                    </th>
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40 bg-[#0284c7] text-white">
                      {pickLocalizedText(lang, 'مغرب', 'Maghrib')}
                    </th>
                    <th className="py-2 px-1.5 border-b border-[#C49A45]/40 bg-[#be185d] text-white">
                      {pickLocalizedText(lang, 'عشاء', 'Isha')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {activeMonthSchedule.days.map((row) => {
                    const specialLabel = isUrduFamily
                      ? row.specialEventUr
                      : row.specialEventEn;
                    return (
                      <tr
                        key={`${row.hijriYear}-${row.hijriMonth}-${row.hijriDay}`}
                        ref={row.isToday ? todayRowRef : undefined}
                        className={
                          row.isToday
                            ? 'bg-gradient-to-r from-[#fef3c7] via-[#fde68a] to-[#fef3c7] font-extrabold text-[#09150f] ring-2 ring-inset ring-[#C49A45]'
                            : row.isFriday
                            ? 'bg-[#ecfdf5] text-[#064326] font-bold'
                            : row.isAyyamBeed
                            ? 'bg-[#fffbeb]/70 text-slate-800'
                            : 'bg-white text-slate-800 hover:bg-slate-50'
                        }
                      >
                        <td className="py-2 px-1.5 font-extrabold">
                          <div className="flex flex-col items-center justify-center leading-tight">
                            <span className="tabular-nums text-xs sm:text-sm text-[#064326]">
                              {row.hijriDay}{' '}
                              <span className="text-[10px] font-bold">
                                {isUrduFamily
                                  ? activeMonthSchedule.monthMeta.shortUrduName
                                  : activeMonthSchedule.monthMeta.englishName}
                              </span>
                            </span>
                            {row.isToday && (
                              <span className="mt-0.5 px-1.5 py-0.2 rounded-full bg-[#064326] text-[#F5B942] text-[9px] font-extrabold">
                                {pickLocalizedText(lang, 'آج', 'Today')}
                              </span>
                            )}
                            {specialLabel && (
                              <span className="mt-0.5 inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-[#F5B942]/25 text-[#78350F] text-[9px] font-extrabold whitespace-nowrap">
                                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                                {specialLabel}
                              </span>
                            )}
                            {!specialLabel && row.isAyyamBeed && (
                              <span className="mt-0.5 text-[8.5px] font-bold text-[#92400e]">
                                {pickLocalizedText(lang, 'ایامِ بیض', 'White Days')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-1 font-bold whitespace-nowrap">
                          <span
                            className={
                              row.isFriday
                                ? 'px-1.5 py-0.5 rounded-md bg-[#047857] text-white text-[10px] font-extrabold'
                                : ''
                            }
                          >
                            {isUrduFamily ? row.weekdayUr : row.weekdayEn}
                          </span>
                        </td>
                        <td className="py-2 px-1.5 text-[10.5px] sm:text-xs font-semibold whitespace-nowrap">
                          {isUrduFamily ? row.gregorianShortUr : row.gregorianShortEn}
                        </td>
                        <td className="py-2 px-1 font-dm font-bold tabular-nums text-[#312e81]" dir="ltr">
                          {row.bannuTimings.seharEnd}
                        </td>
                        <td className="py-2 px-1 font-dm font-bold tabular-nums text-[#0369a1]" dir="ltr">
                          {row.bannuTimings.fajr}
                        </td>
                        <td className="py-2 px-1 font-dm font-bold tabular-nums text-[#0369a1]" dir="ltr">
                          {row.bannuTimings.maghrib}
                        </td>
                        <td className="py-2 px-1 font-dm font-bold tabular-nums text-[#9d174d]" dir="ltr">
                          {row.bannuTimings.isha}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
