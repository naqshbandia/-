// Bannu Official Permanent Calendar, Worldwide GPS Prayer Engine, Hanafi Nawafil, and Khanqah Jama'at Schedule Engine

import {
  chartClockTo24h,
  getBannuEntryForDate,
} from '../data/bannuPermanentCalendar';
import { computeAstronomicalTimingsForDate } from './solarPrayerMath';

export type FarzKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type JamaatKey = FarzKey | 'Jummah';

export interface FarzTiming {
  key: FarzKey;
  name: string;
  start24: string;
  start12: string;
  end24: string;
  end12: string;
}

export interface NawafilTiming {
  key: string;
  name: string;
  subLabel: string;
  start24: string;
  start12: string;
  end24: string;
  end12: string;
  isProhibited?: boolean;
}

export interface PrayerCache {
  hijriDate: string;
  gregorianDate: string;
  sunrise24: string;
  sunset24: string;
  lastthird24: string;
  midnight24: string;
  seharEnd24?: string;
  ishraq24?: string;
  prayers: FarzTiming[];
  fetchedDateKey: string;
  locationLabel?: string;
  sourceMode?: 'bannu' | 'gps';
}

export interface UserPrayerLocation {
  mode: 'auto' | 'bannu';
  lat?: number;
  lng?: number;
  cityName?: string;
  updatedAt?: number;
}

export interface JamaatScheduleItem {
  key: JamaatKey;
  name: string;
  mode: 'auto' | 'custom';
  offsetMinutes: number; // used when mode === 'auto' relative to Farz time
  customTime24: string; // "HH:MM"
}

export const PRAYER_CACHE_KEY = 'khanqah_bannu_prayers_v2';
export const USER_LOCATION_STORAGE_KEY = 'khanqah_user_location_v1';
export const JAMAAT_STORAGE_KEY = 'khanqah_jamaat_schedule_v1';

export const DEFAULT_JAMAAT_SCHEDULE: Record<JamaatKey, JamaatScheduleItem> = {
  Fajr: { key: 'Fajr', name: 'فجر جماعت', mode: 'auto', offsetMinutes: 30, customTime24: '05:45' },
  Dhuhr: { key: 'Dhuhr', name: 'ظہر جماعت', mode: 'custom', offsetMinutes: 45, customTime24: '13:30' },
  Asr: { key: 'Asr', name: 'عصر جماعت', mode: 'auto', offsetMinutes: 20, customTime24: '16:15' },
  Maghrib: { key: 'Maghrib', name: 'مغرب جماعت', mode: 'auto', offsetMinutes: 5, customTime24: '17:45' },
  Isha: { key: 'Isha', name: 'عشاء جماعت', mode: 'auto', offsetMinutes: 25, customTime24: '19:45' },
  Jummah: { key: 'Jummah', name: 'جمعہ جماعت', mode: 'custom', offsetMinutes: 0, customTime24: '13:30' },
};

