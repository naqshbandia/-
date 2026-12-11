/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pakistan / South Asia Ruet-e-Hilal Calibrated Islamic (Hijri) Lunar Calendar Engine.
 * Default offset = -1 day vs Saudi Umm al-Qura so Pakistan moon sighting matches accurately
 * (e.g., Friday 11 Dec 2026 = 1 Rajab 1448 AH).
 */

import { AppLanguage, DEFAULT_LANGUAGE } from '../data/translations';
import { getBannuEntryForDate, BannuDayEntry } from '../data/bannuPermanentCalendar';

export const HIJRI_OFFSET_STORAGE_KEY = 'kdf_hijri_offset_days_v1';
export const HIJRI_OFFSET_EVENT = 'kdf-hijri-offset-changed';
export const DEFAULT_PAKISTAN_HIJRI_OFFSET = -1;

export interface HijriDateParts {
  day: number;
  month: number; // 1..12
  year: number;
}

export interface HijriMonthMeta {
  month: number;
  urduName: string;
  shortUrduName: string;
  englishName: string;
  arabicName: string;
}

export const HIJRI_MONTHS: HijriMonthMeta[] = [
  { month: 1, urduName: 'محرم الحرام', shortUrduName: 'محرم', englishName: 'Muharram', arabicName: 'مُحَرَّم' },
  { month: 2, urduName: 'صفر المظفر', shortUrduName: 'صفر', englishName: 'Safar', arabicName: 'صَفَر' },
  { month: 3, urduName: 'ربیع الاول', shortUrduName: 'ربیع الاول', englishName: 'Rabi-ul-Awwal', arabicName: 'رَبِيع الأَوَّل' },
  { month: 4, urduName: 'ربیع الثانی', shortUrduName: 'ربیع الثانی', englishName: 'Rabi-us-Sani', arabicName: 'رَبِيع الثَّانِي' },
  { month: 5, urduName: 'جمادی الاول', shortUrduName: 'جمادی الاول', englishName: 'Jamadi-ul-Awwal', arabicName: 'جُمَادَى الأُولَى' },
  { month: 6, urduName: 'جمادی الثانی', shortUrduName: 'جمادی الثانی', englishName: 'Jamadi-us-Sani', arabicName: 'جُمَادَى الآخِرَة' },
  { month: 7, urduName: 'رجب المرجب', shortUrduName: 'رجب', englishName: 'Rajab', arabicName: 'رَجَب' },
  { month: 8, urduName: 'شعبان المعظم', shortUrduName: 'شعبان', englishName: 'Shaban', arabicName: 'شَعْبَان' },
  { month: 9, urduName: 'رمضان المبارک', shortUrduName: 'رمضان', englishName: 'Ramadan', arabicName: 'رَمَضَان' },
  { month: 10, urduName: 'شوال المکرم', shortUrduName: 'شوال', englishName: 'Shawwal', arabicName: 'شَوَّال' },
  { month: 11, urduName: 'ذوالقعدہ', shortUrduName: 'ذوالقعدہ', englishName: 'Zil-Qadah', arabicName: 'ذُو القَعْدَة' },
  { month: 12, urduName: 'ذوالحجہ', shortUrduName: 'ذوالحجہ', englishName: 'Zil-Hajjah', arabicName: 'ذُو الحِجَّة' },
];

export const URDU_WEEKDAYS = [
  'اتوار',
  'پیر',
  'منگل',
  'بدھ',
  'جمعرات',
  'جمعہ',
  'ہفتہ',
];

export const ENGLISH_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const URDU_GREGORIAN_MONTHS = [
  'جنوری',
  'فروری',
  'مارچ',
  'اپریل',
  'مئی',
  'جون',
  'جولائی',
  'اگست',
  'ستمبر',
  'اکتوبر',
  'نومبر',
  'دسمبر',
];

export const ENGLISH_GREGORIAN_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function loadHijriOffsetDays(): number {
  try {
    const raw = localStorage.getItem(HIJRI_OFFSET_STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isInteger(parsed) && parsed >= -2 && parsed <= 2) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_PAKISTAN_HIJRI_OFFSET;
}

export function saveHijriOffsetDays(offsetDays: number): number {
  const clamped = Math.max(-2, Math.min(2, Math.round(offsetDays)));
  try {
    localStorage.setItem(HIJRI_OFFSET_STORAGE_KEY, String(clamped));
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HIJRI_OFFSET_EVENT, { detail: { offsetDays: clamped } }));
  }
  return clamped;
}

