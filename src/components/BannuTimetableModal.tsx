import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  CalendarDays,
  MapPin,
  CheckCircle2,
  Download,
  Share2,
  Loader2,
} from 'lucide-react';
import {
  BANNU_PERMANENT_CALENDAR,
  getBannuEntryForDate,
  getBannuMonthSchedule,
} from '../data/bannuPermanentCalendar';
import {
  downloadBannuMonthPdf,
  shareBannuMonthPdfOnWhatsApp,
  downloadAllBannuMonthsPdf,
  shareAllBannuMonthsPdfOnWhatsApp,
} from '../utils/bannuPdfExporter';
import { CommentsBox } from './CommentsBox';
import { makeCommentTargetId } from '../utils/commentsService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isBannuActiveOnHome: boolean;
  onUseBannuOnHome: () => void;
  hijriDate?: string;
}

const CHART_COLUMNS = [
  { key: 'day', lines: ['تاریخ'], wClass: 'w-[7.5%]', headerClass: 'bg-[#15803d] text-white' },
  { key: 'seharEnd', lines: ['انتہائے', 'سحر'], wClass: 'w-[10.5%]', headerClass: 'bg-[#312e81] text-white' },
  { key: 'fajr', lines: ['فجر'], wClass: 'w-[9.5%]', headerClass: 'bg-[#0ea5e9] text-white' },
  { key: 'sunrise', lines: ['طلوع'], wClass: 'w-[10%]', headerClass: 'bg-[#ea580c] text-white' },
  { key: 'ishraq', lines: ['اشراق'], wClass: 'w-[9.5%]', headerClass: 'bg-[#facc15] text-[#1f2937]' },
  { key: 'dhuhr', lines: ['ظہر'], wClass: 'w-[10.5%]', headerClass: 'bg-[#1e293b] text-white' },
  { key: 'asrShafi', lines: ['عصر', 'شافعی'], wClass: 'w-[11%]', headerClass: 'bg-[#7e22ce] text-white' },
  { key: 'asrHanafi', lines: ['عصر', 'حنفی'], wClass: 'w-[11%]', headerClass: 'bg-[#15803d] text-white' },
  { key: 'maghrib', lines: ['مغرب'], wClass: 'w-[10%]', headerClass: 'bg-[#0284c7] text-white' },
  { key: 'isha', lines: ['عشاء'], wClass: 'w-[10.5%]', headerClass: 'bg-[#be185d] text-white' },
] as const;