export function clean24(raw: string | undefined, fallback = '00:00'): string {
  if (!raw) return fallback;
  const part = raw.split(' ')[0].trim();
  const [h, m] = part.split(':');
  const hh = parseInt(h, 10);
  const mm = parseInt(m, 10);
  if (isNaN(hh) || isNaN(mm)) return fallback;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function time24ToMinutes(time24: string): number {
  const clean = clean24(time24);
  const [hStr, mStr] = clean.split(':');
  return parseInt(hStr, 10) * 60 + parseInt(mStr, 10);
}

export function addMinutesTo24h(time24: string, deltaMinutes: number): string {
  const baseMins = time24ToMinutes(time24);
  const total = ((baseMins + deltaMinutes) % 1440 + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTo12Hour(time24: string): string {
  const clean = clean24(time24);
  const [hStr, mStr] = clean.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function buildFarzArray(
  fajr: string,
  sunrise: string,
  dhuhr: string,
  asr: string,
  maghrib: string,
  sunset: string,
  isha: string
): FarzTiming[] {
  return [
    {
      key: 'Fajr',
      name: 'فجر',
      start24: fajr,
      start12: formatTo12Hour(fajr),
      end24: sunrise,
      end12: formatTo12Hour(sunrise),
    },
    {
      key: 'Dhuhr',
      name: 'ظہر',
      start24: dhuhr,
      start12: formatTo12Hour(dhuhr),
      end24: asr,
      end12: formatTo12Hour(asr),
    },
    {
      key: 'Asr',
      name: 'عصر',
      start24: asr,
      start12: formatTo12Hour(asr),
      end24: sunset,
      end12: formatTo12Hour(sunset),
    },
    {
      key: 'Maghrib',
      name: 'مغرب',
      start24: maghrib,
      start12: formatTo12Hour(maghrib),
      end24: isha,
      end12: formatTo12Hour(isha),
    },
    {
      key: 'Isha',
      name: 'عشاء',
      start24: isha,
      start12: formatTo12Hour(isha),
      end24: fajr,
      end12: formatTo12Hour(fajr),
    },
  ];
}

export function parseAladhanPayload(
  json: any,
  meta?: { locationLabel?: string; sourceMode?: 'bannu' | 'gps' }
): PrayerCache | null {
  const h = json?.data?.date?.hijri;
  const g = json?.data?.date?.gregorian;
  const t = json?.data?.timings;
  if (!h || !t) return null;

  const fajr = clean24(t.Fajr);
  const sunrise = clean24(t.Sunrise, addMinutesTo24h(fajr, 80));
  const dhuhr = clean24(t.Dhuhr);
  const asr = clean24(t.Asr);
  const maghrib = clean24(t.Maghrib);
  const sunset = clean24(t.Sunset, maghrib);
  const isha = clean24(t.Isha);
  const lastthird = clean24(t.Lastthird, addMinutesTo24h(fajr, -90));
  const midnight = clean24(t.Midnight, '00:00');
  const tzName = String(json?.data?.meta?.timezone || '');
  const fallbackLocLabel = tzName.includes('/')
    ? tzName.split('/').pop()?.replace(/_/g, ' ')
    : undefined;

  return {
    hijriDate: `${h.day} ${h.month?.ar || ''} ${h.year}ھ`,
    gregorianDate: g?.date || '',
    sunrise24: sunrise,
    sunset24: sunset,
    lastthird24: lastthird,
    midnight24: midnight,
    seharEnd24: addMinutesTo24h(fajr, -5),
    ishraq24: addMinutesTo24h(sunrise, 15),
    prayers: buildFarzArray(fajr, sunrise, dhuhr, asr, maghrib, sunset, isha),
    fetchedDateKey: new Date().toDateString(),
    locationLabel: meta?.locationLabel || fallbackLocLabel,
    sourceMode: meta?.sourceMode,
  };
}

export function computeNawafilTimings(cache: PrayerCache | null): NawafilTiming[] {
  if (!cache || !cache.prayers.length) return [];
  const fajr = cache.prayers.find((p) => p.key === 'Fajr')?.start24 || '05:00';
  const dhuhr = cache.prayers.find((p) => p.key === 'Dhuhr')?.start24 || '12:15';
  const maghrib = cache.prayers.find((p) => p.key === 'Maghrib')?.start24 || '17:30';
  const isha = cache.prayers.find((p) => p.key === 'Isha')?.start24 || '19:00';

  const tahajjudStart = cache.lastthird24 || addMinutesTo24h(fajr, -90);
  const ishraqStart = cache.ishraq24 || addMinutesTo24h(cache.sunrise24, 15);
  const ishraqEnd = addMinutesTo24h(cache.sunrise24, 75);
  const chashtStart = addMinutesTo24h(cache.sunrise24, 45);
  const zawalStart = addMinutesTo24h(dhuhr, -10);
  const awwabinStart = addMinutesTo24h(maghrib, 10);

  return [
    {
      key: 'Tahajjud',
      name: 'تہجد',
      subLabel: 'آخرِ شب تا صبح صادق',
      start24: tahajjudStart,
      start12: formatTo12Hour(tahajjudStart),
      end24: fajr,
      end12: formatTo12Hour(fajr),
    },
    {
      key: 'Ishraq',
      name: 'اشراق',
      subLabel: 'طلوع کے 15 منٹ بعد',
      start24: ishraqStart,
      start12: formatTo12Hour(ishraqStart),
      end24: ishraqEnd,
      end12: formatTo12Hour(ishraqEnd),
    },
    {
      key: 'Chasht',
      name: 'چاشت (ضحیٰ)',
      subLabel: 'اشراق کے بعد تا قبل زوال',
      start24: chashtStart,
      start12: formatTo12Hour(chashtStart),
      end24: zawalStart,
      end12: formatTo12Hour(zawalStart),
    },
    {
      key: 'Zawal',
      name: 'زوال (مکروہ)',
      subLabel: 'نماز پڑھنا ممنوع ہے',
      start24: zawalStart,
      start12: formatTo12Hour(zawalStart),
      end24: dhuhr,
      end12: formatTo12Hour(dhuhr),
      isProhibited: true,
    },
    {
      key: 'Awwabin',
      name: 'اوابین',
      subLabel: 'مغرب کے بعد تا عشاء',
      start24: awwabinStart,
      start12: formatTo12Hour(awwabinStart),
      end24: isha,
      end12: formatTo12Hour(isha),
    },
  ];
}

export function resolveJamaatTime24(
  key: JamaatKey,
  item: JamaatScheduleItem,
  cache: PrayerCache | null
): string {
  if (item.mode === 'custom' || key === 'Jummah') {
    return clean24(item.customTime24, '13:30');
  }
  const farz = cache?.prayers.find((p) => p.key === key);
  if (!farz) return clean24(item.customTime24);
  return addMinutesTo24h(farz.start24, item.offsetMinutes);
}

export function getNextFarzKey(prayers: FarzTiming[], now: Date): FarzKey | null {
  if (!Array.isArray(prayers) || !prayers.length) return null;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  for (const p of prayers) {
    const mins = time24ToMinutes(p.start24);
    if (!isNaN(mins) && mins > currentMins) {
      return p.key;
    }
  }
  return 'Fajr';
}

function computeOfflineHijriDate(now: Date): string {
  try {
    const formatted = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
    if (formatted && formatted.trim().length > 0) {
      return formatted.replace(/هـ/g, 'ھ');
    }
  } catch {
    // Fallback below if Intl islamic calendar is unavailable
  }
  return now.toLocaleDateString('ur-PK', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// Build today's exact PrayerCache from the Official Permanent 12-Month Bannu Chart
export function getBannuDayPrayerCache(
  now: Date = new Date(),
  hijriDateOverride?: string
): PrayerCache {
  const { dayEntry } = getBannuEntryForDate(now);
  const seharEnd = chartClockTo24h(dayEntry.seharEnd, 'am');
  const fajr = chartClockTo24h(dayEntry.fajr, 'am');
  const sunrise = chartClockTo24h(dayEntry.sunrise, 'am');
  const ishraq = chartClockTo24h(dayEntry.ishraq, 'am');
  const dhuhr = chartClockTo24h(dayEntry.dhuhr, 'dhuhr');
  const asr = chartClockTo24h(dayEntry.asrHanafi, 'pm');
  const maghrib = chartClockTo24h(dayEntry.maghrib, 'pm');
  const isha = chartClockTo24h(dayEntry.isha, 'pm');
  const sunset = addMinutesTo24h(maghrib, -2);
  const nightMins = ((time24ToMinutes(fajr) + 1440 - time24ToMinutes(sunset)) % 1440);
  const lastthird = addMinutesTo24h(fajr, -Math.round(nightMins / 3));
  const midnight = addMinutesTo24h(sunset, Math.round(nightMins / 2));

  return {
    hijriDate: hijriDateOverride || computeOfflineHijriDate(now),
    gregorianDate: now.toLocaleDateString('en-GB'),
    sunrise24: sunrise,
    sunset24: sunset,
    lastthird24: lastthird,
    midnight24: midnight,
    seharEnd24: seharEnd,
    ishraq24: ishraq,
    prayers: buildFarzArray(fajr, sunrise, dhuhr, asr, maghrib, sunset, isha),
    fetchedDateKey: now.toDateString(),
    locationLabel: 'بنوں و مضافات',
    sourceMode: 'bannu',
  };
}

// Universal offline Hanafi prayer calculator for any GPS coordinates
export function computeOfflineTimingsForCoordinates(
  lat: number,
  lng: number,
  cityName?: string,
  now: Date = new Date()
): PrayerCache {
  const calc = computeAstronomicalTimingsForDate({
    date: now,
    lat,
    lng,
    fajrAngle: 18,
    ishaAngle: 18,
    seharBufferMins: 5,
    ishraqOffsetMins: 12,
    dhuhrOffsetMins: 1,
    maghribOffsetMins: 2,
  });

  return {
    hijriDate: computeOfflineHijriDate(now),
    gregorianDate: now.toLocaleDateString('en-GB'),
    sunrise24: calc.sunrise24,
    sunset24: calc.sunset24,
    lastthird24: calc.lastthird24,
    midnight24: calc.midnight24,
    seharEnd24: calc.sehar24,
    ishraq24: calc.ishraq24,
    prayers: buildFarzArray(
      calc.fajr24,
      calc.sunrise24,
      calc.dhuhr24,
      calc.asrHanafi24,
      calc.maghrib24,
      calc.sunset24,
      calc.isha24
    ),
    fetchedDateKey: now.toDateString(),
    locationLabel:
      cityName || `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
    sourceMode: 'gps',
  };
}

export function loadUserPrayerLocation(): UserPrayerLocation {
  try {
    const raw = localStorage.getItem(USER_LOCATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserPrayerLocation;
      if (parsed && (parsed.mode === 'auto' || parsed.mode === 'bannu')) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read error
  }
  return { mode: 'bannu', cityName: 'بنوں و مضافات' };
}

export function saveUserPrayerLocation(loc: UserPrayerLocation): void {
  try {
    localStorage.setItem(USER_LOCATION_STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeOfflineFallbackPrayerCache(now = new Date()): PrayerCache {
  const savedLoc = loadUserPrayerLocation();
  if (
    savedLoc.mode === 'auto' &&
    typeof savedLoc.lat === 'number' &&
    typeof savedLoc.lng === 'number'
  ) {
    return computeOfflineTimingsForCoordinates(
      savedLoc.lat,
      savedLoc.lng,
      savedLoc.cityName,
      now
    );
  }
  return getBannuDayPrayerCache(now);
}

export async function resolveCityNameFromCoords(
  lat: number,
  lng: number
): Promise<string> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        lat
      )}&longitude=${encodeURIComponent(lng)}&localityLanguage=ur`
    );
    if (res.ok) {
      const data = await res.json();
      const city =
        data?.city ||
        data?.locality ||
        data?.principalSubdivision ||
        '';
      const country = data?.countryName || '';
      const combined = [city, country].filter(Boolean).join('، ');
      if (combined.trim().length > 0) {
        return combined;
      }
    }
  } catch {
    // Offline or blocked; try timezone/coordinates fallback
  }
  return `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
}

export async function fetchPrayerCacheForCoords(
  lat: number,
  lng: number,
  knownCityName?: string
): Promise<{ cache: PrayerCache; cityName: string }> {
  const cityName = knownCityName || (await resolveCityNameFromCoords(lat, lng));
  try {
    const ts = Math.floor(Date.now() / 1000);
    const res = await fetch(
      `https://api.aladhan.com/v1/timings/${ts}?latitude=${encodeURIComponent(
        lat
      )}&longitude=${encodeURIComponent(lng)}&method=1&school=1`
    );
    if (!res.ok) throw new Error('Aladhan coordinate request failed');
    const json = await res.json();
    const parsed = parseAladhanPayload(json, {
      locationLabel: cityName,
      sourceMode: 'gps',
    });
    if (parsed) {
      return { cache: parsed, cityName };
    }
  } catch {
    // Graceful offline solar fallback for exact user coordinates
  }
  return {
    cache: computeOfflineTimingsForCoordinates(lat, lng, cityName, new Date()),
    cityName,
  };
}