// Pure algorithmic Kuwaiti / tabular Islamic fallback if Intl umalqura is unavailable
function computeTabularHijri(date: Date): HijriDateParts {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  let jd =
    Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4) +
    Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4) +
    d -
    32075;

  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return {
    day: Math.max(1, Math.min(30, day)),
    month: Math.max(1, Math.min(12, month)),
    year,
  };
}

let cachedUmalquraFormatter: Intl.DateTimeFormat | null | undefined;

function getUmalquraFormatter(): Intl.DateTimeFormat | null {
  if (cachedUmalquraFormatter !== undefined) return cachedUmalquraFormatter;
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    // Quick sanity check that calendar resolved to islamic
    const parts = fmt.formatToParts(new Date(2026, 11, 10, 12, 0, 0));
    const yr = Number(parts.find((p) => p.type === 'year')?.value || '0');
    if (yr >= 1400 && yr <= 1600) {
      cachedUmalquraFormatter = fmt;
      return fmt;
    }
  } catch {}
  cachedUmalquraFormatter = null;
  return null;
}

/**
 * Computes Hijri lunar date parts for a given Gregorian Date using Pakistan Ruet-e-Hilal offset.
 * Uses local noon to prevent any DST / timezone midnight drift.
 */
export function getHijriPartsForDate(
  date: Date = new Date(),
  offsetDays: number = loadHijriOffsetDays()
): HijriDateParts {
  const shifted = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + offsetDays,
    12,
    0,
    0
  );

  const fmt = getUmalquraFormatter();
  if (fmt) {
    try {
      const parts = fmt.formatToParts(shifted);
      const day = Number(parts.find((p) => p.type === 'day')?.value || '0');
      const month = Number(parts.find((p) => p.type === 'month')?.value || '0');
      const year = Number(parts.find((p) => p.type === 'year')?.value || '0');
      if (day >= 1 && day <= 30 && month >= 1 && month <= 12 && year >= 1300) {
        return { day, month, year };
      }
    } catch {}
  }

  return computeTabularHijri(shifted);
}

export function getHijriMonthMeta(monthNumber: number): HijriMonthMeta {
  return HIJRI_MONTHS[Math.max(0, Math.min(11, monthNumber - 1))] || HIJRI_MONTHS[0];
}

export function formatHijriDate(
  date: Date = new Date(),
  lang: AppLanguage = DEFAULT_LANGUAGE,
  offsetDays: number = loadHijriOffsetDays()
): string {
  const parts = getHijriPartsForDate(date, offsetDays);
  const meta = getHijriMonthMeta(parts.month);

  if (lang === 'ar') {
    return `${parts.day} ${meta.arabicName} ${parts.year}ھ`;
  }
  if (lang === 'ur' || lang === 'ps' || lang === 'fa') {
    return `${parts.day} ${meta.urduName} ${parts.year}ھ`;
  }
  return `${parts.day} ${meta.englishName} ${parts.year} AH`;
}

export interface HijriDayScheduleRow {
  hijriDay: number;
  hijriMonth: number;
  hijriYear: number;
  gregorianDate: Date;
  gregorianShortUr: string;
  gregorianShortEn: string;
  weekdayIndex: number; // 0 = Sun .. 5 = Fri .. 6 = Sat
  weekdayUr: string;
  weekdayEn: string;
  isFriday: boolean;
  isToday: boolean;
  isAyyamBeed: boolean;
  specialEventUr?: string;
  specialEventEn?: string;
  bannuTimings: BannuDayEntry;
}

export interface HijriMonthSchedule {
  hijriYear: number;
  monthMeta: HijriMonthMeta;
  totalDays: number;
  gregorianRangeUr: string;
  gregorianRangeEn: string;
  days: HijriDayScheduleRow[];
}

function getSpecialIslamicEvent(
  month: number,
  day: number
): { ur: string; en: string } | null {
  if (month === 1 && day === 1) return { ur: 'نیا اسلامی سال', en: 'Islamic New Year' };
  if (month === 1 && day === 9) return { ur: 'تاسوعاء', en: '9th Muharram (Tasua)' };
  if (month === 1 && day === 10) return { ur: 'یومِ عاشورہ', en: 'Day of Ashura' };
  if (month === 3 && day === 12) return { ur: '12 ربیع الاول', en: '12th Rabi-ul-Awwal' };
  if (month === 7 && day === 1) return { ur: 'آغازِ رجب المرجب', en: '1st of Rajab' };
  if (month === 7 && day === 27) return { ur: 'شبِ معراج', en: 'Shab-e-Meraj' };
  if (month === 8 && day === 15) return { ur: 'شبِ برات', en: 'Shab-e-Barat' };
  if (month === 9 && day === 1) return { ur: 'یکم رمضان المبارک', en: '1st Ramadan' };
  if (month === 9 && (day === 21 || day === 23 || day === 25 || day === 27 || day === 29)) {
    return { ur: 'طاق رات (لیلة القدر)', en: 'Odd Night (Laylatul Qadr)' };
  }
  if (month === 10 && day === 1) return { ur: 'عید الفطر', en: 'Eid-ul-Fitr' };
  if (month === 12 && day === 8) return { ur: 'یومِ ترویہ', en: 'Day of Tarwiyah' };
  if (month === 12 && day === 9) return { ur: 'یومِ عرفہ', en: 'Day of Arafah' };
  if (month === 12 && day === 10) return { ur: 'عید الاضحیٰ', en: 'Eid-ul-Adha' };
  if (month === 12 && (day === 11 || day === 12 || day === 13)) {
    return { ur: 'ایامِ تشریق', en: 'Ayyam-e-Tashreeq' };
  }
  return null;
}