export const BannuTimetableModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isBannuActiveOnHome,
  onUseBannuOnHome,
  hijriDate,
}) => {
  const today = useMemo(() => new Date(), [isOpen]);
  const todayMonth = today.getMonth() + 1;
  const todayDay = today.getDate();

  const [selectedMonth, setSelectedMonth] = useState<number>(todayMonth);
  const [pdfActionLoading, setPdfActionLoading] = useState<
    'download' | 'share' | 'all-download' | 'all-share' | null
  >(null);
  const [allPdfProgress, setAllPdfProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const todayRowRef = useRef<HTMLTableRowElement | null>(null);

  // Reset to today's current month whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedMonth(new Date().getMonth() + 1);
      setStatusNotice(null);
    }
  }, [isOpen]);

  // Scroll smoothly so today's popped-out row is nicely centered in view
  useEffect(() => {
    if (!isOpen || selectedMonth !== todayMonth) return;
    const timer = window.setTimeout(() => {
      todayRowRef.current?.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [isOpen, selectedMonth, todayMonth]);

  // Handle Android hardware Back button & Escape cleanly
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

  const monthSchedule = useMemo(
    () => getBannuMonthSchedule(selectedMonth),
    [selectedMonth]
  );

  const todaySummary = useMemo(() => getBannuEntryForDate(today), [today]);

  const showModalNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleDownloadMonthPdf = async () => {
    if (pdfActionLoading) return;
    setPdfActionLoading('download');
    try {
      await downloadBannuMonthPdf(monthSchedule, showModalNotice);
    } catch {
      showModalNotice('PDF بنانے میں مسئلہ پیش آیا، دوبارہ کوشش کریں');
    } finally {
      setPdfActionLoading(null);
    }
  };

  const handleShareMonthWhatsApp = async () => {
    if (pdfActionLoading) return;
    setPdfActionLoading('share');
    try {
      await shareBannuMonthPdfOnWhatsApp(monthSchedule, showModalNotice);
    } catch {
      showModalNotice('PDF شیئر کرنے میں مسئلہ پیش آیا، دوبارہ کوشش کریں');
    } finally {
      setPdfActionLoading(null);
    }
  };

  const handleDownloadAllMonthsPdf = async () => {
    if (pdfActionLoading) return;
    setPdfActionLoading('all-download');
    setAllPdfProgress({ done: 0, total: 12 });
    try {
      await downloadAllBannuMonthsPdf(showModalNotice, (done, total) => {
        setAllPdfProgress({ done, total });
      });
    } catch {
      showModalNotice('12 مہینوں کی PDF بنانے میں مسئلہ پیش آیا، دوبارہ کوشش کریں');
    } finally {
      setPdfActionLoading(null);
      setAllPdfProgress(null);
    }
  };

  const handleShareAllMonthsWhatsApp = async () => {
    if (pdfActionLoading) return;
    setPdfActionLoading('all-share');
    setAllPdfProgress({ done: 0, total: 12 });
    try {
      await shareAllBannuMonthsPdfOnWhatsApp(showModalNotice, (done, total) => {
        setAllPdfProgress({ done, total });
      });
    } catch {
      showModalNotice('12 مہینوں کی PDF شیئر کرنے میں مسئلہ پیش آیا، دوبارہ کوشش کریں');
    } finally {
      setPdfActionLoading(null);
      setAllPdfProgress(null);
    }
  };

  if (!isOpen) return null;

  const isViewingTodayMonth = selectedMonth === todayMonth;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-1 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="دائمی نقشہ اوقات نماز و روزہ — بنوں و مضافات"
      dir="rtl"
    >
      <div className="relative w-full max-w-4xl max-h-[97dvh] flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-[#d4af37] bg-[#f8faf9] text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Compact Top Bar */}
        <div className="flex items-center justify-between gap-2 px-2.5 sm:px-4 py-2 bg-gradient-to-l from-[#042414] via-[#064326] to-[#042414] text-white border-b border-[#d4af37]/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays className="w-4 h-4 sm:w-5 sm:h-5 text-[#facc15] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[11.5px] sm:text-sm font-extrabold text-[#fef08a] truncate">
                بنوں و مضافات — دائمی نقشہ (آج: {todaySummary.dayEntry.day} {todaySummary.monthSchedule.urduName})
              </h2>
              {hijriDate && (
                <p className="text-[9.5px] text-emerald-100/85 truncate">{hijriDate}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isBannuActiveOnHome ? (
              <button
                type="button"
                onClick={onUseBannuOnHome}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#d4af37] hover:bg-[#eab308] text-[#051a0f] text-[10px] sm:text-xs font-extrabold transition-colors cursor-pointer min-h-[36px]"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">ہوم پر لگائیں</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#00ff99]/15 border border-[#00ff99]/40 text-[#00ff99] text-[10px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">ہوم پر فعال</span>
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="بند کریں"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Full-Width Single-Page Sheet View (NO Horizontal Panning on Mobile) */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-1.5 sm:p-3 space-y-2 bg-[#eef2ef]">
          {statusNotice && (
            <div className="rounded-xl bg-[#064326] text-[#fef08a] border border-[#facc15] px-3 py-1.5 text-[11px] font-bold text-center shadow-sm">
              {statusNotice}
            </div>
          )}

          {/* Compact 12-Month Tabs + Monthly PDF Download / WhatsApp Share Controls */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
              {BANNU_PERMANENT_CALENDAR.map((m) => {
                const active = m.month === selectedMonth;
                const isTodayM = m.month === todayMonth;
                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => setSelectedMonth(m.month)}
                    className={`py-1.5 px-0.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-all cursor-pointer border min-h-[34px] flex items-center justify-center gap-0.5 ${
                      active
                        ? 'bg-[#312e81] text-white border-[#facc15] shadow-sm'
                        : isTodayM
                        ? 'bg-emerald-50 text-[#064326] border-[#16a34a]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{m.urduName}</span>
                    {isTodayM && !active && (
                      <span className="text-[8px] font-bold text-[#15803d]">•</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleDownloadMonthPdf}
                disabled={pdfActionLoading !== null}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#d4af37] text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                {pdfActionLoading === 'download' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#facc15] shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                )}
                <span className="truncate">{monthSchedule.urduName} PDF ڈاؤنلوڈ</span>
              </button>

              <button
                type="button"
                onClick={handleShareMonthWhatsApp}
                disabled={pdfActionLoading !== null}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border border-[#86efac]/60 text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                {pdfActionLoading === 'share' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">واٹس ایپ PDF شیئر</span>
              </button>
            </div>

            {/* Complete 12-Month Single PDF Download & Share Bar */}
            <div className="grid grid-cols-12 gap-1.5">
              <button
                type="button"
                onClick={handleDownloadAllMonthsPdf}
                disabled={pdfActionLoading !== null}
                className="col-span-8 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#312e81] via-[#3730a3] to-[#1e1b4b] hover:brightness-110 text-white border border-[#facc15] text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                {pdfActionLoading === 'all-download' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#facc15] shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                )}
                <span className="truncate">
                  {pdfActionLoading === 'all-download' && allPdfProgress
                    ? `12 مہینوں کی PDF تیار ہو رہی ہے (${allPdfProgress.done}/${allPdfProgress.total})...`
                    : 'مکمل 12 مہینوں کی ایک PDF ڈاؤنلوڈ'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleShareAllMonthsWhatsApp}
                disabled={pdfActionLoading !== null}
                className="col-span-4 min-h-[38px] px-2 py-1.5 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white border border-[#facc15]/60 text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                {pdfActionLoading === 'all-share' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#facc15] shrink-0" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-[#fef08a] shrink-0" />
                )}
                <span className="truncate">
                  {pdfActionLoading === 'all-share' && allPdfProgress
                    ? `${allPdfProgress.done}/${allPdfProgress.total}`
                    : '12 ماہ شیئر'}
                </span>
              </button>
            </div>
          </div>

          {/* Exact Printed-Style Full Calendar Card (All 10 columns fit 100% inside mobile screen width!) */}
          <div className="rounded-xl sm:rounded-2xl bg-white border-2 border-slate-400 shadow-md overflow-hidden">
            {/* Compact Authentic 3-Zone Calendar Header */}
            <div className="px-2 py-2 sm:px-3.5 sm:py-2.5 bg-gradient-to-b from-white to-[#f8faf8] border-b border-slate-300">
              <div className="grid grid-cols-12 gap-1.5 items-center">
                {/* Yellow Precaution Note (Right 4 cols in RTL) */}
                <div className="col-span-4 rounded-lg bg-[#fef9c3] border border-[#ca8a04]/70 px-1.5 py-1 text-[7.5px] sm:text-[9.5px] leading-tight text-[#422006] font-semibold text-right">
                  صبح صادق کا درست وقت ختم سحر کے تحت درج کیا گیا ہے۔ انتہائے سحر و تہجد میں ۵ منٹ احتیاط اور مغرب میں ۲ منٹ مع احتیاط شامل ہیں، مزید تاخیر کی ضرورت نہیں۔
                </div>

                {/* Bismillah, Ayah & Indigo Month Oval (Center 4 cols) */}
                <div className="col-span-4 text-center space-y-0.5">
                  <div className="font-arabic text-[8.5px] sm:text-xs font-bold text-slate-800 leading-tight">
                    بِسْمِ اللہِ الرَّحْمٰنِ الرَّحِیْمِ
                  </div>
                  <div className="font-arabic text-[7.5px] sm:text-[10.5px] font-semibold text-slate-700 leading-tight">
                    إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا
                  </div>
                  <div className="inline-block px-3 sm:px-6 py-0.5 rounded-full bg-gradient-to-r from-[#312e81] via-[#3730a3] to-[#312e81] border-2 border-[#facc15] text-white text-xs sm:text-lg font-extrabold shadow-xs">
                    {monthSchedule.urduName}
                  </div>
                </div>

                {/* Title (Left 4 cols in RTL) */}
                <div className="col-span-4 text-left space-y-0.5">
                  <div className="text-[8px] sm:text-xs font-bold text-slate-800 leading-tight">
                    دائمی نقشہ اوقات نماز و روزہ
                  </div>
                  <div className="text-xs sm:text-xl font-extrabold text-[#b91c1c] leading-tight">
                    بنوں و مضافات
                  </div>
                  {!isViewingTodayMonth && (
                    <button
                      type="button"
                      onClick={() => setSelectedMonth(todayMonth)}
                      className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-[#1d4ed8] text-[#fef08a] text-[8px] sm:text-[10px] font-extrabold cursor-pointer"
                    >
                      آج ({todaySummary.monthSchedule.urduName})
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Responsive Fit-All Table (All 10 columns fit edge-to-edge with zero left-right scrolling) */}
            <div className="w-full overflow-visible px-[2px] sm:px-1 py-0.5">
              <table className="w-full table-fixed border-collapse text-center" dir="rtl">
                <thead>
                  <tr>
                    {CHART_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className={`${col.wClass} ${col.headerClass} px-[1px] sm:px-1 py-1 sm:py-1.5 text-[7.5px] sm:text-[11px] font-extrabold border border-slate-300/90 leading-tight`}
                      >
                        {col.lines.map((line, i) => (
                          <span key={i} className="block whitespace-nowrap">
                            {line}
                          </span>
                        ))}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular-nums text-[9px] sm:text-[12.5px] font-bold">
                  {monthSchedule.days.map((row) => {
                    const isTodayRow = isViewingTodayMonth && row.day === todayDay;
                    const sharedPopLayout =
                      'border-y-[2.5px] border-[#facc15] border-x border-[#93c5fd]/40 py-1 sm:py-1.5 text-[10px] sm:text-[13.5px] font-extrabold leading-tight';

                    return (
                      <tr
                        key={`${monthSchedule.month}-${row.day}`}
                        ref={isTodayRow ? todayRowRef : undefined}
                        className={
                          isTodayRow
                            ? 'kdf-today-row-lighting'
                            : 'hover:brightness-95 transition-colors'
                        }
                      >
                        {/* تاریخ */}
                        <td
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#facc15] text-[#0f172a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 font-extrabold bg-[#16a34a] text-white'
                          }`}
                        >
                          <span>{row.day}</span>
                          {isTodayRow && (
                            <span className="block text-[7px] sm:text-[9px] leading-none text-[#1d4ed8] font-extrabold">
                              آج
                            </span>
                          )}
                        </td>

                        {/* انتہائے سحر */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-white text-slate-900'
                          }`}
                        >
                          {row.seharEnd}
                        </td>

                        {/* فجر */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-[#f0f9ff] text-slate-900'
                          }`}
                        >
                          {row.fajr}
                        </td>

                        {/* طلوع */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-white text-slate-900'
                          }`}
                        >
                          {row.sunrise}
                        </td>

                        {/* اشراق */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-[#fefce8] text-slate-900'
                          }`}
                        >
                          {row.ishraq}
                        </td>

                        {/* ظہر */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 font-extrabold ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-white ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-[#dc2626] text-white'
                          }`}
                        >
                          {row.dhuhr}
                        </td>

                        {/* عصر شافعی */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-white text-slate-900'
                          }`}
                        >
                          {row.asrShafi}
                        </td>

                        {/* عصر حنفی */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-[#fef9c3] text-slate-900'
                          }`}
                        >
                          {row.asrHanafi}
                        </td>

                        {/* مغرب */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-white text-slate-900'
                          }`}
                        >
                          {row.maghrib}
                        </td>

                        {/* عشاء */}
                        <td
                          dir="ltr"
                          className={`px-[1px] sm:px-1 ${
                            isTodayRow
                              ? `bg-[#1d4ed8] text-[#fef08a] ${sharedPopLayout}`
                              : 'py-[2.5px] sm:py-1 border border-slate-300/80 bg-[#e0f2fe] text-slate-900'
                          }`}
                        >
                          {row.isha}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Clean Footer Attribution (گڑھی شیر احمد بنوں) */}
            <div className="px-2.5 sm:px-4 py-2 bg-gradient-to-t from-[#ecfdf5] to-white border-t border-slate-300 grid grid-cols-3 items-center gap-1 text-center">
              <div className="text-right">
                <div className="text-[8px] sm:text-[10px] font-bold text-slate-600">
                  ناشر: مفتی شاہد سلیم
                </div>
                <div className="text-[9.5px] sm:text-sm font-extrabold text-[#166534] leading-tight">
                  مدرسہ عربیہ قاسم العلوم، بنوں
                </div>
              </div>
              <div className="text-[8px] sm:text-[10.5px] font-bold text-slate-700 leading-tight">
                دارالافتاء دارالعلوم کراچی اور فقہی مجلس بنوں سے تصدیق شدہ
              </div>
              <div className="text-left">
                <div className="text-[9.5px] sm:text-sm font-extrabold text-[#064326] leading-tight">
                  گڑھی شیر احمد بنوں
                </div>
                <div className="text-[7.5px] sm:text-[9.5px] text-slate-500 font-bold leading-tight">
                  مرتب کنندہ: حضرت مولانا عبدالودود قریشی
                </div>
              </div>
            </div>
          </div>

          <CommentsBox
            targetId={makeCommentTargetId('prayer_timings', 'bannu_permanent_chart')}
            targetType="prayer_timings"
            targetTitle="بنوں و مضافات — دائمی نقشہ اوقاتِ نماز"
            isDark={false}
            onNotify={showModalNotice}
          />
        </div>
      </div>
    </div>
  );
};