/**
 * Generates the complete 12-Month Islamic Lunar Calendar Schedule for a given Hijri year
 * (with exact 29/30 lunar day lengths, corresponding English dates, Fridays, Islamic dates,
 * and Bannu prayer timings for every single day).
 */
export function buildHijriYearSchedule(
  hijriYear: number,
  offsetDays: number = loadHijriOffsetDays(),
  todayDate: Date = new Date()
): HijriMonthSchedule[] {
  const todayKey = `${todayDate.getFullYear()}-${todayDate.getMonth()}-${todayDate.getDate()}`;

  // Estimate Gregorian start date for 1 Muharram of hijriYear, then scan a generous window
  const approxGregYear = Math.floor((hijriYear - 1) * 0.970224 + 621.57);
  const scanStart = new Date(approxGregYear, 0, 1, 12, 0, 0);

  const monthBuckets = new Map<number, HijriDayScheduleRow[]>();
  for (let m = 1; m <= 12; m++) {
    monthBuckets.set(m, []);
  }

  // Scan 730 days (2 Gregorian years) to guarantee capturing all 12 months of hijriYear
  for (let i = -90; i < 660; i++) {
    const gDate = new Date(scanStart.getFullYear(), scanStart.getMonth(), scanStart.getDate() + i, 12, 0, 0);
    const h = getHijriPartsForDate(gDate, offsetDays);
    if (h.year < hijriYear) continue;
    if (h.year > hijriYear) {
      // Once we have passed month 12 of hijriYear, stop scanning
      if ((monthBuckets.get(12)?.length || 0) > 0) break;
      continue;
    }

    const bucket = monthBuckets.get(h.month);
    if (!bucket) continue;

    // Avoid duplicate day entries if any edge case occurs
    if (bucket.some((r) => r.hijriDay === h.day)) continue;

    const gDay = gDate.getDate();
    const gMonthIdx = gDate.getMonth();
    const gYear = gDate.getFullYear();
    const weekdayIndex = gDate.getDay();
    const gKey = `${gYear}-${gMonthIdx}-${gDay}`;
    const event = getSpecialIslamicEvent(h.month, h.day);
    const { dayEntry } = getBannuEntryForDate(gDate);

    bucket.push({
      hijriDay: h.day,
      hijriMonth: h.month,
      hijriYear: h.year,
      gregorianDate: gDate,
      gregorianShortUr: `${gDay} ${URDU_GREGORIAN_MONTHS[gMonthIdx]} ${gYear}`,
      gregorianShortEn: `${gDay} ${ENGLISH_GREGORIAN_MONTHS_SHORT[gMonthIdx]} ${gYear}`,
      weekdayIndex,
      weekdayUr: URDU_WEEKDAYS[weekdayIndex],
      weekdayEn: ENGLISH_WEEKDAYS_SHORT[weekdayIndex],
      isFriday: weekdayIndex === 5,
      isToday: gKey === todayKey,
      isAyyamBeed: h.day === 13 || h.day === 14 || h.day === 15,
      specialEventUr: event?.ur,
      specialEventEn: event?.en,
      bannuTimings: dayEntry,
    });
  }

  return HIJRI_MONTHS.map((meta) => {
    const days = (monthBuckets.get(meta.month) || []).sort((a, b) => a.hijriDay - b.hijriDay);
    const first = days[0];
    const last = days[days.length - 1];
    const gregorianRangeUr =
      first && last ? `${first.gregorianShortUr} تا ${last.gregorianShortUr}` : '';
    const gregorianRangeEn =
      first && last ? `${first.gregorianShortEn} – ${last.gregorianShortEn}` : '';

    return {
      hijriYear,
      monthMeta: meta,
      totalDays: days.length,
      gregorianRangeUr,
      gregorianRangeEn,
      days,
    };
  });
}
